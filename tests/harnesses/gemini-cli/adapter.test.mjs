import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { adapter, artifacts, materialize, packExtension, root, run } from "../../../scripts/harnesses/gemini-cli/lib.mjs";

if (!process.env.CREWBEE_GEMINI_BUILD) throw new Error("Run scripts/harnesses/gemini-cli/verify.mjs for isolated compilation.");
const api = adapter(process.env.CREWBEE_GEMINI_BUILD);
const require = createRequire(import.meta.url);
const { evaluate } = require("../../../integrations/gemini-cli/hooks/boundary.cjs");
const source = path.join(root, "integrations/gemini-cli/teams/research-team");
const load = () => api.loadGeminiTeam(source);
const project = team => api.projectGeminiTeam(team, { communication: "owner-relay" });
mkdirSync(artifacts, { recursive: true });
const scratch = mkdtempSync(path.join(artifacts, "test-"));

test("C08 filesystem default inherit projects and explicit role model takes precedence", () => {
  const defaultYaml = "\nagent_runtime:\n  $default:\n    model: inherit\n";
  for (const explicit of [false, true]) {
    const copy = path.join(scratch, explicit ? "c08-explicit" : "c08-default");
    mkdirSync(copy);
    // Fresh files only; preserve the repository template and previous fixtures.
    for (const name of ["team.manifest.yaml", "team.policy.yaml", "leader.agent.md", "explorer.agent.md", "analyst.agent.md", "reviewer.agent.md", "TEAM.md"]) {
      const content = readFileSync(path.join(source, name), "utf8") + (name === "team.manifest.yaml"
        ? defaultYaml + (explicit ? "  reviewer:\n    model: gemini-test-explicit\n" : "") : "");
      writeFileSync(path.join(copy, name), content, { flag: "wx" });
    }
    const team = api.loadGeminiTeam(copy);
    assert.equal(team.manifest.agentRuntime.$default.model, "inherit");
    if (explicit) assert.equal(team.manifest.agentRuntime["research-reviewer"].model, "gemini-test-explicit");
    const output = project(team);
    for (const id of output.report.members) {
      const agent = parse(output.files[`agents/${id}.md`].split("---")[1]);
      assert.equal(agent.model, explicit && id === "research-reviewer" ? "gemini-test-explicit" : "inherit");
    }
  }
});

test("shared loader canonicalizes a four-agent Team and emits native extension artifacts", () => {
  const output = project(load());
  assert.equal(output.report.owner, "research-leader");
  assert.deepEqual(output.report.members.sort(), ["research-analyst", "research-explorer", "research-reviewer"]);
  const manifest = JSON.parse(output.files["gemini-extension.json"]);
  assert.equal(manifest.version, api.ADAPTER_VERSION);
  assert.match(output.files["GEMINI.md"], /independent review/i);
  assert.match(output.files["GEMINI.md"], /invoke_agent/);
  for (const member of output.report.members) {
    const frontmatter = parse(output.files[`agents/${member}.md`].split("---")[1]);
    assert.deepEqual(frontmatter.tools, ["read_file", "glob", "grep_search"]);
    assert.equal(frontmatter.name, member);
    assert.equal(frontmatter.model, "inherit");
  }
  assert.doesNotMatch(JSON.stringify(output), /F:\\\\|E:\\\\|my-notes-private/);
});

test("customizing source assets changes digest and precise rendered content", () => {
  const copy = path.join(scratch, "custom-team");
  cpSync(source, copy, { recursive: true });
  const file = path.join(copy, "team.manifest.yaml");
  writeFileSync(file, readFileSync(file, "utf8").replace("Produce verifiable repository findings with independent review.", "Investigate the exact requested module, evidence marker 8472."));
  const original = project(load());
  const customized = project(api.loadGeminiTeam(copy));
  assert.notEqual(original.report.sourceDigest, customized.report.sourceDigest);
  assert.match(customized.files["GEMINI.md"], /evidence marker 8472/);
});

test("unsupported tool/permission/model/skills and direct transport fail explicitly", () => {
  for (const mutate of [
    t => t.agents[0].runtimeConfig.requestedTools.push("unknown-tool"),
    t => t.agents[0].runtimeConfig.permission[0].pattern = "src/**",
    t => t.agents[0].runtimeConfig.skills = ["unknown-skill"],
    t => t.manifest.agentRuntime = { $default: { model: "gpt-5" } },
    t => t.agents.find(a => a.metadata.id === "research-explorer").runtimeConfig.requestedTools.push("task"),
  ]) {
    const team = load(); mutate(team); assert.throws(() => project(team));
  }
  assert.throws(() => api.projectGeminiTeam(load()), /owner-relay/);
  assert.throws(() => api.projectGeminiTeam(load(), { communication: "direct-required" }), /peer messaging/);
});

test("Owner wildcard deny cannot silently permit delegation", () => {
  const team = load();
  team.agents.find(a => a.metadata.id === "research-leader").runtimeConfig.permission.push({ permission: "*", pattern: "*", action: "deny" });
  assert.throws(() => project(team), /prevents Owner delegation/);
});

test("invalid source profiles are not silently skipped and unsafe IDs cannot escape output", () => {
  const copy = path.join(scratch, "invalid-team"); cpSync(source, copy, { recursive: true });
  writeFileSync(path.join(copy, "broken.agent.md"), "---\nnot: [valid\n---\n");
  assert.throws(() => api.loadGeminiTeam(copy), /agent_profile_load_failed/);
  const team = load(); team.manifest.id = "../escape";
  assert.throws(() => project(team), /Unsafe Gemini identifier/);
});

test("native member allowlist removes denied writes; ask maps to Policy not automatic allow", () => {
  const team = load();
  const reviewer = team.agents.find(a => a.metadata.id === "research-reviewer");
  reviewer.runtimeConfig.requestedTools.push("write");
  reviewer.runtimeConfig.permission.push({ permission: "write", pattern: "*", action: "deny" });
  reviewer.runtimeConfig.permission.find(p => p.permission === "read").action = "ask";
  const output = project(team);
  assert.doesNotMatch(output.files["agents/research-reviewer.md"].split("---")[1], /write_file/);
  assert.match(output.files["policies/crewbee.toml"], /subagent = "research-reviewer"[\s\S]+decision = "ask_user"/);
  assert.doesNotMatch(output.files["policies/crewbee.toml"], /decision = "allow"/);
});

test("boundary rejects unknown targets, missing prompts, tools and malformed events", () => {
  const boundary = JSON.parse(project(load()).files["crewbee-boundary.json"]);
  const event = { hook_event_name: "BeforeTool", tool_name: "invoke_agent", tool_input: { agent_name: "research-explorer", prompt: "Task R1: inspect sources; return evidence to research-leader." } };
  assert.deepEqual(evaluate(event, boundary), {});
  for (const input of [null, {}, { ...event, tool_input: {} }, { ...event, tool_input: { agent_name: "generalist", prompt: "escape" } }, { ...event, tool_name: "run_shell_command" }]) assert.equal(evaluate(input, boundary).decision, "deny");
  assert.deepEqual(evaluate({ ...event, tool_name: "complete_task" }, boundary), {});
});

test("materialization preserves files, hashes all assets, and hook runs as real child process", () => {
  const output = path.join(scratch, "extension");
  const hashes = materialize(project(load()), output);
  for (const [name, hash] of Object.entries(hashes)) assert.equal(createHash("sha256").update(readFileSync(path.join(output, name))).digest("hex"), hash);
  assert.throws(() => materialize(project(load()), output), /EEXIST/);
  const invoke = input => JSON.parse(run(process.execPath, [path.join(output, "hooks/boundary.cjs")], { input }));
  assert.equal(invoke("bad json").decision, "deny");
  assert.deepEqual(invoke(JSON.stringify({ hook_event_name: "BeforeTool", tool_name: "read_file", tool_input: {} })), {});
  assert.equal(invoke(JSON.stringify({ hook_event_name: "BeforeTool", tool_name: "invoke_agent", tool_input: { agent_name: "foreign-agent", prompt: "x" } })).decision, "deny");
});

test("tar packaging round trip preserves extension contents without credentials or source paths", () => {
  const output = path.join(scratch, "archive-extension");
  materialize(project(load()), output);
  const archive = path.join(scratch, "extension.tar.gz");
  run("tar", ["-czf", archive, "-C", output, "."]);
  const contents = run("tar", ["-tzf", archive]);
  assert.match(contents, /gemini-extension.json/);
  assert.match(contents, /agents\/research-reviewer.md/);
  assert.doesNotMatch(contents, /node_modules|\.env|settings\.json/);
  const extracted = path.join(scratch, "extracted"); mkdirSync(extracted);
  run("tar", ["-xzf", archive, "-C", extracted]);
  const hashes = JSON.parse(readFileSync(path.join(extracted, "crewbee-files.json"), "utf8"));
  for (const [name, hash] of Object.entries(hashes)) assert.equal(createHash("sha256").update(readFileSync(path.join(extracted, name))).digest("hex"), hash);
});


test("self-review strict bodies reject lost prose and retain custom sections and Team guidance", () => {
  for (const [label, body] of [
    ['unheaded', 'Important unheaded instruction'],
    ['preamble', 'Lost preamble\n## Local Guidance\nKeep this'],
    ['duplicate', '## Local Guidance\nFirst\n## Local Guidance\nSecond'],
  ]) {
    const copy = path.join(scratch, label); cpSync(source, copy, { recursive: true });
    const file = path.join(copy, 'reviewer.agent.md');
    writeFileSync(file, readFileSync(file, 'utf8') + '\n' + body + '\n');
    assert.throws(() => api.loadGeminiTeam(copy), /agent_profile_load_failed/);
  }
  const copy = path.join(scratch, 'valid-body'); cpSync(source, copy, { recursive: true });
  const file = path.join(copy, 'reviewer.agent.md');
  writeFileSync(file, readFileSync(file, 'utf8') + '\n## Local Guidance\nCB-BODY-RETAINED-991\n');
  const team = api.loadGeminiTeam(copy);
  team.manifest.scope.outOfScope.push('CB-SCOPE-RETAINED-991');
  team.manifest.members['research-reviewer'].delegateWhen = 'CB-GUIDANCE-RETAINED-991';
  const output = project(team);
  for (const name of ['GEMINI.md', 'agents/research-reviewer.md']) {
    assert.match(output.files[name], /CB-SCOPE-RETAINED-991/);
    assert.match(output.files[name], /CB-GUIDANCE-RETAINED-991/);
  }
  assert.match(output.files['agents/research-reviewer.md'], /CB-BODY-RETAINED-991/);
  for (const tool of ['constructor', 'toString', '__proto__']) {
    const invalid = load(); invalid.agents[0].runtimeConfig.requestedTools.push(tool);
    assert.throws(() => project(invalid), /Unsupported Gemini tool/);
  }
});

test("self-review packaging rejects extras, modified files, linked paths and failed tar publication", () => {
  const output = path.join(scratch, 'review-pack');
  materialize(project(load()), output);
  const badOutput = path.join(scratch, 'unexpected-output');
  assert.throws(() => materialize({files: {'../outside.txt': 'no'}}, badOutput), /Unexpected package path/);
  assert.equal(existsSync(badOutput), false);
  const partial = path.join(scratch, 'partial-projection');
  assert.throws(() => materialize({files: {'gemini-extension.json': '{}', 'GEMINI.md': null}}, partial));
  assert.equal(existsSync(path.join(partial, 'gemini-extension.json')), false);
  const dirty = path.join(scratch, 'dirty-package'); cpSync(output, dirty, { recursive: true });
  writeFileSync(path.join(dirty, '.env'), 'fixture only');
  assert.throws(() => packExtension(dirty, dirty + '.tar.gz'), /inventory/);
  assert.equal(existsSync(dirty + '.tar.gz'), false);
  const edited = path.join(scratch, 'edited-package'); cpSync(output, edited, { recursive: true });
  writeFileSync(path.join(edited, 'GEMINI.md'), 'user customization');
  assert.throws(() => packExtension(edited, edited + '.tar.gz'), /content changed/);
  assert.equal(readFileSync(path.join(edited, 'GEMINI.md'), 'utf8'), 'user customization');
  const linked = path.join(scratch, 'linked-parent');
  symlinkSync(output, linked, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => materialize(project(load()), path.join(linked, 'child')), /Linked output path/);
  assert.throws(() => packExtension(linked, path.join(scratch, 'linked.tar.gz')), /Linked output path/);
  const failed = path.join(scratch, 'failed.tar.gz');
  assert.throws(() => packExtension(output, failed, (_command, args) => {
    writeFileSync(args[1], 'partial fixture'); throw new Error('injected tar failure');
  }), /injected tar failure/);
  assert.equal(existsSync(failed), false);
  assert.equal(existsSync(failed + '.sha256'), false);
  const archive = path.join(scratch, 'review-only.tar.gz');
  const hash = packExtension(output, archive);
  assert.equal(createHash('sha256').update(readFileSync(archive)).digest('hex'), hash);
  const listing = run('tar', ['-tzf', archive]).trim().split(/\r?\n/).sort();
  const hashes = JSON.parse(readFileSync(path.join(output, 'crewbee-files.json'), 'utf8'));
  assert.deepEqual(listing, [...Object.keys(hashes), 'crewbee-files.json'].sort());
  assert.throws(() => packExtension(output, archive), /Archive already exists/);
});
