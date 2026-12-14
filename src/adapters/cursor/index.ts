import { createHash } from "node:crypto";
import { stringify } from "yaml";
import { z } from "zod";
import type { AgentTeamDefinition, CollaborationBindingInput } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { createEmbeddedCodingTeam } from "../../agent-teams/embedded/coding-team";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createTeamLibraryProjection } from "../../runtime/team-library-projection";
import { buildAgentPromptDocument } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const CURSOR_ADAPTER_VERSION = "0.1.0-preview.1";
export const CURSOR_EVIDENCE_DATE = "2026-11-28";
const id = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/).max(100);
export const cursorOptionsSchema = z.object({
  client: z.enum(["editor", "cli", "cloud"]).default("editor"),
  layout: z.enum(["plugin", "project"]).default("project"),
  constraintMode: z.enum(["strict", "advisory"]).default("strict"),
  communication: z.enum(["owner-relay", "direct-required"]).default("owner-relay"),
  models: z.record(id, z.string().min(1).max(200).regex(/^[^\r\n]+$/)).default({}),
  readonlyAgents: z.array(id).default([]),
  backgroundAgents: z.array(id).default([]),
}).strict();
export type CursorOptions = z.input<typeof cursorOptionsSchema>;
export interface CursorDiagnostic { code: string; message: string; agentId?: string }
export interface CursorProjection {
  schemaVersion: 1;
  adapterVersion: string;
  evidenceDate: string;
  team: { id: string; version: string; leader: string; sha256: string };
  options: z.output<typeof cursorOptionsSchema>;
  diagnostics: CursorDiagnostic[];
  agents: { id: string; readonly: boolean; background: boolean; model: string; targets: string[] }[];
  files: Record<string, string>;
}
export function sha256(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const markdown = (meta: Record<string, unknown>, body: string) => `---\n${stringify(meta)}---\n\n${body}\n`;
const target = (binding: CollaborationBindingInput) => typeof binding === "string" ? binding : binding.agentRef;

/** Explicit input only: never scans or repairs a user's OpenCode/Cursor config. */
export function loadCursorTeam(teamDir?: string): AgentTeamDefinition {
  if (teamDir === undefined) return createEmbeddedCodingTeam();
  if (!teamDir.trim()) throw new Error("Explicit Team directory must not be empty.");
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(teamDir, teamDir, { strictBody: true });
  if (loaded.issues.length) throw new Error(`Team load issues: ${loaded.issues.map(x => x.message).join("; ")}`);
  if (!loaded.team.policy) throw new Error("A standalone Team requires team.policy.yaml.");
  return { ...loaded.team, policy: loaded.team.policy };
}

/** Native asset projection, not a session runtime or a claim of host execution. */
export function projectCursorTeam(input: AgentTeamDefinition, rawOptions: CursorOptions = {}): CursorProjection {
  const options = cursorOptionsSchema.parse(rawOptions);
  if (options.communication === "direct-required") throw new Error("Cursor member-to-member messaging API is not verified; direct-required cannot be satisfied.");
  const rawIds = input.agents.map(a => a.metadata.id);
  if (new Set(rawIds).size !== rawIds.length) throw new Error("Duplicate source agent ids.");
  const normalized = normalizeTeamAgentIds({ team: input, usedCanonicalIds: new Set() });
  if (!normalized.team) throw new Error(normalized.issues.map(x => x.message).join("; "));
  const team = normalized.team;
  id.parse(team.manifest.id);
  const skillName = `crewbee-${team.manifest.id}`;
  if (skillName.length > 64) {
    throw new Error("Cursor Team id must be at most 56 characters so the crewbee- Skill name fits the 64-character limit.");
  }
  // A source asset's declared version is distinct from the adapter package version.
  if (!team.manifest.version.trim()) throw new Error("Team version is required.");
  const issues = validateTeamDefinition(team);
  if (issues.some(x => x.level === "error")) throw new Error(issues.map(x => x.message).join("; "));
  const projected = createTeamLibraryProjection({ version: "cursor-explicit-v1", teams: [team] }).agents;
  const ids = new Set(projected.map(a => id.parse(a.canonicalAgentId)));
  for (const key of [...Object.keys(options.models), ...options.readonlyAgents, ...options.backgroundAgents]) {
    if (!ids.has(key)) throw new Error(`Unknown canonical agent id in Cursor options: ${key}`);
  }
  // The portable source excludes documentation paths. Omit its authoring-only warning
  // so a valid file Team verifies consistently after the source snapshot is reloaded.
  const diagnostics: CursorDiagnostic[] = issues
    .filter(issue => issue.code !== "team_documentation_missing")
    .map(issue => ({ code: issue.code ?? "team-validation", message: issue.message }));
  diagnostics.push({ code: "advisory-team-boundary", message: "Delegation allowlists, internal-only exposure, approval and completion policies are prompt guidance; Cursor subagent files do not enforce the full CrewBee policy." });
  const policy = renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy));
  const teamContext = `## Team\n\n${json({ id: team.manifest.id, version: team.manifest.version, mission: team.manifest.mission, scope: team.manifest.scope, workflow: team.manifest.workflow, members: team.manifest.members })}\n## Team Contract\n\n${policy}`;
  const protocol = [
    "## Cursor collaboration contract",
    "Use actual Cursor Task/subagents for independent work. Never simulate multiple agents in one response.",
    "Keep one active Owner in the parent conversation. Pass taskId, from, to (canonical agent id), objective, paths, constraints, context, expected output and validation to each child; children start without parent history.",
    "Launch independent allowed tasks together through native Task calls. Prefer disjoint write scopes; ask for native worktree isolation when edits overlap. Do not merge or discard other work without authorization.",
    "Use only the collaboration targets listed for the active profile. A child may consult an allowed target only when its declared runtime policy permits delegation. Return results to the invoking parent; route sibling requests via the Owner. No peer mailbox is provided.",
    "Record the real host agent ID and taskId from each launch. Report blocked, failed, cancelled or completed with evidence. Never invent IDs, overlap, messages, review results or successful checks.",
    "Observe native task cards/output. Resume the returned host agent ID with a focused follow-up when supported. On failure return the error and retained evidence; on user stop stop dispatching and use native cancellation. Do not assume cancellation rolled back files.",
    "For independent review, give a separate reviewer the changed paths, requirements and actual check output. Apply Team review triggers, then Owner verifies outstanding blockers before final delivery.",
    "Host permissions, user decisions and repository instructions remain in force. The runtime policy below is guidance unless mapped to native readonly; stop when a required boundary cannot be enforced.",
  ].join("\n\n");
  const files: Record<string, string> = {};
  const prefix = options.layout === "project" ? ".cursor/" : "";
  const agents: CursorProjection["agents"] = [];
  let ownerBody = "";
  for (const agent of projected) {
    const aid = agent.canonicalAgentId;
    const runtime = agent.sourceAgent.runtimeConfig;
    const denies = (permission: string) => runtime.permission.some(p => p.permission === permission && p.pattern === "*" && p.action === "deny");
    const readonly = options.readonlyAgents.includes(aid) || (denies("edit") && denies("write"));
    const model = options.models[aid] ?? "inherit";
    const targets = [...new Set([...agent.sourceAgent.collaboration.defaultConsults, ...agent.sourceAgent.collaboration.defaultHandoffs].map(target))];
    for (const ref of targets) if (!ids.has(ref)) throw new Error(`Unknown collaboration target ${aid} -> ${ref}`);
    // readonly blocks state-changing shell commands, NOT all shell access.
    const unmapped = runtime.permission.filter(p => !(readonly && ["edit", "write"].includes(p.permission) && p.action === "deny" && p.pattern === "*"));
    if (unmapped.length || runtime.requestedTools.length || runtime.skills?.length || runtime.hooks || runtime.memory || runtime.mcpServers?.length || runtime.instructions?.length) {
      diagnostics.push({ code: "runtime-policy-not-enforced", agentId: aid, message: "Tool lists, remaining permission rules, skills, hooks, memory, instructions and MCP registrations are not installed or enforced by subagent frontmatter; inspect source runtimeConfig in the projection." });
    }
    if (team.manifest.agentRuntime || team.modelConfigOverride) diagnostics.push({ code: "model-mapping", agentId: aid, message: `CrewBee provider/options/fallback settings are not portable. Cursor model is explicitly ${model}; Cursor may apply account/plan fallback. Verify the task card.` });
    if (agent.roleKind === "leader" && readonly) diagnostics.push({ code: "owner-readonly-not-enforced", agentId: aid, message: "The Team skill runs in the parent chat: child readonly does not constrain the parent. Select Ask mode or a verified host policy for a read-only Owner." });
    const body = `${teamContext}\n\n## Agent Contract\n\n${renderNormalizedPromptDocument(buildAgentPromptDocument(agent.sourceAgent))}\n\n## Declared runtime policy (not a permission grant)\n\n${json(runtime)}\n## Allowed collaboration targets\n\n${json(agent.sourceAgent.collaboration)}\n${protocol}`;
    files[`${prefix}agents/${aid}.md`] = markdown({ name: aid, description: agent.description, model, readonly, is_background: options.backgroundAgents.includes(aid) }, body);
    agents.push({ id: aid, readonly, background: options.backgroundAgents.includes(aid), model, targets });
    if (agent.roleKind === "leader") ownerBody = body;
  }
  if (options.constraintMode === "strict" && diagnostics.length) {
    throw new Error(`Strict Cursor projection refused unsupported guarantees: ${diagnostics.map(d => `${d.agentId ?? "team"}:${d.code}`).join(", ")}. Review diagnostics using an explicit advisory preview; do not use advisory for mandatory isolation.`);
  }
  const description = `Select ${team.manifest.name}; parent acts as ${team.manifest.leader.agentRef}.`;
  const skillDescription = Array.from(description).length <= 1024
    ? description
    : `Select Team ${team.manifest.id}; parent acts as ${team.manifest.leader.agentRef}.`;
  files[`${prefix}skills/${skillName}/SKILL.md`] = markdown({ name: skillName, description: skillDescription, "disable-model-invocation": true }, `# ${team.manifest.name}\n\nAdvisory preview: Team restrictions beyond native readonly require human/host enforcement.\n\nYou are the parent Owner ${team.manifest.leader.agentRef}. Keep this contract active for this task. For a persistent team session select this skill as a Cursor Custom Mode.\n\n${ownerBody}`);
  if (options.layout === "plugin") files[".cursor-plugin/plugin.json"] = json({ name: `crewbee-${team.manifest.id}`, version: CURSOR_ADAPTER_VERSION, description: `Experimental native Cursor projection of ${team.manifest.name}`, author: { name: "CrewBeeLab" }, license: "MIT", agents: "./agents/", skills: "./skills/" });
  // Omit documentation paths from the portable snapshot; input must be reviewed before external distribution.
  const source = { manifest: team.manifest, policy: team.policy, agents: team.agents, modelConfigOverride: team.modelConfigOverride };
  const sourceJson = json(source);
  files["crewbee-source.json"] = sourceJson;
  files["crewbee-diagnostics.json"] = json(diagnostics);
  files["README.md"] = `# CrewBee Cursor preview\n\nTeam: ${team.manifest.id}@${team.manifest.version}\nAdapter: ${CURSOR_ADAPTER_VERSION}\n\nSelect /${skillName} in Cursor. Use Custom Mode to persist the parent contract. Read crewbee-diagnostics.json before running. This package has contract-test evidence only; native loading, concurrency, readonly and cancellation require host acceptance. Do not install both plugin and project copies of the same Team.\n`;
  return { schemaVersion: 1, adapterVersion: CURSOR_ADAPTER_VERSION, evidenceDate: CURSOR_EVIDENCE_DATE, team: { id: team.manifest.id, version: team.manifest.version, leader: team.manifest.leader.agentRef, sha256: sha256(sourceJson) }, options, diagnostics, agents, files };
}
