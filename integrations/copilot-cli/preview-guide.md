## GitHub Copilot CLI preview

This package provides a read-only Evidence Team example with a Leader, Explorer, Analyst, and Reviewer. Copilot CLI 1.0.117 is the reference version for the package format. Local packaging and launcher preflight have been verified. Native agent discovery, runtime hooks, and multi-agent execution are pending. Node.js 22 or later is required for the launcher and hook.

### Load and select the Team

1. Compare the archive SHA-256 against its `.tgz.sha256` sidecar using `Get-FileHash -Algorithm SHA256 <archive>` on PowerShell or `shasum -a 256 <archive>` on macOS/Linux. Extract into a new directory. The plugin directory is the extracted folder that contains `plugin.json`.
2. From the project you want to inspect, run `node "<plugin-directory>/launch.mjs" --check`. This reports the expected Leader, role IDs, and source digest and rejects conflicts in standard local user and project profile locations. Compare the output with `crewbee-contract.json`.
3. For a one-session preview, run `copilot --plugin-dir "<plugin-directory>"`. Start without a task. Open `/agent`, select the entry agent from the contract (the example uses `copilot-demo-leader`), and check the plugin source in `/agent` or `/env` where the host displays it. Stop if the expected source cannot be confirmed. A simple first question is “Which file implements the example function, and which test covers it?” Use a disposable project and keep Copilot's normal approval settings.
4. If you want the plugin available across sessions, run `copilot plugin install "<plugin-directory>"`, then start a new Copilot session and repeat the source check. Use either the installed plugin or the one-session mount for a test. Keeping both active can make attribution ambiguous.

The optional `node "<plugin-directory>/launch.mjs" --execute "TASK" "EVIDENCE_DIR"` uses the same preflight and requests a native Fleet session. Use it after confirming discovery. It passes CrewBee's hook binding and evidence directory. Check actual hook activation before relying on its added restrictions. Direct install or mount leaves CrewBee's guard inactive unless a matching launcher binding is present. Host approvals remain the authority and hook timeouts can fail open.

### Customize, upgrade, or remove

- Keep the editable Team source in its own version-controlled directory. Copy the demo from the [adapter branch](https://github.com/CrewBeeLab/CrewBee/tree/harness/copilot-cli/integrations/copilot-cli/teams/copilot-demo-team), edit that copy, then rebuild from a CrewBee checkout with its development dependencies installed. Run `node scripts/harnesses/copilot-cli/package.mjs "<team-directory>" integrations/copilot-cli/cli.json 0.1.0-preview.3`. Use a distinct Team ID when testing alongside the original and confirm the generated IDs before switching.
- Treat the plugin directory and Copilot's installed cache as generated output. Save the prior source, archive, and any separately edited native profiles before an upgrade. Build an independent candidate and compare the old generated, locally edited, and new generated snapshots with `node scripts/harnesses/copilot-cli/upgrade-audit.mjs "<old>" "<edited>" "<new>"` if there are native edits. Resolve conflicts manually in the editable source or keep the edits in a separate native fork. The audit reads bytes and never merges or copies files.
- To switch versions, test the new directory via a one-session mount first. For a persistent replacement or rollback, use `copilot plugin list` to get the installed name, uninstall that entry, and install the desired extracted directory. Restart the session and confirm the source again.
- End a one-session preview by exiting Copilot and omitting `--plugin-dir` next time. To remove a persistent install, run `copilot plugin uninstall "<installed-name>"`, then confirm its absence with `copilot plugin list`. Keep your source and old archives separately.

### Known limits and feedback

Copilot decides which available role runs and which approvals apply. A source digest identifies a generated candidate. The file-sidecar and the native source check are separate checks. Other plugins, native configuration, and host policy can affect selection. The demo is read-only by design. Use an isolated workspace and verify actual permissions. There is no automatic import of native edits into Team source. VS Code files are a separate, unverified projection. GitHub cloud execution is deferred.

Report preview feedback on the [CrewBee issue tracker](https://github.com/CrewBeeLab/CrewBee/issues) with the package version, source digest, `copilot --version`, command, and expected versus observed behavior. Include only sanitized evidence. See the [follow-up cases](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/preview-follow-ups.md) before opening a duplicate issue.

See [Copilot plugin commands and source precedence](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference) for the native command behavior.
