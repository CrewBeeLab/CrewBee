import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { artifactRoot } from '../../../scripts/harnesses/codebuddy-code/build.mjs';
import { previewTag, sha256, verifyDraftAssets } from '../../../scripts/harnesses/codebuddy-code/candidate-integrity.mjs';
import {
  createCnbPatch, expectedOwnerFiles, marketplaceEntry, validateArchiveListing, validateOwnerHooks, validateOwnerManifest,
} from '../../../scripts/harnesses/codebuddy-code/marketplace.mjs';

const config = JSON.parse(await readFile(new URL('../../../integrations/codebuddy-code/publishing.json', import.meta.url), 'utf8'));
const manifest = { name: 'crewbee-buddy-review-team', description: 'A read-only review Team.', version: '0.1.0-preview.5',
  author: { name: config.publisher.name }, license: 'MIT', repository: config.publisher.repository, homepage: config.publisher.homepage };
const leader = `${manifest.name}:buddy-review-leader`;
const contract = { pluginName: manifest.name, teamId: 'buddy-review-team', adapterVersion: manifest.version, mode: 'owner',
  leader, agents: { [leader]: {} } };

test('marketplace Owner schema blocks extra capabilities, unsafe names and root release tags', () => {
  validateOwnerManifest(manifest, contract, config.publisher);
  assert.equal(previewTag(manifest.version), 'codebuddy-code-v0.1.0-preview.5');
  assert.throws(() => previewTag('v0.1.0'), /independent/);
  assert.throws(() => previewTag('0.1.0-preview.05'), /independent/);
  assert.throws(() => validateOwnerManifest({ ...manifest, settings: { agent: 'review' } }, contract, config.publisher), /Unexpected manifest/);
  assert.throws(() => validateOwnerManifest({ ...manifest, author: { name: 'other' } }, contract, config.publisher), /Publisher/);
  assert.throws(() => expectedOwnerFiles({ ...contract, mode: 'direct-preview' }), /Owner mode/);
  assert.throws(() => expectedOwnerFiles({ ...contract, agents: { [leader]: {}, [`${manifest.name}:../unrelated`]: {} } }), /role identity/);
  assert.throws(() => validateOwnerHooks({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'bad-command' }] }] } }), /permission surface/);
});

test('allowlist rejects extra and duplicated archive members and symlink entries', () => {
  const expected = expectedOwnerFiles(contract);
  const entries = expected.map(file => `${manifest.name}/${file}`);
  const types = entries.map(() => '-');
  validateArchiveListing(entries, types, manifest.name, expected);
  assert.throws(() => validateArchiveListing([...entries, `${manifest.name}/.env`], types, manifest.name, expected), /Owner allowlist/);
  assert.throws(() => validateArchiveListing([...entries, entries[0]], types, manifest.name, expected), /Owner allowlist/);
  assert.throws(() => validateArchiveListing(entries, ['l', ...types.slice(1)], manifest.name, expected), /regular files/);
});

async function scratch(prefix) {
  await mkdir(artifactRoot, { recursive: true });
  return mkdtemp(path.join(artifactRoot, prefix));
}

test('CNB patch applies to a matching index and preserves all other entries and metadata', async () => {
  const upstream = { name: config.cnb.name, owner: { name: 'CodeBuddy' },
    plugins: [{ name: 'existing', description: 'Existing', source: './plugins/existing' }] };
  const entry = marketplaceEntry(manifest, config.cnb.pluginDirectory);
  const raw = JSON.stringify(upstream, null, 2) + '\n';
  const patch = createCnbPatch(raw, entry, config.cnb);
  const dir = await scratch('catalog-test-');
  const git = args => {
    const p = spawnSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true });
    assert.equal(p.status, 0, p.stderr || p.error?.message);
  };
  git(['init', '--quiet']);
  const index = path.join(dir, config.cnb.manifest);
  await mkdir(path.dirname(index));
  await writeFile(index, raw);
  await writeFile(path.join(dir, 'entry.patch'), patch);
  git(['apply', '--check', 'entry.patch']);
  git(['apply', 'entry.patch']);
  assert.deepEqual(JSON.parse(await readFile(index, 'utf8')), { ...upstream, plugins: [entry, ...upstream.plugins] });
  assert.throws(() => createCnbPatch(raw, { ...entry, name: 'existing' }, config.cnb), /already exists/);
  assert.throws(() => createCnbPatch(raw, { ...entry, source: './plugins/existing' }, config.cnb), /already exists/);
  assert.throws(() => createCnbPatch(JSON.stringify(upstream), entry, config.cnb), /minimal patch/);
  assert.throws(() => createCnbPatch(raw.replace(config.cnb.name, 'another-market'), entry, config.cnb), /identity/);
});

test('draft assets reject a modified archive, mismatched checksum, and extra files', async () => {
  const dir = await scratch('draft-assets-test-');
  const tag = previewTag(manifest.version);
  const archiveName = `${manifest.name}-${manifest.version}.tar.gz`;
  const bytes = 'verified archive byte fixture';
  const digest = sha256(bytes);
  const archive = path.join(dir, archiveName);
  const sums = path.join(dir, 'SHA256SUMS');
  await writeFile(archive, bytes);
  await writeFile(sums, `${digest}  ${archiveName}\n`);
  await writeFile(path.join(dir, 'release-notes.md'), 'Preview');
  await writeFile(path.join(dir, 'release-receipt.json'), '{}');
  await verifyDraftAssets(dir, { tag, archiveName, digest });
  await assert.rejects(verifyDraftAssets(dir, { tag: `v${manifest.version}`, archiveName, digest }), /tag namespace/);
  await assert.rejects(verifyDraftAssets(dir, { tag, archiveName, digest: '0'.repeat(64) }), /receipt mismatch/);
  await writeFile(archive, 'tampered archive');
  await assert.rejects(verifyDraftAssets(dir, { tag, archiveName, digest }), /archive digest mismatch/);
  await writeFile(path.join(dir, 'unexpected.txt'), 'not an explicit upload');
  await assert.rejects(verifyDraftAssets(dir, { tag, archiveName, digest }), /Unexpected files/);
});
