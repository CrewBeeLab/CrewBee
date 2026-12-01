// Bounded real-host discovery/reload experiment. Uses an already installed binary;
// never downloads a host, inherits provider credentials, or sends model requests.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { prepareTeamProject, inspectTeamProject } from "./team-assets.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const binary = path.resolve(process.argv[2] ?? "");
assert.ok(process.argv[2], "Usage: local-host-round.mjs <existing OpenCode 2.x executable>");
const candidate = JSON.parse(readFileSync(path.join(root, "integrations/opencode/.artifacts/latest.json"), "utf8"));
const digest = (data) => createHash("sha256").update(data).digest("hex");
assert.equal(digest(readFileSync(candidate.tarball)), candidate.sha256);
const work = mkdtempSync(path.join(root, "integrations/opencode/.artifacts/native-round-"));
const evidence = { round: "2026-11-28", executedAt: new Date().toISOString(), work, binarySha256: digest(readFileSync(binary)), candidateSha256: candidate.sha256, modelRequest: false, checks: [] };
const record = () => writeFileSync(path.join(work, "summary.json"), JSON.stringify(evidence, null, 2));
process.on("uncaughtExceptionMonitor", (error) => { evidence.error = String(error); record(); });
console.log(`Evidence directory: ${work}`);
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(PATH|PATHEXT|SystemRoot|WINDIR|COMSPEC|NUMBER_OF_PROCESSORS|PROCESSOR_ARCHITECTURE)$/i.test(key)));
Object.assign(env, {
  HOME: work, USERPROFILE: work, APPDATA: path.join(work, "appdata"), LOCALAPPDATA: path.join(work, "localappdata"),
  TEMP: work, TMP: work, XDG_CONFIG_HOME: path.join(work, "xdg-config"), XDG_DATA_HOME: path.join(work, "data"),
  XDG_CACHE_HOME: path.join(work, "cache"), XDG_STATE_HOME: path.join(work, "state"),
  OPENCODE_DISABLE_MODELS_FETCH: "true", OPENCODE_PRINT_LOGS: "1", CREWBEE_AUTO_UPDATE: "0",
});
function invoke(label, args, project, config) {
  const result = spawnSync(binary, args, { cwd: project, env: { ...env, OPENCODE_CONFIG_DIR: config }, windowsHide: true, encoding: "utf8", timeout: 45_000, maxBuffer: 12 * 1024 * 1024 });
  writeFileSync(path.join(work, `${label}.stdout.log`), result.stdout ?? "");
  writeFileSync(path.join(work, `${label}.stderr.log`), result.stderr ?? "");
  evidence.checks.push({ label, args, exitCode: result.status, signal: result.signal, error: result.error?.message });
  record();
  assert.equal(result.status, 0, `${label} failed; see ${work}`);
  return result.stdout;
}
const native = path.join(work, "native");
const config = path.join(work, "config");
mkdirSync(native); mkdirSync(config);
writeFileSync(path.join(config, "opencode.json"), JSON.stringify({ plugins: [] }));
evidence.hostVersion = invoke("version", ["--version"], native, config).trim();
assert.match(evidence.hostVersion, /\bv?2\./, "This experiment requires OpenCode 2.x");
const baseline = JSON.parse(invoke("native-agents", ["debug", "agents", "--standalone"], native, config));
evidence.nativeAgentIds = baseline.map((a) => a.id);
const nativeAgentRoot = path.join(native, ".opencode/agents");
mkdirSync(nativeAgentRoot, { recursive: true });
const fixtureText = "A = 7\nB = 11\nTask: independently read A and B; hand the findings to a reviewer to check their sum. Read only.\n";
writeFileSync(path.join(native, "fixture.txt"), fixtureText);
for (const [id, marker] of [["researcher", "CB_NATIVE_RESEARCH_R1"], ["analyst", "CB_NATIVE_REVIEW_R1"]]) {
  writeFileSync(path.join(nativeAgentRoot, `${id}.md`), `---\ndescription: Local fixture ${id}\nmode: subagent\npermissions:\n  - action: edit\n    resource: "*"\n    effect: deny\n  - action: shell\n    resource: "*"\n    effect: deny\n---\n${marker} - read fixture.txt and report evidence to the parent.\n`);
}
const nativeCustom = JSON.parse(invoke("native-custom-agents", ["debug", "agents", "--standalone"], native, config));
for (const id of ["researcher", "analyst"]) assert.equal(nativeCustom.find((a) => a.id === id)?.mode, "subagent");
evidence.nativeCustomAgentIds = ["researcher", "analyst"];

// Extract the verified package rather than pointing the host at mutable source/dist.
const unpack = path.join(work, "candidate"); mkdirSync(unpack);
const tar = spawnSync("tar", ["-xzf", candidate.tarball, "-C", unpack], { windowsHide: true, encoding: "utf8", timeout: 30_000 });
assert.equal(tar.status, 0, tar.stderr);
const project = prepareTeamProject("general-team", path.join(work, "crewbee-project"));
writeFileSync(path.join(project, "fixture.txt"), fixtureText);
const team = path.join(project, ".crewbee/teams/general-team");
const manifest = path.join(team, "team.manifest.yaml");
const policy = path.join(team, "team.policy.yaml");
const researcher = path.join(team, "general-researcher.agent.md");
const analyst = path.join(team, "general-analyst.agent.md");
writeFileSync(manifest, readFileSync(manifest, "utf8") + "\nx_experiment_unknown: preserve-this-value\n");
writeFileSync(researcher, readFileSync(researcher, "utf8").replace("Collect and organize source material for non-coding tasks.", "CB_NATIVE_RESEARCH_R1 - collect only facts from the local fixture."));
writeFileSync(analyst, readFileSync(analyst, "utf8").replace("Turn findings into structure, comparison, and judgment support.", "CB_NATIVE_REVIEW_R1 - independently check the findings against the fixture."));
writeFileSync(policy, readFileSync(policy, "utf8").replace("  - leader is the primary interface", "  - CB_NATIVE_RULE_R1 - cite the local fixture before closure"));
const manifestHash = digest(readFileSync(manifest));
writeFileSync(path.join(config, "opencode.json"), JSON.stringify({ plugins: [{ package: pathToFileURL(path.join(unpack, "package")).href }] }));
invoke("crewbee-config", ["debug", "config", "--standalone"], project, config);
function load(label, markers) {
  const agents = JSON.parse(invoke(label, ["debug", "agents", "--standalone"], project, config));
  for (const [id, marker] of markers) {
    const agent = agents.find((a) => a.id === id);
    assert.ok(agent, `Missing host agent ${id}`);
    assert.ok(agent.system?.includes(marker), `${id} did not load ${marker}`);
  }
  return agents;
}
const first = load("crewbee-r1", [["general-researcher", "CB_NATIVE_RESEARCH_R1"], ["general-analyst", "CB_NATIVE_REVIEW_R1"], ["general-leader", "CB_NATIVE_RULE_R1"]]);
const inspection = inspectTeamProject(candidate.packageRoot, project, config, "general-team");
writeFileSync(path.join(work, "source-inspection-r1.json"), JSON.stringify(inspection, null, 2));
for (const projected of inspection.agents) {
  const hostAgent = first.find((a) => a.id === projected.id);
  assert.ok(hostAgent, `Missing exact projected ID ${projected.id}`);
  assert.equal(digest(hostAgent.system), projected.promptSha256, `Actual host/source projection mismatch: ${projected.id}`);
}
evidence.team = inspection.teams[0];
evidence.sourceProjectionMatchesHost = true;
evidence.projectedAgents = first.filter((a) => a.id.startsWith("general-")).map((a) => ({ id: a.id, mode: a.mode, systemSha256: digest(a.system ?? "") }));
writeFileSync(researcher, readFileSync(researcher, "utf8").replaceAll("CB_NATIVE_RESEARCH_R1", "CB_NATIVE_RESEARCH_R2"));
writeFileSync(policy, readFileSync(policy, "utf8").replaceAll("CB_NATIVE_RULE_R1", "CB_NATIVE_RULE_R2"));
const second = load("crewbee-r2", [["general-researcher", "CB_NATIVE_RESEARCH_R2"], ["general-analyst", "CB_NATIVE_REVIEW_R1"], ["general-leader", "CB_NATIVE_RULE_R2"]]);
assert.ok(!second.find((a) => a.id === "general-researcher").system.includes("CB_NATIVE_RESEARCH_R1"));
assert.equal(digest(readFileSync(manifest)), manifestHash, "Host loading rewrote the manifest");
for (const agent of second.filter((a) => a.id.startsWith("general-"))) {
  assert.ok(agent.system.includes("CB_NATIVE_RULE_R2"));
  assert.ok(!agent.system.includes("CB_NATIVE_RULE_R1"));
}
evidence.result = "real-host-agent-discovery-and-process-reload-passed";
evidence.limits = ["No GUI editing, model execution, native subagent notifications, follow-up or human intervention was tested.", "Reload starts a fresh standalone host process; this does not establish live-session hot reload.", "Unknown-field byte preservation during loading is not a template upgrade/conflict/rollback test."];
record();
console.log(JSON.stringify(evidence, null, 2));
