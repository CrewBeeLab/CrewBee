import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  archiveFiles, digest as sha256Of, inspectArchive, readCandidate, validateManifest,
} from '../../../scripts/harnesses/deepseek-harness/release-asset.mjs';
import {
  checkRegistry, planRelease, writeMaterials,
} from '../../../scripts/harnesses/deepseek-harness/release-plan.mjs';

const manifest = JSON.parse(readFileSync(new URL('../../../integrations/deepseek-harness/package.json', import.meta.url)));
const commit = 'a'.repeat(40);
const filename = validateManifest(manifest);
const bytes = Buffer.from('mock registry archive bytes');
const digest = 'b'.repeat(64);
const basic = {
  manifest, filename, size: bytes.length, sha256: sha256Of(bytes),
  integrity: 'fixture integrity', provenance: { event: 'push', ref: 'refs/heads/main', commit }, native: {},
};

function setup(extra) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'crewbee-dsh-release-'));
  const src = path.join(root, 'package');
  mkdirSync(src);
  for (const dir of ['template-team', 'team-source']) mkdirSync(path.join(src, dir));
  const list = [...archiveFiles(), ...(extra ? [extra] : [])];
  for (const file of list) writeFileSync(path.join(src, file), 'fixture');
  const roles = ['executor', 'leader', 'researcher', 'reviewer'].map(name => {
    const id = 'research-preview-' + name;
    return { id, preset: 'crewbee-' + digest.slice(0, 16) + '-' + id, tools: ['read', 'glob', 'grep'],
      description: 'Fixture', prompt: 'Read the supplied files' };
  });
  const plan = { format: 1, hostCommit: commit, teamId: 'research-preview-team', digest,
    communication: 'owner', leader: 'research-preview-leader', roles };
  const patch = [{ insert: roles.map(role => ({
    id: 'preset-' + role.preset, name: '@deepseek-ai/dsh-agent-preset',
    config: { id: role.preset, name: 'research-preview-team · ' + role.id, description: role.description, plugins: [
      { name: '@deepseek-ai/dsh-tool-fs', config: { read: true, readImage: false, write: false, edit: false, applyPatch: false } },
      { name: '@deepseek-ai/dsh-tool-fs-search', config: { sampleOverCapGlobResults: false } },
      { name: manifest.name, config: { plan, roleId: role.id } },
    ] },
  })) }];
  writeFileSync(path.join(src, 'package.json'), JSON.stringify(manifest));
  writeFileSync(path.join(src, 'plan.json'), JSON.stringify(plan));
  writeFileSync(path.join(src, 'cordis.patch.yml'), JSON.stringify(patch));
  writeFileSync(path.join(src, 'LICENSE'), 'Permission is hereby granted');
  writeFileSync(path.join(src, 'THIRD-PARTY-NOTICES.md'), 'Bundled dependency: yaml');
  const file = path.join(root, filename);
  execFileSync('tar', ['-czf', file, '-C', root, ...list.map(name => 'package/' + name)], { windowsHide: true });
  return { root, file };
}

test('release archives bind the verified bytes to the source and reject a forged receipt', () => {
  const { root, file } = setup();
  const archive = inspectArchive(file);
  const { sha256, integrity, size } = archive;
  writeFileSync(path.join(root, 'verification.json'), JSON.stringify({ filename, filesVerified: archiveFiles().length,
    size, integrity, tarballSha256: sha256, sameDigest: digest, allFilesMatchBuild: true, unpackedInitProjectPassed: true }));
  const provenanceFile = path.join(root, 'build-provenance.json');
  const provenance = { repository: manifest.repository.url, commit, tree: commit, dirty: false,
    archiveSha256: sha256, ref: 'refs/heads/main', event: 'push' };
  writeFileSync(provenanceFile, JSON.stringify(provenance));
  const candidate = readCandidate(root, commit);
  const plan = planRelease(candidate);
  assert.ok(plan.blocked.some(row => row.code === 'NATIVE_VERIFICATION_MISSING'));
  assert.ok(plan.blocked.some(row => row.code === 'REGISTRY_UNCONFIRMED'));
  assert.equal(plan.githubTag, 'deepseek-harness-v' + manifest.version);
  assert.equal(plan.npmDistTag, 'preview');
  const out = path.join(root, 'materials');
  writeMaterials(out, candidate, plan);
  assert.deepEqual(readFileSync(path.join(out, filename)), readFileSync(file));
  assert.doesNotMatch(readFileSync(path.join(out, 'release-plan.json'), 'utf8'), /fixtures?\\|[A-Z]:\\/);
  assert.throws(() => writeMaterials(out, candidate, plan), /EEXIST/);
  assert.throws(() => readCandidate(root, 'c'.repeat(40)), /Unexpected source commit/);
  writeFileSync(provenanceFile, JSON.stringify({ ...provenance, archiveSha256: '0'.repeat(64) }));
  assert.throws(() => readCandidate(root, commit), /Provenance archive SHA256 mismatch/);
});

test('unexpected archive files and unsafe publishing metadata are rejected', () => {
  assert.throws(() => inspectArchive(setup('.env').file), /Unexpected tarball inventory/);
  assert.throws(() => validateManifest({ ...manifest, scripts: { postinstall: 'node extra.mjs' } }), /package scripts/);
  assert.throws(() => validateManifest({ ...manifest, optionalDependencies: { extra: '*' } }), /runtime dependency/);
  assert.throws(() => validateManifest({ ...manifest, publishConfig: { access: 'public', tag: 'latest' } }));
  assert.throws(() => validateManifest({ ...manifest, version: '0.2.0' }), /independent/);
});

test('registry discovery requires exact bytes and the preview tag', async () => {
  const candidate = basic;
  const version = manifest.version;
  const tarball = 'https://registry.npmjs.org/' + manifest.name + '/-/' + filename;
  const packument = { name: manifest.name, versions: { [version]: { ...manifest,
    dist: { integrity: candidate.integrity, tarball } } }, time: { [version]: '2026-12-03T00:00:00Z' },
    'dist-tags': { preview: version } };
  const registry = await checkRegistry(candidate, async url => url === tarball ? new Response(bytes) : Response.json(packument));
  assert.equal(registry.state, 'published-match');
  assert.equal(planRelease(candidate, registry).discover.ready, true);
  assert.equal(planRelease({ ...candidate, native: null }, registry).discover.ready, false);
  const dirty = { ...candidate, provenance: { ...candidate.provenance, dirty: true } };
  assert.equal(planRelease(dirty, registry).discover.ready, false);
  assert.equal(planRelease(candidate, { ...registry, previewMatches: false }).discover.ready, false);
  const conflict = await checkRegistry(candidate, async url => url === tarball ? new Response('different') : Response.json(packument));
  assert.equal(conflict.state, 'version-conflict');
  assert.equal(planRelease(candidate, conflict).discover.ready, false);
  assert.deepEqual(await checkRegistry(candidate, async () => new Response(null, { status: 404 })), { state: 'package-not-visible' });
  const pr = { ...candidate, provenance: { event: 'pull_request', ref: 'refs/pull/24/merge' } };
  assert.ok(planRelease(pr, { state: 'package-not-visible' }).blocked.some(row => row.code === 'SOURCE_NOT_MAIN_PUSH'));
});
