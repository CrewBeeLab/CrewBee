// Local packaging only. Deliberately no npm publish, install hooks, registry mutation or root build.
import './build.mjs';
import { mkdtemp, mkdir, copyFile, cp, readFile, writeFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODEX_ADAPTER_VERSION, loadCodexLibrary, projectCodexTeam, writeCodexArtifact, verifyCodexArtifact, sha256 } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const releases = path.join(root, 'integrations/codex/.artifacts/releases');
await mkdir(releases, { recursive: true });
const release = await mkdtemp(path.join(releases, `${CODEX_ADAPTER_VERSION}-`));
const bundle = path.join(release, 'crewbee-codex'); await mkdir(bundle);
const config = path.join(release, 'fixture-global'); await mkdir(config);
await writeFile(path.join(config, 'crewbee.json'), JSON.stringify({ teams: [{ id: 'coding-team', enabled: true }] }));
const projection = projectCodexTeam(loadCodexLibrary(config, release).teams[0], { mode: 'guidance' });
writeCodexArtifact(projection, path.join(bundle, 'project'));
verifyCodexArtifact(path.join(bundle, 'project'));
await mkdir(path.join(bundle, 'bin'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/cli.mjs'), path.join(bundle, 'bin/crewbee-codex.mjs'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/adapter.mjs'), path.join(bundle, 'bin/adapter.mjs'));
await cp(path.join(root, 'docs/harnesses/codex'), path.join(bundle, 'docs'), { recursive: true });
await copyFile(path.join(root, 'integrations/codex/README.md'), path.join(bundle, 'README.md'));
await mkdir(path.join(bundle, 'licenses'));
for (const [from, to] of [['LICENSE', 'CrewBee-LICENSE'], ['node_modules/yaml/LICENSE', 'yaml-LICENSE'], ['node_modules/zod/LICENSE', 'zod-LICENSE']]) {
  await copyFile(path.join(root, from), path.join(bundle, 'licenses', to));
}
// Plugin distributes the entry workflow. Roles remain explicit project assets, not plugin-discovered agents.
await cp(path.join(bundle, 'project/.agents/skills'), path.join(bundle, 'plugin/skills'), { recursive: true });
await writeFile(path.join(bundle, 'plugin/plugin.json'), JSON.stringify({
  $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name: 'crewbee-codex', version: CODEX_ADAPTER_VERSION,
  description: 'CrewBee Team entry workflows for local Codex. Install companion project role assets; native collaboration is not yet acceptance-certified.',
}, null, 2) + '\n');
await writeFile(path.join(bundle, 'release.json'), JSON.stringify({
  name: 'crewbee-codex', version: CODEX_ADAPTER_VERSION, maturity: 'preview',
  node: '>=24', baseline: 'codex-cli 0.146.0', sourceDigest: projection.sourceDigest,
  collaborationAcceptance: 'not-run', policyMode: 'guidance',
}, null, 2) + '\n');
const hashes = {};
async function hashFiles(dir, prefix = '') {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) await hashFiles(path.join(dir, entry.name), relative + '/');
    else hashes[relative] = sha256(await readFile(path.join(dir, entry.name), 'utf8'));
  }
}
await hashFiles(bundle);
await writeFile(path.join(bundle, 'SHA256SUMS.json'), JSON.stringify(hashes, null, 2) + '\n');
const tarball = path.join(release, `crewbee-codex-${CODEX_ADAPTER_VERSION}.tgz`);
const tar = spawnSync('tar', ['-czf', tarball, '-C', release, 'crewbee-codex'], { encoding: 'utf8', windowsHide: true });
if (tar.status !== 0) throw new Error(`tar failed: ${tar.error?.message ?? tar.stderr}`);
// Archive validation checks exact file list and unpacked checksums in a new directory.
const unpacked = path.join(release, 'unpacked'); await mkdir(unpacked);
const extract = spawnSync('tar', ['-xzf', tarball, '-C', unpacked], { encoding: 'utf8', windowsHide: true });
if (extract.status !== 0) throw new Error(`tar verification failed: ${extract.stderr}`);
for (const [relative, hash] of Object.entries(hashes)) {
  if (sha256(await readFile(path.join(unpacked, 'crewbee-codex', relative), 'utf8')) !== hash) throw new Error(`Packed checksum mismatch: ${relative}`);
}
verifyCodexArtifact(path.join(unpacked, 'crewbee-codex/project'));
const smoke = spawnSync(process.execPath, [path.join(unpacked, 'crewbee-codex/bin/crewbee-codex.mjs'), '--help'], { encoding: 'utf8', cwd: unpacked, windowsHide: true });
if (smoke.status !== 0 || !smoke.stdout.includes('CrewBee Codex')) throw new Error(`Packed CLI smoke failed: ${smoke.stderr}`);
const report = { version: CODEX_ADAPTER_VERSION, tarball, files: Object.keys(hashes).length, unpackedChecksumVerification: true, standaloneCliSmoke: true, published: false };
await writeFile(path.join(release, 'pack-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
