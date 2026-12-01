import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { artifactRoot } from '../../../scripts/harnesses/copilot-cli/build.mjs';
import { writeProjection, inventory } from '../../../scripts/harnesses/copilot-cli/package.mjs';
import { auditUpgrade } from '../../../scripts/harnesses/copilot-cli/upgrade-audit.mjs';

mkdirSync(artifactRoot, { recursive: true });
const run = mkdtempSync(resolve(artifactRoot, 'upgrade-audit-'));
const baseline = resolve(run, 'v1');
const local = resolve(run, 'v1-custom');
const incoming = resolve(run, 'v2');
// Deliberately opaque raw content: unknown fields, comments, BOM and CRLF survive.
const role = '\uFEFF---\r\nname: reviewer\r\nx-owner-field: [keep, verbatim]\r\n---\r\n# Role\r\nReview independently.\r\n';
const customRole = role.replace('Review independently.', 'CB_CUSTOM_REVIEW; review independently.');
const policy = '# original comment\r\nworking_rules: [independent-review]\r\nx-future-policy: {opaque: true}\r\n';
writeProjection(baseline, { 'reviewer.agent.md': role, 'team.policy.yaml': policy, 'unchanged.md': 'same', 'upstream.md': 'v1', 'deleted.md': 'base' });
writeProjection(local, { 'reviewer.agent.md': customRole, 'team.policy.yaml': policy.replace('independent-review', 'CB_CUSTOM_RULE'), 'unchanged.md': 'same', 'upstream.md': 'v1', 'deleted.md': 'user changed', 'custom-only.md': 'unknown raw user file' });
writeProjection(incoming, { 'reviewer.agent.md': role.replace('Review independently.', 'v2 independent default.'), 'team.policy.yaml': policy, 'unchanged.md': 'same', 'upstream.md': 'v2' });

test('v1 customization vs v2 reports conflicting edits/deletions and preserves unknown raw content', () => {
  const before = [baseline, local, incoming].map(inventory);
  const report = auditUpgrade(baseline, local, incoming);
  const dispositions = Object.fromEntries(report.entries.map(entry => [entry.path, entry.disposition]));
  assert.deepEqual(dispositions, { 'custom-only.md': 'preserve-local', 'deleted.md': 'conflict',
    'reviewer.agent.md': 'conflict', 'team.policy.yaml': 'preserve-local', 'unchanged.md': 'unchanged', 'upstream.md': 'take-incoming' });
  assert.equal(report.conflicts, 2);
  assert.equal(report.requiresReview, true);
  assert.deepEqual([baseline, local, incoming].map(inventory), before);
  assert.deepEqual(readFileSync(resolve(local, 'reviewer.agent.md')), Buffer.from(customRole));
  writeFileSync(resolve(run, 'audit.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
});

test('explicit local-win snapshot and rollback retain exact bytes without replacing existing output', () => {
  // Simulated human decision, not automatic merge or host reload.
  const chosen = resolve(run, 'resolved-local-win');
  const files = Object.fromEntries(Object.keys(inventory(local)).map(path => [path, readFileSync(resolve(local, path))]));
  files['upstream.md'] = readFileSync(resolve(incoming, 'upstream.md'));
  writeProjection(chosen, files);
  assert.equal(auditUpgrade(baseline, chosen, chosen).conflicts, 0);
  assert.deepEqual(readFileSync(resolve(chosen, 'reviewer.agent.md')), Buffer.from(customRole));
  const rollback = resolve(run, 'rollback-custom-v1');
  writeProjection(rollback, Object.fromEntries(Object.keys(inventory(local)).map(path => [path, readFileSync(resolve(local, path))])));
  assert.deepEqual(inventory(rollback), inventory(local));
  assert.throws(() => writeProjection(local, files), /EEXIST/);
});

test('read-only CLI emits conflict exit code without changing snapshots', () => {
  const before = inventory(local);
  const result = spawnSync(process.execPath, ['scripts/harnesses/copilot-cli/upgrade-audit.mjs', baseline, local, incoming], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 2);
  assert.equal(JSON.parse(result.stdout).conflicts, 2);
  assert.deepEqual(inventory(local), before);
});
