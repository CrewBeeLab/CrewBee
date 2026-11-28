import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, mkdir, mkdtemp, writeFile, cp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { compileAdapter, writeProjection, root, artifactRoot } from '../../../scripts/harnesses/codebuddy-code/build.mjs';

const { api, output } = await compileAdapter();
const require = createRequire(import.meta.url);
const { evaluateCodeBuddyHook } = require(path.join(output, 'guard-api.cjs'));
const library = api.loadCodeBuddyLibrary(path.join(root, 'integrations/codebuddy-code/teams'));
const project = (lib = library, mode = 'owner') => api.projectCodeBuddyPlugin(lib, { teamId: 'buddy-review-team', collaboration: mode });
const change = (fn) => { const lib = structuredClone(library); fn(lib.teams[0]); return lib; };
const result = project();
const hook = (tool, input, contract = result.contract) => evaluateCodeBuddyHook(contract, { hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input });
const blocked = (value) => value.hookSpecificOutput?.permissionDecision === 'deny';

test('real common loader, normalizer and renderer preserve identity and Team policy', () => {
  assert.equal(library.teams.length, 1);
  assert.equal(Object.keys(result.contract.agents).length, 4);
  assert.equal(result.contract.leader, 'crewbee-buddy-review-team:buddy-review-leader');
  assert.match(result.files['agents/buddy-review-reviewer.md'], /不声称执行了未执行的检查/);
  assert.match(result.files['agents/buddy-review-leader.md'], /buddy-review-explorer/);
  assert.equal(result.contract.sourceDigest, project().contract.sourceDigest);
  const changed = project(change(t => t.policy.workingRules = ['new rule']));
  assert.notEqual(changed.contract.sourceDigest, result.contract.sourceDigest);
});

test('native plugin files and restrictive read-only member tool lists', () => {
  const manifest = JSON.parse(result.files['.codebuddy-plugin/plugin.json']);
  assert.equal(manifest.name, result.contract.pluginName);
  for (const id of ['explorer', 'analyst', 'reviewer']) {
    const md = result.files[`agents/buddy-review-${id}.md`];
    const frontmatter = parse(md.split('---\n')[1]);
    assert.deepEqual(frontmatter.tools, ['Glob', 'Grep', 'Read']);
    for (const tool of ['Agent', 'Bash', 'Write', 'Edit', 'Workflow']) assert.ok(frontmatter.disallowedTools.includes(tool));
    assert.equal(frontmatter.permissionMode, undefined);
    assert.equal(frontmatter.hooks, undefined);
  }
  const hooks = JSON.parse(result.files['hooks/hooks.json']);
  assert.match(hooks.hooks.PreToolUse[0].hooks[0].command, /node "\$\{CODEBUDDY_PLUGIN_ROOT\}/);
});

test('candidate discloses CLI-only scope without claiming historical host checks for new output', () => {
  const contract = JSON.parse(result.files['crewbee-contract.json']);
  assert.equal(contract.support.status, 'experimental-cli-plugin-subagents');
  assert.match(contract.support.webUI, /unsupported-by-this-adapter/);
  assert.equal(contract.support.modelBehavior, 'not-validated');
  assert.notEqual(contract.adapterVersion, contract.support.historicalObservation.adapterVersion);
  assert.match(result.files['README.md'], /normal host restart/);
  assert.match(result.files['README.md'], /Model behavior is not validated/);
  assert.match(result.files['skills/start/SKILL.md'], /otherwise stop and report the missing binding/);
  assert.doesNotMatch(result.files['skills/start/SKILL.md'], /ask the user to restart with --agent/);
});

test('reject unsupported constraints without a permissive projection', () => {
  const mutations = [
    t => t.agents[0].runtimeConfig.permission.push({ permission:'read', action:'deny', pattern:'secrets/*' }),
    t => t.agents[0].runtimeConfig.permission.push({ permission:'write', action:'ask', pattern:'*' }),
    t => t.agents[0].runtimeConfig.skills = ['missing-skill'],
    t => t.agents[0].runtimeConfig.memory = 'project',
    t => t.agents[0].runtimeConfig.mcpServers = ['server'],
    t => t.agents[0].runtimeConfig.requestedTools.push('unknown_tool'),
    t => t.manifest.agentRuntime = { $default: { model: 'provider/model' } },
    t => t.agents[1].collaboration.defaultConsults = [t.manifest.leader.agentRef],
  ];
  for (const mutation of mutations) assert.throws(() => project(change(mutation)));
});

test('reject missing/duplicate Team and unknown collaboration target', () => {
  assert.throws(() => project({ ...library, teams: [] }));
  assert.throws(() => project({ ...library, teams: [...library.teams, ...library.teams] }));
  assert.throws(() => project(change(t => t.agents[0].collaboration.defaultConsults = ['not-in-team'])));
});

test('guard prevents foreign delegation, escalation, resume and alternate routes', () => {
  const target = result.contract.delegationTargets[0];
  assert.deepEqual(hook('Agent', { subagent_type: target, run_in_background: true }), {});
  for (const input of [{ subagent_type:'general-purpose' }, {}, { subagent_type:target, mode:'bypassPermissions' }, { subagent_type:target, resume:'unknown' }, { subagent_type:target, fork:true }, { subagent_type:target, name:'named' }]) assert.ok(blocked(hook('Agent', input)));
  assert.ok(blocked(hook('Task', { subagent_type:'general-purpose' })));
  for (const tool of ['TeamCreate', 'SendMessage', 'Workflow', 'SlashCommand']) assert.ok(blocked(hook(tool, {})));
  assert.deepEqual(hook('Skill', { skill:result.contract.pluginName + ':start' }), {});
  assert.deepEqual(hook('Read', {}), {}); // no blanket allow bypass
});

test('direct preview uses native tools and checks canonical recipients', () => {
  const direct = project(library, 'direct-preview');
  const target = direct.contract.delegationTargets[0];
  assert.ok(direct.contract.agents[target].tools.includes('SendMessage'));
  assert.ok(direct.contract.limitations.some(x => /per-sender/.test(x)));
  assert.ok(blocked(hook('Agent', { subagent_type:target, name:'wrong', team_name:'run-1' }, direct.contract)));
  assert.deepEqual(hook('Agent', { subagent_type:target, name:target.split(':')[1], team_name:'run-1' }, direct.contract), {});
  assert.deepEqual(hook('SendMessage', { type:'message', recipient:target.split(':')[1], content:'evidence' }, direct.contract), {});
  assert.ok(blocked(hook('SendMessage', { type:'message', recipient:'foreign' }, direct.contract)));
  assert.ok(blocked(hook('SendMessage', { type:'broadcast' }, direct.contract)));
});

test('hook subprocess accepts stdin JSON and blocks corrupt input with exit 2', async () => {
  const contractPath = path.join(output, 'contract.json');
  await writeFile(contractPath, JSON.stringify(result.contract), { flag:'wx' });
  const run = input => spawnSync(process.execPath, [path.join(output, 'guard.cjs'), contractPath], { input, encoding:'utf8', windowsHide:true });
  const start = run(JSON.stringify({ hook_event_name:'SessionStart' }));
  assert.equal(start.status, 0);
  assert.match(JSON.parse(start.stdout).hookSpecificOutput.additionalContext, /source/);
  const denied = run(JSON.stringify({ hook_event_name:'PreToolUse', tool_name:'Agent', tool_input:{ subagent_type:'foreign' } }));
  assert.equal(denied.status, 0);
  assert.ok(blocked(JSON.parse(denied.stdout)));
  assert.equal(run('{bad-json').status, 2);
  assert.equal(run('null').status, 2);
});

test('isolated plugin writer never overwrites existing output', async () => {
  const target = path.join(output, 'plugin');
  await writeProjection(result, target, await readFile(path.join(output, 'guard.cjs'), 'utf8'));
  assert.match(await readFile(path.join(target, 'README.md'), 'utf8'), /Experimental/);
  await assert.rejects(() => writeProjection(result, target, 'overwrite'), /EEXIST/);
});

test('file Team loading errors are surfaced; no fallback to personal config', async () => {
  await mkdir(artifactRoot, { recursive:true });
  const broken = await mkdtemp(path.join(artifactRoot, 'bad-source-'));
  await mkdir(path.join(broken, 'bad-team'));
  await writeFile(path.join(broken, 'bad-team', 'team.manifest.yaml'), 'id: invalid');
  assert.throws(() => api.loadCodeBuddyLibrary(broken));
});

test('self-review: strict body preflight rejects prose that the directory loader would drop', async () => {
  const source = await mkdtemp(path.join(artifactRoot, 'strict-source-'));
  await cp(path.join(root, 'integrations/codebuddy-code/teams'), source, { recursive:true });
  const profile = path.join(source, 'buddy-review-team/leader.agent.md');
  const original = await readFile(profile, 'utf8');
  await writeFile(profile, original + '\nUnheaded custom review rule that must not disappear.\n');
  assert.throws(() => api.loadCodeBuddyLibrary(source), /Team body validation failed/);
  assert.equal(await readFile(profile, 'utf8'), original + '\nUnheaded custom review rule that must not disappear.\n');
});

test('self-review: projected manifest retains governance and unknown top-level fields', () => {
  const custom = project(change(t => {
    t.manifest.governance.workingRules = ['MANIFEST-GOVERNANCE-MARKER'];
    t.manifest.custom_review_gate = { evidence: 'UNKNOWN-MANIFEST-MARKER' };
  }));
  for (const [file, content] of Object.entries(custom.files).filter(([file]) => file.startsWith('agents/'))) {
    assert.match(content, /MANIFEST-GOVERNANCE-MARKER/, file);
    assert.match(content, /UNKNOWN-MANIFEST-MARKER/, file);
  }
});
