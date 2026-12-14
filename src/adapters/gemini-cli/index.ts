import { createHash } from "node:crypto";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import type { AgentProfileSpec, AgentTeamDefinition, CollaborationBindingInput } from "../../core";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { stringify } from "yaml";

export const GEMINI_BASELINE = "0.71.1";
export const ADAPTER_VERSION = "0.1.0-preview.1";
const tools: Record<string, string> = {
  read: "read_file", glob: "glob", grep: "grep_search", list: "list_directory",
  edit: "replace", write: "write_file", bash: "run_shell_command",
  webfetch: "web_fetch", websearch: "google_web_search", todowrite: "write_todos",
};
const nativeTools = new Set(Object.values(tools));
const ref = (binding: CollaborationBindingInput) => typeof binding === "string" ? binding : binding.agentRef;
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const slug = (value: string) => {
  if (!/^[a-z][a-z0-9-]{0,79}$/.test(value)) throw new Error(`Unsafe Gemini identifier: ${value}`);
  return value;
};
function mapTool(name: string): string {
  const value = Object.hasOwn(tools, name) ? tools[name] : (nativeTools.has(name) ? name : undefined);
  if (!value) throw new Error(`Unsupported Gemini tool: ${name}. Explicit mapping required.`);
  return value;
}

export interface GeminiProjectionOptions {
  /** Explicit consent to translate member collaboration edges through the Owner. */
  communication?: "owner-relay" | "direct-required";
}
export interface GeminiProjection {
  files: Record<string, string>;
  report: { adapterVersion: string; hostVersion: string; teamId: string; teamVersion: string;
    owner: string; members: string[]; warnings: string[]; sourceDigest: string };
}

/** Explicit source directory only: never scans or repairs OpenCode/user settings. */
export function loadGeminiTeam(teamDirectory: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(teamDirectory, teamDirectory, { strictBody: true });
  if (loaded.issues.length) throw new Error(loaded.issues.map(i => `${i.code}: ${i.message}`).join("\n"));
  if (!loaded.team.policy) throw new Error("team.policy.yaml is required for an explicit Team directory.");
  const normalized = normalizeTeamAgentIds({ team: { ...loaded.team, policy: loaded.team.policy }, usedCanonicalIds: new Set() });
  if (!normalized.team || normalized.issues.length) throw new Error(JSON.stringify(normalized.issues));
  const issues = validateTeamDefinition(normalized.team);
  if (issues.some(i => i.level === "error" || i.code !== "team_documentation_missing")) {
    throw new Error(issues.map(i => `${i.code}: ${i.message}`).join("\n"));
  }
  return normalized.team;
}

function toolContract(agent: AgentProfileSpec, owner: boolean) {
  const runtime = agent.runtimeConfig;
  for (const key of ["skills", "memory", "hooks", "instructions", "mcpServers"] as const) {
    if (runtime[key]?.length) throw new Error(`${agent.metadata.id}: runtimeConfig.${key} needs an explicit Gemini binding.`);
  }
  const requested = new Set(runtime.requestedTools.filter(t => t !== "task").map(mapTool));
  if (!owner && runtime.requestedTools.includes("task")) throw new Error(`${agent.metadata.id}: nested delegation is unsupported.`);
  const rules = runtime.permission.map(rule => {
    if (rule.pattern !== "*") throw new Error(`${agent.metadata.id}: patterned permission cannot be faithfully translated: ${rule.permission}`);
    if (rule.permission === "task") {
      if (!owner || rule.action !== "allow") throw new Error(`${agent.metadata.id}: unsupported task permission.`);
      return { tool: "invoke_agent", action: rule.action };
    }
    return { tool: rule.permission === "*" ? "*" : mapTool(rule.permission), action: rule.action };
  });
  const effective = [...requested].map(tool => {
    const matching = rules.filter(r => r.tool === tool || r.tool === "*");
    // Conservative intersection: deny wins; missing authorization is not inferred.
    const action = matching.some(r => r.action === "deny") ? "deny"
      : matching.some(r => r.action === "ask") ? "ask"
      : matching.some(r => r.action === "allow") ? "allow" : "deny";
    return { tool, action };
  });
  return { tools: effective.filter(r => r.action !== "deny").map(r => r.tool), rules: effective };
}

export function projectGeminiTeam(team: AgentTeamDefinition, options: GeminiProjectionOptions = {}): GeminiProjection {
  const issues = validateTeamDefinition(team);
  if (issues.some(i => i.level === "error")) throw new Error(issues.map(i => i.message).join("\n"));
  if (options.communication === "direct-required") throw new Error("Gemini local subagents do not support peer messaging or nested delegation.");
  if (team.modelConfigOverride) throw new Error("Team modelConfigOverride needs an explicit Gemini model binding.");
  const projected = createProjectedTeam(team);
  const owner = projected.agents.find(a => a.roleKind === "leader")!;
  const members = projected.agents.filter(a => a.roleKind !== "leader");
  const ids = new Set(projected.agents.map(a => slug(a.canonicalAgentId)));
  if (ids.size !== projected.agents.length) throw new Error("Duplicate canonical Agent IDs.");
  slug(team.manifest.id);
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(team.manifest.version)) throw new Error("Team version must be semver.");
  const warnings = ["Preview adapter; real model collaboration acceptance is pending.",
    "Team review/completion semantics are instructions, not a persisted workflow gate.",
    "User/admin settings and disabled hooks can override extension restrictions; this is not an OS sandbox."];
  const contracts = new Map(projected.agents.map(a => [a.canonicalAgentId, toolContract(a.sourceAgent, a.roleKind === "leader")]));
  const ownerTargets = [...new Set([...owner.sourceAgent.collaboration.defaultConsults, ...owner.sourceAgent.collaboration.defaultHandoffs].map(ref))];
  for (const target of ownerTargets) if (!ids.has(target) || target === owner.canonicalAgentId) throw new Error(`Invalid Owner target: ${target}`);
  if (ownerTargets.length && !owner.sourceAgent.runtimeConfig.requestedTools.includes("task")) throw new Error("Owner delegation targets require requested_tools: task.");
  if (ownerTargets.length && !owner.sourceAgent.runtimeConfig.permission.some(r => r.permission === "task" && r.action === "allow" && r.pattern === "*")) throw new Error("Owner delegation requires an explicit task permission.");
  if (ownerTargets.length && owner.sourceAgent.runtimeConfig.permission.some(r => r.permission === "*" && r.action !== "allow")) throw new Error("Wildcard permission prevents Owner delegation.");
  for (const edge of [...owner.sourceAgent.collaboration.defaultConsults, ...owner.sourceAgent.collaboration.defaultHandoffs]) {
    if (typeof edge !== "string" && (edge.runtimeConfig || edge.outputContract)) throw new Error("Per-edge runtime/output overrides are not supported.");
  }
  for (const agent of members) {
    const edges = [...agent.sourceAgent.collaboration.defaultConsults, ...agent.sourceAgent.collaboration.defaultHandoffs];
    if (edges.length && options.communication !== "owner-relay") throw new Error(`${agent.canonicalAgentId}: pass communication=owner-relay to translate collaboration edges.`);
    for (const edge of edges) {
      if (typeof edge !== "string" && (edge.runtimeConfig || edge.outputContract)) throw new Error("Per-edge runtime/output overrides are not supported.");
      if (!ids.has(ref(edge))) throw new Error(`Unknown collaboration target: ${ref(edge)}`);
      if (ref(edge) !== owner.canonicalAgentId && !ownerTargets.includes(ref(edge))) throw new Error(`Owner cannot relay to ${ref(edge)}.`);
    }
  }
  const teamText = renderNormalizedPromptDocument(buildTeamPromptDocument({ ...team.manifest, promptProjection: team.policy.promptProjection }, team.policy));
  const context = (agent: typeof owner) => {
    const a = agent.sourceAgent;
    const body = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(a, {
      collaborationValue: { defaultConsults: a.collaboration.defaultConsults, defaultHandoffs: a.collaboration.defaultHandoffs,
        transport: agent.roleKind === "leader" ? "invoke_agent(agent_name, prompt); only declared targets" : "Return addressed handoff requests to Owner; no peer message API" },
    }));
    return `# CrewBee ${team.manifest.id} / ${agent.canonicalAgentId}\n\n## Team mission\n${team.manifest.mission.objective}\n${team.manifest.mission.successDefinition.map(s => `- ${s}`).join("\n")}\n\n## Team scope and delegation guidance\n${json({ scope: team.manifest.scope, leader: team.manifest.leader, members: team.manifest.members })}\n## Workflow\n${team.manifest.workflow.stages.join(" -> ")}\n\n## Team Contract\n${teamText}\n\n## Agent Contract\n${body}\n\n## Native execution contract\n${agent.roleKind === "leader" ? `You are the Owner (${agent.canonicalAgentId}) in the main session. Delegate only to: ${ownerTargets.join(", ") || "none"}. For independent tasks, issue multiple invoke_agent calls in one tool batch; the host may run them concurrently. Do not claim parallel execution without observed overlapping calls. Await results before dependent work or review.` : `You run in an independent native subagent context. Report results to ${owner.canonicalAgentId}; do not invoke agents or simulate peers.`}\nEvery handoff must carry task ID, sender, recipient, scope, relevant evidence, expected output and completion criteria. Return findings, evidence, limitations and addressed follow-up requests. Owner relays only along declared edges. Keep user approvals in the main session. Stop and report blocked/cancelled/failed work honestly. Review must be performed by an independent reviewer after the implementation result; final delivery includes review and verification evidence.\n`;
  };
  const files: Record<string, string> = {};
  const name = `crewbee-${team.manifest.id}`;
  files["gemini-extension.json"] = json({ name, version: ADAPTER_VERSION, description: `CrewBee ${team.manifest.name} (preview adapter)`, contextFileName: "GEMINI.md" });
  files["GEMINI.md"] = context(owner);
  const policy: string[] = ["# Generated. Extension tier cannot grant approval; user/admin overrides remain authoritative."];
  for (const agent of projected.agents) {
    const model = team.manifest.agentRuntime?.[agent.canonicalAgentId] ?? team.manifest.agentRuntime?.$default;
    if (model && (model.provider && model.provider !== "google" || model.model !== "inherit" && !/^gemini-[a-zA-Z0-9.-]+$/.test(model.model)
      || model.variant || model.options || model.fallbackModels?.length || model.topP !== undefined || model.strict || model.fallbackToHostDefault)) {
      throw new Error(`${agent.canonicalAgentId}: unsupported model configuration; use inherit or explicit Gemini model without provider fallback.`);
    }
    if (agent.roleKind === "leader" && model && (model.model !== "inherit" || model.temperature !== undefined)) throw new Error("Main-session model must be selected by user (/model); use inherit for Owner.");
    const contract = contracts.get(agent.canonicalAgentId)!;
    if (agent.roleKind !== "leader") files[`agents/${agent.canonicalAgentId}.md`] = `---\n${stringify({ name: agent.canonicalAgentId, description: agent.description, kind: "local", tools: contract.tools, model: model?.model ?? "inherit", ...(model?.temperature !== undefined ? { temperature: model.temperature } : {}), max_turns: 30, timeout_mins: 10 })}---\n\n${context(agent)}`;
    for (const rule of contract.rules.filter(r => r.action !== "allow")) policy.push(`[[rule]]\n${agent.roleKind === "leader" ? "" : `subagent = ${JSON.stringify(agent.canonicalAgentId)}\n`}toolName = ${JSON.stringify(rule.tool)}\ndecision = ${JSON.stringify(rule.action === "ask" ? "ask_user" : "deny")}\npriority = 900\n`);
  }
  // Subagent allowlists are native. The hook also constrains the main session;
  // use the union here because documented hook payloads do not identify the caller.
  const allTools = [...new Set([...contracts.values()].flatMap(c => c.tools))];
  const memberOnlyTools = allTools.filter(t => !contracts.get(owner.canonicalAgentId)!.tools.includes(t));
  if (memberOnlyTools.length) throw new Error(`Member tools exceed Owner tools (${memberOnlyTools.join(", ")}); hook caller identity cannot enforce this configuration.`);
  files["policies/crewbee.toml"] = `${policy.join("\n")}\n`;
  files["crewbee-boundary.json"] = json({ tools: allTools, targets: ownerTargets });
  files["hooks/hooks.json"] = json({ hooks: { BeforeTool: [{ matcher: ".*", hooks: [{ name: "crewbee-team-boundary", type: "command", command: 'node "${extensionPath}/hooks/boundary.cjs"', timeout: 5000 }] }] } });
  files[`commands/crewbee/${team.manifest.id}.toml`] = `description = ${JSON.stringify(`Run ${team.manifest.name} in this session`)}\nprompt = ${JSON.stringify(`Use the active CrewBee Team contract. Explain intended delegation and evidence, then complete this task: {{args}}`)}\n`;
  const digestTeam = { manifest: team.manifest, policy: team.policy, agents: team.agents };
  const report = { adapterVersion: ADAPTER_VERSION, hostVersion: GEMINI_BASELINE, teamId: team.manifest.id,
    teamVersion: team.manifest.version, owner: owner.canonicalAgentId, members: members.map(a => a.canonicalAgentId), warnings,
    sourceDigest: createHash("sha256").update(JSON.stringify(digestTeam)).digest("hex") };
  files["crewbee-projection.json"] = json(report);
  return { files, report };
}
