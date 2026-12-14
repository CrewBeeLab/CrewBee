// Explicitly resolved fixture experiment, NOT a product upgrader or merge engine.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createExperiment, invokeHost, prepareProject, prepareRuntime, sha256, snapshot } from "./isolated-experiment.mjs";
import { inspectTeamProject } from "./team-assets.mjs";

assert.ok(process.argv[2], "Usage: upgrade-round.mjs <existing OpenCode 2.x executable>");
const binary = path.resolve(process.argv[2]);
const exp = createExperiment("upgrade-round");
const { work, packageRoot } = exp;
const summary = { executedAt: new Date().toISOString(), candidateSha256: exp.candidate.sha256, binarySha256: sha256(readFileSync(binary)), modelRequest: false, automaticMerge: false, phases: {} };
const record = () => writeFileSync(path.join(work, "summary.json"), JSON.stringify(summary, null, 2));
process.on("uncaughtExceptionMonitor", (e) => { summary.error = String(e); record(); });
console.log(`Evidence directory: ${work}`);
const project = (name) => path.join(work, name, "project");
const runtime = (name) => path.join(work, name, "runtime");
const team = (name) => path.join(project(name), ".crewbee/teams/general-team");
const file = (name, relative) => path.join(team(name), relative);
function replace(name, relative, before, after) {
  const text = readFileSync(file(name, relative), "utf8");
  assert.equal(text.split(before).length, 2, `Expected one literal edit anchor: ${name}/${relative}`);
  writeFileSync(file(name, relative), text.replace(before, after));
}
function copy(from, to) {
  mkdirSync(path.join(work, to));
  cpSync(project(from), project(to), { recursive: true, force: false, errorOnExist: true });
  prepareRuntime(packageRoot, runtime(to));
}
mkdirSync(path.join(work, "base"));
prepareProject(packageRoot, project("base"), runtime("base"));
const roleBase = "Collect and organize source material for non-coding tasks.";
const ruleBase = "  - leader is the primary interface";
const roleUser = "CB_G5_USER_ROLE - preserve my local evidence format.";
const ruleUser = "  - CB_G5_USER_RULE - closure requires two cited fixture lines";
const roleUpstream = "CB_G5_UPSTREAM_CONFLICT - use the new generic research format.";
const ruleUpstream = "  - CB_G5_UPSTREAM_CONFLICT_RULE - use the new generic closure format";
const newDefault = "CB_G5_NEW_DEFAULT - independently check the arithmetic and cite discrepancies.";
copy("base", "user");
replace("user", "general-researcher.agent.md", roleBase, roleUser);
replace("user", "team.policy.yaml", ruleBase, ruleUser);
writeFileSync(file("user", "team.manifest.yaml"), readFileSync(file("user", "team.manifest.yaml"), "utf8") + '\n# User annotation — keep exact bytes.\nx_g5_unknown:\n  future_field: "keep: punctuation / 中文"\n');
writeFileSync(file("user", "general-researcher.agent.md"), readFileSync(file("user", "general-researcher.agent.md"), "utf8") + "\n<!-- CB_G5_USER_RAW: spacing  and punctuation : preserved -->\n");
copy("base", "upstream");
replace("upstream", "team.manifest.yaml", "version: 1.0.0", "version: 1.1.0");
replace("upstream", "general-researcher.agent.md", roleBase, roleUpstream);
replace("upstream", "team.policy.yaml", ruleBase, ruleUpstream);
replace("upstream", "general-analyst.agent.md", "Turn findings into structure, comparison, and judgment support.", newDefault);

// A reviewable, predetermined resolution: retain both conflicting user values,
// accept upstream version and the independent analyst default. No heuristic merge.
const conflicts = [
  { file: "general-researcher.agent.md", field: "responsibility_core.description", base: roleBase, user: roleUser, upstream: roleUpstream, choice: "user" },
  { file: "team.policy.yaml", field: "working_rules[0]", base: ruleBase, user: ruleUser, upstream: ruleUpstream, choice: "user" },
];
writeFileSync(path.join(work, "resolution-plan.json"), JSON.stringify({ kind: "explicit-fixture-resolution-not-automatic-merge", conflicts, acceptUpstream: ["team.manifest.yaml/version", "general-analyst.agent.md"], preserve: ["all other user files", "unknown manifest fields", "raw comments"] }, null, 2));
copy("user", "resolved");
replace("resolved", "team.manifest.yaml", "version: 1.0.0", "version: 1.1.0");
writeFileSync(file("resolved", "general-analyst.agent.md"), readFileSync(file("upstream", "general-analyst.agent.md")));
copy("user", "rollback");
const before = Object.fromEntries(["base", "user", "upstream", "resolved", "rollback"].map((n) => [n, snapshot(team(n))]));
assert.deepEqual(before.user, before.rollback, "Rollback source is not byte identical");
assert.equal(before.user["general-researcher.agent.md"], before.resolved["general-researcher.agent.md"]);
assert.equal(before.user["team.policy.yaml"], before.resolved["team.policy.yaml"]);
assert.equal(readFileSync(file("resolved", "team.manifest.yaml"), "utf8").replace("version: 1.1.0", "version: 1.0.0"), readFileSync(file("user", "team.manifest.yaml"), "utf8"));
summary.hostVersion = invokeHost(binary, ["--version"], project("base"), runtime("base"), work, "version").trim();
assert.match(summary.hostVersion, /\bv?2\./);
for (const name of ["base", "user", "upstream", "resolved", "rollback"]) {
  const all = JSON.parse(invokeHost(binary, ["debug", "agents", "--standalone"], project(name), runtime(name), work, name));
  const report = inspectTeamProject(exp.candidate.packageRoot, project(name), path.join(runtime(name), "config"), "general-team");
  const fingerprints = {};
  for (const agent of report.agents) {
    const actual = all.find((a) => a.id === agent.id);
    assert.ok(actual, `Missing ${name}/${agent.id}`);
    fingerprints[agent.id] = sha256(actual.system);
    assert.equal(fingerprints[agent.id], agent.promptSha256);
  }
  const prompt = (id) => all.find((a) => a.id === id).system;
  if (["user", "resolved", "rollback"].includes(name)) {
    assert.ok(prompt("general-researcher").includes(roleUser));
    assert.ok(prompt("general-leader").includes("CB_G5_USER_RULE"));
    assert.ok(!prompt("general-researcher").includes("CB_G5_UPSTREAM_CONFLICT"));
  }
  if (["upstream", "resolved"].includes(name)) assert.ok(prompt("general-analyst").includes(newDefault));
  if (name === "upstream") assert.ok(prompt("general-researcher").includes(roleUpstream));
  if (["base", "user", "rollback"].includes(name)) assert.ok(!prompt("general-analyst").includes("CB_G5_NEW_DEFAULT"));
  assert.deepEqual(snapshot(team(name)), before[name], `Host mutated ${name} source`);
  summary.phases[name] = { team: report.teams[0], sourceSha256: before[name], hostPromptSha256: fingerprints };
  record();
}
assert.deepEqual(summary.phases.user.hostPromptSha256, summary.phases.rollback.hostPromptSha256);
assert.notEqual(summary.phases.user.hostPromptSha256["general-analyst"], summary.phases.resolved.hostPromptSha256["general-analyst"]);
summary.result = "real-host-explicit-upgrade-resolution-and-rollback-passed";
summary.limits = ["Fixed explicit conflict decisions, not a general or automatic product upgrader.", "Unknown fields and comments are preserved in source bytes, not projected as host instructions.", "Same plugin candidate throughout; tests Team 1.0.0 to 1.1.0 and rollback, not npm package upgrade.", "No GUI, model request, live-session reload or provider credentials."];
record();
console.log(JSON.stringify({ work, result: summary.result, hostVersion: summary.hostVersion, phases: Object.keys(summary.phases) }, null, 2));
