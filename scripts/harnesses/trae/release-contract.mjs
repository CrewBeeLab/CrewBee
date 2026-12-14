import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { packageSourceFiles } from './package-files.mjs';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const artifacts = path.join(root, 'integrations/trae/.artifacts');
export const archiveRoot = 'crewbee-trae';
export const repository = 'CrewBeeLab/CrewBee';
export const channel = 'github-prerelease';
export const dependencyLicenses = ['yaml', 'zod'];
export const buildFiles = ['adapter.cjs', 'cli.cjs', 'BUILD.json'];
export const packageFiles = [
  ...buildFiles, ...packageSourceFiles.map(([, target]) => target), 'RELEASE.json', 'package.json',
  ...dependencyLicenses.map(name => `licenses/${name}/LICENSE`),
].sort();

export const sha256 = content => createHash('sha256').update(content).digest('hex');
export const gitOid = /^[a-f0-9]{40}$/;
export const digestPattern = /^[a-f0-9]{64}$/;
export const jsonText = value => JSON.stringify(value, null, 2) + '\n';

export function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(`${command} failed: ${result.error?.message ?? (result.stderr.trim() || result.stdout.trim() || result.status)}`);
  }
  return result.stdout;
}

export async function readRegular(file) {
  assert((await lstat(file)).isFile(), `Expected a regular file: ${path.basename(file)}`);
  return readFile(file);
}

export async function readJson(file) {
  return JSON.parse((await readRegular(file)).toString('utf8'));
}

export async function readConfig(file = path.join(root, 'integrations/trae/release.json')) {
  const config = await readJson(file);
  const base = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
  assert.deepEqual(Object.keys(config).sort(), ['adapterVersion', 'schemaVersion', 'version']);
  assert(config.schemaVersion === 1 && typeof config.adapterVersion === 'string' && base.test(config.adapterVersion),
    'Invalid TRAE adapter release config');
  assert(typeof config.version === 'string' && config.version.startsWith(`${config.adapterVersion}-preview.`) &&
    /^[1-9]\d*$/.test(config.version.slice(config.adapterVersion.length + 9)), 'Expected adapterVersion-preview.N (N >= 1)');
  return { ...config, tag: `trae-v${config.version}` };
}

export function sourceIdentity() {
  const commit = run('git', ['rev-parse', 'HEAD']).trim();
  assert(gitOid.test(commit), 'Invalid Git source commit');
  const dirty = Boolean(run('git', ['status', '--porcelain', '--untracked-files=normal']).trim());
  return { commit, dirty };
}

export function releaseIdentity(config, source, build) {
  assert(gitOid.test(source.commit) && typeof source.dirty === 'boolean', 'Invalid source metadata');
  const nodeVersion = /^v(\d+)\.\d+\.\d+$/.exec(build.node);
  assert(['linux', 'win32', 'darwin'].includes(build.platform) && ['x64', 'arm64'].includes(build.arch) &&
    nodeVersion && Number(nodeVersion[1]) >= 20, 'Invalid build platform or Node.js version');
  return {
    schemaVersion: 1,
    product: 'crewbee-trae-exporter',
    type: 'offline-exporter',
    host: 'trae-cn-desktop',
    channel,
    repository,
    version: config.version,
    adapterVersion: config.adapterVersion,
    tag: config.tag,
    source: { commit: source.commit, dirty: source.dirty },
    build: { platform: build.platform, arch: build.arch, node: build.node },
    runtimeVerified: false,
  };
}

export function packageMetadata(version) {
  return {
    name: 'crewbee-trae-candidate', version, private: true, license: 'MIT', engines: { node: '>=20' },
    description: 'Offline candidate exporter for TRAE China desktop Subagents',
  };
}

export const archiveName = config => `${archiveRoot}-${config.version}.tar.gz`;

export function verification(identity, archive, digest) {
  return {
    schemaVersion: 1, archive, sha256: digest, fileCount: packageFiles.length,
    smoke: 'passed-offline', runtimeVerified: false, version: identity.version, source: identity.source, tag: identity.tag,
  };
}
