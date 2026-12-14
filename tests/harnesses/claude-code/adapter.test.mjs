import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { mkdtempSync, cpSync, writeFileSync, readFileSync, readdirSync, symlinkSync } from "node:fs";
import childProcess, { spawnSync } from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { parse } from "yaml";
import { buildAdapter, root } from "../../../scripts/harnesses/claude-code/build.mjs";
import { packTeam } from "../../../scripts/harnesses/claude-code/pack.mjs";
import { smokeArchive } from "../../../scripts/harnesses/claude-code/smoke.mjs";
const built = await buildAdapter();
const api = await import(pathToFileURL(path.join(built, "adapter.mjs")));
const { evaluateHook } = await import(pathToFileURL(path.join(built, "guard.mjs")));
const example = path.join(root, "integrations/claude-code/example-team");
const source = () => api.loadClaudeTeam(example);
const compile = () => api.projectClaudePlugin(source());
const event = (agent_type, tool_name, tool_input = {}) => ({ hook_event_name: "PreToolUse", agent_type, tool_name, tool_input });
const verdict = result => result.hookSpecificOutput?.permissionDecision;

test("real filesystem loader and shared renderer preserve Team/Agent content and scoped identities", () => {
  const out = compile();
  assert.equal(Object.keys(out.policy.roles).length, 4);
  assert.equal(out.policy.leader, "crewbee-native-review-team:native-review-leader");
  const text = out.files["agents/native-review-reviewer.md"];
  const fm = parse(text.split("---")[1]);
  assert.deepEqual(fm.tools, ["Read", "Glob", "Grep", "SendMessage"]);
  assert.match(text, /cited files independently/);
  assert.match(text, /Claiming unrun tests passed/);
  assert(!text.includes("permissionMode:"));
  assert.equal(JSON.parse(out.files["crewbee-projection.json"]).realHostVerified, false);
});
test("projection deterministic and source customization changes digest", () => {
  assert.deepEqual(compile(), compile());
  const team = source();
  team.agents[0].responsibilityCore.objective = "Inspect only documentation";
  assert.notEqual(JSON.parse(compile().files["crewbee-projection.json"]).sourceDigest, JSON.parse(api.projectClaudePlugin(team).files["crewbee-projection.json"]).sourceDigest);
});
test("exact delegation guard rejects built-ins, other Teams, missing types and fork bypass", () => {
  const { policy } = compile();
  for (const input of [{ subagent_type: "Explore" }, { subagent_type: "other:worker" }, {}, { subagent_type: policy.roles[policy.leader].delegates[0], fork: true }, { subagent_type: policy.roles[policy.leader].delegates[0], name: "worker" }]) {
    assert.equal(verdict(evaluateHook(policy, event(policy.leader, "Agent", input))), "deny");
  }
  assert.deepEqual(evaluateHook(policy, event(policy.leader, "Agent", { subagent_type: policy.roles[policy.leader].delegates[0], run_in_background: true })), {});
});
test("reviewer cannot mutate, invoke a shell or delegate; no auto-approval", () => {
  const { policy } = compile();
  const reviewer = `${policy.pluginName}:native-review-reviewer`;
  for (const tool of ["Write", "Edit", "Bash", "PowerShell", "Agent", "mcp__unknown__write"]) assert.equal(verdict(evaluateHook(policy, event(reviewer, tool))), "deny");
  assert.deepEqual(evaluateHook(policy, event(reviewer, "Read")), {});
});
test("Owner routing rejects member messages to siblings, accepts main; native direct is explicit", () => {
  const { policy } = compile();
  const reviewer = `${policy.pluginName}:native-review-reviewer`;
  assert.equal(verdict(evaluateHook(policy, event(reviewer, "SendMessage", { to: "peer" }))), "deny");
  assert.deepEqual(evaluateHook(policy, event(reviewer, "SendMessage", { to: "main" })), {});
  policy.communication = "native-direct";
  assert.deepEqual(evaluateHook(policy, event(reviewer, "SendMessage", { to: "peer" })), {});
});
test("unrelated host agents and events are not claimed as CrewBee sessions", () => {
  const { policy } = compile();
  assert.deepEqual(evaluateHook(policy, event("Explore", "Bash")), {});
  assert.deepEqual(evaluateHook(policy, { hook_event_name: "SubagentStart" }), {});
  assert.deepEqual(evaluateHook(policy, event(undefined, "Agent")), {});
  assert.deepEqual(evaluateHook(policy, event("toString", "Agent")), {});
});
test("ask preserved without weakening deny or host permissions", () => {
  const team = source();
  team.agents[0].runtimeConfig.permission.push({ permission: "read", pattern: "*", action: "ask" });
  const out = api.projectClaudePlugin(team);
  const role = Object.keys(out.policy.roles).find(x => x.endsWith("explorer"));
  assert.equal(verdict(evaluateHook(out.policy, event(role, "Read"))), "ask");
  team.agents[0].runtimeConfig.permission.push({ permission: "read", pattern: "*", action: "deny" });
  const denied = api.projectClaudePlugin(team);
  assert.equal(verdict(evaluateHook(denied.policy, event(role, "Read"))), "deny");
});
test("untranslatable tools, patterns, assets and model configuration fail explicitly", () => {
  for (const key of ["skills", "instructions", "mcpServers", "memory", "hooks"]) {
    const team = source();
    team.agents[0].runtimeConfig[key] = ["skills", "instructions", "mcpServers"].includes(key) ? ["unbound"] : "unbound";
    assert.throws(() => api.projectClaudePlugin(team), /native asset binding/);
  }
  const team = source();
  team.agents[0].runtimeConfig.requestedTools.push("lsp_diagnostics");
  assert.throws(() => api.projectClaudePlugin(team), /unsupported tool/);
  team.agents[0].runtimeConfig.requestedTools.pop();
  team.agents[0].runtimeConfig.requestedTools.push("toString");
  assert.throws(() => api.projectClaudePlugin(team), /unsupported tool/);
  team.agents[0].runtimeConfig.requestedTools.pop();
  team.agents[0].runtimeConfig.permission[0].pattern = "src/**";
  assert.throws(() => api.projectClaudePlugin(team), /patterned permission/);
  const withModel = source();
  withModel.manifest.agentRuntime = { "$default": { model: "other/model" } };
  assert.throws(() => api.projectClaudePlugin(withModel), /host-specific model/);
  assert.match(api.projectClaudePlugin(withModel, { model: "inherit" }).diagnostics.join(), /override/);
});
test("invalid identities and missing collaboration targets are rejected", () => {
  const team = source();
  team.manifest.id = "../../escape";
  assert.throws(() => api.projectClaudePlugin(team), /safe slug/);
  const unknown = source();
  unknown.agents[0].collaboration.defaultConsults.push("missing");
  assert.throws(() => api.projectClaudePlugin(unknown), /unknown collaboration/);
  assert.throws(() => api.projectClaudePlugin(source(), { communication: "magic" }), /communication/);
});
test("loader refuses partial malformed assets instead of silently losing a member", () => {
  const copy = mkdtempSync(path.join(path.dirname(built), "source-test-"));
  cpSync(example, copy, { recursive: true, errorOnExist: true });
  writeFileSync(path.join(copy, "broken.agent.md"), "---\nid: broken\n---\n", { flag: "wx" });
  assert.throws(() => api.loadClaudeTeam(copy), /Incomplete Team/);
});

function sourceWithBody(body, frontmatter = "") {
  const copy = mkdtempSync(path.join(path.dirname(built), "body-test-"));
  cpSync(example, copy, { recursive: true, errorOnExist: true });
  const file = path.join(copy, "explorer.agent.md");
  const original = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  writeFileSync(file, original.replace(/\n---\n$/, `\n${frontmatter}---\n${body}`));
  return copy;
}

test("strict body rejects unheaded content and preamble instead of silently dropping it", () => {
  for (const body of ["UNHEADED_DO_NOT_DROP", "PREAMBLE_DO_NOT_DROP\n\n## Valid Notes\nValid content"]) {
    assert.throws(() => api.loadClaudeTeam(sourceWithBody(body)), /Incomplete Team:.*outside ## sections/);
  }
});

test("strict body rejects duplicate normalized heading keys", () => {
  assert.throws(() => api.loadClaudeTeam(sourceWithBody("## Review Notes\nFIRST_VALUE\n\n## review-notes\nSECOND_VALUE\n")), /Incomplete Team:.*Duplicate markdown body section key 'review_notes'/);
});

test("supplemental fields survive loading and projection.include controls the packaged prompt", async () => {
  const copy = sourceWithBody("## Review Notes\nBODY_INCLUDED_MARKER\n\n## Private Notes\nBODY_EXCLUDED_MARKER\n", "x_user_extension:\n  note: FRONTMATTER_INCLUDED_MARKER\nx_private_extension: FRONTMATTER_EXCLUDED_MARKER\nprompt_projection:\n  include: [review_notes, x_user_extension]\n");
  const team = api.loadClaudeTeam(copy);
  const explorer = team.agents.find(agent => agent.metadata.id === "explorer");
  assert.deepEqual(explorer.extraSections.x_user_extension, { note: "FRONTMATTER_INCLUDED_MARKER" });
  assert.equal(explorer.extraSections.x_private_extension, "FRONTMATTER_EXCLUDED_MARKER");
  assert.match(JSON.stringify(explorer.extraSections.review_notes), /BODY_INCLUDED_MARKER/);
  assert.match(JSON.stringify(explorer.extraSections.private_notes), /BODY_EXCLUDED_MARKER/);
  const packed = await packTeam(copy);
  const projected = readFileSync(path.join(packed.plugin, "agents/native-review-explorer.md"), "utf8");
  assert.match(projected, /BODY_INCLUDED_MARKER/);
  assert.match(projected, /FRONTMATTER_INCLUDED_MARKER/);
  assert.doesNotMatch(projected, /BODY_EXCLUDED_MARKER|FRONTMATTER_EXCLUDED_MARKER/);
  assert.equal(smokeArchive(packed.archive, packed.sha256).hostValidated, false);
});
test("packaged archive roundtrip, checksums and spawned Hook process pass without credentials", async () => {
  const packed = await packTeam(example);
  const smoke = smokeArchive(packed.archive, packed.sha256);
  assert.equal(smoke.agents, 4);
  assert.equal(smoke.hostValidated, false);
  const malformed = spawnSync(process.execPath, [path.join(packed.plugin, "scripts/guard.mjs")], { windowsHide: true, input: "bad JSON", encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: packed.plugin } });
  assert.equal(malformed.status, 2);
  assert.match(malformed.stderr, /tool blocked/);
  const missing = spawnSync(process.execPath, [path.join(packed.plugin, "scripts/guard.mjs")], { windowsHide: true, input: "{}", encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: path.join(built, "nonexistent") } });
  assert.equal(missing.status, 2);
});

test("self-review: preserve binding descriptions and projected collaboration paths", () => {
  const team = source();
  const leader = team.agents.find(a => a.metadata.id === "leader");
  leader.collaboration.defaultConsults = [{ agentRef: "explorer", description: "CONSULT_CUSTOM_MARKER" }];
  leader.collaboration.defaultHandoffs = [{ agentRef: "reviewer", description: "HANDOFF_CUSTOM_MARKER" }];
  leader.promptProjection = { include: ["collaboration.default_consults", "collaboration.default_handoffs"] };
  const text = api.projectClaudePlugin(team).files["agents/native-review-leader.md"].split("## Agent Contract")[1];
  assert.match(text, /CONSULT_CUSTOM_MARKER/);
  assert.match(text, /HANDOFF_CUSTOM_MARKER/);
  assert.match(text, /crewbee-native-review-team:native-review-explorer/);
  assert.match(text, /crewbee-native-review-team:native-review-reviewer/);
});

test("self-review: reject source file symlinks before consuming outside content", t => {
  const copy = mkdtempSync(path.join(path.dirname(built), "source-link-test-"));
  cpSync(example, copy, { recursive: true, errorOnExist: true });
  try { symlinkSync(path.join(example, "explorer.agent.md"), path.join(copy, "outside.agent.md")); }
  catch (error) { if (error.code === "EPERM") return t.skip("Windows file symlink privilege unavailable"); throw error; }
  assert.throws(() => api.loadClaudeTeam(copy), /regular file.*symlink/);
});

test("self-review: failed tar leaves no candidate and repeated packs preserve user edits", async () => {
  const parent = path.dirname(built);
  const candidates = () => readdirSync(parent).filter(name => name.startsWith("package-")).sort();
  const before = candidates();
  const oldPath = process.env.PATH;
  try {
    process.env.PATH = path.join(built, "no-executables");
    await assert.rejects(packTeam(example), /tar failed/);
  } finally {
    if (oldPath === undefined) delete process.env.PATH; else process.env.PATH = oldPath;
  }
  assert.deepEqual(candidates(), before);
  const first = await packTeam(example);
  const custom = path.join(first.plugin, "user-note.txt");
  writeFileSync(custom, "PRESERVE_EXISTING_CUSTOMIZATION", { flag: "wx" });
  const second = await packTeam(example);
  assert.notEqual(first.plugin, second.plugin);
  assert.equal(readFileSync(custom, "utf8"), "PRESERVE_EXISTING_CUSTOMIZATION");
  assert.equal(smokeArchive(second.archive, second.sha256).agents, 4);
});

test("self-review: preflight isolates environment without launching a host", async t => {
  const argv = process.argv;
  const oldSentinel = process.env.CREWBEE_PRIVATE_ENV_SENTINEL;
  process.env.CREWBEE_PRIVATE_ENV_SENTINEL = "synthetic-test-value";
  const calls = [];
  const mock = t.mock.method(childProcess, "spawnSync", (command, args, options) => {
    calls.push({ command, args, options });
    assert.equal(options.env.CREWBEE_PRIVATE_ENV_SENTINEL, undefined);
    assert.equal(options.env.HOME, path.join(options.env.CLAUDE_CONFIG_DIR, "home"));
    assert.equal(options.env.USERPROFILE, options.env.HOME);
    assert.equal(options.env.DISABLE_UPDATES, "1");
    assert.equal(options.windowsHide, true);
    return { status: 0, stdout: args[0] === "--version" ? "2.1.332" : "synthetic validation only", stderr: "" };
  });
  syncBuiltinESMExports();
  try {
    process.argv = [process.execPath, "preflight.mjs", built];
    await import("../../../scripts/harnesses/claude-code/preflight.mjs");
    assert.deepEqual(calls.map(call => call.args[0]), ["--version", "plugin"]);
  } finally {
    process.argv = argv;
    if (oldSentinel === undefined) delete process.env.CREWBEE_PRIVATE_ENV_SENTINEL; else process.env.CREWBEE_PRIVATE_ENV_SENTINEL = oldSentinel;
    mock.mock.restore();
    syncBuiltinESMExports();
  }
});
