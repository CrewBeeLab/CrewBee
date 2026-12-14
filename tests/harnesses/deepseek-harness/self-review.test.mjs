import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Compile only the entrypoints needed for these regressions, without build/pack/latest mutation.
const artifacts = path.resolve('.artifacts/harnesses/deepseek-harness');
mkdirSync(artifacts, { recursive: true });
const run = mkdtempSync(path.join(artifacts, 'self-review-'));
const runtime = path.join(run, 'runtime'); mkdirSync(runtime);
const common = { bundle: true, platform: 'node', format: 'esm', target: 'node24',
  banner: { js: "import { createRequire as __crewbeeRequire } from 'node:module'; const require = __crewbeeRequire(import.meta.url);" } };
await build({ ...common, entryPoints: ['scripts/harnesses/deepseek-harness/cli.mjs'], outfile: path.join(runtime, 'cli.mjs') });
await build({ ...common, entryPoints: ['src/adapters/deepseek-harness/index.ts'], outfile: path.join(runtime, 'adapter.mjs') });
for (const file of ['package.json', 'plugin.mjs', 'mount.mjs', 'README.md']) cpSync(path.join('integrations/deepseek-harness', file), path.join(runtime, file));
cpSync('LICENSE', path.join(runtime, 'LICENSE'));
writeFileSync(path.join(runtime, 'THIRD-PARTY-NOTICES.md'), 'Test fixture only');
const { initTeam, projectBundle, copyTeamSource } = await import(pathToFileURL(path.join(runtime, 'cli.mjs')));
copyTeamSource('templates/teams/template-team', path.join(runtime, 'template-team'));
const source = path.join(run, 'source'); initTeam(source);

test('template symlink is rejected before output or modification of its target', t => {
  const template = path.join(run, 'linked-template');
  cpSync(path.join(runtime, 'template-team'), template, { recursive: true });
  const outside = path.join(run, 'original-researcher.agent.md');
  cpSync(path.join(template, 'researcher.agent.md'), outside);
  const original = readFileSync(outside);
  unlinkSync(path.join(template, 'researcher.agent.md')); // Disposable test fixture only.
  try { symlinkSync(outside, path.join(template, 'researcher.agent.md'), 'file'); }
  catch (error) {
    if (error.code !== 'EPERM') throw error;
    t.skip('This Windows account cannot create file symlinks; no elevation requested.');
    return;
  }
  const destination = path.join(run, 'linked-output');
  assert.throws(() => initTeam(destination, template), /regular file.*no links/);
  assert.equal(existsSync(destination), false);
  assert.deepEqual(readFileSync(outside), original);
  assert.throws(() => projectBundle(template, path.join(run, 'linked-bundle')), /regular file.*no links/);
});

test('junction source directories are rejected without creating output', () => {
  const junction = path.join(run, 'source-junction');
  symlinkSync(source, junction, 'junction');
  const destination = path.join(run, 'junction-output');
  assert.throws(() => initTeam(destination, junction), /real Team directory.*no links/);
  assert.throws(() => projectBundle(junction, destination), /real Team directory.*no links/);
  assert.equal(existsSync(destination), false);
});

test('all loader-supported Agent basenames and raw custom fields survive projection source copying', () => {
  const custom = path.join(run, 'custom'); cpSync(source, custom, { recursive: true });
  const unusual = path.join(custom, 'Researcher-自定义.agent.md');
  renameSync(path.join(custom, 'researcher.agent.md'), unusual);
  writeFileSync(unusual, readFileSync(unusual, 'utf8').replace('---\n', '---\ncustom_probe: "raw unknown field"\n'));
  writeFileSync(path.join(custom, '.env'), 'test-only-do-not-copy');
  writeFileSync(path.join(runtime, 'template-team', '.env'), 'test-only-do-not-copy');
  const destination = path.join(run, 'custom-bundle');
  const plan = projectBundle(custom, destination);
  assert.equal(plan.roles.length, 4);
  assert.deepEqual(readFileSync(path.join(destination, 'team-source', path.basename(unusual))), readFileSync(unusual));
  assert.equal(existsSync(path.join(destination, 'team-source/.env')), false);
  assert.equal(existsSync(path.join(destination, 'template-team/.env')), false);
  assert.deepEqual(readdirSync(path.join(destination, 'team-source')).sort(), readdirSync(custom).filter(name => name !== '.env').sort());
  const projectedAgain = projectBundle(path.join(destination, 'team-source'), path.join(run, 'reprojected'));
  assert.equal(projectedAgain.digest, plan.digest);
});

test('existing and dangling-link destinations are refused without overwriting them', () => {
  const existing = path.join(run, 'existing'); mkdirSync(existing);
  writeFileSync(path.join(existing, 'keep'), 'untouched');
  assert.throws(() => initTeam(existing), /Refusing existing/);
  assert.throws(() => projectBundle(source, existing), /Refusing existing/);
  assert.equal(readFileSync(path.join(existing, 'keep'), 'utf8'), 'untouched');
  const dangling = path.join(run, 'dangling');
  symlinkSync(path.join(run, 'missing-dir'), dangling, 'junction');
  assert.throws(() => projectBundle(source, dangling), /Refusing existing/);
  assert.equal(existsSync(path.join(run, 'missing-dir')), false);
});

test('invalid input or missing runtime leaves no apparent generated package or Team', () => {
  const invalidTemplate = path.join(run, 'invalid-template');
  cpSync(path.join(runtime, 'template-team'), invalidTemplate, { recursive: true });
  writeFileSync(path.join(invalidTemplate, 'researcher.agent.md'), 'invalid frontmatter');
  const badTeam = path.join(run, 'bad-team');
  assert.throws(() => initTeam(badTeam, invalidTemplate), /Missing frontmatter/);
  assert.equal(existsSync(badTeam), false);
  const incompleteRuntime = path.join(run, 'incomplete-runtime'); mkdirSync(incompleteRuntime);
  cpSync(path.join(runtime, 'package.json'), path.join(incompleteRuntime, 'package.json'));
  const badPackage = path.join(run, 'bad-package');
  assert.throws(() => projectBundle(source, badPackage, 'owner', incompleteRuntime), /ENOENT/);
  assert.equal(existsSync(badPackage), false);
});
