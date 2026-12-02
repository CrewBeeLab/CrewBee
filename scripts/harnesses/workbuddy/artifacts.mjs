import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, readFileSync, lstatSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { validateLicensing } from "./licensing.mjs";

export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0); }
  return (crc ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const head = Buffer.alloc(4); head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}
// Deterministic test placeholders, deliberately not marketplace artwork.
export function placeholderAvatar(seed) {
  const color = createHash("sha256").update(seed).digest();
  const raw = Buffer.alloc(512 * (1 + 512 * 3));
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const p = y * 1537 + 1 + x * 3;
    const foreground = (x - 256) ** 2 + (y - 256) ** 2 < 160 ** 2;
    raw[p] = foreground ? color[0] : 245;
    raw[p + 1] = foreground ? color[1] : 245;
    raw[p + 2] = foreground ? color[2] : 245;
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(512, 0); header.writeUInt32BE(512, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
export function validateAvatar(bytes) {
  if (bytes.length > 500 * 1024 || bytes.length < 45 || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) || bytes.readUInt32BE(16) !== 512 || bytes.readUInt32BE(20) !== 512) throw new Error("Avatar must be a 512x512 PNG <=500KB");
  let end = false;
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    if (offset + length + 12 > bytes.length || crc32(bytes.subarray(offset + 4, offset + 8 + length)) !== bytes.readUInt32BE(offset + 8 + length)) throw new Error("Invalid PNG chunk");
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    offset += length + 12;
    if (type === "IEND") { if (offset !== bytes.length) throw new Error("Trailing PNG data"); end = true; }
  }
  if (!end) throw new Error("Incomplete PNG");
}
function safeName(name) {
  if (typeof name !== "string" || name.includes("\\") || name.includes(":") || name.startsWith("/") || name.split("/").some((p) => !p || p === "." || p === "..")) throw new Error(`Unsafe package path: ${name}`);
}
function packageFileNames(manifest) {
  // The checksum file is an integrity record, not authority to include arbitrary files.
  const names = [".codebuddy-plugin/plugin.json", "settings.json", "crewbee-projection.json", "README.md"];
  if (manifest.license != null) names.push("LICENSE");
  if (!Array.isArray(manifest.agents) || !Array.isArray(manifest.members)) throw new Error("Invalid native inventory");
  for (const name of manifest.agents) {
    if (typeof name !== "string" || !/^\.\/agents\/[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(name)) throw new Error("Invalid native agent path");
    names.push(name.slice(2));
  }
  for (const name of [manifest.avatar, ...manifest.members.map((member) => member.avatar)]) {
    if (typeof name !== "string" || !/^avatars\/[a-z0-9]+(?:-[a-z0-9]+)*\.png$/.test(name)) throw new Error("Invalid native avatar path");
    names.push(name);
  }
  if (new Set(names).size !== names.length) throw new Error("Duplicate native package path");
  return names.sort();
}
export function listFiles(root, prefix = "") {
  const paths = [];
  for (const entry of readdirSync(path.join(root, prefix))) {
    const name = prefix ? `${prefix}/${entry}` : entry;
    safeName(name);
    const stat = lstatSync(path.join(root, name));
    if (stat.isSymbolicLink()) throw new Error("Symlinks are not allowed in a package");
    if (stat.isDirectory()) paths.push(...listFiles(root, name));
    else if (stat.isFile()) paths.push(name);
    else throw new Error("Unsupported package file");
  }
  return paths.sort();
}
export function writePackage(projection, destination, avatarRoot, licensing = { id: null, source: "unknown" }) {
  // Caller supplies a NEW directory. Never overwrite an installed or manually edited package.
  validateLicensing(licensing, licensing.notice);
  const manifest = JSON.parse(projection.files[".codebuddy-plugin/plugin.json"]);
  if (licensing.id) manifest.license = licensing.id;
  else delete manifest.license;
  const contents = { ...projection.files, ".codebuddy-plugin/plugin.json": JSON.stringify(manifest, null, 2) + "\n" };
  if (licensing.notice !== undefined) contents.LICENSE = licensing.notice;
  Object.keys(contents).forEach(safeName);
  const expected = packageFileNames(manifest);
  for (const name of [manifest.avatar, ...manifest.members.map((m) => m.avatar)]) {
    const file = avatarRoot ? path.join(avatarRoot, path.basename(name)) : undefined;
    if (file && (!lstatSync(file).isFile() || lstatSync(file).isSymbolicLink())) throw new Error("Avatar must be a regular file");
    const bytes = file ? readFileSync(file) : placeholderAvatar(name);
    validateAvatar(bytes); contents[name] = bytes;
  }
  const projectionInfo = JSON.parse(contents["crewbee-projection.json"]);
  projectionInfo.placeholderAvatars = !avatarRoot;
  projectionInfo.licenseSource = licensing.source;
  contents["crewbee-projection.json"] = JSON.stringify(projectionInfo, null, 2) + "\n";
  Object.keys(contents).forEach(safeName);
  if (JSON.stringify(Object.keys(contents).sort()) !== JSON.stringify(expected)) throw new Error("Native package allowlist mismatch");
  mkdirSync(destination); // EEXIST is intentional, including symlinks.
  for (const [name, content] of Object.entries(contents)) {
    mkdirSync(path.dirname(path.join(destination, name)), { recursive: true });
    writeFileSync(path.join(destination, name), content, { flag: "wx" });
  }
  const checksums = Object.fromEntries(Object.keys(contents).sort().map((name) => [name, hash(contents[name])]));
  writeFileSync(path.join(destination, "checksums.json"), JSON.stringify(checksums, null, 2) + "\n", { flag: "wx" });
  return verifyPackage(destination);
}
export function verifyPackage(root) {
  if (!lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink()) throw new Error("Package root must be a regular directory");
  const names = listFiles(root);
  return verifyExpertFiles(Object.fromEntries(names.map((name) => [name, readFileSync(path.join(root, name))])));
}
export function verifyExpertFiles(files) {
  const names = Object.keys(files).sort();
  const read = (name) => { safeName(name); if (!Object.hasOwn(files, name)) throw new Error(`Missing package file: ${name}`); return files[name]; };
  const sums = JSON.parse(read("checksums.json"));
  if (JSON.stringify(Object.keys(sums).sort()) !== JSON.stringify(names.filter((name) => name !== "checksums.json"))) throw new Error("Package file inventory mismatch");
  for (const [name, expected] of Object.entries(sums)) if (hash(read(name)) !== expected) throw new Error(`Checksum mismatch: ${name}`);
  const manifest = JSON.parse(read(".codebuddy-plugin/plugin.json"));
  const projection = JSON.parse(read("crewbee-projection.json"));
  if (JSON.stringify(names) !== JSON.stringify([...packageFileNames(manifest), "checksums.json"].sort())) throw new Error("Native package allowlist mismatch");
  const settings = JSON.parse(read("settings.json"));
  validateLicensing({ id: manifest.license, source: projection.licenseSource }, files.LICENSE);
  if (manifest.expertType !== "team" || manifest.plugin !== manifest.name || settings.agent !== manifest.agentName || manifest.teamInfo.leadAgent !== manifest.agentName) throw new Error("Inconsistent team entry point");
  if (!manifest.agentName.startsWith(`${manifest.name}-`) || !manifest.agentName.endsWith("-team-lead")) throw new Error("Unscoped team lead");
  const owners = manifest.members.filter((m) => m.role === "lead");
  if (owners.length !== 1 || owners[0].id !== manifest.agentName || manifest.members.some(m => !["lead", "member"].includes(m.role))) throw new Error("Expected exactly one matching lead");
  if (new Set(manifest.members.map((m) => m.id)).size !== manifest.members.length) throw new Error("Duplicate member");
  const members = manifest.members.filter((m) => m.role === "member").map((m) => m.id);
  if (JSON.stringify(members) !== JSON.stringify(manifest.teamInfo.memberAgents)) throw new Error("Member roster mismatch");
  if (JSON.stringify(manifest.profession) !== JSON.stringify(manifest.displayName) || JSON.stringify(manifest.defaultInitPrompt) !== JSON.stringify(manifest.quickPrompts[0])) throw new Error("Display metadata mismatch");
  if (manifest.tags.length !== 3 || manifest.quickPrompts.length !== 3) throw new Error("Expected three tags and prompts");
  if (manifest.agents.length !== manifest.members.length) throw new Error("Agent file inventory mismatch");
  for (const member of manifest.members) {
    const filename = `agents/${member.id}.md`;
    if (!manifest.agents.includes(`./${filename}`)) throw new Error("Undeclared agent file");
    const document = read(filename).toString("utf8");
    const front = document.match(/^---\n([\s\S]*?)\n---\n/);
    if (!front) throw new Error("Missing agent frontmatter");
    const meta = parse(front[1]);
    if (meta.name !== member.id || "tools" in meta || "permission" in meta || "model" in meta) throw new Error("Invalid WorkBuddy agent frontmatter");
    validateAvatar(read(member.avatar));
  }
  validateAvatar(read(manifest.avatar));
  return { fileCount: names.length, manifest, projection, checksumsSha256: hash(read("checksums.json")) };
}
