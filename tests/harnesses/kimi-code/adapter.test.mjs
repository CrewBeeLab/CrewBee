import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';

if (!process.env.KIMI_ADAPTER_BUNDLE || !process.env.KIMI_TEST_ROOT) throw new Error('Run scripts/harnesses/kimi-code/verify.mjs to isolate test output.');
const { loadKimiTeam, projectKimiTeam, writeKimiBundle, verifyKimiBundle } = await import(pathToFileURL(process.env.KIMI_ADAPTER_BUNDLE));
const fixture = path.resolve('integrations/kimi-code/example-team');
const binding = JSON.parse(readFileSync('integrations/kimi-code/bindings.json', 'utf8'));
const team = () => loadKimiTeam(fixture);
const header = (text) => parse(text.split('---\n')[1]);
const temp = () => mkdtempSync(path.join(process.env.KIMI_TEST_ROOT, 'test-'));

test('shared loader, canonical ids, native Markdown and capability manifest form one bundle', () => {
  const source = team();
  const before = JSON.stringify(source);
  const bundle = projectKimiTeam(source, binding);
  assert.equal(JSON.stringify(source), before, 'projection must not mutate source');
  assert.equal(bundle.leader, 'audit-leader');
  assert.equal(JSON.parse(bundle.files['kimi.plugin.json']).agents, './agents/');
  const leader = header(bundle.files['agents/audit-leader.md']);
  assert.deepEqual(leader.subagents, ['audit-explorer', 'audit-executor', 'audit-reviewer']);
  assert.ok(['Agent', 'TaskList', 'TaskOutput', 'TaskStop', 'WaitFor'].every((t) => leader.tools.includes(t)));
  assert.equal(leader.override, false);
  assert.match(bundle.files['agents/audit-leader.md'], /\$\{base_prompt\}/);
  assert.match(bundle.files['agents/audit-leader.md'], /independent-review/);
  assert.match(bundle.files['agents/audit-executor.md'], /Task Evidence/);
  assert.match(bundle.files['agents/audit-leader.md'], /run_in_background=true at least twice before waiting/);
});

test('read-only reviewer has no command, write, skill or delegation access', () => {
  const file = projectKimiTeam(team(), binding).files['agents/audit-reviewer.md'];
  const agent = header(file);
  assert.deepEqual(agent.tools, ['Read', 'Glob', 'Grep']);
  assert.deepEqual(agent.subagents, []);
  assert.ok(['Agent', 'AgentSwarm', 'Bash', 'Write', 'Edit', 'Skill'].every((t) => agent.disallowedTools.includes(t)));
  assert.match(file, /complete, self-contained handoff/);
});

test('explicit source selection and deterministic output carry no local source path', () => {
  const a = projectKimiTeam(team(), binding);
  assert.deepEqual(a, projectKimiTeam(team(), binding));
  assert.ok(!JSON.stringify(a).includes(fixture));
  const metadata = JSON.parse(a.files['crewbee.projection.json']);
  assert.equal(metadata.verification, 'local-contract-only');
  assert.equal(metadata.sourceDefinitionSha256.length, 64);
});

test('canonical references come from the common normalizer', () => {
  const source = team();
  source.manifest.id = 'renamed-team';
  const result = projectKimiTeam(source, { ...binding, read_only_agents: [] });
  assert.equal(result.leader, 'renamed-audit-leader');
  assert.ok(header(result.files['agents/renamed-audit-leader.md']).subagents.every((id) => id.startsWith('renamed-')));
});

test('user customization is reloaded and changes provenance plus native prompt', () => {
  const dir = path.join(temp(), 'custom-team'); cpSync(fixture, dir, { recursive: true });
  const original = projectKimiTeam(loadKimiTeam(dir), binding);
  const agentFile = path.join(dir, 'audit-reviewer.agent.md');
  writeFileSync(agentFile, readFileSync(agentFile, 'utf8') + '\n## Custom Acceptance\n\nRequire a reproducible failing input before accepting the fix.\n');
  const changed = projectKimiTeam(loadKimiTeam(dir), binding);
  assert.match(changed.files['agents/audit-reviewer.md'], /reproducible failing input/);
  assert.notEqual(JSON.parse(changed.files['crewbee.projection.json']).sourceDefinitionSha256, JSON.parse(original.files['crewbee.projection.json']).sourceDefinitionSha256);
});

test('built-in Kimi names cannot be shadowed by an exported Team', () => {
  const source = team();
  source.manifest.id = 'agent-team';
  const leader = source.agents.find(a => a.metadata.id === 'audit-leader');
  leader.metadata.id = 'agent';
  source.manifest.leader.agentRef = 'agent';
  for (const a of source.agents) a.collaboration.defaultConsults = a.collaboration.defaultConsults.map(x => x === 'audit-leader' ? 'agent' : x);
  assert.throws(() => projectKimiTeam(source, { ...binding, read_only_agents: [] }), /reserved_agent_name/);
});

for (const [name, mutate, expected] of [
  ['unknown tool', (s) => s.agents[0].runtimeConfig.requestedTools.push('magic'), /unsupported_tool/],
  ['scoped permission', (s) => { s.agents[0].runtimeConfig.permission[0].pattern = 'src/**'; }, /permission_pattern/],
  ['missing target', (s) => s.agents[0].collaboration.defaultConsults.push('outside-team'), /invalid_team/],
  ['duplicate identity', (s) => s.agents.push(s.agents[0]), /duplicate_agent/],
  ['model strictness', (s) => { s.manifest.agentRuntime = { 'audit-executor': { model: 'example', strict: true } }; }, /strict_model/],
  ['unresolved skill', (s) => { s.agents[0].runtimeConfig.skills = ['uninstalled']; }, /unresolved_runtime_attachment/],
  ['read-only write escape', (s) => s.agents.find(a => a.metadata.id === 'audit-reviewer').runtimeConfig.requestedTools.push('bash'), /read_only_violation/],
  ['host template expansion', (s) => { s.agents[0].responsibilityCore.objective = '${plugin_sections}'; }, /host_template_in_source/],
  ['delegation overrides', (s) => { s.agents[0].collaboration.defaultConsults = [{ agentRef: 'audit-leader', description: 'help', runtimeConfig: { requestedTools: ['write'] } }]; }, /binding_override/],
]) test(`rejects ${name} without silently reducing the Team`, () => {
  const source = team(); mutate(source);
  assert.throws(() => projectKimiTeam(source, binding), expected);
});

test('requires explicit acceptance of host permissions and supported transport', () => {
  assert.throws(() => projectKimiTeam(team(), { ...binding, permission_mode: 'force-allow' }));
  assert.throws(() => projectKimiTeam(team(), { ...binding, communication: 'peer-mailbox' }));
  assert.throws(() => projectKimiTeam(team(), { ...binding, require_enforced_team_boundary: true }), /unverified_team_boundary/);
  assert.throws(() => projectKimiTeam(team(), { ...binding, ignored_option: true }));
  assert.throws(() => projectKimiTeam(team(), { ...binding, read_only_agents: ['typo'] }), /unknown_read_only_agent/);
});

test('whole-tool deny survives inherited permissions', () => {
  const source = team();
  source.agents.find(a => a.metadata.id === 'audit-executor').runtimeConfig.permission.push({ permission: 'bash', pattern: '*', action: 'deny' });
  const agent = header(projectKimiTeam(source, binding).files['agents/audit-executor.md']);
  assert.ok(!agent.tools.includes('Bash'));
  assert.ok(agent.disallowedTools.includes('Bash'));
});

test('partial Team parse cannot silently drop a broken member', () => {
  const dir = path.join(temp(), 'source'); cpSync(fixture, dir, { recursive: true });
  writeFileSync(path.join(dir, 'broken.agent.md'), 'not a valid profile');
  assert.throws(() => loadKimiTeam(dir), /team_load_issues/);
});

test('export refuses collisions and verifies hand-edited or extra artifacts', () => {
  const dir = path.join(temp(), 'plugin');
  const bundle = projectKimiTeam(team(), binding);
  writeKimiBundle(bundle, dir); verifyKimiBundle(dir);
  assert.throws(() => writeKimiBundle(bundle, dir), /EEXIST/);
  writeFileSync(path.join(dir, 'secret.env'), 'not-a-secret');
  assert.throws(() => verifyKimiBundle(dir), /unexpected_file/);
  const changed = path.join(temp(), 'changed'); writeKimiBundle(bundle, changed);
  writeFileSync(path.join(changed, 'agents/audit-reviewer.md'), 'hand edit');
  assert.throws(() => verifyKimiBundle(changed), /modified_generated_file/);
});

test('output file traversal is rejected before directory creation', () => {
  const dir = path.join(temp(), 'bad');
  assert.throws(() => writeKimiBundle({ files: { '../escape': 'x' } }, dir), /unsafe_output_path/);
  mkdirSync(dir); // proves validation did not create it
});

test('packager produces repeatable archives, rejects hand edits and refuses overwrite', () => {
  const dir = temp(); const plugin = path.join(dir, 'plugin');
  writeKimiBundle(projectKimiTeam(team(), binding), plugin);
  const run = (out) => spawnSync(process.env.PYTHON ?? 'python', ['scripts/harnesses/kimi-code/package.py', plugin, path.join(dir, out)], { encoding: 'utf8' });
  assert.equal(run('a.zip').status, 0); assert.equal(run('b.zip').status, 0);
  assert.deepEqual(readFileSync(path.join(dir, 'a.zip')), readFileSync(path.join(dir, 'b.zip')));
  assert.notEqual(run('a.zip').status, 0);
  writeFileSync(path.join(plugin, 'agents/audit-leader.md'), 'altered');
  assert.notEqual(run('c.zip').status, 0);
});
