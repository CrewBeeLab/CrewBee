import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { projectQwenTeam } from "../../../.artifacts/harnesses/qwen-code/build/adapters/qwen-code/index.mjs";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../../.artifacts/harnesses/qwen-code/build/agent-teams/filesystem.mjs";

const args = process.argv.slice(2);
const options = {};
for (let i = 0; i < args.length; i += 2) {
  if (!["--team", "--binding", "--out"].includes(args[i]) || !args[i + 1] || options[args[i]]) throw new Error("Usage: --team DIR --binding FILE --out NEW-DIR");
  options[args[i]] = args[i + 1];
}
if (!options["--team"] || !options["--binding"] || !options["--out"]) throw new Error("Explicit --team, --binding and --out are required");
const output = resolve(options["--out"]);
if (existsSync(output)) throw new Error("Output already exists; choose a new version directory. No overwrite or cleanup performed.");
const loaded = loadTeamDefinitionFromDirectoryWithIssues(resolve(options["--team"]));
if (loaded.issues.length || !loaded.team.policy) throw new Error("Incomplete Team: " + JSON.stringify(loaded.issues));
const projection = projectQwenTeam(loaded.team, JSON.parse(readFileSync(options["--binding"], "utf8")));
const hashes = Object.fromEntries(Object.entries(projection.files).map(([name, content]) => [name, createHash("sha256").update(content).digest("hex")]));
projection.files["checksums.json"] = JSON.stringify(hashes, null, 2) + "\n";
// Atomic directory claim prevents concurrent exports from mixing releases.
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const root = resolve(output, "extension");
for (const [name, content] of Object.entries(projection.files)) {
  const dest = resolve(root, name);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content, { flag: "wx" });
}
const archive = resolve(output, "crewbee-qwen-code.tar.gz");
const result = spawnSync("tar", ["-czf", archive, "-C", root, "."], { stdio: "inherit", shell: false });
if (result.status !== 0) throw new Error("tar packaging failed; retain output for diagnosis and retry with a new directory");
writeFileSync(resolve(output, "archive.sha256"), createHash("sha256").update(readFileSync(archive)).digest("hex") + "\n", { flag: "wx" });
console.log(JSON.stringify({ output, files: Object.keys(projection.files), sourceHash: projection.contract.sourceHash }, null, 2));
