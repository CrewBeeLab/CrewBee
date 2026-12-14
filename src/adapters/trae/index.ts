import { createHash } from "node:crypto";
import { stringify } from "yaml";
import type { AgentTeamDefinition, TeamLibrary } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { validateTeamLibrary } from "../../agent-teams/validation";
import { createTeamLibraryProjection } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const TRAE_ADAPTER_VERSION = "0.1.0";
export const traeCapabilities = {
  level: "native-asset-candidate",
  evidenceDate: "2026-11-28",
  profile: "trae-cn-desktop-subagents",
  nativeAssetLoading: "documented-not-host-tested",
  independentContext: "documented-not-host-tested",
  parallelExecution: "unverified",
  memberMessaging: "unavailable-to-adapter",
  sessionControl: "unavailable-to-adapter",
  owner: "built-in-Agent",
  runtimeVerified: false,
} as const;

export type TraeRegion = "cn" | "international";
export interface TraeDiagnostic { code: string; severity: "warning" | "error"; agent?: string; message: string }
export interface TraeExportOptions {
  region: TraeRegion;
  /** Preview never places files under a native auto-load directory. */
  mode?: "preview" | "native";
  /** Native assets still need explicit acceptance of prompt-only Owner policy. */
  acknowledgeOwnerPolicy?: boolean;
  requireCapabilities?: Array<"parallelExecution" | "memberMessaging" | "sessionControl">;
}
export interface TraeExport {
  files: Record<string, string>;
  diagnostics: TraeDiagnostic[];
  manifest: {
    adapterVersion: string;
    region: TraeRegion;
    mode: "preview" | "native";
    teamId: string;
    teamVersion: string;
    sourceDigest: string;
    runtimeVerified: false;
    members: Array<{ sourceId: string; canonicalAgentId: string; hostName: string; file: string }>;
  };
}

const toolMap: Record<string, string[]> = {
  read: ["Read"], glob: ["Glob"], grep: ["Grep"], bash: ["Bash"],
  edit: ["Edit"], write: ["Write"], webfetch: ["WebFetch"], websearch: ["WebSearch"],
  todowrite: ["TodoWrite"], lsp: ["LSP"],
};
const nativeTools = new Set(Object.values(toolMap).flat());
function mapTool(value: string): string[] | undefined {
  return nativeTools.has(value) ? [value] : toolMap[value];
}
function hash(text: string): string { return createHash("sha256").update(text).digest("hex"); }
function hostName(team: string, agent: string): string {
  const stem = `cb-${team}-${agent}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
  return `${stem.slice(0, 39).replace(/-+$/, "")}-${hash(JSON.stringify([team, agent])).slice(0, 10)}`;
}

/** Explicit directory input avoids the OpenCode-specific global config/ensure path. */
export function loadTraeTeam(directory: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true });
  if (loaded.issues.some((issue) => issue.level === "error")) {
    throw new Error(`Team load rejected: ${loaded.issues.map((issue) => issue.message).join("; ")}`);
  }
  if (!loaded.team.policy) throw new Error("Team policy is required.");
  return { ...loaded.team, policy: loaded.team.policy };
}

/** Pure projection; does not install, start models, or write host configuration. */
export function createTraeExport(team: AgentTeamDefinition, options: TraeExportOptions): TraeExport {
  if (!["cn", "international"].includes(options.region)) throw new Error("Unknown TRAE region.");
  const mode = options.mode ?? "preview";
  if (!["preview", "native"].includes(mode)) throw new Error("Unknown export mode.");
  const library: TeamLibrary = { version: "1", teams: [team] };
  const validation = validateTeamLibrary(library);
  const invalid = validation.filter((issue) => issue.level === "error" || ["team_member_missing", "agent_collaboration_target_unknown"].includes(issue.code ?? ""));
  if (invalid.length) throw new Error(`Invalid Team: ${invalid.map((issue) => issue.message).join("; ")}`);
  const projected = createTeamLibraryProjection(library).agents;
  const ids = projected.map((agent) => agent.canonicalAgentId);
  if (new Set(ids).size !== ids.length || new Set(team.agents.map((a) => a.metadata.id)).size !== team.agents.length) throw new Error("Duplicate agent IDs.");
  const diagnostics: TraeDiagnostic[] = [];
  const issue = (code: string, message: string, agent?: string, severity: "error" | "warning" = "error") =>
    diagnostics.push({ code, severity, ...(agent ? { agent } : {}), message });
  if (options.region !== "cn") issue("region-schema-unverified", "International file schema not independently verified; CN native output cannot be used as a compatibility claim.");
  for (const capability of options.requireCapabilities ?? []) {
    issue("runtime-capability-unavailable", `Cannot guarantee ${capability}.`);
  }
  if (!options.acknowledgeOwnerPolicy) issue("owner-policy-ack-required", "Native Agent hosts the Leader contract as user-supplied context. Owner permissions, routing and review gates are prompt-only; explicit acknowledgement required.");
  issue("runtime-unverified", "Native loading and concurrent execution require real-host acceptance; export success is not runtime success.", undefined, "warning");
  const files: Record<string, string> = {};
  const members: TraeExport["manifest"]["members"] = [];
  const names = new Map(projected.map((a) => [a.sourceAgent.metadata.id, a.roleKind === "leader" ? "built-in-Agent" : hostName(team.manifest.id, a.canonicalAgentId)]));
  const teamText = renderNormalizedPromptDocument(buildTeamPromptDocument(
    { id: team.manifest.id, name: team.manifest.name, promptProjection: team.manifest.promptProjection }, team.policy,
  ));
  let leaderText = "";
  for (const agent of projected) {
    const source = agent.sourceAgent;
    const id = agent.canonicalAgentId;
    const runtime = source.runtimeConfig;
    const mapped = new Set<string>();
    let permissionGap = false;
    for (const tool of runtime.requestedTools) {
      const native = mapTool(tool);
      if (native) native.forEach((item) => mapped.add(item));
      else issue("unsupported-tool", `No verified tool mapping for ${tool}.`, id);
    }
    for (const rule of runtime.permission) {
      const native = rule.permission === "*" ? [...mapped] : mapTool(rule.permission);
      if (rule.pattern !== "*" || !["allow", "deny"].includes(rule.action) || !native) {
        issue("unsupported-permission", `Cannot preserve permission ${JSON.stringify(rule)}.`, id);
        permissionGap = true;
      } else if (rule.action === "deny") native.forEach((item) => mapped.delete(item));
    }
    if (permissionGap) mapped.clear(); // Preview must not silently broaden an unresolved restriction.
    for (const key of ["skills", "memory", "hooks", "instructions", "mcpServers"] as const) {
      const value = runtime[key];
      if (Array.isArray(value) ? value.length : Boolean(value)) issue("unsupported-runtime-field", `No verified binding for runtimeConfig.${key}; preserved in source snapshot.`, id);
    }
    if (Object.keys(team.manifest.agentRuntime ?? {}).length || team.modelConfigOverride) {
      issue("unsupported-model-policy", "Model/provider/fallback policy cannot be translated; native model inheritance is not equivalent.", id);
    }
    if (source.executionPolicy) issue("unsupported-execution-policy", "Legacy executionPolicy is not rendered by the shared normalizer; preserved in snapshot, native export refused.", id);
    const edges = [...source.collaboration.defaultConsults, ...source.collaboration.defaultHandoffs];
    if (agent.roleKind !== "leader" && edges.length) issue("member-delegation-unavailable", "Only native Agent may invoke Subagents; member consultation/handoff requires Owner relay and cannot preserve direct edges.", id);
    if (edges.some((edge) => typeof edge !== "string" && (edge.runtimeConfig || edge.outputContract))) {
      issue("binding-overrides-unavailable", "Per-delegation runtime/output overrides need host runtime support.", id);
    }
    const route = (bindings: typeof edges) => bindings.map((binding) => {
      const ref = typeof binding === "string" ? binding : binding.agentRef;
      return { source_id: ref, host_name: names.get(ref), description: typeof binding === "string" ? undefined : binding.description, responsibility: team.manifest.members[ref]?.responsibility,
        when: team.manifest.members[ref]?.delegateWhen, delegate_mode: team.manifest.members[ref]?.delegateMode };
    });
    const prompt = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(source, {
      collaborationValue: {
        defaultConsults: route(source.collaboration.defaultConsults),
        defaultHandoffs: route(source.collaboration.defaultHandoffs),
        transport: "Return requests/results to built-in Agent. No direct member messaging or nested delegation is provided.",
      },
    }));
    const body = `# CrewBee ${team.manifest.id} / ${id}\n\n## Host boundary\n\nOnly built-in Agent can dispatch. Never claim that a prompt creates sessions, permission enforcement, parallelism or message delivery. Return evidence and blockers to the caller.\n\n## Team Contract\n\n${teamText}\n\n## Agent Contract\n\n${prompt}\n`;
    if (agent.roleKind === "leader") { leaderText = body; continue; }
    const name = names.get(source.metadata.id)!;
    const file = `${mode === "native" ? ".trae/agents" : "preview/agents"}/${name}.md`;
    const description = team.manifest.members[source.metadata.id]?.delegateWhen || agent.description;
    if (!description.trim()) throw new Error(`Missing invocation description for ${id}.`);
    files[file] = `---\n${stringify({ name, description, tools: [...mapped].join(", ") })}---\n\n${body}`;
    members.push({ sourceId: source.metadata.id, canonicalAgentId: id, hostName: name, file });
  }
  if (mode === "native" && diagnostics.some((item) => item.severity === "error")) {
    throw new Error(`Native export refused:\n${diagnostics.filter((item) => item.severity === "error").map((item) => `${item.code}${item.agent ? ` [${item.agent}]` : ""}: ${item.message}`).join("\n")}`);
  }
  // Exclude local documentation paths from the portable snapshot and provenance digest.
  const snapshot = { manifest: team.manifest, policy: team.policy, agents: team.agents, modelConfigOverride: team.modelConfigOverride };
  const serialized = JSON.stringify(snapshot, null, 2) + "\n";
  const manifest: TraeExport["manifest"] = {
    adapterVersion: TRAE_ADAPTER_VERSION, region: options.region, mode,
    teamId: team.manifest.id, teamVersion: team.manifest.version, sourceDigest: hash(serialized), runtimeVerified: false, members,
  };
  files["team.snapshot.json"] = serialized;
  files["start.md"] = `# Start in built-in Agent\n\n${mode === "preview" ? "PREVIEW ONLY: do not install these candidates. Resolve capability-report.json errors first.\n\n" : "Native asset candidate; host acceptance still required.\n\n"}Select built-in Agent, attach this file, and provide the task. The host owns dispatch; the following is a prompt contract, not a permission policy.\n\n${leaderText}\n## Team mission / scope / workflow\n\n${JSON.stringify({ mission: team.manifest.mission, scope: team.manifest.scope, workflow: team.manifest.workflow, leader: team.manifest.leader, members: team.manifest.members }, null, 2)}\n\n## Member identities\n\n${members.map((m) => `- ${m.canonicalAgentId}: ${m.hostName}`).join("\n")}\n\nFor each assignment provide task ID, scope, context, allowed changes and acceptance evidence. Return results to the Owner. Ask for independent review before completion. If concurrency or review cannot be observed, report it as unverified.\n`;
  files["capability-report.json"] = JSON.stringify({ ...traeCapabilities, region: options.region, diagnostics }, null, 2) + "\n";
  files["manifest.json"] = JSON.stringify(manifest, null, 2) + "\n";
  files["checksums.json"] = JSON.stringify(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, hash(text)])), null, 2) + "\n";
  return { files, diagnostics, manifest };
}
