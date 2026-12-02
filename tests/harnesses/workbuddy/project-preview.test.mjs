import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { repoRoot, outputRoot } from "../../../scripts/harnesses/workbuddy/build.mjs";
import { hash } from "../../../scripts/harnesses/workbuddy/artifacts.mjs";

const tempBase = path.join(outputRoot, "project-tests");
mkdirSync(tempBase, { recursive: true });
const packScript = path.join(repoRoot, "scripts/harnesses/workbuddy/pack-project.mjs");
const zipScript = path.join(repoRoot, "scripts/harnesses/workbuddy/zip-package.py");
const template = path.join(repoRoot, "templates/teams/general-team");
const run = (program, args) => spawnSync(program, args, { encoding: "utf8", windowsHide: true });
const pack = (...args) => run(process.execPath, [packScript, ...args]);
const read = (file) => readFileSync(file, "utf8");

test("project preview exports a selectable Team, preserves edited sources and refuses an existing output", () => {
  const dir = mkdtempSync(path.join(tempBase, "custom-"));
  const source = path.join(dir, "source");
  cpSync(template, source, { recursive: true });
  const role = path.join(source, "general-leader.agent.md");
  const policy = path.join(source, "team.policy.yaml");
  const editedRole = read(role) + "\n## Project Preview Marker\n\nLOCAL_CUSTOM_ROLE\n";
  const originalPolicy = read(policy);
  const ruleLine = /^(working_rules:\s*\r?\n)/m;
  assert.match(originalPolicy, ruleLine);
  const editedPolicy = originalPolicy.replace(ruleLine, "$1  - LOCAL_CUSTOM_POLICY\n");
  writeFileSync(role, editedRole);
  writeFileSync(policy, editedPolicy);

  const output = path.join(dir, "candidate");
  const built = pack("--team-dir", source, "--out", output);
  assert.equal(built.status, 0, built.stderr);
  const report = JSON.parse(built.stdout);
  const manifest = JSON.parse(read(path.join(report.directory, "crewbee-project.json")));
  assert.equal(manifest.source.teamId, "general-team");
  assert.equal(report.command, "/crewbee-general-team");
  assert.equal(report.hostVerified, false);
  const command = read(path.join(report.directory, ".codebuddy", "commands", `${manifest.command}.md`));
  assert.match(command, /\$ARGUMENTS/);
  assert.ok(command.includes(manifest.leader) && command.includes(manifest.rule));
  const profile = read(path.join(report.directory, ".codebuddy", "agents", `${manifest.leader}.md`));
  const frontmatter = parse(/^---\n([\s\S]+?)\n---\n/.exec(profile)[1]);
  assert.deepEqual(Object.keys(frontmatter).sort(), ["description", "name"]);
  assert.equal(frontmatter.name, manifest.leader);
  assert.match(profile, /LOCAL_CUSTOM_ROLE/);
  assert.match(read(path.join(report.directory, manifest.rule)), /LOCAL_CUSTOM_POLICY/);
  assert.deepEqual([read(role), read(policy)], [editedRole, editedPolicy]);

  const archive = readFileSync(report.archive);
  assert.equal(hash(archive), report.sha256);
  const verified = run("python", ["-c", [
    "import json,sys,zipfile",
    "z=zipfile.ZipFile(sys.argv[1])",
    "assert z.testzip() is None",
    "print(json.dumps(z.namelist()))",
  ].join(";"), report.archive]);
  assert.equal(verified.status, 0, verified.stderr);
  const members = JSON.parse(verified.stdout).map((file) => file.slice(file.indexOf("/") + 1)).sort();
  const sums = JSON.parse(read(path.join(report.directory, "checksums.json")));
  assert.deepEqual(members, [...Object.keys(sums), "checksums.json"].sort());
  for (const file of Object.keys(sums)) {
    assert.match(file, /^(?:\.codebuddy\/(?:agents|rules|commands)\/[a-z-]+\.md|crewbee-project\.json|README\.md|LICENSE)$/);
  }
  assert.notEqual(pack("--team-dir", source, "--out", output).status, 0);
  assert.deepEqual(readFileSync(report.archive), archive);

  // Even a self-checksummed unlisted file cannot enter the ZIP.
  writeFileSync(path.join(report.directory, "unlisted.txt"), "omit");
  writeFileSync(path.join(report.directory, "checksums.json"), JSON.stringify({ ...sums, "unlisted.txt": hash("omit") }));
  const rejected = path.join(dir, "rejected.zip");
  const result = run("python", [zipScript, report.directory, rejected, "project"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /allowlist/);
  assert.equal(existsSync(rejected), false);
});
