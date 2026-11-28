import path from "node:path";
import { existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { adapter, artifacts, build, materialize, packExtension } from "./lib.mjs";

const [command = "help", ...args] = process.argv.slice(2);
try {
  if (!["check", "project", "pack", "help"].includes(command)) throw new Error(`Unknown command: ${command}`);
  if (command === "help") {
    console.log("node scripts/harnesses/gemini-cli/cli.mjs check|project|pack --team-dir <directory> [--out <NEW directory>] [--communication owner-relay]");
  } else {
    const options = {};
    for (let i = 0; i < args.length; i += 2) {
      if (!["--team-dir", "--out", "--communication"].includes(args[i]) || !args[i + 1] || args[i + 1].startsWith("--") || options[args[i]]) throw new Error(`Invalid option: ${args[i]}`);
      options[args[i]] = args[i + 1];
    }
    if (!options["--team-dir"]) throw new Error("--team-dir is required (no implicit user configuration scanning).");
    if (options["--communication"] && !["owner-relay", "direct-required"].includes(options["--communication"])) throw new Error("Invalid communication mode.");
    const api = adapter(build());
    const projection = api.projectGeminiTeam(api.loadGeminiTeam(path.resolve(options["--team-dir"])), { communication: options["--communication"] });
    if (command === "check") console.log(JSON.stringify(projection.report, null, 2));
    else {
      mkdirSync(artifacts, { recursive: true });
      const output = options["--out"] ? path.resolve(options["--out"]) : path.join(mkdtempSync(path.join(artifacts, "projection-")), "extension");
      if (existsSync(output)) throw new Error("Output already exists; choose a new directory to preserve previous versions.");
      materialize(projection, output);
      if (command === "pack") {
        const archive = `${output}.tar.gz`;
        if (existsSync(archive) || existsSync(`${archive}.sha256`)) throw new Error("Archive already exists.");
        const hash = packExtension(output, archive);
        console.log(JSON.stringify({ output, archive, sha256: hash, ...projection.report }, null, 2));
      } else console.log(JSON.stringify({ output, ...projection.report }, null, 2));
    }
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
