# CrewBee for Claude Code CLI

This preview turns a CrewBee Team source directory into a Claude Code plugin. Start with the four-role Native Review Team to inspect code and test files and ask for an independent review. The example uses read-only tools and reports tests as unrun. Builds and archive checks run offline. Claude Code runtime compatibility is still being verified.

## Get the preview

Download `claude-code-preview-ubuntu-latest` or `claude-code-preview-windows-latest` from a successful [Claude Code CI run](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-claude-code-ci.yml), matching the PR revision you want to try. Open the Actions download to get the `.tgz`, its `.sha256` file, and `verification.json`. Compare the archive hash to the value in the sidecar before extracting.

To build the example yourself, start in the CrewBee repository with Node.js 24 and `tar` available.

```sh
npm ci --ignore-scripts
node scripts/harnesses/claude-code/pack.mjs integrations/claude-code/example-team
```

The command prints the generated directory as `plugin`, the archive path, the SHA-256, and the scoped `leader`. If you downloaded the archive, use `tar -xzf <archive.tgz> -C <new-empty-directory>` and select the extracted `crewbee-native-review-team` directory. Its root contains `.claude-plugin/plugin.json`. Pass that directory to Claude Code.

For a native ZIP or a local marketplace, download the `claude-code-distribution-<os>` artifact or run `node scripts/harnesses/claude-code/distribution.mjs build`. It includes the ZIP, exact checksums, staged marketplace tree and draft Directory materials. [Distribution and preflight guide](../../docs/harnesses/claude-code/distribution.md)

## Select and start a Team

Set `PLUGIN_DIR` to the absolute generated or extracted plugin directory. The host target is the Claude Code CLI 2.1 series starting at the documented 2.1.319 floor. Native validation and discovery are pending on the pinned Windows x64 2.1.332 client. The Hook requires Node.js 18 or later on the host's PATH.

Check the plugin and its session-only discovery before starting a task. PowerShell example for the included Team:

```powershell
$pluginDir = (Resolve-Path -LiteralPath '<absolute plugin directory>').Path
claude plugin validate "$pluginDir" --strict --json
claude --plugin-dir "$pluginDir" plugin list --json
claude --plugin-dir "$pluginDir" plugin details crewbee-native-review-team
```

Look for a successful validation report and `crewbee-native-review-team@inline` with session scope. The component inventory should include leader, explorer, verifier, and reviewer. If the host reports a load error or the intended roles are missing, stop and report the output before starting the task.

From the project you want to inspect, start a new session with the same absolute path.

```powershell
claude --plugin-dir "$pluginDir" --agent crewbee-native-review-team:native-review-leader
```

For another Team, use the scoped `leader` from its `crewbee-projection.json` and the plugin name from its manifest. Ask the leader to inspect the implementation and test sources separately and have the reviewer check both sets of findings. Keep hooks enabled and use normal permissions. The documented CLI flags and identity selection come from the [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference) and [subagent reference](https://code.claude.com/docs/en/sub-agents#run-a-subagent).

## Customize, switch, and remove

1. Copy `integrations/claude-code/example-team` to a new directory you own and track that source in version control. Edit the role profile or Team policy there, or ask your editor assistant to prepare a source diff for review. Give independent Teams distinct manifest IDs if they will be loaded together.
2. Run `node scripts/harnesses/claude-code/pack.mjs <your-team-source-directory>` in the CrewBee checkout. Review the newly generated policy and receipt and validate the output. The builder reads the selected source and writes a fresh candidate. It does not propagate edits made to generated plugins back to source.
3. Start a new session with the new plugin directory and its scoped leader. Keep the earlier directory for rollback. To roll back, start with the previous directory and leader.
4. Exit the session and omit `--plugin-dir` on the next launch to remove the activation. This flow has no persistent CrewBee installation. Keep the source and archives for future use or remove your own copies when no longer needed.

## Limits and feedback

The preview targets ordinary Claude Code CLI subagents. Actual scoped Hook enforcement, background handoff, independent review, and user intervention await host testing. Team instructions can guide these behaviors and do not independently enforce them. Agent teams, Desktop/IDE/cloud, Mods, a Team editor, and lossless GUI round trips remain deferred. Unmapped tools, permission patterns, and runtime assets can prevent projection. The full built-in CrewBee Coding Team is outside this preview.

Report the CrewBee revision or workflow run, archive SHA-256, Claude Code and Node versions, operating system, redacted command output, and expected result. Do not include credentials, conversation transcripts, or private Team content. [CrewBee issues](https://github.com/CrewBeeLab/CrewBee/issues) · [Verification follow-ups](../../docs/harnesses/claude-code/follow-up-issues.md)
