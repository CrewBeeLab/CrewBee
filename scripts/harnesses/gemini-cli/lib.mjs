import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const artifacts = path.join(root, "integrations/gemini-cli/.artifacts");
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}):\n${result.stdout ?? ""}${result.stderr ?? ""}`);
  return result.stdout;
}
export function build() {
  mkdirSync(artifacts, { recursive: true });
  const out = mkdtempSync(path.join(artifacts, "build-"));
  run(process.execPath, [path.join(root, "node_modules/typescript/bin/tsc"), "-p", "scripts/harnesses/gemini-cli/tsconfig.json", "--outDir", out]);
  return out;
}
export function adapter(out) {
  return createRequire(import.meta.url)(path.join(out, "src/adapters/gemini-cli/index.js"));
}
export function materialize(projection, destination) {
  // A new directory is mandatory: no generated/user files are overwritten.
  mkdirSync(path.dirname(destination), { recursive: true });
  mkdirSync(destination);
  const files = { ...projection.files,
    "hooks/boundary.cjs": readFileSync(path.join(root, "integrations/gemini-cli/hooks/boundary.cjs"), "utf8"),
    "README.md": readFileSync(path.join(root, "integrations/gemini-cli/README.md"), "utf8"),
    "LICENSE": readFileSync(path.join(root, "LICENSE"), "utf8"),
  };
  const hashes = {};
  for (const [name, content] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    if (name.split("/").some(p => p === ".." || p === ".") || path.isAbsolute(name) || name.includes("\\")) throw new Error(`Unsafe output path ${name}`);
    const target = path.join(destination, name);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content, { flag: "wx" });
    hashes[name] = createHash("sha256").update(content).digest("hex");
  }
  writeFileSync(path.join(destination, "crewbee-files.json"), `${JSON.stringify(hashes, null, 2)}\n`, { flag: "wx" });
  return hashes;
}
