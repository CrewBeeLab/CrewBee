// Bounded offline evidence only. Never claims native Cursor execution.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { root, output } from "./build.mjs";

const { loadCursorTeam, projectCursorTeam } = await import(pathToFileURL(path.join(output, "adapter.mjs")));
const { writeProjection, readVerifiedProjection, installProject, planProjectInstall, writeNewFiles } = await import(pathToFileURL(path.join(output, "files.mjs")));
const base = path.join(root, ".artifacts/harnesses/cursor");
mkdirSync(base, { recursive: true });
const run = mkdtempSync(path.join(base, "lifecycle-20261128-"));
const json = value => JSON.stringify(value, null, 2) + "\n";
const hash = contents => createHash("sha256").update(contents).digest("hex");
const evidence = { date: "2026-11-28", kind: "offline-file-lifecycle", nativeHostExecuted: false, node: process.version, assertions: [], commands: [] };
const check = (name, value) => { assert.ok(value, name); evidence.assertions.push({ name, passed: true }); };
const template = Object.fromEntries(readdirSync(path.join(root, "templates/teams/general-team"), { withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => [entry.name, readFileSync(path.join(root, "templates/teams/general-team", entry.name), "utf8")]));
const sourceFiles = {
  ...template,
  "team.manifest.yaml": template["team.manifest.yaml"] + '\n# CURSOR-USER-COMMENT-KEEP-20261128\nx_user_contract:\n  original_text: "保留此原文，不通过宿主字段重建"\n',
  "general-researcher.agent.md": template["general-researcher.agent.md"].replace("Collect and organize source material for non-coding tasks.", "CURSOR-ROLE-CUSTOM-V1-20261128 — report alpha records read-only."),
  "team.policy.yaml": template["team.policy.yaml"].replace("working_rules:", "working_rules:\n  - CURSOR-TEAM-CUSTOM-V1-20261128 — cite taskId and exact input evidence."),
};
const sourceV1 = path.join(run, "source-v1-custom");
writeNewFiles(sourceV1, sourceFiles);
const sourceHash = Object.fromEntries(Object.entries(sourceFiles).map(([name, text]) => [name, hash(text)]));
const options = { client: "editor", layout: "project", constraintMode: "advisory", communication: "owner-relay", readonlyAgents: ["general-leader", "general-researcher", "general-analyst", "general-editor"] };
const v1 = projectCursorTeam(loadCursorTeam(sourceV1), options);
check("v1 role marker appears in generated native member file", v1.files[".cursor/agents/general-researcher.md"].includes("CURSOR-ROLE-CUSTOM-V1-20261128"));
check("v1 Team rule appears in all generated native member files", v1.agents.every(a => v1.files[`.cursor/agents/${a.id}.md`].includes("CURSOR-TEAM-CUSTOM-V1-20261128")));
check("strict projection refuses unsupported Team enforcement", (() => { try { projectCursorTeam(loadCursorTeam(sourceV1)); return false; } catch (e) { return /Strict Cursor projection refused/.test(e.message); } })());
check("direct-required refuses an unimplemented communication guarantee", (() => { try { projectCursorTeam(loadCursorTeam(sourceV1), { ...options, communication: "direct-required" }); return false; } catch (e) { return /cannot be satisfied/.test(e.message); } })());
const previewV1 = path.join(run, "preview-v1-custom"), workspaceV1 = path.join(run, "workspace-v1");
writeProjection(previewV1, v1);
installProject(previewV1, workspaceV1, true);
const installedV1 = Object.fromEntries(Object.keys(v1.files).filter(name => name.startsWith(".cursor/")).map(name => [name, hash(readFileSync(path.join(workspaceV1, name)))]));
const modifiedFiles = {
  ...sourceFiles,
  "general-researcher.agent.md": sourceFiles["general-researcher.agent.md"].replace("CURSOR-ROLE-CUSTOM-V1-20261128", "CURSOR-ROLE-CUSTOM-EDIT-20261128"),
  "team.policy.yaml": sourceFiles["team.policy.yaml"].replace("CURSOR-TEAM-CUSTOM-V1-20261128", "CURSOR-TEAM-CUSTOM-EDIT-20261128"),
};
const sourceEdit = path.join(run, "source-custom-edit"); writeNewFiles(sourceEdit, modifiedFiles);
const edited = projectCursorTeam(loadCursorTeam(sourceEdit), options);
check("one role edit and one Team rule edit both reach newly generated output", edited.files[".cursor/agents/general-researcher.md"].includes("CURSOR-ROLE-CUSTOM-EDIT-20261128") && edited.files[".cursor/agents/general-editor.md"].includes("CURSOR-TEAM-CUSTOM-EDIT-20261128"));
const sourceV2 = path.join(run, "source-v2-defaults");
const v2Files = { ...template,
  "team.manifest.yaml": template["team.manifest.yaml"].replace("version: 1.0.0", "version: 2.0.0"),
  "general-researcher.agent.md": template["general-researcher.agent.md"].replace("Collect and organize source material for non-coding tasks.", "CURSOR-ROLE-DEFAULT-V2-20261128 — new upstream default."),
  "team.policy.yaml": template["team.policy.yaml"].replace("working_rules:", "working_rules:\n  - CURSOR-TEAM-DEFAULT-V2-20261128 — upstream default evidence rule."),
};
writeNewFiles(sourceV2, v2Files);
const v2 = projectCursorTeam(loadCursorTeam(sourceV2), options), previewV2 = path.join(run, "preview-v2-defaults"); writeProjection(previewV2, v2);
const plan = planProjectInstall(previewV2, workspaceV1).plan;
writeFileSync(path.join(run, "v2-install-plan.json"), json(plan), { flag: "wx" });
check("v2 defaults collide with existing customized installation", plan.some(entry => entry.state === "conflict"));
let rejection;
try { installProject(previewV2, workspaceV1, true); } catch (error) { rejection = error.message; }
check("v2 installation fails before any overwrite", /Install conflict/.test(rejection ?? ""));
for (const [name, before] of Object.entries(installedV1)) assert.equal(hash(readFileSync(path.join(workspaceV1, name))), before);
check("all installed v1 files retain identical bytes after rejected upgrade", true);
// Explicit experiment reconciliation: select user role and policy, accept only upstream version.
// This is a fixture choice, not an automatic or human-approved merge implementation.
const resolvedFiles = { ...modifiedFiles, "team.manifest.yaml": modifiedFiles["team.manifest.yaml"].replace("version: 1.0.0", "version: 2.0.0") };
const resolvedSource = path.join(run, "source-v2-reconciled"); writeNewFiles(resolvedSource, resolvedFiles);
const resolved = projectCursorTeam(loadCursorTeam(resolvedSource), options), resolvedPreview = path.join(run, "preview-v2-reconciled"); writeProjection(resolvedPreview, resolved);
installProject(resolvedPreview, path.join(run, "workspace-v2-reconciled"), true);
check("reconciled v2 retains custom role and Team rule", resolved.files[".cursor/agents/general-researcher.md"].includes("CURSOR-ROLE-CUSTOM-EDIT-20261128") && resolved.files[".cursor/agents/general-editor.md"].includes("CURSOR-TEAM-CUSTOM-EDIT-20261128"));
check("reconciled source retains unknown field and original comment/text", resolvedFiles["team.manifest.yaml"].includes("x_user_contract:") && resolvedFiles["team.manifest.yaml"].includes("# CURSOR-USER-COMMENT-KEEP-20261128") && resolvedFiles["team.manifest.yaml"].includes("保留此原文，不通过宿主字段重建"));
readVerifiedProjection(previewV1);
const rollbackRoot = path.join(run, "workspace-rollback-v1"); installProject(previewV1, rollbackRoot, true);
for (const [name, expected] of Object.entries(installedV1)) assert.equal(hash(readFileSync(path.join(rollbackRoot, name))), expected);
check("old customized package restores identical bytes into a fresh rollback root", true);
for (const [name, expected] of Object.entries(sourceHash)) assert.equal(hash(readFileSync(path.join(sourceV1, name))), expected);
check("original source bytes including unknown fields are unchanged", true);
const cli = path.join(output, "crewbee-cursor.mjs");
const verifyText = execFileSync(process.execPath, [cli, "verify", "--from", previewV1], { encoding: "utf8" });
writeFileSync(path.join(run, "cli-verify.json"), verifyText, { flag: "wx" });
evidence.commands.push("node <isolated-build>/crewbee-cursor.mjs verify --from <preview-v1-custom>");
evidence.installConflict = rejection;
evidence.conflictingFiles = plan.filter(entry => entry.state === "conflict").length;
evidence.nativeAcceptance = { G1: "unverified: no available client", G2: "unverified: no native UI", G3: "unverified: no model or members executed", G4: "unverified: output markers only, no native reload", G5: "limited: file conflict protection and fresh-root rollback passed, no native reload or in-place rollback", G6: "unverified: no native comparison run" };
evidence.limitations = ["No GUI or Cursor model execution", "Reconciliation is an explicit test fixture selection, not an automatic three-way merge", "Rollback uses a new root and never overwrites the old installation", "Unknown source fields are preserved as original text; their runtime semantics are not supported", "No claim that file markers prove host-loaded instructions"];
writeFileSync(path.join(run, "report.json"), json(evidence), { flag: "wx" });
writeFileSync(path.join(run, "host-task.txt"), "Pending native run, not executed. In a new isolated Cursor chat select /crewbee-general-team as a skill Custom Mode. Parent Owner dispatches general-researcher and general-analyst as two independent readonly tasks to inspect alpha.json and beta.json respectively. Include each taskId and the loaded role/Team marker in the result. Parent relays both results to a distinct general-editor instance for independent read-only verification. Record real agent IDs, temporal overlap, transfer contents, actual model and final evidence. Do not edit files or use cloud.\n", { flag: "wx" });
writeNewFiles(path.join(run, "task-input"), { "alpha.json": json([2, 4, 6]), "beta.json": json([3, 5, 7]) });
console.log(json({ evidenceDirectory: path.relative(root, run).replaceAll("\\", "/"), passedAssertions: evidence.assertions.length, conflictingFiles: evidence.conflictingFiles, nativeHostExecuted: false }));
