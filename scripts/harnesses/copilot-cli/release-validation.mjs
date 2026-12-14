import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { z } from 'zod';
import { inventory } from './package.mjs';

export const schemaUrl = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|[0-9a-z-]*[a-z-][0-9a-z-]*)(?:\.(?:0|[1-9]\d*|[0-9a-z-]*[a-z-][0-9a-z-]*))*)?$/;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digest = /^[a-f0-9]{64}$/;
const manifestSchema = z.object({
  $schema: z.literal(schemaUrl),
  name: z.string().max(64).regex(/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/),
  version: z.string().regex(semver),
  description: z.string().trim().min(1),
  author: z.object({ name: z.string().trim().min(1) }).strict(),
  license: z.literal('MIT'),
  repository: z.string().regex(/^https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+$/i),
  keywords: z.array(z.string().regex(slug)).min(1),
  extensions: z.object({
    'art.crewbee': z.object({ teamId: z.string().regex(slug), sourceDigest: z.string().regex(digest) }).strict(),
  }).strict(),
}).strict();

const hookEvents = ['preToolUse', 'postToolUse', 'subagentStart', 'subagentStop'];
const fixedFiles = [
  'LICENSE', 'README.md', 'crewbee-contract.json', 'launch.mjs', 'plugin.json',
  'runtime/guard.mjs', 'runtime/hook.mjs', 'com.github.copilot/hooks/hooks.json',
];
export const manifestFile = '.github/plugin/marketplace.json';
export const versionDefault = '0.1.0-preview.3';

export function releaseVersion(version, tag = 'copilot-cli-v' + version) {
  if (!semver.test(version)) throw new Error('Use a Copilot SemVer with lowercase prerelease identifiers and without build metadata.');
  if (tag !== 'copilot-cli-v' + version) throw new Error('Release tag must be copilot-cli-v' + version + '.');
  return { version, tag };
}

const hash = value => createHash('sha256').update(value).digest('hex');
const sorted = values => [...values].sort();
const jsonAt = (root, name) => JSON.parse(readFileSync(resolve(root, name), 'utf8'));

export function validatePlugin(root, version) {
  const manifest = manifestSchema.parse(jsonAt(root, 'plugin.json'));
  const contract = jsonAt(root, 'crewbee-contract.json');
  const identity = manifest.extensions['art.crewbee'];
  assert.equal(manifest.version, version, 'Plugin version must match the release version');
  assert.equal(manifest.name, 'crewbee-' + contract.teamId, 'Plugin name must identify the Team');
  assert.equal(identity.teamId, contract.teamId, 'Manifest and contract Team IDs differ');
  assert.equal(identity.sourceDigest, contract.sourceDigest, 'Manifest and contract source digests differ');
  assert.equal(contract.target, 'cli', 'Marketplace candidate must target CLI');
  assert.equal(contract.formatVersion, 1, 'Unexpected contract version');
  const ids = Object.keys(contract.agents);
  assert.ok(ids.includes(contract.entryAgent) && ids.every(id => slug.test(id)), 'Invalid candidate role IDs');
  const profilePath = id => 'com.github.copilot/agents/' + id + '.agent.md';
  const files = inventory(root);
  assert.deepEqual(sorted(Object.keys(files)), sorted([...fixedFiles, ...ids.map(profilePath)]), 'Plugin file allowlist mismatch');
  assert.match(readFileSync(resolve(root, 'LICENSE'), 'utf8'), /MIT License/, 'MIT license text missing');
  for (const id of ids) {
    const text = readFileSync(resolve(root, profilePath(id)), 'utf8');
    const parts = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/);
    assert.ok(parts && parts[2].trim(), 'Agent is missing frontmatter or prompt: ' + id);
    const frontmatter = parse(parts[1]);
    assert.equal(frontmatter.name, id, 'Agent filename and declared name differ');
    assert.ok(typeof frontmatter.description === 'string' && frontmatter.description.trim(), 'Agent description missing: ' + id);
    assert.deepEqual(frontmatter.tools, contract.agents[id].tools, 'Agent tools differ from the contract');
  }
  const expectedHooks = Object.fromEntries(hookEvents.map(event => [event, [{
    type: 'command', exec: 'node', args: ['${PLUGIN_ROOT}/runtime/hook.mjs', event], timeoutSec: 10,
  }]]));
  assert.deepEqual(jsonAt(root, 'com.github.copilot/hooks/hooks.json'), { version: 1, hooks: expectedHooks }, 'Hook configuration differs from the packaged runtime');
  return { manifest, files, entryAgent: contract.entryAgent, roleIds: ids };
}

export function validateMarketplace(root, plugin, name) {
  const manifest = plugin.manifest;
  const pluginPath = 'plugins/' + manifest.name;
  const expected = {
    name, owner: manifest.author,
    plugins: [{ name: manifest.name, description: manifest.description, version: manifest.version, source: './' + pluginPath }],
  };
  assert.deepEqual(jsonAt(root, manifestFile), expected, 'Marketplace catalog does not match the plugin');
  const files = inventory(root);
  const copiedPlugin = Object.fromEntries(Object.keys(plugin.files).map(path => [path, files[pluginPath + '/' + path]]));
  assert.deepEqual(copiedPlugin, plugin.files, 'Marketplace plugin files differ from the CLI package');
  assert.deepEqual(sorted(Object.keys(files)), sorted([manifestFile, ...Object.keys(plugin.files).map(path => pluginPath + '/' + path)]), 'Marketplace file allowlist mismatch');
  return files;
}

function tar(archive, options) {
  const result = spawnSync('tar', [...options, archive], { windowsHide: true, maxBuffer: 10 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr.toString() || 'Unable to read archive');
  return result.stdout;
}

export function validateArchive(archive, files) {
  const actual = hash(readFileSync(archive));
  const sidecar = readFileSync(archive + '.sha256', 'utf8').trim().split(/\s+/, 2);
  assert.deepEqual(sidecar, [actual, posix.basename(archive.replaceAll('\\', '/'))], 'Archive checksum sidecar mismatch');
  const entries = tar(archive, ['-tf']).toString().trimEnd().split(/\r?\n/);
  const expectedDirs = new Set(['./']);
  for (const path of Object.keys(files)) {
    for (let dir = posix.dirname(path); dir !== '.'; dir = posix.dirname(dir)) expectedDirs.add('./' + dir + '/');
  }
  assert.deepEqual(sorted(entries), sorted([...expectedDirs, ...Object.keys(files).map(path => './' + path)]), 'Archive member allowlist mismatch');
  for (const [path, expected] of Object.entries(files)) {
    const result = spawnSync('tar', ['-xOf', archive, './' + path], { windowsHide: true, maxBuffer: 10 * 1024 * 1024 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, 'Cannot read archive file: ' + path);
    assert.equal(hash(result.stdout), expected, 'Archive member checksum mismatch: ' + path);
  }
  return actual;
}
