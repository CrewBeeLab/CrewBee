# Qwen Code 0.29.0 preview

This preview exports a CrewBee Team as a native Qwen Code CLI extension. The Repository Inspection Team gives the main session a Leader command and three named agents for exploration, analysis, and independent review. Build and archive checks passed. Live loading and collaboration still need verification.

## Install and select the Inspection Team

1. Get a successful run's **qwen-code-preview-ubuntu-latest** or **qwen-code-preview-windows-latest** artifact from the [Qwen Code checks](https://github.com/CrewBeeLab/CrewBee/pull/21/checks). Extract the Actions artifact and keep its inner **crewbee-qwen-code.tar.gz** intact. Compare its SHA-256 with **archive.sha256**. You can also [build from source](#build-from-source).
2. Run these commands with Qwen Code 0.29.0 from a scratch workspace. Replace the relative archive path if you extracted it elsewhere. Review the install consent when prompted. Project scope limits where the extension is enabled. Qwen can still store the installed copy under its configuration directory.

```sh
qwen --version
qwen extensions install ./crewbee-qwen-code.tar.gz --scope project
qwen extensions list
```

3. Start a fresh session with Agent Team enabled. In PowerShell set `$env:QWEN_CODE_ENABLE_AGENT_TEAM = '1'` before running `qwen`. In a POSIX shell use `QWEN_CODE_ENABLE_AGENT_TEAM=1 qwen`. The persistent alternative is `experimental.agentTeam` in Qwen settings, followed by a restart.
4. Open `/agents manage`. Check for **inspection-explorer**, **inspection-analyst**, and **inspection-reviewer** under extension agents. If you cannot confirm their source or see a same-name project or user agent, use a clean workspace and Qwen profile before proceeding.
5. In the slash command picker, select **/crewbee:inspection-team** with the description tagged **[crewbee-inspection-team]**. On a command collision, Qwen may prefix the extension's entry. Use the tagged entry. Start with a read-only question such as “Which files define the project build, and what evidence confirms their roles?”

[Qwen extension installation](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/#from-local-path) · [Agent Team configuration](https://qwenlm.github.io/qwen-code-docs/en/users/features/multi-agent-coordination/#enable-agent-team) · [v0.29.0 command collision behavior](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/services/CommandService.ts)

## Build from source

From the repository root on the PR branch, use Node.js 22 or newer, tar, and locked dependencies. Skip `npm ci` if compatible dependencies are available. Choose a new output directory.

```sh
npm ci --ignore-scripts
node scripts/harnesses/qwen-code/build.mjs
node scripts/harnesses/qwen-code/package.mjs --team integrations/qwen-code/teams/inspection-team --binding integrations/qwen-code/inspection.binding.json --out .artifacts/harnesses/qwen-code/preview-0.1.0
```

The output contains the archive, its SHA-256, and an unpacked extension. The archive includes the legacy extension manifest, three member profiles, Leader command, projection record, MIT license, and per-file checksums.

For a versioned archive, direct HTTPS installation plan, and review materials, see [release preparation](../../docs/harnesses/qwen-code/publishing.md).

## Customize, upgrade, or uninstall

- Copy the sample Team directory and its binding into your own assets directory. Edit the copied manifest, policy, and profiles. Use nonempty `##` sections for Agent Markdown body text. If you change the Team ID, update `readOnlyMembers` to match the generated canonical IDs. Use `crewbee-projection.json` to inspect the Team identity, source digest, and exported member IDs.
- For an upgrade, increment the Team version, build into a new output directory, and review the old and new projections before replacing the extension. Keep the Team source and the previous archive. The packager rejects existing outputs. Make lasting edits in the source.
- To uninstall, run `qwen extensions uninstall crewbee-inspection-team` and restart Qwen. For a rollback, reinstall the retained archive with `--scope project`. For a custom Team, use the name in `qwen-extension.json`. Uninstall removes the named installation, including its use in any other enabled workspace. Your separate Team source is outside that installation.

## Known limits and feedback

- The candidate targets the Qwen Code 0.29.0 CLI. Member files specify a tool allowlist, and the Leader command requests read-only execution. Leader permissions and Team message routes depend on prompt instructions and Qwen's approvals.
- The candidate covers the Inspection Team. Model presets, hooks, skills, and unsupported permissions can be rejected. Shared normalization can drop unknown nested fields. Keep the original Team assets for migration.
- Extension agents are read-only in native editors. Local Agent copies can create a second editing source or shadow the extension. GUI import, writeback, and conflict handling are deferred.
- Live loading, parallel execution, directed handoff, independent review, and uninstall remain open. See [follow-up issue drafts](../../docs/harnesses/qwen-code/issue-ready.md).

Check [preview tracking issue #26](https://github.com/CrewBeeLab/CrewBee/issues/26) and [CrewBee Issues](https://github.com/CrewBeeLab/CrewBee/issues) for existing reports. Include the Qwen version, OS, Team version and source digest, install scope, minimal reproduction, and expected versus observed behavior. Redact local paths, credentials, private contents, and prompts.
