import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const PACKAGE = 'crewbee-deepseek-harness';
export const REPOSITORY = 'https://github.com/CrewBeeLab/CrewBee';
export const HOST = '0.2.3-alpha.3';
export const TAG = 'preview';
export const REGISTRY = 'https://registry.npmjs.org';
export const COMMIT = /^[a-f0-9]{40}$/;
const SHA256 = /^[a-f0-9]{64}$/;
const VERSION = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)-preview\.[1-9][0-9]*$/;
const ROOT_FILES = ['LICENSE', 'README.md', 'THIRD-PARTY-NOTICES.md', 'adapter.mjs', 'cli.mjs',
  'cordis.patch.yml', 'mount.mjs', 'package.json', 'plan.json', 'plugin.mjs'];
const TEAM_FILES = ['TEAM.md', 'team.manifest.yaml', 'team.policy.yaml'];
const TEAM_DIRS = ['team-source', 'template-team'];
const ROLES = ['executor', 'leader', 'researcher', 'reviewer'];
const ARCHIVE_FILES = [
  ...ROOT_FILES,
  ...TEAM_DIRS.flatMap(dir => [...TEAM_FILES, ...(dir === 'team-source' ? ROLES : ROLES.slice(0, 3))
    .map(role => role + '.agent.md')].map(file => dir + '/' + file)),
].sort();

export const digest = value => createHash('sha256').update(value).digest('hex');
export function archiveFiles() { return [...ARCHIVE_FILES]; }
export function readJSON(file) {
  assert.ok(lstatSync(file).isFile(), 'Expected a regular file: ' + path.basename(file));
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function validateManifest(manifest) {
  assert.equal(manifest.name, PACKAGE);
  assert.match(manifest.version, VERSION, 'Expected independent X.Y.Z-preview.N version');
  assert.equal(manifest.type, 'module');
  assert.equal(manifest.license, 'MIT');
  assert.equal(manifest.private, undefined);
  assert.equal(manifest.scripts, undefined, 'The distribution must not run package scripts');
  for (const field of ['dependencies', 'optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
    assert.equal(manifest[field], undefined, 'Unexpected runtime dependency field: ' + field);
  }
  assert.deepEqual(manifest.exports, { '.': './plugin.mjs', './adapter': './adapter.mjs' });
  assert.deepEqual(manifest.bin, { 'crewbee-dsh': './cli.mjs' });
  assert.deepEqual(manifest.repository, { type: 'git', url: REPOSITORY, directory: 'integrations/deepseek-harness' });
  assert.equal(manifest.homepage, REPOSITORY + '/tree/main/integrations/deepseek-harness');
  assert.equal(manifest.bugs, REPOSITORY + '/issues/35');
  assert.ok(typeof manifest.description === 'string' && manifest.description.trim());
  assert.deepEqual(manifest.dsh, { bundle: { patch: 'cordis.patch.yml' } });
  assert.deepEqual(manifest.publishConfig, { access: 'public', tag: TAG });
  assert.deepEqual(manifest.engines, { node: '^24.22.3 || >=26.13.1', dsh: HOST });
  assert.deepEqual(manifest.peerDependencies, { '@deepseek-ai/dsh-tools': HOST });
  return PACKAGE + '-' + manifest.version + '.tgz';
}

function validateProjection(plan, patch) {
  assert.equal(plan.format, 1);
  assert.match(plan.hostCommit, COMMIT);
  assert.equal(plan.teamId, 'research-preview-team');
  assert.match(plan.digest, SHA256);
  assert.equal(plan.communication, 'owner');
  assert.deepEqual(plan.roles.map(role => role.id).sort(), ROLES.map(role => 'research-preview-' + role));
  assert.equal(plan.leader, 'research-preview-leader');
  assert.equal(patch.length, 1);
  assert.equal(patch[0].insert.length, plan.roles.length);
  for (const role of plan.roles) {
    assert.equal(role.preset, 'crewbee-' + plan.digest.slice(0, 16) + '-' + role.id);
    assert.deepEqual([...role.tools].sort(), ['glob', 'grep', 'read']);
    assert.ok(role.prompt.trim(), 'Empty role prompt');
    const row = patch[0].insert.find(entry => entry.config.id === role.preset);
    assert.deepEqual(row, {
      id: 'preset-' + role.preset, name: '@deepseek-ai/dsh-agent-preset',
      config: { id: role.preset, name: plan.teamId + ' · ' + role.id, description: role.description, plugins: [
        { name: '@deepseek-ai/dsh-tool-fs', config: { read: true, readImage: false, write: false, edit: false, applyPatch: false } },
        { name: '@deepseek-ai/dsh-tool-fs-search', config: { sampleOverCapGlobResults: false } },
        { name: PACKAGE, config: { plan, roleId: role.id } },
      ] },
    });
  }
}

// List and read entries without extracting or importing code supplied by the tarball.
export function inspectArchive(file) {
  assert.ok(lstatSync(file).isFile(), 'Expected a regular tarball');
  const tar = (...args) => execFileSync('tar', args, { encoding: 'utf8', windowsHide: true });
  const member = name => 'package/' + name;
  const listing = tar('-tzf', file).trim().split(/\r?\n/);
  assert.deepEqual(listing.sort(), ARCHIVE_FILES.map(member).sort(), 'Unexpected tarball inventory');
  const verbose = tar('-tvzf', file).trim().split(/\r?\n/);
  assert.equal(verbose.length, ARCHIVE_FILES.length, 'Unexpected tarball entry count');
  assert.ok(verbose.every(line => line.startsWith('-')), 'Expected regular tarball members');
  const read = name => tar('-xOzf', file, member(name));
  const manifest = JSON.parse(read('package.json'));
  assert.equal(path.basename(file), validateManifest(manifest));
  const plan = JSON.parse(read('plan.json'));
  validateProjection(plan, YAML.parse(read('cordis.patch.yml')));
  assert.match(read('LICENSE'), /Permission is hereby granted/);
  assert.match(read('THIRD-PARTY-NOTICES.md'), /Bundled dependency: yaml/);
  const bytes = readFileSync(file);
  return { manifest, plan, size: bytes.length, sha256: digest(bytes),
    integrity: 'sha512-' + createHash('sha512').update(bytes).digest('base64') };
}

export function readCandidate(dir, commit) {
  assert.match(commit, COMMIT, 'Supply the expected 40-character source commit');
  const tarballs = readdirSync(dir).filter(name => name.endsWith('.tgz'));
  assert.equal(tarballs.length, 1, 'Expected exactly one candidate tarball');
  const [filename] = tarballs;
  const file = path.join(dir, filename);
  const archive = inspectArchive(file);
  const verification = readJSON(path.join(dir, 'verification.json'));
  const provenance = readJSON(path.join(dir, 'build-provenance.json'));
  assert.equal(verification.filename, filename);
  assert.equal(verification.filesVerified, ARCHIVE_FILES.length);
  assert.equal(verification.size, archive.size);
  assert.equal(verification.integrity, archive.integrity);
  assert.equal(verification.tarballSha256, archive.sha256);
  assert.equal(verification.sameDigest, archive.plan.digest);
  assert.equal(verification.allFilesMatchBuild, true);
  assert.equal(verification.unpackedInitProjectPassed, true);
  assert.equal(provenance.repository, REPOSITORY, 'Unexpected source repository');
  assert.equal(provenance.commit, commit, 'Unexpected source commit');
  assert.match(provenance.tree, COMMIT);
  assert.equal(typeof provenance.dirty, 'boolean');
  assert.equal(provenance.archiveSha256, archive.sha256, 'Provenance archive SHA256 mismatch');
  const nativeFile = path.join(dir, 'native-verification.json');
  const native = readdirSync(dir).includes('native-verification.json') ? readJSON(nativeFile) : null;
  if (native) {
    assert.equal(native.host, HOST);
    assert.equal(native.package, filename);
    assert.equal(native.sha256, archive.sha256);
    assert.equal(native.officialCliInstalled, true);
    assert.equal(native.native.teamDigest, archive.plan.digest);
    assert.deepEqual(native.native.presets.map(row => row.id).sort(), archive.plan.roles.map(role => role.preset).sort());
    for (const row of native.native.presets) {
      assert.equal(row.promptMatches, true);
      assert.equal(row.turns, 0);
      assert.deepEqual([...row.tools].sort(), ['crewbee_delegate', 'crewbee_interrupt', 'crewbee_list', 'crewbee_message', 'glob', 'grep', 'read']);
    }
    assert.equal(native.native.modelStreams, 0);
    assert.equal(native.removal.presetsAbsent, ROLES.length);
    assert.equal(native.removal.modelStreams, 0);
  }
  return { ...archive, filename, file, provenance, native };
}
