import { build } from 'esbuild';
import { mkdir, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const artifactRoot = path.join(root, 'integrations/antigravity/.artifacts');
export async function buildAdapter() {
  await mkdir(artifactRoot, { recursive: true });
  const directory = await mkdtemp(path.join(artifactRoot, 'build-'));
  const modulePath = path.join(directory, 'adapter.mjs');
  await build({ absWorkingDir: root, entryPoints: ['src/adapters/antigravity/index.ts'], outfile: modulePath,
    bundle: true, platform: 'node', target: 'node20', format: 'esm',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  });
  return { directory, modulePath };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await buildAdapter()));
