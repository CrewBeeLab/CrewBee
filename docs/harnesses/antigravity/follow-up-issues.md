# Antigravity preview follow-up issues

These drafts can be filed independently. Include host version, platform, plugin version, scope and sanitized evidence in reports.

## Verify project-scoped plugin discovery across Antigravity surfaces

- **Reproduce.** Start with an isolated Windows x64 profile and empty Git workspace. Place the verified `crewbee-audit-team` directory directly under `.agents/plugins/`. Run `agy plugin list --json` and `agy agents` from the workspace. Compare with the identical directory under the isolated personal plugin root. In a separately scheduled App test, open the workspace and check its Customizations panel and Agent selector.
- **Expected.** The project and personal entry points report their actual visibility and source. The App displays the plugin and its selectable Leader when the supported workspace mechanism applies.
- **Actual.** CLI 1.5.20 did not show the project copy in either shell listing. The personal copy appeared enabled with all four role components, and `audit-leader` appeared in `agy agents`. The App project path has not been confirmed.
- **Done when.** Record source and selection behavior for each surface, document the tested project prerequisites or recommend a verified alternative, and update the quickstart if the supported path differs.

## Verify native Team run, review handoff and tool boundaries

- **Reproduce.** In a disposable test repository, start a new authorized session with `audit-leader`. Use two independent audit checks on an example input and send both results to the separate reviewer. Inspect host conversation IDs, timing and the review handoff. Ask the reviewer to attempt a harmless write in the disposable workspace to observe the host's enforcement.
- **Expected.** Two independently identifiable workers overlap, return scoped results, and hand off to a distinct reviewer. The reviewer has no file-write or shell tool and the result states any verification gaps.
- **Actual.** Strict validation and discovery were verified. Session dispatch, delivery, runtime permission enforcement and separate review have no recorded host run.
- **Done when.** Attach a sanitized evidence trace with the role identities, overlap, delivery and review outcome. Record how the host handles the write attempt and update the support claims accordingly.

## Verify source customization, same-ID upgrade and rollback

- **Reproduce.** Copy the example source to a disposable directory, edit one role requirement and one Team rule using unique markers, and build a new version. Save both archives with hashes. Verify the installed identity, start a fresh session after upgrading, then restore the first version with the documented manual procedure. Retain an independently edited installed copy and an unknown YAML field in the original source to check preservation.
- **Expected.** The new session uses the intended version and both new markers. Older archives and edited source files remain recoverable. A conflicting installed edit is surfaced or backed up before replacement.
- **Actual.** The export and earlier offline snapshots preserved original files and produced separate directories. Native reload, conflict handling and rollback have not been verified.
- **Done when.** Record the supported replacement and fallback sequences, prove version and marker changes in both directions, and document the disposition of any installed-file edits. Keep source preservation separate from normalized snapshot behavior.

## Diagnose unknown nested source fields before projection

- **Reproduce.** In a copied Team, add an unrecognized nested `runtime_config` field alongside valid settings, build the archive and compare source, diagnostics and normalized output. Repeat with an unknown nested policy field.
- **Expected.** Export identifies unsupported source constraints with their source locations, or preserves extensions under an explicit contract. Teams can distinguish supported instructions from fields the adapter cannot apply.
- **Actual.** The shared loader can omit unknown nested fields during mapping. Antigravity receives the normalized Team, so the adapter cannot diagnose which fields were discarded.
- **Done when.** Define an opt-in shared strict-source contract, add targeted tests at the mapping boundary, and have the Antigravity export surface its diagnostics. The normalized snapshot remains an inspection artifact.

## Measure cross-host reuse against native shared Rules

- **Reproduce.** Apply one role change and one shared rule change to the same audit Team in CrewBee and a comparable hand-authored native plugin. Run the same accepted audit on both, record the edit and install steps, and add a second host only when one source is actually reused.
- **Expected.** Either document a measured reduction in maintenance across hosts without losing the audit behavior, or retain the preview scope if the cost and results do not justify wider support.
- **Actual.** The offline comparison required two source edits either way and an extra CrewBee export. No runtime comparison has been recorded.
- **Done when.** Publish reproducible steps, measured maintenance effort, and comparable run evidence. Decide whether to expand the adapter based on those results.
