import { CONTROL_TOOLS, createController } from './adapter.mjs';

/** A Cordis preset-scoped plugin. All registration effects belong to ctx. */
export function mount(ctx, { plan, roleId }, defineTool, NativeToolRegistry) {
  const controller = createController({
    presetFor: agent => ctx.agentPresets.presetForSession(agent.session),
    async presetForId(id, signal) {
      const observation = await ctx.sessionQuery.observeSession(id, { signal });
      try {
        if (!observation.projections) throw new Error('SESSION_PROJECTION_UNAVAILABLE');
        return observation.projections.values.agentPreset ?? null;
      } finally { observation[Symbol.dispose](); }
    },
    subagents: ctx.subagents,
  }, plan, roleId);
  ctx.systemPrompt.section({ name: 'crewbee:team-contract', order: 900,
    text: controller.role.prompt, interpolate: false });
  // Agent scopes inherit the preset's registrations. Filter the native root
  // rather than masking inherited tools, which would also hide this Team's tools.
  const allowed = new Set([...controller.role.tools, ...CONTROL_TOOLS]);
  class TeamToolRegistry extends NativeToolRegistry {
    get(name, scope) {
      return allowed.has(name) ? super.get(name, scope) : undefined;
    }
    getAll(scope) {
      return super.getAll(scope).filter(tool => allowed.has(tool.name));
    }
  }
  ctx.tools.setRoot(new TeamToolRegistry());
  ctx.tools.guard(exec => controller.guard(exec.name, exec.agent));
  const parameter = description => ({ type: 'string', required: true, description });
  const register = (name, description, parameters, schema, execute) => ctx.tools.register(defineTool({
    name, description, parameters, isConcurrencySafe: () => true,
    output: { schema, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    execute: (args, exec) => execute(args, exec.agent, exec.signal),
  }));
  const string = { type: 'string', required: true };
  register('crewbee_delegate', 'Start an allowed Team role in an independent native child. Returns immediately after activation; completion arrives from the host.',
    { role: parameter('Canonical role id'), task: parameter('Self-contained objective, inputs, scope and output contract') },
    { type: 'object', additionalProperties: false, properties: { sessionId: string, name: string, role: string, teamDigest: string } },
    (args, agent, signal) => controller.delegate(agent, args.role, args.task, signal));
  register('crewbee_message', 'Send context or results to a native Team session; inactive children can resume. Accepted is not completed.',
    { sessionId: parameter('Session id from crewbee_list or crewbee_delegate'), message: parameter('Message body') },
    { type: 'object', additionalProperties: false, properties: { messageId: string } },
    (args, agent, signal) => controller.message(agent, args.sessionId, args.message, signal));
  register('crewbee_list', 'List the native root and descendants with Team revision identity; this does not certify completion.', {},
    { type: 'array', items: { type: 'object', additionalProperties: false, properties: { sessionId: string, role: { oneOf: [{ type: 'string' }, { type: 'null' }], required: true }, sameRevision: { type: 'boolean', required: true } } } },
    (_args, agent, signal) => controller.list(agent, signal));
  register('crewbee_interrupt', 'Leader requests interruption of a Team descendant. The host retains unclaimed input; acceptance does not mean teardown completed.',
    { sessionId: parameter('Child session id') },
    { type: 'object', additionalProperties: false, properties: { requested: { type: 'boolean', required: true }, sessionId: string } },
    (args, agent, signal) => controller.interrupt(agent, args.sessionId, signal));
  ctx.on('dispose', () => controller.dispose());
  return controller;
}
