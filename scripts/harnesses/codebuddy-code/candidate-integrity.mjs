import path from 'node:path';
import { readFile, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';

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
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (selected.smoke?.status !== 'passed' || selected.smoke.archiveSha256 !== sha256 || selected.sha256 !== sha256 || report.sha256 !== sha256) {
    throw new Error('Candidate changed since archive smoke');
  }
  return { report, bytes, sha256, archiveName: path.basename(archivePath) };
}
