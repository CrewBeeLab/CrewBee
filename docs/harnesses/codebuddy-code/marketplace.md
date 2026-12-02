# CodeBuddy Code marketplace readiness

CrewBee builds and reviews an **Owner CLI/subagent preview**. Windows CodeBuddy Code 2.187.0 accepted the earlier `preview.4` manifest and registered four Agent entries from `preview.3`. The generated `preview.5` package adds publisher information and a Hook disclosure. Leader binding, live Team execution, Web editing, and the marketplace installation lifecycle still need host validation. See [issue #36](https://github.com/CrewBeeLab/CrewBee/issues/36).

## Prepare a local candidate

Use a clean checkout of the candidate commit, Node.js 20 or 24, Git, and `tar`. From the repository root:

```sh
npm ci --ignore-scripts
node scripts/harnesses/codebuddy-code/preflight.mjs
node scripts/harnesses/codebuddy-code/prepare-marketplace.mjs
```

If multiple passing preflights exist for that commit, pass `--preflight <results.json>` using the path printed by the desired run. The preflight prepares Owner and direct-preview archives. The marketplace script accepts only a clean, same-commit Owner result. It rereads the recorded bytes, checks their SHA-256 and an explicit per-Team allowlist before extraction, and validates the extracted contract, publisher, Hook definition, MIT license and checksums.

Each run creates a fresh `integrations/codebuddy-code/.artifacts/marketplace-*/` directory:

| Path | Use |
| --- | --- |
| `release-plan.json` | Source SHA, version, archive digest, explicit validation status, and structured blockers per channel. `localReady: true` means the package is available for review. |
| `candidate/owner/` | Source-locked Owner archive and `SHA256SUMS`. |
| `candidate/marketplace/` | Standalone market root with `.codebuddy-plugin/marketplace.json` and the verified plugin under `plugins/`. |
| `candidate/cnb/` | CNB entry, review notes, proposed `external_plugins/` overlay, and a manifest-only patch when a snapshot is supplied. |

The default run writes only ignored build artifacts and performs no network access or Git writes. Missing external permissions and materials leave the affected channels `blocked` while a valid local candidate exits successfully. Invalid candidate evidence, a supplied incorrect tag, or an invalid supplied CNB index exits nonzero and records the reason. Invalid candidate bytes never produce a final candidate directory.

## Review the market or prepare a CNB contribution

For local market testing, point `codebuddy plugin marketplace add <candidate/marketplace>` at the market root. In an isolated CodeBuddy profile, install `crewbee-buddy-review-team@crewbee-codebuddy-preview --scope local` through `codebuddy plugin install`, inspect the role IDs, refresh the market, verify a newer version can be selected, and uninstall it from the same scope. Keep edited Teams outside the generated plugin cache. These commands are the official path to be tested. The package CI does not run them.

The [official CNB market](https://cnb.cool/codebuddy/marketplace) accepts fork PRs and asks for a complete plugin manifest, README and basic safety review. Its [public index snapshot at `72d15dd2`](https://cnb.cool/codebuddy/marketplace/-/git/raw/72d15dd2/.codebuddy-plugin/marketplace.json) uses `external_plugins/` for some contributed payloads. The CrewBee overlay follows that convention as a proposal. The index supports a distinct market name and repository-relative plugin sources. [Market format and management](https://www.codebuddy.cn/docs/cli/plugin-marketplaces) · [Plugin manifest and hooks](https://www.codebuddy.cn/docs/cli/plugins-reference)

To add a patch, save the target revision's public index as a local file and pass it to the same command. The preparation script itself never fetches or modifies the upstream.

```sh
node scripts/harnesses/codebuddy-code/prepare-marketplace.mjs --preflight <results.json> --cnb-manifest <upstream-marketplace.json> --cnb-ref <upstream-commit>
```

The plan records the supplied commit and byte digest. The script adds one entry, checks that all existing catalog data stays the same, and rejects an existing name or path. Apply the patch with `git apply --check` in a fresh upstream fork and manually review the overlay and `REVIEW.md`. Rebase the material against the current upstream before submission. An authorized contributor with a CNB account must submit the fork PR and await upstream review. The material contains no private contact fields or credentials.

## GitHub draft release

Run the same preflight with a unique candidate in a fresh workspace, then run `node scripts/harnesses/codebuddy-code/release-candidate.mjs` to produce a draft-ready archive and receipt. The `codebuddy-code-vX.Y.Z-preview.N` namespace is independent of the root `v*` OpenCode release tags. `prepare-marketplace.mjs --tag <tag>` verifies an existing local tag against the source commit. It never creates one.

The manual workflow defaults to candidate preparation. Its optional draft job requires explicit authorization, an existing host-specific tag at the validated commit, and the repository's `codebuddy-code-release` environment. After download it reads the original archive, verifies its SHA-256 against the prior job output and receipt, rechecks manifest, archive allowlist and file hashes, and compares the remote tag to the source commit immediately before using the verified bytes. It prepares a draft prerelease with `--latest=false`. Pushing a tag, granting environment approval, creating a draft, publishing that draft publicly, creating a hosted marketplace, and opening the CNB PR are separate maintainer actions.

The adapter matrix uploads only the release plan, checked market manifest and plugin directory, and CNB entry and review note. The full local overlay and an upstream-specific patch can be generated on demand. Generic adapter archives and their pack/smoke evidence remain in the existing CI upload. Main package dependencies, exports, release tag trigger and npm publication are outside this workflow.
