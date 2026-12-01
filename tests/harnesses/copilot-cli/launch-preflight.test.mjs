import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { artifactRoot } from '../../../scripts/harnesses/copilot-cli/build.mjs';
import { packageTeam } from '../../../scripts/harnesses/copilot-cli/package.mjs';
import { checkLaunchCandidate } from '../../../scripts/harnesses/copilot-cli/launch.mjs';

mkdirSync(artifactRoot, { recursive: true });
const run = mkdtempSync(resolve(artifactRoot, 'launch-preflight-'));
const project = resolve(run, 'repo');
const cwd = resolve(project, 'packages', 'example');
const copilotHome = resolve(run, 'copilot-home');
mkdirSync(resolve(project, '.git'), { recursive: true });
mkdirSync(cwd, { recursive: true });
mkdirSync(copilotHome);

const pkg = await packageTeam({
  teamDir: 'integrations/copilot-cli/teams/copilot-demo-team',
  binding: { target: 'cli', acceptAdvisoryBoundaries: true },
  version: '0.1.0-preview.1',
});
const context = { cwd, copilotHome };
const launcher = resolve(pkg.root, 'launch.mjs');

function runLauncher(args) {
  return spawnSync(process.execPath, [launcher, ...args], {
    cwd, windowsHide: true, encoding: 'utf8',
    env: { COPILOT_HOME: copilotHome, CREWBEE_COPILOT_EXECUTABLE: resolve(run, 'not-a-real-executable') },
  });
}

test('the packaged --check reports the exact roles and digest for an isolated project', () => {
  assert.match(readFileSync(resolve(pkg.root, 'README.md'), 'utf8'), /launch\.mjs" --check/);
  const check = runLauncher(['--check']);
  assert.equal(check.status, 0, check.stderr);
  assert.deepEqual(JSON.parse(check.stdout), {
    check: 'local-candidate-preflight', plugin: 'crewbee-copilot-demo-team', teamId: 'copilot-demo-team',
    sourceDigest: pkg.sourceDigest, entryAgent: 'copilot-demo-leader',
    agentIds: ['copilot-demo-analyst', 'copilot-demo-explorer', 'copilot-demo-leader', 'copilot-demo-reviewer'],
  });
});

test('a missing profile in the package fails the preflight', () => {
  const role = resolve(pkg.root, 'com.github.copilot', 'agents', 'copilot-demo-reviewer.agent.md');
  renameSync(role, role + '.saved');
  try {
    assert.throws(() => checkLaunchCandidate(pkg.root, context), /role files do not match/);
  } finally {
    renameSync(role + '.saved', role);
  }
});

test('manifest and contract from different candidates fail the preflight', () => {
  const manifestPath = resolve(pkg.root, 'plugin.json');
  renameSync(manifestPath, manifestPath + '.saved');
  try {
    writeFileSync(manifestPath, JSON.stringify({
      $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
      name: 'crewbee-copilot-demo-team',
      extensions: { 'art.crewbee': { teamId: 'copilot-demo-team', sourceDigest: '0'.repeat(64) } },
    }), { flag: 'wx' });
    assert.throws(() => checkLaunchCandidate(pkg.root, context), /do not identify the same candidate/);
  } finally {
    renameSync(manifestPath, manifestPath + '.mismatch');
    renameSync(manifestPath + '.saved', manifestPath);
  }
});

test('user and Git-root project definitions shadow Team roles and block --execute before spawn', () => {
  const userAgents = resolve(copilotHome, 'agents');
  const projectAgents = resolve(project, '.claude', 'agents');
  const nestedAgents = resolve(cwd, '.github', 'agents');
  mkdirSync(userAgents);
  mkdirSync(projectAgents, { recursive: true });
  mkdirSync(nestedAgents, { recursive: true });
  writeFileSync(resolve(userAgents, 'copilot-demo-leader.md'), 'synthetic user role');
  writeFileSync(resolve(projectAgents, 'copilot-demo-reviewer.agent.md'), 'synthetic project role');
  writeFileSync(resolve(nestedAgents, 'copilot-demo-explorer.agent.md'), 'synthetic nested project role');
  const execution = runLauncher(['--execute', 'synthetic task', resolve(run, 'evidence')]);
  assert.equal(execution.status, 1);
  assert.match(execution.stderr, /Local Copilot Agent IDs shadow this plugin/);
  assert.match(execution.stderr, /copilot-demo-leader\.md/);
  assert.match(execution.stderr, /copilot-demo-reviewer\.agent\.md/);
  assert.match(execution.stderr, /copilot-demo-explorer\.agent\.md/);
});
