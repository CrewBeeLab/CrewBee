// Verify a packaged preview through the pinned DSH CLI in a fresh, uncredentialed Web profile.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [hostArg, archiveArg, mode] = process.argv.slice(2);
if (!hostArg || !archiveArg || (mode && mode !== '--offline')) {
  throw new Error('Usage: node smoke-release.mjs <official-dsh-bin.js> <verified-package.tgz> [--offline]');
}
const host = path.resolve(hostArg);
const archive = path.resolve(archiveArg);
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
assert.ok(archive.startsWith(base + path.sep), 'Use an archive built in this workspace');
const verification = JSON.parse(readFileSync(path.join(path.dirname(archive), 'verification.json'), 'utf8'));
assert.equal(path.basename(archive), verification.filename);
assert.equal(createHash('sha256').update(readFileSync(archive)).digest('hex'), verification.tarballSha256);
mkdirSync(base, { recursive: true });
const run = mkdtempSync(path.join(base, 'preview-smoke-'));
const dirs = Object.fromEntries(['dsh', 'workspace', 'user', 'tmp', 'programdata', 'appdata', 'localappdata', 'store']
  .map(name => [name, path.join(run, name)]));
for (const dir of Object.values(dirs)) mkdirSync(dir);
const config = path.join(run, 'empty.npmrc');
writeFileSync(config, 'registry=https://registry.npmjs.org/\nignore-scripts=true\n', { flag: 'wx' });
const env = {
  PATH: [path.dirname(process.execPath), process.env.PATH].join(path.delimiter),
  ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot,
    COMSPEC: process.env.COMSPEC, SystemDrive: run, ProgramData: dirs.programdata, ALLUSERSPROFILE: dirs.programdata } : {}),
  USERPROFILE: dirs.user, APPDATA: dirs.appdata, LOCALAPPDATA: dirs.localappdata,
  XDG_CONFIG_HOME: dirs.appdata, XDG_CACHE_HOME: dirs.localappdata, XDG_DATA_HOME: dirs.programdata,
  TEMP: dirs.tmp, TMP: dirs.tmp, TMPDIR: dirs.tmp,
  DSH_HOME: dirs.dsh, DSH_TELEMETRY_DISABLED: '1', CREWBEE_DEEPSEEK_SMOKE_DIR: run,
  npm_config_userconfig: config, npm_config_globalconfig: config, npm_config_cache: dirs.store,
  PNPM_HOME: dirs.store, pnpm_config_pm_on_fail: 'ignore', CI: 'true',
};
async function invoke(args, purpose, report) {
  const childEnv = report ? { ...env, CREWBEE_DEEPSEEK_SMOKE_PHASE: report } : env;
  const child = spawn(process.execPath, [host, ...args], { cwd: dirs.workspace, env: childEnv, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => {
    // Web boot prints a private loopback URL. Do not retain output from that invocation.
    if (!report && output.length < 18000) output += data.toString();
  });
  const reportPath = report && path.join(run, report + '.json');
  const limit = setTimeout(() => child.kill(), report ? 30000 : 120000);
  const poll = report && setInterval(() => { if (existsSync(reportPath)) child.kill(); }, 200);
  try {
    const [exitCode] = await once(child, 'close');
    if (report) {
      assert.ok(existsSync(reportPath), purpose + ' did not complete');
      return JSON.parse(readFileSync(reportPath, 'utf8'));
    }
    if (exitCode !== 0) throw new Error(purpose + ' failed with exit ' + exitCode + '\n' + output);
    return output.trim();
  } finally { clearTimeout(limit); if (poll) clearInterval(poll); }
}
assert.equal(await invoke(['--version'], 'DSH version'), '0.2.3-alpha.3');
const pnpm = mode === '--offline' ? ['--offline', '--config.auto-install-peers=false'] : [];
await invoke(['plugin', '--profile', 'web', 'add', archive, '--ignore-scripts', '--store-dir', dirs.store, ...pnpm], 'Official local archive installation');
const profile = path.join(dirs.dsh, 'profiles/web');
const dependency = JSON.parse(readFileSync(path.join(profile, 'package.json'), 'utf8'));
assert.ok(dependency.dsh.profile.bundles.includes('crewbee-deepseek-harness'));
assert.equal(path.normalize(dependency.dependencies['crewbee-deepseek-harness'].replace(/^file:/, '')), archive);
assert.ok(readFileSync(path.join(profile, 'pnpm-lock.yaml'), 'utf8').includes(verification.integrity));
const patch = path.join(run, 'smoke.argv.json');
const probe = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'smoke-release-probe.mjs')).href;
writeFileSync(patch, JSON.stringify([{ id: 'session-log-deepseek', disabled: true }, { id: 'session-title-llm', disabled: true },
  { insert: [{ id: 'crewbee-deepseek-release-smoke', name: probe }] }]), { flag: 'wx' });
async function boot(phase) {
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return invoke(['--profile', 'web', '--patch', patch, '--host', '127.0.0.1', '--port', String(port), '--no-open'], 'Native DSH ' + phase, phase);
}
const result = await boot('installed');
assert.ifError(result.error);
assert.equal(result.presets.length, 4);
assert.equal(result.modelStreams, 0);
assert.equal(result.teamDigest, verification.sameDigest);
await invoke(['plugin', '--profile', 'web', 'remove', 'crewbee-deepseek-harness', '--ignore-scripts', '--store-dir', dirs.store, ...pnpm], 'Official plugin removal');
const updated = JSON.parse(readFileSync(path.join(profile, 'package.json'), 'utf8'));
assert.ok(!Object.hasOwn(updated.dependencies ?? {}, 'crewbee-deepseek-harness'));
assert.ok(!updated.dsh.profile.bundles.includes('crewbee-deepseek-harness'));
assert.equal(createHash('sha256').update(readFileSync(archive)).digest('hex'), verification.tarballSha256);
const removal = await boot('removed');
assert.ifError(removal.error);
assert.equal(removal.presetsAbsent, result.presets.length);
assert.equal(removal.modelStreams, 0);
const summary = { host: '0.2.3-alpha.3', node: process.version, package: path.basename(archive), sha256: verification.tarballSha256,
  officialCliInstalled: true, native: result, removal, mode: mode ?? 'default-peers' };
writeFileSync(path.join(path.dirname(archive), 'native-verification.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(summary, null, 2));
