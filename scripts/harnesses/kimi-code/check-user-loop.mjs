// Bounded Windows preflight + offline source preservation experiment.
// Native execution is deliberately never inferred from generated Markdown.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildKimi, root } from './build.mjs';

if (process.platform !== 'win32') throw new Error('This environment probe is Windows-only; use the contract verify script elsewhere.');
const output = await buildKimi();
const write = (name, value) => writeFileSync(path.join(output, name), typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const probe = spawnSync('powershell.exe', ['-NoProfile', '-File', path.join(root, 'scripts/harnesses/kimi-code/probe-host.ps1')], { encoding: 'utf8', timeout: 15000, windowsHide: true });
if (probe.error || probe.status !== 0) throw probe.error ?? new Error(probe.stderr);
const environment = JSON.parse(probe.stdout);
write('environment.json', environment);
if (Object.values(environment).some((entry) => Array.isArray(entry) && entry.length)) {
  console.log(`Host candidate found; inspect ${output}/environment.json before any native execution.`);
}
const partial = path.join(root, '.artifacts/harnesses/kimi-code/native-probe/kimi-code-2.8.1-direct.tgz');
const archiveProbe = spawnSync('python', ['-c', 'import gzip,sys; f=gzip.open(sys.argv[1],"rb"); n=0\nwhile True:\n b=f.read(1048576)\n if not b: break\n n+=len(b)\nprint(n)', partial], { encoding: 'utf8', timeout: 15000, windowsHide: true });
write('prior-download-check.json', { bytes: statSync(partial).size, completeGzip: archiveProbe.status === 0, exitCode: archiveProbe.status, error: archiveProbe.stderr, extracted: false, executed: false });

const { loadKimiTeam, projectKimiTeam, writeKimiBundle, verifyKimiBundle } = await import(pathToFileURL(path.join(output, 'adapter.mjs')));
const binding = JSON.parse(readFileSync(path.join(root, 'integrations/kimi-code/bindings.json'), 'utf8'));
const fixture = path.join(root, 'integrations/kimi-code/example-team');
const original = Object.fromEntries(readdirSync(fixture).map(name => [name, readFileSync(path.join(fixture, name), 'utf8')]));
const sha = text => createHash('sha256').update(text).digest('hex');
const digest = files => Object.fromEntries(Object.entries(files).map(([name, text]) => [name, sha(text)]));
const originalHashes = digest(original);
const profileName = 'audit-reviewer.agent.md';
const parseProfile = text => JSON.parse(text.split('---\n')[1]);
const initialObjective = parseProfile(original[profileName]).responsibility_core.objective;
const unknown = '\n## Local Extension\n\nUSER-ORIGINAL-KEEP-20261128\n';
function snapshot(roleToken, ruleToken, version) {
  const files = { ...original };
  // Exact targeted replacements preserve unrelated source bytes, including unknown content.
  files[profileName] = files[profileName].replace(JSON.stringify(initialObjective), JSON.stringify(roleToken)) + unknown;
  files['team.policy.yaml'] = files['team.policy.yaml'].replace('"working_rules": [', `"working_rules": [\n    ${JSON.stringify(ruleToken)},`);
  files['team.manifest.yaml'] = files['team.manifest.yaml'].replace('"version": "1.0.0"', `"version": "${version}"`).replace('"tags": [', '"local_extension": {"owner_note": "UNKNOWN-FIELD-KEEP-20261128"},\n  "tags": [');
  return files;
}
function exportSnapshot(name, files) {
  const sourceDir = path.join(output, `${name}-source`); mkdirSync(sourceDir);
  for (const [file, text] of Object.entries(files)) writeFileSync(path.join(sourceDir, file), text, { flag: 'wx' });
  const loaded = loadKimiTeam(sourceDir);
  const bundle = projectKimiTeam(loaded, binding);
  const pluginDir = path.join(output, `${name}-plugin`);
  writeKimiBundle(bundle, pluginDir); verifyKimiBundle(pluginDir);
  return { bundle, sourceDir, pluginDir, hashes: digest(files), loaded };
}
const v1Files = snapshot('CB-KIMI-ROLE-V1-20261128', 'CB-KIMI-RULE-V1-20261128', '1.0.0');
const v1 = exportSnapshot('v1-custom', v1Files);
const v2DefaultFiles = snapshot('CB-KIMI-ROLE-V2-DEFAULT', 'CB-KIMI-RULE-V2-DEFAULT', '2.0.0');
const v2Default = exportSnapshot('v2-default', v2DefaultFiles);
const conflicts = ['reviewer.responsibility_core.objective', 'team.policy.working_rules'];
write('conflict-decision.json', { kind: 'scripted-offline-decision-not-user-ui', conflicts, strategy: 'keep user values in a new candidate; keep v2 defaults separately', overwritten: false });
const v2Kept = exportSnapshot('v2-kept-custom', snapshot('CB-KIMI-ROLE-V1-20261128', 'CB-KIMI-RULE-V1-20261128', '2.0.0'));
const edited = exportSnapshot('second-custom', snapshot('CB-KIMI-ROLE-V2-USER-EDIT', 'CB-KIMI-RULE-V2-USER-EDIT', '2.0.0'));
for (const [stage, role, rule] of [[v1, 'CB-KIMI-ROLE-V1-20261128', 'CB-KIMI-RULE-V1-20261128'], [edited, 'CB-KIMI-ROLE-V2-USER-EDIT', 'CB-KIMI-RULE-V2-USER-EDIT']]) {
  assert.ok(stage.bundle.files['agents/audit-reviewer.md'].includes(role));
  for (const name of ['audit-explorer', 'audit-executor', 'audit-reviewer']) assert.ok(stage.bundle.files[`agents/${name}.md`].includes(rule));
  assert.equal(stage.loaded.manifest.local_extension.owner_note, 'UNKNOWN-FIELD-KEEP-20261128');
}
assert.ok(v2Kept.bundle.files['agents/audit-reviewer.md'].includes('CB-KIMI-ROLE-V1-20261128'));
const rollback = exportSnapshot('rollback-v1', v1Files);
assert.deepEqual(rollback.bundle.files, v1.bundle.files);
for (const [name, expected] of Object.entries(originalHashes)) assert.equal(sha(readFileSync(path.join(fixture, name), 'utf8')), expected);
for (const name of Object.keys(v1Files)) assert.equal(sha(readFileSync(path.join(v1.sourceDir, name), 'utf8')), v1.hashes[name]);
const configured = path.join(output, 'isolated-kimi-home'); mkdirSync(configured);
const project = path.join(output, 'isolated-project'); mkdirSync(project);
write('receipt.json', {
  schemaVersion: 1, output, hostBaseline: '2.8.1', nativeHostExecuted: false, guiOperated: false, modelCalled: false,
  evidenceClass: 'environment-probe-and-offline-projection-only',
  cliFoundOnPath: environment.commands.length > 0,
  nativeReadiness: environment.commands.length ? 'candidate-needs-version-and-isolation-check' : 'no-confirmed-cli; app-name matches do not prove Kimi Code availability',
  completedChecks: ['two source customizations reloaded through common loader', 'unique role and Team rule present in generated profiles', 'two members and separate reviewer projected', 'unknown source field retained', 'scripted v2 conflict retained user values', 'rollback byte-equal to v1 projection', 'original fixture and v1 snapshot unchanged'],
  nativeChecksNotRun: ['plugin discovery', 'same-name shadowing', 'model execution', 'parallel handoff and review', 'native UI save/reload', 'native upgrade and rollback', 'native task comparison'],
  paths: { configRoot: configured, projectRoot: project, v1: v1.pluginDir, v2Default: v2Default.pluginDir, v2Kept: v2Kept.pluginDir, secondEdit: edited.pluginDir, rollback: rollback.pluginDir },
});
console.log(JSON.stringify({ output, offlineChecks: 'passed', nativeHostExecuted: false, evidence: 'receipt.json, environment.json, prior-download-check.json, conflict-decision.json' }, null, 2));
