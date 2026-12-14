import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { buildAdapter, artifactRoot } from '../../../scripts/harnesses/copilot-cli/build.mjs';
import { packageTeam, inventory, writeProjection } from '../../../scripts/harnesses/copilot-cli/package.mjs';
import { launchPlan } from '../../../scripts/harnesses/copilot-cli/launch.mjs';

const built = await buildAdapter();
const { loadCopilotTeam, projectCopilotTeam } = await import(pathToFileURL(resolve(built, 'adapter.mjs')));
const { evaluateCopilotTool } = await import(pathToFileURL(resolve(built, 'guard.mjs')));
const teamDir = 'integrations/copilot-cli/teams/copilot-demo-team';
const team = loadCopilotTeam(teamDir);
const binding = { target: 'cli', communication: 'owner-relay', acceptAdvisoryBoundaries: true };
const projection = projectCopilotTeam(team, binding, '0.1.0-preview.1');
const head = text => parse(text.split('---\n')[1]);
const clone = () => structuredClone(team);

test('canonical IDs, Team contract, custom body and native layout survive public pipeline', () => {
  assert.equal(projection.contract.entryAgent, 'copilot-demo-leader');
  assert.equal(Object.keys(projection.contract.agents).length, 4);
  const manifest = JSON.parse(projection.files['plugin.json']);
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(manifest.agents, undefined);
  const leader = projection.files['com.github.copilot/agents/copilot-demo-leader.agent.md'];
  assert.match(leader, /copilot-demo-reviewer/);
  assert.match(leader, /Report task identity/);
  assert.match(leader, /independent-review/);
  assert.ok(head(leader).tools.includes('read_agent'));
  assert.ok(head(leader).tools.includes('list_agents'));
  const reviewer = head(projection.files['com.github.copilot/agents/copilot-demo-reviewer.agent.md']);
  assert.deepEqual(reviewer.tools, ['view', 'glob', 'grep']);
  assert.equal(reviewer['strict-tools-list'], true);
  assert.equal(reviewer['include-custom-instructions'], true);
  assert.equal(projection.contract.sourceDigest, projectCopilotTeam(team, binding, '0.1.0-preview.1').contract.sourceDigest);
});

test('loaded custom Team guidance and leader responsibilities reach every projected role', () => {
  const dir = mkdtempSync(resolve(artifactRoot, 'custom-guidance-'));
  cpSync(teamDir, dir, { recursive: true });
  const manifest = resolve(dir, 'team.manifest.yaml');
  writeFileSync(manifest, readFileSync(manifest, 'utf8')
    .replace('Partition work', 'TEAM_LEADER_GUIDANCE_SENTINEL')
    + '\ncustom_delivery_note: TEAM_EXTENSION_SENTINEL\n');
  const loaded = loadCopilotTeam(dir);
  assert.equal(loaded.manifest.custom_delivery_note, 'TEAM_EXTENSION_SENTINEL');
  const p = projectCopilotTeam(loaded, binding, '0.1.0-preview.1');
  for (const [path, text] of Object.entries(p.files).filter(([path]) => path.endsWith('.agent.md'))) {
    assert.match(text, /TEAM_EXTENSION_SENTINEL/, path);
    assert.match(text, /TEAM_LEADER_GUIDANCE_SENTINEL/, path);
  }
});

test('client fields and native peer capabilities are not generalized to cloud', () => {
  for (const target of ['vscode', 'cloud']) {
    const p = projectCopilotTeam(team, { ...binding, target }, '0.1.0-preview.1');
    assert.equal(p.files['plugin.json'], undefined);
    const h = head(p.files['.github/agents/copilot-demo-reviewer.agent.md']);
    assert.equal(h['user-invocable'], false);
    assert.equal(h.target, 'github-copilot');
    assert.equal(h.handoffs, undefined);
    assert.equal(h.agents, undefined);
    assert.equal(h['strict-tools-list'], undefined);
  }
  assert.throws(() => projectCopilotTeam(team, { ...binding, target: 'cloud', communication: 'native-peer' }, '1.0.0'), /peer messaging/);
});

test('unsafe capabilities fail before generation, including unknown tools and permission patterns', () => {
  assert.throws(() => projectCopilotTeam(team, { target: 'cli' }, '1.0.0'), /acceptAdvisoryBoundaries/);
  for (const mutate of [
    t => t.agents[0].runtimeConfig.requestedTools.push('delegate_status'),
    t => t.agents[0].runtimeConfig.permission[0].pattern = 'src/**',
    t => t.agents[0].runtimeConfig.permission[0].action = 'ask',
    t => t.agents[0].runtimeConfig.skills = ['unbound-skill'],
    t => t.agents[0].collaboration.defaultConsults.push('foreign-agent'),
    t => t.manifest.id = '../escape',
    t => t.modelConfigOverride = { modelPreset: 'opencode' },
    t => t.agents.find(a => a.metadata.id === 'copilot-demo-leader').collaboration.defaultConsults[0] = { agentRef: 'copilot-demo-explorer', description: 'override', runtimeConfig: { requestedTools: ['bash'] } },
  ]) {
    const t = clone(); mutate(t);
    assert.throws(() => projectCopilotTeam(t, binding, '1.0.0'));
  }
});

test('model choice is explicit and canonical binding changes the content digest', () => {
  const t = clone();
  t.manifest.agentRuntime = { $default: { model: 'source-provider/model' } };
  assert.throws(() => projectCopilotTeam(t, binding, '1.0.0'), /explicit Copilot model mapping/);
  const models = Object.fromEntries(t.agents.map(a => [a.metadata.id, 'claude-sonnet-4.6']));
  const mapped = projectCopilotTeam(t, { ...binding, models }, '1.0.0');
  assert.notEqual(mapped.contract.sourceDigest, projection.contract.sourceDigest);
  assert.equal(head(mapped.files['com.github.copilot/agents/copilot-demo-reviewer.agent.md']).model, 'claude-sonnet-4.6');
  t.manifest.agentRuntime.$default.fallbackToHostDefault = false;
  const required = projectCopilotTeam(t, { ...binding, models }, '1.0.0');
  assert.equal(head(required.files['com.github.copilot/agents/copilot-demo-reviewer.agent.md']).modelPolicy, 'required');
  assert.throws(() => projectCopilotTeam(t, { ...binding, models, target: 'cloud' }, '1.0.0'), /strict model/);
});

test('peer messaging is explicit and not granted by collaboration prose', () => {
  const t = clone();
  const leader = t.agents.find(a => a.metadata.id === 'copilot-demo-leader');
  leader.runtimeConfig.requestedTools.push('write_agent');
  leader.runtimeConfig.permission.push({ permission: 'write_agent', action: 'allow', pattern: '*' });
  assert.throws(() => projectCopilotTeam(t, binding, '1.0.0'), /owner-relay/);
  const p = projectCopilotTeam(t, { ...binding, communication: 'native-peer' }, '1.0.0');
  assert.ok(p.contract.agents['copilot-demo-leader'].tools.includes('write_agent'));
  assert.ok(!p.contract.agents['copilot-demo-reviewer'].tools.includes('write_agent'));
  assert.match(p.contract.limitations.join('\n'), /not authenticated/);
});

test('loader rejects partial/skipped agents instead of exporting a smaller silent Team', () => {
  const dir = mkdtempSync(resolve(artifactRoot, 'invalid-team-'));
  cpSync(teamDir, dir, { recursive: true });
  writeFileSync(resolve(dir, 'broken.agent.md'), '---\ninvalid: [\n---\n');
  assert.throws(() => loadCopilotTeam(dir), /Skipped Agent|parse|YAML/i);
});

test('loader rejects unheaded Markdown instead of silently discarding custom text', () => {
  const dir = mkdtempSync(resolve(artifactRoot, 'unheaded-team-'));
  cpSync(teamDir, dir, { recursive: true });
  const file = resolve(dir, 'leader.agent.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('## Evidence report', 'Unheaded private instruction'));
  assert.throws(() => loadCopilotTeam(dir), /Markdown body contains text outside ## sections/);
});

test('guard denies cross-Team delegation, unknown callers, write and malformed requests; never grants permissions', () => {
  const c = projection.contract;
  assert.deepEqual(evaluateCopilotTool(c, { toolName: 'task', toolArgs: { agent_type: 'copilot-demo-explorer' } }), {});
  for (const input of [
    { toolName: 'task', toolArgs: { agent_type: 'general-purpose' } },
    { toolName: 'task', toolArgs: '{broken' },
    { toolName: 'task', toolArgs: {} },
    { toolName: 'view', agentId: 'x', agentType: 'foreign' },
    { toolName: 'view', agentId: 'x' },
    { toolName: 'edit', agentId: 'r', agentType: 'copilot-demo-reviewer' },
    { toolName: 'bash' }, { toolName: 'write_agent' },
  ]) assert.equal(evaluateCopilotTool(c, input).permissionDecision, 'deny');
});

test('package roundtrip, launcher preview, scoped hook and separate audit files', async () => {
  const pkg = await packageTeam({ teamDir, binding, version: '0.1.0-preview.1' });
  const unpack = resolve(pkg.releaseDir, 'unpacked'); mkdirSync(unpack);
  const tar = spawnSync('tar', ['-xzf', pkg.archive, '-C', unpack], { encoding: 'utf8' });
  assert.equal(tar.status, 0, tar.stderr);
  assert.deepEqual(inventory(unpack), JSON.parse(readFileSync(resolve(pkg.releaseDir, 'contents.sha256.json'))));
  const evidence = resolve(pkg.releaseDir, 'evidence');
  const plan = launchPlan(unpack, 'Investigate; do not execute $(anything)', evidence);
  assert.equal(plan.args.at(-1), 'Investigate; do not execute $(anything)');
  assert.ok(!plan.args.includes('--allow-all'));
  const hook = resolve(unpack, 'runtime/hook.mjs');
  const invoke = (input, env = {}) => spawnSync(process.execPath, [hook, 'preToolUse'], { input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, CREWBEE_COPILOT_DIGEST: '', ...env } });
  assert.deepEqual(JSON.parse(invoke({ toolName: 'bash' }).stdout), {});
  const denied = invoke({ toolName: 'bash', sessionId: 'simulated' }, plan.env);
  assert.equal(denied.status, 0);
  assert.equal(JSON.parse(denied.stdout).permissionDecision, 'deny');
  const allowed = invoke({ toolName: 'view', toolArgs: { secret: 'DO-NOT-LOG' } }, plan.env);
  assert.deepEqual(JSON.parse(allowed.stdout), {});
  const logs = inventory(evidence);
  assert.equal(Object.keys(logs).length, 2);
  for (const path of Object.keys(logs)) assert.doesNotMatch(readFileSync(resolve(evidence, path), 'utf8'), /DO-NOT-LOG/);
  assert.throws(() => writeProjection(unpack, {}), /EEXIST/);
  const preview = spawnSync(process.execPath, [resolve(unpack, 'launch.mjs'), 'Read only', evidence], { encoding: 'utf8' });
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(JSON.parse(preview.stdout).args[0], '--plugin-dir');
});
