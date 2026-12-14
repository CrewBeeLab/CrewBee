import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { artifactRoot } from '../../../scripts/harnesses/copilot-cli/build.mjs';
import { writeProjection, inventory, archiveProjection } from '../../../scripts/harnesses/copilot-cli/package.mjs';
import { auditUpgrade } from '../../../scripts/harnesses/copilot-cli/upgrade-audit.mjs';

mkdirSync(artifactRoot, { recursive: true });
const root = mkdtempSync(resolve(artifactRoot, 'review-boundaries-'));

test('reject unsafe/aliasing outputs before creating a partial projection', () => {
  const cases = [
    { 'ok.md': 'good', '../escape': 'bad' },
    { 'ok.md': 'good', 'file:stream': 'bad' },
    { 'ok.md': 'good', 'a/./b': 'bad' },
    { 'ok.md': 'good', 'file.': 'bad' },
    { 'ok.md': 'good', 'CON.txt': 'bad' },
    { 'ok.md': 'good', 'A.md': 'one', 'a.md': 'two' },
    { 'ok.md': 'good', 'dir': 'one', 'dir/child': 'two' },
    { 'ok.md': 'good', 'invalid.md': null },
  ];
  for (const [i, files] of cases.entries()) {
    const output = resolve(root, 'invalid-' + i);
    assert.throws(() => writeProjection(output, files));
    assert.equal(existsSync(output), false);
  }
  const output = resolve(root, 'valid');
  writeProjection(output, { 'nested/file.md': Buffer.from('custom bytes') });
  assert.throws(() => writeProjection(output, {}), /EEXIST/);
  assert.equal(readFileSync(resolve(output, 'nested/file.md'), 'utf8'), 'custom bytes');
});

test('inventory and upgrade report preserve prototype-named files and missing-file nulls', () => {
  const dirs = ['base', 'local', 'incoming'].map(name => resolve(root, name));
  for (const dir of dirs) writeProjection(dir, {});
  writeFileSync(resolve(dirs[0], '__proto__'), 'base');
  writeFileSync(resolve(dirs[1], '__proto__'), 'custom');
  writeFileSync(resolve(dirs[2], '__proto__'), 'incoming');
  writeFileSync(resolve(dirs[1], 'constructor'), 'unknown local file');
  const before = dirs.map(inventory);
  assert.equal(Object.hasOwn(before[0], '__proto__'), true);
  const result = auditUpgrade(...dirs);
  const proto = result.entries.find(entry => entry.path === '__proto__');
  assert.equal(proto.disposition, 'conflict');
  const constructor = result.entries.find(entry => entry.path === 'constructor');
  assert.equal(constructor.baseHash, null);
  assert.equal(constructor.incomingHash, null);
  assert.equal(constructor.disposition, 'preserve-local');
  assert.deepEqual(dirs.map(inventory), before);
});

test('reject linked snapshot roots and nested directories without traversing their content', () => {
  const target = resolve(root, 'link-target');
  writeProjection(target, { 'private-sentinel.txt': 'not inventory input' });
  const alias = resolve(root, 'root-alias');
  symlinkSync(target, alias, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => inventory(alias), /symlink/);
  const nested = resolve(root, 'nested-link');
  writeProjection(nested, {});
  symlinkSync(target, resolve(nested, 'link'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => inventory(nested), /Symlinks/);
});

test('tar failure leaves only visibly incomplete output, never a final archive', () => {
  const archive = resolve(root, 'failed.tgz');
  assert.throws(() => archiveProjection(resolve(root, 'missing-input'), archive));
  assert.equal(existsSync(archive), false);
  assert.equal(existsSync(archive + '.sha256'), false);
  assert.equal(existsSync(archive + '.incomplete'), true);
});

test('successful archive contains only projection files and never replaces an existing candidate', () => {
  const source = resolve(root, 'archive-input');
  writeProjection(source, { 'plugin.json': '{"name":"fixture"}', 'nested/role.md': 'role' });
  writeFileSync(resolve(root, 'outside-private-sentinel.txt'), 'not in package');
  const archive = resolve(root, 'candidate.tgz');
  const hash = archiveProjection(source, archive);
  assert.equal(hash, createHash('sha256').update(readFileSync(archive)).digest('hex'));
  assert.equal(existsSync(archive + '.incomplete'), false);
  const unpack = resolve(root, 'unpacked'); mkdirSync(unpack);
  const extraction = spawnSync('tar', ['-xzf', archive, '-C', unpack], { encoding: 'utf8', windowsHide: true });
  assert.equal(extraction.status, 0, extraction.stderr);
  assert.deepEqual(inventory(unpack), inventory(source));
  const before = readFileSync(archive);
  assert.throws(() => archiveProjection(source, archive), /already exists/);
  assert.deepEqual(readFileSync(archive), before);
});
