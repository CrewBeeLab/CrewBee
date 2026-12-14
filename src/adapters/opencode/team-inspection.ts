import { createHash } from "node:crypto";
import { validateTeamLibrary } from "../../agent-teams";
import { listConfiguredTeamSources } from "../../agent-teams/filesystem";
import { createOpenCodeBootstrap } from "./bootstrap";
import { DEFAULT_OPENCODE_EXECUTION_MODE } from "./defaults";
import { toV2PermissionRules } from "./v2/permissions";
import { loadOpenCodeTeamLibrary } from "./team-loading";

/** Read-only projection preview. Never calls startup repair, installs, or provider APIs. */
export function inspectOpenCodeTeams(input: {
  globalConfigRoot: string;
  projectWorktree: string;
  teamId?: string;
}) {
  const library = loadOpenCodeTeamLibrary(input);
  const issues = validateTeamLibrary(library);
  const boot = createOpenCodeBootstrap({
    teamLibrary: library,
    defaults: { defaultMode: DEFAULT_OPENCODE_EXECUTION_MODE },
  });
  const selected = input.teamId ? library.teams.find((team) => team.manifest.id === input.teamId) : undefined;
  if (input.teamId && !selected) throw new Error(`Team '${input.teamId}' was not loaded; inspect the configuration and diagnostics.`);
  return {
    schemaVersion: 1,
    host: "opencode",
    verification: "offline-projection-only",
    defaultAgent: boot.configPatch.defaultAgent,
    sources: listConfiguredTeamSources(input).sources,
    teams: library.teams.filter((team) => !selected || team === selected).map((team) => ({
      id: team.manifest.id,
      version: team.manifest.version,
      name: team.manifest.name,
    })),
    agents: boot.projectedAgents.filter((agent) => !selected || agent.teamId === selected.manifest.id).map((agent) => ({
      id: agent.canonicalAgentId,
      teamId: agent.teamId,
      mode: agent.mode,
      hidden: agent.hidden,
      allowedTargets: agent.delegation.allowedTargets.map((target) => target.canonicalAgentId),
      promptSha256: createHash("sha256").update(agent.prompt).digest("hex"),
      permissionV1: agent.permission,
      permissionV2: toV2PermissionRules(agent.permission),
      requestedTools: agent.runtimeConfig.requestedTools,
      modelResolution: agent.modelResolution,
    })),
    issues,
    limits: [
      "Configured sources are candidates; per-artifact winning-source provenance is not exposed by the shared loader.",
      "Models and tools have not been queried from a running host.",
      "Team workflow/review requirements are prompt guidance, not a mandatory execution gate.",
      "Current delegation routes through the parent owner; peer messaging is not implemented.",
    ],
  };
}
