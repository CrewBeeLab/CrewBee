# GitHub Copilot preview

Build the CLI preview from the repository root with Node.js 22 or later, repository development dependencies, and `tar` available.

```shell
node scripts/harnesses/copilot-cli/package.mjs
```

The command prints the archive and SHA-256 and leaves the candidate in a fresh directory under `.artifacts/harnesses/copilot-cli/`. Follow the [preview guide](preview-guide.md) to check, install, select, customize, and remove the plugin. The archive includes the same guide. Keep editable Team assets under your own version control. The demo source is [copilot-demo-team](teams/copilot-demo-team).

For a pinned version, native marketplace tree, and Awesome Copilot review materials, see [release preparation](../../docs/harnesses/copilot-cli/release-readiness.md).

CLI discovery and runtime behavior are pending. VS Code is a separate projection with GUI testing pending, and GitHub cloud execution is deferred. See the [verification status](../../docs/harnesses/copilot-cli/status.md) and [follow-up cases](../../docs/harnesses/copilot-cli/preview-follow-ups.md).
