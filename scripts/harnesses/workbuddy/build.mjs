import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
export const outputRoot = path.join(repoRoot, "integrations/workbuddy/.artifacts");
export async function buildAdapter() {
  mkdirSync(outputRoot, { recursive: true });
  await build({ absWorkingDir: repoRoot, entryPoints: ["src/adapters/workbuddy/index.ts"],
    outfile: path.join(outputRoot, "adapter.cjs"), platform: "node", format: "cjs", target: "node18", bundle: true,
    sourcemap: false, logLevel: "warning" });
  return path.join(outputRoot, "adapter.cjs");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await buildAdapter());
}
