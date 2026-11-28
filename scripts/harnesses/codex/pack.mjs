// Local packaging only. Deliberately no npm publish, install hooks, registry mutation or root build.
import { mkdtemp, mkdir, copyFile, readFile, writeFile, readdir, lstat, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ESM resolves static imports before evaluating build.mjs. Load only after it finishes.
await import('./build.mjs');
const { CODEX_ADAPTER_VERSION, loadCodexLibrary, projectCodexTeam, writeCodexArtifact, verifyCodexArtifact } = await import('../../../integrations/codex/.artifacts/build/adapter.mjs');

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const releases = path.join(root, 'integrations/codex/.artifacts/releases');
await mkdir(releases, { recursive: true });
const release = await mkdtemp(path.join(releases, `${CODEX_ADAPTER_VERSION}-`));
const bundle = path.join(release, 'crewbee-codex'); await mkdir(bundle);
const config = path.join(release, 'fixture-global'); await mkdir(config);
await writeFile(path.join(config, 'crewbee.json'), JSON.stringify({ teams: [{ id: 'coding-team', enabled: true }] }));
const library = loadCodexLibrary(config, release);
const team = library.teams.find((candidate) => candidate.manifest.id === 'coding-team');
if (library.loadIssues?.length || !team || library.teams.length !== 1) throw new Error('Package fixture must load exactly coding-team without diagnostics');
const projection = projectCodexTeam(team, { mode: 'guidance' });
writeCodexArtifact(projection, path.join(bundle, 'project'));
verifyCodexArtifact(path.join(bundle, 'project'));
await mkdir(path.join(bundle, 'bin'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/cli.mjs'), path.join(bundle, 'bin/crewbee-codex.mjs'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/adapter.mjs'), path.join(bundle, 'bin/adapter.mjs'));
// Explicit reviewed inputs only: future notes, caches or symlinked files are not package inputs.
async function copyInput(relative, target) {
  const source = path.join(root, relative);
  for (let cursor = source; cursor !== root; cursor = path.dirname(cursor)) {
    if ((await lstat(cursor)).isSymbolicLink()) throw new Error(`Symlink package input: ${relative}`);
  }
  if (!(await lstat(source)).isFile()) throw new Error(`Non-file package input: ${relative}`);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(source, target);
}
const documents = [
  'collaboration.md', 'design.md', 'integration-requests.md', 'release.md',
  'research.md', 'resume.md', 'status.md',
  'evidence/host-probe.json', 'evidence/loop-2026-11-28.json',
  'evidence/resume-preflight-2026-11-29.json',
];
for (const file of documents) await copyInput(`docs/harnesses/codex/${file}`, path.join(bundle, 'docs', file));
// Repository README links/commands assume a source checkout and are not a portable package guide.
await writeFile(path.join(bundle, 'README.md'), '# CrewBee Codex preview\n\nUncertified review candidate; not an installer or a supported host release.\n\nRead [status](docs/status.md) and [release limits](docs/release.md). Repository build and experiment commands in those historical documents require the source checkout; they are not package commands. Local Codex integration and acceptance remain paused.\n\n`bin/crewbee-codex.mjs` is the standalone CLI. `project/` contains generated roles and a Leader skill; `plugin/` distributes only the skill and does not install the roles. No user configuration is modified.\n', { flag: 'wx' });
await mkdir(path.join(bundle, 'licenses'));
for (const [from, to] of [['LICENSE', 'CrewBee-LICENSE'], ['node_modules/yaml/LICENSE', 'yaml-LICENSE'], ['node_modules/zod/LICENSE', 'zod-LICENSE']]) {
  await copyInput(from, path.join(bundle, 'licenses', to));
}
// Plugin distributes the entry workflow. Roles remain explicit project assets, not plugin-discovered agents.
for (const [relative, content] of Object.entries(projection.files)) {
  if (!relative.startsWith('.agents/skills/')) continue;
  const target = path.join(bundle, 'plugin/skills', relative.slice('.agents/skills/'.length));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content, { flag: 'wx' });
}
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
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function hashFiles(dir, prefix = '', hashes = {}) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix + entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Symlink package content: ${relative}`);
    if (entry.isDirectory()) await hashFiles(path.join(dir, entry.name), relative + '/', hashes);
    else if (entry.isFile()) hashes[relative] = digest(await readFile(path.join(dir, entry.name)));
    else throw new Error(`Non-file package content: ${relative}`);
  }
  return hashes;
}
const hashes = await hashFiles(bundle);
await writeFile(path.join(bundle, 'SHA256SUMS.json'), JSON.stringify(hashes, null, 2) + '\n');
const tarball = path.join(release, `crewbee-codex-${CODEX_ADAPTER_VERSION}.tgz`);
const pendingTarball = tarball + '.pending';
const tar = spawnSync('tar', ['-czf', pendingTarball, '-C', release, 'crewbee-codex'], { encoding: 'utf8', windowsHide: true });
if (tar.status !== 0) throw new Error(`tar failed: ${tar.error?.message ?? tar.stderr}`);
// Archive validation checks exact file list and unpacked checksums in a new directory.
const unpacked = path.join(release, 'unpacked'); await mkdir(unpacked);
const extract = spawnSync('tar', ['-xzf', pendingTarball, '-C', unpacked], { encoding: 'utf8', windowsHide: true });
if (extract.status !== 0) throw new Error(`tar verification failed: ${extract.stderr}`);
const expected = { ...hashes, 'SHA256SUMS.json': digest(await readFile(path.join(bundle, 'SHA256SUMS.json'))) };
const actual = await hashFiles(unpacked);
const expectedPaths = Object.keys(expected).map((file) => `crewbee-codex/${file}`).sort();
if (JSON.stringify(Object.keys(actual).sort()) !== JSON.stringify(expectedPaths)) throw new Error('Packed file list mismatch');
for (const [relative, hash] of Object.entries(expected)) {
  if (actual[`crewbee-codex/${relative}`] !== hash) throw new Error(`Packed checksum mismatch: ${relative}`);
}
verifyCodexArtifact(path.join(unpacked, 'crewbee-codex/project'));
const smoke = spawnSync(process.execPath, [path.join(unpacked, 'crewbee-codex/bin/crewbee-codex.mjs'), '--help'], { encoding: 'utf8', cwd: unpacked, windowsHide: true });
if (smoke.status !== 0 || !smoke.stdout.includes('CrewBee Codex')) throw new Error(`Packed CLI smoke failed: ${smoke.stderr}`);
// Failed candidates remain .pending for diagnosis; only a verified archive gets a .tgz name.
await rename(pendingTarball, tarball);
const report = { version: CODEX_ADAPTER_VERSION, tarball, files: Object.keys(hashes).length, unpackedChecksumVerification: true, standaloneCliSmoke: true, published: false };
await writeFile(path.join(release, 'pack-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
