import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { outputRoot, repoRoot } from "./build.mjs";
import { packProject } from "./pack-project.mjs";
import { pack } from "./pack.mjs";
import { createReleasePlan, writeReviewMaterials } from "./release-plan.mjs";
import { defaultPreviewVersion } from "./version.mjs";

const require = createRequire(import.meta.url);
const source = path.join(repoRoot, "templates", "teams", "general-team");
const metadata = path.join(repoRoot, "integrations", "workbuddy", "metadata.example.json");
const tests = ["adapter.test.mjs", "project-preview.test.mjs", "self-review.test.mjs", "release-readiness.test.mjs"];

function checked(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: repoRoot, windowsHide: true, encoding: "utf8", stdio: "inherit", ...options });
  if (result.error || result.status !== 0) throw result.error ?? new Error(`${command} exited with ${result.status}`);
  return result.stdout?.trim();
}

async function main() {
  const [destination, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error("Usage: node ci.mjs [NEW_DIR]");
  const parent = path.join(outputRoot, "ci-readiness");
  mkdirSync(parent, { recursive: true });
  const out = destination ? path.resolve(destination) : path.join(parent, "candidate");
  mkdirSync(out);
  checked(process.execPath, [require.resolve("typescript/bin/tsc"), "-p", "integrations/workbuddy/tsconfig.json"]);
  checked(process.execPath, ["--test", ...tests.map(name => path.join("tests", "harnesses", "workbuddy", name))]);
  const capture = { stdio: ["ignore", "pipe", "inherit"] };
  const dirty = checked("git", ["status", "--porcelain"], capture);
  const sourceCommit = dirty ? undefined : checked("git", ["rev-parse", "HEAD"], capture);
  const project = await packProject({ source: { teamDir: source }, out: path.join(out, "project"), version: defaultPreviewVersion });
  const expert = await pack({ "team-dir": source, metadata, out: path.join(out, "expert"), mode: "preview" });
  const previewPlan = createReleasePlan({ archive: project.archive, sourceCommit });
  const expertPlan = createReleasePlan({ archive: expert.archive, channel: "expert-team", sourceCommit });
  assert.equal(previewPlan.status, "reviewable");
  assert.equal(expertPlan.status, "blocked");
  assert.ok(expertPlan.blockers.some(({ code }) => code === "expert-team-settings-contract-unconfirmed"));
  writeReviewMaterials(previewPlan, path.join(out, "review-project"));
  writeReviewMaterials(expertPlan, path.join(out, "review-expert"));
  console.log(JSON.stringify({ out, project, expert, previewPlan: previewPlan.status, expertPlan: expertPlan.status }, null, 2));
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
