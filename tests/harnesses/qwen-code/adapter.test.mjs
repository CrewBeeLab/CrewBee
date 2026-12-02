import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, cpSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { parse } from "yaml";
import { projectQwenTeam } from "../../../.artifacts/harnesses/qwen-code/build/adapters/qwen-code/index.mjs";
import { prepareLaunch, prepareMessage } from "../../../.artifacts/harnesses/qwen-code/build/adapters/qwen-code/collaboration.mjs";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../../.artifacts/harnesses/qwen-code/build/agent-teams/filesystem.mjs";

const source = "integrations/qwen-code/teams/inspection-team";
const binding = JSON.parse(readFileSync("integrations/qwen-code/inspection.binding.json", "utf8"));
function team() {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(resolve(source));
  assert.deepEqual(loaded.issues, []);
  return loaded.team;
}
function frontmatter(text) { return parse(text.split("---\n")[1]); }
test("real file Team projects canonical members, main-session entry, policy and strict native fields", () => {
  const p = projectQwenTeam(team(), binding);
  assert.equal(p.contract.leader, "inspection-leader");
  assert.equal(Object.keys(p.files).filter((f) => f.startsWith("agents/")).length, 3);
  assert.ok(!p.files["agents/inspection-leader.md"]);
  assert.ok(!p.files["plugin.json"]);
  for (const member of p.contract.members) {
    const fm = frontmatter(p.files[`agents/${member}.md`]);
    assert.equal(fm.name, member);
    assert.ok(fm.tools.includes("read_file"));
    assert.ok(fm.tools.includes("send_message"));
    assert.ok(!fm.tools.includes("agent"));
    assert.ok(!fm.tools.includes("run_shell_command"));
    assert.equal(fm.permissionMode, undefined);
  }
  assert.match(p.files["commands/crewbee/inspection-team.md"], /read_only:true/);
  assert.match(p.files["commands/crewbee/inspection-team.md"], /independent reviewer/i);
});
test("saved customization reloads through the common loader and changes provenance", () => {
  const dir = join(mkdtempSync(resolve(".artifacts/harnesses/qwen-code/custom-")), "team");
  cpSync(source, dir, { recursive: true, force: false, errorOnExist: true });
  const file = join(dir, "explorer.agent.md");
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("Locate relevant", "Inspect customized"));
  const changed = loadTeamDefinitionFromDirectoryWithIssues(dir);
  const before = projectQwenTeam(team(), binding);
  const after = projectQwenTeam(changed.team, binding);
  assert.notEqual(after.contract.sourceHash, before.contract.sourceHash);
  assert.match(after.files["agents/inspection-explorer.md"], /Inspect customized/);
});
for (const [name, mutate, error] of [
  ["empty tool list", t => { t.agents[0].runtimeConfig.requestedTools = []; }, /Empty Qwen|at least one requested tool/],
  ["unknown tools", t => { t.agents[0].runtimeConfig.requestedTools.push("delegate_task"); }, /Unsupported Qwen tool/],
  ["argument scoped permission", t => { t.agents[0].runtimeConfig.permission[0].pattern = "src/**"; }, /Unrepresentable/],
  ["per-tool ask", t => { t.agents[0].runtimeConfig.permission[0].action = "ask"; }, /Unrepresentable/],
  ["runtime hooks", t => { t.agents[0].runtimeConfig.hooks = "not-a-qwen-hook"; }, /Unmapped runtime/],
  ["model presets", t => { t.modelConfigOverride = { modelPreset: "opencode" }; }, /Model\/provider/],
  ["unsafe Team id", t => { t.manifest.id = "../../unsafe"; }, /Unsafe Team id/],
  ["unknown collaboration target", t => { t.agents[0].collaboration.defaultConsults.push("missing"); }, /not|Unknown|undefined/i],
]) test(`rejects ${name} without weakening policy`, () => {
  const t = team(); mutate(t); assert.throws(() => projectQwenTeam(t, binding), error);
});
test("read-only profile cannot request shell; unsupported versions fail closed", () => {
  const t = team();
  t.agents.find(a => a.metadata.id === "explorer").runtimeConfig.requestedTools.push("bash");
  t.agents.find(a => a.metadata.id === "explorer").runtimeConfig.permission = [{ permission: "bash", pattern: "*", action: "allow" }];
  assert.throws(() => projectQwenTeam(t, binding), /non-inspection/);
  assert.throws(() => projectQwenTeam(team(), { ...binding, hostVersion: "0.28.7" }), /exact hostVersion/);
});
test("contract prepares two independent native launches and directed reviewer handoff", () => {
  const { contract: c } = projectQwenTeam(team(), binding);
  const calls = ["inspection-explorer", "inspection-analyst"].map((member, i) => prepareLaunch(c,
    { caller: c.leader, member, taskId: `task-${i}`, prompt: "Inspect the requested scope and return file evidence" }));
  assert.notEqual(calls[0].arguments.name, calls[1].arguments.name);
  assert.ok(calls.every(call => call.arguments.read_only && !("run_in_background" in call.arguments)));
  assert.deepEqual(prepareMessage(c, c.leader, "inspection-reviewer", "Review the two evidence reports").arguments,
    { to: "inspection-reviewer", message: "Review the two evidence reports" });
  assert.equal(prepareMessage(c, "inspection-explorer", c.leader, "Evidence").arguments.to, "team-lead");
  assert.throws(() => prepareLaunch(c, { caller: "inspection-explorer", member: "inspection-analyst", taskId: "x", prompt: "x" }), /Only the owner/);
  assert.throws(() => prepareLaunch(c, { caller: c.leader, member: "foreign", taskId: "x", prompt: "x" }), /Unknown member/);
  assert.throws(() => prepareMessage(c, "inspection-explorer", "inspection-analyst", "x"), /outside Team policy/);
  assert.throws(() => prepareMessage(c, c.leader, "inspection-reviewer", ""), /length/);
});
test("direct communication requires Team-declared edge", () => {
  const t = team(); t.agents.find(a => a.metadata.id === "explorer").collaboration.defaultConsults.push("analyst");
  const { contract: c } = projectQwenTeam(t, { ...binding, communication: "direct" });
  assert.equal(prepareMessage(c, "inspection-explorer", "inspection-analyst", "Evidence").tool, "send_message");
  assert.throws(() => prepareMessage(c, "inspection-analyst", "inspection-explorer", "Evidence"), /outside Team policy/);
});
test("archive is install-shaped, checksummed, deterministic in content, and export refuses overwrite", () => {
  const parent = mkdtempSync(resolve(".artifacts/harnesses/qwen-code/package-test-"));
  const out = join(parent, "release");
  const args = ["scripts/harnesses/qwen-code/package.mjs", "--team", source, "--binding", "integrations/qwen-code/inspection.binding.json", "--out", out];
  const run = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const ext = join(out, "extension");
  const hashes = JSON.parse(readFileSync(join(ext, "checksums.json"), "utf8"));
  for (const [file, hash] of Object.entries(hashes)) assert.equal(createHash("sha256").update(readFileSync(join(ext, file))).digest("hex"), hash);
  const listing = spawnSync("tar", ["-tzf", join(out, "crewbee-qwen-code.tar.gz")], { encoding: "utf8" });
  assert.equal(listing.status, 0, listing.stderr);
  assert.match(listing.stdout, /qwen-extension.json/);
  assert.doesNotMatch(listing.stdout, /plugin.json|node_modules|research/);
  assert.equal(spawnSync(process.execPath, args, { encoding: "utf8" }).status, 1);
  assert.ok(existsSync(join(out, "archive.sha256")));
  assert.equal(readdirSync(join(ext, "agents")).length, 3);
});
