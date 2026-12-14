import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { loadCursorTeam, projectCursorTeam } from "./index";
import { copyTeam, installProject, planProjectInstall, readVerifiedProjection, writeProjection } from "./files";

function required(values: Record<string, string | boolean | undefined>, name: string): string {
  const value = values[name];
  if (typeof value !== "string" || !value) throw new Error(`--${name} is required.`);
  return value;
}
function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    "team-dir": { type: "string" }, options: { type: "string" }, out: { type: "string" }, from: { type: "string" },
    project: { type: "string" }, "accept-advisory": { type: "boolean" }, help: { type: "boolean" },
  } });
  const command = positionals[0];
  if (values.help || !command) {
    console.log("CrewBee Cursor preview\ncopy-team --from TEAM --out NEW_TEAM\npreview [--team-dir TEAM] [--options cursor.json] --out NEW_DIRECTORY\nverify --from PREVIEW\nplan-install --from PROJECT_PREVIEW --project WORKSPACE\ninstall --from PROJECT_PREVIEW --project WORKSPACE [--accept-advisory]\nDefault constraintMode=strict. This tool never launches models, changes existing files or publishes.");
    return;
  }
  if (positionals.length !== 1) throw new Error("Unexpected positional arguments.");
  switch (command) {
    case "copy-team": copyTeam(required(values, "from"), required(values, "out")); break;
    case "preview": {
      const options = values.options ? JSON.parse(readFileSync(values.options, "utf8")) : {};
      const projection = projectCursorTeam(loadCursorTeam(values["team-dir"]), options);
      writeProjection(required(values, "out"), projection);
      console.log(JSON.stringify({ team: projection.team, agents: projection.agents, diagnostics: projection.diagnostics }, null, 2));
      break;
    }
    case "verify": {
      const { metadata, files } = readVerifiedProjection(required(values, "from"));
      console.log(JSON.stringify({ team: metadata.team, verifiedFiles: Object.keys(files).length, hostExecution: "not-tested" }, null, 2));
      break;
    }
    case "plan-install": {
      const { metadata, plan } = planProjectInstall(required(values, "from"), required(values, "project"));
      console.log(JSON.stringify({ team: metadata.team, diagnostics: metadata.diagnostics, plan }, null, 2));
      break;
    }
    case "install": installProject(required(values, "from"), required(values, "project"), values["accept-advisory"]); break;
    default: throw new Error(`Unknown command: ${command}`);
  }
}
try { main(); } catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
