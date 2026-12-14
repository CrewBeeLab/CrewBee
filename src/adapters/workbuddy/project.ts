import { createHash } from "node:crypto";
import { stringify } from "yaml";
import type { AgentTeamDefinition, CollaborationBindingInput } from "../../core";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

const idPattern = /^[a-z]+(?:-[a-z]+)*$/;
const renderAgent = (agent: Parameters<typeof buildAgentPromptDocumentWithOverrides>[0], collaboration: unknown) =>
  renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(agent, { collaborationValue: collaboration }));
const markdown = (header: Record<string, string>, body: string) => `---\n${stringify(header)}---\n\n${body.trim()}\n`;
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

/** Project configuration for the documented desktop code-development path. */
export function projectWorkBuddyWorkspace(source: AgentTeamDefinition) {
  if (new Set(source.agents.map((agent) => agent.metadata.id)).size !== source.agents.length) {
    throw new Error("Duplicate source agent id");
  }
  const normalized = normalizeTeamAgentIds({ team: source, usedCanonicalIds: new Set() });
  if (!normalized.team) throw new Error(normalized.issues.map((issue) => issue.message).join("; "));
  const team = normalized.team;
  const issues = validateTeamDefinition(team);
  if (issues.length) throw new Error(`Team validation: ${issues.map((issue) => issue.message).join("; ")}`);

  const projected = createProjectedTeam(team);
  const prefix = `crewbee-${team.manifest.id}`;
  const agentIds = Object.fromEntries(projected.agents.map((agent) => [
    agent.canonicalAgentId, `${prefix}-${agent.canonicalAgentId}`,
  ]));
  if (![prefix, ...Object.values(agentIds)].every((id) => idPattern.test(id))) {
    throw new Error("WorkBuddy project identifiers require lowercase ASCII letters and hyphens");
  }
  const leader = agentIds[team.manifest.leader.agentRef];
  const command = prefix;
  const rule = `.codebuddy/rules/${prefix}.md`;
  const sourceHash = createHash("sha256").update(json({
    manifest: team.manifest, policy: team.policy, agents: team.agents, modelConfigOverride: team.modelConfigOverride,
  })).digest("hex");

  const mapBinding = (binding: CollaborationBindingInput) => {
    const sourceId = typeof binding === "string" ? binding : binding.agentRef;
    return {
      agentRef: agentIds[sourceId],
      description: typeof binding === "string" ? undefined : binding.description,
      outputContract: typeof binding === "string" ? undefined : binding.outputContract,
      guidance: team.manifest.members[sourceId],
    };
  };
  const files: Record<string, string> = {};
  const dropped: string[] = [];
  for (const agent of projected.agents) {
    const id = agentIds[agent.canonicalAgentId];
    const profile = agent.sourceAgent;
    const bindings = profile.collaboration;
    const description = agent.description.trim();
    if (!description) throw new Error(`Missing project Agent description for ${id}`);
    const body = renderAgent(profile, {
      defaultConsults: bindings.defaultConsults.map(mapBinding),
      defaultHandoffs: bindings.defaultHandoffs.map(mapBinding),
    });
    const guidance = agent.roleKind === "leader"
      ? "Coordinate the documented roles when native delegation is available. Report unavailable roles or incomplete review."
      : "Return evidence and any required handoff to the caller. Do not claim work performed by another role.";
    files[`.codebuddy/agents/${id}.md`] = markdown({ name: id, description }, `${guidance}\n\n${body}`);
    dropped.push(`${id}: runtime tool and permission declarations, model, skills, MCP, hooks and memory are not installed.`);
  }

  const roster = projected.agents.map((agent) => `- ${agentIds[agent.canonicalAgentId]} (${agent.roleKind})`).join("\n");
  const rules = renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy));
  // Keep the launch prompt useful even if a client does not expose or delegate to the leader profile.
  files[rule] = `# ${team.manifest.name}\n\nTeam: ${team.manifest.id}@${team.manifest.version}\n\n${rules}\n`;
  files[`.codebuddy/commands/${command}.md`] = markdown(
    { description: `Start the ${team.manifest.name} project workflow` },
    `Read the project rules in ${rule}.\n\n# Team workflow\n\n` +
    `Objective: ${team.manifest.mission.objective}\n\n` +
    `Follow these stages: ${team.manifest.workflow.stages.join("; ")}.\n\n` +
    `In scope: ${team.manifest.scope.inScope.join("; ")}.\nOut of scope: ${team.manifest.scope.outOfScope.join("; ")}.\n\n` +
    `Use available native project Agents by these names, with ${leader} coordinating if available. If an Agent cannot be used, report the missing role and which work was performed directly. Keep approval and review checkpoints visible.\n\n${roster}\n\n` +
    "## User task\n\n$ARGUMENTS",
  );
  files["crewbee-project.json"] = json({
    schemaVersion: 1,
    kind: "workbuddy-project-preview",
    source: { teamId: team.manifest.id, teamVersion: team.manifest.version, normalizedSha256: sourceHash },
    command,
    rule,
    leader,
    agentIds,
    hostVerified: false,
    omitted: [
      "Native Expert Team registration and version lifecycle",
      "Model selection, runtime bindings, per-edge permission and provider configuration",
      "Automatic permission or workflow enforcement",
      ...dropped,
    ],
  });
  return { files, packageName: `${prefix}-workbuddy-project`, command };
}
