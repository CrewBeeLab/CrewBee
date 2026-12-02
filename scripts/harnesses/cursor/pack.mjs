import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { root, output } from "./build.mjs";
import { pathToFileURL } from "node:url";
import { copyPackagedTemplate, createCheckedArchive } from "./package-files.mjs";

const { CURSOR_ADAPTER_VERSION, loadCursorTeam, projectCursorTeam } = await import(pathToFileURL(path.join(output, "adapter.mjs")));
const { writeProjection, readVerifiedProjection } = await import(pathToFileURL(path.join(output, "files.mjs")));
const releases = path.join(root, ".artifacts/harnesses/cursor/releases");
mkdirSync(releases, { recursive: true });
const run = mkdtempSync(path.join(releases, "candidate-"));
const stage = path.join(run, "crewbee-cursor");
mkdirSync(stage);
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const source = { version: CURSOR_ADAPTER_VERSION, sourceCommit: git("rev-parse", "HEAD"), sourceState: git("status", "--porcelain=v1") ? "dirty" : "clean" };
writeFileSync(path.join(stage, "crewbee-build-source.json"), JSON.stringify(source, null, 2) + "\n", { flag: "wx" });
const options = JSON.parse(readFileSync(path.join(root, "integrations/cursor/coding-preview.json"), "utf8"));
for (const layout of ["plugin", "project"]) {
  const preview = path.join(stage, layout);
  writeProjection(preview, projectCursorTeam(loadCursorTeam(), { ...options, layout }));
  readVerifiedProjection(preview);
}
cpSync(path.join(output, "crewbee-cursor.mjs"), path.join(stage, "crewbee-cursor.mjs"));
copyPackagedTemplate(path.join(root, "templates/teams/general-team"), path.join(stage, "templates/general-team"));
cpSync(path.join(root, "integrations/cursor/README.md"), path.join(stage, "README.md"));
cpSync(path.join(root, "LICENSE"), path.join(stage, "LICENSE"));
cpSync(path.join(root, "integrations/cursor/coding-preview.json"), path.join(stage, "cursor-options.json"));
cpSync(path.join(root, "integrations/cursor/general-project-options.json"), path.join(stage, "general-project-options.json"));
const hashes = {};
function walk(dir, prefix = "") {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = `${prefix}${entry.name}`;
    if (entry.isDirectory()) walk(path.join(dir, entry.name), `${relative}/`);
    else if (entry.isFile()) hashes[relative] = createHash("sha256").update(readFileSync(path.join(dir, entry.name))).digest("hex");
    else throw new Error(`Unexpected non-regular package entry ${relative}`);
  }
}
walk(stage);
writeFileSync(path.join(stage, "SHA256SUMS.json"), `${JSON.stringify(hashes, null, 2)}\n`, { flag: "wx" });
const report = createCheckedArchive(run, `crewbee-cursor-${CURSOR_ADAPTER_VERSION}.tgz`, (pending, archive) => {
  // Verify the transported artifact, not just the staging tree.
  const unpack = path.join(run, "unpacked"); mkdirSync(unpack);
  execFileSync("tar", ["-xzf", pending, "-C", unpack]);
  const unpacked = path.join(unpack, "crewbee-cursor");
  const shipped = JSON.parse(readFileSync(path.join(unpacked, "SHA256SUMS.json"), "utf8"));
  for (const [file, hash] of Object.entries(shipped)) {
    const actual = createHash("sha256").update(readFileSync(path.join(unpacked, file))).digest("hex");
    if (actual !== hash) throw new Error(`Packed artifact hash mismatch: ${file}`);
  }
  readVerifiedProjection(path.join(unpacked, "plugin"));
  readVerifiedProjection(path.join(unpacked, "project"));
  const cli = (...args) => execFileSync(process.execPath, [path.join(unpacked, "crewbee-cursor.mjs"), ...args], { cwd: unpacked, encoding: "utf8" });
  cli("--help");
  // Exercise the public README flow using only the extracted package and disposable paths.
  const work = path.join(run, "cli-smoke"); mkdirSync(work);
  const source = path.join(work, "my-team"), preview = path.join(work, "my-preview"), project = path.join(work, "workspace");
  cli("copy-team", "--from", "templates/general-team", "--out", source);
  cli("preview", "--team-dir", source, "--options", "general-project-options.json", "--out", preview);
  const verified = JSON.parse(cli("verify", "--from", preview));
  if (verified.team.id !== "general-team") throw new Error("Extracted CLI did not load the packaged General Team.");
  const plan = () => JSON.parse(cli("plan-install", "--from", preview, "--project", project)).plan;
  const before = plan();
  if (before.length === 0 || !before.every(({ state }) => state === "add")) throw new Error("Extracted CLI did not plan a new project installation.");
  cli("install", "--from", preview, "--project", project, "--accept-advisory");
  if (!plan().every(({ state }) => state === "unchanged")) throw new Error("Extracted CLI did not install the planned project files.");
  const archiveSha256 = createHash("sha256").update(readFileSync(pending)).digest("hex");
  writeFileSync(`${archive}.sha256`, `${archiveSha256}  ${path.basename(archive)}\n`, { flag: "wx" });
  const report = { ...source, archive: path.relative(root, archive).replaceAll("\\", "/"), archiveSha256, filesVerified: Object.keys(shipped).length, extractedCliSmoke: "passed", extractedGeneralProjectSmoke: "passed", hostExecution: "not-tested", published: false };
  writeFileSync(path.join(run, "pack-report.json"), `${JSON.stringify(report, null, 2)}\n`, { flag: "wx" });
  return report;
});
console.log(JSON.stringify(report, null, 2));
