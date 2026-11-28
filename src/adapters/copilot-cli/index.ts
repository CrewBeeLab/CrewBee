import { createHash } from "node:crypto";
import { stringify } from "yaml";
import { z } from "zod";
import type { AgentTeamDefinition } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const COPILOT_BASELINE = "1.0.117";
export const bindingSchema = z.object({
  target: z.enum(["cli", "vscode", "cloud"]),
  communication: z.enum(["owner-relay", "native-peer"]).default("owner-relay"),
  // This is an explicit acknowledgement, never an inferred relaxation.
  acceptAdvisoryBoundaries: z.literal(true),
  models: z.record(z.string(), z.string().min(1)).default({}),
}).strict();
export type CopilotBinding = z.infer<typeof bindingSchema>;
export interface AgentContract { tools: string[]; delegates: string[]; }
export interface CopilotContract {
  formatVersion: 1;
  target: CopilotBinding["target"];
  teamId: string;
  teamVersion: string;
  entryAgent: string;
  communication: CopilotBinding["communication"];
  sourceDigest: string;
  agents: Record<string, AgentContract>;
  limitations: string[];
}
export interface CopilotProjection { files: Record<string, string>; contract: CopilotContract; }

const cliTools: Record<string, string[]> = {
  read: ["view"], glob: ["glob"], grep: ["grep"], edit: ["edit"], write: ["create"],
  bash: ["bash", "powershell"], task: ["task", "read_agent", "list_agents"],
  webfetch: ["web_fetch"], websearch: ["web_search"], todowrite: ["update_todo"],
  list_agents: ["list_agents"], read_agent: ["read_agent"], write_agent: ["write_agent"],
};
const cloudTools: Record<string, string[]> = {
  read: ["read"], glob: ["search"], grep: ["search"], edit: ["edit"], write: ["edit"],
  bash: ["execute"], task: ["agent"],
};
const safeId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

export function loadCopilotTeam(directory: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true });
  if (loaded.issues.length) throw new Error(loaded.issues.map(i => i.message).join("\n"));
  if (!loaded.team.policy) throw new Error("A standalone Team must contain team.policy.yaml.");
  const normalized = normalizeTeamAgentIds({ team: { ...loaded.team, policy: loaded.team.policy }, usedCanonicalIds: new Set() });
  if (!normalized.team || normalized.issues.length) throw new Error("Team IDs could not be normalized without diagnostics.");
  const issues = validateTeamDefinition(normalized.team);
  if (issues.length) throw new Error(issues.map(i => i.message).join("\n"));
  return normalized.team;
}

export function projectCopilotTeam(team: AgentTeamDefinition, input: unknown, version: string): CopilotProjection {
  const binding = bindingSchema.parse(input);
  const issues = validateTeamDefinition(team);
  if (issues.length) throw new Error(issues.map(i => i.message).join("\n"));
  if (!/^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/.test(version)) throw new Error("Invalid plugin version.");
  if (!safeId.test(team.manifest.id) || `crewbee-${team.manifest.id}`.length > 64) throw new Error("Unsafe or overlong Team ID.");
  if (binding.target === "cloud" && binding.communication !== "owner-relay") throw new Error("Cloud peer messaging is not verified; native-peer is unavailable.");
  if (team.modelConfigOverride) throw new Error("OpenCode model overrides require an explicit Copilot binding.");
  const projected = createProjectedTeam(team);
  const ids = new Set(projected.agents.map(a => a.canonicalAgentId));
  if (ids.size !== projected.agents.length) throw new Error("Duplicate canonical agent ID.");
  for (const id of Object.keys(binding.models)) if (!ids.has(id)) throw new Error(`Unknown model target: ${id}`);
  const toolMap = binding.target === "cloud" ? cloudTools : cliTools;
  const contract: CopilotContract = {
    formatVersion: 1, target: binding.target, teamId: team.manifest.id, teamVersion: team.manifest.version,
    entryAgent: team.manifest.leader.agentRef, communication: binding.communication,
    sourceDigest: createHash("sha256").update(json({ manifest: team.manifest, policy: team.policy, agents: team.agents, binding })).digest("hex"),
    agents: {}, limitations: [
      "Native model execution, parallel overlap, message delivery and review independence require a real-host acceptance run.",
      "Team approval rules and completion criteria are instructions, not a security boundary.",
      "CLI guard requires the supplied launcher, unchanged selected entry agent, and enabled hooks. Host hook timeouts fail open.",
      "IDE/cloud exports have no runtime guard. Delegation allowlists are advisory on those targets.",
      "Native peer message recipients are runtime IDs; Team membership is not authenticated by this adapter.",
    ],
  };
  const files: Record<string, string> = {};
  const teamText = renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy));
  // Preserve loaded Team guidance, including extension fields; runtime/model settings use bindings above.
  const teamContext = Object.fromEntries(Object.entries(team.manifest).filter(([key]) => !["agentRuntime", "promptProjection"].includes(key)));
  for (const a of projected.agents) {
    const id = a.canonicalAgentId;
    if (!safeId.test(id) || id.length > 100) throw new Error(`Unsafe Agent ID: ${id}`);
    const cfg = a.sourceAgent.runtimeConfig;
    for (const key of ["skills", "memory", "hooks", "instructions", "mcpServers"] as const) {
      const value = cfg[key];
      if (Array.isArray(value) ? value.length : value) throw new Error(`${id}: runtimeConfig.${key} needs a host binding; refusing to omit it.`);
    }
    const map = (tool: string) => {
      if (!Object.hasOwn(toolMap, tool)) throw new Error(`${id}: unsupported tool '${tool}'.`);
      return toolMap[tool]!;
    };
    const denied = new Set<string>();
    const allowed = new Set<string>();
    for (const rule of cfg.permission) {
      if (rule.pattern !== "*" || rule.action === "ask") throw new Error(`${id}: patterned/ask permissions cannot be represented by a native tools list.`);
      for (const name of map(rule.permission)) (rule.action === "deny" ? denied : allowed).add(name);
    }
    const tools = [...new Set(cfg.requestedTools.flatMap(map))].filter(t => allowed.has(t) && !denied.has(t));
    if (!tools.length) throw new Error(`${id}: no permitted tools remain.`);
    const bindings = [...a.sourceAgent.collaboration.defaultConsults, ...a.sourceAgent.collaboration.defaultHandoffs];
    if (bindings.some(b => typeof b !== "string" && b.runtimeConfig)) throw new Error(`${id}: per-delegation runtime overrides need a verified host binding.`);
    const delegates = [...new Set(bindings.map(b => typeof b === "string" ? b : b.agentRef))];
    for (const target of delegates) if (!ids.has(target)) throw new Error(`${id}: unknown delegate ${target}`);
    if (delegates.length && !tools.includes(binding.target === "cloud" ? "agent" : "task")) throw new Error(`${id}: collaboration requires an explicitly permitted task tool.`);
    if (binding.communication === "owner-relay" && tools.includes("write_agent")) throw new Error(`${id}: owner-relay does not permit write_agent; use native task returns.`);
    const runtimeModel = team.manifest.agentRuntime?.[id] ?? team.manifest.agentRuntime?.$default;
    if (runtimeModel && !binding.models[id]) throw new Error(`${id}: source model needs explicit Copilot model mapping.`);
    if (runtimeModel && [runtimeModel.temperature, runtimeModel.topP, runtimeModel.variant, runtimeModel.options, runtimeModel.fallbackModels].some(v => v !== undefined)) throw new Error(`${id}: model tuning/fallbacks need a verified host binding.`);
    const head: Record<string, unknown> = {
      name: id, description: a.description, tools,
      ...(binding.target === "cli" ? { "include-custom-instructions": true, "infer": true, "strict-tools-list": true } : {}),
      ...(binding.target !== "cli" ? { target: "github-copilot", "user-invocable": a.exposure === "user-selectable", "disable-model-invocation": false } : {}),
      ...(binding.models[id] ? { model: binding.models[id] } : {}),
    };
    const requiredModel = runtimeModel?.strict || runtimeModel?.fallbackToHostDefault === false;
    if (binding.target === "cli" && requiredModel) head.modelPolicy = "required";
    if (binding.target !== "cli" && requiredModel) throw new Error(`${id}: strict model dispatch is not verified for this target.`);
    contract.agents[id] = { tools, delegates };
    const agentText = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(a.sourceAgent, {
      collaborationValue: { permittedTargets: bindings.map(b => ({
        id: typeof b === "string" ? b : b.agentRef,
        ...(typeof b === "string" ? {} : { description: b.description, outputContract: b.outputContract }),
        ...team.manifest.members[typeof b === "string" ? b : b.agentRef],
      })), communication: binding.communication },
    }));
    const routing = binding.communication === "native-peer"
      ? "Use list_agents to obtain real runtime IDs; write_agent only to an explicitly permitted Team peer. Never guess runtime IDs or broadcast to unknown agents. If sibling communication is unavailable, return to the Owner."
      : "Return results through the native task result to the calling Owner. Do not use peer messages or emulate other roles in this context.";
    const body = `# CrewBee ${team.manifest.name}\n\nTeam: ${team.manifest.id}@${team.manifest.version}; Agent: ${id}; Owner entry: ${contract.entryAgent}.\n\n## Team definition and guidance\n${json(teamContext)}\n## Team Contract\n${teamText}\n\n## Agent Contract\n${agentText}\n\n## Native collaboration\nOnly delegate to these Team IDs: ${delegates.join(", ") || "none"}. Use real native subagents with separate context. Launch independent assignments concurrently; do not serialize independent work by waiting for the first result. ${routing}\nPass task ID, objective, scope, evidence, dependencies and completion criteria. Each result must report task ID, agent ID, findings, evidence and unresolved issues. Keep user approvals in the outer session. Request an independent reviewer after results return; the implementer cannot certify their own review. Never claim parallelism or message delivery without host evidence.\n`;
    if (binding.target === "cloud" && body.length > 30000) throw new Error(`${id}: cloud agent prompt exceeds 30,000 characters.`);
    const dir = binding.target === "cli" ? "com.github.copilot/agents" : ".github/agents";
    files[`${dir}/${id}.agent.md`] = `---\n${stringify(head)}---\n\n${body}`;
  }
  if (binding.target === "cli") files["plugin.json"] = json({
    $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    name: `crewbee-${team.manifest.id}`, version, description: team.manifest.description,
    license: "MIT", repository: "https://github.com/CrewBeeLab/CrewBee",
    extensions: { "art.crewbee": { teamId: team.manifest.id, sourceDigest: contract.sourceDigest } },
  });
  files["crewbee-contract.json"] = json(contract);
  return { files, contract };
}
