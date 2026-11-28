import type { PluginContract } from "./index";

export interface HookEvent { hook_event_name?: string; tool_name?: string; tool_input?: Record<string, unknown> }
function deny(reason: string) {
  return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: `CrewBee: ${reason}` } };
}

/** No allow decision: successful validation must not bypass the host permission engine. */
export function evaluateCodeBuddyHook(contract: PluginContract, event: HookEvent): Record<string, unknown> {
  if (event.hook_event_name === "SessionStart") return { hookSpecificOutput: {
    hookEventName: "SessionStart", additionalContext: `CrewBee ${contract.teamId}@${contract.teamVersion}; source ${contract.sourceDigest}; Owner ${contract.leader}; mode ${contract.mode}. Native roles: ${Object.keys(contract.agents).join(", ")}. ${contract.limitations.join(" ")}`,
  } };
  if (event.hook_event_name !== "PreToolUse") return {};
  const tool = event.tool_name;
  const input = event.tool_input ?? {};
  if (["Workflow", "Skill", "SlashCommand"].includes(tool ?? "")) {
    // The sole packaged start skill may be invoked by the user/model as a normal Skill call.
    if (tool === "Skill" && input.skill === `${contract.pluginName}:start`) return {};
    return deny("Unbound workflow/skill could bypass this Team's delegation boundary.");
  }
  if (tool === "Agent" || tool === "Task") {
    if (input.resume) return deny("Resumed child identity is not verified; restart from a reviewed handoff instead.");
    if (input.mode && input.mode !== "default" && input.mode !== "plan") return deny("Permission escalation is not permitted.");
    if (input.fork) return deny("Fork would bypass the selected role contract.");
    const target = input.subagent_type;
    if (typeof target !== "string" || !contract.delegationTargets.includes(target)) return deny("Target is outside the Owner's declared Team collaboration targets.");
    if (contract.mode === "owner" && (input.team_name || input.name)) return deny("Owner mode uses background subagents, not named teammates.");
    if (contract.mode === "direct-preview") {
      const canonical = target.slice(contract.pluginName.length + 1);
      if (input.name !== canonical || typeof input.team_name !== "string" || !input.team_name) return deny("Teammate name must match its canonical role and include a team_name.");
    }
  }
  if (["TeamCreate", "TeamDelete", "SendMessage"].includes(tool ?? "") && contract.mode === "owner") return deny("Owner mode does not enable peer messaging or Team lifecycle tools.");
  if (tool === "SendMessage") {
    if (input.type === "broadcast") return deny("Broadcast is not part of this preview's directed communication policy.");
    if (!["message", "shutdown_request", "shutdown_response", "plan_approval_response"].includes(String(input.type))) return deny("Unknown message type.");
    if (input.type === "shutdown_response") return {}; // Native response routes by request_id, not a recipient.
    const recipients = Object.keys(contract.agents).map((id) => id.slice(contract.pluginName.length + 1));
    if (input.recipient !== "team-lead" && !recipients.includes(String(input.recipient))) return deny("Message recipient is outside this Team.");
  }
  return {};
}
