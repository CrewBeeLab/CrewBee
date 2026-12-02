import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { root } from "./build.mjs";
import { packTeam } from "./pack.mjs";

const pluginName = "crewbee-native-review-team";
const marketplaceName = "crewbee-lab";
const pluginPath = "plugins/" + pluginName;
const marketplaceManifest = ".claude-plugin/marketplace.json";
const example = path.join(root, "integrations/claude-code/example-team");
const inputs = path.join(root, "integrations/claude-code");
const names = ["leader", "explorer", "verifier", "reviewer"].map(role => "native-review-" + role);
const pluginFiles = [
  ".claude-plugin/plugin.json", "crewbee-policy.json", "crewbee-projection.json",
  "hooks/hooks.json", "scripts/guard.mjs", "README.md", "LICENSE",
  ...names.map(name => "agents/" + name + ".md"), "checksums.json",
].sort();
const semver = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)-(?:[a-z][a-z0-9-]*)\.(?:0|[1-9]\d*)$/;
const hash = value => createHash("sha256").update(value).digest("hex");
const bytes = (dir, file) => readFileSync(path.join(dir, file));
const json = (dir, file) => JSON.parse(bytes(dir, file).toString("utf8"));
const win = process.platform === "win32";
const expectedTag = version => "harness-claude-code-v" + version;
const zipName = version => pluginName + "-" + version + ".zip";
const githubRepository = "https://github.com/CrewBeeLab/CrewBee";

function filesUnder(directory) {
  assert(lstatSync(directory).isDirectory(), "Expected a regular directory: " + directory);
  const result = [];
  function visit(dir, prefix = "") {
    for (const name of readdirSync(dir)) {
      const relative = prefix + name;
      const stat = lstatSync(path.join(dir, name));
      if (stat.isDirectory()) visit(path.join(dir, name), relative + "/");
      else {
        assert(stat.isFile(), "Non-regular distribution entry: " + relative);
        result.push(relative);
      }
    }
  }
  visit(directory);
  return result.sort();
}

function writeJson(directory, file, value) {
  const target = path.join(directory, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, windowsHide: true, maxBuffer: 4 * 1024 * 1024, timeout: 30_000 });
  if (result.status !== 0) throw new Error(command + " failed: " + (result.error?.message ?? result.stderr.toString("utf8")));
  return result.stdout;
}

function checkPlugin(directory) {
  assert.deepEqual(filesUnder(directory), pluginFiles, "Plugin file allowlist mismatch");
  const manifest = json(directory, ".claude-plugin/plugin.json");
  assert.deepEqual(Object.keys(manifest).sort(), ["description", "name", "version"], "Unexpected plugin manifest keys");
  assert.equal(manifest.name, pluginName);
  assert(semver.test(manifest.version), "Expected a host prerelease version");
  assert(typeof manifest.description === "string" && manifest.description.trim(), "Missing plugin description");
  const sums = json(directory, "checksums.json");
  const expected = pluginFiles.filter(file => file !== "checksums.json");
  assert.deepEqual(Object.keys(sums).sort(), expected, "Plugin checksum allowlist mismatch");
  for (const file of expected) {
    const content = bytes(directory, file);
    assert(content.length < 256 * 1024, file + " exceeds directory review size threshold");
    assert.equal(hash(content), sums[file], "Plugin integrity mismatch: " + file);
  }

  const policy = json(directory, "crewbee-policy.json");
  const projection = json(directory, "crewbee-projection.json");
  assert.equal(policy.schemaVersion, 1);
  assert.equal(policy.pluginName, manifest.name);
  assert.equal(policy.leader, pluginName + ":native-review-leader");
  assert.equal(projection.schemaVersion, 1);
  assert.equal(projection.leader, policy.leader);
  assert.equal(projection.adapterVersion, manifest.version);
  assert.equal(projection.realHostVerified, false);
  assert.deepEqual(Object.keys(policy.roles).sort(), names.map(name => pluginName + ":" + name).sort());
  for (const name of names) {
    const text = bytes(directory, "agents/" + name + ".md").toString("utf8");
    const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    assert(frontmatter, "Missing Agent frontmatter: " + name);
    const agent = parse(frontmatter[1]);
    assert.deepEqual(Object.keys(agent).sort(), ["description", "model", "name", "tools"]);
    assert.equal(agent.name, name);
    assert(typeof agent.description === "string" && agent.description.trim());
    assert.equal(agent.model, "inherit");
    assert.deepEqual(agent.tools, policy.roles[pluginName + ":" + agent.name].tools);
  }

  const hookPath = "$" + '{CLAUDE_PLUGIN_ROOT}/scripts/guard.mjs';
  assert.deepEqual(json(directory, "hooks/hooks.json"), {
    hooks: { PreToolUse: [{ matcher: ".*", hooks: [{ type: "command", command: 'node "' + hookPath + '"', timeout: 10 }] }] },
  }, "Unexpected Hook invocation");
  assert.equal(hash(bytes(directory, "LICENSE")), hash(bytes(root, "LICENSE")), "Expected the complete CrewBee license");
  const readme = bytes(directory, "README.md").toString("utf8");
  const withoutCode = readme.replace(/^(\x60{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*/gm, "");
  assert((withoutCode.match(/\b[a-z][a-z'-]*\b/gi) ?? []).length >= 40, "Directory README needs at least 40 words outside code blocks");
  return manifest;
}

function checkZip(zip, directory) {
  const listing = (win ? run("tar", ["-tf", zip]) : run("unzip", ["-Z1", zip])).toString("utf8").trim().split(/\r?\n/);
  const allowedDirs = new Set();
  const expected = pluginFiles.map(file => pluginName + "/" + file);
  for (const name of expected) {
    for (let i = name.indexOf("/"); i !== -1; i = name.indexOf("/", i + 1)) allowedDirs.add(name.slice(0, i + 1));
  }
  assert.equal(new Set(listing).size, listing.length, "Duplicate ZIP entry");
  assert.deepEqual(listing.filter(name => !allowedDirs.has(name)).sort(), expected.sort(), "ZIP entry allowlist mismatch");
  for (const file of pluginFiles) {
    const entry = pluginName + "/" + file;
    const decoded = win ? run("tar", ["-xOf", zip, entry]) : run("unzip", ["-p", zip, entry]);
    assert.equal(hash(decoded), hash(bytes(directory, file)), "ZIP content mismatch: " + entry);
  }
}

export function checkDistribution(directory) {
  const actual = filesUnder(directory);
  const market = path.join(directory, "marketplace");
  const plugin = path.join(market, pluginPath);
  const manifest = checkPlugin(plugin);
  const zip = zipName(manifest.version);
  const known = [
    ...pluginFiles.map(file => "marketplace/" + pluginPath + "/" + file),
    "marketplace/" + marketplaceManifest, zip, zip + ".sha256", "submission.json", "source.json",
  ].sort();
  assert.deepEqual(actual, [...known, "integrity.json"].sort(), "Distribution file allowlist mismatch");
  assert.deepEqual(json(market, marketplaceManifest), {
    name: marketplaceName, owner: { name: "CrewBeeLab" },
    plugins: [{ name: pluginName, source: "./" + pluginPath }],
  }, "Marketplace manifest or relative source mismatch");
  const integrity = json(directory, "integrity.json");
  assert.equal(integrity.schemaVersion, 1);
  assert.deepEqual(Object.keys(integrity.sha256).sort(), known, "Distribution checksum allowlist mismatch");
  for (const file of known) assert.equal(hash(bytes(directory, file)), integrity.sha256[file], "Distribution integrity mismatch: " + file);
  const sha256 = integrity.sha256[zip];
  assert.equal(bytes(directory, zip + ".sha256").toString("utf8"), sha256 + "  " + zip + "\n", "ZIP sidecar mismatch");
  const source = json(directory, "source.json");
  assert.deepEqual(Object.keys(source), ["revision"], "Unexpected candidate source fields");
  assert(source.revision === null || /^[a-f0-9]{40}$/.test(source.revision), "Invalid candidate source revision");
  assert.deepEqual(json(directory, "submission.json"), submission(manifest.version), "Submission material does not match the candidate");
  checkZip(path.join(directory, zip), plugin);
  return { directory, plugin, zip, sha256, version: manifest.version, tag: expectedTag(manifest.version), revision: source.revision, files: known.length + 1, nativeVerified: false };
}

function submission(version) {
  return {
    schemaVersion: 1,
    portal: "https://claude.ai/directory/manage",
    type: "Plugin bundle",
    plugin: { name: pluginName, version, license: "MIT", categorySuggestion: "development", path: pluginPath },
    sourceRepository: githubRepository,
    distributionRepository: null,
    trackedBranchOrTag: null,
    publisherName: null,
    contactEmail: null,
    description: "A CrewBee Team preview for read-only code and test inspection with a separate reviewer in Claude Code.",
    dataHandling: {
      observed: "The command Hook receives tool events on stdin, consults the bundled policy, and returns a scoped deny/ask decision. The guard does not persist event data or make network requests. Claude Code itself handles session and model data.",
      ownerReview: null,
      complianceAcknowledgements: null,
    },
    reviewNotes: [
      "The Node.js command executes readable guard.mjs inside the plugin folder and can require a directory reviewer.",
      "Claude Code native loading and Hook behavior remain unverified. Desktop, IDE, cloud, and Cowork are outside the accepted preview scope.",
      "Submit the generated plugin folder from a GitHub ref. The CI checkout does not contain generated files.",
    ],
  };
}

export async function buildDistribution(packed) {
  packed ??= await packTeam(example);
  const manifest = checkPlugin(packed.plugin);
  const directory = mkdtempSync(path.join(path.dirname(path.dirname(packed.plugin)), "distribution-"));
  const market = path.join(directory, "marketplace");
  const plugin = path.join(market, pluginPath);
  for (const file of pluginFiles) {
    const target = path.join(plugin, file);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(packed.plugin, file), target);
  }
  writeJson(market, marketplaceManifest, json(inputs, "marketplace.json"));
  const name = zipName(manifest.version);
  const target = path.join(directory, name);
  if (win) run("tar", ["-a", "-cf", target, "-C", path.dirname(plugin), pluginName]);
  else run("zip", ["-q", "-r", "-X", target, pluginName], path.dirname(plugin));
  writeFileSync(target + ".sha256", hash(bytes(directory, name)) + "  " + name + "\n", { flag: "wx" });
  writeJson(directory, "submission.json", submission(manifest.version));
  writeJson(directory, "source.json", { revision: process.env.GITHUB_SHA ?? null });
  const sha256 = Object.fromEntries(filesUnder(directory).map(file => [file, hash(bytes(directory, file))]));
  writeJson(directory, "integrity.json", { schemaVersion: 1, sha256 });
  return checkDistribution(directory);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 0 || (args.length === 1 && args[0] === "build")) console.log(JSON.stringify(await buildDistribution(), null, 2));
  else if (args.length === 2 && args[0] === "check") console.log(JSON.stringify(checkDistribution(path.resolve(args[1])), null, 2));
  else throw new Error("Usage: node distribution.mjs [build | check <candidate-directory>]");
}
