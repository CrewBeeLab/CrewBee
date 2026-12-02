import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { copyPackageFile, packageSourceFiles, verifyThenPromoteArchive } from './package-files.mjs';
import {
  archiveName, archiveRoot, artifacts, buildFiles, dependencyLicenses, jsonText, packageFiles, packageMetadata,
  readConfig, readJson, readRegular, releaseIdentity, root, run, sha256, sourceIdentity, verification,
} from './release-contract.mjs';
import { inspectArchive, inventory } from './verify-archive.mjs';

const require = createRequire(import.meta.url);

async function smoke(directory, config) {
  const unpacked = path.join(directory, archiveRoot);
  const exported = path.join(directory, 'exported');
  run(process.execPath, [path.join(unpacked, 'cli.cjs'), '--team', path.join(unpacked, 'example-team'),
    '--out', exported, '--mode', 'native', '--acknowledge-owner-policy'], directory);
  const manifest = await readJson(path.join(exported, 'manifest.json'));
  const report = await readJson(path.join(exported, 'capability-report.json'));
  assert.equal(manifest.adapterVersion, config.adapterVersion);
  assert.equal(manifest.region, 'cn');
  assert.equal(manifest.mode, 'native');
  assert.equal(manifest.runtimeVerified, false);
  assert.equal(report.runtimeVerified, false);
  assert(report.diagnostics.every(item => item.severity !== 'error'));
  assert.deepEqual(manifest.members.map(member => member.sourceId).sort(), ['reviewer', 'structure', 'tests']);
  const hostNames = new Set();
  for (const member of manifest.members) {
    assert(/^[a-z][a-z0-9-]{0,48}[a-z0-9]$/.test(member.hostName));
    assert(!hostNames.has(member.hostName), 'Duplicate TRAE member name');
    hostNames.add(member.hostName);
    assert.equal(member.file, `.trae/agents/${member.hostName}.md`);
    const text = (await readRegular(path.join(exported, member.file))).toString('utf8');
    const frontmatter = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/);
    assert(frontmatter && frontmatter[2].trim(), 'Missing Subagent frontmatter or role body');
    const { name, description, tools } = parse(frontmatter[1]);
    assert.equal(name, member.hostName);
    assert(typeof description === 'string' && description.trim());
    assert.equal(tools, 'Read, Glob, Grep');
  }
}

export async function pack() {
  const config = await readConfig();
  const source = sourceIdentity();
  const { output } = await import('./build.mjs');
  const { TRAE_ADAPTER_VERSION } = require(path.join(output, 'adapter.cjs'));
  assert.equal(TRAE_ADAPTER_VERSION, config.adapterVersion, 'Release config and adapter version differ');
  const identity = releaseIdentity(config, source, { platform: process.platform, arch: process.arch, node: process.version });
  const release = await mkdtemp(path.join(artifacts, 'release-'));
  const stage = path.join(release, archiveRoot);
  for (const name of buildFiles) await copyPackageFile(output, name, path.join(stage, name));
  for (const [from, to] of packageSourceFiles) await copyPackageFile(root, from, path.join(stage, to));
  for (const name of dependencyLicenses) {
    await copyPackageFile(path.dirname(require.resolve(`${name}/package.json`)), 'LICENSE',
      path.join(stage, 'licenses', name, 'LICENSE'));
  }
  await writeFile(path.join(stage, 'package.json'), jsonText(packageMetadata(config.version)), { flag: 'wx' });
  await writeFile(path.join(stage, 'RELEASE.json'), jsonText(identity), { flag: 'wx' });
  const checksums = await inventory(stage);
  assert.deepEqual(Object.keys(checksums).sort(), packageFiles, 'Staged package does not match the whitelist');
  await writeFile(path.join(stage, 'checksums.json'), jsonText(checksums), { flag: 'wx' });

  const name = archiveName(config);
  const candidate = path.join(release, name + '.pending');
  run('tar', ['--format', 'ustar', '-czf', candidate, '-C', release, archiveRoot], release);
  const unpack = path.join(release, 'smoke');
  await mkdir(unpack);
  const directory = path.join(release, 'delivery');
  const archive = path.join(directory, name);
  await verifyThenPromoteArchive(candidate, archive, async () => {
    assert.deepEqual(await inspectArchive(candidate, unpack, config), identity);
    await smoke(unpack, config);
    assert.deepEqual(sourceIdentity(), source, 'Git source changed during packaging');
    await mkdir(directory);
  });
  const digest = sha256(await readRegular(archive));
  const receipt = verification(identity, name, digest);
  await writeFile(archive + '.sha256', `${digest}  ${name}\n`, { flag: 'wx' });
  await writeFile(path.join(directory, 'verification.json'), jsonText(receipt), { flag: 'wx' });
  return { directory, archive, sha256: digest, identity };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await pack()));
