import { build } from "esbuild";
import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export async function buildAdapter() {
  const parent = path.join(root, ".artifacts/harnesses/claude-code");
  mkdirSync(parent, { recursive: true });
  const out = mkdtempSync(path.join(parent, "build-"));
  await build({ absWorkingDir: root, entryPoints: { adapter: "src/adapters/claude-code/index.ts", guard: "src/adapters/claude-code/guard.ts", "guard-cli": "src/adapters/claude-code/guard-cli.ts" }, outdir: out, bundle: true, platform: "node", target: "node18", format: "esm", banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' }, outExtension: { ".js": ".mjs" } });
  return out;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(await buildAdapter());
