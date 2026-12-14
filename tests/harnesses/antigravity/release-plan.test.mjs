import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createArtifactDirectory, root } from '../../../scripts/harnesses/antigravity/build.mjs';
import { validateLogo, validateManifest } from '../../../scripts/harnesses/antigravity/manifest.mjs';
import { prepareRelease } from '../../../scripts/harnesses/antigravity/release-plan.mjs';
import { checkHost } from '../../../scripts/harnesses/antigravity/host-check.mjs';
import { verifyArchive, verifyPackage } from '../../../scripts/harnesses/antigravity/verify-package.mjs';

const team = path.join(root, 'integrations/antigravity/example-teams/audit-team');
const tag = 'harness-antigravity/v0.1.0';
const exampleMetadata = {
  publisher: 'Example Publisher', submitterEmail: 'submitter@example.com',
  organizationName: 'Example Organization', organizationDomain: 'example.com',
  technicalContact: 'Example Contact', technicalEmail: 'test-contact@example.com',
  support: 'https://example.com/support', documentationUrl: 'https://example.com/docs',
  repositoryUrl: 'https://github.com/example/antigravity-plugin',
};
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const launch = (file, args = [], env = process.env) => spawnSync(process.execPath,
  [path.join(root, 'scripts/harnesses/antigravity', file), ...args],
  { env, cwd: root, encoding: 'utf8', windowsHide: true });

test('missing publisher information emits a blocked dossier and a verified logo preview', async () => {
  const run = launch('release-plan.mjs', ['--team', team, '--tag', tag, '--require-metadata']);
  assert.equal(run.status, 2, run.stderr);
  const plan = JSON.parse(run.stdout);
  assert.equal(plan.marketplace.status, 'blocked');
  assert.equal(plan.distribution.status, 'prepared');
  assert.equal(plan.remoteWrites, false);
  assert.ok(plan.marketplace.blockers.some(issue => issue.field === 'publisher'));
  assert.equal((await readJson(plan.dossierPath)).manifest.author, undefined);
  assert.equal((await verifyPackage(plan.package.pluginDirectory)).files, 11);
  const verified = launch('verify-package.mjs', [plan.package.pluginDirectory, plan.package.archive]);
  assert.equal(verified.status, 0, verified.stderr);
  assert.equal(JSON.parse(verified.stdout).archiveSha256, plan.package.sha256);
  await assert.rejects(verifyArchive(plan.package.pluginDirectory, plan.package.archive, '0'.repeat(64)), /Archive SHA-256 mismatch/);
});

test('complete fixture metadata supplies only public manifest fields', async () => {
  const plan = await prepareRelease({ team, tag, input: exampleMetadata });
  assert.equal(plan.marketplace.metadataStatus, 'prepared');
  assert.deepEqual(plan.marketplace.blockers.map(issue => issue.code), ['NATIVE_RUNTIME_UNVERIFIED', 'LOGO_DISPLAY_REVIEW']);
  const manifest = await readJson(path.join(plan.package.pluginDirectory, 'plugin.json'));
  const dossier = await readJson(plan.dossierPath);
  assert.equal(manifest.author, exampleMetadata.publisher);
  assert.equal(dossier.fields.technicalEmail, exampleMetadata.technicalEmail);
  assert.equal(manifest.homepage, exampleMetadata.documentationUrl);
  assert.equal(manifest.repository, exampleMetadata.repositoryUrl);
  for (const file of ['plugin.json', 'README.md', 'crewbee/projection.json', 'crewbee/team.json']) {
    const content = await readFile(path.join(plan.package.pluginDirectory, file), 'utf8');
    assert.ok(!content.includes(exampleMetadata.technicalEmail));
    assert.ok(!content.includes(exampleMetadata.submitterEmail));
  }
  assert.ok(!JSON.stringify(plan).includes(exampleMetadata.technicalEmail));
  assert.throws(() => validateManifest({ ...manifest, unrecognized: true }), /manifest keys/);
  assert.throws(() => validateManifest({ ...manifest, logo: '../logo.png' }), /logo path/);
  assert.throws(() => validateLogo(Buffer.from('not a logo')), /must be a PNG/);
  assert.deepEqual(validateLogo(await readFile(path.join(plan.package.pluginDirectory, manifest.logo))), { width: 1024, height: 1024 });
});

test('preflight rejects root, invalid and mismatched version tags', async () => {
  for (const badTag of ['v0.1.0', 'harness-other/v0.1.0', 'harness-antigravity/v00.1.0', 'harness-antigravity/v0.1.0-rc.01']) {
    await assert.rejects(prepareRelease({ team, tag: badTag }), /harness-antigravity/);
  }
  await assert.rejects(prepareRelease({ team, tag: 'harness-antigravity/v0.1.1' }), /match team.manifest.yaml version/);
});

test('unrecognized and invalid form fields are reported without copying their values', async () => {
  const invalid = 'https://example.com/support?private=private-fixture-value';
  const plan = await prepareRelease({ team, tag, input: { ...exampleMetadata, support: invalid, extra: 'unrecognized-fixture-value' } });
  assert.equal(plan.marketplace.metadataStatus, 'blocked');
  assert.ok(plan.marketplace.blockers.some(issue => issue.code === 'INVALID_METADATA' && issue.field === 'support'));
  assert.ok(plan.marketplace.blockers.some(issue => issue.code === 'UNKNOWN_METADATA_FIELDS'));
  const dossier = await readFile(plan.dossierPath, 'utf8');
  assert.ok(!dossier.includes('private-fixture-value') && !dossier.includes('unrecognized-fixture-value'));
});

test('CI stager exports exactly the archive and digest', async () => {
  const temp = await createArtifactDirectory('stage-test-');
  const completed = launch('stage-preview.mjs', [], { ...process.env, RUNNER_TEMP: temp });
  assert.equal(completed.status, 0, completed.stderr);
  const staging = JSON.parse(completed.stdout);
  assert.deepEqual((await readdir(staging.artifactDirectory)).sort(), ['crewbee-audit-team.tgz', 'crewbee-audit-team.tgz.sha256']);
  const sidecar = await readFile(path.join(staging.artifactDirectory, 'crewbee-audit-team.tgz.sha256'), 'utf8');
  assert.equal(sidecar.trim(), `${staging.sha256}  crewbee-audit-team.tgz`);
});


test('native preflight rejects a different executable version before validation', () => {
  assert.throws(() => checkHost(team, true, { executable: process.execPath, expectedVersion: '1.5.20' }), /Expected agy 1\.5\.20/);
});
