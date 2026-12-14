// Smoke a locally built marketplace in a fresh empty Codex home. No auth, thread, turn or model RPCs.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../../../integrations/codex/.artifacts/', import.meta.url));
const [binary, releaseId] = process.argv.slice(2);
if (!binary || !path.isAbsolute(binary) || !/^[a-zA-Z0-9.-]+-[a-zA-Z0-9]{6}$/.test(releaseId ?? '')) {
  throw Error('Expected absolute Codex executable path and locally built release directory name');
}
const release = path.join(root, 'releases', releaseId);
const pack = JSON.parse(readFileSync(path.join(release, 'pack-report.json')));
const zipName = 'crewbee-local-' + pack.version + '.zip';
const zip = path.join(release, zipName);
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');
assert.equal(digest(zip), pack.sha256[zipName]);
const dir = mkdtempSync(path.join(root, 'p-'));
const make = name => { const target = path.join(dir, name); mkdirSync(target); return target; };
const home = make('h'), temp = make('t'), project = make('p'), market = make('m');
const other = make('other');
mkdirSync(path.join(other, '.git'));
mkdirSync(path.join(project, '.git'));
const roles = path.join(project, '.codex', 'agents');
const proxy = 'http://127.0.0.1:1';
const env = {
  CODEX_HOME: home, HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home, TMP: temp, TEMP: temp, TMPDIR: temp,
  CI: '1', HTTP_PROXY: proxy, HTTPS_PROXY: proxy, ALL_PROXY: proxy, RUST_LOG: 'codex_agent_roles=warn',
  GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
  ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot, windir: process.env.SystemRoot,
    PATH: path.join(process.env.SystemRoot, 'System32') } : { PATH: '/usr/bin:/bin' }),
};
writeFileSync(path.join(home, 'config.toml'), [
  'cli_auth_credentials_store = "ephemeral"', 'mcp_oauth_credentials_store = "file"', 'check_for_update_on_startup = false',
  '[analytics]', 'enabled = false', '[projects.' + JSON.stringify(project) + ']', 'trust_level = "trusted"',
  '[projects.' + JSON.stringify(other) + ']', 'trust_level = "trusted"', '',
].join('\n'));
const options = { cwd: project, env, windowsHide: true };
function run(args, exe = binary, code = 0) {
  const result = spawnSync(exe, args, { ...options, encoding: 'utf8', timeout: 20000 });
  if (result.status !== code) throw Error(args[0] + ': ' + (result.error?.message ?? result.stderr.slice(-850)));
  return result.stdout.trim();
}
const json = args => JSON.parse(run(args));
const host = run(['--version']);
console.log(host, path.basename(dir));
const id = 'crewbee-codex@crewbee-local';
const list = () => json(['plugin', 'list', '--marketplace', 'crewbee-local', '--available', '--json']);
run(['-xf', zip, '-C', market], 'tar');
run(['plugin', 'marketplace', 'add', market, '--json']);
const before = list();
assert.equal(before.available.find(item => item.pluginId === id)?.installed, false);
run(['plugin', 'add', id, '--json']);
const installed = list().installed.find(item => item.pluginId === id);
assert.equal(installed?.enabled, true);
assert.equal(installed.version, pack.version);
assert.equal(existsSync(roles), false);
console.log('Native list / install:', id, installed.version);

async function inspect(readPlugin = false) {
  const child = spawn(binary, ['app-server', '--stdio', '--strict-config'], { ...options, stdio: 'pipe' });
  const lines = createInterface({ input: child.stdout });
  let diagnostic = '';
  child.stderr.on('data', data => { diagnostic = (diagnostic + data.toString()).slice(-32000); });
  const send = obj => child.stdin.write(JSON.stringify(obj) + '\n');
  const timeout = setTimeout(() => child.kill(), 20000);
  try {
    send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'crewbee-local-check', version: '0.1.0' }, capabilities: { experimentalApi: true } } });
    let configSeen = false;
    let skills;
    for await (const line of lines) {
      const msg = JSON.parse(line);
      if (msg.error) throw Error(msg.error.message);
      if (msg.method) {
        if (/warn/i.test(msg.method)) diagnostic += JSON.stringify(msg.params);
      } else if (msg.id === 1) {
        send({ method: 'initialized', params: {} });
        send({ id: 2, method: 'config/read', params: { cwd: project, includeLayers: true } });
      } else if (msg.id === 2) {
        configSeen = Boolean(msg.result.config);
        send({ id: 3, method: 'skills/list', params: { cwds: [project], forceReload: true } });
      } else if (msg.id === 3) {
        assert.ok(configSeen);
        skills = msg.result.data.flatMap(row => row.skills).filter(s => s.name.includes('crewbee'));
        if (!readPlugin) return { skills, diagnostic };
        send({ id: 4, method: 'plugin/read', params: { marketplacePath: path.join(market, '.agents/plugins/marketplace.json'), pluginName: 'crewbee-codex' } });
      } else if (msg.id === 4) {
        const plugin = msg.result.plugin;
        assert.equal(plugin.hooks.length + plugin.mcpServers.length + plugin.apps.length, 0);
        return { skills, diagnostic, onboarding: plugin.onboardingSkill?.name ?? null };
      }
    }
    throw Error('App server exited or timed out: ' + diagnostic.slice(-500));
  } finally {
    clearTimeout(timeout);
    lines.close();
    child.stdin.destroy();
    child.kill();
    child.stdout.destroy();
    child.stderr.destroy();
  }
}
const initial = await inspect(true);
const skills = initial.skills.map(s => s.name);
console.log('skills/list:', skills, 'onboarding:', initial.onboarding);
const cache = initial.skills.find(s => s.name.endsWith('crewbee-setup'))?.path;
assert.ok(cache && path.resolve(cache).startsWith(home + path.sep));
assert.ok(skills.some(name => name.endsWith('crewbee-coding-team')));
const skillDir = path.dirname(cache);
const installedRoot = path.resolve(skillDir, '../..');
const skillFiles = ['plugin.json', 'skills/crewbee-coding-team/SKILL.md', 'skills/crewbee-setup/SKILL.md',
  'skills/crewbee-setup/scripts/setup.mjs', 'skills/crewbee-setup/scripts/project.mjs', 'skills/crewbee-coding-team/references/roles.json'];
for (const file of skillFiles) assert.equal(digest(path.join(installedRoot, file)), digest(path.join(release, 'skills-check', file)));
const setup = [path.join(skillDir, 'scripts/setup.mjs'), '--project', project];
const index = JSON.parse(readFileSync(path.join(skillDir, 'references/roles.json')));
assert.equal(index.sourceDigest, pack.teamDigest);
run(setup, process.execPath, 3);
assert.equal(existsSync(roles), false);
const input = () => JSON.stringify(json(['debug', 'prompt-input', 'Check the release behavior.']));
const marker = 'CrewBee project team: coding-team';
assert.equal(input().includes(marker), false);
const preview = JSON.parse(run([...setup, '--activate'], process.execPath, 3));
assert.equal(existsSync(path.join(project, 'AGENTS.md')), false);
const created = JSON.parse(run([...setup, '--activate', '--apply', '--approve-plan', preview.activation.plan], process.execPath));
const rendered = input();
assert.ok(rendered.includes(marker) && rendered.includes(pack.teamDigest));
assert.ok(rendered.includes('Explicitly delegate independent work'));
const control = spawnSync(binary, ['debug', 'prompt-input', 'Check the release behavior.'], {
  ...options, cwd: other, encoding: 'utf8', timeout: 20000 });
assert.equal(control.status, 0);
assert.equal(JSON.stringify(JSON.parse(control.stdout)).includes(marker), false);
// Exercise the separate export path in the second trusted repo after the negative control.
const exported = [...setup.slice(0, 2), other, '--activate', '--from-export', path.join(release, 'unpacked/crewbee-codex/project')];
const plan = JSON.parse(run(exported, process.execPath, 3));
assert.equal(plan.sourceDigest, pack.teamDigest);
run([...exported, '--apply', '--approve-plan', plan.activation.plan], process.execPath);
const imported = spawnSync(binary, ['debug', 'prompt-input', 'Check the release behavior.'], {
  ...options, cwd: other, encoding: 'utf8', timeout: 20000 });
assert.equal(imported.status, 0);
assert.ok(JSON.stringify(JSON.parse(imported.stdout)).includes(pack.teamDigest));
assert.equal(JSON.parse(run([...setup, '--activate'], process.execPath)).activation.pending, false);
const ids = Object.keys(index.roles);
assert.equal(ids.length, 8);
for (const role of ids) {
  assert.equal(created.roles[role], 'created');
  assert.equal(digest(path.join(roles, role + '.toml')), index.roles[role]);
}
const startup = json(['app-server', '--print-startup-config', '--strict-config']);
const clean = await inspect();
assert.deepEqual(clean.skills.map(s => s.name).sort(), [...skills].sort());
assert.ok(!clean.diagnostic.includes('duplicate agent role name'));
// A separate counterexample for each name. Config/read alone is not a standalone role list.
for (const role of ids) writeFileSync(path.join(roles, 'zz-duplicate-' + role + '.toml'),
  'name = "' + role + '"\ndescription = "diagnostic"\ndeveloper_instructions = "diagnostic"\n', { flag: 'wx' });
const duplicate = await inspect();
const recognized = ids.filter(role => duplicate.diagnostic.includes('duplicate agent role name `' + role + '`'));
console.log('Role collision diagnostics:', recognized.length);
run(['plugin', 'remove', id, '--json']);
const after = list();
assert.equal(after.installed.some(item => item.pluginId === id), false);
assert.ok(after.available.some(item => item.pluginId === id));
assert.equal((await inspect()).skills.length, 0);
run(['plugin', 'marketplace', 'remove', 'crewbee-local', '--json']);
for (const role of ids) assert.equal(digest(path.join(roles, role + '.toml')), index.roles[role]);
const report = { host, platform: process.platform, zipSha256: pack.sha256[zipName], id, version: installed.version,
  marketplaceRegistered: true, installed: true, enabled: true, skills, skillSource: 'isolated plugin cache',
  cacheFilesComparedWithSkillsZip: skillFiles, roleFilesFromInstall: false, setupCopies: ids.length, onboarding: initial.onboarding, strictStartup: startup.appServerVersion,
  activation: { promptBefore: false, promptAfter: true, otherProject: false, otherAfterExplicitExport: true, repeatPending: false },
  duplicateRoleDiagnostics: recognized, pluginRemoved: true, skillsAfterRemoval: [], marketplaceRemoved: true,
  projectCopiesPreserved: true, login: false, modelCalls: 0, roleSpawnVerified: false, parallelExecutionVerified: false };
assert.deepEqual(recognized, ids);
assert.ok(initial.onboarding?.endsWith('crewbee-setup'));
writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
