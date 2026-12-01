import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const name = 'crewbee-deepseek-release-smoke';
export const inject = ['agentPresets', 'agents', 'systemPrompt', 'tools', 'pluginManager', 'profileContext'];

export function apply(ctx) {
  const run = process.env.CREWBEE_DEEPSEEK_SMOKE_DIR;
  assert.ok(run && path.basename(run).startsWith('preview-smoke-'));
  assert.equal(process.env.DSH_HOME, path.join(run, 'dsh'));
  const phase = process.env.CREWBEE_DEEPSEEK_SMOKE_PHASE;
  assert.ok(phase === 'installed' || phase === 'removed');
  let modelStreams = 0;
  ctx.on('llm/stream', () => { modelStreams++; throw new Error('Model requests are disabled in preview smoke'); });
  const timer = setTimeout(async () => {
    const result = { presets: [] };
    const file = path.join(run, phase + '.json');
    try {
      const bundles = await ctx.pluginManager.listBundles();
      const roster = await ctx.agentPresets.list();
      if (phase === 'removed') {
        const { presets } = JSON.parse(readFileSync(path.join(run, 'installed.json'), 'utf8'));
        assert.equal(presets.length, 4);
        assert.ok(!bundles.some(row => row.name === 'crewbee-deepseek-harness' && (row.installed || row.enabled)));
        for (const { id } of presets) assert.ok(!roster.some(row => row.id === id), id);
        result.presetsAbsent = presets.length;
        return;
      }
      const pkg = path.join(process.env.DSH_HOME, 'profiles/web/node_modules/crewbee-deepseek-harness');
      const manifest = JSON.parse(readFileSync(path.join(pkg, 'package.json'), 'utf8'));
      const plan = JSON.parse(readFileSync(path.join(pkg, 'plan.json'), 'utf8'));
      const bundle = bundles.find(row => row.name === manifest.name);
      assert.ok(bundle?.installed && bundle.enabled && bundle.availability === 'profile' && !bundle.error);
      assert.equal(bundle.version, manifest.version);
      const packageScope = path.resolve(path.dirname(ctx.profileContext.installAnchor), '../dsh-scope/lib/index.js');
      const { scopeOf } = await import(pathToFileURL(packageScope).href);
      for (const role of plan.roles) {
        assert.ok(roster.some(row => row.id === role.preset && !row.broken), role.preset);
        const handle = await ctx.agents.create({ sessionId: randomUUID(),
          meta: { cwd: process.cwd(), agentPreset: role.preset },
          setup: async scoped => { await ctx.agentPresets.mount(scoped, role.preset); } });
        try {
          const agent = handle.agent;
          assert.equal(ctx.agentPresets.presetForSession(agent.session), role.preset);
          assert.equal(ctx.agentPresets.composedPreset(agent.ctx), role.preset);
          assert.equal(ctx.agents.turnBoundaryOf(agent.session).lastTurn, 0);
          const scope = scopeOf(agent.ctx);
          assert.ok(scope);
          const assembly = await ctx.systemPrompt.assemble({ session: agent.session, scope, agent,
            modelSelection: { provider: 'crewbee-offline-smoke', model: 'crewbee-offline-smoke' } });
          assert.equal(assembly.sections.find(row => row.name === 'crewbee:team-contract')?.text, role.prompt);
          const tools = ctx.tools.getAll(scope).map(tool => tool.name).sort();
          assert.deepEqual(tools, [...role.tools, 'crewbee_delegate', 'crewbee_interrupt', 'crewbee_list', 'crewbee_message'].sort());
          for (const blocked of ['write', 'edit', 'bash', 'pwsh', 'subagent', 'send_message']) {
            assert.equal(ctx.tools.get(blocked, scope), undefined);
            assert.match(ctx.tools.checkGuards({ name: blocked, agent })?.reason ?? '', /CrewBee denies unprojected tool/);
          }
          result.presets.push({ id: role.preset, tools, promptMatches: true, turns: 0 });
        } finally { await handle.dispose(); }
      }
      result.teamDigest = plan.digest;
    } catch (error) { result.error = String(error).split('\n')[0]; }
    finally {
      result.modelStreams = modelStreams;
      writeFileSync(file + '.tmp', JSON.stringify(result, null, 2), { flag: 'wx' });
      renameSync(file + '.tmp', file);
    }
  }, 1500);
  ctx.on('dispose', () => clearTimeout(timer));
}
