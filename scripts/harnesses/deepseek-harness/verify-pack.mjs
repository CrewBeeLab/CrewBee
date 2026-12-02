// Validate an already unpacked local npm candidate; no install, network or shared build.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { archiveFiles, digest, inspectArchive } from './release-asset.mjs';
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
const pack = path.resolve(process.argv[2] ?? '');
if (!pack.startsWith(base + path.sep)) throw new Error('Expected owned pack directory');
const source = path.join(path.dirname(pack), 'package');
const extracted = path.join(pack, 'unpacked/package');
const [info] = JSON.parse(readFileSync(path.join(pack, 'pack-result.json'), 'utf8').replace(/^\uFEFF/, ''));
const expected = archiveFiles();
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
const archive = inspectArchive(path.join(pack, info.filename));
assert.equal(info.version, archive.manifest.version);
assert.equal(info.integrity, archive.integrity);
assert.equal(info.size, archive.size);
const { initTeam, projectBundle } = await import(pathToFileURL(path.join(extracted, 'cli.mjs')));
const team = path.join(pack, 'smoke-team');
const bundle = path.join(pack, 'smoke-bundle');
initTeam(team);
const projected = projectBundle(team, bundle);
assert.equal(projected.digest, archive.plan.digest);
assert.equal(projected.roles.length, 4);
assert.match(readFileSync(path.join(extracted, 'cordis.patch.yml'), 'utf8'), /sampleOverCapGlobResults: false/);
assert.match(readFileSync(path.join(extracted, 'mount.mjs'), 'utf8'), /additionalProperties: false/);
const result = { filename: info.filename, filesVerified: info.files.length, size: info.size, integrity: info.integrity,
  tarballSha256: archive.sha256, allFilesMatchBuild: true,
  unpackedInitProjectPassed: true, sameDigest: projected.digest, roles: 4, knownNativeSchemaFixesPresent: true };
writeFileSync(path.join(pack, 'verification.json'), JSON.stringify(result, null, 2), { flag: 'wx' });
console.log(JSON.stringify(result, null, 2));
