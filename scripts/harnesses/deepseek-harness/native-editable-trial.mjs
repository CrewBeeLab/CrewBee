// Bounded, no-download driver: reuse the trial runtime, create a new editable profile.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, createWriteStream } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
const trial = path.resolve(process.argv[2] ?? '');
if (!trial.startsWith(base + path.sep)) throw new Error('Expected owned existing trial');
const node = JSON.parse(readFileSync(path.join(trial, 'selected-runtime.json'), 'utf8')).path;
const cli = path.join(trial, 'host/node_modules/@deepseek-ai/dsh/lib/bin.js');
const root = path.join(trial, `editable-profile-${randomUUID()}`);
for (const dir of ['home', 'workspace', 'tmp', 'user', 'appdata', 'local']) mkdirSync(path.join(root, dir), { recursive: true });
const home = path.join(root, 'home');
const env = { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR, COMSPEC: process.env.COMSPEC,
  PATH: [path.dirname(node), path.join(process.env.SystemRoot, 'System32')].join(path.delimiter),
  USERPROFILE: path.join(root, 'user'), APPDATA: path.join(root, 'appdata'), LOCALAPPDATA: path.join(root, 'local'),
  TEMP: path.join(root, 'tmp'), TMP: path.join(root, 'tmp'), DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1' };
let active;
process.on('SIGINT', () => active?.kill());
process.on('SIGTERM', () => active?.kill());
async function run(phase) {
  const logfile = path.join(root, `${phase}.log`);
  const log = createWriteStream(logfile, { flags: 'wx' });
  const args = [cli, '--profile', 'web', ...(phase === 'initialize' ? ['--dump-config'] : ['--host', '127.0.0.1', '--port', '31873', '--no-open'])];
  const child = active = spawn(node, args, { cwd: path.join(root, 'workspace'), env: { ...env, CREWBEE_PROBE_PHASE: phase }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => log.write(data));
  const resultFile = path.join(home, `probe-${phase}-result.json`);
  const timer = setTimeout(() => child.kill(), 45000);
  const poll = setInterval(() => { if (existsSync(resultFile)) child.kill(); }, 250);
  const outcome = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', (code, signal) => resolve({ phase, code, signal, pid: child.pid, args })); });
  clearTimeout(timer); clearInterval(poll); log.end(); active = undefined;
  writeFileSync(path.join(root, `${phase}-process.json`), JSON.stringify(outcome, null, 2), { flag: 'wx' });
  if (phase === 'initialize' && outcome.code !== 0 || phase !== 'initialize' && !existsSync(resultFile)) throw new Error(`${phase} did not complete; see private trial log`);
  return phase === 'initialize' ? outcome : JSON.parse(readFileSync(resultFile, 'utf8'));
}
console.log(JSON.stringify({ root, mode: 'fresh-profile-no-overlay' }));
await run('initialize');
const latest = JSON.parse(readFileSync(path.join(base, 'latest.json'), 'utf8'));
const rows = YAML.parse(readFileSync(path.join(latest.package, 'cordis.patch.yml'), 'utf8'))[0].insert;
// Reuse the already verified local package location so no npm download/link is necessary.
const plugin = pathToFileURL(path.join(trial, 'host/node_modules/crewbee-deepseek-harness-save-boundary/plugin.mjs')).href;
for (const row of rows) for (const item of row.config.plugins) if (item.name === 'crewbee-deepseek-harness') {
  item.name = plugin;
  item.config.plan.probeUnknown = { preserve: 'CB_UNKNOWN_PRESERVE_20261129' };
}
const nameMarker = 'CB_PROFILE_NAME_20261129';
const roleMarker = 'CB_ROLE_RESEARCH_20261129';
const editedRows = structuredClone(rows);
const plan = structuredClone(editedRows[0].config.plugins.find(item => item.name === plugin).config.plan);
const sourceDigest = plan.digest;
plan.communication = 'direct';
plan.teamVersion += '+native-edit-probe';
for (const role of plan.roles) {
  role.prompt = role.prompt.replace('Communication: owner.', 'Communication: direct.');
  if (role.id.endsWith('-researcher')) role.prompt += `\n\n${roleMarker}: Cite local evidence before conclusions.`;
  role.preset = '';
}
plan.digest = '';
plan.digest = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
for (const role of plan.roles) role.preset = `crewbee-${plan.digest.slice(0, 16)}-${role.id}`;
for (const row of editedRows) {
  const item = row.config.plugins.find(item => item.name === plugin);
  item.config.plan = structuredClone(plan);
  row.config.id = plan.roles.find(role => role.id === item.config.roleId).preset;
  if (item.config.roleId.endsWith('-leader')) row.config.name = nameMarker;
}
const input = { rows, editedRows, nameMarker, roleMarker, sourceDigest, forkDigest: plan.digest };
writeFileSync(path.join(home, 'probe-input.json'), JSON.stringify(input, null, 2), { flag: 'wx' });
const patchFile = path.join(home, 'profiles/web/cordis.patch.yml');
// This is a fresh host-generated empty patch, not an existing user configuration.
if (JSON.stringify(YAML.parse(readFileSync(patchFile, 'utf8'))) !== '[]') throw new Error('Refusing nonempty initial profile');
writeFileSync(path.join(root, 'initial-profile-patch.txt'), readFileSync(patchFile), { flag: 'wx' });
writeFileSync(patchFile, '# CB_PROFILE_COMMENT_PRESERVE_20261129\n' + YAML.stringify([{ insert: [{ id: 'crewbee-native-editable-probe', name: pathToFileURL(path.resolve('scripts/harnesses/deepseek-harness/native-editable-probe.mjs')).href }] }]));
const edit = await run('edit');
console.log(JSON.stringify({ phase: 'edit', checks: edit.checks, error: edit.error, conflict: edit.conflict }));
if (edit.error || !edit.checks || Object.values(edit.checks).some(value => !value)) throw new Error('Edit checks failed');
const restart = await run('restart');
console.log(JSON.stringify({ phase: 'restart', checks: restart.checks, error: restart.error }));
const summary = { root, host: '0.2.3-alpha.3', node, sourceDigest, forkDigest: plan.digest,
  editChecks: edit.checks, conflict: edit.conflict, restartChecks: restart.checks,
  restartProfileUnchanged: edit.profileHash === restart.profileHash,
  boundaries: ['No GUI', 'No model', 'No source round-trip', 'No multi-row atomicity guarantee', 'Fork digest is experimental, not canonical source digest'] };
writeFileSync(path.join(root, 'summary.json'), JSON.stringify(summary, null, 2), { flag: 'wx' });
if (restart.error || !restart.checks || Object.values(restart.checks).some(value => !value)) throw new Error('Restart checks failed');
console.log(JSON.stringify({ completed: true, evidence: path.join(root, 'summary.json') }));
