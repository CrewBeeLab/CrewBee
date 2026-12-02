# CrewBee Claude Code preview

This generated CLI preview contains native Agent definitions, a scoped PreToolUse Hook, and a projection receipt. The Hook needs Node.js 18 or later on PATH. The documented host target is Claude Code CLI 2.1.319 or later in the 2.1 series. Native validation and runtime behavior are still pending.

1. Compare the archive with its SHA-256 sidecar and extract it to a fresh directory. Select the extracted directory containing `.claude-plugin/plugin.json` as the plugin directory. Inspect `crewbee-projection.json`, `crewbee-policy.json`, the Agent files and `checksums.json`.
2. Run `claude plugin validate "<plugin-directory>" --strict --json` and `claude --plugin-dir "<plugin-directory>" plugin list --json`. Check that validation succeeds and the intended plugin is enabled with session scope. If discovery fails, keep the diagnostic output for feedback.
3. In your target project start `claude --plugin-dir "<plugin-directory>" --agent "<leader-from-crewbee-projection.json>"`. This activates the plugin for that session. Keep hooks enabled and use normal permissions.
4. Exit and omit `--plugin-dir` on the next launch to remove the activation. The source and generated directories remain available.

For a different Team or a customization, copy and edit its CrewBee source, then build a fresh plugin using the guide. Keep an earlier generated directory and its scoped leader for rollback. Use a new session to switch. The example Team is read-only and can inspect test files without running tests.

Hook execution and plugin-scoped identity depend on the host. Workflow order, reviewer independence, and direct-message restrictions depend on the host and Team instructions. GUI editing, experimental Agent teams, Desktop/IDE/cloud, and the full Coding Team are outside this preview. [Build and customize guide](https://github.com/CrewBeeLab/CrewBee/tree/harness/claude-code/integrations/claude-code) · [Report feedback](https://github.com/CrewBeeLab/CrewBee/issues)
