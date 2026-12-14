// Real Cordis diagnostic plugin for the isolated trial; no model or UI automation.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
export const name = 'crewbee-native-trial-inspector';
export const inject = ['agentPresets'];
export function apply(ctx) {
  // Delay observation until eager preset mounts have had a chance to settle.
  // This plugin contributes no service and must not block Loader startup on its own observation.
  const timer = setTimeout(async () => {
    const destination = path.join(process.env.DSH_HOME, `crewbee-native-preset-inspection-${Date.now()}.json`);
    try {
      const presets = await ctx.agentPresets.list();
      writeFileSync(destination, JSON.stringify({
        source: 'real ctx.agentPresets.list()',
        presets: presets.filter(preset => preset.id.startsWith('crewbee-')),
      }, null, 2), { flag: 'wx' });
    } catch (error) {
      writeFileSync(destination, JSON.stringify({ source: 'real ctx.agentPresets.list()', error: String(error) }, null, 2), { flag: 'wx' });
    }
  }, 1000);
  ctx.on('dispose', () => clearTimeout(timer));
}
