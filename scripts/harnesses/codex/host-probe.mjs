// No login, model request, turn/start, user configuration read or external publication.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { loadCodexLibrary, projectCodexTeam, writeCodexArtifact, tomlString } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = path.join(root, 'integrations/codex/.artifacts/probes');
await mkdir(artifacts, { recursive: true });
const dir = await mkdtemp(path.join(artifacts, 'host-'));
const home = path.join(dir, 'codex-home');
const global = path.join(dir, 'global');
await mkdir(home); await mkdir(global);
await writeFile(path.join(global, 'crewbee.json'), JSON.stringify({ teams: [{ id: 'coding-team', enabled: true }] }));
const projection = projectCodexTeam(loadCodexLibrary(global, dir).teams[0], { mode: 'guidance' });
const project = path.join(dir, 'project');
writeCodexArtifact(projection, project);
// Trust only a new isolated fixture, not the user's checkout. No auth files are copied.
await writeFile(path.join(home, 'config.toml'), `[projects.${tomlString(project)}]\ntrust_level = "trusted"\n`);
const binary = process.argv[2] || 'codex';
const executable = binary.endsWith('.js') ? process.execPath : binary;
const prefix = binary.endsWith('.js') ? [path.resolve(binary)] : [];
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|comspec|pathext|temp|tmp|lang|lc_all|programdata)$/i.test(key)));
Object.assign(env, { CODEX_HOME: home, HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home });
const version = spawnSync(executable, [...prefix, '--version'], { encoding: 'utf8', env, windowsHide: true });
if (version.status !== 0) throw new Error(`Codex unavailable: ${version.error?.message ?? version.stderr}`);
const child = spawn(executable, [...prefix, 'app-server', '--stdio'], { cwd: project, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
const pending = new Map(); let serial = 0; let stderr = '';
child.stderr.on('data', (data) => { stderr = (stderr + data.toString()).slice(-6000); });
child.on('error', (error) => { for (const wait of pending.values()) wait.reject(error); });
child.on('exit', () => { for (const wait of pending.values()) wait.reject(new Error('Host exited')); });
const lines = createInterface({ input: child.stdout });
lines.on('line', (line) => {
  let message; try { message = JSON.parse(line); } catch { return; }
  if (pending.has(message.id)) {
    const wait = pending.get(message.id); pending.delete(message.id);
    if (message.error) wait.reject(new Error(JSON.stringify(message.error))); else wait.resolve(message.result);
  }
});
async function rpc(method, params) {
  const id = ++serial;
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 20000);
      child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
    });
  } finally { clearTimeout(timer); }
}
try {
  await rpc('initialize', { clientInfo: { name: 'crewbee-codex-probe', version: '0.1.0' } });
  child.stdin.write(JSON.stringify({ method: 'initialized', params: {} }) + '\n');
  const config = await rpc('config/read', { cwd: project, includeLayers: true });
  const skills = await rpc('skills/list', { cwds: [project], forceReload: true });
  const found = skills.data?.flatMap((entry) => entry.skills ?? []).find((skill) => skill.name === projection.skillName);
  if (!found) throw new Error(`Generated Leader skill was not discovered: ${JSON.stringify(skills).slice(0,1200)}`);
  // Role discovery has no stable public list RPC. A config+skills probe is deliberately not a role-spawn certification.
  const report = {
    host: version.stdout.trim(), platform: process.platform, checkedAt: new Date().toISOString(),
    configRead: Boolean(config.config), skillDiscovered: found.name,
    modelCalls: 0, nativeRoleSpawnVerified: false, parallelExecutionVerified: false,
    permissionIsolationVerified: false, methods: ['initialize', 'config/read', 'skills/list'],
    note: 'Isolated real host config/skill discovery only; custom role selection and collaboration remain unverified.',
  };
  await writeFile(path.join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ ...report, evidence: path.relative(root, path.join(dir, 'report.json')) }, null, 2));
} catch (error) {
  await writeFile(path.join(dir, 'failure.txt'), `${error.message}\n${stderr}`);
  throw error;
} finally {
  lines.close(); child.stdin.destroy(); child.kill(); child.stdout.destroy(); child.stderr.destroy();
}
