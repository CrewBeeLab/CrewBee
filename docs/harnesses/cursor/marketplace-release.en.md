# Cursor desktop marketplace release readiness

The CrewBee Coding Team has a review candidate for Grok Build desktop, formerly Cursor. The candidate also describes the documented legacy `cursor-agent --plugin-dir` entry. Native activation is still unverified. The new `grok` Terminal UI, hosted Cloud Agents, and Projects each require separate evidence.

The desktop market reviews a public Git repository containing a native `.cursor-plugin/plugin.json` package. This route is distinct from the public Grok TUI catalog and from GitHub archive distribution. The public form asks for a repository, icon URL, publisher details, test instructions, and confirmation of both local and in-app tests. Sources checked 2026-12-03. [Desktop plugin reference](https://docs.grok.com/build/agents-window/reference/plugins#submitting-a-plugin) · [Official submission form](https://grok.com/marketplace/submit-a-plugin) · [Publisher Terms](https://cursor.com/marketplace-publisher-terms) · [TUI catalog](https://github.com/xai-org/plugin-marketplace/blob/main/CONTRIBUTING.md)

## Build and review

From a clean CrewBee checkout with Node 22+, Git and installed repository dependencies, run:

```sh
node scripts/harnesses/cursor/build-marketplace.mjs
node scripts/harnesses/cursor/release-plan.mjs --candidate <path-printed-by-build> --tag cursor-marketplace-v0.1.0-preview.2
```

The builder uses the existing Coding Team projection and writes a new `.artifacts/harnesses/cursor/marketplace/candidate-*` directory. In CI, the same script runs on Ubuntu and Windows and uploads the 13 allowlisted plugin files and four public submission files.

- `plugin/` is the proposed public repository root. It contains the manifest, eight agents, one Skill, original square SVG, English README and the CrewBee MIT license. The manifest is validated against the supported field subset of the vendor schema. The candidate excludes the CLI, source snapshot, credentials, hooks and MCP.
- `submission/` contains the human review notes, a blank materials example, candidate provenance, and individual SHA-256 values. The candidate digest hashes the ordered file hash map. Use the same digest when staging distribution and recording app evidence. Keep private inputs outside these artifact paths.
- The marketplace version lives in `integrations/cursor/marketplace/plugin.json` with a `cursor-marketplace-v<version>` tag convention. The general GitHub preview has its own `cursor-v<version>` and retains its adapter version. Both are outside the OpenCode `v*` namespace.

Add `--materials <path-to-review-input.json>` using the example as a starting point, then add `--require-ready` when a caller needs to fail on any blocker. The command is local and read-only. It checks receipt integrity, file hashes and the shape and consistency of supplied claims. It cannot verify that a remote repository is public or that the attested app test or publisher authority is genuine.

## Authorized maintainer handoff

1. Review the 13-file candidate, including the icon and MIT notice. Once a maintainer approves the public distribution, use a dedicated GitHub repository and copy the contents of `plugin/` to its root. Keep the exact public commit and point the form at that repository and its commit-specific raw `assets/icon.svg` URL.
2. Run the candidate in an isolated Grok Build desktop profile. Record local and in-app installation, Team activation, discovery of subagents, a bounded read-only delegation, and removal, together with the host version and plugin digest. [Issue #32](https://github.com/CrewBeeLab/CrewBee/issues/32)
3. An authorized CrewBeeLab representative supplies their name and work email directly in the form and accepts the terms. Record only confirmation flags in local materials. Use the checked draft to select the Cursor listing and submit manually. Keep the reviewer response and request re-indexing for subsequent approved revisions. The plan status `ready-for-human-review` represents complete local inputs only.

## GitHub preview archive

The existing workflow still builds the full preview TGZ for project installation and verifies the extracted CLI. Use `workflow_dispatch` with its default `publish=false` to prepare candidates. Upload only the preview archive, SHA-256 and report. To inspect the downloadable three-file artifact locally:

```sh
node scripts/harnesses/cursor/github-preview-release.mjs --candidate <download-directory> --tag cursor-v0.1.0-preview.1 --host-evidence <reviewed-https-url>
```

The preflight independently lists the TGZ, checks its allowlist, computes every internal SHA-256 without extracting or executing the archive, and matches the internal source identity to the checkout. It also checks the adjacent checksum and the pack report. With approval, an authorized maintainer can dispatch the existing workflow on the reviewed `cursor-v<version>` tag with `publish=true` and a reviewed host-evidence URL. The publish job is gated by the `cursor-release` environment. The repository administrator must configure reviewer and tag restrictions. The job checks the downloaded archive against the candidate job’s recorded SHA-256 and uses `gh release create --verify-tag --prerelease --latest=false`.

[CI workflow](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-cursor-ci.yml) · [Release workflow](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-cursor-release.yml)
