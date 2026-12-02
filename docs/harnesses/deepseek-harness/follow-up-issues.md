# DeepSeek Harness preview follow-up issues

The initial delivery supports the installed read-only Team and source-file customization on DeepSeek Harness Web `0.2.3-alpha.3`. Use these drafts to track deferred work. For native checks, use a fresh Web profile and a disposable workspace. Record host and Node versions, the tarball hash, and the Team digest.

## Verify registry installation of the published preview

**Steps.** After the first preview is published, compare the registry integrity for `crewbee-deepseek-harness@0.1.0-preview.1` with the corresponding `main` artifact. In a fresh Web profile, run `dsh plugin --profile web add crewbee-deepseek-harness@0.1.0-preview.1 --ignore-scripts`. Restart Web and inspect the bundle and four agent presets. Remove the bundle and restart again.

**Expected.** The exact preview version resolves from the npm registry, the package integrity matches, each preset loads the expected prompt and tool list, and removal clears the presets.

**Actual.** Installation from local tarballs has passed. Public registry installation awaits publication.

**Done when.** Record the registry integrity, resolved version and source, the four preset checks, and the post-removal state.

## Preserve native profile overrides across a Team revision change

**Steps.** Install v1. Change a known role field in the isolated Web profile. Generate v2 with one unrelated default change and one conflicting role-field change. Compare the two versions, apply an explicit choice for the conflict, restart Web, then reinstall or select v1 and restart again.

**Expected.** The chosen user field and unrelated new default survive together. Source files and the older revision stay recoverable. The selected Team uses four roles from one revision.

**Actual.** The narrow profile experiment passed with explicit compare-and-reapply. DeepSeek's whole-row override can mask unrelated new defaults. A general merge and atomic activation across role rows remain open.

**Done when.** Document a repeatable user flow that identifies conflicts before the switch and preserves user data through update and rollback. Record v1 and v2 Team digests and the four roles after each restart.

## Evaluate a native Team editor and source round trip

**Steps.** In the fixed Web client, open a generated role through Settings and locate the Creator entry. Check whether a user can edit and save the Team's Leader, members, collaboration, and review policies. Export through an official interface, if available, then reload it into a clean profile. Compare custom fields and source text.

**Expected.** A supported editor can save each Team field. A supported round trip preserves source-only fields and reports changes it cannot apply.

**Actual.** The preset Settings view provides read-only inspection. Creator offers conversation-assisted authoring. Full Team editing and a source round trip remain deferred.

**Done when.** Record the supported fields, save scope, refresh behavior, and an official import/export path with a repeatable example, or document the platform boundary and the source-file path that users can follow.

## Verify operator controls and native message recovery

**Steps.** With an explicitly authorized model, delegate a short read-only task to a child and exercise the native operator interruption. For a separately declared direct edge, verify delivery and sender identity with an active target, then restart the isolated host and repeat using a retained preset revision. Read native receipts and durable events.

**Expected.** Interruptions and delivery produce identifiable native receipts. A resumed target receives the matching message at most once. A missing revision produces a clear error without substituting another preset.

**Actual.** Earlier model runs verified one direct message and cold resume within a single host process, plus a separate parallel and independent review workflow. Active-target delivery, user interruption, and host-restart recovery await verification.

**Done when.** Record successful delivery and failure cases, distinct session IDs, interruption outcome, message delivery count, and behavior when the target revision is missing.

## Measure reuse value against native presets

**Steps.** Set up the same read-only research and review Team in two isolated profiles. Use native presets in one profile and an existing CrewBee Team in the other. Change one role rule and one review rule in each, then start a fresh session and verify the changes.

**Expected.** Reusing a CrewBee Team reduces repeated changes for teams already maintaining source assets, with comparable prompts, tool access, and role behavior.

**Actual.** Successful projection and native loading are documented. A matched comparison of setup, changes, and maintenance effort is still open.

**Done when.** Publish the task, starting assumptions, setup steps, duplicated edit points, and outcomes for both profiles. Identify which user workflows benefit from reuse.
