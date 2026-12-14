# CodeBuddy Code CLI preview

CrewBee exports one Team per CodeBuddy Code plugin. The preview covers local plugin discovery and subagent assets. The [Buddy Review Team](../../../integrations/codebuddy-code/teams/buddy-review-team) is a read-only example with a Leader, two investigators, and a Reviewer.

## Get an archive

Use the Owner archive `crewbee-buddy-review-team-0.1.0-preview.5.tar.gz` from a workspace build or the [adapter CI](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-codebuddy-code-ci.yml). The filename ending in `-direct-preview.tar.gz` is for contributor experiments with native Team messaging. See [marketplace readiness](marketplace.md) for distribution preparation.

To build it yourself, use the CrewBee checkout containing this adapter, Node.js 20 or 24, and `tar` on PATH. From the repository root:

```sh
npm ci --ignore-scripts
node scripts/harnesses/codebuddy-code/pack.mjs --mode owner
```

The command prints the archive, extracted plugin directory, SHA-256, and pack report. If you have the plugin directory from the build, use it directly. If you have an archive, extract it into a new empty directory, then select the folder containing `.codebuddy-plugin/plugin.json`.

## Load and choose a Team

Use the `codebuddy` CLI. Windows 2.187.0 is the native reference. The generated hooks also need `node` on PATH. Run these commands with the extracted plugin path:

```sh
codebuddy plugin validate "/path/to/crewbee-buddy-review-team"
codebuddy --plugin-dir "/path/to/crewbee-buddy-review-team"
```

The path selects the Team for that process. In the CLI, use `/agents` to inspect its roles and compare them with the IDs in `crewbee-contract.json`. Start a new session to switch Teams. Keep one generated CrewBee plugin per session because its hooks apply to the session.

The Team execution skill is experimental. Use it only when the host confirms the exact active primary Agent listed as `leader` in the contract. A displayed default name or four loaded Agent entries alone are insufficient. If you cannot verify the binding, use the preview to inspect the plugin and roles, and report the result.

## Customize, update, or unload

1. Copy the entire `integrations/codebuddy-code/teams/buddy-review-team` folder into a fresh directory you own, such as `my-teams/buddy-review-team`. Keep that source copy under your own version control. Change the manifest, policy, TEAM.md or Agent profiles there.
2. Generate a fresh projection from its parent directory. Use the exact manifest ID to choose the Team:

   ```sh
   node scripts/harnesses/codebuddy-code/pack.mjs --team-root "/path/to/my-teams" --team buddy-review-team --mode owner
   ```

3. Check the Team version, `sourceDigest`, and role definitions in the new package. Start a new CodeBuddy session with the new directory. To roll back, start a new session with the previous directory. To unload the inline plugin, end the session and omit `--plugin-dir` on the next launch.

Packing creates a new output directory and preserves your source and earlier builds. Keep the original editable files because normalization may omit unknown nested constraints. Web UI edits cannot sync back to the CrewBee source. When changing a separate ordinary project Agent under `.codebuddy/agents/`, use a normal host restart on 2.187.0 to refresh the observed role catalog.

## Compatibility and feedback

The exact Windows 2.187.0 host loaded an earlier `preview.3` Owner archive and counted four Agent entries. Main Agent binding, member invocation, model execution, parallel handoff, and independent review still need separate validation. Web Team selection, editing and writeback are deferred. Hook input does not verify the calling role, and natural language review rules are advisory.

Report a problem via [CrewBee Issues](https://github.com/CrewBeeLab/CrewBee/issues/new). Include the CLI version and platform, adapter version, Team ID, mode, archive SHA-256, and sanitized steps and output. See the [issue drafts](issue-ready.md) and [status](status.md) for the observed cases. [Official plugin guide](https://www.codebuddy.cn/docs/cli/plugins) · [Official subagent guide](https://www.codebuddy.cn/docs/cli/sub-agents)
