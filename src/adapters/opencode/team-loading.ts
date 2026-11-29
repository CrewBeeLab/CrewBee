import { ensureCrewBeeConfigFile, loadDefaultTeamLibrary, validateTeamLibrary } from "../../agent-teams";
import type { TeamLibrary } from "../../core";

/** Partial source loading must not silently execute a different Team or role. */
export function assertOpenCodeTeamLibrary(library: TeamLibrary): void {
  const fatal = validateTeamLibrary(library).filter((issue) => {
    if (issue.level === "error" || issue.code === "team_load_failed") return true;
    if (issue.code?.startsWith("crewbee_config_") &&
        !["crewbee_config_missing", "crewbee_config_duplicate_team_entry"].includes(issue.code)) return true;
    // The shared legacy loader downgrades failed normalization to warnings and
    // does not assign a code to unknown embedded IDs. Keep rejecting that source
    // loss until structured skipped-source diagnostics replace these messages.
    return issue.code !== "team_id_shadowed_or_duplicate" && /^Skipped (?:embedded )?Team '/.test(issue.message);
  });
  if (fatal.length) {
    throw new Error(fatal.map((issue) => `[${issue.code ?? "team_source_skipped"}] ${issue.filePath ?? ""}: ${issue.message}`).join("\n"));
  }
}

export function loadOpenCodeTeamLibrary(input: { globalConfigRoot: string; projectWorktree: string }): TeamLibrary {
  const library = loadDefaultTeamLibrary({ ...input, strictBody: true });
  assertOpenCodeTeamLibrary(library);
  return library;
}

export function initializeOpenCodeTeamLibrary(input: { globalConfigRoot: string; projectWorktree: string }) {
  // Validate before startup repair can replace malformed user configuration.
  // Missing configuration and intentional project precedence remain supported.
  const validated = loadOpenCodeTeamLibrary(input);
  const configUpdate = ensureCrewBeeConfigFile({ configRoot: input.globalConfigRoot, mode: "startup" });
  return { configUpdate, library: configUpdate.changed ? loadOpenCodeTeamLibrary(input) : validated };
}
