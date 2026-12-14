import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// V1 waits for SDK installation in both global and explicit config directories.
// Prepare real locked dependencies before timing native Agent discovery.
export function prepareV1Dependencies({ version, configRoot, env, evidenceRoot }) {
  assert.match(version, /^1\.\d+\.\d+$/);
  const directories = [path.join(env.XDG_CONFIG_HOME, "opencode"), configRoot];
  const userconfig = path.join(evidenceRoot, "npmrc");
  writeFileSync(userconfig, "");
  const npmArgs = process.platform === "win32"
    ? [process.env.npm_execpath ?? path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js")]
    : [];
  for (const [index, directory] of directories.entries()) {
    mkdirSync(directory, { recursive: true });
    const started = Date.now();
    const result = spawnSync(process.platform === "win32" ? process.execPath : "npm", [
      ...npmArgs, "install", "--prefix", directory, `@opencode-ai/plugin@${version}`,
      "--save-exact", "--ignore-scripts", "--no-audit", "--no-fund",
      "--registry=https://registry.npmjs.org", "--fetch-retries=1",
      "--fetch-timeout=60000",
    ], {
      cwd: evidenceRoot, env: {
        ...env, npm_config_userconfig: userconfig,
        npm_config_cache: path.join(evidenceRoot, "npm-cache"),
      },
      windowsHide: true,
      encoding: "utf8", timeout: 180_000, maxBuffer: 8 * 1024 * 1024,
    });
    writeFileSync(path.join(evidenceRoot, `sdk-${index}-stdout.log`), result.stdout ?? "");
    writeFileSync(path.join(evidenceRoot, `sdk-${index}-stderr.log`), result.stderr ?? "");
    writeFileSync(path.join(evidenceRoot, `sdk-${index}-result.json`), JSON.stringify({
      phase: "sdk-preparation", version, directory, durationMs: Date.now() - started,
      status: result.status, signal: result.signal, error: result.error?.message,
    }, null, 2));
    assert.equal(result.status, 0, `V1 SDK preparation failed: ${result.error ?? result.stderr}. Evidence: ${evidenceRoot}`);
    const installed = JSON.parse(readFileSync(path.join(directory, "node_modules/@opencode-ai/plugin/package.json"), "utf8"));
    assert.equal(installed.version, version);
    console.log(`Prepared OpenCode SDK ${version} in ${Date.now() - started}ms`);
  }
}
