// Real configEditor experiment, loaded only in a fresh isolated profile. No Agent/model calls.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
export const name = 'crewbee-native-editable-probe';
export const inject = ['configEditor', 'agentPresets'];
const hash = value => createHash('sha256').update(value).digest('hex');
export function apply(ctx) {
  const timer = setTimeout(async () => {
    const home = process.env.DSH_HOME;
    if (!home?.includes(`${path.sep}editable-profile-`)) return;
    const phase = process.env.CREWBEE_PROBE_PHASE;
    const result = { source: 'real configEditor + agentPresets', phase, steps: [] };
    const file = ctx.configEditor.documentPath;
    const bytes = () => readFileSync(file, 'utf8');
    const rowFor = id => ctx.configEditor.configuration().find(row => row.entry.options.id === id);
    try {
      const input = JSON.parse(readFileSync(path.join(home, 'probe-input.json'), 'utf8'));
      if (phase === 'edit') {
        for (const row of input.rows) await ctx.configEditor.insert(row);
        result.steps.push({ operation: 'insert', presets: await ctx.agentPresets.list() });
        const leader = input.rows.find(row => row.config.id.endsWith('-leader'));
        await ctx.configEditor.edit(rowFor(leader.id).entry, current => ({ ...current, name: input.nameMarker }));
        const saved = (await ctx.agentPresets.list()).find(row => row.id === leader.config.id);
        result.steps.push({ operation: 'single-name-save', loaded: saved });
        if (saved?.name !== input.nameMarker || saved.broken) throw new Error('Saved name not reflected in healthy registry entry');
        // An explicit experimental native fork, with new digest/ids; never claim source round-trip.
        for (const row of input.editedRows) {
          await ctx.configEditor.edit(rowFor(row.id).entry, () => row.config);
        }
        result.steps.push({ operation: 'role-and-team-save', presets: await ctx.agentPresets.list() });
        const before = hash(bytes());
        try {
          await ctx.configEditor.insert(input.editedRows[0]);
          result.conflict = { rejected: false };
        } catch (error) { result.conflict = { rejected: true, error: String(error) }; }
        result.conflict.beforeHash = before;
        result.conflict.afterHash = hash(bytes());
      }
      result.presets = (await ctx.agentPresets.list()).filter(row => row.id.startsWith('crewbee-'));
      result.documents = [];
      for (const row of input.editedRows) result.documents.push(await ctx.agentPresets.readDocument(row.config.id));
      result.checks = {
        fourHealthy: result.presets.length === 4 && result.presets.every(row => !row.broken),
        savedName: result.presets.some(row => row.name === input.nameMarker),
        roleMarker: result.documents.every(doc => doc.content.includes(input.roleMarker)),
        teamRule: result.documents.every(doc => doc.content.includes('communication: direct')),
        forkDigest: result.documents.every(doc => doc.content.includes(input.forkDigest)),
        unknownField: result.documents.every(doc => doc.content.includes('CB_UNKNOWN_PRESERVE_20261129')),
        outerComment: bytes().includes('# CB_PROFILE_COMMENT_PRESERVE_20261129'),
      };
      result.profileHash = hash(bytes());
    } catch (error) { result.error = String(error); }
    writeFileSync(path.join(home, `probe-${phase}-result.json`), JSON.stringify(result, null, 2), { flag: 'wx' });
  }, 1500);
  ctx.on('dispose', () => clearTimeout(timer));
}
