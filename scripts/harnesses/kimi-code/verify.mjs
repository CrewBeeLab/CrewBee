import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { buildKimi, root } from './build.mjs';

function git(args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
}

const sourceCommit = git(['rev-parse', 'HEAD']);
const sourceClean = git(['status', '--porcelain']) === '';
const output = await buildKimi();
function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status})`);
}
run(process.execPath, ['--test', ...readdirSync(path.join(root, 'tests/harnesses/kimi-code')).filter((name) => name.endsWith('.test.mjs')).map((name) => `tests/harnesses/kimi-code/${name}`)], {
  ...process.env, KIMI_ADAPTER_BUNDLE: path.join(output, 'adapter.mjs'), KIMI_TEST_ROOT: output,
});
run(process.execPath, [path.join(output, 'cli.mjs'), 'list', '--team-root', 'integrations/kimi-code']);
run(process.execPath, [
  path.join(output, 'cli.mjs'), 'export', '--team-dir', 'integrations/kimi-code/example-team',
  '--bindings', 'integrations/kimi-code/bindings.json', '--out', path.join(output, 'custom-export'),
]);
const adapter = await import(pathToFileURL(path.join(output, 'adapter.mjs')));
const source = adapter.loadKimiTeam(path.join(root, 'integrations/kimi-code/example-team'));
const bindings = JSON.parse(readFileSync(path.join(root, 'integrations/kimi-code/bindings.json'), 'utf8'));
const license = readFileSync(path.join(root, 'LICENSE'), 'utf8').replaceAll('\r\n', '\n');
const sample = adapter.projectKimiReleaseSample(source, bindings, license);
const plugin = path.join(output, 'plugin');
adapter.writeKimiBundle(sample, plugin);
run(process.execPath, [path.join(output, 'cli.mjs'), 'verify', '--directory', plugin]);

const candidate = path.join(output, 'release-candidate');
mkdirSync(candidate);
const archive = path.join(candidate, `${sample.pluginId}-${adapter.ADAPTER_VERSION}.zip`);
const python = process.env.PYTHON ?? 'python';
run(python, ['scripts/harnesses/kimi-code/package.py', plugin, archive]);

const verification = path.join(candidate, 'verification.json');
writeFileSync(verification, JSON.stringify({
  schemaVersion: 1,
  nativeHostRun: false,
  sourceCommit,
  sourceClean: sourceClean && sourceCommit === git(['rev-parse', 'HEAD']) && git(['status', '--porcelain']) === '',
  archiveSha256: createHash('sha256').update(readFileSync(archive)).digest('hex'),
  checks: ['isolated-typecheck', 'node-tests', 'cli-list', 'cli-export', 'content-hashes', 'zip-readback'],
}, null, 2) + '\n', { flag: 'wx' });
run(python, ['scripts/harnesses/kimi-code/release.py', '--archive', archive, '--write-review-materials']);

if (process.env.GITHUB_OUTPUT) {
  const files = [archive, `${archive}.sha256`, verification, path.join(candidate, 'release-notes.md'), path.join(candidate, 'release-plan.json')];
  const relative = files.map((file) => path.relative(root, file).split(path.sep).join('/')).join('\n');
  appendFileSync(process.env.GITHUB_OUTPUT, `files<<KIMI_FILES\n${relative}\nKIMI_FILES\n`);
}
console.log(`Release candidate: ${candidate}`);
