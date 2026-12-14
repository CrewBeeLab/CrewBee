# Gemini CLI preview follow-up issues

These drafts describe the preview at PR [#19](https://github.com/CrewBeeLab/CrewBee/pull/19). Coordinate filing with the [cross-harness preview tracker #26](https://github.com/CrewBeeLab/CrewBee/issues/26). Use a disposable workspace and Gemini CLI profile for lifecycle and policy checks. Share only redacted output and non-sensitive fixtures.

## Make the isolated lifecycle check repeatable across supported desktop platforms

- **Reproduce:** Build or unpack the sample archive. Use Gemini CLI `0.71.1` and Node.js 24 in a disposable Windows profile. Confirm the local-source trust and Extension prompts. Run `gemini extensions install "<directory>"`, `gemini extensions list --output-format json`, `gemini extensions uninstall crewbee-research-team`, and list again. Record elapsed time, exit status and both output streams. If install times out, check whether files were copied and whether a fresh list sees the Extension before retrying.
- **Expected:** Install exits successfully after confirmation. The Extension is active, all three native roles are listed, and uninstall removes the installed copy while preserving the extracted source.
- **Observed:** An initial Windows run exceeded an 18-second deadline. The preview archive retest on Windows finished at about 22 seconds with exit 0. Both discovery and uninstall also exited 0, and the extracted source remained intact. Other platforms still need the same check. See the [status record](status.md).
- **Done when:** Run isolated install, list and uninstall with a documented deadline on Windows, Linux and macOS. Record the host and Node versions, exit status, timings and any platform-specific prerequisite.

## Verify Leader selection, handoff, independent review, and cancellation in a live session

- **Validate:** Start `gemini --extensions crewbee-research-team` in a small read-only sample repository. Use `/agents` and `/memory show` to check registration and context. Send two independent source-reading tasks using `/crewbee:research-team`; pass the results to the reviewer through the Leader. Repeat with a separate request and cancel it.
- **Expected:** The main session presents the Team context and three specified roles. Independent calls can overlap. The reviewer receives the findings after both research calls. Cancellation has documented effects on active subagents and subsequent requests.
- **Observed:** The official host parsed the three Markdown roles, listed the Leader context and Hook, and surfaced the tools and model configuration. The model, interactive registry and observed time overlap were outside the preview test.
- **Done when:** A redacted session trace shows registered role identities, overlapping calls with durations, the reviewer handoff and result, and evidence from the cancellation attempt. Record any host limitations and the tested version.

## Verify Hook and Policy decisions in a native session

- **Validate:** Use a clean Gemini CLI profile with Hooks and subagents enabled. Start from the sample Team, then use a separate source copy to define an explicit ask rule on a read tool for one role. Compare a permitted read and an attempted delegation to an Agent outside the Team in that disposable fixture. Record policy scope and Hook status alongside sanitized output.
- **Expected:** The read can proceed subject to host approval, the explicit rule produces its documented approval outcome, and the boundary rejects out-of-Team delegation while the Hook is active. Report what happens when the Hook is disabled or fails to start.
- **Observed:** Gemini CLI discovered the generated BeforeTool Hook. The stock Team contributes no explicit Policy decision rows, so discovery alone gives no evidence of an approval or denial in the host.
- **Done when:** Document observed decisions, host setting prerequisites, and how a user can tell when the boundary is inactive. Cover policy precedence and Hook failure without describing the Extension as a security sandbox.

## Preserve custom source and native overrides through update and rollback

- **Validate:** Copy the sample source, add a recognizable rule and role change, generate a fresh Extension, and install in a disposable profile. Set a native reviewer override through `/agents config research-reviewer`. Generate another revision and replace the installed copy using the preview runbook. Reinstall the previous saved directory and inspect the role, rule and override at each stage.
- **Expected:** Source files and prior archives remain available. The new artifact reflects the new source; the reinstalled artifact reflects the prior source. Any independent host override is observable and its lifetime is documented.
- **Observed:** Local projection checks preserve source edits and reject overwriting outputs. Earlier rollback used fixtures, and the TUI, override application and host replacement sequence were not tested.
- **Done when:** Record installed content, effective overrides and source hashes across both replacements. Document native uninstall behavior and any manual step needed to preserve or reset an override.

## Diagnose unknown executable constraints in strict Team input

- **Reproduce:** In a disposable Team copy, add an unknown key under a runtime model, mission, or Team policy mapping and run the preview build. Compare the source and resulting normalized contract. As a separate control, add an Agent Markdown body heading that collides with a frontmatter key.
- **Expected:** The loader diagnoses a field that appears to constrain execution when the current host or schema cannot apply it. The source remains intact.
- **Observed:** The merged shared strict-body fix reports a colliding heading. It does not define a general strict source schema for all nested fields. Unknown runtime or policy entries can disappear during normalization.
- **Done when:** Agree a shared contract for unknown executable fields, add a regression fixture, and document which keys are preserved, ignored with diagnosis, or rejected. Coordinate against any existing shared loader issue before filing, since the fix belongs upstream of the Gemini adapter.
