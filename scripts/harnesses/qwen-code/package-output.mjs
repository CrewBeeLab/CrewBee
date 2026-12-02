import { mkdirSync, readFileSync, writeFileSync, lstatSync, renameSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

const digest = (value) => createHash("sha256").update(value).digest("hex");
// The generator has a closed filename vocabulary. Never archive arbitrary source directories.
const allowed = /^(qwen-extension\.json|crewbee-projection\.json|agents\/[a-z][a-z0-9-]{0,79}\.md|commands\/crewbee\/[a-z][a-z0-9-]{0,79}\.md)$/;
export function rejectLinkedAncestors(path) {
  for (let current = path; ; current = dirname(current)) {
    try {
      if (lstatSync(current).isSymbolicLink()) throw new Error(`Linked output path is not supported: ${current}`);
    } catch (error) { if (error.code !== "ENOENT") throw error; }
    if (dirname(current) === current) break;
  }
}
export function writePackage(projection, requestedOutput, { runTar = spawnSync } = {}) {
  const output = resolve(requestedOutput);
  rejectLinkedAncestors(output);
  const files = { ...projection.files };
  const names = Object.keys(files);
  if (!names.length || names.some(name => !allowed.test(name)) || !names.includes("qwen-extension.json")) {
    throw new Error("Unexpected projection filename; refusing archive");
  }
  // Bundle the repository license with the distributed Team projection.
  files.LICENSE = readFileSync(new URL("../../../LICENSE", import.meta.url));
  files["checksums.json"] = JSON.stringify(
    Object.fromEntries(Object.entries(files).map(([name, content]) => [name, digest(content)])),
    null, 2,
  ) + "\n";
  mkdirSync(dirname(output), { recursive: true });
  // Exclusive directory claim also rejects files, existing outputs and dangling symlinks.
  mkdirSync(output);
  const staging = resolve(output, ".pending-extension");
  for (const [name, content] of Object.entries(files)) {
    const dest = resolve(staging, name);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content, { flag: "wx" });
  }
  const partial = resolve(output, "crewbee-qwen-code.tar.gz.partial");
  const result = runTar("tar", ["-czf", partial, "-C", staging, "--", ...Object.keys(files)],
    { stdio: "inherit", shell: false, windowsHide: true });
  if (result.status !== 0) throw new Error("tar packaging failed; only pending diagnostics retained, choose a new output directory");
  writeFileSync(resolve(output, "archive.sha256"), digest(readFileSync(partial)) + "\n", { flag: "wx" });
  renameSync(staging, resolve(output, "extension"));
  // Publish the conventional archive name last, after successful tar and checksum.
  renameSync(partial, resolve(output, "crewbee-qwen-code.tar.gz"));
}
