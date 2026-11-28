import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { root } from "./build.mjs";
const args = process.argv.slice(2);
const publish = args[0] === "--publish";
if (args.length && !(publish && args.length === 3)) throw new Error("Usage: node release.mjs [--publish <existing-tag> <host-evidence.json>]");
function run(command, argv, capture = false) {
  const r = spawnSync(command, argv, { windowsHide: true, cwd: root, encoding: "utf8", stdio: capture ? "pipe" : "inherit" });
  if (r.status !== 0) throw new Error(`${command} failed (${r.status})`);
  return r.stdout?.trim();
}
const { result: receipt } = await import("./verify.mjs");
if (publish) {
  const [, tag, evidencePath] = args;
  const evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
  const revision = run("git", ["rev-parse", "HEAD"], true);
  if (run("git", ["status", "--porcelain", "--untracked-files=normal"], true)) throw new Error("Release requires a clean reviewed checkout");
  const projection = JSON.parse(readFileSync(path.join(receipt.plugin, "crewbee-projection.json"), "utf8"));
  if (tag !== `harness-claude-code-v${projection.adapterVersion}`) throw new Error("Tag/version mismatch");
  if (run("git", ["rev-list", "-n", "1", tag], true) !== revision) throw new Error("Pre-existing immutable tag must point to HEAD");
  const required = ["nativePluginValidation", "parallelWorkers", "messageHandoff", "independentReview", "userIntervention", "readonlyDenied", "outOfTeamDenied", "failureCancelResume"];
  if (!/^[a-f0-9]{40}$/.test(evidence.revision) || evidence.client !== "cli" || !/^2\.1\.\d+$/.test(evidence.version) || Number(evidence.version.split(".")[2]) < 319 || required.some(key => evidence[key] !== true) || !Array.isArray(evidence.references) || !evidence.references.length) throw new Error("Release needs reviewed real-host evidence; offline smoke is insufficient");
  // Evidence may be committed after the tested revision; executable inputs must be identical.
  run("git", ["merge-base", "--is-ancestor", evidence.revision, revision]);
  run("git", ["diff", "--exit-code", evidence.revision, revision, "--", "src", "integrations/claude-code", "scripts/harnesses/claude-code", "tests/harnesses/claude-code", ".github/workflows/harness-claude-code-ci.yml", ".github/workflows/harness-claude-code-release.yml", "package.json", "package-lock.json", "tsconfig.json", "tsconfig.base.json"]);
  run("gh", ["release", "create", tag, receipt.archive, `${receipt.archive}.sha256`, "--verify-tag", "--prerelease", "--title", `Claude Code ${projection.adapterVersion}`, "--notes-file", "docs/harnesses/claude-code/release-notes.md"]);
} else console.log("Prepared only. No tag, push, registry or marketplace write performed.");
