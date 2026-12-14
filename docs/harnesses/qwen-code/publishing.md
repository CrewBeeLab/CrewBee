# Qwen Code release preparation

The Inspection Team release candidate is a native extension targeted at Qwen Code 0.29.0 CLI. This procedure prepares a versioned archive, checksum, draft release notes, and an optional opt-in Discover index. Windows and Linux preview packaging passed previously. Native install, member dispatch, and GUI editing remain tracked in [#37](https://github.com/CrewBeeLab/CrewBee/issues/37).

## Prepare from a fixed checkout

Use Node.js 22 or newer, Git, tar, and the repository's locked dependencies. Run from the repository root. Choose fresh candidate and materials directories.

```sh
npm ci --ignore-scripts
node scripts/harnesses/qwen-code/verify.mjs
node scripts/harnesses/qwen-code/package.mjs --team integrations/qwen-code/teams/inspection-team --binding integrations/qwen-code/inspection.binding.json --out .artifacts/harnesses/qwen-code/release-candidate
node scripts/harnesses/qwen-code/release-preflight.mjs --candidate .artifacts/harnesses/qwen-code/release-candidate --out .artifacts/harnesses/qwen-code/release-materials --version 0.1.0
```

Use the version in the Team manifest. The optional --version asserts that version. The preflight derives the separate harness-qwen-code-vX.Y.Z tag from the archive manifest. It takes no tag override. A prerelease suffix is supported, while build metadata is excluded from distribution paths.

The preflight reads a snapshot of candidate bytes and checks the outer SHA-256, regular tar members, closed path allowlist, matching manifest and Team version, projected member files and frontmatter, per-file digests, and MIT license. Output files are created exclusively in a fresh directory outside the candidate. Inputs that fail validation produce a blocked release-plan.json and exit code 2. An unavailable output path produces the same structured result on stdout.

A passing plan records the plan checkout revision, archived Team source hash, host target, version, file list, artifact SHA-256, tag, and direct HTTPS URL. The checkout revision is when the plan was made. To link a release to its source, build and plan together from the same fixed clean checkout, as the workflows do. A passing plan sets status to ready-for-review and separately records publication authorization, Discover hosting, official channel, and native installation blockers.

| File | Review before publishing |
| --- | --- |
| crewbee-qwen-code-0.1.0.tar.gz | Exact bytes of the validated archive, with the native manifest at its root |
| crewbee-qwen-code-0.1.0.tar.gz.sha256 | SHA-256 and filename |
| release-plan.json | Intended tag/URL, artifact identity and structured blockers |
| release-notes.md | Preview scope, install command, ownership, uninstall and follow-up link |
| marketplace.json | Draft index for an opt-in HTTPS Discover source |

The PR workflow validates Windows and Linux and uploads the original preview and the release materials separately. The manual preflight workflow builds the same platform-independent materials on Linux. Both workflows use read-only repository permissions and publish Actions artifacts for review.

## Authorized preview delivery

1. Review the plan and select the reviewed archive and its checksum. Confirm the target commit, unused harness tag, and preview scope. Once a repository maintainer authorizes the release, use GitHub's Release editor or Releases API to create a draft for that tag and commit, attach both selected files, and paste the reviewed release notes. Mark it as a prerelease and keep it out of the repository's Latest slot. GitHub Release actions require repository write permissions.
2. Publish the reviewed draft only after authorization. Download the exact attachment over public HTTPS and compare SHA-256 against the local plan. Use that versioned attachment URL in the installation command. Retain previous URLs for rollback.
3. Verify installation using a clean Qwen Code 0.29.0 profile and scratch workspace. Record the extension and member origins, command discovery, and uninstall result in [#37](https://github.com/CrewBeeLab/CrewBee/issues/37). Qualify model collaboration and GUI work separately.

The v0.29.0 generic GitHub asset selector requires a single asset. An archive and checksum attached together can cause repository-level installation to fall back to the repository source archive, which does not contain the root Qwen manifest. The generated installation command points straight to the archive asset and keeps the OpenCode source tree and npm release out of URL resolution. [Official release layout](https://github.com/QwenLM/qwen-code/blob/v0.29.2/docs/users/extension/extension-releasing.md) · [v0.29.0 asset selection](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/extension/github.ts#L826) · [GitHub Releases API](https://docs.github.com/en/rest/releases/releases#create-a-release)

## Optional publisher-managed Discover source

After the direct archive URL has been verified, a publisher may separately approve hosting the prepared marketplace.json at a public HTTPS URL. Users can add the URL with qwen extensions sources add <https-index-url>, open /extensions manage, then use Discover. The draft's structured URL source resolves to the same archive; it targets the direct-JSON source path. [Qwen source management](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/#managing-marketplace-sources) · [v0.29.0 source resolution](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/extension/sourceRegistry.ts#L151)

As of December 3, 2026, the current stable CLI reference is [v0.29.2](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.2). No public third-party submission mechanism for a general Qwen Code catalog was found in the release material or source. The QwenLM [multimodal hub](https://qwenlm.github.io/qwen-mm-plugins-hub/) and the project's [Ecosystem links](https://github.com/QwenLM/qwen-code/tree/v0.29.2#ecosystem) are separate discovery surfaces. The preview remains targeted at v0.29.0.

Keep publication separate from the root OpenCode package. The host workflow uses its own archive directory and version and never invokes the root OpenCode release workflow. The namespaced tag avoids the root publication workflow's v* trigger. If npm becomes a separate project, it needs an independent scoped identity and packaging review. [Root OpenCode publish workflow](../../../.github/workflows/publish.yml)
