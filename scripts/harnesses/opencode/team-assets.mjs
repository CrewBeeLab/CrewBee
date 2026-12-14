import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export function prepareTeamProject(template, output) {
  if (!["general-team", "wukong-team", "template-team"].includes(template)) throw new Error("Choose general-team, wukong-team, or template-team.");
  const destination = path.resolve(output);
  // Atomic exclusive mkdir refuses existing user directories; no merge/overwrite mode.
  mkdirSync(destination);
  const configRoot = path.join(destination, ".crewbee");
  const teams = path.join(configRoot, "teams");
  mkdirSync(teams, { recursive: true });
  cpSync(path.join(root, "templates", "teams", template), path.join(teams, template), { recursive: true, errorOnExist: true, force: false });
  writeFileSync(path.join(configRoot, "crewbee.json"), JSON.stringify({ config_version: 2, teams: [{ path: `@teams/${template}`, enabled: true, priority: 0 }] }, null, 2) + "\n", { flag: "wx" });
  return destination;
}

export function inspectTeamProject(buildRoot, project, globalConfigRoot, teamId) {
  const require = createRequire(import.meta.url);
  const { inspectOpenCodeTeams } = require(path.join(path.resolve(buildRoot), "dist/src/adapters/opencode/team-inspection.js"));
  return inspectOpenCodeTeams({ projectWorktree: path.resolve(project), globalConfigRoot: path.resolve(globalConfigRoot), teamId });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [command, ...args] = process.argv.slice(2);
    if (command === "prepare" && args.length === 2) {
      console.log(JSON.stringify({ project: prepareTeamProject(...args), installed: false }));
    } else if (command === "inspect" && (args.length === 3 || args.length === 4)) {
      const report = inspectTeamProject(...args);
      console.log(JSON.stringify(report, null, 2));
      if (report.issues.some((issue) => issue.level === "error" || issue.code === "team_load_failed")) process.exitCode = 1;
    } else {
      throw new Error("Usage: team-assets.mjs prepare <template> <NEW project directory> | inspect <build package root> <project> <global config root> [exact team id]");
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
