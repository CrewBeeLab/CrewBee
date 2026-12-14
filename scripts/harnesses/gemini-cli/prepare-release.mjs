import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { adapter, assertNoLinkedPath, build, materialize, packExtension, root, run } from "./lib.mjs";

try {
  const { values } = parseArgs({ options: { out: { type: "string" } } });
  if (!values.out?.trim()) throw new Error("Usage: node scripts/harnesses/gemini-cli/prepare-release.mjs --out <new-directory>");

  const candidate = path.resolve(values.out);
  assertNoLinkedPath(candidate);
  const source = {
    commit: run("git", ["rev-parse", "HEAD"]).trim(),
    clean: !run("git", ["status", "--porcelain", "--untracked-files=normal"]).trim(),
  };
  const api = adapter(build());
  const team = api.loadGeminiTeam(path.join(root, "integrations/gemini-cli/teams/research-team"));
  const projection = api.projectGeminiTeam(team, { communication: "owner-relay" });

  mkdirSync(path.dirname(candidate), { recursive: true });
  mkdirSync(candidate);
  const repository = path.join(candidate, "repository");
  materialize(projection, repository);
  const assets = path.join(candidate, "assets");
  mkdirSync(assets);
  const manifest = JSON.parse(projection.files["gemini-extension.json"]);
  const archive = path.join(assets, manifest.name + ".tar.gz");
  source.archiveSha256 = packExtension(repository, archive, run, path.dirname(candidate));
  writeFileSync(path.join(candidate, "source.json"), JSON.stringify(source, null, 2) + "\n", { flag: "wx" });
  process.stdout.write(run("python", [
    "scripts/harnesses/gemini-cli/release-preflight.py", "prepare-materials", candidate,
  ], { windowsHide: true }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
