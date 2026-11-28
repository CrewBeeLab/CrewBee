// One restart of an existing isolated B2 probe. No model, GUI or settings writes.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile, mkdtemp, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const args = process.argv.slice(2);
if (args.length !== 4 || args[0] !== '--exe' || args[2] !== '--probe-root') throw new Error('Usage: restart-diagnostic.mjs --exe VERIFIED_EXE --probe-root EXISTING_SCOPE_PROBE');
const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = await realpath(path.join(root, 'integrations/codebuddy-code/.artifacts'));
const state = await realpath(path.resolve(args[3]));
const relative = path.relative(artifacts, state);
if (relative.startsWith('..') || path.isAbsolute(relative) || !/^host-api-[^/\\]+$/.test(relative)) throw new Error('Expected an isolated host-api probe directory');
const previous = JSON.parse(await readFile(path.join(state, 'report.json'), 'utf8'));
if (!previous.scopeProbe || !previous.processClosed) throw new Error('Previous scope probe must be closed');
const rolePath = path.join(state, 'workspace/.codebuddy/agents/cb-scope-probe.md');
const role = await readFile(rolePath, 'utf8');
if (!role.includes('CB-SCOPE-PROJECT-B')) throw new Error('Expected saved PROJECT-B fixture');
const hash = value => createHash('sha256').update(value).digest('hex');
const output = await mkdtemp(path.join(artifacts, 'restart-diagnostic-'));
const env = {};
for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT', 'PROCESSOR_ARCHITECTURE']) if (process.env[key]) env[key] = process.env[key];
Object.assign(env, {
  CODEBUDDY_CONFIG_DIR: path.join(state, 'config'), DISABLE_AUTOUPDATER: '1',
  HOME: path.join(state, 'home'), USERPROFILE: path.join(state, 'home'),
  APPDATA: path.join(state, 'appdata'), LOCALAPPDATA: path.join(state, 'localappdata'),
  TEMP: path.join(state, 'tmp'), TMP: path.join(state, 'tmp'), CI: '1', NO_COLOR: '1',
});
const report = { date: '2026-11-29', referenceVersion: '2.187.0', starts: 1,
  state: path.relative(root, state).replaceAll('\\', '/'), output: path.relative(root, output).replaceAll('\\', '/'),
  beforeRoleSha256: hash(role), requests: [], modelCallsRequested: 0, guiOpened: false, settingsWritesRequested: 0 };
const child = spawn(path.resolve(args[1]), ['--serve', '--host', '127.0.0.1', '--port', '0', '--auth', 'none',
  '--setting-sources', 'user', '--plugin-dir', path.join(state, 'probe-plugin')],
{ cwd: path.join(state, 'workspace'), env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
let stdout = '', stderr = '', closed = false;
child.stdout.on('data', c => { stdout += c; });
child.stderr.on('data', c => { stderr += c; });
child.on('error', e => { report.spawnError = e.code ?? e.message; });
const completion = new Promise(resolve => child.on('close', (code, signal) => { closed = true; report.exitCode = code; report.signal = signal; resolve(); }));
const timer = setTimeout(() => { if (!closed) child.kill(); }, 30000);
try {
  const deadline = Date.now() + 20000;
  let base;
  while (!closed && Date.now() < deadline) {
    base = `${stdout}\n${stderr}`.match(/http:\/\/127\.0\.0\.1:[1-9]\d*/)?.[0];
    if (base) break;
    await delay(100);
  }
  if (!base) throw new Error('Endpoint not announced within 20 seconds');
  const get = async (name, endpoint) => {
    const response = await fetch(base + endpoint, { headers: { 'X-CodeBuddy-Request': '1' }, signal: AbortSignal.timeout(2000) });
    const body = await response.text();
    await writeFile(path.join(output, name), body, { flag: 'wx' });
    report.requests.push({ endpoint, status: response.status, evidence: name });
    return { response, body };
  };
  const dispatch = await get('dispatch.json', '/api/v1/jobs/dispatch-context');
  if (dispatch.response.ok) report.catalog = JSON.parse(dispatch.body).data?.agents;
  await get('plugins.json', '/api/v1/plugins?includeBuiltin=false');
  await get('settings-list.txt', '/api/v1/settings?scope=user');
  await get('settings-model.txt', '/api/v1/settings/model?scope=user');
  await get('settings-role.txt', '/api/v1/settings/codebuddy.mainAgent.default?scope=user');
  const html = await get('index.html', '/');
  const scriptPath = html.body.match(/<script[^>]+src="([^"?]+\.js)"/)?.[1];
  if (scriptPath?.startsWith('/assets/') && !scriptPath.includes('..')) {
    const asset = await get('official-entry.js', scriptPath);
    report.entrySha256 = hash(asset.body);
  }
} catch (e) { report.error = e.message; }
finally {
  if (!closed) child.kill();
  await completion;
  clearTimeout(timer);
  report.processClosed = closed;
  report.afterRoleSha256 = hash(await readFile(rolePath, 'utf8'));
  await writeFile(path.join(output, 'stdout.txt'), stdout, { flag: 'wx' });
  await writeFile(path.join(output, 'stderr.txt'), stderr, { flag: 'wx' });
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify(report, null, 2));
if (report.error || report.spawnError || report.beforeRoleSha256 !== report.afterRoleSha256) process.exitCode = 1;
