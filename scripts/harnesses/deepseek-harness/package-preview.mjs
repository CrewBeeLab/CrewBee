import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { readJSON, validateManifest, inspectArchive } from './release-asset.mjs';

const scripts = 'scripts/harnesses/deepseek-harness/';
const run = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit', windowsHide: true });
const { values } = parseArgs({ options: { test: { type: 'boolean' } } });
run(scripts + 'build.mjs');
if (values.test) {
  run('node_modules/typescript/bin/tsc', '-p', scripts + 'tsconfig.json');
  run('--test', 'tests/harnesses/deepseek-harness/contract.test.mjs', 'tests/harnesses/deepseek-harness/self-review.test.mjs',
    'tests/harnesses/deepseek-harness/release-plan.test.mjs');
}
const current = readJSON('.artifacts/harnesses/deepseek-harness/latest.json');
const pkg = current.package;
const pack = path.join(current.run, 'pack-preview');
const expectedFilename = validateManifest(readJSON(path.join(pkg, 'package.json')));
mkdirSync(pack);
const npmArgs = ['pack', '--ignore-scripts', '--offline', '--json', '--pack-destination', pack];
let npmCommand = 'npm';
if (process.platform === 'win32') {
  const npmCmd = execFileSync('where.exe', ['npm.cmd'], { encoding: 'utf8', windowsHide: true }).split(/\r?\n/)[0];
  npmArgs.unshift(path.join(path.dirname(npmCmd), 'node_modules/npm/bin/npm-cli.js'));
  npmCommand = process.execPath;
}
const report = execFileSync(npmCommand, npmArgs, { cwd: pkg, encoding: 'utf8', windowsHide: true });
const [result] = JSON.parse(report);
assert.equal(result.filename, expectedFilename);
writeFileSync(path.join(pack, 'pack-result.json'), report, { flag: 'wx' });
const archive = path.join(pack, expectedFilename);
inspectArchive(archive);
const unpacked = path.join(pack, 'unpacked');
mkdirSync(unpacked);
execFileSync('tar', ['-xzf', archive, '-C', unpacked], { windowsHide: true });
run(scripts + 'verify-pack.mjs', pack);
run(scripts + 'record-release-provenance.mjs', pack);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, 'directory=' + pack + '\narchive=' + archive + '\n');
}
console.log(JSON.stringify({ directory: pack, archive, sha256: readJSON(path.join(pack, 'verification.json')).tarballSha256 }));
