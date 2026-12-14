# CrewBee for Antigravity

This preview builds a native Antigravity plugin from a CrewBee Team directory. The example Repository Audit Team includes a selectable Leader, two read-only investigators and a separate reviewer. The Windows x64 CLI 1.5.20 passed native validation and discovered all four plugin components from an isolated personal config. Team execution and the App workflow remain open for testing.

## Build or unpack

To build from a fresh CrewBee checkout with Node.js 24, npm and tar:

```sh
npm ci
node scripts/harnesses/antigravity/package.mjs integrations/antigravity/example-teams/audit-team
```

The command prints the plugin directory, archive path, SHA-256 and Leader ID. Each build creates a fresh directory under `integrations/antigravity/.artifacts/`. For an existing archive, verify its adjacent SHA-256 and extract it to a new directory before use. The plugin directory contains `plugin.json`, four Agent profiles, integrity metadata, a normalized Team snapshot, and its own README. Antigravity installs the extracted directory.

## Install and select the Team

Run these commands from the directory containing the extracted plugin. Check `agy plugin list --json` for an existing plugin with the same name before installing. If one exists, follow the upgrade steps below.

```sh
agy plugin validate --strict "./crewbee-audit-team"
agy plugin install "./crewbee-audit-team"
agy plugin list --json
agy agents
```

Confirm that the plugin is enabled with the intended version and source and that the plugin entry lists four Agent components. In the tested CLI, `agy agents` listed `audit-leader` as the runnable Team entry. From the project you want to audit, start `agy --agent audit-leader`, or select it in the interactive `/agents` menu. Starting a session may require your own Antigravity account and configured model.

The App's documented path is **Customizations → Installed** to inspect the plugin, followed by the conversation's Agent selector to choose the Leader. Workspace-scoped App discovery remains unverified. The two CLI listing commands did not display a project-local `.agents/plugins/` copy on Windows CLI 1.5.20. Use the CLI's documented local installation path for this preview. [Antigravity plugins](https://antigravity.google/docs/plugins/)

## Customize, upgrade or remove

1. Copy the entire [sample source Team](example-teams/audit-team/) into a new directory. Edit the copied `team.manifest.yaml`, `team.policy.yaml` and `*.agent.md` as needed. Put custom Markdown body text under distinct, nonempty `##` headings that do not duplicate frontmatter keys. Keep explicit permissions and Team role references consistent.
2. Give a side-by-side variant a distinct manifest `id` and confirm all generated Agent names are distinct in Antigravity. For an upgrade of the same Team, retain its ID and increment `version`. Pass the copied directory to `package.mjs`. Keep the original source, prior archive and digest for recovery.
3. Before replacing an installed version, stop sessions that use it and back up any installed-file edits. Inspect the new plugin, disable the old version, then install the new directory and verify its ID, version, installed source and Leader in a fresh session. If the host refuses a same-name install, use its uninstall command only after saving the old files, then install the chosen version. Restoring a saved archive follows the same manual process. Same-name replacement and rollback still need native acceptance testing.
4. Disable or remove the sample using `agy plugin disable crewbee-audit-team` or `agy plugin uninstall crewbee-audit-team`. Substitute your actual plugin ID for a custom Team. The App documents Disable and Uninstall in the plugin's Installed menu. Store your CrewBee source separately from the installed plugin.

CrewBee exports to a new directory and leaves the source files intact. The normalized snapshot can omit unknown fields and cannot restore source comments and formatting. Move any edits made inside Antigravity back into the editable source manually before rebuilding. Review any private source text before sharing an archive.

## Preview boundaries and feedback

Team role descriptions, review steps and message routing are instructions. Runtime tool enforcement, true parallel execution, scoped message delivery and independent review still need acceptance testing. The exporter rejects unsupported requested tools and several unsupported permissions and runtime settings rather than guessing, but the shared loader can discard unknown nested fields before the exporter sees them. Arbitrary CrewBee Teams may require source changes to export.

For feedback use [the preview tracker](https://github.com/CrewBeeLab/CrewBee/issues/26) or [CrewBee Issues](https://github.com/CrewBeeLab/CrewBee/issues). Include the host and OS versions, plugin version, whether you used project or personal scope, exact steps and a sanitized error excerpt. See the [open validation cases](../../docs/harnesses/antigravity/follow-up-issues.md) and [validation history](../../docs/harnesses/antigravity/status.md).

For a separately versioned GitHub preview or a Marketplace dossier, see the [maintainer publication guide](../../docs/harnesses/antigravity/publishing.md).
