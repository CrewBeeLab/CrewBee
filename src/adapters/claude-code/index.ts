import { createHash } from "node:crypto";
import { lstatSync, readdirSync } from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import type { AgentTeamDefinition } from "../../core";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { createTeamLibraryProjection } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const adapterVersion = "0.1.0-preview.2";
export const documentedHostFloor = "2.1.319";
export interface ClaudeOptions {
  communication?: "owner" | "native-direct";
  model?: string;
}
export interface RolePolicy {
  tools: string[];
  ask: string[];
  delegates: string[];
}
export interface ClaudePolicy {
  schemaVersion: 1;
  pluginName: string;
  leader: string;
  communication: "owner" | "native-direct";
  roles: Record<string, RolePolicy>;
}
const toolMap: Record<string, string> = {
  read: "Read", glob: "Glob", grep: "Grep", edit: "Edit", write: "Write",
  bash: "Bash", webfetch: "WebFetch", websearch: "WebSearch", task: "Agent",
  delegate_cancel: "TaskStop", todowrite: "TodoWrite", skill: "Skill",
};
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

/** Explicit source only: never scan another host's user configuration. */
export function loadClaudeTeam(directory: string): AgentTeamDefinition {
  // Only consume regular source files, not links to assets outside the chosen Team.
  for (const name of readdirSync(directory).filter(name => name === "team.manifest.yaml" || name === "team.policy.yaml" || name.endsWith(".agent.md"))) {
    if (!lstatSync(path.join(directory, name)).isFile()) throw new Error(`Team source must be a regular file, not a symlink or directory: ${name}`);
  }
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true });
  if (loaded.issues.length || !loaded.team.policy) {
    throw new Error(`Incomplete Team: ${loaded.issues.map(i => i.message).join("; ") || "missing policy"}`);
  }
  return { ...loaded.team, policy: loaded.team.policy };
}

export function projectClaudePlugin(source: AgentTeamDefinition, options: ClaudeOptions = {}) {
  if (options.communication && !["owner", "native-direct"].includes(options.communication)) throw new Error("Invalid communication mode");
  if (options.model && !/^(inherit|sonnet|opus|haiku|fable|claude-[a-z0-9.-]+)$/.test(options.model)) throw new Error("Unsupported Claude model");
  if (!slug.test(source.manifest.id)) throw new Error("Team id must be a lowercase safe slug");
  const normalized = normalizeTeamAgentIds({ team: source, usedCanonicalIds: new Set() });
  if (!normalized.team) throw new Error(normalized.issues.map(i => i.message).join("; "));
  const team = normalized.team;
  const issues = validateTeamDefinition(team);
  if (issues.some(i => i.level === "error")) throw new Error(issues.map(i => i.message).join("; "));
  if ((Object.keys(team.manifest.agentRuntime ?? {}).length || team.modelConfigOverride) && !options.model) {
    throw new Error("Source has host-specific model configuration; select an explicit Claude model or inherit");
  }
  const pluginName = `crewbee-${team.manifest.id}`;
  const scoped = (id: string) => `${pluginName}:${id}`;
  const policy: ClaudePolicy = { schemaVersion: 1, pluginName, leader: scoped(team.manifest.leader.agentRef), communication: options.communication ?? "owner", roles: {} };
  const files: Record<string, string> = {};
  const diagnostics = issues.map(i => i.message);
  if (team.manifest.agentRuntime || team.modelConfigOverride) diagnostics.push("Explicit Claude model override replaces source provider/model/options/fallback settings.");
  const allIds = new Set(team.agents.map(a => a.metadata.id));
  for (const agent of createTeamLibraryProjection({ version: "claude-v1", teams: [team] }).agents) {
    const a = agent.sourceAgent;
    if (!slug.test(a.metadata.id) || a.metadata.id.length > 200) throw new Error("Unsafe Agent id");
    const runtime = a.runtimeConfig;
    for (const key of ["skills", "memory", "hooks", "instructions", "mcpServers"] as const) {
      if (runtime[key]?.length) throw new Error(`${a.metadata.id}: ${key} needs an explicit native asset binding; projection refused`);
    }
    const mapped = (name: string) => {
      if (!Object.hasOwn(toolMap, name)) throw new Error(`${a.metadata.id}: unsupported tool/permission '${name}'`);
      return toolMap[name];
    };
    const tools = new Set(runtime.requestedTools.map(mapped));
    const ask = new Set<string>();
    const denied = new Set<string>();
    for (const rule of runtime.permission) {
      if (rule.pattern !== "*") throw new Error(`${a.metadata.id}: patterned permission cannot be translated safely`);
      const name = mapped(rule.permission);
      if (rule.action === "deny") denied.add(name);
      else if (rule.action === "ask") ask.add(name);
      else if (rule.action !== "allow") throw new Error("Invalid permission action");
    }
    for (const name of denied) { tools.delete(name); ask.delete(name); }
    const bindings = [...a.collaboration.defaultConsults, ...a.collaboration.defaultHandoffs];
    if (bindings.some(b => typeof b !== "string" && (b.runtimeConfig || b.outputContract))) throw new Error("Per-binding runtime/output overrides require integration support");
    const targets = [...new Set(bindings.map(b => typeof b === "string" ? b : b.agentRef))];
    if (targets.some(id => !allIds.has(id))) throw new Error(`${a.metadata.id}: unknown collaboration target`);
    const delegates = tools.has("Agent") ? targets.map(scoped) : [];
    if (!delegates.length) tools.delete("Agent");
    // This is a communication capability supplied explicitly by the adapter mode.
    tools.add("SendMessage");
    const role: RolePolicy = { tools: [...tools], ask: [...ask], delegates };
    policy.roles[scoped(a.metadata.id)] = role;
    const teamText = renderNormalizedPromptDocument(buildTeamPromptDocument({ id: team.manifest.id, name: team.manifest.name, promptProjection: team.policy.promptProjection }, team.policy));
    const scopeBinding = (binding: typeof bindings[number]) => typeof binding === "string" ? scoped(binding) : { ...binding, agentRef: scoped(binding.agentRef) };
    const agentText = renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(a, { collaborationValue: {
      defaultConsults: a.collaboration.defaultConsults.map(scopeBinding),
      defaultHandoffs: a.collaboration.defaultHandoffs.map(scopeBinding),
      targets: targets.map(scoped), delegation: delegates,
    } }));
    const protocol = [
      `Identity: ${scoped(a.metadata.id)}. Team: ${team.manifest.id}@${team.manifest.version}. Formal Owner: ${policy.leader}.`,
      `Mission: ${team.manifest.mission.objective} Workflow: ${team.manifest.workflow.stages.join(" -> ")}.`,
      `Team scope: ${JSON.stringify(team.manifest.scope)}. Member guidance: ${JSON.stringify(team.manifest.members)}.`,
      `Success: ${team.manifest.mission.successDefinition.join("; ")}`,
      `Allowed delegation targets: ${delegates.join(", ") || "none"}. Collaboration targets: ${targets.map(scoped).join(", ") || "none"}.`,
      delegates.length ? "Use native Agent with an exact scoped subagent_type. For independent work launch eligible independent tasks with run_in_background=true before waiting. Record returned agent IDs; never invent completion." : "This role cannot spawn other agents. Return blockers to Owner; do not simulate other roles.",
      "In ordinary subagent mode omit name and team_name; never enable experimental agent teams implicitly. Do not fork to bypass role definitions. Include task ID, scope, read/write ownership, evidence paths and expected result in every handoff.",
      policy.communication === "owner" ? "Members send progress/results to main with SendMessage; Owner relays dependencies and resumes workers by the returned agent ID. Do not message siblings directly." : "Native direct messages are allowed only to existing peers named in this role's collaboration targets. Discover real IDs from native results/roster, copy decisions to Owner, and fall back to Owner when no verified target is known. Routing is a prompt policy, not an enforced recipient ACL.",
      "Wait for native completion notifications. Failed/cancelled/partial work is not done. Request independent review of immutable paths/revision and actual checks before final closure. A review verdict alone is not proof that checks ran.",
      "Users observe and interrupt via /tasks. TaskStop only stops native tasks; it does not roll back files. User-cancelled tasks must not be silently restarted. No agent message is user approval.",
      "Tool allow rules do not grant permission beyond host settings. Team workflow, evidence quality and reviewer independence remain instructions requiring human verification.",
    ].join("\n\n");
    files[`agents/${a.metadata.id}.md`] = `---\n${stringify({ name: a.metadata.id, description: agent.description, tools: role.tools, model: options.model ?? "inherit" })}---\n\n## Native collaboration\n\n${protocol}\n\n## Team Contract\n\n${teamText}\n\n## Agent Contract\n\n${agentText}\n`;
  }
  files[".claude-plugin/plugin.json"] = JSON.stringify({ name: pluginName, version: adapterVersion, description: `CrewBee native Claude Code projection for ${team.manifest.name}` }, null, 2) + "\n";
  files["crewbee-policy.json"] = JSON.stringify(policy, null, 2) + "\n";
  files["hooks/hooks.json"] = JSON.stringify({ hooks: { PreToolUse: [{ matcher: ".*", hooks: [{ type: "command", command: 'node "${CLAUDE_PLUGIN_ROOT}/scripts/guard.mjs"', timeout: 10 }] }] } }, null, 2) + "\n";
  files["crewbee-projection.json"] = JSON.stringify({ schemaVersion: 1, adapterVersion, documentedHostFloor, realHostVerified: false, teamId: team.manifest.id, teamVersion: team.manifest.version, sourceDigest: hash(JSON.stringify(source)), options, leader: policy.leader, diagnostics, enforcement: { nativeToolAllowlist: true, hookDelegationGuard: "requires active hooks and scoped agent_type", messageRecipientAcl: false, semanticCompletionGate: false } }, null, 2) + "\n";
  return { files, policy, diagnostics };
}
