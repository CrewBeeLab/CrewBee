import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyCodexArtifact } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

export const usage = `Resume an existing CrewBee Codex isolated experiment (default: preflight only).
--resume-root PATH [--codex-home PATH] [--codex EXECUTABLE]
[--revision v1-custom|v1b-edited|v2-resolved|rollback-host-project]
[--timeout-ms 30000] [--login-timeout-ms 10000] [--run]
CODEX_HOME must already exist inside the test root. No login, credential reads or config writes.
--run permits one bounded model attempt only after native login status succeeds.
`;
function milliseconds(value, fallback) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || Number(value) < 1000 || Number(value) > 60000) throw new Error('Timeout must be an integer from 1000 to 60000 milliseconds');
  return Number(value);
}
export function parseResumeOptions(args) {
  const { values } = parseArgs({ args, options: {
    'resume-root': { type: 'string' }, 'codex-home': { type: 'string' }, codex: { type: 'string' },
    revision: { type: 'string', default: 'v1-custom' }, 'timeout-ms': { type: 'string' },
    'login-timeout-ms': { type: 'string' }, run: { type: 'boolean', default: false }, help: { type: 'boolean' },
  } });
  if (values.help) return { help: true };
  if (!values['resume-root']) throw new Error('--resume-root is required; no new root is created');
  if (!['v1-custom', 'v1b-edited', 'v2-resolved', 'rollback-host-project'].includes(values.revision)) throw new Error('Unsupported revision');
  return { root: path.resolve(values['resume-root']), home: values['codex-home'] && path.resolve(values['codex-home']), binary: values.codex || 'codex', revision: values.revision, run: values.run,
    timeoutMs: milliseconds(values['timeout-ms'], 30000), loginTimeoutMs: milliseconds(values['login-timeout-ms'], 10000) };
}
const psQuote = (s) => `'${s.replaceAll("'", "''")}'`;
function checkDirectory(target) {
  if (!existsSync(target) || !lstatSync(target).isDirectory()) throw new Error(`Existing directory required: ${target}`);
  let cursor = path.resolve(target);
  while (true) {
    if (lstatSync(cursor).isSymbolicLink()) throw new Error(`Symlink directory rejected: ${cursor}`);
    const parent = path.dirname(cursor); if (parent === cursor) break; cursor = parent;
  }
  return realpathSync(target);
}
export function resumeExperiment(options) {
  const root = checkDirectory(options.root);
  const home = checkDirectory(options.home || path.join(root, 'codex-home'));
  const homeRelative = path.relative(root, home);
  if (!homeRelative || homeRelative.startsWith('..') || path.isAbsolute(homeRelative)) throw new Error('CODEX_HOME must be inside the isolated test root');
  const project = checkDirectory(path.join(root, options.revision, ...(options.revision === 'rollback-host-project' ? [] : ['host-project'])));
  verifyCodexArtifact(project);
  const prompt = readFileSync(path.join(root, 'task-prompt.txt'), 'utf8');
  const executable = /\.m?js$/i.test(options.binary) ? process.execPath : options.binary;
  const prefix = executable === process.execPath ? [path.resolve(options.binary)] : [];
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|comspec|pathext|temp|tmp|lang|lc_all|programdata)$/i.test(key)));
  Object.assign(env, { CODEX_HOME: home, HOME: home, USERPROFILE: home, APPDATA: home, LOCALAPPDATA: home });
  const result = spawnSync(executable, [...prefix, 'login', 'status'], { env, encoding: 'utf8', timeout: options.loginTimeoutMs, windowsHide: true });
  // Interpret native status only. Never open auth.json, inspect tokens or persist status output.
  const statusText = `${result.stdout || ''}\n${result.stderr || ''}`;
  const ready = result.status === 0 && /logged in|authenticated/i.test(statusText) && !/not logged|not authenticated/i.test(statusText);
  const login = { ready, status: result.error?.code === 'ETIMEDOUT' ? 'timeout' : ready ? 'ready' : /not logged in/i.test(statusText) ? 'not-logged-in' : 'check-failed', exitCode: result.status, errorCode: result.error?.code ?? null };
  const loginInvocation = [executable, ...prefix, 'login'].map(psQuote).join(' ');
  const report = { checkedAt: new Date().toISOString(), root, codexHome: home, project, revision: options.revision, login,
    loginCommandPowerShell: `$previousCodexHome = $env:CODEX_HOME; try { $env:CODEX_HOME = ${psQuote(home)}; & ${loginInvocation} } finally { $env:CODEX_HOME = $previousCodexHome }`,
    execution: { attempted: false }, conclusion: ready ? 'ready-for-one-bounded-attempt' : 'user-login-or-environment-action-required' };
  const attempts = path.join(root, 'resume-attempts');
  if (existsSync(attempts)) checkDirectory(attempts); else mkdirSync(attempts);
  const attempt = mkdtempSync(path.join(attempts, options.run ? 'run-' : 'preflight-'));
  if (ready && options.run) {
    const args = [...prefix, '--ask-for-approval', 'never', 'exec', '--json', '--ephemeral', '--skip-git-repo-check', '--sandbox', 'read-only', '-C', project, '-'];
    const execution = spawnSync(executable, args, { env, input: prompt, encoding: 'utf8', timeout: options.timeoutMs, maxBuffer: 2 * 1024 * 1024, windowsHide: true });
    writeFileSync(path.join(attempt, 'exec.stdout.jsonl'), execution.stdout || '', { flag: 'wx' });
    writeFileSync(path.join(attempt, 'exec.stderr.txt'), execution.stderr || '', { flag: 'wx' });
    report.execution = { attempted: true, attempts: 1, exitCode: execution.status, signal: execution.signal, errorCode: execution.error?.code ?? null, timeoutMs: options.timeoutMs, acceptanceCertified: false };
    report.conclusion = execution.status === 0 ? 'execution-returned-review-evidence-before-certifying-G3' : 'execution-incomplete-no-retry';
  }
  report.evidenceDirectory = attempt;
  writeFileSync(path.join(attempt, 'report.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
  return report;
}
export function resumeMain(args) {
  const options = parseResumeOptions(args);
  if (options.help) { console.log(usage); return 0; }
  const report = resumeExperiment(options);
  console.log(JSON.stringify(report, null, 2));
  return !report.login.ready ? 2 : report.execution.attempted && report.execution.exitCode !== 0 ? 3 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = resumeMain(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
