import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { listFiles } from './build.mjs';
import { previewTag, sha256 } from './candidate-integrity.mjs';

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const hookCommand = 'node "${CODEBUDDY_PLUGIN_ROOT}/scripts/guard.cjs" "${CODEBUDDY_PLUGIN_ROOT}/crewbee-contract.json"';
const hookMatcher = '^(Agent|Task|TeamCreate|TeamDelete|SendMessage|Workflow|Skill|SlashCommand)$';
const json = async file => JSON.parse(await readFile(file, 'utf8'));

export function expectedOwnerFiles(contract) {
  const { pluginName, teamId, adapterVersion, mode, agents, leader } = contract;
  assert.ok(slug.test(teamId) && pluginName === `crewbee-${teamId}`, 'Invalid Team/plugin identity');
  previewTag(adapterVersion);
  assert.equal(mode, 'owner', 'Marketplace candidates use Owner mode');
  assert.ok(agents && typeof agents === 'object' && Object.hasOwn(agents, leader), 'Missing projected Leader');
  const roles = Object.keys(agents).map(name => {
    const role = name.slice(pluginName.length + 1);
    assert.ok(name.startsWith(`${pluginName}:`) && slug.test(role), 'Invalid projected role identity');
    return `agents/${role}.md`;
  });
  return ['.codebuddy-plugin/plugin.json', 'LICENSE', 'README.md', ...roles, 'crewbee-contract.json',
    'hooks/hooks.json', 'scripts/guard.cjs', 'skills/start/SKILL.md', 'checksums.json'].sort();
}

export function validateArchiveListing(entries, types, pluginName, expected) {
  assert.deepEqual([...entries].sort(), expected.map(file => `${pluginName}/${file}`), 'Archive members differ from the Owner allowlist');
  assert.ok(types.length === expected.length && types.every(line => line.startsWith('-')), 'Archive must contain only regular files');
}

function tar(args) {
  const run = spawnSync('tar', args, { encoding: 'utf8', windowsHide: true, timeout: 20000 });
  if (run.status !== 0) throw new Error(run.error?.message || run.stderr || 'tar failed');
  return run.stdout.trim().split(/\r?\n/);
}

export async function materializeOwner(archivePath, parent, report, publisher) {
  const { contract, files } = report;
  const expected = expectedOwnerFiles(contract);
  const { pluginName, adapterVersion } = contract;
  assert.equal(path.basename(archivePath), `${pluginName}-${adapterVersion}.tar.gz`, 'Owner archive filename mismatch');
  assert.deepEqual([...files].sort(), expected, 'Pack report differs from the Owner allowlist');
  validateArchiveListing(tar(['-tzf', archivePath]), tar(['-tvzf', archivePath]), pluginName, expected);
  tar(['-xzf', archivePath, '-C', parent]);

  const plugin = path.join(parent, pluginName);
  assert.deepEqual(await listFiles(plugin), expected, 'Extracted files differ from the Owner allowlist');
  const checksums = await json(path.join(plugin, 'checksums.json'));
  assert.deepEqual(Object.keys(checksums).sort(), expected.filter(file => file !== 'checksums.json'), 'Checksum coverage mismatch');
  for (const [file, digest] of Object.entries(checksums)) {
    assert.equal(sha256(await readFile(path.join(plugin, file))), digest, `Checksum mismatch for ${file}`);
  }
  assert.deepEqual(await json(path.join(plugin, 'crewbee-contract.json')), contract, 'Archive contract differs from pack report');
  const manifest = await json(path.join(plugin, '.codebuddy-plugin/plugin.json'));
  validateOwnerManifest(manifest, contract, publisher);
  validateOwnerHooks(await json(path.join(plugin, 'hooks/hooks.json')));
  const license = await readFile(path.join(plugin, 'LICENSE'), 'utf8');
  assert.match(license, /^MIT License\r?\n/, 'MIT license text is required');
  const readme = await readFile(path.join(plugin, 'README.md'), 'utf8');
  assert.match(readme, /^## Hook permissions$/m, 'Hook disclosure is required');
  return { plugin, manifest, files: expected };
}

export function validateOwnerManifest(manifest, contract, publisher) {
  assert.equal(manifest.name, contract.pluginName, 'Plugin manifest name mismatch');
  assert.equal(manifest.version, contract.adapterVersion, 'Plugin manifest version mismatch');
  assert.equal(manifest.license, 'MIT', 'MIT license metadata is required');
  assert.equal(typeof manifest.description, 'string', 'Plugin description must be a string');
  assert.ok(manifest.description.trim(), 'Plugin description is required');
  assert.deepEqual(manifest.author, { name: publisher.name }, 'Publisher metadata mismatch');
  assert.equal(manifest.repository, publisher.repository, 'Public repository metadata mismatch');
  assert.equal(manifest.homepage, publisher.homepage, 'Homepage metadata mismatch');
  assert.deepEqual(Object.keys(manifest).sort(), ['author', 'description', 'homepage', 'license', 'name', 'repository', 'version'],
    'Unexpected manifest fields can change plugin capabilities');
}

export function validateOwnerHooks(value) {
  const hook = { type: 'command', command: hookCommand };
  assert.deepEqual(value, { hooks: {
    SessionStart: [{ hooks: [hook] }],
    PreToolUse: [{ matcher: hookMatcher, hooks: [hook] }],
  } }, 'Hook configuration exceeds the declared permission surface');
}

export function marketplaceEntry(manifest, directory = 'plugins') {
  assert.ok(['plugins', 'external_plugins'].includes(directory), 'Unsupported marketplace payload directory');
  assert.ok(slug.test(manifest.name), 'Invalid marketplace plugin name');
  const { name, description, version, author, repository, homepage, license } = manifest;
  return { name, description, description_en: 'CrewBee read-only Buddy Review Team preview for CodeBuddy Code CLI.',
    version, source: `./${directory}/${name}`, author, repository, homepage, license };
}

export function createCnbPatch(raw, entry, config) {
  const existing = JSON.parse(raw);
  assert.equal(existing.name, config.name, 'Unexpected upstream marketplace identity');
  assert.ok(Array.isArray(existing.plugins), 'Missing upstream plugins array');
  assert.ok(!existing.plugins.some(plugin => plugin.name?.toLowerCase() === entry.name ||
    (typeof plugin.source === 'string' && plugin.source.toLowerCase() === entry.source)),
  'Plugin name or path already exists upstream; an update needs a separate review');
  const lines = raw.split(/\r?\n/);
  const keys = lines.flatMap((line, index) => /^\s*"plugins":\s*\[\s*$/.test(line) ? [index] : []);
  assert.equal(keys.length, 1, 'Unable to create a minimal patch from this upstream JSON layout');
  const index = keys[0];
  const indent = /^\s*/.exec(lines[index])[0];
  const addition = JSON.stringify(entry, null, 2).split('\n').map(line => `${indent}  ${line}`);
  if (existing.plugins.length) addition[addition.length - 1] += ',';
  const patched = [...lines.slice(0, index + 1), ...addition, ...lines.slice(index + 1)].join('\n');
  assert.deepEqual(JSON.parse(patched), { ...existing, plugins: [entry, ...existing.plugins] }, 'Patch changes existing catalog data');
  const first = Math.max(0, index - 2);
  const before = lines.slice(first, index + 1);
  const after = lines.slice(index + 1, index + 4).filter((line, i, all) => i !== all.length - 1 || line !== '');
  const start = first + 1;
  const count = before.length + after.length;
  const file = config.manifest;
  return [
    `diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`,
    `@@ -${start},${count} +${start},${count + addition.length} @@`,
    ...before.map(line => ' ' + line), ...addition.map(line => '+' + line), ...after.map(line => ' ' + line), '',
  ].join('\n');
}
