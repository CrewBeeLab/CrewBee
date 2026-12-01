import { existsSync, lstatSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createEmbeddedCodingTeam } from "../../agent-teams/embedded/coding-team";
import { createTraeExport, loadTraeTeam, type TraeRegion } from "./index";

export function runTraeCli(args: string[]): void {
  const options: Record<string, string> = {};
  let acknowledgeOwnerPolicy = false;
  for (let i = 0; i < args.length; i++) {
    const key = args[i]!;
    if (key === "--acknowledge-owner-policy") { acknowledgeOwnerPolicy = true; continue; }
    if (!["--team", "--out", "--region", "--mode"].includes(key) || !args[i + 1] || args[i + 1]!.startsWith("--")) throw new Error(`Unknown or incomplete argument: ${key}`);
    if (key in options) throw new Error(`Duplicate argument: ${key}`);
    options[key] = args[++i]!;
  }
  if (!options["--out"]) throw new Error("Usage: --out NEW_DIRECTORY [--team TEAM_DIRECTORY] [--region cn|international] [--mode preview|native] [--acknowledge-owner-policy]");
  const destination = path.resolve(options["--out"]);
  for (let ancestor = destination; ; ancestor = path.dirname(ancestor)) {
    if (existsSync(ancestor) && lstatSync(ancestor).isSymbolicLink()) throw new Error("Output path contains a symbolic link or junction.");
    if (path.dirname(ancestor) === ancestor) break;
  }
  if (existsSync(destination)) throw new Error("Output directory already exists; choose a new directory. Nothing overwritten.");
  // Reject host auto-load destinations even if they do not exist yet.
  if (destination.split(path.sep).some((part) => [".trae", ".trae-cn"].includes(part.toLowerCase()))) throw new Error("Export into a staging directory, not a live TRAE configuration directory.");
  const team = options["--team"] ? loadTraeTeam(path.resolve(options["--team"])) : createEmbeddedCodingTeam();
  const bundle = createTraeExport(team, {
    region: (options["--region"] ?? "cn") as TraeRegion,
    mode: (options["--mode"] ?? "preview") as "preview" | "native", acknowledgeOwnerPolicy,
  });
  mkdirSync(path.dirname(destination), { recursive: true });
  mkdirSync(destination); // exclusive directory creation; another export cannot win a race silently.
  for (const [relative, content] of Object.entries(bundle.files)) {
    const target = path.join(destination, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content, { encoding: "utf8", flag: "wx" });
  }
  console.log(JSON.stringify({ destination, mode: bundle.manifest.mode, files: Object.keys(bundle.files).length,
    errors: bundle.diagnostics.filter((issue) => issue.severity === "error").length, runtimeVerified: false }));
}
