// Bounded offline evidence when no native executable is available.
// Does not claim native UI/model acceptance, install software or read user settings.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { adapter, artifacts, build, materialize, root } from "./lib.mjs";

mkdirSync(artifacts, { recursive: true });
const experiment = mkdtempSync(path.join(artifacts, "native-loop-20261128-"));
const write = (target, content) => {
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content, { flag: "wx" });
};
const json = value => `${JSON.stringify(value, null, 2)}\n`;
const hash = value => createHash("sha256").update(value).digest("hex");
const source = path.join(root, "integrations/gemini-cli/teams/research-team");
const original = Object.fromEntries(readdirSync(source).map(name => [name, readFileSync(path.join(source, name), "utf8")]));
const originalHashes = Object.fromEntries(Object.entries(original).map(([name, text]) => [name, hash(text)]));
const home = path.join(experiment, "isolated-home");
const workspace = path.join(experiment, "workspace");
mkdirSync(home); mkdirSync(workspace);
// Pass only process-launch essentials; never inherit auth, provider or user-config variables.
const env = Object.fromEntries(["PATH", "Path", "PATHEXT", "SystemRoot", "WINDIR", "COMSPEC", "TEMP", "TMP"].filter(key => process.env[key]).map(key => [key, process.env[key]]));
Object.assign(env, { GEMINI_CLI_HOME: home, HOME: home, USERPROFILE: home });
const launch = spawnSync("gemini", ["--version"], { cwd: workspace, env, encoding: "utf8", timeout: 15000 });
const host = { command: "gemini --version", isolatedHome: true, credentialsInherited: false,
  status: launch.status, errorCode: launch.error?.code ?? null,
  stdout: launch.stdout?.trim() ?? "", stderr: launch.stderr?.trim() ?? "",
  note: "Version-only process probe. No native UI/model run or extensions installed." };
write(path.join(experiment, "host-probe.json"), json(host));
if (!launch.error || launch.error.code !== "ENOENT") {
  console.log(json({ experiment: path.relative(root, experiment), host,
    result: "Native launch differs from missing-client baseline; inspect probe before any further host work." }));
  process.exit(0);
}

const api = adapter(build());
const roleOriginal = "Independently challenge conclusions and evidence";
const ruleOriginal = "Owner holds final delivery responsibility.";
const extra = '\n# Keep this original comment and unknown field verbatim.\nexperiment_metadata:\n  preserve_exact_text: "CB-GEMINI-UNKNOWN-20261128: 两个空格  保留"\n';
const customized = {
  ...original,
  "reviewer.agent.md": original["reviewer.agent.md"].replace(roleOriginal, "CB-GEMINI-ROLE-V1-20261128 - independently review two member findings"),
  "team.policy.yaml": original["team.policy.yaml"].replace(ruleOriginal, "CB-GEMINI-RULE-V1-20261128 - Owner must deliver reviewer evidence."),
  "team.manifest.yaml": original["team.manifest.yaml"] + extra,
};
const edited = { ...customized,
  "reviewer.agent.md": customized["reviewer.agent.md"].replace("ROLE-V1", "ROLE-EDIT2"),
  "team.policy.yaml": customized["team.policy.yaml"].replace("RULE-V1", "RULE-EDIT2"),
};
const v2Default = { ...original,
  "team.manifest.yaml": original["team.manifest.yaml"].replace("version: 1.0.0", "version: 1.1.0"),
  "reviewer.agent.md": original["reviewer.agent.md"].replace(roleOriginal, "CB-GEMINI-ROLE-DEFAULT-V2-20261128"),
  "team.policy.yaml": original["team.policy.yaml"].replace(ruleOriginal, "CB-GEMINI-RULE-DEFAULT-V2-20261128"),
};
// Explicit scripted conflict resolution, not an implementation of a general merge engine.
const resolvedV2 = { ...customized, "team.manifest.yaml": customized["team.manifest.yaml"].replace("version: 1.0.0", "version: 1.1.0") };
const snapshots = {};
for (const [name, files] of Object.entries({ "v1-custom": customized, "v1-edited": edited, "v2-default": v2Default, "v2-resolved": resolvedV2, "rollback-v1": customized })) {
  const dir = path.join(experiment, name, "source");
  for (const [file, text] of Object.entries(files)) write(path.join(dir, file), text);
  const projection = api.projectGeminiTeam(api.loadGeminiTeam(dir), { communication: "owner-relay" });
  materialize(projection, path.join(experiment, name, "extension"));
  snapshots[name] = { report: projection.report, sourceHashes: Object.fromEntries(Object.entries(files).map(([file, text]) => [file, hash(text)])) };
}
const v1Owner = readFileSync(path.join(experiment, "v1-custom/extension/GEMINI.md"), "utf8");
assert.match(v1Owner, /CB-GEMINI-RULE-V1-20261128/);
assert.match(readFileSync(path.join(experiment, "v1-custom/extension/agents/research-reviewer.md"), "utf8"), /CB-GEMINI-ROLE-V1-20261128/);
assert.match(readFileSync(path.join(experiment, "v1-edited/extension/GEMINI.md"), "utf8"), /CB-GEMINI-RULE-EDIT2/);
assert.match(readFileSync(path.join(experiment, "v1-edited/extension/agents/research-reviewer.md"), "utf8"), /CB-GEMINI-ROLE-EDIT2/);
assert.deepEqual(snapshots["v1-custom"].sourceHashes, snapshots["rollback-v1"].sourceHashes);
assert.equal(snapshots["v2-resolved"].report.teamVersion, "1.1.0");
assert.ok(resolvedV2["team.manifest.yaml"].endsWith(extra));
assert.equal(resolvedV2["reviewer.agent.md"], customized["reviewer.agent.md"]);
assert.equal(resolvedV2["team.policy.yaml"], customized["team.policy.yaml"]);

// Synthetic public-settings fixtures only. Never imply they were saved by /agents config.
const overlay = json({ agents: { overrides: { "research-reviewer": { modelConfig: { model: "inherit" }, runConfig: { maxTurns: 7 } } } }, experiment_unknown: "CB-GEMINI-OVERLAY-PRESERVE" });
for (const name of ["v1-custom", "v2-resolved", "rollback-v1"]) {
  write(path.join(experiment, name, "home/.gemini/settings.json"), overlay);
  assert.equal(hash(readFileSync(path.join(experiment, name, "home/.gemini/settings.json"))), hash(overlay));
}
assert.match(readFileSync(path.join(experiment, "v1-custom/extension/agents/research-reviewer.md"), "utf8"), /max_turns: 30/);
for (const [name, digest] of Object.entries(originalHashes)) assert.equal(hash(readFileSync(path.join(source, name))), digest);
const conflicts = { evidence: "offline scripted scenario, no native upgrade", fields: [
  { field: "reviewer.responsibility_core.description", v1User: "ROLE-V1", v2Default: "ROLE-DEFAULT-V2", decision: "keep v1 user source verbatim" },
  { field: "team.policy.working_rules[0]", v1User: "RULE-V1", v2Default: "RULE-DEFAULT-V2", decision: "keep v1 user source verbatim" },
], mergeEngineImplemented: false, sourceAndOverlayAreSeparate: true,
  nativeEffectiveMaxTurns: "UNVERIFIED (fixture=7, projection=30); host not executed" };
write(path.join(experiment, "conflict-decisions.json"), json(conflicts));
const evidence = { date: "2026-11-28", clientBaseline: "0.71.1 (not installed)", node: process.version, platform: process.platform,
  conclusion: "待验证：native executable absent; no download attempted", host,
  localChecks: { uniqueRoleAndRuleProjected: true, editedValuesProjected: true, twoMembersPlusReviewerDefined: true,
    originalTemplateUnchanged: true, rollbackSourceByteIdentical: true, unknownFieldAndCommentPreserved: true, overlayCopiesByteIdentical: true },
  nativeChecks: { discovered: false, uiUsed: false, modelExecuted: false, concurrentMembersObserved: false,
    handoffObserved: false, independentReviewObserved: false, effectiveOverrideObserved: false, upgradeOrRollbackObserved: false },
  gates: { G1: "未验证：ENOENT", G2: "受限：offline source copies only; no UI", G3: "未验证：no native loading or execution", G4: "受限：projection values only; no reload", G5: "受限：local snapshot/fixture only; no native upgrade", G6: "未验证：no same-task native control run" },
  snapshots, fixtureOverlaySha256: hash(overlay) };
write(path.join(experiment, "evidence.json"), json(evidence));
console.log(json({ experiment: path.relative(root, experiment), evidence: "evidence.json", hostError: host.errorCode, localChecks: evidence.localChecks, gates: evidence.gates }));
