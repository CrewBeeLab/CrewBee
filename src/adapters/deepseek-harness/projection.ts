import { createHash } from "node:crypto";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";
import type { AgentTeamDefinition } from "../../core";

export const HOST_COMMIT = "841f76d3c51966375ebed9b25512ebce4ac02079";
export const HOST_VERSION = "0.2.3-alpha.3";
export const READ_TOOLS = ["read", "glob", "grep"] as const;
export const CONTROL_TOOLS = ["crewbee_delegate", "crewbee_message", "crewbee_list", "crewbee_interrupt"];
export interface Role {
  id: string;
  preset: string;
  description: string;
  prompt: string;
  targets: string[];
  tools: string[];
}
export interface TeamPlan {
  format: 1;
  hostCommit: string;
  teamId: string;
  teamVersion: string;
  digest: string;
  leader: string;
  communication: "owner" | "direct";
  roles: Role[];
}

export function loadTeam(directory: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true });
  if (loaded.issues.some((issue) => issue.level === "error")) {
    throw new Error(loaded.issues.map((issue) => issue.message).join("\n"));
  }
  if (!loaded.team.policy) throw new Error("Team policy is required.");
  const normalized = normalizeTeamAgentIds({
    team: { ...loaded.team, policy: loaded.team.policy }, usedCanonicalIds: new Set(),
  });
  if (!normalized.team) throw new Error(normalized.issues.map((issue) => issue.message).join("\n"));
  return normalized.team;
}

/** Strict, explicitly bounded read-only projection; no host-default loader/config writes. */
export function projectTeam(team: AgentTeamDefinition, communication: "owner" | "direct" = "owner"): TeamPlan {
  if (communication !== "owner" && communication !== "direct") throw new Error("Invalid communication mode.");
  const errors = validateTeamDefinition(team).filter((issue) => issue.level === "error");
  if (errors.length) throw new Error(errors.map((issue) => issue.message).join("\n"));
  if (team.manifest.agentRuntime && Object.keys(team.manifest.agentRuntime).length || team.modelConfigOverride) {
    throw new Error("UNSUPPORTED_MODEL_POLICY: this preview uses the selected host model; explicit model policies require a mapper.");
  }
  const leader = team.agents.find((agent) => agent.metadata.id === team.manifest.leader.agentRef);
  if (!leader) throw new Error("Missing Team leader.");
  const idOf = (ref: string) => {
    const agent = team.agents.find((candidate) => candidate.metadata.id === ref || candidate.canonicalAgentId === ref);
    if (!agent) throw new Error(`Unknown Team target: ${ref}`);
    return agent.canonicalAgentId ?? agent.metadata.id;
  };
  const teamPrompt = renderNormalizedPromptDocument(buildTeamPromptDocument({
    id: team.manifest.id, name: team.manifest.name, promptProjection: team.policy.promptProjection,
  }, team.policy));
  const roles: Role[] = team.agents.map((agent) => {
    const id = agent.canonicalAgentId ?? agent.metadata.id;
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`Unsupported role identity: ${id}`);
    const runtime = agent.runtimeConfig;
    if (runtime.memory || runtime.hooks || runtime.instructions?.length || runtime.skills?.length || runtime.mcpServers?.length) {
      throw new Error(`UNSUPPORTED_RUNTIME_EXTENSION: ${id}; instructions/skills/MCP/memory/hooks must be mapped before activation.`);
    }
    if (runtime.permission.some((rule) => rule.pattern !== "*" || rule.action === "ask")) {
      throw new Error(`UNSUPPORTED_PERMISSION: ${id}; only whole-tool allow/deny is supported; ask/path patterns are not downgraded.`);
    }
    if (runtime.permission.some((rule) => !["*", ...READ_TOOLS].includes(rule.permission))) {
      throw new Error(`UNSUPPORTED_PERMISSION_NAME: ${id}`);
    }
    const tools = [...new Set(runtime.requestedTools)];
    for (const tool of tools) {
      if (!(READ_TOOLS as readonly string[]).includes(tool)) throw new Error(`UNSUPPORTED_TOOL: ${id}/${tool}`);
      const matching = runtime.permission.filter((rule) => rule.permission === "*" || rule.permission === tool);
      // Deny always wins; this preview never broadens ordered host permission semantics.
      if (!matching.some((rule) => rule.action === "allow") || matching.some((rule) => rule.action === "deny")) {
        throw new Error(`DENIED_REQUESTED_TOOL: ${id}/${tool}`);
      }
    }
    const targets = [...new Set([...agent.collaboration.defaultConsults, ...agent.collaboration.defaultHandoffs]
      .map((binding) => idOf(typeof binding === "string" ? binding : binding.agentRef)))];
    const prompt = [
      `## Team Contract\n\n${teamPrompt}`,
      `## Team Mission\n\n${JSON.stringify({ mission: team.manifest.mission, scope: team.manifest.scope, workflow: team.manifest.workflow })}`,
      `## Agent Contract\n\n${renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(agent, {
        collaborationValue: { allowedTargets: targets, delegationTool: "crewbee_delegate", messageTool: "crewbee_message" },
      }))}`,
      `## Host collaboration\n\nRole: ${id}. Use crewbee_delegate for independent fresh-context members. Include objective, evidence paths, constraints and expected output in every task. Use crewbee_list to obtain session IDs and crewbee_message for follow-up. Communication: ${communication}. Completed turns are not approved deliverables; the Owner must obtain independent review and report evidence and limitations. This preset provides read-only research tools; it cannot implement changes or execute tests.`,
    ].join("\n\n");
    return { id, preset: "", description: agent.responsibilityCore.description, prompt, targets, tools };
  });
  if (new Set(roles.map((role) => role.id)).size !== roles.length) throw new Error("Duplicate role identity.");
  const digest = createHash("sha256").update(JSON.stringify({ team, communication, host: HOST_COMMIT })).digest("hex");
  for (const role of roles) role.preset = `crewbee-${digest.slice(0, 16)}-${role.id}`;
  return { format: 1, hostCommit: HOST_COMMIT, teamId: team.manifest.id, teamVersion: team.manifest.version,
    digest, leader: idOf(leader.metadata.id), communication, roles };
}

export function bundlePatch(plan: TeamPlan, packageName: string) {
  return [{ insert: plan.roles.map((role) => ({
    id: `preset-${role.preset}`, name: "@deepseek-ai/dsh-agent-preset",
    config: { id: role.preset, name: `${plan.teamId} · ${role.id}`, description: role.description,
      plugins: [
        { name: "@deepseek-ai/dsh-tool-registry-native" },
        { name: "@deepseek-ai/dsh-tool-fs", config: { read: role.tools.includes("read"), readImage: false, write: false, edit: false, applyPatch: false } },
        ...(role.tools.some((tool) => tool === "glob" || tool === "grep") ? [{ name: "@deepseek-ai/dsh-tool-fs-search", config: { sampleOverCapGlobResults: false } }] : []),
        { name: packageName, config: { plan, roleId: role.id } },
      ],
    },
  })) }];
}
