import { createRequire } from "node:module";
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAdapter, outputRoot, repoRoot } from "./build.mjs";
import { writePackage, hash } from "./artifacts.mjs";
import { validVersion } from "./version.mjs";
import { resolveLicensing, selectSource } from "./licensing.mjs";

const sampleMetadata = path.join(repoRoot, "integrations", "workbuddy", "metadata.example.json");

export function parseArgs(argv) {
  const result = {};
  const accepted = new Set(["team-dir", "embedded", "sample", "metadata", "out", "avatars", "mode", "license", "license-file"]);
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, "");
    if (!argv[i]?.startsWith("--") || !accepted.has(key) || !argv[i + 1] || argv[i + 1].startsWith("--") || key in result) throw new Error("Expected unique WorkBuddy Expert Team option and value pairs");
    result[key] = argv[i + 1];
  }
  if (!result.metadata) throw new Error("Provide --metadata");
  selectSource({ teamDir: result["team-dir"], embedded: result.embedded, sample: result.sample });
  if (result.mode && !["strict", "preview"].includes(result.mode)) throw new Error("Invalid mode");
  return result;
}
export async function pack(options) {
  const selected = selectSource({ teamDir: options["team-dir"], embedded: options.embedded, sample: options.sample });
  const metadataPath = path.resolve(options.metadata);
  const licensing = resolveLicensing({
    ...selected, customAssets: !!options.avatars || metadataPath !== sampleMetadata,
    license: options.license, licenseFile: options["license-file"],
  });
  const require = createRequire(import.meta.url);
  const { projectWorkBuddyTeam, loadWorkBuddyTeam } = require(await buildAdapter());
  const team = loadWorkBuddyTeam(selected.input);
  const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
  if (!validVersion(metadata.version)) throw new Error("Expert Team metadata requires a WorkBuddy SemVer");
  const projection = projectWorkBuddyTeam({ team, metadata, mode: options.mode ?? "strict" });
  mkdirSync(path.join(outputRoot, "packages"), { recursive: true });
  const root = options.out ? path.resolve(options.out) : mkdtempSync(path.join(outputRoot, "packages", "candidate-"));
  if (options.out) mkdirSync(root); // refuses existing directories
  const directory = path.join(root, projection.packageName);
  const report = writePackage(projection, directory, options.avatars && path.resolve(options.avatars), licensing);
  const archive = path.join(root, `${projection.packageName}-${projection.version}.zip`);
  const zip = spawnSync("python", [fileURLToPath(new URL("./zip-package.py", import.meta.url)), directory, archive], { encoding: "utf8", windowsHide: true });
  if (zip.error || zip.status !== 0) throw new Error(zip.error?.message ?? zip.stderr ?? "ZIP failed");
  const sha256 = hash(readFileSync(archive));
  writeFileSync(`${archive}.sha256`, `${sha256}  ${path.basename(archive)}\n`, { flag: "wx" });
  return { directory, archive, sha256, fileCount: report.fileCount, mode: projection.mode, hostVerified: false, errors: projection.diagnostics.filter((d) => d.severity === "error").length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await pack(parseArgs(process.argv.slice(2))), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
