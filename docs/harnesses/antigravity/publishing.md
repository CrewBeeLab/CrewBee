# Antigravity preview distribution and Marketplace preparation

Official requirements checked on 2026-12-03. This pipeline prepares a standalone native plugin and records review blockers. The sample supports the limited CLI preview contract. It does not claim Marketplace approval, App compatibility, or verified Team execution.

## Prepare a local candidate

From a clean checkout with Node.js 24, npm dependencies, Git and tar:

```sh
node scripts/harnesses/antigravity/release-plan.mjs --team integrations/antigravity/example-teams/audit-team --tag harness-antigravity/v0.1.0
```

Use the Team manifest version with the separate `harness-antigravity/v<SemVer>` prefix. The plan rejects other prefixes, invalid version syntax and versions that differ from the Team. Example versions and tags here are planned names. No tag or remote object is created.

The command prints the plugin directory, archive, adjacent SHA-256 file, normalized Team snapshot digest, plan and dossier paths. Outputs go to fresh directories under `integrations/antigravity/.artifacts/`. The generator commit and worktree state describe the source checkout. For a custom Team, retain the original Team source separately. Its normalized snapshot is not a raw source backup. Use a clean review commit and check the original Team files before handing off a candidate.

Run these checks for the directory and archive from the plan:

```sh
node scripts/harnesses/antigravity/verify-package.mjs <plugin-dir> <archive.tgz>
node scripts/harnesses/antigravity/host-check.mjs <plugin-dir> --required --agy <verified-agy-executable> --expected-version 1.5.20
```

Run the optional native check with the selected official binary, isolated profile and workspace, and the documented `AGY_CLI_DISABLE_AUTO_UPDATE=true` setting. It starts no model session. The local verifier checks the exact manifest profile CrewBee emits, the allowed archive inventory, every file's bytes and the named SHA-256 sidecar. The official schema accepts other valid Antigravity plugin shapes that this narrower profile does not generate. The Linux PR workflow runs the typecheck, adapter and delivery tests, then calls the staging script. Its artifact has exactly the sample archive and sidecar. Native validation is separate and is not implied by that CI job. [Official manifest schema](https://antigravity.google/schemas/v1/plugin.json) · [Native validation instructions](https://antigravity.google/docs/build-plugins/#validating-and-publishing-plugins)

## Prepare the Marketplace dossier

An authorized maintainer can supply a local JSON file with these field names. Use externally approved identities and URLs.

| Field | Use |
| --- | --- |
| `publisher` | Public `plugin.json` author attribution. |
| `submitterEmail` | Email requested by the partner form. |
| `organizationName`, `organizationDomain` | Organization name and primary bare domain. |
| `technicalContact`, `technicalEmail` | Primary technical contact name and email. |
| `support` | Public support email or HTTPS helpdesk URL. |
| `documentationUrl` | Public HTTPS documentation URL and manifest homepage. |
| `repositoryUrl` | Optional public HTTPS source or standalone distribution repository URL. |

Repeat the command with `--metadata <local-json>`. Add `--require-metadata` to return exit code 2 when fields are missing or invalid while still writing the plan and candidate. The form's plugin description is populated from the generated manifest. The plan reports missing and invalid field names. The dossier includes valid contact values, so keep it private and out of commits and artifacts. Only declared public attribution and public URLs enter the plugin. The script makes no network requests, performs no publisher or URL ownership verification, and does not discover accounts or credentials.

The preflight copies the tracked project icon `assets/crewbee-icon-nobg.png` byte-for-byte to the plugin's `assets/logo.png`. It checks the PNG envelope, square dimensions and 128px minimum. The image was added by repository commit `89c94c9`, is 1024×1024, and has no separate license notice in the repository. The package carries CrewBee's root MIT license. Before submission, confirm brand-use approval and review the icon's padding and legibility on both light and dark backgrounds. [Official listing requirements](https://antigravity.google/docs/build-plugins/#publish-to-the-antigravity-marketplace) · [Partner interest form](https://forms.gle/2EX5RFYPoJe1UgxR9)

## Choose a handoff channel

- **GitHub Release preview.** After repository-owner authorization, use the reviewed plugin archive and sidecar as separately versioned assets. The user verifies the digest and extracts the archive, then installs the plugin directory using the [user guide](../../../integrations/antigravity/README.md). Keep the existing OpenCode `v*` tags, npm versions and publication workflow separate.
- **Direct GitHub install.** Google documents installation from a GitHub repository URL. If authorized, place the reviewed generated directory at a dedicated distribution repository root or a documented plugin subpath. Verify the exact URL and installation before advertising it. The current preflight creates a self-contained directory but does not create a repository, publish an artifact or test remote installation. [Native plugin management](https://antigravity.google/docs/plugins/)
- **Google Marketplace.** A maintainer authorized to represent the publisher reviews the dossier, resolves the blockers and submits through the partner form. Include the approved brand assets, documentation and verified build. Google handles review and inclusion. A public upload API, review timeline and later account requirements have not been confirmed. There is no automated form submission in this pipeline. [Marketplace catalog](https://antigravity.google/docs/marketplace/)

## Required scope before widening support

On Windows x64, CLI 1.5.20 previously passed strict validation and isolated personal plugin discovery. It did not execute Team tools or agents. The exporter preserves that preview profile, including the historical `view_file`, `grep_search` and related capability mapping. The current official docs recommend `read_file` and name `view_file`, `write_to_file` and `replace_file_content` as retired for current hooks. That current documentation does not establish runtime aliases on the pinned preview, and strict schema validation alone cannot detect all invalid tool names. The plan therefore keeps Marketplace status blocked pending an explicit tool contract and scoped Team runtime evidence for the target versions. App discovery, same-name update, manual rollback and model/tool checks remain open. [Active tool names](https://antigravity.google/docs/hooks/#supported-tools) · [Subagent validation limits](https://antigravity.google/docs/subagents/) · [Follow-up tracker](https://github.com/CrewBeeLab/CrewBee/issues/26)
