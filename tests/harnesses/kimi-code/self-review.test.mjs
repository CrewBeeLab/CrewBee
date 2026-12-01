import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

if (!process.env.KIMI_ADAPTER_BUNDLE || !process.env.KIMI_TEST_ROOT) throw new Error('Set isolated bundle and test output paths.');
const { loadKimiTeam, preflightKimiReinstall, projectKimiTeam, writeKimiBundle, verifyKimiBundle } = await import(pathToFileURL(process.env.KIMI_ADAPTER_BUNDLE));
const fixture = path.resolve('integrations/kimi-code/example-team');
const binding = JSON.parse(readFileSync('integrations/kimi-code/bindings.json', 'utf8'));
const temp = () => mkdtempSync(path.join(process.env.KIMI_TEST_ROOT, 'review-'));
const team = () => loadKimiTeam(fixture);
const packager = process.env.KIMI_TEST_PACKAGER ?? 'scripts/harnesses/kimi-code/package.py';
const hash = (text) => createHash('sha256').update(text).digest('hex');
function plugin() {
  const root = temp(), dir = path.join(root, 'plugin');
  writeKimiBundle(projectKimiTeam(team(), binding), dir);
  return { root, dir, out: path.join(root, 'candidate.zip') };
}
function rehash(dir, name, text) {
  writeFileSync(path.join(dir, name), text);
  const file = path.join(dir, 'crewbee.projection.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.fileSha256[name] = hash(text);
  writeFileSync(file, JSON.stringify(manifest));
}

test('reinstall preflight reads an independent baseline and reports candidate differences', () => {
  const { root, dir: prior } = plugin();
  const installed = path.join(root, 'installed');
  const candidate = path.join(root, 'candidate');
  cpSync(prior, installed, { recursive: true });
  const updated = team();
  updated.agents.find(agent => agent.metadata.id === 'audit-reviewer').responsibilityCore.objective = 'An updated review objective';
  writeKimiBundle(projectKimiTeam(updated, binding), candidate);
  assert.deepEqual(preflightKimiReinstall(installed, prior, candidate), {
    pluginId: 'crewbee-audit-team', candidateChangedFiles: ['agents/audit-reviewer.md', 'crewbee.projection.json'],
  });
  assert.throws(() => preflightKimiReinstall(installed, installed, candidate), /reinstall_directory_alias/);
  assert.deepEqual(readFileSync(path.join(installed, 'agents/audit-reviewer.md')), readFileSync(path.join(prior, 'agents/audit-reviewer.md')));
});

test('reinstall preflight blocks managed edits even when the installed hash manifest was rebuilt', () => {
  const { root, dir: prior } = plugin();
  const installed = path.join(root, 'installed');
  cpSync(prior, installed, { recursive: true });
  const rolePath = 'agents/audit-reviewer.md';
  const edited = readFileSync(path.join(prior, rolePath), 'utf8') + '\nKeep this managed-only user change.\n';
  writeFileSync(path.join(installed, rolePath), edited);
  assert.throws(() => preflightKimiReinstall(installed, prior, prior), /installed_bundle_drift.*audit-reviewer\.md/);
  rehash(installed, rolePath, edited);
  verifyKimiBundle(installed);
  assert.throws(() => preflightKimiReinstall(installed, prior, prior), /installed_bundle_drift.*audit-reviewer\.md.*crewbee\.projection\.json/);
  assert.equal(readFileSync(path.join(installed, rolePath), 'utf8'), edited);
  cpSync(prior, installed, { recursive: true });
  const provenancePath = path.join(installed, 'crewbee.projection.json');
  const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));
  provenance.teamVersion = 'unreviewed';
  writeFileSync(provenancePath, JSON.stringify(provenance));
  assert.throws(() => preflightKimiReinstall(installed, prior, prior), /installed_bundle_drift.*crewbee\.projection\.json/);
});
function pack(dir, out, injection) {
  const args = injection ? ['-c', `import runpy,sys\nfrom pathlib import Path\nfrom unittest.mock import patch\nm=runpy.run_path(sys.argv[1])\n${injection}\n`, packager, dir, out] : [packager, dir, out];
  const result = spawnSync(process.env.PYTHON ?? 'python', args, { encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error;
  return result;
}
function noPackage(out) {
  assert.equal(existsSync(out), false, 'failed packaging must not expose a ZIP');
  assert.equal(existsSync(out + '.sha256'), false, 'failed packaging must not expose its receipt');
  assert.ok(!readdirSync(path.dirname(out)).some(name => name.startsWith('.crewbee-kimi-')), 'own staging directory was cleaned');
}

test('strict loader rejects ambiguous body before any export', () => {
  for (const body of ['Unheaded instruction that must not disappear.', '## Duplicate\n\nfirst\n\n## Duplicate\n\nsecond']) {
    const dir = path.join(temp(), 'source'); cpSync(fixture, dir, { recursive: true });
    const file = path.join(dir, 'audit-reviewer.agent.md');
    const original = readFileSync(file, 'utf8');
    writeFileSync(file, original.slice(0, original.lastIndexOf('---') + 3) + '\n\n' + body);
    assert.throws(() => loadKimiTeam(dir), /team_load_issues/);
    assert.ok(readFileSync(file, 'utf8').endsWith(body), 'loader leaves source untouched');
  }
});

test('Team projection preserves selected labels, Leader duties and governance and diagnoses extensions', () => {
  const source = team();
  source.manifest.promptProjection = { labels: { 'working_rules.working_rules': 'CUSTOM-TEAM-LABEL' } };
  source.manifest.leader.responsibilities.push('CUSTOM-LEADER-DUTY');
  source.manifest.governance.workingRules.push('CUSTOM-GOVERNANCE-RULE');
  source.manifest.local_extension = { untouched: 'SOURCE-ONLY-EXTENSION' };
  const before = JSON.stringify(source);
  const bundle = projectKimiTeam(source, binding);
  const text = bundle.files['agents/audit-leader.md'];
  for (const token of ['CUSTOM-TEAM-LABEL', 'CUSTOM-LEADER-DUTY', 'CUSTOM-GOVERNANCE-RULE']) assert.ok(text.includes(token), token);
  assert.equal(JSON.stringify(source), before);
  assert.ok(bundle.diagnostics.some(d => d.code === 'unprojected_manifest_extensions' && d.message.includes('local_extension')));
  assert.ok(!text.includes('SOURCE-ONLY-EXTENSION'));
});

test('prototype property names cannot become native tool mappings', () => {
  for (const tool of ['constructor', 'toString', '__proto__']) {
    const source = team(); source.agents[0].runtimeConfig.requestedTools.push(tool);
    assert.throws(() => projectKimiTeam(source, binding), /unsupported_tool/);
  }
});

test('manifest cannot widen archive whitelist to private or test files', () => {
  const { dir, out } = plugin();
  rehash(dir, 'private.env', 'fixture-only-not-a-secret');
  assert.throws(() => verifyKimiBundle(dir), /invalid_bundle_inventory/);
  const result = pack(dir, out);
  assert.notEqual(result.status, 0); assert.match(result.stderr, /Invalid bundle inventory/);
  noPackage(out);
});

test('invalid native discovery declaration is rejected before exposing an archive', () => {
  const { dir, out } = plugin();
  const native = JSON.parse(readFileSync(path.join(dir, 'kimi.plugin.json'), 'utf8'));
  native.agents = './elsewhere/'; rehash(dir, 'kimi.plugin.json', JSON.stringify(native));
  assert.throws(() => verifyKimiBundle(dir));
  const result = pack(dir, out);
  assert.notEqual(result.status, 0); noPackage(out);
});

test('receipt and ZIP collisions preserve pre-existing user bytes', () => {
  for (const suffix of ['', '.sha256']) {
    const { dir, out } = plugin();
    writeFileSync(out + suffix, 'USER-OWNED');
    assert.notEqual(pack(dir, out).status, 0);
    assert.equal(readFileSync(out + suffix, 'utf8'), 'USER-OWNED');
    assert.equal(existsSync(out + (suffix ? '' : '.sha256')), false);
  }
});

test('archive write failure leaves no final package', () => {
  const { dir, out } = plugin();
  const result = pack(dir, out, 'with patch("zipfile.ZipFile.writestr", side_effect=OSError("injected write failure")):\n m["package"](Path(sys.argv[2]), Path(sys.argv[3]))');
  assert.notEqual(result.status, 0); assert.match(result.stderr, /injected write failure/);
  noPackage(out);
});

test('final publication failure removes only its own receipt', () => {
  const { dir, out } = plugin();
  const result = pack(dir, out, 'import os\nreal=os.link\ndef link(src,dst):\n if str(dst).endswith(".zip"): raise OSError("injected link failure")\n return real(src,dst)\nwith patch("os.link", side_effect=link):\n m["package"](Path(sys.argv[2]), Path(sys.argv[3]))');
  assert.notEqual(result.status, 0); assert.match(result.stderr, /injected link failure/);
  noPackage(out);
});

test('linked bundle roots and Agent directories cannot redirect validation or packaging', () => {
  for (const nested of [false, true]) {
    const { root, dir, out } = plugin();
    const linked = path.join(root, 'linked');
    if (nested) {
      mkdirSync(linked);
      for (const name of readdirSync(dir).filter(name => name !== 'agents')) cpSync(path.join(dir, name), path.join(linked, name), { recursive: true });
      symlinkSync(path.join(dir, 'agents'), path.join(linked, 'agents'), 'junction');
    } else symlinkSync(dir, linked, 'junction');
    assert.throws(() => verifyKimiBundle(linked), /symlink_in_bundle/);
    const result = pack(linked, out);
    assert.notEqual(result.status, 0); assert.match(result.stderr, /Symlinks are not allowed/);
    noPackage(out);
    verifyKimiBundle(dir); // original target is untouched
  }
});
