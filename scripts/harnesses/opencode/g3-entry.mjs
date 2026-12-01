// Preparation/preflight never sends a model request or opens credentials.
// Execution requires two explicit user readiness/authorization flags.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createExperiment, invokeHost, isolatedEnv, prepareProject, root, sha256 } from "./isolated-experiment.mjs";

const [command, target, model, ...flags] = process.argv.slice(2);
function parseModel(value) {
  assert.match(value ?? "", /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._:/-]+$/, "Use explicit provider/model (no secret, URL, or variant)");
  const i = value.indexOf("/"); return { provider: value.slice(0, i), model: value.slice(i + 1) };
}
if (command === "prepare") {
  assert.ok(target, "Executable is required");
  const chosen = parseModel(model);
  const exp = createExperiment("g3-ready");
  const project = path.join(exp.work, "project");
  const runtime = path.join(exp.work, "runtime");
  const binary = path.resolve(target);
  prepareProject(exp.packageRoot, project, runtime);
  writeFileSync(path.join(project, "fixture.txt"), "A = 7\nB = 11\nExpected arithmetic must be derived and independently reviewed, not assumed.\n");
  const team = path.join(project, ".crewbee/teams/general-team");
  const manifest = path.join(team, "team.manifest.yaml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replaceAll("provider: openai", `provider: ${chosen.provider}`).replaceAll("model: gpt-5.5", `model: ${chosen.model}`));
  const profiles = ["general-leader", "general-researcher", "general-analyst", "general-editor", "general-writer", "general-operator"];
  for (const id of profiles) {
    const file = path.join(team, `${id}.agent.md`);
    const text = readFileSync(file, "utf8");
    const start = text.indexOf("runtime_config:\n");
    const end = text.indexOf("output_contract:\n", start);
    assert.ok(start > 0 && end > start);
    const runtimeSection = 'runtime_config:\n  requested_tools:\n    - read\n    - glob\n    - grep\n  permission:\n    - permission: read\n      pattern: "*"\n      action: allow\n    - permission: glob\n      pattern: "*"\n      action: allow\n    - permission: grep\n      pattern: "*"\n      action: allow\n    - permission: edit\n      pattern: "*"\n      action: deny\n    - permission: write\n      pattern: "*"\n      action: deny\n    - permission: bash\n      pattern: "*"\n      action: deny\n    - permission: webfetch\n      pattern: "*"\n      action: deny\n    - permission: websearch\n      pattern: "*"\n      action: deny\n\n';
    writeFileSync(file, text.slice(0, start) + runtimeSection + text.slice(end));
  }
  const prompt = "Read-only G3 experiment. Do not edit files, run shell commands, access networks, or claim unobserved concurrency. Using your Team's actual delegation tools, launch general-researcher to independently read A from fixture.txt and general-analyst to independently read B. Start both in background before waiting; record actual session IDs/task refs. Obtain their outputs, then hand BOTH outputs and the fixture path to a third independent general-editor session for arithmetic and evidence review. Require the reviewer to read fixture.txt independently, report A+B, and return CB_G3_REVIEW_DONE only after checking evidence. Report task/session refs, actual handoff, and whether overlap is evidenced. If no automatic completion report arrives, say so and use available status tools; do not claim native notification success from polling. Stop and report any unavailable tool/model or permission request; never bypass it.";
  writeFileSync(path.join(exp.work, "task.txt"), prompt + "\n");
  const recipe = { schemaVersion: 1, binary, binarySha256: sha256(readFileSync(binary)), project, runtime, model, agent: "general-leader", candidateSha256: exp.candidate.sha256, preparedAt: new Date().toISOString(), modelRequest: false };
  writeFileSync(path.join(exp.work, "recipe.json"), JSON.stringify(recipe, null, 2));
  const env = isolatedEnv(runtime);
  writeFileSync(path.join(exp.work, "manual-environment.json"), JSON.stringify(Object.fromEntries(Object.entries(env).filter(([key]) => /^(HOME|USERPROFILE|APPDATA|LOCALAPPDATA|TEMP|TMP|XDG_|OPENCODE_CONFIG_DIR|CREWBEE_)/.test(key))), null, 2));
  const version = invokeHost(binary, ["--version"], project, runtime, exp.work, "version").trim();
  assert.match(version, /\bv?2\./);
  invokeHost(binary, ["run", "--help"], project, runtime, exp.work, "run-help");
  const agents = JSON.parse(invokeHost(binary, ["debug", "agents", "--standalone"], project, runtime, exp.work, "prepared-agents"));
  for (const id of profiles) assert.ok(agents.some((a) => a.id === id), `Missing ${id}`);
  for (const id of profiles) {
    const agent = agents.find((a) => a.id === id);
    for (const action of ["edit", "shell"]) assert.ok(agent.permissions.some((p) => p.action === action && p.effect === "deny"), `Missing readonly projection ${id}/${action}`);
  }
  writeFileSync(path.join(exp.work, "preparation.json"), JSON.stringify({ version, result: "prepared-and-real-host-discovered", modelRequest: false, requiredUserAction: "Configure provider yourself in this runtime; then explicitly attest readiness and authorize model requests. No credentials are inspected by this script." }, null, 2));
  console.log(JSON.stringify({ work: exp.work, version, modelRequest: false, next: "Read docs/harnesses/opencode/g3-provider-runbook.md" }, null, 2));
} else if (command === "run") {
  // Validate authorization before reading anything in an experiment or starting a host.
  assert.equal(model, "--provider-ready", "Run requires --provider-ready --allow-model-request");
  assert.deepEqual(flags, ["--allow-model-request"], "Run requires exactly --provider-ready --allow-model-request");
  const work = realpathSync(path.resolve(target));
  const allowed = realpathSync(path.join(root, "integrations/opencode/.artifacts")) + path.sep;
  assert.ok(work.startsWith(allowed) && path.basename(work).startsWith("g3-ready-"), "Use an experiment created by prepare");
  const recipe = JSON.parse(readFileSync(path.join(work, "recipe.json"), "utf8"));
  parseModel(recipe.model);
  assert.equal(realpathSync(recipe.runtime), path.join(work, "runtime"));
  assert.equal(realpathSync(recipe.project), path.join(work, "project"));
  assert.equal(sha256(readFileSync(recipe.binary)), recipe.binarySha256, "Host binary changed; prepare a new experiment");
  const logs = mkdtempSync(path.join(work, "execution-"));
  const agents = JSON.parse(invokeHost(recipe.binary, ["debug", "agents", "--standalone"], recipe.project, recipe.runtime, logs, "preflight-agents"));
  const chosen = parseModel(recipe.model);
  for (const id of ["general-leader", "general-researcher", "general-analyst", "general-editor"]) {
    const agent = agents.find((a) => a.id === id);
    assert.ok(agent && agent.model?.providerID === chosen.provider && agent.model?.id === chosen.model, `Selected model is not projected for ${id}; fix isolated config before any request`);
    for (const action of ["edit", "shell"]) assert.ok(agent.permissions.some((p) => p.action === action && p.resource === "*" && p.effect === "deny"), `Readonly projection changed for ${id}/${action}`);
  }
  const args = ["run", "--standalone", "--agent", recipe.agent, "--model", recipe.model, "--format", "json", readFileSync(path.join(work, "task.txt"), "utf8")];
  invokeHost(recipe.binary, args, recipe.project, recipe.runtime, logs, "model-run", 180_000);
  writeFileSync(path.join(logs, "review-required.json"), JSON.stringify({ modelRequest: true, result: "host-command-returned-evidence-review-required", gatesPassedAutomatically: [], review: "Verify distinct child sessions, overlapping timestamps, actual read/tool events, reviewer ordering, notifications versus polling, and intervention separately. Process success or a model's self-report is not G3 proof." }, null, 2));
  console.log(JSON.stringify({ logs, result: "execution-returned-not-an-automatic-G3-pass" }, null, 2));
} else {
  throw new Error("Usage: g3-entry.mjs prepare <existing binary> <provider/model> | run <prepared experiment> --provider-ready --allow-model-request");
}
