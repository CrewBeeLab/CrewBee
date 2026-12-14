import { build } from 'esbuild';
import { mkdir, mkdtemp, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const artifactRoot = path.join(root, 'integrations/antigravity/.artifacts');
export async function createArtifactDirectory(prefix) {
  // Do not follow an existing junction/symlink out of this host's output tree.
  let directory = root;
  for (const segment of ['integrations', 'antigravity', '.artifacts']) {
    directory = path.join(directory, segment);
    try { await mkdir(directory); } catch (error) { if (error.code !== 'EEXIST') throw error; }
    const stat = await lstat(directory);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Artifact path must contain only real directories.');
  }
  if (!/^[a-z0-9-]+$/.test(prefix)) throw new Error('Invalid artifact prefix.');
  return mkdtemp(path.join(artifactRoot, prefix));
}
export async function buildAdapter() {
  const directory = await createArtifactDirectory('build-');
  const modulePath = path.join(directory, 'adapter.mjs');
  await build({ absWorkingDir: root, entryPoints: ['src/adapters/antigravity/index.ts'], outfile: modulePath,
    bundle: true, platform: 'node', target: 'node20', format: 'esm',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  });
  return { directory, modulePath };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await buildAdapter()));
