import { createSessionRuntimeBinding, type SessionRuntimeBinding } from "../../runtime";

import { createCheckpoint } from "./delegation/prompt";
import type { DelegateStateStore } from "./delegation/store";
import type { OpenCodeBootstrapOutput } from "./bootstrap";
import { DEFAULT_OPENCODE_EXECUTION_MODE } from "./defaults";
import { resolveProjectedAgentSelection } from "./projection";

function getDefaultAgent(boot: OpenCodeBootstrapOutput): string | undefined {
  return boot.mergedConfig?.default_agent ?? boot.configPatch.defaultAgent;
}

function resolveModel(agent: OpenCodeBootstrapOutput["projectedAgents"][number], model?: { providerID: string; modelID: string }) {
  if (model) {
    return model;
  }

  if (!agent.resolvedModel) {
    return undefined;
  }

  return {
    providerID: agent.resolvedModel.providerID,
    modelID: agent.resolvedModel.modelID,
  };
}

export function createChatMessageHook(input: {
  bindings: Map<string, SessionRuntimeBinding>;
  selections?: Map<string, string>;
  store: DelegateStateStore;
  getBoot(): OpenCodeBootstrapOutput;
}) {
  // Remember non-CrewBee choices too: an omitted agent on a later turn is not a reset.
  const selections = input.selections ?? new Map<string, string>();
  return async (
    message: { sessionID: string; agent?: string; model?: { providerID: string; modelID: string } },
    _output?: { message: unknown; parts: unknown[] },
  ) => {
    const boot = input.getBoot();
    if (message.agent) {
      selections.set(message.sessionID, message.agent);
    }
    const explicit = selections.get(message.sessionID);
    const selected = explicit ?? getDefaultAgent(boot);
    const agent = resolveProjectedAgentSelection(boot.projectedAgents, {
      configKey: selected,
    });
    if (!agent) {
      input.bindings.delete(message.sessionID);
      input.store.clearCheckpoint(message.sessionID);
      return;
    }

    const binding = createSessionRuntimeBinding({
      projection: boot.projection,
      sessionID: message.sessionID,
      teamId: agent.teamId,
      canonicalAgentId: agent.canonicalAgentId,
      mode: DEFAULT_OPENCODE_EXECUTION_MODE,
      source: explicit ? "host-agent-selection" : "plugin-default",
    });
    input.bindings.set(message.sessionID, binding);
    input.store.setCheckpoint(message.sessionID, createCheckpoint(agent, resolveModel(agent, message.model)));
  };
}
