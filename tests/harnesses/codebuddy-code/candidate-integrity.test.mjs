import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir, mkdtemp, readFile, writeFile, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readValidatedCandidate } from '../../../scripts/harnesses/codebuddy-code/candidate-integrity.mjs';

const artifacts = fileURLToPath(new URL('../../../integrations/codebuddy-code/.artifacts/', import.meta.url));
async function fixture() {
  await mkdir(artifacts, { recursive:true });
  const directory = await mkdtemp(path.join(artifacts, 'candidate-regression-'));
  const archive = path.join(directory, 'example.tar.gz');
  // Byte-integrity fixture only, not a host/package smoke test.
  const bytes = Buffer.from('validated archive byte fixture');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  await writeFile(archive, bytes, { flag:'wx' });
  const report = path.join(directory, 'pack-report.json');
  await writeFile(report, JSON.stringify({ archive, sha256, contract:{ mode:'owner' } }), { flag:'wx' });
  return { directory, selected:{ archive, report, mode:'owner', sha256, smoke:{ status:'passed', archiveSha256:sha256 } },
    evidence:{ status:'passed', sourceRevision:'revision-a', sourceClean:true } };
}
test('self-review: candidate verifies bytes and returns the verified snapshot', async () => {
  const f = await fixture();
  const valid = await readValidatedCandidate(f.selected, f.evidence, f.directory, 'revision-a');
  await writeFile(f.selected.archive, 'changed after validation');
  assert.equal(valid.bytes.toString(), 'validated archive byte fixture');
  await assert.rejects(readValidatedCandidate(f.selected, f.evidence, f.directory, 'revision-a'), /changed since archive smoke/);
});
test('self-review: stale or dirty evidence cannot prepare a candidate', async () => {
  const f = await fixture();
  await assert.rejects(readValidatedCandidate(f.selected, f.evidence, f.directory, 'revision-b'), /clean source revision/);
  await assert.rejects(readValidatedCandidate(f.selected, { ...f.evidence, sourceClean:false }, f.directory, 'revision-a'), /clean source revision/);
  await assert.rejects(readValidatedCandidate(f.selected, { ...f.evidence, sourceRevision:undefined }, f.directory, 'revision-a'), /clean source revision/);
});
test('self-review: report substitution and symlink escapes are rejected', async () => {
  const f = await fixture();
  const original = JSON.parse(await readFile(f.selected.report, 'utf8'));
  await writeFile(f.selected.report, JSON.stringify({ ...original, contract:{ mode:'direct-preview' } }));
  await assert.rejects(readValidatedCandidate(f.selected, f.evidence, f.directory, 'revision-a'), /mode mismatch/);
  const other = await fixture();
  const link = path.join(f.directory, 'external');
  await symlink(other.directory, link, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(readValidatedCandidate({ ...f.selected, report:path.join(link, 'pack-report.json') }, f.evidence, f.directory, 'revision-a'), /escapes artifact root/);
});
