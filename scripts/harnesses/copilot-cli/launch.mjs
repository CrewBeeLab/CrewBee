import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

export function launchPlan(pluginRoot, prompt, evidenceDir) {
  const root = resolve(pluginRoot);
  const contract = JSON.parse(readFileSync(resolve(root, 'crewbee-contract.json'), 'utf8'));
  if (contract.target !== 'cli' || !existsSync(resolve(root, 'plugin.json'))) throw new Error('CLI plugin required.');
  if (typeof prompt !== 'string' || !prompt.trim()) throw new Error('A task prompt is required.');
  return {
    args: ['--plugin-dir', root, '--agent', contract.entryAgent, '--fleet', '-i', prompt],
    env: { CREWBEE_COPILOT_DIGEST: contract.sourceDigest, CREWBEE_COPILOT_EVIDENCE: resolve(evidenceDir) },
    constraints: ['Keep this entry agent selected for the run.', 'Do not disable hooks.', 'Record native task IDs and message receipts; hook metadata alone is not delivery evidence.'],
  };
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const root = dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const execute = args[0] === '--execute';
  if (execute) args.shift();
  const [prompt, evidenceDir] = args;
  if (!evidenceDir) throw new Error('Usage: node launch.mjs [--execute] "TASK" EVIDENCE_DIRECTORY. Default is preview.');
  const plan = launchPlan(root, prompt, evidenceDir);
  if (!execute) console.log(JSON.stringify(plan, null, 2));
  else {
    // The caller supplies its installed native executable, without shell interpolation.
    const child = spawn(process.env.CREWBEE_COPILOT_EXECUTABLE || 'copilot', plan.args, {
      stdio: 'inherit', shell: false, env: { ...process.env, ...plan.env },
    });
    child.once('error', error => { console.error(error.message); process.exitCode = 1; });
    child.once('exit', (code, signal) => { process.exitCode = code ?? (signal ? 130 : 1); });
  }
}
