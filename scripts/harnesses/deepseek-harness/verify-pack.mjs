// Validate an already unpacked local npm candidate; no install, network or shared build.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
const pack = path.resolve(process.argv[2] ?? '');
if (!pack.startsWith(base + path.sep)) throw new Error('Expected owned pack directory');
const source = path.join(path.dirname(pack), 'package');
const extracted = path.join(pack, 'unpacked/package');
const [info] = JSON.parse(readFileSync(path.join(pack, 'pack-result.json'), 'utf8').replace(/^\uFEFF/, ''));
const digest = value => createHash('sha256').update(value).digest('hex');
const rootFiles = ['LICENSE', 'README.md', 'THIRD-PARTY-NOTICES.md', 'adapter.mjs', 'cli.mjs', 'cordis.patch.yml',
  'mount.mjs', 'package.json', 'plan.json', 'plugin.mjs'];
const teamFiles = ['TEAM.md', 'README.md', 'team.manifest.yaml', 'team.policy.yaml'];
const assetDirs = ['team-source', 'template-team'];
const expected = [...rootFiles, ...assetDirs.flatMap(dir => readdirSync(path.join(source, dir), { withFileTypes: true })
  .filter(entry => entry.isFile() && (entry.name.endsWith('.agent.md') || teamFiles.includes(entry.name)))
  .map(entry => dir + '/' + entry.name))].sort();
assert.deepEqual(info.files.map(file => file.path).sort(), expected, 'Unexpected archive inventory');
const archiveTree = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  if (entry.isDirectory()) return archiveTree(path.join(directory, entry.name));
  assert.ok(entry.isFile(), 'Archive entry is not a regular file');
  return [path.relative(extracted, path.join(directory, entry.name)).split(path.sep).join('/')];
});
assert.deepEqual(archiveTree(extracted).sort(), expected, 'Extracted inventory differs from npm pack');
for (const file of info.files) {
  assert(!path.isAbsolute(file.path) && !file.path.split(/[\\/]/).includes('..'));
  assert.equal(digest(readFileSync(path.join(source, file.path))), digest(readFileSync(path.join(extracted, file.path))), file.path);
}
const { initTeam, projectBundle } = await import(pathToFileURL(path.join(extracted, 'cli.mjs')));
const team = path.join(pack, 'smoke-team');
const bundle = path.join(pack, 'smoke-bundle');
initTeam(team);
const projected = projectBundle(team, bundle);
const shipped = JSON.parse(readFileSync(path.join(extracted, 'plan.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(path.join(extracted, 'package.json'), 'utf8'));
assert.equal(manifest.name, 'crewbee-deepseek-harness');
assert.equal(manifest.publishConfig.tag, 'preview');
assert.equal(info.version, manifest.version);
assert.equal(info.filename, manifest.name + '-' + manifest.version + '.tgz');
assert.equal(projected.digest, shipped.digest);
assert.equal(projected.roles.length, 4);
assert.match(readFileSync(path.join(extracted, 'cordis.patch.yml'), 'utf8'), /sampleOverCapGlobResults: false/);
assert.match(readFileSync(path.join(extracted, 'mount.mjs'), 'utf8'), /additionalProperties: false/);
const tarball = readFileSync(path.join(pack, info.filename));
assert.equal('sha512-' + createHash('sha512').update(tarball).digest('base64'), info.integrity);
const result = { filename: info.filename, filesVerified: info.files.length, size: info.size, integrity: info.integrity,
  tarballSha256: digest(tarball), allFilesMatchBuild: true,
  unpackedInitProjectPassed: true, sameDigest: projected.digest, roles: 4, knownNativeSchemaFixesPresent: true };
writeFileSync(path.join(pack, 'verification.json'), JSON.stringify(result, null, 2), { flag: 'wx' });
console.log(JSON.stringify(result, null, 2));
