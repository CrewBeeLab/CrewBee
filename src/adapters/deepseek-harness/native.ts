import { CONTROL_TOOLS, type Role, type TeamPlan } from "./projection";

// Deliberately narrow structural port, pinned against official source; not an SDK type-compatibility claim.
export interface Agent { session: { id: string } }
export interface Activation {
  childId: string; name: string;
  result: Promise<{ stopReason: string; output: unknown[] }>;
  dispose(): Promise<void>;
}
export interface NativeHost {
  presetFor(agent: Agent): string | null;
  presetForId(id: string, signal: AbortSignal): Promise<string | null>;
  subagents: {
    getProvider(name: string): { capabilities: { agentPreset: boolean; depthLimit: boolean }; inheritsParentContext: boolean; prepareContinuable?: unknown } | undefined;
    startActivation(spec: { provider: string; parent: Agent; prompt: { type: "text"; text: string }[]; label: string; agentPreset: string; signal: AbortSignal; delivery: "parent"; maxDepth: number }): Promise<Activation>;
    sendMessage(sender: Agent, id: string, content: { type: "text"; text: string }[], options: { signal: AbortSignal }): Promise<string>;
    rootOf(agent: Agent): Agent;
    listDescendants(id: string, signal?: AbortSignal): Promise<{ id: string; [key: string]: unknown }[]>;
    interrupt(id: string, authority: { kind: "ancestor"; agent: Agent }): void;
  };
}

/** Policy over native calls only. The host owns sessions, scheduling, inboxes and persistence. */
export function createController(host: NativeHost, plan: TeamPlan, roleId: string) {
  const role = plan.roles.find((entry) => entry.id === roleId);
  if (!role) throw new Error("Unknown configured role.");
  const lifecycle = new AbortController();
  const pending = new Set<Promise<Activation>>();
  const active = new Set<Activation>();
  const cleanupFailures: unknown[] = [];
  const bound = (agent?: Agent): Agent => {
    if (!agent || host.presetFor(agent) !== role.preset) throw new Error("UNBOUND_CALLER: exact native preset required.");
    if (lifecycle.signal.aborted) throw new Error("PLUGIN_DISPOSED");
    return agent;
  };
  const signalFor = (signal: AbortSignal) => AbortSignal.any([signal, lifecycle.signal]);
  const targetRole = async (sender: Agent, id: string, signal: AbortSignal): Promise<Role> => {
    const root = host.subagents.rootOf(sender);
    const descendants = await host.subagents.listDescendants(root.session.id, signal);
    if (id !== root.session.id && !descendants.some((entry) => entry.id === id)) throw new Error("TARGET_OUTSIDE_TREE");
    const preset = id === sender.session.id ? host.presetFor(sender) : await host.presetForId(id, signal);
    const target = plan.roles.find((entry) => entry.preset === preset);
    if (!target) throw new Error("TARGET_OUTSIDE_TEAM_REVISION");
    return target;
  };
  return {
    role,
    guard(name: string, agent?: Agent): string | undefined {
      try { bound(agent); } catch { return "CrewBee caller is not bound to this Team preset."; }
      return [...role.tools, ...CONTROL_TOOLS].includes(name) ? undefined : `CrewBee denies unprojected tool: ${name}`;
    },
    async delegate(agent: Agent | undefined, targetId: string, task: string, signal: AbortSignal) {
      const parent = bound(agent);
      if (!task.trim()) throw new Error("EMPTY_TASK");
      if (!role.targets.includes(targetId) || targetId === role.id) throw new Error("DELEGATION_DENIED");
      const target = plan.roles.find((entry) => entry.id === targetId);
      if (!target) throw new Error("UNKNOWN_ROLE");
      const provider = host.subagents.getProvider("spawn");
      if (!provider?.capabilities.agentPreset || !provider.capabilities.depthLimit || provider.inheritsParentContext || !provider.prepareContinuable) {
        throw new Error("UNSUPPORTED_PROVIDER: fresh continuable spawn with preset/depth support required.");
      }
      const signalCombined = signalFor(signal);
      signalCombined.throwIfAborted();
      const promise = host.subagents.startActivation({ provider: "spawn", parent, agentPreset: target.preset,
        label: target.id, prompt: [{ type: "text", text: task }], signal: signalCombined, delivery: "parent", maxDepth: 3 });
      pending.add(promise);
      try {
        const activation = await promise;
        if (lifecycle.signal.aborted) {
          try { await activation.dispose(); } catch (error) { cleanupFailures.push(error); }
          throw new Error("PLUGIN_DISPOSED");
        }
        active.add(activation);
        // Native parent delivery owns the result; observe rejection to avoid unhandled promises.
        void activation.result.then(() => active.delete(activation), () => active.delete(activation));
        return { sessionId: activation.childId, name: activation.name, role: target.id, teamDigest: plan.digest };
      } finally { pending.delete(promise); }
    },
    async message(agent: Agent | undefined, id: string, text: string, signal: AbortSignal) {
      const sender = bound(agent);
      if (!text.trim()) throw new Error("EMPTY_MESSAGE");
      const combined = signalFor(signal);
      const target = await targetRole(sender, id, combined);
      if (id === sender.session.id) throw new Error("SELF_MESSAGE_DENIED");
      const leaderRoute = role.id === plan.leader || target.id === plan.leader;
      if (!leaderRoute && (plan.communication !== "direct" || !role.targets.includes(target.id))) throw new Error("MESSAGE_ROUTE_DENIED");
      return { messageId: await host.subagents.sendMessage(sender, id, [{ type: "text", text }], { signal: combined }) };
    },
    async list(agent: Agent | undefined, signal: AbortSignal) {
      const caller = bound(agent);
      const root = host.subagents.rootOf(caller);
      const combined = signalFor(signal);
      const rows = [{ id: root.session.id }, ...await host.subagents.listDescendants(root.session.id, combined)];
      const roster = await Promise.all(rows.map(async (entry) => {
        const preset = await host.presetForId(entry.id, combined);
        const target = plan.roles.find((item) => item.preset === preset);
        return { sessionId: entry.id, role: target?.id ?? null, sameRevision: Boolean(target) };
      }));
      return roster;
    },
    async interrupt(agent: Agent | undefined, id: string, signal: AbortSignal) {
      const caller = bound(agent);
      if (role.id !== plan.leader || id === caller.session.id) throw new Error("INTERRUPT_DENIED");
      await targetRole(caller, id, signalFor(signal));
      host.subagents.interrupt(id, { kind: "ancestor", agent: caller });
      return { requested: true, sessionId: id }; // Request is not proof of quiescence.
    },
    async dispose() {
      lifecycle.abort();
      await Promise.allSettled([...pending]);
      const results = await Promise.allSettled([...active].map((activation) => activation.dispose()));
      for (const result of results) if (result.status === "rejected") cleanupFailures.push(result.reason);
      if (cleanupFailures.length) throw new AggregateError(cleanupFailures, "CrewBee activation teardown failed");
    },
  };
}
