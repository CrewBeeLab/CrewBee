# CrewBee preview for Kimi Code

The preview exports a CrewBee Team as a native Kimi Code plugin. The example
contains `audit-leader`, `audit-explorer`, `audit-executor`, and `audit-reviewer`.
Local installation and exact role binding were verified on **Kimi Code CLI
2.8.1 on Windows**. A qualifying Kimi Code model is required to run tasks.

## Install and select the Team

Get the ZIP and its SHA-256 file from a successful [Kimi Code preview workflow](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-kimi-code-ci.yml), using the `kimi-code-preview-ubuntu-latest` or `kimi-code-preview-windows-latest` artifact. Check the run's source commit and verify the ZIP checksum before extracting. These jobs check contracts and packaging; they do not authenticate to Kimi or run model tasks. You can also build from source below.

1. Extract the `crewbee-audit-team-*.zip` from the selected run into a new directory. If you
   built the preview from source, you can use the generated `plugin` directory
   directly. The install directory must contain `kimi.plugin.json`.
2. In Kimi Code run `/plugins install <absolute-directory>`. Use `/plugins info
   crewbee-audit-team` to check the installed plugin.
3. In a new terminal session, go to the intended workspace and run:

   ```sh
   kimi --agent audit-leader
   ```

   This binds the Team Leader. `/new` selects the default Agent. To resume an
   already bound session, use `kimi --session <id>`.

Kimi installs plugins per user. A project, extra, or user Agent with the same
name can shadow a plugin role. Check those scopes before treating an existing
workspace as a clean Team install.
[Kimi Agent discovery and precedence](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents).

## Build and customize

With Git, repository dependencies, Node.js 22.19 or later, and Python
3.10 or later, run this from the repository root:

```sh
node scripts/harnesses/kimi-code/verify.mjs
```

The command prints a fresh `.artifacts/harnesses/kimi-code/build-*/release-candidate/`
directory containing the ZIP, its `.sha256` checksum, and release review
materials. The `plugin` directory and `cli.mjs` are one level up.
The installable plugin has no CrewBee runtime dependency. If Python has a
different executable name on your system, set `PYTHON` to that executable.
[Maintainer release and preflight guide](../../docs/harnesses/kimi-code/release.md)

Keep an independent copy of the exact export that was installed. Copy the
[example Team](example-team) and [bindings](bindings.json) into your own source
directory, then edit that source. Export the new candidate into an unused path:

```sh
node <build>/cli.mjs export --team-dir <your-team-dir> --bindings <your-bindings.json> --out <new-candidate-dir>
node <build>/cli.mjs preflight-reinstall --installed-dir <kimi-managed-dir> --prior-dir <previous-export-dir> --candidate-dir <new-candidate-dir>
```

For the example, `<kimi-managed-dir>` is `plugins/managed/crewbee-audit-team`
under `KIMI_CODE_HOME` (default `~/.kimi-code`). Preflight is read-only. Exit `0`
lists what the candidate would change. If there is drift, preserve the installed
copy and reconcile those edits in your source Team before reinstalling. Kimi
replaces the managed copy on reinstall. Keep the prior export for rollback.

## Uninstall and get help

Run `/plugins remove crewbee-audit-team`, confirm, and open a new session.
Kimi removes the registration and leaves the managed copy and source files on
disk. See [Kimi's plugin documentation](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins).

The preview inherits Kimi approvals. The example Executor requests write, edit,
and shell tools. The Explorer and Reviewer have read-only tool lists, with
normal filesystem visibility. The Leader is designed to relay member results.
Multi-agent execution, independent review with a live model, and GUI editing
remain unverified. See the [verification status](../../docs/harnesses/kimi-code/status.md)
and [follow-up validation items](../../docs/harnesses/kimi-code/follow-up-issues.md).

Check the [preview tracking issue](https://github.com/CrewBeeLab/CrewBee/issues/26)
for known gaps. [Report a new problem](https://github.com/CrewBeeLab/CrewBee/issues/new)
with the Kimi version, operating system, plugin and role IDs, steps, and a
redacted error.
