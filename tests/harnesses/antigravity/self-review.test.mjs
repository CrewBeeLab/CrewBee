import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cp, readFile, writeFile, mkdir, readdir, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildAdapter, createArtifactDirectory, artifactRoot, root } from '../../../scripts/harnesses/antigravity/build.mjs';
import { packageTeam } from '../../../scripts/harnesses/antigravity/package.mjs';
import { verifyPackage } from '../../../scripts/harnesses/antigravity/verify-package.mjs';

const { modulePath } = await buildAdapter();
const { loadAntigravityTeam, projectAntigravityTeam } = await import(pathToFileURL(modulePath).href);
const example = path.join(root, 'integrations/antigravity/example-teams/audit-team');
const team = loadAntigravityTeam(example);
const project = value => projectAntigravityTeam(value, { routing: 'owner-mediated' });
async function sourceCopy() {
  const directory = await createArtifactDirectory('review-source-');
  await cp(example, directory, { recursive: true });
  return directory;
}

test('strict loader rejects prose outside sections and duplicate sections; keeps supported custom body', async () => {
  const directory = await sourceCopy();
  const file = path.join(directory, 'audit-scout.agent.md');
  const original = await readFile(file, 'utf8');
  for (const invalid of [original.replace('## Reporting requirements', 'UNSECTIONED'), original + '\n## Reporting requirements\nDUPLICATE']) {
    await writeFile(file, invalid);
    assert.throws(() => loadAntigravityTeam(directory), /agent_profile_load_failed/);
  }
  await writeFile(file, original + '\n## Custom audit evidence\nBODY-UNIQUE-REVIEW\n');
  const bundle = project(loadAntigravityTeam(directory));
  assert.match(bundle.files['agents/audit-scout.md'], /BODY-UNIQUE-REVIEW/);
  assert.match(bundle.files['agents/audit-scout.md'], /Include task ID, exact inspected file paths/);
});

test('missing declared member blocks export even if the shared validator labels it a warning', () => {
  const copy = structuredClone(team);
  copy.manifest.members['absent-worker'] = Object.values(copy.manifest.members)[0];
  assert.throws(() => project(copy), /team_member_missing/);
});

test('custom consult and handoff descriptions reach the projected prompt', () => {
  const copy = structuredClone(team);
  const scout = copy.agents.find(agent => agent.metadata.id === 'audit-scout');
  scout.collaboration.defaultConsults = [{ agentRef: 'audit-leader', description: 'CONSULT-UNIQUE-REVIEW' }];
  scout.collaboration.defaultHandoffs = [{ agentRef: 'audit-reviewer', description: 'HANDOFF-UNIQUE-REVIEW' }];
  const prompt = project(copy).files['agents/audit-scout.md'];
  assert.match(prompt, /CONSULT-UNIQUE-REVIEW/);
  assert.match(prompt, /HANDOFF-UNIQUE-REVIEW/);
});

test('output ancestor junction is rejected without writing into its target', async () => {
  const directory = await createArtifactDirectory('review-output-');
  const scriptDirectory = path.join(directory, 'scripts/harnesses/antigravity');
  await mkdir(scriptDirectory, { recursive: true });
  await cp(path.join(root, 'scripts/harnesses/antigravity/build.mjs'), path.join(scriptDirectory, 'build.mjs'));
  const target = await createArtifactDirectory('review-link-target-');
  await writeFile(path.join(target, 'keep.txt'), 'KEEP');
  await symlink(target, path.join(directory, 'integrations'), 'junction');
  const isolated = await import(pathToFileURL(path.join(scriptDirectory, 'build.mjs')).href);
  await assert.rejects(isolated.createArtifactDirectory('review-'), /real directories/);
  assert.deepEqual(await readdir(target), ['keep.txt']);
  assert.equal(await readFile(path.join(target, 'keep.txt'), 'utf8'), 'KEEP');
});

test('new candidate archive contains only allowed files; rehashed extra content is rejected', async () => {
  const candidate = await packageTeam(example);
  const verified = await verifyPackage(candidate.pluginDirectory);
  assert.equal(verified.agents, 4);
  const listing = spawnSync('tar', ['-tzf', candidate.archive], { encoding: 'utf8' });
  assert.equal(listing.status, 0, listing.stderr);
  const hashesFile = path.join(candidate.pluginDirectory, 'checksums.json');
  const hashes = JSON.parse(await readFile(hashesFile, 'utf8'));
  assert.deepEqual(listing.stdout.trim().split(/\r?\n/).sort(), [...Object.keys(hashes), 'checksums.json'].map(name => `crewbee-audit-team/${name}`).sort());
  assert.equal((await readdir(path.dirname(candidate.archive))).some(name => name.endsWith('.partial')), false);
  const tampered = await createArtifactDirectory('review-extra-');
  await cp(candidate.pluginDirectory, tampered, { recursive: true });
  const body = 'NOT-A-SECRET-TEST-FIXTURE';
  await writeFile(path.join(tampered, 'private.txt'), body);
  hashes['private.txt'] = createHash('sha256').update(body).digest('hex');
  await writeFile(path.join(tampered, 'checksums.json'), JSON.stringify(hashes));
  await assert.rejects(verifyPackage(tampered), /release allowlist mismatch/);
  const links = await createArtifactDirectory('review-root-link-');
  await symlink(candidate.pluginDirectory, path.join(links, 'bundle'), 'junction');
  await assert.rejects(verifyPackage(path.join(links, 'bundle')), /real directory/);
});

test('tar failure leaves no final archive or checksum sidecar', async () => {
  const source = await sourceCopy();
  const id = `archive-failure-${path.basename(source).split('-').at(-1).toLowerCase()}`;
  const manifestPath = path.join(source, 'team.manifest.yaml');
  const manifest = await readFile(manifestPath, 'utf8');
  await writeFile(manifestPath, manifest.replace(/^id: audit-team$/m, `id: ${id}`));
  const savedPath = process.env.PATH;
  try {
    process.env.PATH = '';
    await assert.rejects(packageTeam(source), /tar failed/);
  } finally {
    if (savedPath === undefined) delete process.env.PATH; else process.env.PATH = savedPath;
  }
  // Other test workers also write package directories during this call.
  const created = (await readdir(artifactRoot)).filter(name =>
    name.startsWith('package-') && existsSync(path.join(artifactRoot, name, `crewbee-${id}`)),
  );
  assert.equal(created.length, 1);
  assert.equal((await readdir(path.join(artifactRoot, created[0]))).some(name => /\.tgz(?:\.sha256)?$/.test(name)), false);
});
