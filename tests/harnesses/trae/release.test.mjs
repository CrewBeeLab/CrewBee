import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { link, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  archiveName, archiveRoot, jsonText, packageFiles, packageMetadata, readConfig, releaseIdentity, run, sha256, verification,
} from '../../../scripts/harnesses/trae/release-contract.mjs';
import { createReleasePlan, writeReviewMaterials } from '../../../scripts/harnesses/trae/release-plan.mjs';
import { inventory, verifyCandidate } from '../../../scripts/harnesses/trae/verify-archive.mjs';

const commit = 'a'.repeat(40);
const build = { platform: 'win32', arch: 'x64', node: 'v22.19.0' };
const planScript = fileURLToPath(new URL('../../../scripts/harnesses/trae/release-plan.mjs', import.meta.url));

async function scratch(t) {
  const base = await mkdtemp(path.join(tmpdir(), 'crewbee-trae-test-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  return base;
}

async function candidate(t, { dirty = false, extra = false, duplicate = false, malformedManifest = false, changedPayload = false, hardlink = false } = {}) {
  const config = await readConfig();
  const identity = releaseIdentity(config, { commit, dirty }, build);
  const base = await scratch(t);
  const stage = path.join(base, archiveRoot);
  const directory = path.join(base, 'delivery');
  await mkdir(directory);
  for (const file of packageFiles) {
    const target = path.join(stage, file);
    await mkdir(path.dirname(target), { recursive: true });
    if (hardlink && file === 'cli.cjs') await link(path.join(stage, 'adapter.cjs'), target);
    else await writeFile(target, 'synthetic package fixture');
  }
  await writeFile(path.join(stage, 'RELEASE.json'), jsonText(malformedManifest ? { ...identity, runtimeVerified: true } : identity));
  await writeFile(path.join(stage, 'package.json'), jsonText(packageMetadata(config.version)));
  await writeFile(path.join(stage, 'BUILD.json'),
    jsonText({ adapter: 'trae', format: 'commonjs', node: '>=20', runtimeVerified: false }));
  await writeFile(path.join(stage, 'checksums.json'), jsonText(await inventory(stage)));
  if (extra) await writeFile(path.join(stage, 'unexpected.txt'), 'extra');
  if (changedPayload) await writeFile(path.join(stage, 'README.md'), 'modified after checksumming');
  const name = archiveName(config);
  const archive = path.join(directory, name);
  const entries = duplicate ? [archiveRoot, `${archiveRoot}/README.md`] : [archiveRoot];
  run('tar', ['--format', 'ustar', '-czf', archive, '-C', base, ...entries]);
  const digest = sha256(await readFile(archive));
  await writeFile(archive + '.sha256', `${digest}  ${name}\n`);
  await writeFile(path.join(directory, 'verification.json'), jsonText(verification(identity, name, digest)));
  return { config, identity, directory, archive, base };
}

test('prerelease plan binds the verified archive, tag and source, then writes review materials locally', async t => {
  const { config, identity, directory, base } = await candidate(t);
  const verified = await verifyCandidate(directory, config);
  assert.deepEqual(verified.identity, identity);
  const plan = await createReleasePlan(config, { candidate: directory, commit });
  assert.equal(plan.status, 'ready-for-review');
  assert.equal(plan.releaseAuthorized, false);
  assert.equal(plan.runtimeVerified, false);
  assert.equal(plan.tag, `trae-v${config.version}`);
  assert.deepEqual(plan.attachments, [archiveName(config), archiveName(config) + '.sha256', 'verification.json']);
  const review = path.join(base, 'review');
  await writeReviewMaterials(review, plan);
  assert.deepEqual(JSON.parse(await readFile(path.join(review, 'release-plan.json'), 'utf8')), plan);
  assert.match(await readFile(path.join(review, 'release-notes.md'), 'utf8'), new RegExp(plan.candidate.sha256));
  await assert.rejects(writeReviewMaterials(review, plan), { code: 'EEXIST' });
});

test('plans report unavailable marketplace, missing materials, wrong tags, wrong commits and dirty packages', async t => {
  const { config, directory } = await candidate(t, { dirty: true });
  const plan = await createReleasePlan(config, {
    target: 'trae-marketplace', tag: 'v0.2.0', commit: 'b'.repeat(40), candidate: directory,
  });
  assert.equal(plan.status, 'blocked');
  for (const code of ['public-submission-contract-unverified', 'tag-mismatch', 'source-mismatch', 'source-dirty']) {
    assert(plan.blocked.some(item => item.code === code));
  }
  const child = spawnSync(process.execPath, [planScript, '--channel', 'trae-marketplace', '--commit', commit],
    { encoding: 'utf8', windowsHide: true });
  assert.equal(child.status, 2);
  assert(JSON.parse(child.stdout).blocked.some(item => item.code === 'candidate-missing'));
});

test('verifier rejects tampering despite valid filenames', async t => {
  const { config, directory, archive } = await candidate(t);
  await writeFile(archive, 'tampered');
  await assert.rejects(verifyCandidate(directory, config), /SHA-256 sidecar mismatch/);
  const plan = await createReleasePlan(config, { candidate: directory, commit });
  assert.equal(plan.status, 'blocked');
  assert(plan.blocked.some(item => item.code === 'candidate-invalid'));
});

for (const [flag, message] of [
  ['extra', /exact whitelist/], ['duplicate', /exact whitelist/], ['malformedManifest', /release manifest/],
  ['changedPayload', /file checksums differ/], ['hardlink', /tar entry type/],
]) {
  test(`verifier rejects the ${flag} archive even with matching outer hashes`, async t => {
    const { config, directory } = await candidate(t, { [flag]: true });
    await assert.rejects(verifyCandidate(directory, config), message);
  });
}
