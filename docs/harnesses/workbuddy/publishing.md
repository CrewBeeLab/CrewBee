# WorkBuddy release preparation

Public contracts checked on 2026-12-03. The project ZIP remains the supported distribution format for this preview. Its archive is verified offline. Native project discovery, Agent execution and review remain open on [Issue #28](https://github.com/CrewBeeLab/CrewBee/issues/28).

## Build, verify and prepare a review packet

Run the commands below from the CrewBee repository root with existing Node dependencies and Python 3. The ZIP writer requires a local filesystem that supports hard links and refuses to replace an existing archive. Use a new output directory for each build or plan.

```sh
node scripts/harnesses/workbuddy/ci.mjs
```

This checks TypeScript and the WorkBuddy suite, produces the project preview and experimental Expert Team ZIP, checks each archive and SHA256 sidecar, and writes separate review materials. Default outputs are under `integrations/workbuddy/.artifacts/ci-readiness/candidate/`:

| Path | Purpose |
| --- | --- |
| `project/crewbee-general-team-workbuddy-project-preview.zip` | General Team workspace preview with its adjacent SHA256 sidecar |
| `expert/crewbee-general-0.1.0-preview.2.zip` | Experimental Expert Team bundle for review, currently blocked for submission |
| `review-project/` | Local project-preview plan and editable submission materials |
| `review-expert/` | Local Expert Team plan, structured blockers and editable submission materials |

Use `pack-project.mjs --sample general-team` or `--embedded coding-team` for a repository sample. These copies use CrewBee’s MIT notice. For your own Team, use `pack-project.mjs --team-dir DIR`. The export records an unknown license until you provide both `--license ID` and `--license-file FILE`. Unknown licensing blocks the release plan. The Expert Team packer follows the same rule for custom avatars or listing metadata, even with a repository sample. Supply the approved identifier and a notice covering the exported profiles, listing and artwork. Include any required upstream notices for content you reuse. The packer preserves the supplied notice bytes, and the publisher confirms the rights.

Verify a downloaded archive with `node scripts/harnesses/workbuddy/verify-archive.mjs project ZIP` or use `expert ZIP` for an Expert Team candidate. The verifier checks the exact file inventory and any declared license notice without extracting the archive. The archive hash may differ across toolchains, so keep and use the SHA256 sidecar shipped with that archive.

```sh
node scripts/harnesses/workbuddy/release-plan.mjs --archive PROJECT_ZIP --channel github-preview --version 0.1.0-preview.2 --tag workbuddy-v0.1.0-preview.2 --out NEW_REVIEW_DIR
node scripts/harnesses/workbuddy/release-plan.mjs --archive EXPERT_ZIP --channel expert-team --out NEW_REVIEW_DIR
```

The plan prints JSON. It exits 0 for a reviewable candidate, 2 when blocked and 1 for invocation or output errors. It can attach a pinned source commit via `--source-commit SHA`. An Expert Team plan accepts an existing `--host-evidence JSON` for review and checks the report's checksum binding. The unresolved parser contract remains a blocker. The plan performs local reads and optionally creates the named review directory.

## Channels and authorization

- **Project preview.** WorkBuddy desktop's [project configuration](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project) describes the ZIP's project files. Follow the [installation, customization and uninstall guide](../../../integrations/workbuddy/project-preview.md). Linux and Windows PR jobs run the same preparation script and upload the General Team preview and checksum. With separate release authorization, a repository maintainer can create a GitHub prerelease and attach those two exact files. Use the independent `workbuddy-v<SemVer>` namespace. Root `v*` tags belong to the OpenCode npm release.
- **Official Expert Team.** The [Open Platform](https://open.workbuddy.cn/docs) documents onboarding, review and publisher-controlled release. The [specification](https://open.workbuddy.cn/docs/expert-team) requires `settings.json`; its linked sample still ships `setting.json`. Contact WorkBuddy through the [official support page](https://open.workbuddy.cn/docs/contact) to confirm which filename the intended parser accepts. The sample alone cannot settle the schema. The archive has placeholder publisher information and artwork, unresolved runtime projections and no matched desktop evidence. Review the generated [submission template](../../../integrations/workbuddy/submission-materials.md) after clearing those items. An authorized, qualified publisher must submit the reviewed package and publish after approval. [Public Open API](https://open.workbuddy.cn/docs/openapi) does not document an asset submission endpoint.
- **Other marketplace routes.** The desktop app documents its generic [plugin market](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Plug-In), but a public desktop generic submission schema is still unconfirmed. The [CNB contribution repository](https://cnb.cool/codebuddy/marketplace) is a separate CLI channel. Neither current ZIP is prepared for CLI market submission. Keep those channels separate from the project preview and Expert Team candidate.

The WorkBuddy build uses its own paths, version and workflow. It leaves root package metadata, exports, lockfile and OpenCode publication workflow unchanged.
