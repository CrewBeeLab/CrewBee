# Claude Code preview follow-up issues

These issue drafts describe missing evidence for the buildable CLI preview. Each can be filed independently and tracked against a specific Claude Code version.

## Verify native Claude Code 2.1.332 plugin validation and discovery

**Reproduce** by building or downloading the example archive, verifying its SHA-256, and extracting it into a fresh directory. Use an official, verified 2.1.332 Windows x64 binary with a clean config/home and no credentials. Run `claude plugin validate "<plugin-dir>" --strict --json`, then `claude --plugin-dir "<plugin-dir>" plugin list --json` and `claude --plugin-dir "<plugin-dir>" plugin details crewbee-native-review-team`. Compare with `plugin list --json` without the flag. [CLI command reference](https://code.claude.com/docs/en/plugins/cli-reference)

**Expected** a successful strict report, one session-scoped `crewbee-native-review-team@inline` record at version `0.1.0-preview.1`, and the four Agents in the component inventory. The control should have no matching inline record. If the report omits component inventory, record that limitation.

**Actual** the archive and generated definitions passed local checks. Previous client acquisitions stopped before a complete Windows binary arrived, leaving native discovery unexecuted.

**Done when** the client version, archive digest, exit codes, and redacted JSON/inventory are recorded. If the host rejects the plugin or omits a role, fix the minimum incompatibility and repeat the same commands.

## Verify scoped selection, Hooks, parallel handoff, and reviewer behavior

**Reproduce** after the discovery issue passes and a model-enabled test is authorized. Start a fresh isolated CLI session with `--plugin-dir` and the scoped leader from `crewbee-projection.json`. On a disposable repository ask for two independent, read-only investigations before requesting a review. Capture timestamps, scoped role identities, Hook decisions, handoff and the separate review result. Exercise a denied write and an out-of-Team delegation against the disposable fixture. Check user intervention and cancellation in one bounded run.

**Expected** the selected leader and the two worker IDs match the defined roles, the workers overlap, the leader routes their results to a separate reviewer, and the applicable Hook rejects the disallowed calls without granting host permissions. Cancellation should not be interpreted as completed work.

**Actual** the policy and Hook pass offline checks. Runtime identity, permission prompting, overlap, message routing, and intervention have no host evidence.

**Done when** a repeatable versioned run records the requested outcomes, with any unsupported native behavior reflected in the user guide and projection guarantees. Store redacted event evidence and omit transcripts containing private content.

## Verify customization, fresh-session updates, and rollback

**Reproduce** by copying the example Team, changing one role description and one Team rule to distinct markers, and building candidate A. Add a second customization and build B from the same source. Verify A is unchanged, then start separate host sessions for A, B, and A again. Compare markers and plugin source or digest in the host. Repeat the same short task with native project Agents and count the editing and verification steps.

**Expected** source customizations survive each build, only the selected candidate's marker set is active, and switching back does not overwrite later source edits. Compare the number of places a cross-role rule must be edited and the extra build time against the native flow.

**Actual** source protection, explicit conflict choices, and separate candidate projection have offline evidence. Native reload/rollback and user-value comparison are pending. Full GUI editing and bidirectional storage are deferred until a supported source interface and a concrete user benefit are demonstrated.

**Done when** the versioned trace reports expected/observed marker sets, candidate digests and an operation comparison. Repair a specific loss or reload error if found and document cases requiring a fresh session.
