import type { QwenProjection } from "./index";
type Contract = QwenProjection["contract"];
/** Contract preparation only. The host executes these tools; this is not a runtime. */
export function prepareLaunch(contract: Contract, input: {
  caller: string; member: string; taskId: string; prompt: string;
}) {
  if (input.caller !== contract.leader) throw new Error("Only the owner may delegate");
  if (!contract.members.includes(input.member)) throw new Error("Unknown member");
  if (!input.taskId.trim() || !input.prompt.trim()) throw new Error("Task identity and context are required");
  return { tool: "agent", arguments: { name: input.member, subagent_type: input.member,
    description: `CrewBee task ${input.taskId}`, prompt: `Task: ${input.taskId}\n${input.prompt}`,
    ...(contract.readOnlyMembers.includes(input.member) ? { read_only: true } : {}) } };
}
export function prepareMessage(contract: Contract, from: string, to: string, message: string) {
  if (!contract.edges[from]?.includes(to)) throw new Error("Message route is outside Team policy");
  if (!message.trim() || message.length > 65536) throw new Error("Invalid message length");
  return { tool: "send_message", arguments: { to: to === contract.leader ? "team-lead" : to, message } };
}
