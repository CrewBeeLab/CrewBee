import { build } from "esbuild";
import { recordBuild } from "./build-state.mjs";
import { mkdirSync } from "node:fs";
mkdirSync(".artifacts/harnesses/qwen-code/build", { recursive: true });
const result = await build({ entryPoints: ["src/adapters/qwen-code/index.ts", "src/adapters/qwen-code/collaboration.ts",
  "src/agent-teams/filesystem.ts"], outdir: ".artifacts/harnesses/qwen-code/build", outbase: "src",
  metafile: true, bundle: true, platform: "node", target: "node22", format: "esm", outExtension: { ".js": ".mjs" }, packages: "external" });

recordBuild(result.metafile);
