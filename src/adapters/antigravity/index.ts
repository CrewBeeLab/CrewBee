import { createHash } from "node:crypto";
import { stringify } from "yaml";
import type { AgentProfileSpec, AgentTeamDefinition, CollaborationBindingInput } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const adapterVersion = "0.1.0";
export const documentationBaseline = { date: "2026-11-28", app: "2.36.0", cli: "1.5.16", hostVerified: false };

// Preserve the historical CLI 1.5.20 preview mapping. Discovery and strict
// validation were verified on that build; execution and current tool aliases
// remain open. The release preflight keeps Marketplace submission blocked.
const toolMap: Record<string, readonly string[]> = {
  read: ["view_file"], glob: ["find_by_name"], grep: ["grep_search"],
  edit: ["replace_file_content", "multi_replace_file_content"], write: ["write_to_file"],
  bash: ["run_command", "manage_task"], websearch: ["search_web"], webfetch: ["read_url_content"],
  task: ["invoke_subagent", "manage_subagents"],
};
export interface ProjectionOptions {
  routing: "owner-mediated" | "team-defined";
  /** This adapter cannot enforce a per-conversation communication graph. */
  requireEnforcedRouting?: boolean;
}
export interface AntigravityBundle {
  files: Record<string, string>;
  leader: string;
  pluginName: string;
  warnings: string[];
}
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function requireId(id: string): void {
  if (!idPattern.test(id)) throw new Error(`Unsafe Antigravity identifier: ${id}`);
}
function ref(binding: CollaborationBindingInput): string {
  return typeof binding === "string" ? binding : binding.agentRef;
}
function nativeTools(agent: AgentProfileSpec): string[] {
  const config = agent.runtimeConfig;
  for (const key of ["skills", "memory", "hooks", "instructions", "mcpServers"] as const) {
    if (config[key]?.length) throw new Error(`${agent.metadata.id}: runtimeConfig.${key} needs an explicit native binding; unsupported in this slice.`);
  }
  const decisions = new Map<string, string>();
  for (const rule of config.permission) {
    if (!toolMap[rule.permission] || rule.pattern !== "*" || !["allow", "deny"].includes(rule.action)) {
      throw new Error(`${agent.metadata.id}: unsupported permission ${JSON.stringify(rule)}; refusing to weaken it.`);
    }
    if (decisions.has(rule.permission)) throw new Error(`${agent.metadata.id}: overlapping permission rules are unsupported.`);
    decisions.set(rule.permission, rule.action);
  }
  const tools = new Set<string>(["send_message"]);
  for (const name of config.requestedTools) {
    if (!toolMap[name]) throw new Error(`${agent.metadata.id}: unsupported tool ${name}.`);
    if (!decisions.has(name)) throw new Error(`${agent.metadata.id}: tool ${name} has no explicit permission.`);
    if (decisions.get(name) === "allow") for (const native of toolMap[name]) tools.add(native);
  }
  return [...tools].sort();
}

export function loadAntigravityTeam(teamDirectory: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(teamDirectory, teamDirectory, { strictBody: true });
  // The generic loader tolerates partial loads; distribution must not hide a skipped member.
  if (loaded.issues.length) throw new Error(loaded.issues.map((issue) => `${issue.code}: ${issue.message}`).join("\n"));
  if (!loaded.team.policy) throw new Error("A complete team.policy.yaml is required.");
  const normalized = normalizeTeamAgentIds({ team: { ...loaded.team, policy: loaded.team.policy }, usedCanonicalIds: new Set() });
  if (!normalized.team || normalized.issues.length) throw new Error("Unable to assign canonical Team agent IDs.");
  return normalized.team;
}

export function projectAntigravityTeam(team: AgentTeamDefinition, options: ProjectionOptions): AntigravityBundle {
  if (!["owner-mediated", "team-defined"].includes(options.routing)) throw new Error("Select an explicit routing policy.");
  if (options.requireEnforcedRouting) throw new Error("Antigravity per-role delegation/message enforcement is not verified; refusing strict routing.");
  const errors = validateTeamDefinition(team);
  if (errors.length) throw new Error(errors.map((issue) => `${issue.code}: ${issue.message}`).join("\n"));
  requireId(team.manifest.id);
  if (!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/.test(team.manifest.version)) throw new Error("Team version must be semantic version text.");
  if (Object.keys(team.manifest.agentRuntime ?? {}).length || team.modelConfigOverride) {
    throw new Error("Provider/model overrides need a native model-tier binding; refusing silent fallback.");
  }
  const projected = createProjectedTeam(team);
  const ids = new Set(projected.agents.map((agent) => agent.canonicalAgentId));
  if (ids.size !== team.agents.length) throw new Error("Duplicate canonical agent IDs.");
  const localToNative = new Map(projected.agents.map((agent) => [agent.sourceAgent.metadata.id, agent.canonicalAgentId]));
  const leader = localToNative.get(team.manifest.leader.agentRef)!;
  const pluginName = `crewbee-${team.manifest.id}`;
  const warnings = [
    "Plugin validation and Agent discovery are separate from session execution, tool enforcement, and parallel collaboration.",
    "Routing, review and completion gates are instructions, not enforced access control; send_message is host-provided to all agents.",
    "Workspace customizations remain inherited; MCP inheritance is disabled. Inspect host policy before running.",
  ];
  const files: Record<string, string> = {};
  const routes: Record<string, string[]> = {};
  const teamPolicy = renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy));
  const contract = { manifest: team.manifest, policy: team.policy };
  for (const projectedAgent of projected.agents) {
    const agent = projectedAgent.sourceAgent;
    const nativeId = projectedAgent.canonicalAgentId;
    requireId(nativeId);
    const bindings = [...agent.collaboration.defaultConsults, ...agent.collaboration.defaultHandoffs];
    for (const binding of bindings) {
      if (!localToNative.has(ref(binding))) throw new Error(`${nativeId}: unknown collaboration target ${ref(binding)}.`);
      if (typeof binding !== "string" && (binding.runtimeConfig || binding.outputContract)) {
        throw new Error(`${nativeId}: per-delegation overrides are not representable in static native profiles.`);
      }
    }
    routes[nativeId] = [...new Set(bindings.map((binding) => localToNative.get(ref(binding))!))];
    if (options.routing === "owner-mediated" && nativeId !== leader && !routes[nativeId].includes(leader)) {
      throw new Error(`${nativeId}: owner-mediated routing requires an explicit collaboration binding to ${leader}.`);
    }
    const tools = nativeTools(agent);
    if (tools.includes("invoke_subagent") && !routes[nativeId].length) throw new Error(`${nativeId}: task permission requires declared targets.`);
    const frontmatter = {
      name: nativeId, description: projectedAgent.description,
      mainAgent: projectedAgent.exposure === "user-selectable", subagent: nativeId !== leader,
      model: "inherit", commandExecutionPolicy: "off", tools, inheritMcp: false,
    };
    const agentBody = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(agent, {
      collaborationValue: { ...agent.collaboration, allowedTargets: routes[nativeId], routing: options.routing },
    }));
    files[`agents/${nativeId}.md`] = `---\n${stringify(frontmatter)}---\n\n# CrewBee identity\n\nTeam: ${team.manifest.id}@${team.manifest.version}; role: ${nativeId}; formal leader: ${leader}.\n\n## Team contract\n\n${teamPolicy}\n\n## Mission, workflow and governance\n\n${stringify(team.manifest)}\n\n## Agent contract\n\n${agentBody}\n\n## Native collaboration\n\n${collaborationProtocol(nativeId, leader, routes[nativeId], options.routing)}\n`;
  }
  files["plugin.json"] = JSON.stringify({
    $schema: "https://antigravity.google/schemas/v1/plugin.json", name: pluginName,
    displayName: `CrewBee ${team.manifest.name}`, version: team.manifest.version,
    description: "Reusable CrewBee Team with native Antigravity agents, explicit role contracts, tool allowlists and review handoffs. Experimental host integration.",
    license: "MIT", suggestedPrompts: [`Select ${leader} and explain this Team's roles and verification boundaries before running a task.`],
  }, null, 2) + "\n";
  // Store normalized portable semantics, never loader documentation paths or user config roots.
  files["crewbee/team.json"] = JSON.stringify({ ...contract, agents: team.agents }, null, 2) + "\n";
  files["crewbee/projection.json"] = JSON.stringify({ adapterVersion, documentationBaseline, leader,
    routing: options.routing, routes, warnings, routingEnforced: false,
    sourceHash: createHash("sha256").update(files["crewbee/team.json"]).digest("hex"),
  }, null, 2) + "\n";
  files["README.md"] = [
    `# ${team.manifest.name}`,
    `CrewBee Antigravity preview. Team ${team.manifest.version}, adapter ${adapterVersion}.`,
    "Extract the archive and run the following commands from the extraction directory. Inspect the installed source and version before starting a session.",
    "```sh\n" + [
      `agy plugin validate --strict "./${pluginName}"`,
      `agy plugin install "./${pluginName}"`,
      "agy plugin list --json",
      "agy agents",
      `agy --agent ${leader}`,
    ].join("\n") + "\n```",
    `In the App, the documented entry is Customizations > Installed, followed by the conversation's agent selector. Look for ${leader}. The App path still needs acceptance testing.`,
    "Keep the original Team manifest, policy and Agent profiles as your editable source. Copy and version those files, then export to a fresh directory and retain the prior archive. The bundled normalized snapshot is for inspection and may omit unknown fields. Use a distinct Team ID for a side-by-side variant and confirm that the resulting plugin and Agent IDs are unique.",
    `From the CLI, disable with \`agy plugin disable ${pluginName}\` or remove with \`agy plugin uninstall ${pluginName}\`. Back up edits to the installed copy before removal. Keep the separate CrewBee source directory for future builds.`,
    "Report feedback with versions, scope and sanitized reproduction steps at <https://github.com/CrewBeeLab/CrewBee/issues>.",
    warnings.map((warning) => `- ${warning}`).join("\n"),
  ].join("\n\n") + "\n";
  return { files, leader, pluginName, warnings };
}

function collaborationProtocol(id: string, leader: string, targets: string[], routing: ProjectionOptions["routing"]): string {
  return [
    `Declared collaboration targets: ${targets.join(", ") || "none"}. These are policy instructions, not a host ACL.`,
    "Use native invoke_subagent only when it is in this role's tool allowlist. Submit independent tasks together in Subagents; never role-play workers in one conversation.",
    "Resolve TypeName from installed native agents. Record every returned conversation ID against task ID, role ID, workspace and attempt. Do not invent IDs or invocation argument fields.",
    "Each Prompt must include objective, allowed files, constraints, acceptance checks, input references and reply recipient: child context does not inherit the parent history.",
    routing === "owner-mediated" ? `Route results and coordination via the active owner (initially ${leader}); do not message peers directly.` : "Send peer messages only to declared targets after the owner supplies their actual conversation IDs; otherwise route via the owner.",
    "Use send_message with Recipient = actual conversation ID and Message = task ID, evidence, questions and required response. Names and Team asset IDs are not conversation IDs.",
    "Keep independent writes in separate workspaces or disjoint paths. Do not claim a process is complete because invocation returned. Inspect native statuses and await result messages.",
    "For review, pass exact changed files/revision, test commands/results and unresolved items to a different reviewer conversation. A tool-limited reviewer requests missing execution evidence from the owner.",
    "On failure, report blocked scope and last evidence; do not silently reroute to an unlisted agent. Human cancellation uses the native panel; killed agents require a fresh attempt and explicit context handoff.",
    `Role ${id} reports its own work only. Final closure belongs to the active owner and requires completed member results, independent review and disclosed verification gaps.`,
    "If the Team requires mechanically enforced routing or review gates, stop: this adapter cannot guarantee them. Never claim prompt compliance is enforcement.",
  ].join("\n\n");
}
