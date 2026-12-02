import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const stateFile = ".artifacts/harnesses/qwen-code/build/build-state.json";
const digest = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
export function recordBuild(metafile) {
  const files = [...new Set([...Object.keys(metafile.inputs), ...Object.keys(metafile.outputs),
    "scripts/harnesses/qwen-code/build.mjs", "scripts/harnesses/qwen-code/build-state.mjs",
    "package.json", "package-lock.json", "tsconfig.base.json"])];
  writeFileSync(stateFile, JSON.stringify(Object.fromEntries(files.map(file => [file, digest(file)])), null, 2) + "\n");
}
export function assertCurrentBuild() {
  let state;
  try { state = JSON.parse(readFileSync(stateFile, "utf8")); }
  catch { throw new Error("Missing build provenance; run the Qwen isolated build before packaging."); }
  for (const [file, hash] of Object.entries(state)) {
    let actual;
    try { actual = digest(file); } catch { /* Missing inputs/outputs are stale too. */ }
    if (actual !== hash) throw new Error(`Stale Qwen build: ${file}. Rebuild before packaging.`);
  }
}
