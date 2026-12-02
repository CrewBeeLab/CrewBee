// Uses only existing dependencies. Each invocation has a fresh home and immutable snapshots.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, createWriteStream, cpSync, readdirSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
const trial = path.resolve(process.argv[2] ?? '');
if (!trial.startsWith(base + path.sep)) throw new Error('Expected owned existing trial');
const node = JSON.parse(readFileSync(path.join(trial, 'selected-runtime.json'), 'utf8')).path;
const cli = path.join(trial, 'host/node_modules/@deepseek-ai/dsh/lib/bin.js');
const root = path.join(trial, `upgrade-profile-${randomUUID()}`);
for (const dir of ['home', 'workspace', 'tmp', 'user', 'appdata', 'local', 'snapshots']) mkdirSync(path.join(root, dir), { recursive: true });
const home = path.join(root, 'home');
const env = { SystemRoot: process.env.SystemRoot, WINDIR: process.env.WINDIR, COMSPEC: process.env.COMSPEC,
  PATH: [path.dirname(node), path.join(process.env.SystemRoot, 'System32')].join(path.delimiter),
  USERPROFILE: path.join(root, 'user'), APPDATA: path.join(root, 'appdata'), LOCALAPPDATA: path.join(root, 'local'),
  TEMP: path.join(root, 'tmp'), TMP: path.join(root, 'tmp'), DSH_HOME: home, DSH_TELEMETRY_DISABLED: '1' };
let active;
process.on('SIGINT', () => active?.kill());
process.on('SIGTERM', () => active?.kill());
async function run(phase) {
  const log = createWriteStream(path.join(root, `${phase}.log`), { flags: 'wx' });
  const args = [cli, '--profile', 'web', ...(phase === 'initialize' ? ['--dump-config'] : ['--host', '127.0.0.1', '--port', '31873', '--no-open'])];
  const child = active = spawn(node, args, { cwd: path.join(root, 'workspace'), env: { ...env, CREWBEE_PROBE_PHASE: phase }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => log.write(data));
  const resultFile = path.join(home, `upgrade-${phase}-result.json`);
  const timer = setTimeout(() => child.kill(), 45000);
  const poll = setInterval(() => { if (existsSync(resultFile)) child.kill(); }, 250);
  const outcome = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', (code, signal) => resolve({ phase, code, signal, pid: child.pid, args })); });
  clearTimeout(timer); clearInterval(poll); log.end(); active = undefined;
  writeFileSync(path.join(root, `${phase}-process.json`), JSON.stringify(outcome, null, 2), { flag: 'wx' });
  if (phase === 'initialize' && outcome.code !== 0 || phase !== 'initialize' && !existsSync(resultFile)) throw new Error(`${phase} incomplete; inspect private log`);
  if (phase === 'initialize') return outcome;
  const result = JSON.parse(readFileSync(resultFile, 'utf8'));
  console.log(JSON.stringify({ phase, checks: result.checks, error: result.error }));
  if (result.error || !result.checks || Object.values(result.checks).some(value => !value)) throw new Error(`${phase} checks failed`);
  return result;
}
console.log(JSON.stringify({ root, mode: 'profile-api-revisions-package-name' }));
await run('initialize');
const latest = JSON.parse(readFileSync(path.join(base, 'latest.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(path.join(latest.package, 'package.json'), 'utf8'));
const localPackage = path.join(home, 'profiles/web/node_modules', manifest.name);
cpSync(latest.package, localPackage, { recursive: true, errorOnExist: true, force: false });
const original = JSON.parse(readFileSync(path.join(latest.package, 'plan.json'), 'utf8'));
const { bundlePatch } = await import(pathToFileURL(path.join(latest.package, 'adapter.mjs')));
cpSync(path.join(latest.package, 'team-source'), path.join(root, 'snapshots/source-original'), { recursive: true, errorOnExist: true, force: false });
const hash = value => createHash('sha256').update(value).digest('hex');
const sourceHashes = Object.fromEntries(readdirSync(path.join(root, 'snapshots/source-original')).map(name => [name, hash(readFileSync(path.join(root, 'snapshots/source-original', name)))]));
const user = structuredClone(original);
user.roles.find(role => role.id.endsWith('-researcher')).prompt += '\nCB_G5_USER_RESEARCH: preserve the user evidence requirement.';
user.probeUnknown = { value: 'CB_G5_UNKNOWN_KEEP', rawNotes: 'CB_G5_RAW_KEEP\n  indent preserved\n# literal comment\n' };
const upstream = structuredClone(original);
upstream.roles.find(role => role.id.endsWith('-researcher')).prompt += '\nCB_G5_UPSTREAM_RESEARCH_CONFLICT';
upstream.roles.find(role => role.id.endsWith('-reviewer')).description = 'CB_G5_UPSTREAM_REVIEW_V2: Report missing evidence.';
// Deliberately narrow three-way merge over tested fields; not a general asset merge API.
const merged = structuredClone(user);
const decisions = [];
for (const role of merged.roles) for (const field of ['prompt', 'description']) {
  const before = original.roles.find(item => item.id === role.id)[field];
  const local = user.roles.find(item => item.id === role.id)[field];
  const remote = upstream.roles.find(item => item.id === role.id)[field];
  if (remote === before) continue;
  if (local === before || local === remote) { role[field] = remote; decisions.push({ role: role.id, field, decision: 'accept-upstream-nonconflicting' }); }
  else decisions.push({ role: role.id, field, decision: 'keep-user-explicit-fixture-policy', conflict: true, baseHash: hash(before), userHash: hash(local), upstreamHash: hash(remote) });
}
function revision(plan, label) {
  plan.teamVersion += `+g5-${label}`;
  plan.digest = '';
  for (const role of plan.roles) role.preset = '';
  plan.digest = hash(JSON.stringify(plan));
  for (const role of plan.roles) role.preset = `crewbee-${plan.digest.slice(0, 16)}-${role.id}`;
  return bundlePatch(plan, manifest.name)[0].insert;
}
const v1 = revision(user, 'user-v1');
const v2 = revision(merged, 'merged-v2');
const input = { v1, v2, digests: { v1: user.digest, v2: merged.digest }, decisions, sourceDigest: original.digest };
for (const [name, value] of Object.entries({ original, user, upstream, merged, decisions })) writeFileSync(path.join(root, `snapshots/${name}.json`), JSON.stringify(value, null, 2), { flag: 'wx' });
writeFileSync(path.join(home, 'upgrade-input.json'), JSON.stringify(input, null, 2), { flag: 'wx' });
const patchFile = path.join(home, 'profiles/web/cordis.patch.yml');
if (JSON.stringify(YAML.parse(readFileSync(patchFile, 'utf8'))) !== '[]') throw new Error('Refusing nonempty new profile');
writeFileSync(path.join(root, 'snapshots/initial-profile.yml'), readFileSync(patchFile), { flag: 'wx' });
writeFileSync(patchFile, '# CB_G5_OUTER_COMMENT_KEEP\n' + YAML.stringify([{ insert: [{ id: 'crewbee-native-upgrade-probe', name: pathToFileURL(path.resolve('scripts/harnesses/deepseek-harness/native-upgrade-probe.mjs')).href }] }]));
const stages = {};
for (const phase of ['v1', 'upgrade', 'restart-v2', 'rollback', 'restart-v1']) stages[phase] = await run(phase);
const afterHashes = Object.fromEntries(readdirSync(path.join(root, 'snapshots/source-original')).map(name => [name, hash(readFileSync(path.join(root, 'snapshots/source-original', name)))]));
if (JSON.stringify(sourceHashes) !== JSON.stringify(afterHashes)) throw new Error('Original source snapshot changed');
const summary = { host: '0.2.3-alpha.3', node: '24.22.3', build: latest.run, root, packageName: manifest.name, packageNameLoaded: true,
  sourceDigest: original.digest, experimentalDigests: input.digests, decisions, sourceHashes, sourceSnapshotUnchanged: true,
  checks: Object.fromEntries(Object.entries(stages).map(([phase, result]) => [phase, result.checks])),
  defaultDuringPartialInsert: stages.upgrade.events, v2RestartUnchanged: stages.upgrade.profileHash === stages['restart-v2'].profileHash,
  rollbackRestartUnchanged: stages.rollback.profileHash === stages['restart-v1'].profileHash,
  boundaries: ['No GUI/model/Agent execution', 'Experimental fork digest, not canonical source digest', 'Nonconflicting default and explicit keep-user policy cover tested fields only', 'Partial revision remains manually selectable until staging completes', 'Rollback changes future-session default; no live-session migration', 'Original snapshots preserved; live YAML changes are not byte-identical rollback'] };
writeFileSync(path.join(root, 'summary.json'), JSON.stringify(summary, null, 2), { flag: 'wx' });
console.log(JSON.stringify({ completed: true, summary: path.join(root, 'summary.json') }));
