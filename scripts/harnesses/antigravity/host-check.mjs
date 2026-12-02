import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export function checkHost(pluginDirectory, required = false, { executable = 'agy', expectedVersion } = {}) {
  // No install, sign-in, session creation, secret lookup or model invocation.
  const version = spawnSync(executable, ['--version'], { encoding: 'utf8', timeout: 15000, windowsHide: true });
  if (version.error?.code === 'ENOENT') {
    if (required || expectedVersion || executable !== 'agy') throw new Error('agy is unavailable: cannot run the requested native validation.');
    return { status: 'skipped', reason: 'agy is not on PATH', nativeValidated: false };
  }
  if (version.status !== 0) throw new Error(`agy version failed: ${version.error?.message ?? version.stderr}`);
  const clientVersion = version.stdout.trim();
  if (expectedVersion && clientVersion !== expectedVersion) {
    throw new Error(`Expected agy ${expectedVersion}, found ${clientVersion}.`);
  }
  const validation = spawnSync(executable, ['plugin', 'validate', '--strict', path.resolve(pluginDirectory)], { encoding: 'utf8', timeout: 30000, windowsHide: true });
  if (validation.status !== 0) throw new Error(`Native validation failed: ${validation.error?.message ?? validation.stderr ?? validation.stdout}`);
  return { status: 'passed', clientVersion, nativeValidated: true, modelRunVerified: false, output: validation.stdout.trim() };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    required: { type: 'boolean' }, agy: { type: 'string' }, 'expected-version': { type: 'string' },
  } });
  if (positionals.length !== 1) throw new Error('Usage: node host-check.mjs <plugin-directory> [--required] [--agy <executable>] [--expected-version <version>]');
  console.log(JSON.stringify(checkHost(positionals[0], values.required, {
    executable: values.agy, expectedVersion: values['expected-version'],
  }), null, 2));
}
