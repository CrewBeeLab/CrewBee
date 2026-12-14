import assert from 'node:assert/strict';
import { copyFileSync, constants, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { PACKAGE, REPOSITORY, REGISTRY, TAG, digest, readCandidate } from './release-asset.mjs';

export async function checkRegistry(candidate, request = fetch) {
  const version = candidate.manifest.version;
  const read = url => request(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
  try {
    const response = await read(REGISTRY + '/' + PACKAGE);
    if (response.status === 404) return { state: 'package-not-visible' };
    if (!response.ok) return { state: 'unavailable', status: response.status };
    const record = await response.json();
    if (record.name !== PACKAGE || !record.versions) return { state: 'unavailable', reason: 'invalid-packument' };
    const entry = record.versions[version];
    if (!entry) return { state: 'version-not-visible' };
    const tarball = REGISTRY + '/' + PACKAGE + '/-/' + candidate.filename;
    if (entry.name !== PACKAGE || entry.version !== version || entry.dist?.integrity !== candidate.integrity ||
        entry.dist.tarball !== tarball || entry.deprecated || entry.dsh?.bundle?.patch !== candidate.manifest.dsh.bundle.patch ||
        entry.engines?.dsh !== candidate.manifest.engines.dsh) return { state: 'version-conflict' };
    const archive = await read(tarball);
    if (!archive.ok) return { state: 'unavailable', status: archive.status };
    const bytes = Buffer.from(await archive.arrayBuffer());
    if (bytes.length !== candidate.size || digest(bytes) !== candidate.sha256) return { state: 'version-conflict' };
    const publishTimestamp = Math.floor(Date.parse(record.time?.[version]) / 1000);
    if (!Number.isSafeInteger(publishTimestamp) || publishTimestamp <= 0) {
      return { state: 'unavailable', reason: 'missing-publish-time' };
    }
    return { state: 'published-match', tarball, publishTimestamp, previewMatches: record['dist-tags']?.[TAG] === version };
  } catch {
    return { state: 'unavailable', reason: 'registry-read-failed' };
  }
}

export function planRelease(candidate, registry = { state: 'not-checked' }) {
  const version = candidate.manifest.version;
  const blocked = [];
  const block = (code, reason) => blocked.push({ code, reason });
  const source = candidate.provenance;
  if (source.dirty) block('SOURCE_TREE_DIRTY', 'Rebuild from a clean checkout before reviewing publication.');
  if (source.event !== 'push' || source.ref !== 'refs/heads/main') {
    block('SOURCE_NOT_MAIN_PUSH', 'Use a verified main push artifact for publication.');
  }
  if (!candidate.native) block('NATIVE_VERIFICATION_MISSING', 'Verify the same archive with the pinned DSH host.');
  if (registry.state === 'not-checked' || registry.state === 'unavailable') {
    block('REGISTRY_UNCONFIRMED', 'Run the public registry check before publishing.');
  }
  if (registry.state === 'version-conflict') {
    block('REGISTRY_VERSION_CONFLICT', 'Different or incompatible public bytes use this exact version. Review and choose a new preview version.');
  }
  if (registry.state === 'published-match') {
    block('VERSION_ALREADY_PUBLISHED', 'The exact version is already public. Retain its immutable tarball.');
    if (!registry.previewMatches) block('PREVIEW_TAG_DIFFERS', 'Check the npm preview tag with the package maintainer.');
  }
  block('MAINTAINER_APPROVAL_REQUIRED', 'The release owner must approve publication and verify npm package permissions and GitHub access.');
  const entry = {
    name: PACKAGE,
    title: 'CrewBee for DeepSeek Harness',
    description: candidate.manifest.description,
    author: 'CrewBeeLab',
    homepage: candidate.manifest.homepage,
    repository: { url: REPOSITORY, directory: candidate.manifest.repository.directory },
    versions: [{ version, source: { type: 'npm' }, engines: { dsh: candidate.manifest.engines.dsh } }],
  };
  const indexReady = !source.dirty && Boolean(candidate.native) && registry.state === 'published-match' && registry.previewMatches;
  if (indexReady) entry.versions[0].publishTimestamp = registry.publishTimestamp;
  return {
    format: 1,
    mode: 'dry-run',
    status: 'blocked',
    artifact: { filename: candidate.filename, version, sha256: candidate.sha256, integrity: candidate.integrity },
    source,
    registry,
    npmDistTag: TAG,
    githubTag: 'deepseek-harness-v' + version,
    officialCatalog: 'no-public-submission-found',
    discover: { ready: indexReady, entry },
    blocked,
  };
}

export function writeMaterials(out, candidate, plan) {
  mkdirSync(out);
  const copy = path.join(out, candidate.filename);
  copyFileSync(candidate.file, copy, constants.COPYFILE_EXCL);
  assert.equal(digest(readFileSync(copy)), candidate.sha256, 'Candidate changed while preparing release materials');
  const write = (name, content) => writeFileSync(path.join(out, name), content + '\n', { flag: 'wx' });
  write('release-plan.json', JSON.stringify(plan, null, 2));
  write('SHA256SUMS', candidate.sha256 + '  ' + candidate.filename);
  write('RELEASE-NOTES.md', [
    '# CrewBee for DeepSeek Harness ' + plan.artifact.version,
    'Read-only Team presets for DSH Web ' + candidate.manifest.engines.dsh + '.',
    'Source commit: ' + plan.source.commit,
    'GitHub prerelease tag: ' + plan.githubTag,
    'npm dist-tag: ' + plan.npmDistTag,
    '',
    '`dsh plugin --profile web add ./' + candidate.filename + ' --ignore-scripts`',
    '',
    'Start Web and choose the Research Preview Leader in a fresh session.',
    'Current limitations and removal instructions are in the package README.',
  ].join('\n'));
  write('COMMUNITY.md', [
    '# Community discovery',
    'GitHub topic: `dsh-plugin`.',
    'Proposed publisher: CrewBeeLab.',
    'Maintainers can add the topic and link to the verified release after approval.',
    'For Discover use an HTTPS index containing the verified npm version and its registry publication time.',
    'DeepSeek’s official bundled catalog has no public submission route identified in the checked documentation.',
  ].join('\n'));
  const index = { format: 1, title: 'CrewBee Plugins', plugins: [plan.discover.entry] };
  write(plan.discover.ready ? 'discover-index.json' : 'discover-index.draft.json', JSON.stringify(index, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const { values } = parseArgs({ options: {
      artifact: { type: 'string' }, commit: { type: 'string' }, out: { type: 'string' },
      'check-registry': { type: 'boolean' },
    } });
    if (!values.artifact || !values.commit) throw new Error('Expected --artifact <directory> --commit <sha>');
    const candidate = readCandidate(path.resolve(values.artifact), values.commit);
    const registry = values['check-registry'] ? await checkRegistry(candidate) : undefined;
    const plan = planRelease(candidate, registry);
    if (values.out) writeMaterials(path.resolve(values.out), candidate, plan);
    console.log(JSON.stringify(plan, null, 2));
  } catch (error) {
    console.log(JSON.stringify({ format: 1, mode: 'dry-run', status: 'blocked',
      blocked: [{ code: 'CANDIDATE_OR_OUTPUT_INVALID', reason: error.message }] }, null, 2));
    process.exitCode = 1;
  }
}
