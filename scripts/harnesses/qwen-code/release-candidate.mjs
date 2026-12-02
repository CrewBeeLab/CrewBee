import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export const archiveFile = "crewbee-qwen-code.tar.gz";
export const checksumFile = "archive.sha256";
export const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha256 = /^[a-f0-9]{64}$/;
const id = /^[a-z][a-z0-9-]{0,79}$/;
const decimal = "(?:0|[1-9][0-9]*)";
const prerelease = "(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)";
export const versionPattern = new RegExp(
  "^" + decimal + "\\." + decimal + "\\." + decimal + "(?:-" + prerelease + "(?:\\." + prerelease + ")*)?$",
);
const sizeLimit = 8 * 1024 * 1024;
const memberLimit = 128;
const license = new URL("../../../LICENSE", import.meta.url);

function assert(condition, code, detail) {
  if (!condition) throw Object.assign(new Error(detail), { code });
}

function json(text, label) {
  try {
    const result = JSON.parse(text);
    assert(result && typeof result === "object" && !Array.isArray(result), "invalid_schema", label + " must be an object");
    return result;
  } catch (error) {
    if (error.code) throw error;
    throw Object.assign(new Error(label + " must be valid JSON"), { code: "invalid_schema" });
  }
}

function readCandidateFile(path, limit) {
  let stat;
  try {
    stat = lstatSync(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    throw Object.assign(new Error("Required candidate file missing: " + path), { code: "candidate_file_missing" });
  }
  assert(stat.isFile() && stat.size > 0 && stat.size <= limit, "invalid_candidate_file",
    "Candidate inputs must be regular, nonempty files within the size limit: " + path);
  return readFileSync(path);
}

function listLines(bytes) {
  return bytes.toString("utf8").trimEnd().split(/\r?\n/);
}

function tar(args, bytes, member) {
  const env = { ...process.env };
  delete env.TAR_OPTIONS;
  try {
    return execFileSync("tar", [args, "-", ...(member ? ["--", member] : [])], {
      env, input: bytes, maxBuffer: sizeLimit, timeout: 30_000, windowsHide: true,
    });
  } catch {
    throw Object.assign(new Error("Cannot read a bounded tar.gz candidate"), { code: "invalid_archive" });
  }
}

function validateMarkdown(file, bytes, expectedName) {
  const match = bytes.toString("utf8").match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/);
  assert(match && match[2].trim(), "invalid_schema", file + " requires YAML frontmatter and a nonempty body");
  let metadata;
  try {
    metadata = parse(match[1], { maxAliasCount: 0 });
  } catch {
    throw Object.assign(new Error(file + " has invalid YAML frontmatter"), { code: "invalid_schema" });
  }
  assert(typeof metadata?.description === "string" && metadata.description.trim(), "invalid_schema",
    file + " requires a description");
  if (expectedName !== undefined) {
    assert(metadata.name === expectedName && Array.isArray(metadata.tools) && metadata.tools.length > 0 &&
      metadata.tools.every(tool => typeof tool === "string" && tool.trim() && tool !== "*") &&
      Array.isArray(metadata.disallowedTools) && metadata.disallowedTools.every(tool => typeof tool === "string"),
    "invalid_schema", file + " requires its matching name and explicit tool lists");
  }
}

export function inspectCandidate(directory, expectedVersion) {
  const archive = join(directory, archiveFile);
  const bytes = readCandidateFile(archive, sizeLimit);
  const checksum = readCandidateFile(join(directory, checksumFile), 128).toString("utf8").trim();
  assert(sha256.test(checksum) && checksum === digest(bytes), "archive_checksum_mismatch",
    "Archive SHA-256 must match archive.sha256");

  const files = listLines(tar("-tzf", bytes));
  const types = listLines(tar("-tvzf", bytes));
  const allowed = /^(qwen-extension\.json|crewbee-projection\.json|LICENSE|checksums\.json|agents\/[a-z][a-z0-9-]{0,79}\.md|commands\/crewbee\/[a-z][a-z0-9-]{0,79}\.md)$/;
  assert(files.length <= memberLimit && types.length === files.length && types.every(type => type.startsWith("-")) &&
    files.every(file => allowed.test(file)) && new Set(files).size === files.length,
  "archive_member_not_allowed", "Candidate contains an unexpected path, duplicate, or non-regular archive member");
  const contents = new Map();
  let totalBytes = 0;
  for (const file of files) {
    const data = tar("-xOzf", bytes, file);
    totalBytes += data.length;
    assert(totalBytes <= sizeLimit, "invalid_archive", "Expanded candidate exceeds the size limit");
    contents.set(file, data);
  }
  const required = file => {
    assert(contents.has(file), "archive_member_missing", "Missing archive member: " + file);
    return contents.get(file);
  };
  const manifest = json(required("qwen-extension.json"), "qwen-extension.json");
  const contract = json(required("crewbee-projection.json"), "crewbee-projection.json");
  assert(contract.schemaVersion === 1 && contract.hostVersion === "0.29.0" &&
    typeof contract.teamId === "string" && id.test(contract.teamId) &&
    typeof contract.sourceHash === "string" && sha256.test(contract.sourceHash) &&
    typeof contract.leader === "string" && id.test(contract.leader) &&
    Array.isArray(contract.members) && contract.members.length > 0 &&
    contract.members.every(member => typeof member === "string" && id.test(member) && member !== contract.leader) &&
    new Set(contract.members).size === contract.members.length,
  "invalid_schema", "Invalid CrewBee v1 projection identity for Qwen Code 0.29.0");
  assert(Object.keys(manifest).sort().join(",") === "description,name,version" &&
    manifest.name === "crewbee-" + contract.teamId && typeof manifest.description === "string" &&
    manifest.description.trim() && typeof manifest.version === "string" && versionPattern.test(manifest.version) &&
    manifest.version === contract.teamVersion,
  "invalid_schema", "Native manifest must match the projected Team identity and valid release version");
  assert(expectedVersion === undefined || expectedVersion === manifest.version, "version_mismatch",
    "Requested version must equal the packaged Team and extension version");
  const command = "commands/crewbee/" + contract.teamId + ".md";
  const memberPaths = contract.members.map(member => "agents/" + member + ".md");
  const expectedPaths = ["qwen-extension.json", "crewbee-projection.json", "LICENSE", command, ...memberPaths];
  assert(files.length === expectedPaths.length + 1 && expectedPaths.every(file => contents.has(file)),
    "archive_member_not_allowed", "Archive member paths must match the manifest and projected roster");
  const checksums = json(required("checksums.json"), "checksums.json");
  assert(Object.keys(checksums).length === expectedPaths.length &&
    expectedPaths.every(file => checksums[file] === digest(required(file))),
  "member_checksum_mismatch", "Every projected file and LICENSE must match checksums.json");
  const textWithLf = buffer => buffer.toString("utf8").replaceAll("\r\n", "\n");
  assert(textWithLf(required("LICENSE")) === textWithLf(readFileSync(license)), "license_mismatch",
    "Archive LICENSE must match the repository license");
  validateMarkdown(command, required(command));
  memberPaths.forEach((file, index) => validateMarkdown(file, required(file), contract.members[index]));
  return { bytes, checksum, manifest, contract, files: [...files].sort() };
}
