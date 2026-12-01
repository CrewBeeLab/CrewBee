// Offline supporting evidence only. This never launches or authenticates TRAE.
import { cp, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { output } from './build.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const experiment = await mkdtemp(path.join(root, 'integrations/trae/.artifacts/roundtrip-'));
const fixture = path.join(root, 'integrations/trae/example-team');
const logs = [];
const digest = value => createHash('sha256').update(value).digest('hex');
const relative = value => path.relative(root, value).split(path.sep).join('/');
async function inventory(directory, prefix = '') {
  const result = {};
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) Object.assign(result, await inventory(file, prefix + entry.name + '/'));
    else result[prefix + entry.name] = digest(await readFile(file));
  }
  return result;
}
async function prepare(name, version, roleMarker, ruleMarker) {
  const directory = path.join(experiment, name);
  await cp(fixture, directory, { recursive: true });
  const agent = path.join(directory, 'structure.agent.md');
  const text = await readFile(agent, 'utf8');
  assert.match(text, /  description: /);
  await writeFile(agent, text.replace(/(  description: [^\r\n]*)/, `$1 ${roleMarker}`));
  const policy = path.join(directory, 'team.policy.yaml');
  await writeFile(policy, (await readFile(policy, 'utf8')) + `\n  - ${ruleMarker}\n`);
  const manifest = path.join(directory, 'team.manifest.yaml');
  await writeFile(manifest, (await readFile(manifest, 'utf8')).replace('version: 1.0.0', `version: ${version}`)
    + '\n# Preserve this authored comment verbatim.\nx_user_extension:\n  note: CB-TRAE-UNKNOWN-KEEP\n');
  return directory;
}
function exportTeam(source, target, expectedExit = 0) {
  const args = [path.join(output, 'cli.cjs'), '--team', source, '--out', target,
    '--mode', 'native', '--acknowledge-owner-policy'];
  const result = spawnSync(process.execPath, args, { cwd: experiment, encoding: 'utf8' });
  assert.ifError(result.error);
  logs.push({ command: ['node', ...args.map(arg => path.isAbsolute(arg) ? relative(arg) : arg)],
    exitCode: result.status, stderr: result.stderr.trim(),
    stdout: result.stdout.trim() ? { ...JSON.parse(result.stdout), destination: relative(target) } : null });
  assert.equal(result.status, expectedExit, result.stderr);
}
async function checkMarkers(directory, role, rule, version) {
  const manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
  assert.equal(manifest.teamVersion, version);
  assert.equal(manifest.runtimeVerified, false);
  assert.equal(manifest.members.length, 3);
  for (const member of manifest.members) {
    const text = await readFile(path.join(directory, member.file), 'utf8');
    assert.ok(text.includes(rule));
    if (member.sourceId === 'structure') assert.ok(text.includes(role));
  }
  assert.ok((await readFile(path.join(directory, 'start.md'), 'utf8')).includes(rule));
  return manifest;
}

const originalFixture = await inventory(fixture);
const v1 = await prepare('source-v1-custom', '1.0.0', 'CB-TRAE-ROLE-V1-CUSTOM', 'CB-TRAE-RULE-V1-CUSTOM');
const v2 = await prepare('source-v2-default', '2.0.0', 'CB-TRAE-ROLE-V2-DEFAULT', 'CB-TRAE-RULE-V2-DEFAULT');
const originals = { v1: await inventory(v1), v2: await inventory(v2) };
const stage1 = path.join(experiment, 'candidate-v1');
exportTeam(v1, stage1);
const first = await checkMarkers(stage1, 'CB-TRAE-ROLE-V1-CUSTOM', 'CB-TRAE-RULE-V1-CUSTOM', '1.0.0');
const before = await inventory(stage1);
// A conflicting v2 upgrade is refused; there is no fabricated merge/install operation.
exportTeam(v2, stage1, 1);
assert.deepEqual(await inventory(stage1), before);
const stage2 = path.join(experiment, 'candidate-v2');
exportTeam(v2, stage2);
const second = await checkMarkers(stage2, 'CB-TRAE-ROLE-V2-DEFAULT', 'CB-TRAE-RULE-V2-DEFAULT', '2.0.0');
assert.notEqual(first.sourceDigest, second.sourceDigest);
assert.deepEqual(first.members, second.members);
const rollback = path.join(experiment, 'rollback-candidate-v1');
exportTeam(v1, rollback);
assert.deepEqual(await inventory(rollback), before);
assert.deepEqual(await inventory(v1), originals.v1);
assert.deepEqual(await inventory(v2), originals.v2);
assert.deepEqual(await inventory(fixture), originalFixture);
const snapshot = JSON.parse(await readFile(path.join(stage1, 'team.snapshot.json'), 'utf8'));
const result = {
  date: '2026-11-28', platform: process.platform, node: process.version,
  kind: 'offline-supporting-experiment', artifactDirectory: relative(experiment),
  actualHostLoaded: false, runtimeVerified: false,
  checks: { roleAndTeamRuleMarkersProjected: true, threeMembersPresent: true,
    v2ChangesProjected: true, existingCandidateOverwriteRefused: true,
    rejectedUpgradePreservedCandidateBytes: true, reexportV1ByteIdentical: true,
    authoredSourcesAndUnknownFieldAndCommentsUnchanged: true, repositoryFixtureUnchanged: true },
  limitations: { hostNotExercised: true, noHostReloadOrRollback: true, noMergeImplemented: true,
    unknownManifestFieldInSnapshot: Object.hasOwn(snapshot.manifest, 'x_user_extension'),
    authoredCommentInSnapshot: JSON.stringify(snapshot).includes('Preserve this authored comment verbatim.'),
    snapshotIsNotLosslessSourceArchive: true },
  sourceDigests: { v1: first.sourceDigest, v2: second.sourceDigest },
  sourceFileHashes: originals, commands: logs,
};
await writeFile(path.join(experiment, 'result.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result, null, 2));
