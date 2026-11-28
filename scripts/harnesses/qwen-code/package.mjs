import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { assertCurrentBuild } from "./build-state.mjs";
import { writePackage } from "./package-output.mjs";

const args = process.argv.slice(2);
const options = {};
for (let i = 0; i < args.length; i += 2) {
  if (!["--team", "--binding", "--out"].includes(args[i]) || !args[i + 1] || options[args[i]]) throw new Error("Usage: --team DIR --binding FILE --out NEW-DIR");
  options[args[i]] = args[i + 1];
}
if (!options["--team"] || !options["--binding"] || !options["--out"]) throw new Error("Explicit --team, --binding and --out are required");
const output = resolve(options["--out"]);
if (existsSync(output)) throw new Error("Output already exists; choose a new version directory. No overwrite or cleanup performed.");
assertCurrentBuild();
const { projectQwenTeam } = await import("../../../.artifacts/harnesses/qwen-code/build/adapters/qwen-code/index.mjs");
const { loadTeamDefinitionFromDirectoryWithIssues } = await import("../../../.artifacts/harnesses/qwen-code/build/agent-teams/filesystem.mjs");
const loaded = loadTeamDefinitionFromDirectoryWithIssues(resolve(options["--team"]), process.cwd(), { strictBody: true });
if (loaded.issues.length || !loaded.team.policy) throw new Error("Incomplete Team: " + JSON.stringify(loaded.issues));
const projection = projectQwenTeam(loaded.team, JSON.parse(readFileSync(options["--binding"], "utf8")));
writePackage(projection, output);
console.log(JSON.stringify({ output, files: Object.keys(projection.files), sourceHash: projection.contract.sourceHash }, null, 2));
