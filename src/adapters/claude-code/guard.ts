import type { ClaudePolicy } from "./index";

export interface HookInput {
  hook_event_name?: string;
  agent_type?: string;
  agent_id?: string;
  tool_name?: string;
  tool_input?: Record<string, unknown>;
}
/** No transcript access, state store, model call or permission auto-approval. */
export function evaluateHook(policy: ClaudePolicy, event: HookInput) {
  const decision = (permissionDecision: "deny" | "ask", permissionDecisionReason: string) => ({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision, permissionDecisionReason } });
  if (event.hook_event_name !== "PreToolUse") return {};
  const role = event.agent_type && Object.hasOwn(policy.roles, event.agent_type) ? policy.roles[event.agent_type] : undefined;
  // Hooks must coexist with unrelated sessions; missing identity is not guessed.
  if (!role) return {};
  if (!event.tool_name || !role.tools.includes(event.tool_name)) return decision("deny", "CrewBee: tool is outside this role's allowlist");
  if (event.tool_name === "Agent") {
    const input = event.tool_input ?? {};
    if (input.fork || input.team_name || input.name) return decision("deny", "CrewBee subagent mode forbids forks, named teammates and team_name; use a separately reviewed agent-teams binding");
    if (typeof input.subagent_type !== "string" || !role.delegates.includes(input.subagent_type)) return decision("deny", "CrewBee: delegation target is outside this role's Team bindings");
  }
  if (event.tool_name === "SendMessage" && policy.communication === "owner" && event.agent_type !== policy.leader && event.tool_input?.to !== "main") {
    return decision("deny", "CrewBee owner routing: members send to main");
  }
  if (role.ask.includes(event.tool_name)) return decision("ask", "CrewBee Team requires human approval");
  return {}; // Never emit allow: preserve host/user permission checks.
}
