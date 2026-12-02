import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { listTeamDirectories } from "../../agent-teams/filesystem";
import { loadKimiTeam, preflightKimiReinstall, projectKimiTeam, verifyKimiBundle, writeKimiBundle } from "./index";

try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    "team-dir": { type: "string" }, "team-root": { type: "string" },
    bindings: { type: "string" }, out: { type: "string" }, directory: { type: "string" },
    "installed-dir": { type: "string" }, "prior-dir": { type: "string" }, "candidate-dir": { type: "string" },
  } });
  if (positionals.length !== 1) throw new Error("Use list --team-root DIR | export --team-dir DIR --bindings FILE --out NEW_DIR | verify --directory DIR | preflight-reinstall --installed-dir DIR --prior-dir DIR --candidate-dir DIR");
  const command = positionals[0];
  if (command === "list" && values["team-root"]) {
    console.log(JSON.stringify(listTeamDirectories(values["team-root"]).map((dir) => {
      const team = loadKimiTeam(dir);
      return { id: team.manifest.id, version: team.manifest.version, name: team.manifest.name };
    }), null, 2));
  } else if (command === "export" && values["team-dir"] && values.bindings && values.out) {
    const bundle = projectKimiTeam(loadKimiTeam(values["team-dir"]), JSON.parse(readFileSync(values.bindings, "utf8")));
    writeKimiBundle(bundle, values.out);
    console.log(JSON.stringify({ output: values.out, plugin: bundle.pluginId, leader: bundle.leader, diagnostics: bundle.diagnostics }, null, 2));
  } else if (command === "verify" && values.directory) {
    verifyKimiBundle(values.directory);
    console.log("Kimi bundle content hashes OK (not native runtime validation)");
  } else if (command === "preflight-reinstall" && values["installed-dir"] && values["prior-dir"] && values["candidate-dir"]) {
    const report = preflightKimiReinstall(values["installed-dir"], values["prior-dir"], values["candidate-dir"]);
    console.log(JSON.stringify({ status: "installed_matches_prior_export", ...report }, null, 2));
  } else throw new Error("Unknown command or missing required arguments.");
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
