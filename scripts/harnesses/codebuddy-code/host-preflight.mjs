// Credential-free native validation; no downloads, installs, UI or model calls.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
if (args.length !== 4 || args[0] !== '--exe' || args[2] !== '--plugin') {
  throw new Error('Usage: node host-preflight.mjs --exe VERIFIED_CODEBUDDY_EXE --plugin PLUGIN_DIRECTORY');
}
const root = fileURLToPath(new URL('../../../', import.meta.url));
const exe = path.resolve(args[1]);
const plugin = path.resolve(args[3]);
await readFile(path.join(plugin, '.codebuddy-plugin/plugin.json'));
const binarySha256 = createHash('sha256').update(await readFile(exe)).digest('hex');
const artifacts = path.join(root, 'integrations/codebuddy-code/.artifacts');
await mkdir(artifacts, { recursive: true });
const output = await mkdtemp(path.join(artifacts, 'host-preflight-'));
for (const name of ['config', 'workspace', 'home', 'tmp', 'appdata', 'localappdata']) {
  await mkdir(path.join(output, name));
}
// Allowlist environment, so account/model/proxy tokens are not inherited.
const env = {};
for (const key of ['PATH', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT', 'PROCESSOR_ARCHITECTURE']) {
  if (process.env[key]) env[key] = process.env[key];
}
Object.assign(env, {
  CODEBUDDY_CONFIG_DIR: path.join(output, 'config'),
  DISABLE_AUTOUPDATER: '1',
  HOME: path.join(output, 'home'), USERPROFILE: path.join(output, 'home'),
  APPDATA: path.join(output, 'appdata'), LOCALAPPDATA: path.join(output, 'localappdata'),
  TEMP: path.join(output, 'tmp'), TMP: path.join(output, 'tmp'),
  CI: '1', NO_COLOR: '1',
});
const results = [];
for (const [name, argv] of [
  ['version', ['--version']],
  ['help', ['--help']],
  ['plugin-help', ['plugin', '--help']],
  ['validate', ['plugin', 'validate', plugin]],
  ['agents-help', ['agents', '--help']],
  ['discovery', ['agents', '--json', '--plugin-dir', plugin]],
]) {
  const result = spawnSync(exe, argv, {
    cwd: path.join(output, 'workspace'), env, encoding: 'utf8',
    windowsHide: true, timeout: 20000, maxBuffer: 2 * 1024 * 1024,
  });
  // Preserve raw logs locally; report uses workspace-relative paths.
  await writeFile(path.join(output, `${name}.stdout.txt`), result.stdout ?? '', { flag: 'wx' });
  await writeFile(path.join(output, `${name}.stderr.txt`), result.stderr ?? '', { flag: 'wx' });
  results.push({ name, args: argv.map(v => v === plugin ? '<plugin>' : v), exitCode: result.status,
    signal: result.signal, errorCode: result.error?.code ?? null });
  console.log(`${name}: exit=${result.status} error=${result.error?.code ?? 'none'}`);
  if (result.error || result.status !== 0) break;
}
const report = {
  date: '2026-11-29', binarySha256,
  plugin: path.relative(root, plugin).replaceAll('\\', '/'),
  output: path.relative(root, output).replaceAll('\\', '/'),
  referenceVersion: '2.187.0', results,
  isolation: 'Fresh config, cwd, home, appdata and temp; environment allowlist; updater disabled',
  modelCallsRequested: 0, installRequested: false, guiOpened: false,
};
await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(report.output);
if (results.length !== 6 || results.some(r => r.exitCode !== 0)) process.exitCode = 1;
