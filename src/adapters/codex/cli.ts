import path from "node:path";
import { parseArgs } from "node:util";
import { loadCodexLibrary, projectCodexTeam } from "./projection";
import { verifyCodexArtifact, writeCodexArtifact } from "./artifacts";

const help = `CrewBee Codex preview adapter\n\nlist|inspect|export --global-root PATH --project PATH [--team ID]\nexport additionally requires --out NEW_PATH [--mode strict|guidance]\nverify --out PATH\n\nExplicit roots are required. Default mode is strict; guidance records unsupported\nrequirements without pretending to enforce them. No model calls or user config edits.\n`;
try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    "global-root": { type: "string" }, project: { type: "string" }, team: { type: "string" },
    out: { type: "string" }, mode: { type: "string" }, help: { type: "boolean" },
  } });
  const command = positionals[0];
  if (values.help || !command) console.log(help);
  else if (command === "verify") {
    if (!values.out) throw new Error("--out is required");
    console.log(JSON.stringify(verifyCodexArtifact(values.out), null, 2));
  } else {
    if (!["list", "inspect", "export"].includes(command) || positionals.length !== 1) throw new Error("Unknown command");
    if (!values["global-root"] || !values.project) throw new Error("--global-root and --project are required; no implicit OpenCode/user config reads");
    const library = loadCodexLibrary(path.resolve(values["global-root"]), path.resolve(values.project));
    if (command === "list") console.log(JSON.stringify({ teams: library.teams.map((team) => ({ id: team.manifest.id, name: team.manifest.name, version: team.manifest.version })), issues: library.loadIssues }, null, 2));
    else {
      if (!values.team) throw new Error("--team is required; selection is never implicit");
      const team = library.teams.find((candidate) => candidate.manifest.id === values.team);
      if (!team) throw new Error(`Team not loaded: ${values.team}; ${JSON.stringify(library.loadIssues)}`);
      // Shared loader can fall back to an embedded Team after a bad override. Export must not hide this.
      if (command === "export" && library.loadIssues?.length) throw new Error(`Resolve loader diagnostics before exporting: ${JSON.stringify(library.loadIssues)}`);
      if (values.mode && !["strict", "guidance"].includes(values.mode)) throw new Error("--mode must be strict or guidance");
      const projection = projectCodexTeam(team, { mode: values.mode as "strict" | "guidance" | undefined });
      if (command === "export") {
        if (!values.out) throw new Error("--out is required");
        writeCodexArtifact(projection, values.out);
      }
      console.log(JSON.stringify({ ...projection, files: Object.keys(projection.files), loadIssues: library.loadIssues }, null, 2));
      if (projection.diagnostics.some((issue) => issue.level === "error")) process.exitCode = 2;
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
