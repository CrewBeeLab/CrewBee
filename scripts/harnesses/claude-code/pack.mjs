import { mkdirSync, writeFileSync, readFileSync, mkdtempSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { buildAdapter, root } from "./build.mjs";
export async function packTeam(teamDirectory, options = {}) {
  const built = await buildAdapter();
  const api = await import(pathToFileURL(path.join(built, "adapter.mjs")));
  const projection = api.projectClaudePlugin(api.loadClaudeTeam(teamDirectory), options);
  const out = mkdtempSync(path.join(path.dirname(built), "package-"));
  const plugin = path.join(out, projection.policy.pluginName);
  const files = { ...projection.files, "scripts/guard.mjs": readFileSync(path.join(built, "guard-cli.mjs"), "utf8"), "README.md": readFileSync(path.join(root, "integrations/claude-code/PLUGIN-README.md"), "utf8"), "LICENSE": readFileSync(path.join(root, "LICENSE"), "utf8") };
  for (const [name, value] of Object.entries(files)) {
    const target = path.join(plugin, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, value, { flag: "wx" });
  }
  const sums = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)).map(([name, value]) => [name, createHash("sha256").update(value).digest("hex")]));
  writeFileSync(path.join(plugin, "checksums.json"), JSON.stringify(sums, null, 2) + "\n", { flag: "wx" });
  const archive = path.join(out, `${projection.policy.pluginName}-${api.adapterVersion}.tgz`);
  const tar = spawnSync("tar", ["-czf", archive, "-C", out, projection.policy.pluginName], { windowsHide: true, encoding: "utf8" });
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.error ?? tar.stderr}`);
  const sha256 = createHash("sha256").update(readFileSync(archive)).digest("hex");
  writeFileSync(`${archive}.sha256`, `${sha256}  ${path.basename(archive)}\n`, { flag: "wx" });
  return { plugin, archive, sha256, leader: projection.policy.leader, files: Object.keys(files).length + 1 };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(a => a.startsWith("--"))) throw new Error("Usage: node pack.mjs [team-directory]; no publishing or installation flags");
  if (args.length > 1) throw new Error("Expected at most one Team directory");
  console.log(JSON.stringify(await packTeam(path.resolve(args[0] ?? path.join(root, "integrations/claude-code/example-team"))), null, 2));
}
