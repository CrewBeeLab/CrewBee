import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { CursorProjection } from "./index";
import { projectCursorTeam, sha256 } from "./index";
import { isDeepStrictEqual } from "node:util";

function stat(file: string) {
  try { return lstatSync(file); } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}
/** Reject symlinks/junctions in all existing ancestors, including the root. */
export function safePath(root: string, relative: string): string {
  if (!relative || relative.includes("\\") || relative.includes(":") || relative.split("/").some(p => !p || p === "." || p === "..")) throw new Error(`Unsafe relative path: ${relative}`);
  const absoluteRoot = path.resolve(root);
  const dest = path.resolve(absoluteRoot, relative);
  if (!dest.startsWith(`${absoluteRoot}${path.sep}`)) throw new Error(`Path escapes root: ${relative}`);
  for (let current = dest; ; current = path.dirname(current)) {
    const existing = stat(current);
    if (existing?.isSymbolicLink()) throw new Error(`Symlink/junction refused: ${current}`);
    if (current !== dest && existing && !existing.isDirectory()) throw new Error(`Non-directory ancestor: ${current}`);
    if (path.dirname(current) === current) break;
  }
  return dest;
}
export function writeNewFiles(root: string, files: Record<string, string>): void {
  const entries = Object.entries(files).map(([relative, contents]) => ({ dest: safePath(root, relative), contents }));
  // Preflight the complete set before creating anything. Still use wx against file races.
  for (const { dest } of entries) if (stat(dest)) throw new Error(`Refusing to overwrite: ${dest}`);
  for (const { dest, contents } of entries) {
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, contents, { encoding: "utf8", flag: "wx" });
  }
}
export function writeProjection(root: string, projection: CursorProjection): void {
  // A preview must have a fresh directory; partial failures are retained for inspection.
  if (stat(root)) throw new Error(`Projection output must not exist: ${root}`);
  const { files, ...metadata } = projection;
  const receipt = { ...metadata, hashes: Object.fromEntries(Object.entries(files).map(([name, value]) => [name, sha256(value)])) };
  writeNewFiles(root, { ...files, "crewbee-projection.json": `${JSON.stringify(receipt, null, 2)}\n` });
}
export function readVerifiedProjection(root: string): { metadata: Omit<CursorProjection, "files">; files: Record<string, string> } {
  const receiptPath = safePath(root, "crewbee-projection.json");
  const receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
  if (receipt.schemaVersion !== 1 || !receipt.hashes || typeof receipt.hashes !== "object" || Array.isArray(receipt.hashes)) throw new Error("Invalid projection receipt.");
  // Hashes alone do not bind the receipt identity, options, diagnostics or file set.
  // Recompute this adapter's projection from the portable source, then compare it all.
  const source = JSON.parse(readFileSync(safePath(root, "crewbee-source.json"), "utf8"));
  const { files: expectedFiles, ...expectedMetadata } = projectCursorTeam(source, receipt.options);
  const expectedHashes = Object.fromEntries(Object.entries(expectedFiles).map(([name, text]) => [name, sha256(text)]));
  const { hashes, ...metadata } = receipt;
  // JSON roundtrip removes optional undefined properties from the typed projection.
  if (!isDeepStrictEqual(metadata, JSON.parse(JSON.stringify(expectedMetadata))) || !isDeepStrictEqual(hashes, expectedHashes)) {
    throw new Error("Projection receipt does not match source, options or expected files.");
  }
  const actualFiles: string[] = [];
  const walk = (prefix = "") => {
    const dir = prefix ? safePath(root, prefix.slice(0, -1)) : root;
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const name = `${prefix}${item.name}`;
      safePath(root, name);
      if (item.isDirectory()) walk(`${name}/`);
      else if (item.isFile()) actualFiles.push(name);
      else throw new Error(`Unexpected non-regular projection entry: ${name}`);
    }
  };
  walk();
  if (!isDeepStrictEqual(actualFiles.sort(), [...Object.keys(expectedFiles), "crewbee-projection.json"].sort())) {
    throw new Error("Projection file set differs from generated assets.");
  }
  for (const [name, expected] of Object.entries(expectedHashes)) {
    if (sha256(readFileSync(safePath(root, name))) !== expected) throw new Error(`Projection drift: ${name}`);
  }
  return { metadata: expectedMetadata, files: expectedFiles };
}
export function planProjectInstall(projectionRoot: string, projectRoot: string) {
  const { metadata, files } = readVerifiedProjection(projectionRoot);
  if (metadata.options.layout !== "project") throw new Error("Use project layout for project installation; plugin previews load through Cursor --plugin-dir or Import from Disk.");
  const plan = Object.entries(files).filter(([name]) => name.startsWith(".cursor/")).map(([relative, contents]) => {
    const dest = safePath(projectRoot, relative);
    const existing = stat(dest);
    const state = !existing ? "add" : existing.isFile() && sha256(readFileSync(dest)) === sha256(contents) ? "unchanged" : "conflict";
    return { relative, state, sha256: sha256(contents) };
  });
  return { metadata, files, plan };
}
export function installProject(projectionRoot: string, projectRoot: string, acceptAdvisory = false): void {
  const { metadata, files, plan } = planProjectInstall(projectionRoot, projectRoot);
  if (metadata.diagnostics.length && !acceptAdvisory) throw new Error("Read crewbee-diagnostics.json, then explicitly pass --accept-advisory only for non-mandatory constraints.");
  if (plan.some(p => p.state === "conflict")) throw new Error("Install conflict: existing configuration differs. Review plan; no files overwritten.");
  // Receipt is also immutable. It records the installed set for review/rollback.
  const receipt = `.crewbee/cursor/receipts/${metadata.team.id}-${metadata.team.sha256.slice(0, 16)}.json`;
  const additions = Object.fromEntries(plan.filter(p => p.state === "add").map(p => [p.relative, files[p.relative]!]));
  const receiptData = {
    team: metadata.team,
    options: metadata.options,
    files: plan.map(({ relative, sha256: hash }) => ({ relative, sha256: hash })),
  };
  const receiptFile = safePath(projectRoot, receipt);
  const oldReceipt = stat(receiptFile);
  if (oldReceipt) {
    if (!oldReceipt.isFile()) throw new Error("Install receipt conflict.");
    const { addedFiles, ...previous } = JSON.parse(readFileSync(receiptFile, "utf8"));
    const planned = new Set(plan.map(({ relative }) => relative));
    // Older receipts have no ownership record. Preserve them and make no ownership claim.
    if (!isDeepStrictEqual(previous, receiptData) || (addedFiles !== undefined && (
      !Array.isArray(addedFiles) || new Set(addedFiles).size !== addedFiles.length ||
      addedFiles.some(file => typeof file !== "string" || !planned.has(file))
    ))) throw new Error("Install receipt conflict.");
  } else {
    additions[receipt] = `${JSON.stringify({ ...receiptData, addedFiles: Object.keys(additions) }, null, 2)}\n`;
  }
  writeNewFiles(projectRoot, additions);
}
/** Copy authoring assets without modifying the original Team or following links. */
export function copyTeam(source: string, destination: string): void {
  if (stat(destination)) throw new Error("Team copy destination must not exist.");
  const files: Record<string, string> = {};
  for (const item of readdirSync(source, { withFileTypes: true })) {
    if (!/^(team\.(manifest|policy)\.yaml|.+\.agent\.md|TEAM\.md|README\.md)$/.test(item.name)) continue;
    if (!item.isFile()) throw new Error(`Team source must be a regular file: ${item.name}`);
    files[item.name] = readFileSync(safePath(source, item.name), "utf8");
  }
  if (!files["team.manifest.yaml"] || !files["team.policy.yaml"]) throw new Error("Missing Team manifest/policy.");
  writeNewFiles(destination, files);
}
