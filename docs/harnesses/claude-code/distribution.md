# Prepare a Claude Code distribution

Checked against the official documentation on 2026-12-03. The Native Review Team remains a limited CLI preview. This guide covers the generated plugin, a CrewBee marketplace, and the materials for an Anthropic Directory submission.

## Build and inspect

From a CrewBee checkout with its locked dependencies, use Node.js 24 and `tar`. Unix builds also use `zip` and `unzip`. Windows uses the system `tar.exe` for ZIP handling. The generated command Hook needs Node.js 18+ on the user's PATH.

```sh
npm ci --ignore-scripts
node scripts/harnesses/claude-code/distribution.mjs build
node scripts/harnesses/claude-code/distribution.mjs check <candidate-directory>
node scripts/harnesses/claude-code/release.mjs --candidate <candidate-directory> --tag harness-claude-code-v0.1.0-preview.2
```

`node scripts/harnesses/claude-code/release.mjs` runs the scoped verifier, produces a fresh candidate, and prints a JSON plan. The plan reports `status: blocked` with reasons by channel. Local preparation exits 0 when the package checks pass. Add `--require-ready` to exit 2 for unresolved release blockers. A malformed or modified candidate fails validation separately. Both entry points prepare plans using local files.

The generated candidate appears under `.artifacts/harnesses/claude-code/distribution-*`. CI also stores this directory in the `claude-code-distribution-<os>` artifact.

```text
distribution-*/
  crewbee-native-review-team-0.1.0-preview.2.zip
  crewbee-native-review-team-0.1.0-preview.2.zip.sha256
  integrity.json
  source.json
  submission.json
  marketplace/
    .claude-plugin/marketplace.json
    plugins/crewbee-native-review-team/
      .claude-plugin/plugin.json
      agents/
      hooks/hooks.json
      scripts/guard.mjs
      crewbee-policy.json
      crewbee-projection.json
      checksums.json
      LICENSE
      README.md
```

The verifier checks the exact preview plugin and distribution file lists, regular files, manifest values, Agent frontmatter, version and scoped identity, relative marketplace source, Hook command, README length, MIT license, and per-file hashes. It compares every ZIP file with the assembled plugin. CI records the checkout revision without runner paths. Local builds leave the source revision unset. The ZIP is a Claude Code package asset, while the original `.tgz` remains a separate CI preview. [Plugin manifest](https://code.claude.com/docs/en/plugins/manifest-reference) · [Marketplace schema](https://code.claude.com/docs/en/plugins/marketplace-reference#relative-path-plugin-source)

## Exercise the native installation in an isolated environment

Use an approved, verified Claude Code client. The documented target starts at 2.1.319 in the 2.1 series. The planned Windows fixture pins 2.1.332. Follow the [issue #30 verification steps](https://github.com/CrewBeeLab/CrewBee/issues/30) with a fresh workspace and config. For the session-only route, validate the plugin and start with `claude --plugin-dir "<zip-or-plugin-directory>" --agent crewbee-native-review-team:native-review-leader`. Download a new version to a new path to update, retain the old path for rollback, and omit the flag to stop activation. [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference#flags-that-load-a-plugin-for-one-session)

For the marketplace route, start with the assembled `marketplace/` directory in the fresh environment. Use `claude plugin marketplace add <absolute-marketplace-directory>`, then `claude plugin install crewbee-native-review-team@crewbee-lab --scope local`. Verify the loaded role and scope, then exercise `claude plugin update crewbee-native-review-team@crewbee-lab --scope local` with a higher candidate version. Remove it with `claude plugin uninstall crewbee-native-review-team@crewbee-lab --scope local`. Keep the Team source outside the installation. [Install, update, and uninstall](https://code.claude.com/docs/en/plugins/install)

## Publish an approved preview

1. Select a fixed candidate revision and, after authorization, manually dispatch the Claude Code CI workflow on that revision. Review the Ubuntu distribution ZIP and its SHA-256. Native evidence must reference that revision and the exact ZIP digest.
2. Commit the reviewed evidence under `docs/harnesses/claude-code/evidence/`. Its JSON includes `revision`, `candidateSha256`, `client: "cli"`, `version`, reviewable `references`, and booleans for `nativePluginValidation`, `parallelWorkers`, `messageHandoff`, `independentReview`, `userIntervention`, `readonlyDenied`, `outOfTeamDenied`, and `failureCancelResume`. Store redacted evidence. The script checks the record and its association with the candidate. Reviewers determine whether the evidence is valid.
3. With separate authorization, create and push the independent tag `harness-claude-code-vX.Y.Z-preview.N` for the intended checkout. The tested revision may be an ancestor to accommodate the evidence commit. Build inputs must match. The ordinary root `v*` tags belong to OpenCode.
4. An authorized operator selects the intended ref and dispatches the release workflow with `publish=true`, the host tag, candidate CI run ID, ZIP SHA-256, and the committed evidence path. A read-only job stages the verified archive from that CI run. The publish job downloads the staged artifact from the same workflow run, verifies the tags, source, bytes and evidence again, and publishes the ZIP and its checksum as a non-latest GitHub prerelease. Configure required reviewers on the `harness-claude-code-release` environment before using this job. A default dispatch produces an offline preparation artifact and its blocked plan.
5. For a persistent marketplace after its lifecycle test passes, have an authorized maintainer commit the contents of the assembled `marketplace/` directory at the approved distribution repository/ref. Its root catalog points to `./plugins/crewbee-native-review-team`. Publish versioned changes to the index and plugin together. Users register the distribution repository and install by scoped marketplace ID. [Self-hosting](https://code.claude.com/docs/en/plugins/publish#publish-through-your-own-marketplace)

## Prepare an Anthropic Directory submission

Use `submission.json` for editorial review. It leaves the publisher, private contact, final repository and ref, and owner attestations blank. The public index owner is the CrewBee GitHub organization. Provide the approved publisher and contact separately and include the approved publisher metadata in the final manifest. Review the README, homepage/repository links and data-handling disclosure with the owner before submitting. The review rules explicitly flag command hooks that invoke non-shell files. This candidate invokes the readable `scripts/guard.mjs` and needs human review. [Directory checklist](https://claude.com/docs/plugins/pre-submission-checklist)

An authorized publisher with a qualifying Claude.ai plan and connected GitHub write access opens [the Developer Portal](https://claude.ai/directory/manage), selects **Plugin bundle**, and supplies the distribution repository, generated plugin path and tracked ref. The repository must be public before publication. After portal validation, publishers answer the data-handling questions, confirm compliance and contact, and submit for Anthropic review. The default official marketplace has a separate listing path. The public submission route is the Directory, and no reviewed public API replaces its portal workflow. The current plan records these external steps as pending. [Submission and updates](https://claude.com/docs/plugins/submit) · [Official and community marketplaces](https://code.claude.com/docs/en/plugins/anthropic-marketplaces)
