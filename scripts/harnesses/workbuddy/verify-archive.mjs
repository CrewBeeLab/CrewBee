import { readFileSync, lstatSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { verifyExpertFiles } from "./artifacts.mjs";
import { validateLicensing } from "./licensing.mjs";
import { validVersion } from "./version.mjs";

const id = /^[a-z]+(?:-[a-z]+)*$/;
const sha256 = /^[a-f0-9]{64}$/;
const inspector = fileURLToPath(new URL("./zip-package.py", import.meta.url));
const text = (value) => typeof value === "string" && !!value.trim();
const bilingual = (value) => text(value?.en) && text(value?.zh);

function frontmatter(file) {
  const match = file?.toString("utf8").match(/^---\n([\s\S]+?)\n---\n([\s\S]+)$/);
  if (!match || !match[2].trim()) throw new Error("Missing project Markdown frontmatter or body");
  const header = parse(match[1]);
  if (!header || typeof header !== "object" || Array.isArray(header)) throw new Error("Invalid project Markdown frontmatter");
  return { header, body: match[2] };
}

function projectDetails(root, files) {
  const manifest = JSON.parse(files["crewbee-project.json"]);
  const { source, command, rule, leader, agentIds, releaseVersion } = manifest;
  if (manifest.schemaVersion !== 1 || manifest.hostVerified !== false ||
      !validVersion(releaseVersion) || !releaseVersion.includes("-") ||
      typeof source?.teamId !== "string" || !id.test(source.teamId) ||
      typeof source.teamVersion !== "string" || !source.teamVersion.trim() ||
      !sha256.test(source.normalizedSha256) || command !== `crewbee-${source.teamId}` ||
      root !== `${command}-workbuddy-project` || rule !== `.codebuddy/rules/${command}.md` ||
      !agentIds || typeof agentIds !== "object" || Array.isArray(agentIds) ||
      !Array.isArray(manifest.omitted) || !manifest.omitted.length ||
      manifest.omitted.some((item) => typeof item !== "string" || !item.trim())) {
    throw new Error("Invalid WorkBuddy project manifest");
  }
  validateLicensing({ id: manifest.license, source: manifest.licenseSource }, files.LICENSE);
  const roles = Object.values(agentIds);
  if (!roles.length || new Set(roles).size !== roles.length || !roles.includes(leader) ||
      Object.keys(agentIds).some((key) => !id.test(key) || agentIds[key] !== `${command}-${key}`)) {
    throw new Error("Invalid WorkBuddy project role inventory");
  }
  for (const role of roles) {
    const { header } = frontmatter(files[`.codebuddy/agents/${role}.md`]);
    if (Object.keys(header).sort().join(",") !== "description,name" || header.name !== role ||
        typeof header.description !== "string" || !header.description.trim()) throw new Error("Invalid project Agent frontmatter");
  }
  const { header, body } = frontmatter(files[`.codebuddy/commands/${command}.md`]);
  if (Object.keys(header).join(",") !== "description" || typeof header.description !== "string" ||
      !header.description.trim() || !body.includes("$ARGUMENTS") || !body.includes(rule) ||
      roles.some((role) => !body.includes(role)) || !files[rule]?.toString("utf8").trim()) {
    throw new Error("Invalid project command or rule");
  }
  return { manifest, version: releaseVersion };
}

export function verifyArchive(archive, kind) {
  if (!["project", "expert"].includes(kind)) throw new Error("Choose project or expert archive kind");
  const file = path.resolve(archive);
  const inspected = spawnSync("python", [inspector, "--inspect", file, kind], {
    encoding: "utf8", windowsHide: true, maxBuffer: 48 * 1024 * 1024,
  });
  if (inspected.error || inspected.status !== 0) throw new Error(inspected.error?.message ?? inspected.stderr.trim() ?? "Archive inspection failed");
  const parsed = JSON.parse(inspected.stdout);
  const files = Object.fromEntries(Object.entries(parsed.files).map(([name, content]) => [name, Buffer.from(content, "base64")]));
  if (!files["README.md"]?.toString("utf8").trim()) throw new Error("Missing package README");
  const sidecar = `${file}.sha256`;
  if (!lstatSync(sidecar).isFile() || lstatSync(sidecar).isSymbolicLink() ||
      readFileSync(sidecar, "utf8").trimEnd() !== `${parsed.sha256}  ${path.basename(file)}`) {
    throw new Error("Archive SHA256 sidecar does not match");
  }
  let details;
  if (kind === "project") {
    details = projectDetails(parsed.root, files);
  } else {
    const { manifest, projection, checksumsSha256 } = verifyExpertFiles(files);
    if (!validVersion(manifest.version) || manifest.name !== parsed.root || !id.test(manifest.name) ||
        !text(manifest.description) || !text(manifest.author?.name) ||
        !text(manifest.author?.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(manifest.author.email) ||
        !text(manifest.categoryId) || !bilingual(manifest.displayName) || !bilingual(manifest.displayDescription) ||
        [...manifest.displayDescription.zh].length < 40 || [...manifest.displayDescription.zh].length > 50 ||
        !manifest.tags.every(bilingual) || !manifest.quickPrompts.every(bilingual) ||
        !manifest.members.every((member) => bilingual(member.name) && bilingual(member.profession)) ||
        projection?.harness !== "workbuddy" || projection.schemaVersion !== 1 ||
        projection.hostVerified !== false || !["preview", "strict"].includes(projection.mode) ||
        typeof projection.placeholderAvatars !== "boolean" || !Array.isArray(projection.diagnostics)) {
      throw new Error("Invalid WorkBuddy Expert Team or projection metadata");
    }
    details = { manifest, projection, checksumsSha256, version: manifest.version };
  }
  return { archive: file, root: parsed.root, sha256: parsed.sha256, fileCount: Object.keys(files).length, kind, ...details };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [kind, archive, ...extra] = process.argv.slice(2);
    if (!kind || !archive || extra.length) throw new Error("Usage: node verify-archive.mjs project|expert ZIP");
    const { archive: filename, root, sha256: digest, fileCount, version } = verifyArchive(archive, kind);
    console.log(JSON.stringify({ archive: filename, root, sha256: digest, fileCount, version, kind, verification: "offline" }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
