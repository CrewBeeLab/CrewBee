import { createHash } from "node:crypto";
import type { AgentTeamDefinition, TeamLibrary } from "../../core";
import { loadDefaultTeamLibrary } from "../../agent-teams/library";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export interface CodexDiagnostic {
  code: string;
  level: "warning" | "error";
  agentId?: string;
  message: string;
}

export interface CodexProjection {
  schemaVersion: 1;
  adapterVersion: string;
  teamId: string;
  teamVersion: string;
  sourceDigest: string;
  mode: "strict" | "guidance";
  leaderId: string;
  skillName: string;
  agentIds: string[];
  diagnostics: CodexDiagnostic[];
  files: Record<string, string>;
}

export const CODEX_ADAPTER_VERSION = "0.1.0-preview.3";
export const CODEX_BASELINE = "0.146.0";
export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

/** TOML basic strings share JSON's escapes except JSON's unsupported escaped slash. */
export function tomlString(value: string): string {
  return JSON.stringify(value).replace(/[\u007f-\u009f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

function safeId(value: string): string {
  if (!/^[a-z][a-z0-9-]{0,49}$/.test(value)) throw new Error(`Unsafe or overlong Codex asset id: ${value}`);
  return value;
}

/** Explicit roots avoid the shared loader's OpenCode-specific default config location. */
export function loadCodexLibrary(globalConfigRoot: string, projectWorktree: string): TeamLibrary {
  return loadDefaultTeamLibrary({ globalConfigRoot, projectWorktree, strictBody: true });
}

export function projectCodexTeam(team: AgentTeamDefinition, options: {
  mode?: "strict" | "guidance";
  requireEnforcedDelegation?: boolean;
} = {}): CodexProjection {
  const mode = options.mode ?? "strict";
  if (mode !== "strict" && mode !== "guidance") throw new Error("Unknown projection mode");
  const invalid = validateTeamDefinition(team).filter((issue) => issue.level === "error");
  if (invalid.length) throw new Error(invalid.map((issue) => issue.message).join("\n"));
  const teamId = safeId(team.manifest.id);
  const skillName = `crewbee-${teamId}`;
  const projected = createProjectedTeam(team);
  const ids = new Map(projected.agents.map((agent) => [agent.sourceAgent.metadata.id, safeId(agent.canonicalAgentId)]));
  if (new Set(ids.values()).size !== projected.agents.length) throw new Error("Duplicate Codex agent ids");
  const leaderId = ids.get(team.manifest.leader.agentRef)!;
  const diagnostics: CodexDiagnostic[] = [];
  const gap = (code: string, message: string, agentId?: string): void => {
    diagnostics.push({ code, message, agentId, level: mode === "strict" ? "error" : "warning" });
  };
  if (options.requireEnforcedDelegation) {
    // This cannot be waived by guidance mode: the caller specifically requires enforcement.
    diagnostics.push({ code: "delegation-enforcement-unavailable", level: "error", message: "Codex native role discovery does not enforce the Team's delegation graph." });
  }
  diagnostics.push({ code: "native-runtime-not-certified", level: "warning", message: "Native parallel execution and member messaging require a real host acceptance run; this artifact is not that evidence." });
  diagnostics.push({ code: "normalized-source-not-lossless", level: "warning", message: "team.json is a normalized projection, not a source backup. The shared parser can omit unknown nested fields and comments. Keep original YAML/Markdown authoritative; do not use this snapshot for source editing or round-trip upgrades." });
  diagnostics.push({ code: "delegation-is-guidance", level: "warning", message: "Team collaboration edges are instructions, not a host-enforced allowlist. Member direct messaging remains capability-dependent." });
  const files: Record<string, string> = {};
  const contracts = new Map<string, string>();
  for (const item of projected.agents) {
    const agent = item.sourceAgent;
    const id = ids.get(agent.metadata.id)!;
    const runtime = agent.runtimeConfig;
    if (runtime.permission.length) gap("permission-rules-unmapped", "Per-tool/path allow, deny and ask rules cannot be represented by standalone Codex agents. Parent sandbox/approvals remain authoritative; no separate read-only sandbox is created.", id);
    if (runtime.requestedTools.length) gap("tool-set-unmapped", `Tool requirements are not registered or restricted by this adapter: ${runtime.requestedTools.join(", ")}`, id);
    if (runtime.skills?.length || runtime.mcpServers?.length || runtime.memory || runtime.hooks || runtime.instructions?.length) {
      gap("runtime-dependencies-unmapped", "Skills, MCP, memory, hooks and instruction references must be configured and checked on the parent; they are not installed by this artifact.", id);
    }
    if (team.manifest.agentRuntime?.[agent.metadata.id] || team.manifest.agentRuntime?.["$default"] || team.modelConfigOverride) {
      gap("model-binding-unmapped", "Host-specific model presets/providers/fallbacks are preserved in the source snapshot but not translated. Native role settings, explicit spawn options and parent subagent defaults may override inheritance.", id);
    }
    const resolve = (binding: typeof agent.collaboration.defaultConsults[number]) => {
      const ref = typeof binding === "string" ? binding : binding.agentRef;
      const target = ids.get(ref);
      if (!target) throw new Error(`Unknown collaboration target ${ref} from ${id}`);
      if (typeof binding !== "string" && (binding.runtimeConfig || binding.outputContract)) gap("binding-overrides-unmapped", "Per-delegation runtime/output overrides are not applied by native role files.", id);
      return { id: target, ...(team.manifest.members[ref] ?? {}), ...(typeof binding === "string" ? {} : { description: binding.description }) };
    };
    const collaboration = {
      defaultConsults: agent.collaboration.defaultConsults.map(resolve),
      defaultHandoffs: agent.collaboration.defaultHandoffs.map(resolve),
      transport: "Use the native collaboration tools actually exposed by this Codex client; do not call CrewBee OpenCode task/delegate_* tools or desktop chat-management APIs.",
      boundary: "Only delegate to the listed canonical Team ids. This is behavioral guidance, not an enforced permission boundary.",
      communication: "Owner routes messages by default. Direct member messages require both an allowed Team relationship and a native tool that can address that peer. If unavailable, return the message to Owner; never simulate delivery.",
    };
    const contract = [
      `# CrewBee ${teamId} / ${id}`,
      "## Team mission and workflow\n" + JSON.stringify({ mission: team.manifest.mission, scope: team.manifest.scope, workflow: team.manifest.workflow, governance: team.manifest.governance }, null, 2),
      "## Team Contract\n" + renderNormalizedPromptDocument(buildTeamPromptDocument(team.manifest, team.policy)),
      "## Agent Contract\n" + renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(agent, { collaborationValue: collaboration })),
      "## Native execution boundaries\nSubagents inherit parent sandbox, approval, provider and MCP. A request for read-only behavior does not establish a read-only sandbox. Missing required tools or restrictions must be reported before dependent work. Retain the native thread id, assigned task, work scope, validation evidence and result status. Report cancellation/failure honestly; do not label a stopped task complete.",
      "## Original runtime requirements (not enforced by this projection)\n" + JSON.stringify(runtime, null, 2),
    ].join("\n\n");
    contracts.set(id, contract);
    files[`.codex/agents/${id}.toml`] = [
      `name = ${tomlString(id)}`,
      `description = ${tomlString(item.description)}`,
      `developer_instructions = ${tomlString(contract)}`,
      "",
    ].join("\n");
  }
  const source = JSON.stringify({ ...team, documentation: undefined }, null, 2) + "\n";
  const sourceDigest = sha256(source);
  const skillRoot = `.agents/skills/${skillName}`;
  files[`${skillRoot}/references/leader.md`] = contracts.get(leaderId)! + "\n";
  files[`${skillRoot}/references/team.json`] = source;
  files[`${skillRoot}/SKILL.md`] = `---\nname: ${skillName}\ndescription: ${JSON.stringify(`Explicitly delegate work within ${team.manifest.name} using named native project members and review their evidence.`)}\n---\n\nRead [Leader contract](references/leader.md) and [capability report](references/projection.json) before starting. Read [normalized Team snapshot](references/team.json) when checking member relationships or custom settings.\n\nThe current main chat takes the ${leaderId} role; do not create a child merely to impersonate the Leader. Preserve existing higher-priority instructions. Team version: ${team.manifest.version}; normalized source SHA-256: ${sourceDigest}.\n\nDelegate only when explicitly requested by the user for this Team. Read the permitted consult and handoff edges from the Leader contract. The following are installed-role candidates, not a delegation allowlist. For tasks requiring collaboration, use only the permitted subset as actual native subagents: ${[...ids.values()].filter(id => id !== leaderId).join(", ")}. Pass the exact role name as agent_type when the native spawn tool exposes it. A task_name is only a routing label. If you cannot select a named role or cannot confirm the intended project, stop the affected delegation. Never pass a task label as proof of role selection. Delegate independent work in parallel when justified by the task and this Team's collaboration edges. Do not substitute built-in roles if a custom role is unavailable: report the missing installation. Simple work stays in the main chat.\n\nAt dispatch record task id, native thread id or actual returned task path, role, allowed scope, input references and acceptance checks. Pass focused context and artifact paths; do not assume children received the full parent conversation. Route results and questions through Owner unless both Team policy and native peer-addressing capability allow direct messages. Send targeted follow-ups using the client's actual native tools, then wait for completion. Check the active tool descriptions. In Codex multi-agent v2, send_message queues context without waking an idle agent. Use followup_task for a new turn on a non-root agent when available and wait for the reply.\n\nFor independent review, choose a permitted Reviewer other than the implementer and pass the actual diff, checks and unresolved risks. Distinguish review completion from validation success. If the Team lacks an independent Reviewer, report the gap. On user intervention, steer or stop the relevant native thread. Resume an existing thread when supported; otherwise create a bounded retry with prior evidence and report its new id. Never claim cancellation rolled back files.\n\nGuidance-mode capability gaps are not enforced. Before operations depending on an unmapped restriction, resolve them with the user or keep that work blocked. In particular, a writable parent does not give Reviewer an isolated read-only sandbox. Never claim exported files, mock messages or a configuration probe prove real parallel execution.\n`;
  const projection: CodexProjection = {
    schemaVersion: 1, adapterVersion: CODEX_ADAPTER_VERSION, teamId,
    teamVersion: team.manifest.version, sourceDigest, mode, leaderId, skillName,
    agentIds: [...ids.values()], diagnostics, files,
  };
  files[`${skillRoot}/references/projection.json`] = JSON.stringify({ ...projection, files: undefined }, null, 2) + "\n";
  return projection;
}
