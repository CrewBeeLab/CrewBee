import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, mkdtemp, writeFile, readFile, readdir, lstat } from 'node:fs/promises';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const artifactRoot = path.join(root, 'integrations/codebuddy-code/.artifacts');
export async function compileAdapter() {
  const { build } = await import('esbuild');
  await mkdir(artifactRoot, { recursive: true });
  const output = await mkdtemp(path.join(artifactRoot, 'build-'));
  await build({ entryPoints: [path.join(root, 'src/adapters/codebuddy-code/index.ts')], outfile: path.join(output, 'adapter.cjs'), bundle: true, platform: 'node', format: 'cjs', target: 'node18', logLevel: 'silent' });
  await build({ entryPoints: [path.join(root, 'src/adapters/codebuddy-code/guard.ts')], outfile: path.join(output, 'guard-api.cjs'), bundle: true, platform: 'node', format: 'cjs', target: 'node18', logLevel: 'silent' });
  await build({ entryPoints: [path.join(root, 'src/adapters/codebuddy-code/hook-cli.ts')], outfile: path.join(output, 'guard.cjs'), bundle: true, platform: 'node', format: 'cjs', target: 'node18', logLevel: 'silent' });
  return { output, api: (await import(pathToFileURL(path.join(output, 'adapter.cjs')).href)).default };
}
export async function writeProjection(projection, target, hook) {
  // Exclusive directory creation: never merge with or overwrite an installed plugin.
  await mkdir(target, { recursive: false });
  const files = { ...projection.files, 'scripts/guard.cjs': hook, LICENSE: await readFile(path.join(root, 'LICENSE'), 'utf8') };
  const config = JSON.parse(await readFile(path.join(root, 'integrations/codebuddy-code/publishing.json'), 'utf8'));
  const { name, repository, homepage } = config.publisher;
  const manifestPath = '.codebuddy-plugin/plugin.json';
  const manifest = { ...JSON.parse(files[manifestPath]), author: { name }, repository, homepage };
  files[manifestPath] = JSON.stringify(manifest, null, 2) + '\n';
  for (const [relative, content] of Object.entries(files)) {
    if (relative.includes('\\') || relative.startsWith('/') || relative.split('/').some((p) => p === '..' || p === '.')) throw new Error('Unsafe output path');
    const output = path.join(target, relative);
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, content, { flag: 'wx' });
  }
}
export async function listFiles(dir, prefix = '') {
  const files = [];
  for (const name of (await readdir(dir)).sort()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    const stat = await lstat(path.join(dir, name));
    if (stat.isSymbolicLink()) throw new Error(`Symlink in package: ${rel}`);
    if (stat.isDirectory()) files.push(...await listFiles(path.join(dir, name), rel));
    else files.push(rel);
  }
  return files;
}
