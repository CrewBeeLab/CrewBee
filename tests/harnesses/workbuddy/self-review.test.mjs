import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, existsSync, symlinkSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { buildAdapter, repoRoot, outputRoot } from "../../../scripts/harnesses/workbuddy/build.mjs";
import { writePackage, verifyPackage, hash } from "../../../scripts/harnesses/workbuddy/artifacts.mjs";

const adapter = createRequire(import.meta.url)(await buildAdapter());
const template = path.join(repoRoot, "templates/teams/general-team");
const metadata = JSON.parse(readFileSync(path.join(repoRoot, "integrations/workbuddy/metadata.example.json"), "utf8"));
mkdirSync(path.join(outputRoot, "self-review"), { recursive: true });
const temp = () => mkdtempSync(path.join(outputRoot, "self-review", "case-"));
const preview = () => adapter.projectWorkBuddyTeam({ team: adapter.loadWorkBuddyTeam({ teamDir: template }), metadata, mode: "preview" });
const zip = (directory, destination) => spawnSync("python", [path.join(repoRoot, "scripts/harnesses/workbuddy/zip-package.py"), directory, destination], { encoding: "utf8", windowsHide: true });

test("strictBody is used at the WorkBuddy loader boundary", () => {
  const original = readFileSync(path.join(template, "general-leader.agent.md"), "utf8");
  for (const body of ["UNSECTIONED_MARKER", "## Duplicate\nFIRST\n## Duplicate\nSECOND", "## 中文\nNON_ASCII_MARKER"]) {
    const dir = path.join(temp(), "source"); cpSync(template, dir, { recursive: true });
    const frontmatter = original.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/)[0];
    writeFileSync(path.join(dir, "general-leader.agent.md"), frontmatter + body);
    assert.throws(() => adapter.loadWorkBuddyTeam({ teamDir: dir }), /Incomplete Team load/);
    assert.equal(readFileSync(path.join(dir, "general-leader.agent.md"), "utf8"), frontmatter + body);
  }
  const dir = path.join(temp(), "source"); cpSync(template, dir, { recursive: true });
  writeFileSync(path.join(dir, "general-leader.agent.md"), original + "\n## Custom Review Rule\nEXACT_CUSTOM_MARKER\n");
  const result = adapter.projectWorkBuddyTeam({ team: adapter.loadWorkBuddyTeam({ teamDir: dir }), metadata, mode: "preview" });
  assert.match(result.files["agents/crewbee-general-team-lead.md"], /EXACT_CUSTOM_MARKER/);
});

test("untyped callers cannot select a different embedded Team by typo or ambiguity", () => {
  for (const source of [{ embedded: "unknown-team" }, { embedded: "coding-team", teamDir: template }, {}, null, { teamDir: " " }]) {
    assert.throws(() => adapter.loadWorkBuddyTeam(source));
  }
  assert.equal(adapter.loadWorkBuddyTeam({ embedded: "coding-team" }).manifest.id, "coding-team");
});

test("writer refuses unrelated files before creating a package", () => {
  const projection = preview(); projection.files["private-note.txt"] = "PRIVATE_SENTINEL";
  const destination = path.join(temp(), "package");
  assert.throws(() => writePackage(projection, destination), /allowlist/);
  assert.equal(existsSync(destination), false);
});

test("unmapped manifest fields block strict and remain available in preview evidence", () => {
  const dir = path.join(temp(), "source"); cpSync(template, dir, { recursive: true });
  const filename = path.join(dir, "team.manifest.yaml");
  writeFileSync(filename, readFileSync(filename, "utf8") + "\ncustom_review_rule: KEEP_UNKNOWN_RULE\n");
  const team = adapter.loadWorkBuddyTeam({ teamDir: dir });
  assert.throws(() => adapter.projectWorkBuddyTeam({ team, metadata }), /UNMAPPED_TEAM_FIELDS/);
  const projected = adapter.projectWorkBuddyTeam({ team, metadata, mode: "preview" });
  const evidence = JSON.parse(projected.files["crewbee-projection.json"]);
  assert.equal(evidence.unmappedManifestFields.custom_review_rule, "KEEP_UNKNOWN_RULE");
  assert.ok(evidence.diagnostics.some((issue) => issue.code === "UNMAPPED_TEAM_FIELDS"));
  assert.match(readFileSync(filename, "utf8"), /KEEP_UNKNOWN_RULE/);
});

test("checksums cannot authorize an extra file for verification or ZIP export", () => {
  const dir = temp(); const pkg = path.join(dir, "package"); writePackage(preview(), pkg);
  writeFileSync(path.join(pkg, "private-note.txt"), "PRIVATE_SENTINEL");
  const sumsPath = path.join(pkg, "checksums.json"); const sums = JSON.parse(readFileSync(sumsPath, "utf8"));
  sums["private-note.txt"] = hash("PRIVATE_SENTINEL"); writeFileSync(sumsPath, JSON.stringify(sums));
  assert.throws(() => verifyPackage(pkg), /allowlist/);
  const target = path.join(dir, "candidate.zip"); const result = zip(pkg, target);
  assert.notEqual(result.status, 0); assert.match(result.stderr, /allowlist/);
  assert.equal(existsSync(target), false);
});

test("ZIP helper rejects checksum mismatch and linked roots without a partial archive", () => {
  const dir = temp(); const pkg = path.join(dir, "package"); writePackage(preview(), pkg);
  const alias = path.join(dir, "alias"); symlinkSync(pkg, alias, process.platform === "win32" ? "junction" : "dir");
  const target = path.join(dir, "candidate.zip");
  assert.notEqual(zip(alias, target).status, 0); assert.equal(existsSync(target), false);
  writeFileSync(path.join(pkg, "README.md"), "USER_EDIT");
  const result = zip(pkg, target);
  assert.notEqual(result.status, 0); assert.match(result.stderr, /Checksum mismatch/);
  assert.equal(existsSync(target), false);
  assert.equal(readFileSync(path.join(pkg, "README.md"), "utf8"), "USER_EDIT");
});

test("ZIP output preserves existing targets and contains only the verified snapshot", () => {
  const dir = temp(); const pkg = path.join(dir, "package"); const report = writePackage(preview(), pkg);
  const target = path.join(dir, "candidate.zip");
  const result = zip(pkg, target); assert.equal(result.status, 0, result.stderr);
  const bytes = readFileSync(target);
  assert.notEqual(zip(pkg, target).status, 0); assert.deepEqual(readFileSync(target), bytes);
  const another = path.join(dir, "another.zip"); assert.equal(zip(pkg, another).status, 0);
  assert.deepEqual(readFileSync(another), bytes);
  assert.ok(!readdirSync(dir).some((name) => name.endsWith(".partial")));
  const inspected = spawnSync("python", ["-c", "import json,zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(json.dumps(z.namelist()))", target], { encoding: "utf8", windowsHide: true });
  assert.equal(inspected.status, 0, inspected.stderr);
  const names = JSON.parse(inspected.stdout); assert.equal(names.length, report.fileCount);
  assert.ok(names.every((name) => name.startsWith("package/") && !name.includes("..")));
});
