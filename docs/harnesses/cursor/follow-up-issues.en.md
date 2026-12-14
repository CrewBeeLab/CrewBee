# Cursor and Grok Build preview follow-ups

These drafts are ready for issue triage. They cover host validation and extensions beyond the packaged desktop and legacy CLI preview.

## Verify Coding Team discovery and activation on desktop and legacy CLI

**Steps.** In an isolated project, record OS, host name and exact build, and archive commit. Verify the extracted archive. Test desktop Customize import of `plugin/`, the packaged project layout, and a separate legacy `cursor-agent --plugin-dir` session where the option is available. Load one layout at a time. Find `/crewbee-coding-team` and try one-turn Skill attachment and Custom Mode where available. Reload before repeating with a modified identifier, then uninstall.

**Expected.** Each documented route discovers the matching Team Skill and subagents once. A new session picks up the scoped change. Uninstall removes the entry while preserving unrelated assets.

**Actual.** Format, archive and project installer have offline checks. No native discovery result or accepted host build is recorded.

**Done when.** Record a reproducible pass or a documented host and version limitation for each route. Update the quickstart to match the observed commands and refresh behavior.

## Verify the Owner relay, independent review, and read-only boundaries

**Steps.** Start the Coding Team in an approved test project. Give the Owner two independent read-only inputs. Ask it to dispatch two native subagents and relay their results to a third reviewer. Record native task IDs, lifecycle, intervention controls and a separate read-only boundary check. Compare with the same task using directly configured native roles.

**Expected.** Native evidence shows independent runs, correct handoff and review. The user can observe and intervene. The reviewer cannot perform a disallowed write on the tested host.

**Actual.** Emitted profiles and Team policy have offline checks. Native parallelism, permissions, intervention and comparative workflow cost are unmeasured. Team policies are advisory.

**Done when.** Record verified behaviors and limits in a redacted, versioned evidence file. Keep strict mode blocked for unmet hard boundaries.

## Validate custom Team updates and cleanup in the host

**Steps.** Copy General Team and add distinct markers to a role and Team rule. Prepopulate one projected file byte-for-byte in a disposable project. Install and inspect the receipt. Modify a generated file, generate the next preview and compare the conflict plan. Perform manual cleanup while preserving the modified file. Test host reload after each change.

**Expected.** Both markers reach the matching native Skill or role, changes require reviewed replacement, and cleanup leaves pre-existing and modified assets intact. The raw Team remains available for rollback.

**Actual.** Offline conflict, restoration and receipt ownership tests cover the file behavior. Host refresh and GUI edits are unverified. The normalized snapshot can omit unsupported fields.

**Done when.** Record a versioned host walkthrough for update and cleanup. Document how to reconcile manual edits and keep the original source. Track shared diagnostics for unknown constraints separately.

## Evaluate an adapter path for Grok Build Terminal UI

**Steps.** In a disposable project and profile with a supported `grok` build, compare its documented `.grok` plugin and subagent entry points and opt-in Cursor compatibility paths. Check whether the Skill and subagents are discoverable and which fields affect runtime. Keep this independent from legacy `cursor-agent` checks.

**Expected.** The TUI has a reproducible discovery mechanism and role mappings backed by native evidence. Document any compatibility flag and unsupported policy before adding a delivery route.

**Actual.** This preview provides `.cursor/` project files and a `.cursor-plugin/plugin.json` layout. The rebranded TUI has separate configuration and discovery paths. Parity with these artifacts is unknown.

**Done when.** Record supported inputs and an evidence-producing test, then decide whether to add the TUI path. Hosted Cloud Agents and Projects remain separate scopes.

[Host transition announcement](https://forum.cursor.com/t/cursor-is-now-grok-build/179623) · [Terminal UI skills and plugins](https://docs.grok.com/build/features/skills-plugins-marketplaces)
