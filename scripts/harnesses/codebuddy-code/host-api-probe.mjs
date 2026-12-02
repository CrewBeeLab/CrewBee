// Bounded loopback API discovery. Never opens a browser or dispatches a model task.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, writeFile, readFile, cp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const args = process.argv.slice(2);
if (![4, 5].includes(args.length) || args[0] !== '--exe' || args[2] !== '--plugin' || (args[4] && args[4] !== '--scope-probe')) {
  throw new Error('Usage: node host-api-probe.mjs --exe VERIFIED_CODEBUDDY_EXE --plugin PLUGIN_DIRECTORY [--scope-probe]');
}
const scopeProbe = args[4] === '--scope-probe';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = path.join(root, 'integrations/codebuddy-code/.artifacts');
await mkdir(artifacts, { recursive: true });
const output = await mkdtemp(path.join(artifacts, 'host-api-'));
for (const name of ['config', 'workspace', 'home', 'tmp', 'appdata', 'localappdata']) await mkdir(path.join(output, name));
let plugin = path.resolve(args[3]);
if (scopeProbe) {
  // Experimental copy only: never edit the source plugin or its packaging checksum.
  plugin = path.join(output, 'probe-plugin');
  await cp(path.resolve(args[3]), plugin, { recursive: true, force: false, errorOnExist: true });
  const leader = path.join(plugin, 'agents/buddy-review-leader.md');
  const original = await readFile(leader, 'utf8');
  await writeFile(leader, original.replace(/^---\r?\n/, '---\nmainAgent: true\n'));
  for (const [base, label] of [[path.join(output, 'config'), 'USER-A'], [path.join(output, 'workspace/.codebuddy'), 'PROJECT-A']]) {
    await mkdir(path.join(base, 'agents'), { recursive: true });
    await writeFile(path.join(base, 'agents/cb-scope-probe.md'), `---\nname: cb-scope-probe\ndescription: CB-SCOPE-${label}\nmainAgent: true\ntools: Read\n---\nRead-only scope probe ${label}.\n`, { flag: 'wx' });
  }
}
const env = {};
for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT', 'PROCESSOR_ARCHITECTURE']) {
  if (process.env[key]) env[key] = process.env[key];
}
Object.assign(env, {
  CODEBUDDY_CONFIG_DIR: path.join(output, 'config'), DISABLE_AUTOUPDATER: '1',
  HOME: path.join(output, 'home'), USERPROFILE: path.join(output, 'home'),
  APPDATA: path.join(output, 'appdata'), LOCALAPPDATA: path.join(output, 'localappdata'),
  TEMP: path.join(output, 'tmp'), TMP: path.join(output, 'tmp'), CI: '1', NO_COLOR: '1',
});
const child = spawn(path.resolve(args[1]), [
  '--serve', '--host', '127.0.0.1', '--port', '0', '--auth', 'none',
  '--setting-sources', 'user', '--plugin-dir', plugin,
], { cwd: path.join(output, 'workspace'), env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
let stdout = '', stderr = '', closed = false;
const report = { date: '2026-11-29', output: path.relative(root, output).replaceAll('\\', '/'),
  modelCallsRequested: 0, guiOpened: false, loopbackOnly: true, scopeProbe, requests: [] };
child.stdout.on('data', c => { stdout += c; });
child.stderr.on('data', c => { stderr += c; });
child.on('error', e => { report.spawnError = e.code ?? e.message; });
const completion = new Promise(resolve => child.on('close', (code, signal) => {
  closed = true; report.exitCode = code; report.signal = signal; resolve();
}));
const deadline = Date.now() + 25000;
const timer = setTimeout(() => { if (!closed) child.kill(); }, 30000);
try {
  let base;
  while (Date.now() < deadline && !closed) {
    const match = `${stdout}\n${stderr}`.match(/http:\/\/127\.0\.0\.1:([1-9]\d*)/);
    if (match) { base = match[0]; break; }
    await delay(100);
  }
  if (!base) throw new Error('No loopback endpoint announced within 25 seconds');
  for (const [name, endpoint] of [
    ['health', '/api/v1/health'], ['openapi', '/api/openapi.json'],
    ['dispatch-context', '/api/v1/jobs/dispatch-context'],
    ['plugins', '/api/v1/plugins?includeBuiltin=false'],
  ]) {
    const r = await fetch(base + endpoint, { headers: { 'X-CodeBuddy-Request': '1' }, signal: AbortSignal.timeout(3000) });
    const body = await r.text();
    await writeFile(path.join(output, `${name}.json`), body, { flag: 'wx' });
    report.requests.push({ endpoint, status: r.status, evidence: `${name}.json` });
    if (!r.ok) break;
  }
  if (scopeProbe && report.requests.every(r => r.status === 200)) {
    // Only newly-created probe data is changed. This checks file reload and settings scope,
    // not GUI editing, Team round-tripping, prompt execution or user customization migration.
    const role = path.join(output, 'workspace/.codebuddy/agents/cb-scope-probe.md');
    await writeFile(role, (await readFile(role, 'utf8')).replaceAll('PROJECT-A', 'PROJECT-B'));
    const calls = [
      ['reload', '/api/v1/plugins/reload', 'POST', {}],
      ['dispatch-reloaded', '/api/v1/jobs/dispatch-context', 'GET'],
      ['save-user-default', '/api/v1/settings/codebuddy.mainAgent.default?scope=user', 'PUT', { value: 'cb-scope-probe' }],
      ['read-user-default', '/api/v1/settings/codebuddy.mainAgent.default?scope=user', 'GET'],
      ['dispatch-saved', '/api/v1/jobs/dispatch-context', 'GET'],
    ];
    for (const [name, endpoint, method, body] of calls) {
      const r = await fetch(base + endpoint, { method, headers: { 'X-CodeBuddy-Request': '1', 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(3000) });
      await writeFile(path.join(output, `${name}.json`), await r.text(), { flag: 'wx' });
      report.requests.push({ endpoint, method, status: r.status, evidence: `${name}.json` });
      if (!r.ok) break;
    }
    try {
      const settings = JSON.parse(await readFile(path.join(output, 'config/settings.json'), 'utf8'));
      report.savedUserMainAgent = settings.codebuddy?.mainAgent ?? null;
    } catch (e) { report.savedUserSettingsError = e.code ?? e.message; }
  }
} catch (e) { report.error = e.message; }
finally {
  if (!closed) child.kill();
  await completion;
  clearTimeout(timer);
  report.processClosed = closed;
  await writeFile(path.join(output, 'stdout.txt'), stdout, { flag: 'wx' });
  await writeFile(path.join(output, 'stderr.txt'), stderr, { flag: 'wx' });
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify(report, null, 2));
if (report.error || report.requests.length !== (scopeProbe ? 9 : 4) || report.requests.some(r => ![200, 204].includes(r.status))) process.exitCode = 1;
