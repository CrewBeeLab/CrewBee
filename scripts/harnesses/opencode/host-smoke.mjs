// Downloads an exact official platform package, verifies npm integrity, then loads
// the prepared CrewBee tarball in a private host. No provider/model request is made.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHostSmokeConfig } from "./host-config.mjs";
import { prepareV1Dependencies } from "../../prepare-opencode-v1-smoke.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const [, , version, ...argsFromCli] = process.argv;
assert.match(version ?? "", /^(1|2)\.\d+\.\d+$/, "Usage: host-smoke.mjs <host version> [host.tgz] [--summary file]");
const summaryIndex = argsFromCli.indexOf("--summary");
const summaryFile = summaryIndex === -1 ? path.join(root, "integrations/opencode/.artifacts/latest.json") : argsFromCli.splice(summaryIndex, 2)[1];
assert.ok(summaryFile && argsFromCli.length <= 1, "Expected one optional host archive and --summary file");
const major = Number(version.split(".")[0]);
const platform = { win32: "windows", linux: "linux", darwin: "darwin" }[process.platform];
assert.ok(platform && ["x64", "arm64"].includes(process.arch), "Unsupported platform");
const summary = JSON.parse(readFileSync(summaryFile, "utf8"));
assert.equal(createHash("sha256").update(readFileSync(summary.tarball)).digest("hex"), summary.sha256, "Candidate tarball changed since verification");
const work = mkdtempSync(path.join(path.dirname(summary.packageRoot), `host-${version}-`));
const hostPackage = `${major === 2 ? "@opencode/cli" : "opencode"}-${platform}-${process.arch}`;
const registryUrl = `https://registry.npmjs.org/${hostPackage}/${version}`;
let phase = "official-host-download";
process.on("uncaughtExceptionMonitor", (error) => {
  writeFileSync(path.join(work, "failure.json"), JSON.stringify({ hostPackage, version, phase, result: "failed", candidateSha256: summary.sha256, error: String(error), modelRequest: false }, null, 2));
});
async function fetchChecked(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  assert.ok(response.ok, `HTTP ${response.status}: ${url}`);
  return response;
}
console.log(`Fetching ${hostPackage}@${version}; evidence directory ${work}`);
const metadata = await (await fetchChecked(registryUrl)).json();
assert.equal(metadata.version, version);
assert.equal(new URL(metadata.dist.tarball).origin, "https://registry.npmjs.org");
const archive = argsFromCli[0]
  ? readFileSync(path.resolve(argsFromCli[0]))
  : Buffer.from(await (await fetchChecked(metadata.dist.tarball)).arrayBuffer());
assert.equal(`sha512-${createHash("sha512").update(archive).digest("base64")}`, metadata.dist.integrity, "Host tarball integrity mismatch");
const archivePath = path.join(work, "host.tgz");
writeFileSync(archivePath, archive);
function tar(args) {
  const result = spawnSync("tar", args, { windowsHide: true, encoding: "utf8", timeout: 60_000, maxBuffer: 5 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr ?? String(result.error));
  return result.stdout;
}
function extract(archivePath, target) {
  const entries = tar(["-tzf", archivePath]).trim().split(/\r?\n/);
  assert.ok(entries.every((entry) => entry.startsWith("package/") && !entry.includes("..") && !entry.includes("\\")), "Unsafe archive entry");
  mkdirSync(target);
  tar(["-xzf", archivePath, "-C", target]);
}
extract(archivePath, path.join(work, "host"));
extract(summary.tarball, path.join(work, "candidate"));
phase = "host-agent-loading";
const candidate = path.join(work, "candidate/package");
const executable = path.join(work, "host/package/bin", process.platform === "win32" ? "opencode.exe" : "opencode");
const project = path.join(work, "project");
const config = path.join(work, "config");
mkdirSync(project); mkdirSync(config);
writeFileSync(path.join(config, "opencode.json"), JSON.stringify(createHostSmokeConfig(major, candidate)));
// Deliberately do not inherit provider credentials, user config, or an existing server URL.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(PATH|PATHEXT|SystemRoot|WINDIR|COMSPEC|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE)$/i.test(key)));
Object.assign(env, {
  HOME: work, USERPROFILE: work, APPDATA: path.join(work, "appdata"), LOCALAPPDATA: path.join(work, "localappdata"),
  TEMP: work, TMP: work, OPENCODE_CONFIG_DIR: config,
  XDG_CONFIG_HOME: path.join(work, "xdg-config"), XDG_DATA_HOME: path.join(work, "data"),
  XDG_CACHE_HOME: path.join(work, "cache"), XDG_STATE_HOME: path.join(work, "state"),
  OPENCODE_DISABLE_PROJECT_CONFIG: "true", OPENCODE_DISABLE_MODELS_FETCH: "true", OPENCODE_PRINT_LOGS: "1", CREWBEE_AUTO_UPDATE: "0",
});
const args = major === 1 ? ["debug", "agent", "coding-leader"] : ["debug", "agents", "--standalone"];
if (major === 1) {
  phase = "sdk-preparation";
  prepareV1Dependencies({ version, configRoot: config, env, evidenceRoot: work });
}
phase = "host-agent-loading";
const started = Date.now();
const result = spawnSync(executable, args, { cwd: project, env, windowsHide: true, encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024 });
writeFileSync(path.join(work, "stdout.log"), result.stdout ?? "");
writeFileSync(path.join(work, "stderr.log"), result.stderr ?? "");
writeFileSync(path.join(work, "host-result.json"), JSON.stringify({ phase, durationMs: Date.now() - started, status: result.status, signal: result.signal, error: result.error?.message }, null, 2));
assert.equal(result.status, 0, `Host loading failed: ${result.error ?? (result.stderr ?? "").slice(-2000)}. Evidence: ${work}`);
const agents = JSON.parse(result.stdout);
if (major === 1) {
  assert.equal(agents.name, "coding-leader"); assert.equal(agents.mode, "primary");
} else {
  for (const id of ["coding-leader", "coding-executor", "coding-reviewer"]) assert.ok(agents.some((agent) => agent.id === id), `Missing ${id}`);
}
const evidence = { hostPackage, version, registryUrl, integrity: metadata.dist.integrity, candidateSha256: summary.sha256, result: "real-host-agent-loading-passed", modelRequest: false, cli: args, work };
writeFileSync(path.join(work, "summary.json"), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify(evidence, null, 2));
