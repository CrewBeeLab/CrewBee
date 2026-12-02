import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildAdapter, outputRoot, repoRoot } from "./build.mjs";
import { hash } from "./artifacts.mjs";
import { resolveLicensing, selectSource } from "./licensing.mjs";
import { defaultPreviewVersion, validVersion } from "./version.mjs";

function readOptions(args) {
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const [key, value] = args.slice(i, i + 2);
    if (!["--team-dir", "--embedded", "--sample", "--out", "--version", "--license", "--license-file"].includes(key) || key in options || !value?.trim() || value.startsWith("--")) {
      throw new Error("Usage: node pack-project.mjs (--team-dir DIR | --sample general-team | --embedded coding-team) [--out NEW_DIR] [--version SEMVER] [--license ID --license-file FILE]");
    }
    options[key] = value;
  }
  const version = options["--version"] ?? defaultPreviewVersion;
  return {
    source: { teamDir: options["--team-dir"], embedded: options["--embedded"], sample: options["--sample"] },
    out: options["--out"], version, license: options["--license"], licenseFile: options["--license-file"],
  };
}

export async function packProject({ source, out, version, license, licenseFile }) {
  if (!validVersion(version) || !version.includes("-")) throw new Error("Project archive requires a WorkBuddy preview SemVer");
  const selected = selectSource(source);
  const licensing = resolveLicensing({ ...selected, license, licenseFile });
  const require = createRequire(import.meta.url);
  const { projectWorkBuddyWorkspace, loadWorkBuddyTeam } = require(await buildAdapter());
  const project = projectWorkBuddyWorkspace(loadWorkBuddyTeam(selected.input));
  const files = {
    ...project.files,
    "crewbee-project.json": JSON.stringify({
      ...JSON.parse(project.files["crewbee-project.json"]), releaseVersion: version,
      license: licensing.id, licenseSource: licensing.source,
    }, null, 2) + "\n",
    ...(licensing.notice === undefined ? {} : { LICENSE: licensing.notice }),
    "README.md": readFileSync(path.join(repoRoot, "integrations/workbuddy/project-preview.md"), "utf8")
      .replaceAll("\r\n", "\n").replaceAll("{{command}}", project.command),
  };
  const checksums = Object.fromEntries(Object.keys(files).sort().map((file) => [file, hash(files[file])]));
  const packages = path.join(outputRoot, "project-packages");
  if (!out) mkdirSync(packages, { recursive: true });
  const root = out ? path.resolve(out) : mkdtempSync(path.join(packages, "candidate-"));
  if (out) mkdirSync(root);
  const directory = path.join(root, project.packageName);
  mkdirSync(directory);
  const inventory = { ...files, "checksums.json": JSON.stringify(checksums, null, 2) + "\n" };
  for (const [file, content] of Object.entries(inventory)) {
    const destination = path.join(directory, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination, content, { flag: "wx" });
  }

  const archive = path.join(root, `${project.packageName}-preview.zip`);
  const helper = fileURLToPath(new URL("./zip-package.py", import.meta.url));
  const zip = spawnSync("python", [helper, directory, archive, "project"], { encoding: "utf8", windowsHide: true });
  if (zip.error || zip.status !== 0) throw new Error(zip.error?.message ?? zip.stderr ?? "ZIP failed");
  const sha256 = hash(readFileSync(archive));
  writeFileSync(`${archive}.sha256`, `${sha256}  ${path.basename(archive)}\n`, { flag: "wx" });
  return { directory, archive, sha256, version, command: `/${project.command}`, fileCount: Object.keys(inventory).length, hostVerified: false };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(await packProject(readOptions(process.argv.slice(2))), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
