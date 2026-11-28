// Bounded, isolated acceptance attempt. No credential copying, login, publishing or user config writes.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { resumeMain } from './resume-experiment.mjs';
import { loadCodexLibrary, projectCodexTeam, writeCodexArtifact, verifyCodexArtifact, sha256, tomlString } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

if (process.argv.slice(2).some((arg) => arg === '--resume-root' || arg.startsWith('--resume-root='))) {
  try { process.exit(resumeMain(process.argv.slice(2))); } catch (error) { console.error(error.message); process.exit(1); }
}
const { values: setup } = parseArgs({ options: { prepare: { type: 'boolean' }, codex: { type: 'string' } } });
if (!setup.prepare) {
  console.log('Use --prepare to create fixtures without model execution, or --resume-root PATH [--run] to reuse existing isolated login.');
  process.exit(0);
}

const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = path.join(root, 'integrations/codex/.artifacts/loops');
mkdirSync(artifacts, { recursive: true });
const run = mkdtempSync(path.join(artifacts, 'b1-'));
const write = (file, text) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text, { flag: 'wx' }); };
const template = path.join(root, 'templates/teams/general-team');
const original = Object.fromEntries(readdirSync(template, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => [e.name, readFileSync(path.join(template, e.name), 'utf8')]));
const sourceHashes = Object.fromEntries(Object.entries(original).map(([name, text]) => [name, sha256(text)]));
const markers = { role1: 'CB_ROLE_20261128_V1', role2: 'CB_ROLE_20261128_V1B', rule1: 'CB_TEAM_20261128_V1', rule2: 'CB_TEAM_20261128_V1B' };
const roleFile = 'general-researcher.agent.md';
const objective = '  objective: Give the team reliable input material.';
assert.ok(original[roleFile].includes(objective), 'Fixture template changed: inspect before running');
const customize = (role, rule) => ({
  ...original,
  [roleFile]: original[roleFile].replace(objective, `${objective} Report ${role} in your result.`),
  'team.policy.yaml': original['team.policy.yaml'].replace('working_rules:\n', `working_rules:\n  - "Report ${rule} and do not edit task files."\n`).replace('working_rules:\r\n', `working_rules:\r\n  - "Report ${rule} and do not edit task files."\r\n`) + '\n# Human source comment: preserve verbatim.\nx_probe_unknown:\n  nested: keep-me\n',
});
function saveSource(name, raw) {
  const base = path.join(run, name);
  const global = path.join(base, 'global');
  write(path.join(global, 'crewbee.json'), JSON.stringify({ config_version: 3, teams: [{ path: './teams/general-team', enabled: true }] }));
  for (const [file, text] of Object.entries(raw)) write(path.join(global, 'teams/general-team', file), text);
  mkdirSync(path.join(base, 'source-project'));
  const library = loadCodexLibrary(global, path.join(base, 'source-project'));
  const team = library.teams.find((t) => t.manifest.id === 'general-team');
  assert.ok(team, JSON.stringify(library.loadIssues));
  const projection = projectCodexTeam(team, { mode: 'guidance' });
  const project = path.join(base, 'host-project');
  writeCodexArtifact(projection, project);
  verifyCodexArtifact(project);
  return { base, global, project, projection, raw, issues: library.loadIssues };
}
const v1 = saveSource('v1-custom', customize(markers.role1, markers.rule1));
const v1b = saveSource('v1b-edited', customize(markers.role2, markers.rule2));
for (const [snapshot, role, rule] of [[v1, markers.role1, markers.rule1], [v1b, markers.role2, markers.rule2]]) {
  const roleProjection = snapshot.projection.files['.codex/agents/general-researcher.toml'];
  assert.ok(roleProjection.includes(role) && roleProjection.includes(rule));
}
assert.notEqual(v1.projection.sourceDigest, v1b.projection.sourceDigest);
const upstreamRaw = { ...original, [roleFile]: original[roleFile].replace(objective, `${objective} Upstream v2 asks for concise citations.`), 'team.manifest.yaml': original['team.manifest.yaml'].replace('version: 1.0.0', 'version: 1.1.0') };
const v2default = saveSource('v2-default', upstreamRaw);
assert.notEqual(v1.raw[roleFile], original[roleFile]);
assert.notEqual(upstreamRaw[roleFile], original[roleFile]);
assert.notEqual(v1.raw[roleFile], upstreamRaw[roleFile]);
const conflicts = [{ file: roleFile, field: 'responsibility_core.objective', reason: 'User customization and upstream v2 both changed the v1 base field.', resolution: 'Explicit experiment choice: retain user objective; accept unrelated version bump. No source overwritten.' }];
write(path.join(run, 'conflicts.json'), JSON.stringify(conflicts, null, 2));
// Explicit choice for this fixture, not an implementation of general three-way merging.
const resolvedRaw = { ...v1.raw, 'team.manifest.yaml': upstreamRaw['team.manifest.yaml'] };
const v2resolved = saveSource('v2-resolved', resolvedRaw);
assert.equal(v2resolved.raw['team.policy.yaml'], v1.raw['team.policy.yaml']);
assert.equal(v2resolved.raw[roleFile], v1.raw[roleFile]);
const rollback = path.join(run, 'rollback-host-project');
writeCodexArtifact(v1.projection, rollback);
verifyCodexArtifact(rollback);
for (const [file, content] of Object.entries(v1.projection.files)) assert.equal(readFileSync(path.join(rollback, file), 'utf8'), content);
for (const [file, hash] of Object.entries(sourceHashes)) assert.equal(sha256(readFileSync(path.join(template, file), 'utf8')), hash);

const home = path.join(run, 'codex-home'); mkdirSync(home);
const trust = [v1, v1b, v2resolved].map((s) => `[projects.${tomlString(s.project)}]\ntrust_level = "trusted"`).join('\n');
write(path.join(home, 'config.toml'), `cli_auth_credentials_store = "file"\napproval_policy = "never"\nsandbox_mode = "read-only"\n${trust}\n`);
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|comspec|pathext|temp|tmp|lang|lc_all|programdata)$/i.test(key)));
Object.assign(env, { CODEX_HOME: home, HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home });
const binary = setup.codex || 'codex';
const version = spawnSync(binary, ['--version'], { encoding: 'utf8', env, windowsHide: true });
assert.equal(version.status, 0, 'Codex binary unavailable');
const login = spawnSync(binary, ['login', 'status'], { encoding: 'utf8', env, timeout: 10000, windowsHide: true });
const loginStatus = { exitCode: login.status, stdout: login.stdout || '', stderr: login.stderr || '', errorCode: login.error?.code ?? null };
write(path.join(run, 'login-status.json'), JSON.stringify(loginStatus, null, 2));
// New process, isolated config, no keys: native loader discovery for both saved revisions.
async function discover(project) {
  const child = spawn(binary, ['app-server', '--stdio'], { cwd: project, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const pending = new Map(); let serial = 0;
  child.stderr.resume();
  const lines = createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    let msg; try { msg = JSON.parse(line); } catch { return; }
    const p = pending.get(msg.id); if (!p) return;
    pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
  });
  child.on('error', (e) => { for (const p of pending.values()) p.reject(e); });
  const rpc = async (method, params) => {
    const id = ++serial; let timeout;
    try { return await new Promise((resolve, reject) => {
      timeout = setTimeout(() => { pending.delete(id); reject(new Error(`RPC timeout ${method}`)); }, 15000);
      pending.set(id, { resolve, reject }); child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
    }); } finally { clearTimeout(timeout); }
  };
  try {
    await rpc('initialize', { clientInfo: { name: 'crewbee-loop-probe', version: '0.1.0' } });
    child.stdin.write(JSON.stringify({ method: 'initialized', params: {} }) + '\n');
    const config = await rpc('config/read', { cwd: project });
    const skills = await rpc('skills/list', { cwds: [project], forceReload: true });
    const skill = skills.data?.flatMap((entry) => entry.skills ?? []).find((s) => s.name === 'crewbee-general-team');
    assert.ok(skill, 'Customized Team skill not discovered');
    return { configRead: !!config.config, skill: skill.name, skillPathMatches: path.resolve(skill.path) === path.join(project, '.agents/skills/crewbee-general-team/SKILL.md'), roleExecutionVerified: false };
  } finally { lines.close(); child.stdin.destroy(); child.kill(); child.stdout.destroy(); child.stderr.destroy(); }
}
const discoveries = { v1: await discover(v1.project), v1b: await discover(v1b.project), v2resolved: await discover(v2resolved.project) };
const task = 'Read-only local task. Input numbers are 3, 5, 8, 13. Spawn general-researcher and general-analyst in parallel as real independent native custom agents. Researcher returns count; analyst returns maximum. Send researcher a targeted follow-up requesting the sum. Pass their results to independent general-editor for review. Report native thread ids, overlapping execution evidence, actual role and Team markers, handoff and review result. Do not edit files, access external services, or simulate subagents. If unable to start roles, report the actual blocker.';
const prompt = `$crewbee-general-team\n${task}`;
write(path.join(run, 'task-prompt.txt'), prompt);
write(path.join(run, 'intended-assertions.json'), JSON.stringify({ count: 4, maximum: 13, sum: 29, roleMarker: markers.role1, teamMarker: markers.rule1, requiresActualNativeThreads: true }, null, 2));
// Preparation never executes a model. Resume reuses this exact CODEX_HOME and gates on login.
const execution = { status: null, signal: null, stdout: '', stderr: '', error: undefined };
const output = `${execution.stdout || ''}\n${execution.stderr || ''}`;
const executionAuthError = /not logged|sign.?in|log.?in|auth|API key|credentials|401/i.test(output);
const observedEvents = (execution.stdout || '').split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
// Native-only control: same narrow task, shared AGENTS.md rule (not duplicated per role).
// This is not a semantic equivalence claim for the entire General Team asset.
const direct = path.join(run, 'native-control');
write(path.join(direct, 'AGENTS.md'), `Use native custom agents for the requested parallel task. All agents report ${markers.rule1}. Work read-only. Parent owns handoff and final reporting; independent general-editor checks the two members' results.\n`);
for (const [id, instruction] of Object.entries({
  'general-researcher': `Count the supplied numbers and respond to follow-up sum requests. Report ${markers.role1}.`,
  'general-analyst': 'Find the maximum of the supplied numbers independently.',
  'general-editor': 'Independently verify count, maximum and sum using the supplied numbers and other agents results.',
})) write(path.join(direct, `.codex/agents/${id}.toml`), `name = ${tomlString(id)}\ndescription = ${tomlString(instruction)}\ndeveloper_instructions = ${tomlString(instruction)}\n`);
write(path.join(direct, 'task-prompt.txt'), task);
const report = {
  checkedAt: new Date().toISOString(), client: version.stdout.trim(), platform: process.platform,
  mode: 'isolated file auth; no credential transfer; read-only parent',
  discovery: discoveries,
  loginStatus,
  execution: { attempted: false, exitCode: execution.status, signal: execution.signal, errorCode: execution.error?.code ?? null, executionAuthError, observedEventTypes: observedEvents.map((e) => e.type), nativeThreadIds: observedEvents.filter((e) => e.type === 'thread.started').map((e) => e.thread_id), modelExecutionVerified: false, nativeParallelismVerified: false, handoffVerified: false, independentReviewVerified: false, note: 'Preparation only. Use --resume-root with this same root; login is checked before --run.' },
  editReload: { sourceAndProjectionMarkersMatch: true, sourceDigestChanged: true, modelBehaviorVerified: false },
  upgrade: { conflictDetected: conflicts, userSourceVerbatimPreserved: true, unknownFieldAndCommentPreserved: true, originalTemplateHashesUnchanged: true, rollbackFilesByteEqual: true, genericMergeImplemented: false, runtimeRollbackVerified: false },
  nativeControl: { prepared: true, executed: false, reason: 'Same narrow task retained for authenticated comparison; no result is fabricated.', activeRoles: 3, sharedRule: 'AGENTS.md', teamRuleEditLocations: 1, crewbeeRuleEditLocations: 1, measuredUserTimeOrBenefit: false },
  artifacts: path.relative(root, run).replaceAll('\\', '/'),
  conclusion: 'pending-host-execution; do not equate saved artifacts or discovery with native collaboration acceptance',
};
write(path.join(run, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
