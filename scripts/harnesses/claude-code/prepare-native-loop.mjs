// Bounded experiment fixtures, not an asset editor or upgrade implementation.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import assert from "node:assert/strict";
import { packTeam } from "./pack.mjs";
import { root } from "./build.mjs";

const round = path.resolve(process.argv[2] ?? "");
const allowed = path.join(root, ".artifacts/harnesses/claude-code") + path.sep;
if (!round.startsWith(allowed) || process.argv.length !== 3) throw new Error("Pass a fresh Claude Code experiment directory under its isolated artifacts root");
const writeNew = (name, text) => { const p = path.join(round, name); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, text, { flag: "wx" }); };
const sha = s => createHash("sha256").update(s).digest("hex");
const example = path.join(root, "integrations/claude-code/example-team");
const base = Object.fromEntries(readdirSync(example).map(name => [name, readFileSync(path.join(example, name), "utf8")]));
const v1 = { ...base };
v1["explorer.agent.md"] = base["explorer.agent.md"].replace("objective: Read implementation files and return file/line evidence.", "objective: B1_MEMBER_CUSTOM_V1_9ff8 - report implementation evidence.").replace("name: explorer", 'name: explorer\n# Preserve this user-authored comment verbatim.\nx_user_extension:\n  untouched: "原文-未知字段-B1-9ff8"');
v1["team.policy.yaml"] = base["team.policy.yaml"] + "  - B1_TEAM_CUSTOM_V1_9ff8 - cite a concrete file before any verdict.\n";
const edited = { ...v1 };
edited["explorer.agent.md"] = v1["explorer.agent.md"].replace("B1_MEMBER_CUSTOM_V1_9ff8", "B1_MEMBER_EDIT_V1_9ff8");
edited["team.policy.yaml"] = v1["team.policy.yaml"].replace("B1_TEAM_CUSTOM_V1_9ff8", "B1_TEAM_EDIT_V1_9ff8");
const upstream = { ...base };
upstream["team.manifest.yaml"] = base["team.manifest.yaml"].replace("version: 1.0.0", "version: 2.0.0");
upstream["explorer.agent.md"] = base["explorer.agent.md"].replace("objective: Read implementation files and return file/line evidence.", "objective: B1_UPSTREAM_DEFAULT_V2_9ff8 - review only API signatures.");
// Explicit experiment resolution: retain the user's role/rule and accept new template version.
const merged = { ...edited, "team.manifest.yaml": upstream["team.manifest.yaml"] };
const variants = { "v1-custom": v1, "v1-edited": edited, "v2-default": upstream, "v2-resolved": merged, rollback: edited };
const packages = {};
for (const [variant, files] of Object.entries(variants)) {
  for (const [name, value] of Object.entries(files)) writeNew(`sources/${variant}/${name}`, value);
  packages[variant] = await packTeam(path.join(round, "sources", variant));
}
const marker = "原文-未知字段-B1-9ff8";
assert(merged["explorer.agent.md"].includes(marker));
assert(merged["explorer.agent.md"].includes("# Preserve this user-authored comment verbatim."));
assert.equal(sha(variants.rollback["explorer.agent.md"]), sha(edited["explorer.agent.md"]));
assert.equal(sha(variants.rollback["team.policy.yaml"]), sha(edited["team.policy.yaml"]));
for (const [variant, roleMarker, ruleMarker] of [["v1-custom", "B1_MEMBER_CUSTOM_V1_9ff8", "B1_TEAM_CUSTOM_V1_9ff8"], ["v1-edited", "B1_MEMBER_EDIT_V1_9ff8", "B1_TEAM_EDIT_V1_9ff8"], ["v2-resolved", "B1_MEMBER_EDIT_V1_9ff8", "B1_TEAM_EDIT_V1_9ff8"], ["rollback", "B1_MEMBER_EDIT_V1_9ff8", "B1_TEAM_EDIT_V1_9ff8"]]) {
  const prompt = readFileSync(path.join(packages[variant].plugin, "agents/native-review-explorer.md"), "utf8");
  assert(prompt.includes(roleMarker) && prompt.includes(ruleMarker));
}
writeNew("conflict-resolution.json", JSON.stringify({ field: "explorer.responsibility_core.objective", base: "Read implementation files and return file/line evidence.", user: "B1_MEMBER_EDIT_V1_9ff8", upstream: "B1_UPSTREAM_DEFAULT_V2_9ff8", resolution: "experiment author explicitly retained user field; no automatic merge", unknownFieldsPreserved: true, originalCommentPreserved: true, rollbackByteExactForEditedFiles: true, hostReloadVerified: false }, null, 2));
writeNew("workspace/src/sum.js", "export function sum(a, b) { return a + b; }\n");
writeNew("workspace/tests/sum.test.js", "// Evidence fixture: there is no assertion for negative inputs.\n// No test runner is installed or executed by this read-only experiment.\n");
writeNew("native-baseline/src/sum.js", readFileSync(path.join(round, "workspace/src/sum.js"), "utf8"));
writeNew("native-baseline/tests/sum.test.js", readFileSync(path.join(round, "workspace/tests/sum.test.js"), "utf8"));
const task = "Read src/sum.js and tests/sum.test.js only. Start explorer and verifier as two independent background tasks before waiting. Hand their results to a separate reviewer. Return actual agent IDs, observed marker values, file citations and the review verdict. Do not edit files or run shell commands; do not claim a test was executed. Stop and report if a role, tool or login is unavailable.";
writeNew("task.txt", task + "\n");
for (const [name, role] of Object.entries({ owner: "Own delivery. Delegate to b1-explorer, b1-verifier and b1-reviewer. Relay real results and wait for independent review.", explorer: "B1_MEMBER_CUSTOM_V1_9ff8 - report implementation evidence.", verifier: "Inspect test coverage independently; do not claim tests ran.", reviewer: "Review both findings independently by reading cited files. Return APPROVE or REVISE." })) {
  writeNew(`native-baseline/.claude/agents/b1-${name}.md`, `---\nname: b1-${name}\ndescription: ${role}\nmodel: inherit\ntools: [Read, Glob, Grep, SendMessage${name === "owner" ? ", Agent, TaskStop" : ""}]\n---\n${role}\nB1_TEAM_CUSTOM_V1_9ff8 - cite a concrete file before any verdict.\nRead-only task. No shell, writes or fabricated evidence.\n`);
}
const receipt = { date: "2026-11-28", kind: "offline-fixture-preparation-only", round, packages, sourceHashes: Object.fromEntries(Object.entries(variants).map(([variant, files]) => [variant, Object.fromEntries(Object.entries(files).map(([name, value]) => [name, sha(value)]))])), nativeBaseline: "native-baseline/.claude/agents", guiUsed: false, modelCalls: 0, nativeExecutionVerified: false };
writeNew("fixture-receipt.json", JSON.stringify(receipt, null, 2));
console.log(JSON.stringify({ round, packages, nativeExecutionVerified: false }, null, 2));
