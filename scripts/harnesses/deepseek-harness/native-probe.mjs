// Bounded real-host probe. No mocked services, credentials, model requests or user profile writes.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync, cpSync, createWriteStream } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';

const [trialArg, mode = 'version', label = ''] = process.argv.slice(2);
if (!trialArg || !['version', 'dump', 'web'].includes(mode)) throw new Error('Usage: native-probe.mjs <trial-dir> version|dump|web');
if (label && !/^[a-z0-9-]+$/.test(label)) throw new Error('Invalid experiment label');
const suffix = label ? `-${label}` : '';
const trial = path.resolve(trialArg);
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
if (!trial.startsWith(base + path.sep)) throw new Error('Trial must be inside this harness artifact directory.');
const { path: node } = JSON.parse(readFileSync(path.join(trial, 'selected-runtime.json'), 'utf8'));
const cli = path.join(trial, 'host/node_modules/@deepseek-ai/dsh/lib/bin.js');
if (!existsSync(cli)) throw new Error('Official DSH package not installed; do not retry downloads in this probe.');
for (const dir of ['workspace', 'dsh-home', 'tmp', 'os-user', 'os-appdata', 'os-local']) mkdirSync(path.join(trial, dir), { recursive: true });
const env = {
  SystemRoot: process.env.SystemRoot ?? 'C:\\Windows',
  WINDIR: process.env.WINDIR ?? 'C:\\Windows',
  COMSPEC: process.env.COMSPEC ?? 'C:\\Windows\\System32\\cmd.exe',
  PATH: [path.dirname(node), path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32')].join(path.delimiter),
  USERPROFILE: path.join(trial, 'os-user'), APPDATA: path.join(trial, 'os-appdata'), LOCALAPPDATA: path.join(trial, 'os-local'),
  TEMP: path.join(trial, 'tmp'), TMP: path.join(trial, 'tmp'),
  DSH_HOME: path.join(trial, 'dsh-home'), DSH_TELEMETRY_DISABLED: '1',
};
const overlay = path.join(trial, `crewbee${suffix}-overlay.yml`);
if (mode !== 'version' && !existsSync(overlay)) {
  const latest = JSON.parse(readFileSync(path.join(base, 'latest.json'), 'utf8'));
  const local = path.join(trial, `host/node_modules/crewbee-deepseek-harness${suffix}`);
  if (existsSync(local)) throw new Error('Refusing existing trial plugin destination.');
  cpSync(latest.package, local, { recursive: true, errorOnExist: true, force: false });
  const patch = YAML.parse(readFileSync(path.join(local, 'cordis.patch.yml'), 'utf8'));
  for (const preset of patch[0].insert) for (const row of preset.config.plugins) {
    // Preset declarations use their retained resolution base, which need not be the overlay directory.
    if (row.name === 'crewbee-deepseek-harness') row.name = pathToFileURL(path.join(local, 'plugin.mjs')).href;
  }
  patch[0].insert.push({ id: 'crewbee-native-trial-inspector', name: path.relative(trial, path.resolve('scripts/harnesses/deepseek-harness/native-inspector.mjs')).replaceAll('\\', '/') });
  if (label === 'save-boundary') patch[0].insert.push({ id: 'crewbee-native-save-boundary-probe', name: path.relative(trial, path.resolve('scripts/harnesses/deepseek-harness/native-save-probe.mjs')).replaceAll('\\', '/') });
  writeFileSync(overlay, YAML.stringify(patch), { flag: 'wx' });
}
const args = mode === 'version' ? [cli, '--version'] : [cli, '--profile', 'web', '--patch', overlay,
  ...(mode === 'dump' ? ['--dump-config'] : ['--host', '127.0.0.1', '--port', '31873', '--no-open'])];
const logfile = path.join(trial, `native-${mode}-${Date.now()}.log`);
const log = createWriteStream(logfile, { flags: 'wx' });
const child = spawn(node, args, { cwd: path.join(trial, 'workspace'), env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
writeFileSync(path.join(trial, `native-${mode}${suffix}-invocation.json`), JSON.stringify({ node, args, cwd: path.join(trial, 'workspace'), environmentKeys: Object.keys(env), pid: child.pid, logfile }, null, 2));
let bytes = 0;
for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { bytes += chunk.length; log.write(chunk); });
const timeoutMs = mode === 'web' ? 180000 : 45000;
let timedOut = false;
const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, timeoutMs);
console.log(JSON.stringify({ mode, pid: child.pid, logfile, timeoutMs }));
child.once('error', error => { log.write(String(error)); });
child.once('close', (code, signal) => {
  clearTimeout(timer); log.end();
  const result = { mode, code, signal, timedOut, bytes, logfile };
  writeFileSync(path.join(trial, `native-${mode}${suffix}-result.json`), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result)); process.exitCode = timedOut || code ? 1 : 0;
});
process.on('SIGINT', () => child.kill('SIGTERM'));
process.on('SIGTERM', () => child.kill('SIGTERM'));
