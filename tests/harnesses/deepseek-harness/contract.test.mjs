import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';

const latest = JSON.parse(readFileSync('.artifacts/harnesses/deepseek-harness/latest.json', 'utf8'));
const { projectTeam, loadTeam, createController, bundlePatch } = await import(pathToFileURL(path.join(latest.package, 'adapter.mjs')));
const { initTeam, projectBundle } = await import(pathToFileURL(path.join(latest.package, 'cli.mjs')));
const { mount } = await import(pathToFileURL(path.join(latest.package, 'mount.mjs')));
const team = loadTeam(path.join(latest.package, 'team-source'));
const plan = projectTeam(team);
const signal = new AbortController().signal;
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
function harness(p = plan) {
  const owner = { session: { id: 'root' } };
  const presets = new Map([['root', p.roles.find(role => role.id === p.leader).preset]]);
  const children = [], starts = [], messages = [], interrupts = [], disposed = [], endings = [];
  const provider = { capabilities: { agentPreset: true, depthLimit: true }, inheritsParentContext: false, prepareContinuable() {} };
  const host = {
    presetFor: agent => presets.get(agent.session.id) ?? null,
    presetForId: async id => presets.get(id) ?? null,
    subagents: {
      getProvider: () => provider,
      rootOf: () => owner,
      listDescendants: async () => children,
      async startActivation(spec) {
        starts.push(spec); const id = `child-${starts.length}`;
        children.push({ id }); presets.set(id, spec.agentPreset);
        const ending = deferred(); endings.push(ending);
        return { childId: id, name: id, result: ending.promise, async dispose() { disposed.push(id); ending.resolve({ stopReason: 'aborted', output: [] }); } };
      },
      async sendMessage(sender, id, content, options) { options.signal.throwIfAborted(); messages.push({ sender, id, content }); return `message-${messages.length}`; },
      interrupt(id, authority) { interrupts.push({ id, authority }); },
    },
  };
  return { host, owner, presets, children, starts, messages, interrupts, disposed, endings, provider };
}

test('real source assets reuse loader and produce four versioned presets including an independent reviewer', () => {
  assert.equal(plan.roles.length, 4);
  assert.ok(plan.roles.find(role => role.id.endsWith('-reviewer')));
  for (const agent of team.agents) {
    assert.ok(agent.examples?.fit, agent.metadata.id);
    assert.ok(JSON.stringify(agent.extraSections.supplemental_examples).includes('Good fit:'), agent.metadata.id);
  }
  const patch = bundlePatch(plan, 'crewbee-deepseek-harness');
  assert.equal(patch[0].insert.length, 4);
  for (const preset of patch[0].insert) {
    assert.equal(preset.config.plugins.find(row => row.name === '@deepseek-ai/dsh-tool-fs-search').config.sampleOverCapGlobResults, false);
    assert.ok(!preset.config.plugins.some(row => row.name === '@deepseek-ai/dsh-tool-registry-native'), 'CrewBee installs exactly one native root');
  }
  assert.equal(YAML.parse(YAML.stringify(patch))[0].insert[0].config.id, plan.roles[0].preset);
  assert.match(plan.roles[0].prompt, /Team Contract/);
  assert.match(plan.roles[0].prompt, /crewbee_delegate/);
  assert.equal(projectTeam(team).digest, plan.digest);
  const edited = structuredClone(team); edited.agents[0].responsibilityCore.description += ' Customized objective';
  assert.notEqual(projectTeam(edited).digest, plan.digest);
});

test('unsupported ask, path, model, runtime extension and write capability fail closed', () => {
  for (const mutate of [
    t => { t.agents[0].runtimeConfig.permission[0].action = 'ask'; },
    t => { t.agents[0].runtimeConfig.permission[0].pattern = 'src/**'; },
    t => { t.agents[0].runtimeConfig.hooks = 'guard'; },
    t => { t.agents[0].runtimeConfig.requestedTools.push('bash'); },
    t => { t.manifest.agentRuntime = { x: { model: 'some-model' } }; },
  ]) { const t = structuredClone(team); mutate(t); assert.throws(() => projectTeam(t), /UNSUPPORTED/); }
});

test('editable source init/project refuses existing destinations and source edits change projection', () => {
  const root = mkdtempSync(path.join(latest.run, 'source-test-'));
  const source = path.join(root, 'team'); initTeam(source, path.join(latest.package, 'template-team'));
  assert.throws(() => initTeam(source), /Refusing existing/);
  const file = path.join(source, 'leader.agent.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('Primary user-facing generalist', 'Customized evidence specialist'));
  const next = projectBundle(source, path.join(root, 'bundle'), 'owner', latest.package);
  assert.notEqual(next.digest, plan.digest);
  const custom = JSON.parse(readFileSync(path.join(root, 'bundle/package.json'), 'utf8'));
  assert.equal(custom.name, 'crewbee-dsh-research-preview-team');
  for (const field of ['repository', 'homepage', 'bugs']) assert.equal(custom[field], undefined, field);
  assert.throws(() => projectBundle(source, path.join(root, 'bundle'), 'owner', latest.package), /Refusing existing/);
});

test('strict source bodies reject dropped text and duplicate keys while preserving valid supplemental content', () => {
  const root = mkdtempSync(path.join(latest.run, 'strict-body-test-'));
  const source = path.join(root, 'team'); initTeam(source, path.join(latest.package, 'template-team'));
  const file = path.join(source, 'researcher.agent.md');
  const original = readFileSync(file, 'utf8');
  const frontmatter = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(original)[0];
  for (const [body, error] of [
    ['Do not silently discard this instruction.', /outside ##/],
    ['## Review Rules\nFirst\n\n## Review-Rules\nSecond', /Duplicate/],
  ]) {
    writeFileSync(file, frontmatter + body);
    assert.throws(() => loadTeam(source), error);
    assert.throws(() => projectBundle(source, path.join(root, 'rejected-bundle'), 'owner', latest.package), error);
  }
  writeFileSync(file, original + '\n\n## Evidence Notes\nCB_STRICT_BODY_KEEP_20261129\n');
  const loaded = loadTeam(source);
  assert.match(JSON.stringify(loaded), /CB_STRICT_BODY_KEEP_20261129/);
  // The template explicitly allowlists projected fields; opt this supplemental section in.
  const metadata = YAML.parse(frontmatter.replace(/^---\r?\n/, '').replace(/\r?\n---\r?\n$/, ''));
  metadata.prompt_projection.include.push('evidence_notes');
  writeFileSync(file, `---\n${YAML.stringify(metadata)}---\n` + original.slice(frontmatter.length) + '\n\n## Evidence Notes\nCB_STRICT_BODY_KEEP_20261129\n');
  const projected = projectTeam(loadTeam(source));
  assert.match(projected.roles.find(role => role.id.endsWith('-researcher')).prompt, /CB_STRICT_BODY_KEEP_20261129/);
});

test('two activations launch before either native result settles; fresh independent presets and task context survive', async () => {
  const h = harness(); const c = createController(h.host, plan, plan.leader);
  const roles = c.role.targets.slice(0, 2); assert.equal(roles.length, 2);
  const receipts = await Promise.all(roles.map(role => c.delegate(h.owner, role, 'Read paths, return citations; do not write.', signal)));
  assert.equal(h.starts.length, 2); assert.notEqual(receipts[0].sessionId, receipts[1].sessionId);
  assert.notEqual(h.starts[0].agentPreset, h.starts[1].agentPreset);
  assert.equal(h.starts[0].delivery, 'parent'); assert.equal(h.starts[0].maxDepth, 3);
  assert.match(h.starts[0].prompt[0].text, /do not write/);
  await c.dispose(); assert.equal(h.disposed.length, 2);
});

test('guard denies shell and native delegation bypass, and rejects unbound callers', async () => {
  const h = harness(); const c = createController(h.host, plan, plan.leader);
  assert.equal(c.guard('read', h.owner), undefined);
  for (const tool of ['bash', 'pwsh', 'write', 'apply_patch', 'subagent', 'send_message', 'plugin_manager']) assert.ok(c.guard(tool, h.owner));
  assert.ok(c.guard('read', { session: { id: 'foreign' } }));
  await assert.rejects(c.delegate(h.owner, 'foreign-role', 'task', signal), /DELEGATION_DENIED/);
  await assert.rejects(c.delegate(undefined, c.role.targets[0], 'task', signal), /UNBOUND/);
  assert.equal(h.starts.length, 0);
});

test('owner routing blocks peer messages; native cold follow-up uses durable preset and returns accepted inbox id', async () => {
  const h = harness(); const owner = createController(h.host, plan, plan.leader);
  const [a, b] = await Promise.all(owner.role.targets.slice(0, 2).map(id => owner.delegate(h.owner, id, 'task', signal)));
  const child = { session: { id: a.sessionId } };
  const member = createController(h.host, plan, a.role);
  await assert.rejects(member.message(child, b.sessionId, 'peer', signal), /MESSAGE_ROUTE_DENIED/);
  assert.equal((await member.message(child, 'root', 'evidence', signal)).messageId, 'message-1');
  h.endings[0].resolve({ stopReason: 'completed', output: [] });
  assert.equal((await owner.message(h.owner, a.sessionId, 'follow-up after completion', signal)).messageId, 'message-2');
  await assert.rejects(owner.message(h.owner, 'outside', 'task', signal), /TARGET_OUTSIDE_TREE/);
  h.presets.set(a.sessionId, 'different-revision');
  await assert.rejects(owner.message(h.owner, a.sessionId, 'task', signal), /TARGET_OUTSIDE_TEAM_REVISION/);
  await owner.dispose(); await member.dispose();
});

test('direct route requires explicit Team edge, even when host allows same-tree communication', async () => {
  const p = structuredClone(plan); p.communication = 'direct';
  const h = harness(p); const owner = createController(h.host, p, p.leader);
  const [a, b] = await Promise.all(owner.role.targets.slice(0, 2).map(id => owner.delegate(h.owner, id, 'task', signal)));
  p.roles.find(role => role.id === a.role).targets = [b.role];
  const member = createController(h.host, p, a.role);
  assert.equal((await member.message({ session: { id: a.sessionId } }, b.sessionId, 'handoff', signal)).messageId, 'message-1');
  await owner.dispose();
});

test('native provider capability failures and startup errors are propagated without fake success', async () => {
  const h = harness(); const c = createController(h.host, plan, plan.leader);
  h.provider.inheritsParentContext = true;
  await assert.rejects(c.delegate(h.owner, c.role.targets[0], 'task', signal), /UNSUPPORTED_PROVIDER/);
  h.provider.inheritsParentContext = false;
  h.host.subagents.startActivation = async () => { throw new Error('capacity exhausted'); };
  await assert.rejects(c.delegate(h.owner, c.role.targets[0], 'task', signal), /capacity exhausted/);
  await c.dispose();
});

test('native interruption uses ancestor authority; aborted tool calls do not create children', async () => {
  const h = harness(); const c = createController(h.host, plan, plan.leader);
  const aborted = new AbortController(); aborted.abort();
  await assert.rejects(c.delegate(h.owner, c.role.targets[0], 'task', aborted.signal)); assert.equal(h.starts.length, 0);
  const child = await c.delegate(h.owner, c.role.targets[0], 'task', signal);
  assert.equal((await c.interrupt(h.owner, child.sessionId, signal)).requested, true);
  assert.deepEqual(h.interrupts[0].authority, { kind: 'ancestor', agent: h.owner });
  await c.dispose();
});

test('dispose during startup cancels admission and releases a late native activation', async () => {
  const h = harness(); const started = deferred(); const terminal = deferred(); let disposed = 0;
  h.host.subagents.startActivation = async () => started.promise;
  const c = createController(h.host, plan, plan.leader);
  const run = c.delegate(h.owner, c.role.targets[0], 'task', signal);
  const rejection = assert.rejects(run, /PLUGIN_DISPOSED/);
  const closing = c.dispose();
  started.resolve({ childId: 'late', name: 'late', result: terminal.promise, async dispose() { disposed++; terminal.resolve({ stopReason: 'aborted', output: [] }); } });
  await rejection; await closing; assert.equal(disposed, 1);
});

test('mount bridges four tools, noninterpolated prompt, guard, and observation disposal', async () => {
  const h = harness(); const tools = [], guards = [], sections = []; let close, released = 0;
  let root;
  class InheritedRegistry {
    get(name) { return this.getAll().find(tool => tool.name === name); }
    getAll() { return [{ name: 'read' }, { name: 'write' }, ...tools]; }
  }
  const ctx = {
    subagents: h.host.subagents,
    agentPresets: { presetForSession: session => h.presets.get(session.id) },
    sessionQuery: { async observeSession(id) { return { projections: { values: { agentPreset: h.presets.get(id) } }, [Symbol.dispose]() { released++; } }; } },
    tools: { register: tool => tools.push(tool), setRoot: value => { root = value; }, guard: guard => guards.push(guard) },
    systemPrompt: { section: section => sections.push(section) },
    on(event, callback) { assert.equal(event, 'dispose'); close = callback; },
  };
  mount(ctx, { plan, roleId: plan.leader }, tool => tool, InheritedRegistry);
  assert.equal(tools.length, 4); assert.equal(sections[0].interpolate, false);
  assert.deepEqual(root.getAll().map(tool => tool.name), ['read', ...tools.map(tool => tool.name)]);
  assert.equal(root.get('write'), undefined);
  assert.equal(root.get('crewbee_list').name, 'crewbee_list');
  for (const tool of tools) {
    const objectSchema = tool.output.schema.type === 'array' ? tool.output.schema.items : tool.output.schema;
    assert.equal(objectSchema.additionalProperties, false);
  }
  const list = await tools.find(tool => tool.name === 'crewbee_list').execute({}, { agent: h.owner, signal });
  assert.equal(list[0].role, plan.leader); assert.equal(released, 1);
  assert.ok(guards[0]({ name: 'write', agent: h.owner })); await close();
});
