// Exercise the official profile editor against an argv-owned preset; no UI or model requests.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
export const name = 'crewbee-native-save-boundary-probe';
export const inject = ['configEditor', 'agentPresets'];
export function apply(ctx) {
  const timer = setTimeout(async () => {
    const home = process.env.DSH_HOME;
    if (!home?.includes(`${path.sep}native-trial-`)) throw new Error('Refusing non-trial profile');
    const patch = path.join(home, 'profiles/web/cordis.patch.yml');
    const hash = () => createHash('sha256').update(readFileSync(patch)).digest('hex');
    const result = { source: 'real ctx.configEditor.edit()', marker: 'CB_DSH_SAVE_BOUNDARY_20261128', beforeHash: hash() };
    try {
      const preset = (await ctx.agentPresets.list()).find(row => row.id.startsWith('crewbee-') && row.id.endsWith('-leader'));
      if (!preset) throw new Error('Native leader preset missing');
      const record = ctx.configEditor.configuration().find(row => row.entry.options.id === `preset-${preset.id}`);
      if (!record) throw new Error('Native profile editor did not expose the preset entry');
      result.preset = preset.id;
      try {
        await ctx.configEditor.edit(record.entry, current => ({ ...current, name: result.marker }));
        result.outcome = 'saved';
      } catch (error) { result.outcome = 'rejected'; result.error = String(error); }
      result.loadedNameAfter = (await ctx.agentPresets.list()).find(row => row.id === preset.id)?.name;
    } catch (error) { result.outcome = 'probe-error'; result.error = String(error); }
    result.afterHash = hash(); result.profileUnchanged = result.beforeHash === result.afterHash;
    writeFileSync(path.join(home, `crewbee-native-save-boundary-${Date.now()}.json`), JSON.stringify(result, null, 2), { flag: 'wx' });
  }, 1500);
  ctx.on('dispose', () => clearTimeout(timer));
}
