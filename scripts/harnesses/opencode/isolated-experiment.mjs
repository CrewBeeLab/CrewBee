import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const sha256 = (data) => createHash("sha256").update(data).digest("hex");
export function isolatedEnv(home) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(PATH|PATHEXT|SystemRoot|WINDIR|COMSPEC|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE)$/i.test(key)));
  return { ...env, HOME: home, USERPROFILE: home, APPDATA: path.join(home, "appdata"), LOCALAPPDATA: path.join(home, "localappdata"),
    TEMP: home, TMP: home, XDG_CONFIG_HOME: path.join(home, "xdg-config"), XDG_DATA_HOME: path.join(home, "data"),
    XDG_CACHE_HOME: path.join(home, "cache"), XDG_STATE_HOME: path.join(home, "state"), OPENCODE_CONFIG_DIR: path.join(home, "config"),
    OPENCODE_DISABLE_MODELS_FETCH: "true", CREWBEE_AUTO_UPDATE: "0" };
}
export function snapshot(directory) {
  const entries = readdirSync(directory, { recursive: true, withFileTypes: true }).filter((e) => e.isFile());
  return Object.fromEntries(entries.map((e) => {
    const file = path.join(e.parentPath, e.name);
    return [path.relative(directory, file).replaceAll("\\", "/"), sha256(readFileSync(file))];
  }).sort(([a], [b]) => a.localeCompare(b)));
}
export function createExperiment(prefix) {
  const candidate = JSON.parse(readFileSync(path.join(root, "integrations/opencode/.artifacts/latest.json"), "utf8"));
  assert.equal(sha256(readFileSync(candidate.tarball)), candidate.sha256, "Candidate changed");
  const work = mkdtempSync(path.join(root, `integrations/opencode/.artifacts/${prefix}-`));
  const unpack = path.join(work, "candidate"); mkdirSync(unpack);
  const listed = spawnSync("tar", ["-tzf", candidate.tarball], { encoding: "utf8", windowsHide: true, timeout: 30_000 });
  assert.equal(listed.status, 0);
  assert.ok(listed.stdout.trim().split(/\r?\n/).every((e) => e.startsWith("package/") && !e.includes("..") && !e.includes("\\")));
  const extracted = spawnSync("tar", ["-xzf", candidate.tarball, "-C", unpack], { encoding: "utf8", windowsHide: true, timeout: 30_000 });
  assert.equal(extracted.status, 0, extracted.stderr);
  return { work, candidate, packageRoot: path.join(unpack, "package") };
}
export function prepareProject(packageRoot, project, runtime) {
  mkdirSync(project);
  const teams = path.join(project, ".crewbee/teams"); mkdirSync(teams, { recursive: true });
  cpSync(path.join(packageRoot, "templates/teams/general-team"), path.join(teams, "general-team"), { recursive: true, force: false, errorOnExist: true });
  writeFileSync(path.join(project, ".crewbee/crewbee.json"), JSON.stringify({ config_version: 2, teams: [{ path: "@teams/general-team", enabled: true, priority: 0 }] }, null, 2));
  prepareRuntime(packageRoot, runtime);
}
export function prepareRuntime(packageRoot, runtime) {
  mkdirSync(path.join(runtime, "config"), { recursive: true });
  writeFileSync(path.join(runtime, "config/opencode.json"), JSON.stringify({ plugins: [{ package: pathToFileURL(packageRoot).href }] }, null, 2), { flag: "wx" });
}
export function invokeHost(binary, args, project, runtime, logs, label, timeout = 45_000) {
  const result = spawnSync(binary, args, { cwd: project, env: isolatedEnv(runtime), windowsHide: true, encoding: "utf8", timeout, maxBuffer: 16 * 1024 * 1024 });
  writeFileSync(path.join(logs, `${label}.stdout.log`), result.stdout ?? "", { flag: "wx" });
  writeFileSync(path.join(logs, `${label}.stderr.log`), result.stderr ?? "", { flag: "wx" });
  writeFileSync(path.join(logs, `${label}.process.json`), JSON.stringify({ args, exitCode: result.status, signal: result.signal, error: result.error?.message }, null, 2), { flag: "wx" });
  assert.equal(result.status, 0, `${label} failed; inspect experiment logs`);
  return result.stdout;
}
