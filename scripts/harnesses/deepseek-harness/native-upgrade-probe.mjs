// Bounded real profile revision experiment; does not create Agents or invoke models.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import YAML from 'yaml';
export const name = 'crewbee-native-upgrade-probe';
export const inject = ['configEditor', 'agentPresets'];
const hash = value => createHash('sha256').update(value).digest('hex');
export function apply(ctx) {
  const timer = setTimeout(async () => {
    const home = process.env.DSH_HOME;
    if (!home?.includes(`${path.sep}upgrade-profile-`)) return;
    const phase = process.env.CREWBEE_PROBE_PHASE;
    const input = JSON.parse(readFileSync(path.join(home, 'upgrade-input.json'), 'utf8'));
    const result = { phase, events: [] };
    const snapshot = async revision => {
      const rows = input[revision];
      const all = await ctx.agentPresets.list();
      const documents = [];
      for (const row of rows) documents.push(await ctx.agentPresets.readDocument(row.config.id));
      return { defaultId: ctx.agentPresets.defaultId, presets: all.filter(row => rows.some(item => item.config.id === row.id)), documents };
    };
    const select = async revision => {
      const rows = input[revision];
      const current = await snapshot(revision);
      if (current.presets.length !== 4 || current.presets.some(row => row.broken)) throw new Error('Cannot select incomplete/unhealthy revision');
      const entry = ctx.configEditor.configuration().find(row => row.entry.options.name === '@deepseek-ai/dsh-agent-preset-registry')?.entry;
      if (!entry) throw new Error('Registry root entry not found');
      const leader = rows.find(row => row.config.id.endsWith('-leader')).config.id;
      await ctx.configEditor.edit(entry, config => ({ ...config, selectedDefault: leader }));
      if (ctx.agentPresets.defaultId !== leader) throw new Error('Selection did not apply');
    };
    try {
      if (phase === 'v1') {
        for (const row of input.v1) await ctx.configEditor.insert(row);
        await select('v1');
      } else if (phase === 'upgrade') {
        const originalDefault = ctx.agentPresets.defaultId;
        for (const row of input.v2) {
          await ctx.configEditor.insert(row);
          result.events.push({ inserted: row.config.id, defaultId: ctx.agentPresets.defaultId });
          if (ctx.agentPresets.defaultId !== originalDefault) throw new Error('Partial revision became default');
        }
        await select('v2');
      } else if (phase === 'rollback') {
        await select('v1');
      }
      const revision = phase === 'v1' || phase === 'rollback' || phase === 'restart-v1' ? 'v1' : 'v2';
      result.active = await snapshot(revision);
      result.v1 = await snapshot('v1');
      const expectedLeader = input[revision].find(row => row.config.id.endsWith('-leader')).config.id;
      const raw = readFileSync(ctx.configEditor.documentPath, 'utf8');
      const loadedPlans = result.active.documents.map(doc => YAML.parse(doc.content).find(row => row.name === 'crewbee-deepseek-harness').config.plan);
      const expectedPlan = input[revision][0].config.plugins.find(row => row.name === 'crewbee-deepseek-harness').config.plan;
      const v1Evidence = path.join(home, 'upgrade-v1-result.json');
      result.checks = {
        selectedExpectedLeader: result.active.defaultId === expectedLeader,
        fourHealthy: result.active.presets.length === 4 && result.active.presets.every(row => !row.broken),
        sameDigest: loadedPlans.every(plan => plan.digest === input.digests[revision]),
        exactPlanAcrossFourRoles: loadedPlans.every(plan => JSON.stringify(plan) === JSON.stringify(expectedPlan)),
        userCustomization: result.active.documents.every(doc => doc.content.includes('CB_G5_USER_RESEARCH')),
        unknownField: result.active.documents.every(doc => doc.content.includes('CB_G5_UNKNOWN_KEEP')),
        rawNotes: loadedPlans.every(plan => plan.probeUnknown.rawNotes === expectedPlan.probeUnknown.rawNotes),
        outerComment: raw.includes('# CB_G5_OUTER_COMMENT_KEEP'),
        v1Unchanged: phase === 'v1' || JSON.stringify(result.v1.documents) === JSON.stringify(JSON.parse(readFileSync(v1Evidence, 'utf8')).v1.documents),
        acceptedUpstreamDefault: revision === 'v1' || result.active.documents.every(doc => doc.content.includes('CB_G5_UPSTREAM_REVIEW_V2')),
        rejectedConflictingDefault: result.active.documents.every(doc => !doc.content.includes('CB_G5_UPSTREAM_RESEARCH_CONFLICT')),
      };
      result.profileHash = hash(raw);
      writeFileSync(path.join(home, `profile-${phase}.snapshot.yml`), raw, { flag: 'wx' });
    } catch (error) { result.error = String(error); }
    const destination = path.join(home, `upgrade-${phase}-result.json`);
    if (!existsSync(destination)) writeFileSync(destination, JSON.stringify(result, null, 2), { flag: 'wx' });
  }, 1500);
  ctx.on('dispose', () => clearTimeout(timer));
}
