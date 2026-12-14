import type { CopilotContract } from "./index";
export interface HookInput {
  toolName?: string; toolArgs?: unknown; agentId?: string; agentType?: string;
  sessionId?: string; parentAgentId?: string;
}
export type HookDecision = { permissionDecision?: "deny"; permissionDecisionReason?: string };
const deny = (reason: string): HookDecision => ({ permissionDecision: "deny", permissionDecisionReason: `CrewBee: ${reason}` });

/** Additional guard, not a replacement for host sandbox/permissions. Never auto-approves. */
export function evaluateCopilotTool(contract: CopilotContract, input: HookInput): HookDecision {
  const actorId = input.agentId ? input.agentType : contract.entryAgent;
  if (!actorId || !Object.hasOwn(contract.agents, actorId)) return deny("unknown caller; cannot verify Team permissions");
  const actor = contract.agents[actorId]!;
  if (!input.toolName || !actor.tools.includes(input.toolName)) return deny(`tool is outside ${actorId}'s explicit tool list`);
  if (input.toolName === "task") {
    let args = input.toolArgs;
    try { if (typeof args === "string") args = JSON.parse(args); }
    catch { return deny("malformed delegation arguments"); }
    const target = args && typeof args === "object" ? (args as Record<string, unknown>).agent_type : undefined;
    if (typeof target !== "string" || !actor.delegates.includes(target)) return deny("delegation target is outside the caller's Team allowlist");
  }
  if (input.toolName === "write_agent" && contract.communication !== "native-peer") return deny("peer communication is disabled");
  return {};
}
