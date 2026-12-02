import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { copyPackageInputs, listTrackedPackageInputs } from "./package-inputs.mjs";
import { assertPackageInventory, validatePackageManifest } from "./package-layout.mjs";

export const root = fileURLToPath(new URL("../../../", import.meta.url));
export const artifacts = path.join(root, "integrations/opencode/.artifacts");
export const sha256 = (data) => createHash("sha256").update(data).digest("hex");
export const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
export const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

function command(executable, args, { cwd, env, log }) {
  const result = spawnSync(executable, args, { cwd, env, windowsHide: true, encoding: "utf8", timeout: 180_000, maxBuffer: 16 * 1024 * 1024 });
  if (log) writeFileSync(log, (result.stdout ?? "") + (result.stderr ?? ""));
  assert.equal(result.status, 0, `${path.basename(executable)} failed${log ? `; see ${log}` : ""}: ${result.error ?? result.stderr}`);
  return result.stdout;
}

export function runNode(args, options) {
  return command(process.execPath, args, options);
}

export function inspectArchive(tarball, expected, version) {
  const cwd = path.dirname(tarball);
  const entries = command("tar", ["-tzf", tarball], { cwd }).trimEnd().split(/\r?\n/);
  assert.ok(entries.every((entry) => entry.startsWith("package/")), "Expected npm package/ archive paths");
  const names = entries.map((entry) => entry.slice("package/".length));
  assertPackageInventory(names, expected);
  const detail = command("tar", ["-tvzf", tarball], { cwd }).trimEnd().split(/\r?\n/);
  assert.ok(detail.length === names.length && detail.every((line) => line.startsWith("-")), "Archive must contain ordinary files only");
  const manifest = JSON.parse(command("tar", ["-xOzf", tarball, "package/package.json"], { cwd }));
  validatePackageManifest(manifest, version);
  assert.ok(!manifest.scripts && !manifest.devDependencies, "Staged npm package contains development or lifecycle scripts");
  return names.sort();
}

function files(directory, prefix = "") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = prefix + entry.name;
    if (entry.isDirectory()) return files(path.join(directory, entry.name), `${name}/`);
    assert.ok(entry.isFile(), `Unexpected non-file in isolated package: ${name}`);
    return [name];
  });
}

export async function packOpenCode({ kind = "candidate" } = {}) {
  assert.ok(["candidate", "local", "release"].includes(kind), "Expected candidate, local or release");
  mkdirSync(artifacts, { recursive: true });
  const runRoot = mkdtempSync(path.join(artifacts, "verify-"));
  const stage = path.join(runRoot, "package");
  mkdirSync(stage);
  const env = { ...process.env, CREWBEE_AUTO_UPDATE: "0", OPENCODE_CONFIG_DIR: path.join(runRoot, "config"),
    XDG_CACHE_HOME: path.join(runRoot, "cache"), CREWBEE_OPENCODE_BUILD_ROOT: stage };
  const { scripts, devDependencies, ...manifest } = readJson(path.join(root, "package.json"));
  validatePackageManifest(manifest);
  const lock = readJson(path.join(root, "package-lock.json"));
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[""].version, manifest.version);
  const sourceCommit = command("git", ["rev-parse", "HEAD"], { cwd: root }).trim();
  const sourceClean = !command("git", ["status", "--porcelain"], { cwd: root }).trim();
  writeJson(path.join(stage, "package.json"), manifest);
  runNode([path.join(root, "node_modules/typescript/bin/tsc"), "-p", path.join(root, "scripts/harnesses/opencode/tsconfig.json"),
    "--outDir", path.join(stage, "dist")], { cwd: stage, env, log: path.join(runRoot, "typecheck-build.log") });
  await esbuild.build({
    absWorkingDir: root, entryPoints: ["src/adapters/opencode/plugin.ts"], bundle: true,
    platform: "node", format: "esm", target: "node18", outfile: path.join(stage, "dist/opencode-plugin.mjs"),
    banner: { js: "import { createRequire as __createRequire } from 'node:module'; import { fileURLToPath as __fileURLToPath } from 'node:url'; import { dirname as __pathDirname } from 'node:path'; const require = __createRequire(import.meta.url); const __dirname = __pathDirname(__fileURLToPath(import.meta.url));" },
  });
  copyPackageInputs(root, stage, listTrackedPackageInputs(root));
  assert.match(readFileSync(path.join(stage, "LICENSE"), "utf8"), /^MIT License\b/);
  const expected = files(stage).sort();
  assertPackageInventory(expected);

  const npmCli = [process.env.npm_execpath, path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"),
    path.join(path.dirname(process.execPath), "../lib/node_modules/npm/bin/npm-cli.js")].find((file) => file && existsSync(file));
  assert.ok(npmCli, "Run with npm run pack:release or use a Node installation with npm");
  const packed = JSON.parse(runNode([npmCli, "pack", "--ignore-scripts", "--offline", "--json", "--pack-destination", runRoot],
    { cwd: stage, env, log: path.join(runRoot, "pack.log") }))[0];
  assert.equal(packed.filename, `crewbee-${manifest.version}.tgz`);
  const tarball = path.join(runRoot, packed.filename);
  const names = inspectArchive(tarball, expected, manifest.version);
  assertPackageInventory(packed.files.map((file) => file.path), names);
  const bytes = readFileSync(tarball);
  assert.equal(packed.integrity, `sha512-${createHash("sha512").update(bytes).digest("base64")}`);

  const unpacked = path.join(runRoot, "unpacked");
  mkdirSync(unpacked);
  command("tar", ["-xzf", tarball, "-C", unpacked], { cwd: runRoot });
  const extracted = path.join(unpacked, "package");
  for (const name of names) {
    assert.equal(sha256(readFileSync(path.join(extracted, name))), sha256(readFileSync(path.join(stage, name))), `Pack changed ${name}`);
  }
  const cliVersion = JSON.parse(runNode(["bin/crewbee.js", "version", "--json"],
    { cwd: extracted, env, log: path.join(runRoot, "cli-smoke.log") }));
  assert.equal(cliVersion.current.packageName, "crewbee");
  assert.equal(cliVersion.current.version, manifest.version);
  runNode(["--input-type=module", "-e", [
    "import assert from 'node:assert/strict';",
    "import plugin from 'crewbee'; import server from 'crewbee/server'; import shim from './opencode-plugin.mjs';",
    "assert.equal(plugin, server); assert.equal(plugin, shim); assert.equal(plugin.id, 'crewbee');",
    "assert.equal(typeof plugin.server, 'function'); assert.equal(typeof plugin.setup, 'function');",
  ].join(" ")], { cwd: extracted, env, log: path.join(runRoot, "entrypoints-smoke.log") });

  const summary = { schemaVersion: 1, packageVersion: manifest.version, sourceCommit, sourceClean, runRoot, packageRoot: stage, tarball,
    sha256: sha256(bytes), integrity: packed.integrity, packageFileCount: names.length, files: names,
    packageVerification: "archive-entries-and-bytes-cli-dual-entrypoints-passed", hostVerification: "not-run", published: false };
  if (kind !== "candidate") {
    const output = path.join(root, ".artifacts", kind);
    mkdirSync(output, { recursive: true });
    const name = kind === "local" ? "crewbee-local.tgz" : packed.filename;
    const pending = path.join(mkdtempSync(path.join(output, ".pack-")), name);
    copyFileSync(tarball, pending);
    summary.tarball = path.join(output, name);
    renameSync(pending, summary.tarball);
    writeJson(path.join(output, "summary.json"), summary);
  }
  writeJson(path.join(runRoot, "summary.json"), summary);
  return { summary, env };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { summary } = await packOpenCode({ kind: process.argv[2] ?? "candidate" });
  console.log(`Packed ${summary.packageFileCount} files to ${summary.tarball}\nSHA-256 ${summary.sha256}`);
}
