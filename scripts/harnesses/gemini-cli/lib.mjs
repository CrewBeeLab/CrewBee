import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const artifacts = path.join(root, "integrations/gemini-cli/.artifacts");
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}):\n${result.stdout ?? ""}${result.stderr ?? ""}`);
  return result.stdout;
}
export function build() {
  mkdirSync(artifacts, { recursive: true });
  const out = mkdtempSync(path.join(artifacts, "build-"));
  run(process.execPath, [createRequire(import.meta.url).resolve("typescript/bin/tsc"), "-p", "scripts/harnesses/gemini-cli/tsconfig.json", "--outDir", out]);
  return out;
}
export function adapter(out) {
  return createRequire(import.meta.url)(path.join(out, "src/adapters/gemini-cli/index.js"));
}
export function materialize(projection, destination) {
  // A new directory is mandatory: no generated/user files are overwritten.
  const files = { ...projection.files,
    "hooks/boundary.cjs": readFileSync(path.join(root, "integrations/gemini-cli/hooks/boundary.cjs"), "utf8"),
    "README.md": readFileSync(path.join(root, "integrations/gemini-cli/PREVIEW.md"), "utf8"),
    "LICENSE": readFileSync(path.join(root, "LICENSE"), "utf8"),
  };
  for (const name of Object.keys(files)) assertPackagePath(name);
  assertNoLinkedPath(destination);
  mkdirSync(path.dirname(destination), { recursive: true });
  mkdirSync(destination);
  const hashes = {};
  // The native entry manifest is the completion marker; publish it last.
  for (const [name, content] of Object.entries(files).filter(([name]) => name !== "gemini-extension.json").sort(([a], [b]) => a.localeCompare(b))) {
    const target = path.join(destination, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content, { flag: "wx" });
    hashes[name] = createHash("sha256").update(content).digest("hex");
  }
  hashes["gemini-extension.json"] = createHash("sha256").update(files["gemini-extension.json"]).digest("hex");
  writeFileSync(path.join(destination, "crewbee-files.json"), `${JSON.stringify(hashes, null, 2)}\n`, { flag: "wx" });
  writeFileSync(path.join(destination, "gemini-extension.json"), files["gemini-extension.json"], { flag: "wx" });
  return hashes;
}

// Reject existing links/junctions, including dangling links, before writing through them.
export function assertNoLinkedPath(target) {
  for (let current = path.resolve(target); ; current = path.dirname(current)) {
    try { if (lstatSync(current).isSymbolicLink()) throw new Error('Linked output path: ' + current); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (path.dirname(current) === current) break;
  }
}
function assertPackagePath(name) {
  if (!/^(?:gemini-extension\.json|GEMINI\.md|crewbee-(?:boundary|projection|files)\.json|README\.md|LICENSE|hooks\/(?:boundary\.cjs|hooks\.json)|policies\/crewbee\.toml|agents\/[a-z][a-z0-9-]{0,79}\.md|commands\/crewbee\/[a-z][a-z0-9-]{0,79}\.toml)$/.test(name)) {
    throw new Error('Unexpected package path: ' + name);
  }
}
export function packExtension(output, archive, tarRunner = run, stagingParent = path.dirname(archive)) {
  assertNoLinkedPath(output);
  assertNoLinkedPath(archive);
  assertNoLinkedPath(archive + '.sha256');
  for (const target of [archive, archive + '.sha256']) {
    try { lstatSync(target); throw new Error('Archive already exists: ' + target); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  const hashes = JSON.parse(readFileSync(path.join(output, 'crewbee-files.json'), 'utf8'));
  const names = [...Object.keys(hashes), 'crewbee-files.json'].sort();
  for (const name of names) assertPackagePath(name);
  const actual = [];
  function walk(directory, prefix = '') {
    for (const name of readdirSync(directory)) {
      const relative = prefix + name;
      const file = path.join(directory, name);
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) throw new Error('Linked package entry: ' + relative);
      if (stat.isDirectory()) walk(file, relative + '/');
      else if (stat.isFile()) actual.push(relative);
      else throw new Error('Non-file package entry: ' + relative);
    }
  }
  walk(output);
  if (JSON.stringify(actual.sort()) !== JSON.stringify(names)) throw new Error('Package inventory differs from generated manifest.');
  for (const [name, expected] of Object.entries(hashes)) {
    if (createHash('sha256').update(readFileSync(path.join(output, name))).digest('hex') !== expected) throw new Error('Package content changed: ' + name);
  }
  // Tar never receives the final name. Failed staging stays diagnostic-only.
  assertNoLinkedPath(stagingParent);
  const staging = mkdtempSync(path.join(stagingParent, '.crewbee-pack-incomplete-'));
  const stagedArchive = path.join(staging, 'payload.partial');
  tarRunner('tar', ['-czf', stagedArchive, '-C', output, '--', ...names]);
  const hash = createHash('sha256').update(readFileSync(stagedArchive)).digest('hex');
  const stagedChecksum = path.join(staging, 'checksum.partial');
  writeFileSync(stagedChecksum, hash + '  ' + path.basename(archive) + '\n', { flag: 'wx' });
  // Exclusive links publish complete files without replacing existing targets.
  linkSync(stagedChecksum, archive + '.sha256');
  linkSync(stagedArchive, archive);
  return hash;
}
