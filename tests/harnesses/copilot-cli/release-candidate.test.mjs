import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { artifactRoot } from '../../../scripts/harnesses/copilot-cli/build.mjs';
import { archiveProjection, packageTeam, writeProjection } from '../../../scripts/harnesses/copilot-cli/package.mjs';
import { distributionTarget, planPublication, resolveReleaseSource } from '../../../scripts/harnesses/copilot-cli/release-candidate.mjs';
import { manifestFile, releaseVersion, validateArchive, validateMarketplace, validatePlugin, versionDefault } from '../../../scripts/harnesses/copilot-cli/release-validation.mjs';

const version = versionDefault;
const packaged = await packageTeam({
  teamDir: 'integrations/copilot-cli/teams/copilot-demo-team',
  binding: { target: 'cli', acceptAdvisoryBoundaries: true },
  version,
  listing: { author: { name: 'CrewBeeLab' }, keywords: ['copilot-cli', 'agent-teams'] },
});
const plugin = validatePlugin(packaged.root, version);
const sourceFiles = Object.fromEntries(Object.keys(plugin.files).map(name => [name, readFileSync(resolve(packaged.root, name))]));
const pluginPath = 'plugins/' + plugin.manifest.name;
const catalog = {
  name: 'crewbee-copilot', owner: plugin.manifest.author,
  plugins: [{ name: plugin.manifest.name, description: plugin.manifest.description, version, source: './' + pluginPath }],
};
const marketplaceFiles = {
  ...Object.fromEntries(Object.entries(sourceFiles).map(([name, body]) => [pluginPath + '/' + name, body])),
  [manifestFile]: JSON.stringify(catalog),
};

test('validates the emitted Copilot manifest, role and hook contracts, and archived bytes', () => {
  assert.equal(plugin.entryAgent, 'copilot-demo-leader');
  assert.equal(plugin.roleIds.length, 4);
  assert.equal(Object.keys(plugin.files).length, 12);
  assert.equal(validateArchive(packaged.archive, plugin.files), packaged.sha256);
});

test('refuses unexpected root files, incompatible schema, and mismatched versions', () => {
  const mutated = resolve(packaged.releaseDir, 'unexpected-plugin-file');
  writeProjection(mutated, { ...sourceFiles, '.env': 'not allowed in a plugin' });
  assert.throws(() => validatePlugin(mutated, version), /file allowlist/);
  assert.throws(() => validatePlugin(packaged.root, '1.0.0'), /release version/);
  const incompatible = resolve(packaged.releaseDir, 'bad-plugin-schema');
  writeProjection(incompatible, {
    ...sourceFiles,
    'plugin.json': JSON.stringify({ ...plugin.manifest, $schema: 'https://agent-plugins.org/schemas/1.1.0/plugin.schema.json' }),
  });
  assert.throws(() => validatePlugin(incompatible, version), /1\.0\.0/);
});

test('marketplace points to the exact staged plugin, with a read-back verified archive', () => {
  const root = resolve(packaged.releaseDir, 'correct-marketplace');
  writeProjection(root, marketplaceFiles);
  const files = validateMarketplace(root, plugin, catalog.name);
  const archive = resolve(packaged.releaseDir, 'marketplace.tgz');
  const expected = archiveProjection(root, archive);
  assert.equal(validateArchive(archive, files), expected);
  const broken = resolve(packaged.releaseDir, 'broken-marketplace');
  writeProjection(broken, { ...marketplaceFiles,
    [manifestFile]: JSON.stringify({ ...catalog, plugins: [{ ...catalog.plugins[0], source: '../outside' }] }),
  });
  assert.throws(() => validateMarketplace(broken, plugin, catalog.name), /catalog does not match/);
  const changed = resolve(packaged.releaseDir, 'changed-marketplace');
  writeProjection(changed, { ...marketplaceFiles, [pluginPath + '/README.md']: 'different bytes' });
  assert.throws(() => validateMarketplace(changed, plugin, catalog.name), /files differ/);
});

test('valid checksum of a different archive cannot substitute for the expected plugin', () => {
  const changed = resolve(packaged.releaseDir, 'changed-plugin');
  writeProjection(changed, { ...sourceFiles, 'README.md': 'different bytes' });
  const archive = resolve(packaged.releaseDir, 'different-plugin.tgz');
  archiveProjection(changed, archive);
  assert.throws(() => validateArchive(archive, plugin.files), /Archive member checksum mismatch: README\.md/);
});

test('release plan distinguishes build provenance from pending published tree and gates', () => {
  const release = releaseVersion(version);
  assert.equal(release.tag, 'copilot-cli-v0.1.0-preview.3');
  assert.throws(() => releaseVersion(version, 'v' + version), /Release tag must be copilot-cli/);
  assert.throws(() => releaseVersion('01.2.3'), /Copilot SemVer/);
  assert.throws(() => distributionTarget('owner/repo', 'main'), /full lowercase/);
  const source = { ref: 'HEAD', sha: 'a'.repeat(40) };
  const makePlan = (repo, sha) => planPublication({
    ...release, source, plugin: plugin.manifest, distribution: distributionTarget(repo, sha), vally: { status: 'not-run' }, artifactNames: {},
  });
  const pending = makePlan();
  assert.equal(pending.status, 'blocked');
  assert.equal(pending.channels.awesomeCopilot.draftListing.source.sha, null);
  assert.ok(pending.channels.awesomeCopilot.blocked.some(item => item.code === 'vally-lint'));
  const specified = makePlan('Owner/distribution', 'b'.repeat(40));
  assert.equal(specified.source.sha, source.sha);
  assert.equal(specified.channels.awesomeCopilot.draftListing.source.sha, 'b'.repeat(40));
  assert.ok(specified.channels.awesomeCopilot.blocked.some(item => item.code === 'verify-distribution-content'));
});

test('a build pins its checked-out Git revision and rejects tracked or untracked changes', () => {
  const repo = mkdtempSync(resolve(artifactRoot, 'release-ref-'));
  const hooks = resolve(repo, '.git', 'empty-hooks');
  function git(...args) {
    const result = spawnSync('git', args, { cwd: repo, encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  git('init', '-q');
  mkdirSync(hooks);
  function commit(message) {
    git('add', 'payload');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false',
      '-c', 'core.hooksPath=' + hooks, 'commit', '-qm', message);
    return git('rev-parse', 'HEAD');
  }
  writeFileSync(resolve(repo, 'payload'), 'first');
  const first = commit('first');
  writeFileSync(resolve(repo, 'payload'), 'second');
  const second = commit('second');
  assert.deepEqual(resolveReleaseSource(second, repo), { ref: second, sha: second });
  assert.throws(() => resolveReleaseSource(first, repo), /Check out the requested source ref/);
  writeFileSync(resolve(repo, 'payload'), 'changed');
  assert.throws(() => resolveReleaseSource('HEAD', repo), /worktree must be clean/);
  writeFileSync(resolve(repo, 'payload'), 'second');
  writeFileSync(resolve(repo, 'untracked'), 'changed');
  assert.throws(() => resolveReleaseSource('HEAD', repo), /worktree must be clean/);
});
