# CrewBee Coding Team for Grok Build desktop

CrewBee organizes coding work around an Owner, focused implementation, and independent review. This preview contains one Skill and eight native subagent definitions. It ships no executable hooks, MCP servers, separate CLI, or installer.

## Install and open the Team

In Grok Build desktop (formerly Cursor), open **Customize**, choose **Import from Disk** if enabled, and select the directory containing `.cursor-plugin/plugin.json`. Alternatively, copy that directory into `~/.cursor/plugins/local/crewbee-coding-team/` and reload the window. Load one copy of this Team at a time.

In a new chat, select `/crewbee-coding-team` and give it a small, clearly scoped coding task. Use Custom Mode if your host build exposes it and you want the Team active in later turns. The Skill defines the parent Owner. The subagents supply separate delegation targets.

For a short-lived session on an installed legacy `cursor-agent` build, check `--help` for `--plugin-dir` and point it at this plugin root. The new `grok` TUI, hosted Cloud Agents, and Projects have separate verification requirements.

## Update and remove

Keep the prior source or package and any edits before updating. Replace only the local plugin directory you installed, then reload and open a new chat. If you imported the plugin, manage that installation in Customize. For a local-folder install, remove the matching local folder and reload. In an ephemeral CLI session, close it and omit `--plugin-dir` on the next start.

Keep your editable CrewBee Team separate from generated plugin files. The wider CrewBee preview includes project installation, diagnostics, and non-overwriting receipts for custom Teams.

## Preview limits

The plugin contributes instructions and configuration to Grok Build. Team role boundaries, approvals, reviews, and completion rules are advisory. The host interprets `readonly` for selected subagents and controls tool approvals and model use. The archive and generated assets have offline checks. Actual desktop activation, handoffs, and permissions still need versioned host evidence.

[Usage and preview reports](https://github.com/CrewBeeLab/CrewBee/tree/main/integrations/cursor) · [Native verification issue](https://github.com/CrewBeeLab/CrewBee/issues/32) · [MIT License](LICENSE)
