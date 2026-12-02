# Copilot CLI release preparation

This procedure builds release review material from a clean CrewBee source commit. The output is a Copilot CLI preview and an Awesome Copilot submission draft. The command writes fresh local files and prints a blocked plan for work that needs authorization or host evidence.

From a clean checkout at the source revision, with the repository's locked dependencies, Node.js 22+, Git, and `tar` installed:

```sh
node scripts/harnesses/copilot-cli/release-candidate.mjs --source-ref HEAD --version 0.1.0-preview.3
```

Use a full source SHA or Git ref resolving to the current checked-out commit. The command rejects dirty worktrees, a different commit, malformed versions, and tags outside the exact `copilot-cli-v<version>` pattern. The root OpenCode release uses `v*` tags. This plugin has its own version and stays outside the root npm packaging and publication process.

The JSON output gives the directory under `.artifacts/harnesses/copilot-cli/`. It contains:

| Path | Use |
| --- | --- |
| `cli/` and `crewbee-cli-<version>.tgz` | Materialized plugin tree and downloadable preview. |
| `marketplace/.github/plugin/marketplace.json` | Native catalog. Its relative source is `./plugins/crewbee-copilot-demo-team` inside the marketplace tree. |
| `marketplace/plugins/crewbee-copilot-demo-team/` | The exact same plugin bytes. Use this directory as the external listing's plugin path when publishing the entire generated marketplace tree. |
| `crewbee-copilot-marketplace-<version>.tgz` | Portable archive of that Git-ready tree. Keep its dot directory when extracting. |
| Two `.sha256` files and `contents.sha256.json` | Archive digests and plugin file inventory. |
| `release-plan.json` and `awesome-copilot-submission.md` | Machine-readable outstanding gates and draft issue fields. |

The checker validates the Agent Plugins 1.0 fields emitted by CrewBee, the catalog and relative source, Agent filenames/frontmatter against the Team contract, packaged hook entry points, the file allowlist, and every member's contents against the archive. It does so without extracting the archive. The Demo bundles no Skills. To run the upstream static lint locally, supply an independently trusted executable with `--vally-bin <path>`. If omitted, the plan reports Vally as `not-run`. The archived hook configuration still needs runtime validation in Copilot. [Agent Plugins schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json) · [Vally lint](https://microsoft.github.io/vally/reference/cli/lint/)

The Copilot workflow reuses the release command on Windows and Ubuntu and uploads only the two archives and their hashes, the plugin inventory, and the two review documents. It can also be called by another workflow. CI completion validates preparation. The plan can still report `blocked` because publication is a separate step. See [native follow-up #31](https://github.com/CrewBeeLab/CrewBee/issues/31) for host verification.

1. **GitHub preview.** An authorized maintainer reviews the output, checks that the Copilot tag is unused, and points it at the verified source commit. Create a Copilot-specific GitHub prerelease with the plugin archive, its checksum and file inventory. The release can also carry the separate marketplace archive. Do not designate it as the repository's Latest release. Follow the existing [preview guide](../../../integrations/copilot-cli/preview-guide.md) to select the Leader, retain editable Team source, and remove the plugin. [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
2. **Native catalog.** With publication approval and repository write access, publish the contents of `marketplace/` to a Git repository as its root. Before opening access, verify with an isolated official Copilot CLI: `copilot plugin marketplace add OWNER/REPO#<immutable-ref>`, `copilot plugin install crewbee-copilot-demo-team@crewbee-copilot`, inspect the source and four roles, then uninstall. A local directory catalog can be checked first with `copilot plugin marketplace add "<marketplace-directory>"`. Account or enterprise-policy prerequisites belong to that authorized native run. [Marketplace layout and sharing](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces) · [CLI commands](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)
3. **Awesome Copilot review.** The external intake requires a public GitHub repository, plugin directory path, matching SemVer, author, keywords, license and immutable locator. Supply `--distribution-repo OWNER/REPO --distribution-sha <full-sha>` to record the published tree in a new plan. This SHA identifies the materialized distribution tree. A CrewBee build commit does not contain that tree. Independently confirm the remote directory matches the generated inventory. An authorized GitHub account then submits the external-plugin issue form after checking for duplicates and reviewing the submission terms. The upstream workflow runs 1.0 schema checks, Vally and an actual CLI install smoke. A maintainer approves or rejects the listing. No direct change to `plugins/external.json` is needed for an initial submission. [External issue form](https://github.com/github/awesome-copilot/blob/main/.github/ISSUE_TEMPLATE/external-plugin.yml) · [Review and submission requirements](https://github.com/github/awesome-copilot/blob/main/CONTRIBUTING.md#adding-external-plugins)

The plugin remains a CLI preview. Loading and uninstalling in the official CLI, hook activation, Fleet, and VS Code GUI remain pending. The separate GitHub cloud projection remains deferred.
