import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const artifacts = path.join(root, "integrations/opencode/.artifacts");
mkdirSync(artifacts, { recursive: true });
const runRoot = mkdtempSync(path.join(artifacts, "verify-"));
const stage = path.join(runRoot, "package");
mkdirSync(stage);
const env = { ...process.env, CREWBEE_AUTO_UPDATE: "0", OPENCODE_CONFIG_DIR: path.join(runRoot, "config"), XDG_CACHE_HOME: path.join(runRoot, "cache"), CREWBEE_OPENCODE_BUILD_ROOT: stage };
const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
// The release candidate has the same entrypoints/files as the existing package.
// Lifecycle scripts are excluded in staging; root prepack/build never runs.
const { scripts, ...packageManifest } = manifest;
writeFileSync(path.join(stage, "package.json"), JSON.stringify(packageManifest, null, 2));
function runNode(args, label, cwd = stage) {
  const result = spawnSync(process.execPath, args, { cwd, env, windowsHide: true, encoding: "utf8", timeout: 180_000, maxBuffer: 12 * 1024 * 1024 });
  writeFileSync(path.join(runRoot, `${label}.log`), (result.stdout ?? "") + (result.stderr ?? ""));
  assert.equal(result.status, 0, `${label} failed; see ${runRoot}/${label}.log: ${result.error ?? (result.stdout + result.stderr).slice(-2500)}`);
  return result.stdout;
}
runNode([path.join(root, "node_modules/typescript/bin/tsc"), "-p", path.join(root, "scripts/harnesses/opencode/tsconfig.json"), "--outDir", path.join(stage, "dist")], "typecheck-build");
await esbuild.build({
  absWorkingDir: root, entryPoints: ["src/adapters/opencode/plugin.ts"], bundle: true,
  platform: "node", format: "esm", target: "node18", outfile: path.join(stage, "dist/opencode-plugin.mjs"),
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; import { fileURLToPath as __fileURLToPath } from 'node:url'; import { dirname as __pathDirname } from 'node:path'; const require = __createRequire(import.meta.url); const __dirname = __pathDirname(__fileURLToPath(import.meta.url));" },
});
for (const entry of ["bin", "templates", "opencode-plugin.mjs", "README.md", "LICENSE"]) {
  if (existsSync(path.join(root, entry))) cpSync(path.join(root, entry), path.join(stage, entry), { recursive: true });
}
cpSync(path.join(root, "tests/opencode"), path.join(stage, "tests/opencode"), { recursive: true });
const oldTests = readdirSync(path.join(stage, "tests/opencode")).filter((name) => name.endsWith(".test.mjs")).map((name) => path.join(stage, "tests/opencode", name));
const newTests = readdirSync(path.join(root, "tests/harnesses/opencode")).filter((name) => name.endsWith(".test.mjs")).map((name) => path.join(root, "tests/harnesses/opencode", name));
const testOutput = runNode(["--test", "--test-reporter=tap", "--test-concurrency=1", ...oldTests, ...newTests], "tests");
runNode([path.join(stage, "bin/crewbee.js"), "version"], "cli-smoke");
const plugin = (await import(pathToFileURL(path.join(stage, "dist/opencode-plugin.mjs")))).default;
assert.equal(plugin.id, "crewbee");
assert.equal(typeof plugin.setup, "function");
assert.equal(typeof plugin.server, "function");
const npmCli = process.env.npm_execpath ?? [path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), path.join(path.dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js")].find(existsSync);
assert.ok(npmCli, "Run through npm exec -- node scripts/harnesses/opencode/verify.mjs or provide npm_execpath.");
const packed = JSON.parse(runNode([npmCli, "pack", "--ignore-scripts", "--json", "--pack-destination", runRoot], "pack"))[0];
const names = new Set(packed.files.map((file) => file.path));
for (const name of ["package.json", "dist/opencode-plugin.mjs", "bin/crewbee.js", "dist/src/cli/index.js", "templates/crewbee.json", "dist/src/adapters/opencode/team-inspection.js"]) assert.ok(names.has(name), `Missing package entry: ${name}`);
assert.ok([...names].every((name) => /^(dist\/|bin\/|templates\/|opencode-plugin\.mjs$|package\.json$|README|LICENSE)/.test(name)), "Unexpected package contents");
const tarball = path.join(runRoot, packed.filename);
const summary = { schemaVersion: 1, packageVersion: manifest.version, runRoot, packageRoot: stage, tarball, sha256: createHash("sha256").update(readFileSync(tarball)).digest("hex"), testSummary: testOutput.split(/\r?\n/).filter((line) => /^# (tests|pass|fail|skipped)/.test(line)), packageFileCount: names.size, hostVerification: "not-run", published: false };
writeFileSync(path.join(runRoot, "summary.json"), JSON.stringify(summary, null, 2));
writeFileSync(path.join(artifacts, "latest.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
