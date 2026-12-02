import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { codingNativeFiles, TEMPLATE_FILES } from "./package-files.mjs";

const root = "crewbee-cursor/";
const metadata = ["README.md", "crewbee-diagnostics.json", "crewbee-projection.json", "crewbee-source.json"];
export const previewArchiveFiles = [
  "LICENSE", "README.md", "crewbee-cursor.mjs", "cursor-options.json", "general-project-options.json",
  "crewbee-build-source.json",
  ...TEMPLATE_FILES.map(file => "templates/general-team/" + file),
  ...metadata.flatMap(file => ["plugin/" + file, "project/" + file]),
  ...codingNativeFiles.flatMap(file => ["plugin/" + file, "project/.cursor/" + file]),
  "plugin/.cursor-plugin/plugin.json",
].sort();
const hash = data => createHash("sha256").update(data).digest("hex");
const lines = output => output.trimEnd().split(/\r?\n/);
const sha = /^[a-f0-9]{64}$/;

export function verifyPreviewArchive(archive, { version, sourceCommit, sourceState = "clean" }) {
  const readTar = (...args) => execFileSync("tar", [...args, archive], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  const entries = lines(readTar("-tzf"));
  const types = lines(readTar("-tvzf"));
  if (entries.length !== types.length || new Set(entries).size !== entries.length) {
    throw new Error("Archive has duplicate or invalid entries.");
  }
  const allowedFiles = [...previewArchiveFiles, "SHA256SUMS.json"].map(file => root + file).sort();
  const allowedDirectories = new Set([root]);
  for (const file of allowedFiles) {
    const segments = file.split("/");
    for (let i = 1; i < segments.length; i++) allowedDirectories.add(segments.slice(0, i).join("/") + "/");
  }
  const fileNames = [];
  for (const [i, entry] of entries.entries()) {
    const type = types[i][0];
    if (type === "d" && allowedDirectories.has(entry)) continue;
    if (type === "-" && allowedFiles.includes(entry)) fileNames.push(entry);
    else throw new Error("Archive has an unexpected path or entry type: " + entry);
  }
  if (fileNames.sort().join("\n") !== allowedFiles.join("\n")) throw new Error("Archive file allowlist mismatch.");

  // Read exact entries to stdout. Preflight never extracts or executes the archive.
  const read = file => execFileSync("tar", ["-xOzf", archive, root + file], { maxBuffer: 16 * 1024 * 1024 });
  const hashes = JSON.parse(read("SHA256SUMS.json"));
  if (Object.keys(hashes).sort().join("\n") !== previewArchiveFiles.join("\n")) throw new Error("Archive checksum manifest does not cover the allowlist.");
  for (const file of previewArchiveFiles) {
    if (typeof hashes[file] !== "string" || !sha.test(hashes[file]) || hash(read(file)) !== hashes[file]) {
      throw new Error("Internal archive checksum mismatch: " + file);
    }
  }
  const manifest = JSON.parse(read("plugin/.cursor-plugin/plugin.json"));
  if (manifest.name !== "crewbee-coding-team" || manifest.version !== version || manifest.agents !== "./agents/" || manifest.skills !== "./skills/") {
    throw new Error("Archive native plugin manifest does not match the reviewed preview version.");
  }
  const identity = JSON.parse(read("crewbee-build-source.json"));
  if (identity.version !== version || identity.sourceCommit !== sourceCommit || identity.sourceState !== sourceState) {
    throw new Error("Archive provenance does not match the expected source commit and working state.");
  }
  return previewArchiveFiles.length;
}
