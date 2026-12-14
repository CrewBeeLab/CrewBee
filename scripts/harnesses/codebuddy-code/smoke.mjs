import path from 'node:path';
import { readFile, mkdir, mkdtemp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { parse } from 'yaml';
import { artifactRoot, listFiles } from './build.mjs';

const report = JSON.parse(await readFile(process.argv[2], 'utf8'));
const digest = data => createHash('sha256').update(data).digest('hex');
assert.equal(digest(await readFile(report.archive)), report.sha256);
const runTar = args => {
  const result = spawnSync('tar', args, { encoding:'utf8', windowsHide:true });
  if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
  return result.stdout;
};
const pluginName = report.contract.pluginName;
assert.match(pluginName, /^[a-z][a-z0-9-]+$/);
const entries = runTar(['-tzf', report.archive]).trim().split(/\r?\n/);
for (const entry of entries) {
  assert.ok(entry === `${pluginName}/` || entry.startsWith(`${pluginName}/`));
  assert.ok(!entry.includes('\\') && !entry.split('/').includes('..'));
}
for (const entry of runTar(['-tvzf', report.archive]).trim().split(/\r?\n/)) assert.match(entry, /^[-d]/, 'Archive must contain regular files and directories only');
await mkdir(artifactRoot, { recursive:true });
const extracted = await mkdtemp(path.join(artifactRoot, 'smoke-'));
runTar(['-xzf', report.archive, '-C', extracted]);
const plugin = path.join(extracted, pluginName);
const checksums = JSON.parse(await readFile(path.join(plugin, 'checksums.json'), 'utf8'));
assert.deepEqual((await listFiles(plugin)).sort(), [...Object.keys(checksums), 'checksums.json'].sort());
for (const [file, sha] of Object.entries(checksums)) assert.equal(digest(await readFile(path.join(plugin, file))), sha);
const contract = JSON.parse(await readFile(path.join(plugin, 'crewbee-contract.json'), 'utf8'));
assert.deepEqual(contract, report.contract);
assert.deepEqual(contract.support, report.support);
assert.equal(report.validation.realHostExecuted, false);
assert.equal(report.validation.modelExecuted, false);
assert.equal(contract.support.status, 'experimental-cli-plugin-subagents');
assert.equal(contract.support.modelBehavior, 'not-validated');
assert.match(contract.support.webUI, /unsupported-by-this-adapter/);
const readme = await readFile(path.join(plugin, 'README.md'), 'utf8');
assert.match(readme, /Web GUI integration is unsupported by this adapter/);
assert.match(readme, /normal host restart/);
assert.match(readme, /Model behavior is not validated/);
assert.match(readme, /codebuddy plugin validate/);
assert.match(readme, /To unload, end the session and omit/);
assert.match(readme, /CrewBeeLab\/CrewBee\/issues\/new/);
assert.ok(readme.includes(`Collaboration mode: ${contract.mode}.`));
const archiveSuffix = contract.mode === 'direct-preview' ? '-direct-preview' : '';
assert.equal(path.basename(report.archive), `${pluginName}-${contract.adapterVersion}${archiveSuffix}.tar.gz`);
const manifest = JSON.parse(await readFile(path.join(plugin, '.codebuddy-plugin/plugin.json'), 'utf8'));
assert.equal(manifest.name, pluginName);
assert.equal(manifest.version, contract.adapterVersion);
for (const [name, agent] of Object.entries(contract.agents)) {
  const id = name.split(':')[1];
  const content = await readFile(path.join(plugin, 'agents', `${id}.md`), 'utf8');
  const header = parse(content.split('---\n')[1]);
  assert.deepEqual(header.tools, agent.tools);
  assert.equal(header.name, id);
  assert.ok(header.tools.length > 0);
}
const hook = spawnSync(process.execPath, [path.join(plugin, 'scripts/guard.cjs'), path.join(plugin, 'crewbee-contract.json')], {
  input:JSON.stringify({ hook_event_name:'PreToolUse', tool_name:'Agent', tool_input:{ subagent_type:'foreign' } }), encoding:'utf8', windowsHide:true,
});
assert.equal(hook.status, 0);
assert.equal(JSON.parse(hook.stdout).hookSpecificOutput.permissionDecision, 'deny');
console.log(JSON.stringify({ status:'passed', kind:'credential-free-artifact-smoke', files:Object.keys(checksums).length + 1, archiveSha256:report.sha256, support:contract.support, realHostExecuted:false, modelExecuted:false }));
