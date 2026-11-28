import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseResumeOptions, resumeExperiment } from '../../../scripts/harnesses/codex/resume-experiment.mjs';

const artifacts = fileURLToPath(new URL('../../../integrations/codex/.artifacts/resume-tests/', import.meta.url));
mkdirSync(artifacts, { recursive: true });
function fixture({ loggedIn = false, loginHang = false, modelHang = false } = {}) {
  const root = mkdtempSync(path.join(artifacts, 'case-'));
  const home = path.join(root, 'codex-home'); mkdirSync(home);
  writeFileSync(path.join(home, 'config.toml'), '# retain existing isolated config\n');
  const project = path.join(root, 'v1-custom/host-project'); mkdirSync(project, { recursive: true });
  writeFileSync(path.join(project, 'fixture.txt'), 'role fixture');
  writeFileSync(path.join(project, 'crewbee-codex-receipt.json'), JSON.stringify({ schemaVersion: 1, teamId: 'fixture', files: { 'fixture.txt': createHash('sha256').update('role fixture').digest('hex') } }));
  writeFileSync(path.join(root, 'task-prompt.txt'), 'fixture prompt; no real model');
  const binary = path.join(root, 'fake-codex.mjs');
  writeFileSync(binary, `import fs from 'node:fs'; import path from 'node:path';
const args=process.argv.slice(2);
fs.appendFileSync(path.join(process.env.CODEX_HOME,'calls.jsonl'),JSON.stringify(args)+'\\n');
if(args[0]==='login' && args[1]==='status') {
  if(${loginHang}) setInterval(()=>{},1000);
  else { console.error(${JSON.stringify(loggedIn ? 'Logged in using ChatGPT\nSTATUS_OUTPUT_MUST_NOT_BE_PERSISTED' : 'Not logged in')}); process.exitCode=${loggedIn ? 0 : 1}; }
} else if(args.includes('exec')) {
  if(${modelHang}) setInterval(()=>{},1000);
  else { console.log(JSON.stringify({type:'turn.completed'})); }
} else { process.exitCode=42; }
`);
  const options = parseResumeOptions(['--resume-root', root, '--codex', binary]);
  const calls = () => readFileSync(path.join(home, 'calls.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  return { root, home, project, options, calls };
}

test('parameters reject missing root, unknown flags/revision and out-of-bounds timeouts', () => {
  assert.throws(() => parseResumeOptions([]), /resume-root/);
  assert.throws(() => parseResumeOptions(['--resume-root', '.', '--unknown']), /Unknown option/);
  assert.throws(() => parseResumeOptions(['--resume-root', '.', '--revision', '../escape']), /revision/);
  for (const value of ['0', '-1', '999', '60001', 'NaN', '1.5']) assert.throws(() => parseResumeOptions(['--resume-root', '.', '--timeout-ms', value]));
  assert.equal(parseResumeOptions(['--resume-root', '.', '--timeout-ms', '1000']).timeoutMs, 1000);
  assert.equal(parseResumeOptions(['--resume-root', '.']).run, false);
});

test('unauthenticated --run never runs login flow or model and reuses existing root/config', () => {
  const f = fixture();
  const report = resumeExperiment({ ...f.options, run: true });
  assert.equal(report.login.status, 'not-logged-in');
  assert.equal(report.execution.attempted, false);
  assert.deepEqual(f.calls(), [['login', 'status']]);
  assert.equal(report.codexHome, f.home);
  assert.ok(report.loginCommandPowerShell.includes(f.home));
  assert.ok(report.loginCommandPowerShell.includes('finally'));
  assert.equal(readFileSync(path.join(f.home, 'config.toml'), 'utf8'), '# retain existing isolated config\n');
});

test('ready preflight does not execute model and does not persist raw login output', () => {
  const f = fixture({ loggedIn: true });
  const report = resumeExperiment(f.options);
  assert.equal(report.login.ready, true);
  assert.equal(report.execution.attempted, false);
  assert.deepEqual(f.calls(), [['login', 'status']]);
  assert.ok(!readFileSync(path.join(report.evidenceDirectory, 'report.json'), 'utf8').includes('STATUS_OUTPUT_MUST_NOT_BE_PERSISTED'));
});

test('ready --run executes once with read-only, bounded timeout, and separate evidence', () => {
  const f = fixture({ loggedIn: true });
  const first = resumeExperiment(f.options);
  const second = resumeExperiment({ ...f.options, run: true, timeoutMs: 1000 });
  assert.notEqual(first.evidenceDirectory, second.evidenceDirectory);
  assert.equal(second.execution.attempts, 1);
  assert.equal(second.execution.exitCode, 0);
  assert.equal(second.execution.acceptanceCertified, false);
  const executions = f.calls().filter((args) => args.includes('exec'));
  assert.equal(executions.length, 1);
  assert.ok(executions[0].includes('read-only'));
  assert.ok(executions[0].includes(f.project));
});

test('login timeout blocks model and returns timeout status', () => {
  const f = fixture({ loginHang: true });
  const report = resumeExperiment({ ...f.options, run: true, loginTimeoutMs: 1000 });
  assert.equal(report.login.status, 'timeout');
  assert.equal(report.execution.attempted, false);
  assert.deepEqual(f.calls(), [['login', 'status']]);
});

test('model timeout is bounded, recorded, and never retried', () => {
  const f = fixture({ loggedIn: true, modelHang: true });
  const report = resumeExperiment({ ...f.options, run: true, timeoutMs: 1000 });
  assert.equal(report.execution.errorCode, 'ETIMEDOUT');
  assert.equal(report.conclusion, 'execution-incomplete-no-retry');
  assert.equal(f.calls().filter((args) => args.includes('exec')).length, 1);
});

test('reject external CODEX_HOME and drift before any native command', () => {
  const f = fixture();
  assert.throws(() => resumeExperiment({ ...f.options, home: artifacts }), /inside/);
  writeFileSync(path.join(f.project, 'fixture.txt'), 'changed by user');
  assert.throws(() => resumeExperiment(f.options), /Artifact drift/);
});
