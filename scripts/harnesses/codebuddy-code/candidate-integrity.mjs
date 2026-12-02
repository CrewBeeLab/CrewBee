import path from 'node:path';
import { readFile, readdir, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const previewVersion = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)-preview\.(?:0|[1-9]\d*)$/;
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function previewTag(version) {
  assert.ok(previewVersion.test(version), 'Expected independent X.Y.Z-preview.N adapter version');
  return `codebuddy-code-v${version}`;
}

/** Read and verify exactly the bytes that will be written to the candidate. */
export async function readValidatedCandidate(selected, evidence, artifactRoot, currentRevision) {
  if (evidence.status !== 'passed' || evidence.sourceClean !== true || evidence.sourceRevision !== currentRevision) {
    throw new Error('Candidate requires passing preflight from this clean source revision');
  }
  const root = await realpath(artifactRoot);
  const contained = async value => {
    const resolved = await realpath(value);
    const relative = path.relative(root, resolved);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Candidate path escapes artifact root');
    return resolved;
  };
  const report = JSON.parse(await readFile(await contained(selected.report), 'utf8'));
  const archivePath = await contained(selected.archive);
  if (await contained(report.archive) !== archivePath || report.contract.mode !== 'owner' || selected.mode !== 'owner') {
    throw new Error('Candidate archive/report/mode mismatch');
  }
  const bytes = await readFile(archivePath);
  const digest = sha256(bytes);
  if (selected.smoke?.status !== 'passed' || selected.smoke.archiveSha256 !== digest || selected.sha256 !== digest || report.sha256 !== digest) {
    throw new Error('Candidate changed since archive smoke');
  }
  return { report, bytes, sha256: digest, archiveName: path.basename(archivePath) };
}

export async function verifyDraftAssets(directory, { tag, archiveName, digest }) {
  assert.ok(typeof tag === 'string' && tag.startsWith('codebuddy-code-v'), 'CodeBuddy preview tag does not match the approved tag namespace');
  const version = tag.slice('codebuddy-code-v'.length);
  assert.equal(tag, previewTag(version), 'CodeBuddy preview tag does not match the approved tag namespace');
  const suffix = `-${version}.tar.gz`;
  const plugin = archiveName.slice(0, -suffix.length);
  assert.ok(/^crewbee-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(plugin) && archiveName.endsWith(suffix),
    'Invalid Owner archive filename');
  assert.match(digest, /^[a-f0-9]{64}$/, 'Missing upstream archive digest');
  const entries = await readdir(directory, { withFileTypes: true });
  assert.deepEqual(entries.map(entry => entry.name).sort(), ['SHA256SUMS', archiveName, 'release-notes.md', 'release-receipt.json'].sort(),
    'Unexpected files in the downloaded draft candidate');
  assert.ok(entries.every(entry => entry.isFile()), 'Draft assets must be regular files');
  assert.equal(await readFile(path.join(directory, 'SHA256SUMS'), 'utf8'), `${digest}  ${archiveName}\n`, 'Draft checksum receipt mismatch');
  assert.equal(sha256(await readFile(path.join(directory, archiveName))), digest, 'Draft archive digest mismatch');
}
