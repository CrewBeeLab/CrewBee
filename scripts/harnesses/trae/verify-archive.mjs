import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  archiveName, archiveRoot, digestPattern, packageFiles, packageMetadata, readConfig, readJson, readRegular,
  releaseIdentity, run, sha256, verification,
} from './release-contract.mjs';

const archiveFiles = [...packageFiles, 'checksums.json'].sort();
const archiveDirs = new Set([`${archiveRoot}/`]);
for (const file of archiveFiles) {
  for (let dir = path.posix.dirname(file); dir !== '.'; dir = path.posix.dirname(dir)) {
    archiveDirs.add(`${archiveRoot}/${dir}/`);
  }
}
const entryTypes = new Map([
  ...archiveFiles.map(file => [`${archiveRoot}/${file}`, '-']),
  ...[...archiveDirs].map(dir => [dir, 'd']),
]);

export async function inventory(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...Object.entries(await inventory(target, relative + '/')));
    else {
      assert(entry.isFile(), `Unexpected package entry type: ${relative}`);
      files.push([relative, sha256(await readRegular(target))]);
    }
  }
  return Object.fromEntries(files.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

export async function verifyExtracted(directory, config) {
  const files = await inventory(directory);
  assert.deepEqual(Object.keys(files).sort(), archiveFiles, 'Unexpected extracted package files');
  delete files['checksums.json'];
  const expected = await readJson(path.join(directory, 'checksums.json'));
  assert.deepEqual(files, expected, 'Extracted file checksums differ');
  assert.deepEqual(await readJson(path.join(directory, 'package.json')), packageMetadata(config.version),
    'Invalid package metadata');
  assert.deepEqual(await readJson(path.join(directory, 'BUILD.json')),
    { adapter: 'trae', format: 'commonjs', node: '>=20', runtimeVerified: false }, 'Invalid build metadata');
  const release = await readJson(path.join(directory, 'RELEASE.json'));
  assert.deepEqual(release, releaseIdentity(config, release.source, release.build), 'Invalid archive release manifest');
  return release;
}

export async function inspectArchive(archive, scratch, config) {
  const plain = run('tar', ['-tzf', archive], scratch).trimEnd().split(/\r?\n/);
  assert.deepEqual([...plain].sort(), [...entryTypes.keys()].sort(), 'Archive entries must match the exact whitelist');
  const verbose = run('tar', ['-tvzf', archive], scratch).trimEnd().split(/\r?\n/);
  assert.equal(verbose.length, plain.length, 'Inconsistent tar listing');
  for (const [index, name] of plain.entries()) {
    const line = verbose[index];
    assert(line[0] === entryTypes.get(name) && line.endsWith(` ${name}`), `Unexpected tar entry type: ${name}`);
  }
  run('tar', ['-xzf', archive, '-C', scratch], scratch);
  return verifyExtracted(path.join(scratch, archiveRoot), config);
}

export async function verifyCandidate(directory, config) {
  const name = archiveName(config);
  const archive = await readRegular(path.join(directory, name));
  const digest = sha256(archive);
  const sidecar = (await readRegular(path.join(directory, name + '.sha256'))).toString('utf8');
  assert.equal(sidecar, `${digest}  ${name}\n`, 'Archive SHA-256 sidecar mismatch');
  const receipt = await readJson(path.join(directory, 'verification.json'));
  assert(digestPattern.test(receipt.sha256) && receipt.sha256 === digest, 'Archive SHA-256 receipt mismatch');
  const scratch = await mkdtemp(path.join(tmpdir(), 'crewbee-trae-verify-'));
  try {
    const copy = path.join(scratch, name);
    await writeFile(copy, archive, { flag: 'wx' });
    const identity = await inspectArchive(copy, scratch, config);
    assert.deepEqual(receipt, verification(identity, name, digest), 'Invalid offline verification receipt');
    return { identity, receipt };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { candidate: { type: 'string' } } });
    assert(values.candidate, 'Usage: verify-archive.mjs --candidate DIRECTORY');
    console.log(JSON.stringify(await verifyCandidate(path.resolve(values.candidate), await readConfig())));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
