import { createHash } from "node:crypto";
import { stringify } from "yaml";
import type { AgentTeamDefinition, CollaborationBindingInput } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { createEmbeddedCodingTeam } from "../../agent-teams/embedded/coding-team";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";
import { metadataSchema, type Diagnostic, type WorkBuddyProjection } from "./types";
export { metadataSchema } from "./types";
export { projectWorkBuddyWorkspace } from "./project";
export type { WorkBuddyMetadata, WorkBuddyProjection, Diagnostic } from "./types";

const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const ref = (binding: CollaborationBindingInput) => typeof binding === "string" ? binding : binding.agentRef;
const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

export function loadWorkBuddyTeam(source: { teamDir: string } | { embedded: "coding-team" }): AgentTeamDefinition {
  if (!source || typeof source !== "object" || ("embedded" in source) === ("teamDir" in source)) throw new Error("Select exactly one WorkBuddy Team source");
  if ("embedded" in source) {
    if (source.embedded !== "coding-team") throw new Error("Unknown embedded Team");
    return createEmbeddedCodingTeam();
  }
  if (typeof source.teamDir !== "string" || !source.teamDir.trim()) throw new Error("Team directory must not be empty");
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(source.teamDir, source.teamDir, { strictBody: true });
  if (loaded.issues.length) throw new Error(`Incomplete Team load: ${loaded.issues.map((issue) => issue.message).join("; ")}`);
  if (!loaded.team.policy) throw new Error("Standalone WorkBuddy Team requires team.policy.yaml");
  return { ...loaded.team, policy: loaded.team.policy };
}

/** Pure native-package projection. No host tools, accounts or user configuration are touched. */
export function projectWorkBuddyTeam(input: {
  team: AgentTeamDefinition;
  metadata: unknown;
  mode?: "strict" | "preview";
}): WorkBuddyProjection {
  const metadata = metadataSchema.parse(input.metadata);
  const mode = input.mode ?? "strict";
  if (mode !== "strict" && mode !== "preview") throw new Error("Invalid WorkBuddy projection mode");
  if (new Set(input.team.agents.map((a) => a.metadata.id)).size !== input.team.agents.length) throw new Error("Duplicate source agent id");
  const normalized = normalizeTeamAgentIds({ team: input.team, usedCanonicalIds: new Set() });
  if (!normalized.team) throw new Error(normalized.issues.map((i) => i.message).join("; "));
  const team = normalized.team;
  // Packaging is stricter than interactive loading: never silently drop a broken role or edge.
  const issues = validateTeamDefinition(team);
  if (issues.length) throw new Error(`Team validation: ${issues.map((i) => i.message).join("; ")}`);
  const projected = createProjectedTeam(team);
  const lead = team.manifest.leader.agentRef;
  const agentIds: Record<string, string> = Object.fromEntries(projected.agents.map((a) => [
    a.canonicalAgentId, a.canonicalAgentId === lead ? `${metadata.name}-team-lead` : `${metadata.name}-${a.canonicalAgentId}`,
  ]));
  if (new Set(Object.values(agentIds)).size !== projected.agents.length) throw new Error("Host agent id collision");
  if (projected.agents.length < 2) throw new Error("An expert team requires at least one member");
  const diagnostics: Diagnostic[] = [{ code: "HOST_NOT_VERIFIED", severity: "warning", message: "Native loading and execution require WorkBuddy desktop acceptance; package validation is not host verification." }];
  const problem = (code: string, message: string, agentId?: string) => diagnostics.push({ code, message, agentId, severity: "error" });
  const mappedManifestKeys = new Set(["id", "name", "version", "description", "mission", "scope", "leader", "members", "workflow", "governance", "agentRuntime", "tags", "promptProjection"]);
  const unmappedManifestFields = Object.fromEntries(Object.entries(team.manifest).filter(([key]) => !mappedManifestKeys.has(key)));
  if (Object.keys(unmappedManifestFields).length) problem("UNMAPPED_TEAM_FIELDS", `Team manifest fields have no WorkBuddy mapping: ${Object.keys(unmappedManifestFields).join(", ")}`);
  if (metadata.routing === "member-direct") problem("MEMBER_DIRECT_UNVERIFIED", "Official tool allocation does not establish member-to-member messaging support.");
  if (team.manifest.agentRuntime || team.modelConfigOverride) problem("MODEL_MAPPING_UNSUPPORTED", "Per-agent model preferences/overrides have no verified WorkBuddy mapping.");
  for (const a of projected.agents) {
    const config = a.sourceAgent.runtimeConfig;
    if (config.permission.some((rule) => rule.action !== "allow")) problem("PERMISSION_NOT_ENFORCEABLE", "WorkBuddy assigns tools; deny/ask rules cannot be enforced by this package.", a.canonicalAgentId);
    diagnostics.push({ code: "TOOLS_SYSTEM_ASSIGNED", severity: "warning", agentId: a.canonicalAgentId, message: "Requested tools are retained as intent, not exported as tool permissions." });
    if (config.skills?.length || config.mcpServers?.length || config.hooks || config.memory || config.instructions?.length) problem("RUNTIME_BINDING_UNSUPPORTED", "Skills, MCP, hooks, memory and instruction path bindings need an explicit supported mapping.", a.canonicalAgentId);
    for (const binding of [...a.sourceAgent.collaboration.defaultConsults, ...a.sourceAgent.collaboration.defaultHandoffs]) {
      if (typeof binding !== "string" && binding.runtimeConfig && Object.keys(binding.runtimeConfig).length) problem("EDGE_RUNTIME_UNSUPPORTED", "Per-delegation runtime overrides cannot be enforced.", a.canonicalAgentId);
    }
  }
  if (mode === "strict" && diagnostics.some((d) => d.severity === "error")) throw new Error(`WorkBuddy capability mismatch: ${diagnostics.filter((d) => d.severity === "error").map((d) => `${d.code}:${d.agentId ?? "team"}`).join(", ")}`);
  const files: Record<string, string> = {};
  const roster = projected.agents.map((a) => ({
    id: agentIds[a.canonicalAgentId],
    name: { en: a.sourceAgent.metadata.name, zh: a.sourceAgent.metadata.name },
    profession: { en: a.roleKind === "leader" ? "Team Lead" : "Team Member", zh: a.roleKind === "leader" ? "主理人" : "团队成员" },
    description: a.description,
    avatar: `avatars/${agentIds[a.canonicalAgentId]}.png`, role: a.roleKind === "leader" ? "lead" : "member",
  }));
  const leaderId = agentIds[lead]!;
  files[".codebuddy-plugin/plugin.json"] = json({
    name: metadata.name, version: metadata.version, description: metadata.description, author: metadata.author,
    agents: roster.map((a) => `./agents/${a.id}.md`), expertType: "team", agentName: leaderId,
    teamInfo: { leadAgent: leaderId, memberAgents: roster.filter((a) => a.role === "member").map((a) => a.id) },
    displayName: metadata.displayName, profession: metadata.displayName, displayDescription: metadata.displayDescription,
    avatar: "avatars/team.png", categoryId: metadata.categoryId, defaultInitPrompt: metadata.quickPrompts[0],
    plugin: metadata.name, tags: metadata.tags, quickPrompts: metadata.quickPrompts, members: roster,
    ...(metadata.connectors.length ? { dependencies: { connectors: metadata.connectors } } : {}),
  });
  files["settings.json"] = json({ agent: leaderId });
  const teamPrompt = renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy));
  for (const a of projected.agents) {
    const mapped = (binding: CollaborationBindingInput) => ({
      ...(typeof binding === "string" ? {} : binding), agentRef: agentIds[ref(binding)],
      guidance: team.manifest.members[ref(binding)],
    });
    const collaboration = {
      defaultConsults: a.sourceAgent.collaboration.defaultConsults.map(mapped),
      defaultHandoffs: a.sourceAgent.collaboration.defaultHandoffs.map(mapped),
    };
    const nativeId = agentIds[a.canonicalAgentId]!;
    const definition = roster.find((member) => member.id === nativeId)!;
    const agentPrompt = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(a.sourceAgent, { collaborationValue: collaboration }));
    const targets = [...new Set([...a.sourceAgent.collaboration.defaultConsults, ...a.sourceAgent.collaboration.defaultHandoffs].map((b) => agentIds[ref(b)]))];
    const protocol = a.roleKind === "leader"
      ? `You are the formal Owner. For complex team work, use native TeamCreate yourself and native agent delegation for independent members. Never simulate member output. Dispatch independent tasks concurrently when native tools permit, then wait for actual results before dependent work. Only delegate to this profile's allowed targets: ${targets.join(", ") || "none"}. Do not spawn yourself. Route member handoffs through the Owner. Use the actual runtime tool schema; do not invent parameters or tools. A missing tool or denied permission is a blocker, not a reason to claim success.`
      : `You are an independent member. Do not create teams or spawn the Owner. Report actual results to the Owner using the host-provided return channel; do not assume that ordinary text is a delivered message. Request handoffs through the Owner, restricted to your allowed targets: ${targets.join(", ") || "none"}. Do not start unrelated or cross-Team agents.`;
    files[`agents/${nativeId}.md`] = `---\n${stringify({ name: nativeId, description: a.description, displayName: definition.name, profession: definition.profession, maxTurns: a.roleKind === "leader" ? metadata.maxTurns.lead : metadata.maxTurns.member })}---\n\n# Team Mission\n\n${json({ mission: team.manifest.mission, scope: team.manifest.scope, workflow: team.manifest.workflow, leader: { ...team.manifest.leader, agentRef: leaderId }, members: Object.fromEntries(Object.entries(team.manifest.members).map(([id, guidance]) => [agentIds[id], guidance])) })}\n## Team Contract\n\n${teamPrompt}\n\n## Agent Contract\n\n${agentPrompt}\n\n## WorkBuddy Collaboration Boundary\n\n${protocol}\n\nAssignment and result must identify task, native agent/session, inputs, permitted scope, changed artifacts, evidence, blockers and next recipient. Preserve original member evidence when forwarding. After implementation obtain an independent review where required by the Team; missing review means incomplete. Report progress and accept human corrections through the active task. Cancellation must be confirmed by the host before calling work stopped. Team restrictions here are instructions, not a permission sandbox.\n\nRequested runtime intent (not WorkBuddy permissions):\n\n${json(a.sourceAgent.runtimeConfig)}\n${mode === "preview" ? "\nPREVIEW ONLY: unresolved capabilities are listed in crewbee-projection.json. Do not treat this package as an approved runnable Team.\n" : ""}`;
  }
  // Exclude local documentation paths from reproducibility and distribution.
  const semantic = { manifest: team.manifest, policy: team.policy, agents: team.agents, modelConfigOverride: team.modelConfigOverride };
  const sourceHash = sha256(json(semantic));
  files["crewbee-projection.json"] = json({ schemaVersion: 1, harness: "workbuddy", mode, hostVerified: false,
    routing: metadata.routing, source: { teamId: team.manifest.id, teamVersion: team.manifest.version, sha256: sourceHash },
    agentIds, diagnostics, enforcement: "host-assigned; Team collaboration constraints are prompt-only",
    requestedModels: { agentRuntime: team.manifest.agentRuntime, modelConfigOverride: team.modelConfigOverride },
    unmappedManifestFields,
  });
  files["README.md"] = `# ${metadata.displayName.zh}\n\n${mode === "preview" ? "预览包：不可作为生产安装或市场发布验收。" : "原生包候选：尚未经过 WorkBuddy 真机验收。"}\n\nTeam: ${team.manifest.id}@${team.manifest.version}\nSource SHA256: ${sourceHash}\n\n在专家中心召唤安装后的专家团，确认主理人与成员，再提交任务。不要把召唤当作已经执行。源码资产另行保存；不要直接维护生成文件。工具权限由宿主分配，见 crewbee-projection.json。\n`;
  return { files, diagnostics, agentIds, sourceHash, packageName: metadata.name, version: metadata.version, mode };
}
