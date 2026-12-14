import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const adapter = await import(pathToFileURL(process.env.KIMI_ADAPTER_BUNDLE));
const source = adapter.loadKimiTeam('integrations/kimi-code/example-team');
const bindings = JSON.parse(readFileSync('integrations/kimi-code/bindings.json', 'utf8'));
const license = readFileSync('LICENSE', 'utf8').replaceAll('\r\n', '\n');
const packageScript = 'scripts/harnesses/kimi-code/package.py';
const releaseScript = 'scripts/harnesses/kimi-code/release.py';
const python = process.env.PYTHON ?? 'python';
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const runPython = (args) => spawnSync(python, args, { encoding: 'utf8', windowsHide: true });

function candidate() {
  const directory = mkdtempSync(path.join(process.env.KIMI_TEST_ROOT, 'release-'));
  const plugin = path.join(directory, 'plugin');
  const bundle = adapter.projectKimiReleaseSample(source, bindings, license);
  adapter.writeKimiBundle(bundle, plugin);
  adapter.verifyKimiBundle(plugin);
  const archive = path.join(directory, `${bundle.pluginId}-${adapter.ADAPTER_VERSION}.zip`);
  const result = runPython([packageScript, plugin, archive]);
  assert.equal(result.status, 0, result.stderr);
  const verification = path.join(directory, 'verification.json');
  writeFileSync(verification, JSON.stringify({
    schemaVersion: 1,
    sourceClean: true,
    sourceCommit: 'a'.repeat(40),
    archiveSha256: hash(readFileSync(archive)),
    nativeHostRun: false,
    checks: ['isolated-typecheck', 'node-tests', 'cli-list', 'cli-export', 'content-hashes', 'zip-readback'],
  }));
  return { directory, archive, plugin, verification, bundle };
}

function plan(archive, ...args) {
  const result = runPython([releaseScript, '--archive', archive, ...args]);
  return { status: result.status, plan: JSON.parse(result.stdout) };
}

test('the repository sample ZIP contains its exact MIT notice plus native metadata', () => {
  const { archive, bundle, plugin } = candidate();
  const result = runPython(['-c', 'import sys, zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("LICENSE"))', archive]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, license);
  const manifest = JSON.parse(bundle.files['kimi.plugin.json']);
  assert.equal(manifest.license, 'MIT');
  assert.equal(manifest.author.name, 'CrewBee');
  assert.equal(manifest.interface.displayName, 'CrewBee Audit Team');
  assert.equal(JSON.parse(bundle.files['crewbee.projection.json']).fileSha256.LICENSE, hash(license));
  const custom = adapter.projectKimiTeam(source, bindings);
  assert.equal(Object.hasOwn(custom.files, 'LICENSE'), false);
  assert.equal(Object.hasOwn(JSON.parse(custom.files['kimi.plugin.json']), 'license'), false);

  const wrongLicense = 'MIT License\nThis does not contain the repository license.\n';
  const projection = JSON.parse(bundle.files['crewbee.projection.json']);
  projection.fileSha256.LICENSE = hash(wrongLicense);
  writeFileSync(path.join(plugin, 'LICENSE'), wrongLicense);
  writeFileSync(path.join(plugin, 'crewbee.projection.json'), JSON.stringify(projection));
  const wrongArchive = path.join(path.dirname(archive), 'wrong-license.zip');
  const packageResult = runPython([packageScript, plugin, wrongArchive]);
  assert.notEqual(packageResult.status, 0);
  assert.match(packageResult.stderr, /Invalid sample license/);
  assert.equal(existsSync(wrongArchive), false);
});

test('an installed preview.1 can be compared with the licensed release candidate', () => {
  const { directory, plugin } = candidate();
  const prior = path.join(directory, 'prior');
  const old = adapter.projectKimiTeam(source, bindings);
  const native = JSON.parse(old.files['kimi.plugin.json']);
  const projection = JSON.parse(old.files['crewbee.projection.json']);
  native.version = '0.1.0-preview.1';
  old.files['kimi.plugin.json'] = JSON.stringify(native);
  projection.adapterVersion = native.version;
  projection.fileSha256['kimi.plugin.json'] = hash(old.files['kimi.plugin.json']);
  old.files['crewbee.projection.json'] = JSON.stringify(projection);
  adapter.writeKimiBundle(old, prior);
  const installed = path.join(directory, 'installed');
  cpSync(prior, installed, { recursive: true });
  const preflight = adapter.preflightKimiReinstall(installed, prior, plugin);
  assert.deepEqual(preflight.candidateChangedFiles, ['LICENSE', 'crewbee.projection.json', 'kimi.plugin.json']);
  assert.equal(existsSync(path.join(installed, 'LICENSE')), false);
});

test('release preflight creates review materials and keeps both remote channels blocked', () => {
  const { archive, directory } = candidate();
  const result = plan(archive, '--write-review-materials');
  assert.equal(result.status, 0);
  assert.equal(result.plan.localValidation, 'passed');
  assert.equal(result.plan.remoteWrites, false);
  assert.equal(result.plan.release.tag, `crewbee-kimi-code-v${adapter.ADAPTER_VERSION}`);
  assert.equal(result.plan.release.files.filter(name => name.startsWith('agents/')).length, 4);
  assert.equal(result.plan.githubRelease.status, 'blocked');
  assert.equal(result.plan.officialMarketplace.status, 'blocked');
  const review = path.join(directory, 'release-notes.md');
  const original = readFileSync(review, 'utf8');
  assert.match(original, /Kimi Work offers/);
  assert.equal(plan(archive, '--write-review-materials').status, 1);
  assert.equal(readFileSync(review, 'utf8'), original);
});

test('preflight blocks a root release tag, a mismatched build receipt and missing inputs', () => {
  const { archive, verification, directory } = candidate();
  const tag = plan(archive, '--tag', 'v0.1.0');
  assert.equal(tag.status, 1);
  assert.ok(tag.plan.githubRelease.blockers.some(entry => entry.code === 'invalid_tag'));
  const input = JSON.parse(readFileSync(verification));
  writeFileSync(verification, JSON.stringify({ ...input, sourceClean: false }));
  assert.ok(plan(archive).plan.githubRelease.blockers.some(entry => entry.code === 'dirty_source'));
  writeFileSync(verification, JSON.stringify({ ...input, archiveSha256: '0'.repeat(64) }));
  const receipt = plan(archive);
  assert.equal(receipt.status, 1);
  assert.ok(receipt.plan.githubRelease.blockers.some(entry => entry.code === 'invalid_verification_receipt'));
  const missing = plan(path.join(directory, 'missing.zip'), '--write-review-materials');
  assert.equal(missing.status, 1);
  assert.ok(missing.plan.githubRelease.blockers.some(entry => entry.code === 'missing_archive'));
  assert.ok(missing.plan.githubRelease.blockers.some(entry => entry.code === 'missing_checksum'));
  assert.equal(existsSync(path.join(directory, 'release-plan.json')), false);
});

test('preflight rejects extra ZIP entries and modified content even with a matching outer checksum', () => {
  const rewriteZip = `
import sys, zipfile
from pathlib import Path
p = Path(sys.argv[1])
with zipfile.ZipFile(p) as archive:
    files = [(entry, archive.read(entry)) for entry in archive.infolist()]
with zipfile.ZipFile(p, "w") as archive:
    for entry, data in files:
        archive.writestr(entry, b"modified content" if sys.argv[2] == "tamper" and entry.filename == "LICENSE" else data)
    if sys.argv[2] == "extra":
        extra = zipfile.ZipInfo("../unexpected.txt")
        extra.external_attr = 0o100644 << 16
        archive.writestr(extra, b"fixture")
`;
  for (const [mode, diagnostic] of [['extra', /ZIP inventory/], ['tamper', /Modified generated file: LICENSE/]]) {
    const { archive } = candidate();
    const result = runPython(['-c', rewriteZip, archive, mode]);
    assert.equal(result.status, 0, result.stderr);
    writeFileSync(`${archive}.sha256`, `${hash(readFileSync(archive))}  ${path.basename(archive)}\n`);
    const checked = plan(archive);
    assert.equal(checked.status, 1);
    assert.match(checked.plan.githubRelease.blockers.find(entry => entry.code === 'invalid_archive').action, diagnostic);
  }
});
