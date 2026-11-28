import path from "node:path";
import { build, root, run } from "./lib.mjs";
const out = build();
console.log(run(process.execPath, ["--test", "tests/harnesses/gemini-cli/adapter.test.mjs"], {
  env: { ...process.env, CREWBEE_GEMINI_BUILD: out },
}));
console.log(`Isolated TypeScript output: ${path.relative(root, out)}`);
