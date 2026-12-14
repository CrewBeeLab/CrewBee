# TRAE exporter release preparation

The supported carrier is an offline exporter for the documented [TRAE China desktop Subagent file interface](https://docs.trae.cn/ide_subagents). The China desktop AI [plugin marketplace](https://docs.trae.cn/ide_marketplace) documents consumer installation and management. As checked on 2026-12-03 (Asia/Shanghai), a public third-party submission contract for this carrier remains unverified. The official [extensions market guide](https://docs.trae.cn/ide_manage-extensions) covers VSIX installation. A VSIX and an AI marketplace plugin are outside this deliverable.

## Build and inspect a candidate

Build from a clean checkout of the intended commit. Building needs Node.js 20 or later, Git, a tar implementation with ustar support, and the existing repository dependencies. The bundled user CLI needs Node.js 20 or later. The TRAE workflow matrix uses Ubuntu and Windows with Node.js 20 and 22. These are build and offline smoke platforms. Native TRAE acceptance remains tracked in [follow-up.md](follow-up.md).

```powershell
node scripts/harnesses/trae/pack.mjs
node scripts/harnesses/trae/verify-archive.mjs --candidate <delivery-directory>
node scripts/harnesses/trae/release-plan.mjs --candidate <delivery-directory> --commit <reviewed-commit-sha> --out <new-review-directory>
```

Use the exact `directory` from the pack result. The CI entry point `node scripts/harnesses/trae/ci.mjs` runs the adapter type check, both TRAE test files, the packer and candidate preflight. It writes the review files into the same fresh delivery directory and reports that directory to the workflow. Either workflow uploads only that directory, with a 14-day retention period. The manual workflow prepares artifacts on Ubuntu/Node 22 with read-only repository permissions.

Each release directory contains a `delivery/` folder with the tar.gz, its SHA-256 sidecar, and `verification.json`. A successful CI delivery also includes `release-plan.json` and `release-notes.md`. The unpacked archive has an internal `RELEASE.json` identifying its channel, version, source commit and build environment, and `checksums.json` for the exact allowlisted payload. The validator checks duplicate and unexpected entries, file types, manifests, and both outer and per-file digests. The packer runs the unpacked exporter against the read-only example and checks the three generated Subagent definitions. The standalone verifier only reads and inspects the archive, so it does not rerun its code. A checksum is an integrity check. Obtain the candidate and its receipt from the trusted CI run or release.

## Version, review, and handoff

`integrations/trae/release.json` sets the independent preview version and its matching adapter version. A new distribution revision increments the preview number. The Team asset version and the root OpenCode npm version are separate. The release tag is derived as `trae-v<version>`, for example `trae-v0.1.0-preview.1`. A root `v*` tag matches the OpenCode publishing workflow.

The plan exits 0 for a locally verified candidate ready for review, 2 for a structured blocker list, or 1 for a command or output error. A dirty source candidate can be inspected locally. Review blocks on a dirty source, a mismatched commit or tag, or invalid/missing archive material. Plan generation does not query GitHub for tag availability, approve the release, or contact TRAE. The official market also reports blockers when the carrier, publisher eligibility, or review rules are unverified:

```powershell
node scripts/harnesses/trae/release-plan.mjs --channel trae-marketplace --candidate <delivery-directory> --commit <reviewed-commit-sha> --out <new-review-directory>
```

After explicit authorization to create the tag and release, a repository maintainer checks that the target commit is approved and the remote tag and release are unused. Choose one reviewed candidate from one run. Create a [draft GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) at the planned tag and exact commit, use the generated notes, attach the archive, sidecar and receipt, mark it as a pre-release, and leave Latest disabled. Verify the draft assets against the plan before publishing, then re-download and verify the published digest. Publish corrections under a new preview version. If TRAE offers a documented submission route later, use its carrier requirements and obtain separate authorization for any official submission.

See the archive README or the [source preview guide](../../../integrations/trae/README.md) for staged installation, update, rollback, and removal. Native validation, store submission and third-party approval are separate from offline release review. Full Team runtime support remains deferred.
