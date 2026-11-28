import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { type CodexProjection, sha256 } from "./projection";

function relativeFile(root: string, relative: string): string {
  if (!relative || relative.includes("\\") || path.posix.isAbsolute(relative) || relative.split("/").some((part) => !part || part === "." || part === ".." || part.includes(":"))) throw new Error(`Unsafe artifact path: ${relative}`);
  return path.join(root, ...relative.split("/"));
}

function rejectSymlinkAncestors(target: string): void {
  let cursor = path.resolve(target);
  while (true) {
    if (existsSync(cursor) && lstatSync(cursor).isSymbolicLink()) throw new Error(`Symlink output ancestor rejected: ${cursor}`);
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
}

/** Fresh output only: never edits user configuration, existing files or previous versions. */
export function writeCodexArtifact(projection: CodexProjection, outputRoot: string): void {
  if (projection.diagnostics.some((item) => item.level === "error")) throw new Error(`Projection blocked: ${projection.diagnostics.filter((item) => item.level === "error").map((item) => item.code).join(", ")}`);
  const root = path.resolve(outputRoot);
  rejectSymlinkAncestors(root);
  if (existsSync(root)) throw new Error(`Output already exists; use a fresh versioned directory: ${root}`);
  const entries = Object.entries(projection.files);
  for (const [relative] of entries) relativeFile(root, relative);
  mkdirSync(root, { recursive: true });
  for (const [relative, content] of entries) {
    const target = relativeFile(root, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content, { encoding: "utf8", flag: "wx" });
  }
  writeFileSync(path.join(root, "crewbee-codex-receipt.json"), JSON.stringify({
    schemaVersion: 1, adapterVersion: projection.adapterVersion, teamId: projection.teamId,
    teamVersion: projection.teamVersion, sourceDigest: projection.sourceDigest, mode: projection.mode,
    files: Object.fromEntries(entries.map(([relative, content]) => [relative, sha256(content)])),
  }, null, 2) + "\n", { flag: "wx" });
}

/** Integrity, not authenticity: compare receipt hash via a trusted release channel. */
export function verifyCodexArtifact(outputRoot: string): { teamId: string; fileCount: number } {
  const root = path.resolve(outputRoot);
  rejectSymlinkAncestors(root);
  const receiptPath = path.join(root, "crewbee-codex-receipt.json");
  rejectSymlinkAncestors(receiptPath);
  const receipt = JSON.parse(readFileSync(receiptPath, "utf8"));
  if (receipt.schemaVersion !== 1 || typeof receipt.teamId !== "string" || !receipt.files || typeof receipt.files !== "object" || Array.isArray(receipt.files) || !Object.keys(receipt.files).length) throw new Error("Invalid artifact receipt");
  const expected = new Set(["crewbee-codex-receipt.json", ...Object.keys(receipt.files)]);
  for (const [relative, digest] of Object.entries(receipt.files)) {
    const target = relativeFile(root, relative);
    rejectSymlinkAncestors(target);
    if (typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest) || sha256(readFileSync(target, "utf8")) !== digest) throw new Error(`Artifact drift: ${relative}`);
  }
  const walk = (dir: string, prefix = ""): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relative = prefix + entry.name;
      if (entry.isSymbolicLink()) throw new Error(`Symlink artifact rejected: ${relative}`);
      if (entry.isDirectory()) walk(path.join(dir, entry.name), relative + "/");
      else if (!expected.has(relative)) throw new Error(`Untracked artifact: ${relative}`);
    }
  };
  walk(root);
  return { teamId: receipt.teamId, fileCount: Object.keys(receipt.files).length };
}
