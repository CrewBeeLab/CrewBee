# Qwen Code preview follow-up issue drafts

Build and archive evidence is tracked in [PR #21](https://github.com/CrewBeeLab/CrewBee/pull/21), with follow-ups coordinated in [issue #26](https://github.com/CrewBeeLab/CrewBee/issues/26). Reproduce in a scratch project with disposable Qwen configuration using the [preview guide](../../../integrations/qwen-code/README.md).

## Verify clean installation, command discovery, and rollback on Qwen Code 0.29.0

**Steps.** Verify the official v0.29.0 client and preview archive SHA-256. Install the archive with project scope, list extensions, and start a fresh session. Inspect /agents manage and the slash command picker. Check discovery from a second workspace. Uninstall, restart, and reinstall a retained archive to check rollback.

**Expected.** The intended workspace exposes the Leader command and three extension agents at the expected version. The second workspace respects project enablement. Uninstall removes both entry types, and reinstall restores the retained version. The CrewBee Team source stays byte-identical.

**Actual.** The archive passed structural and integrity checks. The local Windows environment had no complete verified client, so install, installed-source resolution and removal have no live evidence for this candidate.

**Done when.** Record sanitized commands and results, host version, platform, install scope and resolved sources for one clean run. Update the guide if behavior differs. This check can stop before model execution.

## Verify parallel named members, handoff, and independent review

**Steps.** After clean discovery, start Agent Team in an empty CLI session with a read-only scratch task and two independent questions. Select the extension-tagged /crewbee:inspection-team command. Capture Agent View events for Explorer, Analyst, Leader and Reviewer. Check that the Leader sends both reports to Reviewer. Try a separate trial using Qwen's stop or shutdown control.

**Expected.** Explorer and Analyst resolve to the intended native roles, overlap and send evidence to the Leader. A separate Reviewer receives the evidence and returns a verdict. Read-only worker constraints are enforced. The Leader can report incomplete work after interruption.

**Actual.** Offline tests cover native argument construction, the tool list and packaged instructions. Live dispatch, overlap, directed delivery, independent review and cancellation remain unverified.

**Done when.** Record redacted role sources, execution timestamps, tool decisions, message delivery and the Reviewer verdict. Document unavailable controls or model-dependent behavior.

## Preserve ownership for editable native Agent copies

**Steps.** In an isolated v0.29.0 workspace create a differently named project Agent from the packaged Explorer. Change its description, tools and system prompt and retain the original copy bytes. Edit the CrewBee role and Team rules in a second source revision. Compare prior projection, new projection and native copy. Check same-name dispatch precedence separately.

**Expected.** Ownership and identity are explicit. Compatible changes can be previewed before import. Conflicting or opaque prompt edits and unknown fields stay accessible in their original files. Shadowing a CrewBee member is detectable.

**Actual.** Offline checks of the pinned source distinguished a copy-only tools edit from description and prompt conflicts. The official update parser omitted an unknown input field, and an opaque prompt cannot reconstruct structured Team policy. A differently named copy has a separate identity.

**Done when.** A documented single-owner workflow or explicit, conflict-aware import preview preserves original bytes and handles identity and unsupported fields. If the public contract is insufficient, document the boundary and keep GUI writeback deferred. Strict handling of unknown source fields remains a separate shared concern.
