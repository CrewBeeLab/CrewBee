import assert from "node:assert/strict";

const bundle = "dist/opencode-plugin.mjs";
const modules = ["adapters/opencode", "agent-teams", "cli", "core", "install", "loader", "normalize", "render", "runtime", "update"];
const sharedAdapter = ["js", "js.map", "d.ts", "d.ts.map"].map((extension) => `dist/src/adapters/index.${extension}`);
export const packageRoots = [bundle, ...modules.map((name) => `dist/src/${name}`), ...sharedAdapter, "bin", "templates", "opencode-plugin.mjs"];
const requiredFiles = [
  "package.json", "LICENSE", "README.md", bundle, "opencode-plugin.mjs", "bin/crewbee.js",
  "dist/src/cli/index.js", "dist/src/adapters/opencode/plugin.d.ts", "dist/src/adapters/opencode/team-inspection.js",
  "templates/crewbee.json", "templates/teams/general-team/team.manifest.yaml",
];

const numeric = "(?:0|[1-9][0-9]*)";
const prerelease = `(?:${numeric}|[0-9]*[a-zA-Z-][0-9a-zA-Z-]*)`;
export const versionPattern = new RegExp(`^${numeric}\\.${numeric}\\.${numeric}(?:-${prerelease}(?:\\.${prerelease})*)?$`);

export function validatePackageManifest(manifest, version) {
  assert.equal(manifest.name, "crewbee");
  assert.match(manifest.version, versionPattern);
  if (version !== undefined) assert.equal(manifest.version, version, "Package version differs from release input");
  assert.equal(manifest.license, "MIT");
  assert.equal(manifest.repository?.url, "git+https://github.com/CrewBeeLab/CrewBee.git");
  assert.equal(manifest.main, `./${bundle}`);
  assert.equal(manifest.types, "./dist/src/adapters/opencode/plugin.d.ts");
  assert.deepEqual(manifest.exports, { ".": `./${bundle}`, "./server": `./${bundle}` });
  assert.deepEqual(manifest.bin, { crewbee: "bin/crewbee.js" });
  assert.equal(manifest.engines.opencode, "^1.18.29 || ^2.2.0");
  assert.deepEqual(Object.keys(manifest.dependencies ?? {}).sort(), ["yaml", "zod"]);
  assert.ok(Object.values(manifest.dependencies).every((range) => typeof range === "string" && range.trim()));
  assert.deepEqual([...manifest.files].sort(), [...packageRoots].sort(), "Root npm allowlist must match the OpenCode package layout");
}

export function assertPackageInventory(names, expected) {
  assert.equal(new Set(names).size, names.length, "Duplicate file in package");
  for (const name of names) {
    assert.ok(typeof name === "string" && !name.split("/").some((part) => !part || part.startsWith(".") ||
      /[\\:\u0000-\u001f]/.test(part)), `Unsafe package path: ${name}`);
    const compiled = modules.some((dir) => name.startsWith(`dist/src/${dir}/`)) && /\.(?:js|d\.ts)(?:\.map)?$/.test(name);
    const asset = name.startsWith("templates/");
    assert.ok(compiled || asset || sharedAdapter.includes(name) || requiredFiles.includes(name), `Unexpected package file: ${name}`);
  }
  for (const file of requiredFiles) assert.ok(names.includes(file), `Missing package file: ${file}`);
  if (expected) assert.deepEqual([...names].sort(), [...expected].sort(), "Archive differs from the isolated staging file list");
}
