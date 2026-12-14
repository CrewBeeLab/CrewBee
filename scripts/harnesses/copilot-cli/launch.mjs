import { readFileSync, existsSync, readdirSync, realpathSync, lstatSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

function readCandidate(pluginRoot) {
  const root = resolve(pluginRoot);
  const contract = JSON.parse(readFileSync(resolve(root, 'crewbee-contract.json'), 'utf8'));
  if (contract.target !== 'cli' || !existsSync(resolve(root, 'plugin.json'))) throw new Error('CLI plugin required.');
  return { root, contract };
}

function projectDirectories(cwd) {
  const directories = [cwd];
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, '.git'))) return directories;
    if (dir === dirname(dir)) return [cwd];
    directories.push(dirname(dir));
  }
}

function listProfiles(directory) {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter(entry => (entry.isFile() || entry.isSymbolicLink()) && /\.md$/i.test(entry.name));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export function checkLaunchCandidate(pluginRoot, { cwd = process.cwd(), copilotHome = process.env.COPILOT_HOME || resolve(homedir(), '.copilot') } = {}) {
  const { root, contract } = readCandidate(pluginRoot);
  const manifest = JSON.parse(readFileSync(resolve(root, 'plugin.json'), 'utf8'));
  const identity = manifest.extensions?.['art.crewbee'];
  if (manifest.$schema !== 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json'
      || !/^[a-f0-9]{64}$/.test(contract.sourceDigest)
      || identity?.sourceDigest !== contract.sourceDigest || identity?.teamId !== contract.teamId
      || manifest.name !== `crewbee-${contract.teamId}`) {
    throw new Error('Plugin manifest and CrewBee CLI contract do not identify the same candidate.');
  }
  const ids = new Set(Object.keys(contract.agents ?? {}));
  if (contract.formatVersion !== 1 || !ids.has(contract.entryAgent) || [...ids].some(id => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) {
    throw new Error('Invalid CrewBee CLI candidate role IDs or entry agent.');
  }
  const agentDirectory = resolve(root, 'com.github.copilot', 'agents');
  const expected = new Set([...ids].map(id => `${id}.agent.md`));
  const profiles = listProfiles(agentDirectory);
  if (profiles.length !== expected.size || profiles.some(entry => !entry.isFile() || !expected.has(entry.name))) {
    throw new Error('CLI plugin role files do not match the CrewBee contract.');
  }
  for (const file of ['com.github.copilot/hooks/hooks.json', 'runtime/hook.mjs', 'runtime/guard.mjs']) {
    if (!lstatSync(resolve(root, file), { throwIfNoEntry: false })?.isFile()) throw new Error(`CLI plugin is missing a regular file: ${file}`);
  }

  const project = projectDirectories(realpathSync(cwd));
  const sources = [resolve(cwd, copilotHome, 'agents'),
    ...project.map(dir => resolve(dir, '.github', 'agents')),
    ...project.map(dir => resolve(dir, '.claude', 'agents'))];
  const conflicts = [];
  for (const source of sources) {
    for (const { name } of listProfiles(source)) {
      const id = name.replace(/(?:\.agent)?\.md$/i, '').toLowerCase();
      if (ids.has(id)) conflicts.push(resolve(source, name));
    }
  }
  if (conflicts.length) throw new Error(`Local Copilot Agent IDs shadow this plugin: ${conflicts.join(', ')}`);
  return { check: 'local-candidate-preflight', plugin: manifest.name, teamId: contract.teamId,
    sourceDigest: contract.sourceDigest, entryAgent: contract.entryAgent, agentIds: [...ids].sort() };
}

export function launchPlan(pluginRoot, prompt, evidenceDir) {
  const { root, contract } = readCandidate(pluginRoot);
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
  try {
    if (args.length === 1 && args[0] === '--check') {
      console.log(JSON.stringify(checkLaunchCandidate(root), null, 2));
    } else {
      const execute = args[0] === '--execute';
      if (execute) args.shift();
      const [prompt, evidenceDir] = args;
      if (!evidenceDir) throw new Error('Usage: node launch.mjs --check | [--execute] "TASK" EVIDENCE_DIRECTORY. Default is preview.');
      const plan = launchPlan(root, prompt, evidenceDir);
      if (!execute) console.log(JSON.stringify(plan, null, 2));
      else {
        checkLaunchCandidate(root);
        // The caller supplies its installed native executable, without shell interpolation.
        const child = spawn(process.env.CREWBEE_COPILOT_EXECUTABLE || 'copilot', plan.args, {
          stdio: 'inherit', shell: false, env: { ...process.env, ...plan.env },
        });
        child.once('error', error => { console.error(error.message); process.exitCode = 1; });
        child.once('exit', (code, signal) => { process.exitCode = code ?? (signal ? 130 : 1); });
      }
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
