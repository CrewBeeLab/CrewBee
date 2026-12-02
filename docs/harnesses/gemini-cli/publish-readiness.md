# Prepare a Gemini CLI Gallery and GitHub Release candidate

The official [Gemini CLI release guide](https://geminicli.com/docs/extensions/releasing/) was checked on 2026-12-03. The Gallery discovers tagged public GitHub repositories with the `gemini-cli-extension` topic and validates the Extension. The repository or attached archive must have `gemini-extension.json` at its root. GitHub serves the package. The Gallery serves discovery. There is no separate public submission form documented for this path.

## Build and review locally

Use a clean CrewBee checkout with the existing Node.js 24 dependencies, Python 3.10+ and `tar`. The output filesystem must support hard links. Run from the checkout root and choose a new output path for each build.

```sh
node scripts/harnesses/gemini-cli/prepare-release.mjs --out integrations/gemini-cli/.artifacts/release-candidate
python scripts/harnesses/gemini-cli/release-preflight.py verify integrations/gemini-cli/.artifacts/release-candidate/assets/crewbee-research-team.tar.gz --repository integrations/gemini-cli/.artifacts/release-candidate/repository
python scripts/harnesses/gemini-cli/release-preflight.py plan integrations/gemini-cli/.artifacts/release-candidate
```

| Path | Review purpose |
| --- | --- |
| `repository/` | Complete native Extension root. Copy its contents to the root of the approved dedicated distribution repository. |
| `assets/crewbee-research-team.tar.gz` and `.sha256` | Generic, self-contained Release archive and checksum. Use the pair from one verified build. |
| `source.json` | Source commit, worktree cleanliness, and archive SHA-256. |
| `gallery.json` | Display and discovery details derived from the verified native manifest. This file is for the maintainer's review. |
| `RELEASE-NOTES.md` and `release-plan.json` | Proposed notes, package evidence, and unresolved publication steps. |

The verifier reads the archive without extracting it. It checks the archive checksum and filename, the allowed paths and entry types, the exact inventory and per-file hashes, the manifest and independent preview version, the CrewBee MIT license, and matching Agent paths. It also compares the proposed Git repository files with the archive when given the directory. The three-platform CI runs the same verifier and uploads only the candidate paths.

### Interpret preflight results

- `blocked` means the package could be verified but publication prerequisites are missing, or the build came from a dirty checkout. The default local plan can print blockers and exit 0 so its materials remain reviewable.
- Exit 2 with `invalid` means the candidate or supplied metadata failed the local checks. For an approval gate, add `--require-ready`. A blocked result then exits 3.
- `ready-for-human-review` means the archive passed and the maintainer supplied all required attestations. The script makes no network calls; the maintainer must confirm the target, tag, and permissions through GitHub. It does not certify Gallery acceptance or native runtime behavior.

The optional `plan --metadata <reviewed.json>` file accepts the following keys. This example shows unresolved attestations. Fill them only after review. Use a dedicated repository under CrewBeeLab and keep this input outside the Extension directory. It contains no credentials.

```json
{
  "repository": "CrewBeeLab/crewbee-research-team",
  "visibility": "public",
  "topics": ["gemini-cli-extension"],
  "tag": "v0.1.0-preview.1",
  "tagAvailable": false,
  "writePermissionConfirmed": false,
  "publicationApproved": false
}
```

The plan derives the exact dedicated-repository tag from the manifest version. Set a new `X.Y.Z-preview.N` value in the Gemini adapter for each changed delivery; keep the tag and manifest version aligned. `CrewBeeLab/CrewBee` is rejected as a distribution target because its `v*` tags trigger the OpenCode npm publication workflow. The example repository is proposed, and its existence or availability has not been verified.

## Authorized maintainer steps

1. Approve the public distribution target and preview publication. A maintainer with permission configures the dedicated public GitHub repository and the `gemini-cli-extension` topic. Review the release files, manifest and release notes before copying `repository/` to the distribution repository root.
2. Confirm the version is unused and tag that reviewed distribution commit in the **dedicated** repository. Use GitHub Releases to create a prerelease for the tag and attach the generic archive and checksum from the same build. The parent repository's npm release is a separate process.
3. In a disposable host profile, use `gemini extensions install <dedicated-repository-url> --ref <tag>`, inspect `gemini extensions list --output-format json`, verify all three roles, then uninstall. Confirm the installed metadata reports a GitHub Release source and the expected tag so a Git clone fallback does not count as an asset install. Record the host version, tag, assets and exit codes.
4. Recheck the [official Gallery](https://geminicli.com/extensions/) after its documented crawl, and verify the resolved name, version and install source. Absence of a listing remains pending until observed. Keep the prior version for rollback.

The preview's earlier isolated Windows lifecycle evidence used Gemini CLI `0.71.1`. The three-platform CI verifies package construction and integrity. Remote Release installation, effective Hook/Policy decisions, model collaboration, and GUI remain tracked in [#33](https://github.com/CrewBeeLab/CrewBee/issues/33).
