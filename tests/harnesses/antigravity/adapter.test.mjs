import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, mkdtemp, cp } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { buildAdapter, artifactRoot, root } from '../../../scripts/harnesses/antigravity/build.mjs';
import { packageTeam } from '../../../scripts/harnesses/antigravity/package.mjs';
import { verifyPackage } from '../../../scripts/harnesses/antigravity/verify-package.mjs';

const { modulePath } = await buildAdapter();
const { loadAntigravityTeam, projectAntigravityTeam } = await import(pathToFileURL(modulePath).href);
const example = path.join(root, 'integrations/antigravity/example-teams/audit-team');
const team = loadAntigravityTeam(example);
const options = { routing: 'owner-mediated' };
const project = value => projectAntigravityTeam(value, options);
const metadata = text => parse(text.split('---\n')[1]);
function changed(change) { const copy = structuredClone(team); change(copy); return copy; }

test('file assets load through the shared loader and generate native agents with stable identity', () => {
  const bundle = project(team);
  assert.equal(bundle.leader, 'audit-leader');
  assert.equal(Object.keys(bundle.files).filter(name => name.startsWith('agents/')).length, 4);
  const leader = metadata(bundle.files['agents/audit-leader.md']);
  assert.equal(leader.mainAgent, true); assert.equal(leader.subagent, false);
  assert.ok(leader.tools.includes('invoke_subagent')); assert.ok(leader.tools.includes('manage_subagents'));
  assert.match(bundle.files['agents/audit-leader.md'], /Subagents/);
  assert.match(bundle.files['agents/audit-leader.md'], /conversation ID/);
});
test('reviewer has native read/search/message tools, no write/shell/MCP/delegation', () => {
  const reviewer = metadata(project(team).files['agents/audit-reviewer.md']);
  assert.equal(reviewer.mainAgent, false); assert.equal(reviewer.subagent, true);
  assert.equal(reviewer.inheritMcp, false);
  assert.deepEqual(reviewer.tools, ['find_by_name', 'grep_search', 'send_message', 'view_file']);
  assert.equal(reviewer.commandExecutionPolicy, 'off');
});
test('byte-identical projection and portable provenance', () => {
  assert.deepEqual(project(team), project(team));
  const json = JSON.stringify(project(team));
  assert.ok(!json.includes(root.replaceAll('\\', '\\\\')));
  assert.ok(!json.includes('teamReadme'));
});
test('user edit survives normalization and rendering', () => {
  const bundle = project(changed(t => { t.agents[1].responsibilityCore.objective = 'UNIQUE-AUDIT-OBJECTIVE'; }));
  assert.match(bundle.files[`agents/${team.agents[1].metadata.id}.md`], /UNIQUE-AUDIT-OBJECTIVE/);
});
test('unsupported constraints fail instead of silently weakening the Team', () => {
  for (const mutate of [
    t => t.agents[0].runtimeConfig.requestedTools.push('lsp_diagnostics'),
    t => t.agents[0].runtimeConfig.permission[0].pattern = 'src/**',
    t => t.agents[0].runtimeConfig.permission[0].action = 'ask',
    t => t.agents[0].runtimeConfig.permission.push(t.agents[0].runtimeConfig.permission[0]),
    t => t.agents[0].runtimeConfig.instructions = ['unknown.md'],
    t => t.manifest.agentRuntime = { 'audit-leader': { model: 'unmapped-provider-model' } },
    t => t.agents[0].collaboration.defaultConsults = ['outside-team'],
    t => t.agents[0].collaboration.defaultConsults = [{agentRef:'audit-scout',description:'x',runtimeConfig:{requestedTools:['bash']}}],
  ]) assert.throws(() => project(changed(mutate)));
});
test('unknown permission and undeclared permission are rejected', () => {
  assert.throws(() => project(changed(t => t.agents[0].runtimeConfig.permission[0].permission = 'made-up')));
  assert.throws(() => project(changed(t => t.agents[0].runtimeConfig.permission.shift())));
});
test('broad deny removes the mapped capability', () => {
  const bundle = project(changed(t => t.agents.find(a => a.metadata.id === 'audit-leader').runtimeConfig.permission.find(p => p.permission === 'task').action = 'deny'));
  assert.ok(!metadata(bundle.files['agents/audit-leader.md']).tools.includes('invoke_subagent'));
});
test('unsafe IDs and collisions cannot escape generated directories', () => {
  assert.throws(() => project(changed(t => t.manifest.id = '../escape')));
  assert.throws(() => project(changed(t => t.agents[0].canonicalAgentId = '../escape')));
  assert.throws(() => project(changed(t => t.agents[1].canonicalAgentId = t.agents[0].canonicalAgentId)));
});
test('routing enforcement is explicit and unsupported strict mode fails', () => {
  assert.throws(() => projectAntigravityTeam(team, {routing:'owner-mediated',requireEnforcedRouting:true}));
  assert.throws(() => projectAntigravityTeam(team, {routing:'anything'}));
  const peers = changed(t => t.agents.find(a => a.metadata.id === 'audit-scout').collaboration.defaultConsults = ['audit-analyst']);
  assert.throws(() => project(peers), /explicit collaboration binding/);
  const bundle = projectAntigravityTeam(peers, {routing:'team-defined'});
  assert.match(bundle.files['agents/audit-scout.md'], /peer messages only to declared targets/);
  assert.equal(JSON.parse(bundle.files['crewbee/projection.json']).routingEnforced, false);
});
test('partial loader errors are fatal to distribution', async () => {
  const scratch = await mkdtemp(path.join(artifactRoot, 'partial-'));
  await cp(example, path.join(scratch, 'team'), {recursive:true});
  await writeFile(path.join(scratch, 'team/broken.agent.md'), '---\nbroken: true\n---\n');
  assert.throws(() => loadAntigravityTeam(path.join(scratch, 'team')), /agent_profile_load_failed/);
});
test('native package roundtrip, hashes, exact inventory, tamper detection and no overwrite', async () => {
  const first = await packageTeam(example);
  const second = await packageTeam(example);
  assert.notEqual(first.pluginDirectory, second.pluginDirectory);
  assert.deepEqual(await readFile(path.join(first.pluginDirectory, 'checksums.json')), await readFile(path.join(second.pluginDirectory, 'checksums.json')));
  const extracted = await mkdtemp(path.join(artifactRoot, 'extract-'));
  const unpack = spawnSync('tar', ['-xzf', first.archive, '-C', extracted], {encoding:'utf8'});
  assert.equal(unpack.status, 0, unpack.stderr);
  const directory = path.join(extracted, 'crewbee-audit-team');
  assert.equal((await verifyPackage(directory)).agents, 4);
  const guide = await readFile(path.join(directory, 'README.md'), 'utf8');
  for (const command of [
    'agy plugin install "./crewbee-audit-team"',
    'agy --agent audit-leader',
    'agy plugin uninstall crewbee-audit-team',
  ]) assert.ok(guide.includes(command), command);
  await writeFile(path.join(directory, 'README.md'), 'tampered');
  await assert.rejects(verifyPackage(directory), /Checksum mismatch/);
  const extra = path.join(second.pluginDirectory, 'unexpected');
  await mkdir(extra); await writeFile(path.join(extra, 'secret.txt'), 'test fixture, not a credential');
  await assert.rejects(verifyPackage(second.pluginDirectory), /inventory mismatch/);
});
