import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, symlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { copyPackageInputs, listTrackedPackageInputs } from "../../../scripts/harnesses/opencode/package-inputs.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const artifacts = path.join(root, "integrations/opencode/.artifacts");
mkdirSync(artifacts, { recursive: true });
function fixture() {
  const temp = mkdtempSync(path.join(artifacts, "pack-boundary-"));
  const source = path.join(temp, "source");
  const stage = path.join(temp, "stage");
  mkdirSync(path.join(source, "templates"), { recursive: true });
  mkdirSync(stage);
  writeFileSync(path.join(source, "templates/known.json"), "public");
  writeFileSync(path.join(source, "templates/private-notes.json"), "do not package");
  return { temp, source, stage };
}

test("package input selection uses tracked paths and excludes ambient template files", () => {
  const tracked = listTrackedPackageInputs(root);
  assert.ok(tracked.includes("templates/crewbee.json"));
  assert.ok(tracked.includes("bin/crewbee.js"));
  assert.ok(!tracked.some((p) => p.includes(".artifacts") || p.startsWith("tests/")));
  const { source, stage } = fixture();
  copyPackageInputs(source, stage, ["templates/known.json"]);
  assert.equal(readFileSync(path.join(stage, "templates/known.json"), "utf8"), "public");
  assert.equal(existsSync(path.join(stage, "templates/private-notes.json")), false);
  assert.throws(() => copyPackageInputs(source, stage, ["templates/known.json"]), /EEXIST/);
  assert.throws(() => copyPackageInputs(source, stage, ["templates/../private-notes.json"]), /Unexpected/);
});

test("package copy rejects linked source trees and linked destinations", () => {
  const { temp, source, stage } = fixture();
  const external = path.join(temp, "external");
  mkdirSync(external);
  writeFileSync(path.join(external, "private.json"), "private");
  symlinkSync(external, path.join(source, "templates/link"), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => copyPackageInputs(source, stage, ["templates/link/private.json"]), /ordinary/);
  symlinkSync(external, path.join(stage, "templates"), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => copyPackageInputs(source, stage, ["templates/known.json"]), /Linked/);
  assert.equal(existsSync(path.join(external, "known.json")), false);
});

test("release archive requires all checks to succeed; failure evidence contains no archive", () => {
  const workflow = parse(readFileSync(path.join(root, ".github/workflows/harness-opencode-release.yml"), "utf8"));
  const steps = workflow.jobs.candidate.steps;
  const uploads = steps.filter((step) => step.uses?.startsWith("actions/upload-artifact@"));
  const candidate = uploads.find((step) => step.with.name === "opencode-release-candidate");
  assert.equal(candidate.if, "success()");
  assert.ok(steps.indexOf(candidate) > steps.findIndex((step) => step.run?.endsWith("host-smoke.mjs 2.4.2")));
  const evidence = uploads.find((step) => step.with.name === "opencode-release-evidence");
  assert.equal(evidence.if, "always()");
  assert.ok(evidence.with.path.trim().split("\n").every((p) => /\/(?:summary\.json|failure\.json|stdout\.log|stderr\.log|tests\.log)$/.test(p)));
});
