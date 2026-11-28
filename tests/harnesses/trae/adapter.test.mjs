import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { output } from '../../../scripts/harnesses/trae/build.mjs';
const require = createRequire(import.meta.url);
const { createTraeExport, loadTraeTeam } = require(path.join(output, 'adapter.cjs'));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = path.join(root, 'integrations/trae/example-team');
const native = { region: 'cn', mode: 'native', acknowledgeOwnerPolicy: true };
function team() { return loadTraeTeam(fixture); }
function frontmatter(file) { return parse(file.match(/^---\n([\s\S]*?)\n---\n/)[1]); }
function cli(args) { return spawnSync(process.execPath, [path.join(output, 'cli.cjs'), ...args], { encoding: 'utf8' }); }

test('native candidate uses official schema, distinct members and shared Team contract', () => {
  const bundle = createTraeExport(team(), native);
  assert.equal(bundle.manifest.members.length, 3);
  assert.equal(bundle.manifest.runtimeVerified, false);
  assert.equal(bundle.diagnostics.filter((d) => d.severity === 'error').length, 0);
  for (const member of bundle.manifest.members) {
    const text = bundle.files[member.file];
    const header = frontmatter(text);
    assert.match(member.file, /^\.trae\/agents\//);
    assert.match(header.name, /^[a-zA-Z][a-zA-Z0-9-]{0,48}[a-zA-Z0-9]$/);
    assert.equal(header.tools, 'Read, Glob, Grep');
    assert.match(text, /Team Contract/);
    assert.match(text, /禁止修改代码/);
    assert.doesNotMatch(text, /delegate_task|OpenCode-compatible/);
  }
  assert.match(bundle.files['start.md'], /built-in Agent/);
  assert.match(bundle.files['start.md'], /successDefinition/);
});
test('deterministic export and complete checksums', () => {
  const a = createTraeExport(team(), native);
  assert.deepEqual(a, createTraeExport(team(), native));
  for (const [file, digest] of Object.entries(JSON.parse(a.files['checksums.json']))) {
    assert.equal(createHash('sha256').update(a.files[file]).digest('hex'), digest);
  }
  const modified = team(); modified.agents[1].responsibilityCore.description += ' changed';
  assert.notEqual(a.manifest.sourceDigest, createTraeExport(modified, native).manifest.sourceDigest);
  assert.ok(!a.files['team.snapshot.json'].includes(root));
});
test('preview isolated from autoload; international native refused', () => {
  const a = createTraeExport(team(), { region: 'international' });
  assert.ok(!Object.keys(a.files).some((key) => key.startsWith('.trae/')));
  assert.ok(a.diagnostics.some((d) => d.code === 'region-schema-unverified'));
  assert.throws(() => createTraeExport(team(), { ...native, region: 'international' }), /region-schema-unverified/);
});
test('Owner policy and runtime requirements cannot silently pass', () => {
  assert.throws(() => createTraeExport(team(), { region: 'cn', mode: 'native' }), /owner-policy-ack-required/);
  for (const capability of ['parallelExecution', 'memberMessaging', 'sessionControl']) {
    assert.throws(() => createTraeExport(team(), { ...native, requireCapabilities: [capability] }), /runtime-capability-unavailable/);
  }
});
test('ask and path permissions fail native and clear preview tool grants', () => {
  for (const permission of [{ permission: 'read', pattern: '*', action: 'ask' }, { permission: 'read', pattern: 'src/**', action: 'allow' }]) {
    const a = team(); a.agents[1].runtimeConfig.permission.push(permission);
    assert.throws(() => createTraeExport(a, native), /unsupported-permission/);
    const b = createTraeExport(a, { region: 'cn' });
    const m = b.manifest.members.find((m) => m.sourceId === a.agents[1].metadata.id);
    assert.equal(frontmatter(b.files[m.file]).tools, '');
  }
});
test('deny never becomes allow and empty grant is explicit', () => {
  const a = team(); a.agents[1].runtimeConfig.permission.push({ permission: '*', pattern: '*', action: 'deny' });
  const b = createTraeExport(a, native);
  const m = b.manifest.members.find((m) => m.sourceId === a.agents[1].metadata.id);
  assert.equal(frontmatter(b.files[m.file]).tools, '');
});
test('unknown tools, model defaults, MCP, nested delegation fail visibly', () => {
  const mutations = [
    [a => a.agents[1].runtimeConfig.requestedTools.push('made-up'), /unsupported-tool/],
    [a => a.manifest.agentRuntime = { $default: { model: 'foreign/model' } }, /unsupported-model-policy/],
    [a => a.manifest.agentRuntime = { missing: { model: 'foreign/model' } }, /unsupported-model-policy/],
    [a => a.agents[1].executionPolicy = { custom_gate: true }, /unsupported-execution-policy/],
    [a => a.agents[1].runtimeConfig.permission.push({ permission: 'read', pattern: '*', action: 'invalid' }), /unsupported-permission/],
    [a => a.agents[1].runtimeConfig.mcpServers = ['private'], /unsupported-runtime-field/],
    [a => a.agents[1].collaboration.defaultConsults.push(a.manifest.leader.agentRef), /member-delegation-unavailable/],
  ];
  for (const [mutate, pattern] of mutations) { const a = team(); mutate(a); assert.throws(() => createTraeExport(a, native), pattern); }
});
test('invalid/missing targets and duplicate IDs cannot disappear', () => {
  const a = team(); a.agents[0].collaboration.defaultConsults.push('missing');
  assert.throws(() => createTraeExport(a, native), /Invalid Team/);
  const b = team(); b.agents.push(b.agents[1]);
  assert.throws(() => createTraeExport(b, native), /Duplicate agent IDs/);
});
test('names remain safe and unique with long/unicode IDs; YAML values roundtrip', () => {
  const a = team(); a.manifest.id = '../中文:' + 'a'.repeat(90);
  a.manifest.members['reviewer'].delegateWhen = 'Review: "quoted"\n---\nname: malicious';
  const b = createTraeExport(a, native);
  assert.equal(new Set(b.manifest.members.map((m) => m.hostName)).size, 3);
  for (const m of b.manifest.members) { assert.ok(m.hostName.length <= 50); assert.ok(!m.file.includes('..')); }
  const m = b.manifest.members.find(m => m.sourceId === 'reviewer');
  assert.equal(frontmatter(b.files[m.file]).description, a.manifest.members.reviewer.delegateWhen);
});
test('loader refuses malformed profiles rather than partial success', () => {
  const dir = mkdtempSync(path.join(output, 'bad-team-')); cpSync(fixture, dir, { recursive: true });
  writeFileSync(path.join(dir, 'broken.agent.md'), '---\nbad: [\n---');
  assert.throws(() => loadTraeTeam(dir), /Team load rejected/);
});
test('offline CLI stages exact Team, preserves existing directory and rejects live config', () => {
  const destination = path.join(output, 'native-export');
  const args = ['--team', fixture, '--out', destination, '--mode', 'native', '--acknowledge-owner-policy'];
  const first = cli(args); assert.equal(first.status, 0, first.stderr);
  const before = readFileSync(path.join(destination, 'manifest.json'), 'utf8');
  assert.equal(cli(args).status, 1);
  assert.equal(readFileSync(path.join(destination, 'manifest.json'), 'utf8'), before);
  assert.equal(cli(['--out', path.join(output, '.trae', 'new')]).status, 1);
  const invalid = path.join(output, 'rejected');
  assert.equal(cli(['--team', fixture, '--out', invalid, '--mode', 'native']).status, 1);
  assert.equal(existsSync(invalid), false);
});
test('built-in Coding Team produces honest preview, not a full native claim', () => {
  const out = path.join(output, 'coding-preview');
  const result = cli(['--out', out]); assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(readFileSync(path.join(out, 'capability-report.json'), 'utf8'));
  assert.equal(report.runtimeVerified, false);
  assert.ok(report.diagnostics.some((d) => d.severity === 'error'));
});
