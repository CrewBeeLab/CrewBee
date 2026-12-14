# GitHub Copilot preview follow-ups

Each item below can be filed independently after checking the [CrewBee issue tracker](https://github.com/CrewBeeLab/CrewBee/issues). Keep client version, plugin version, source digest, and sanitized output with the report.

## Verify native CLI discovery, source attribution, and uninstall

- Steps. With a verified official CLI, create a disposable Git workspace and isolate both `COPILOT_HOME` and `COPILOT_CACHE_HOME`. Unpack the example. Run `node "<plugin>/launch.mjs" --check`, then start `copilot --plugin-dir "<plugin>"` without a task. Inspect `/agent` and `/env` and select the Leader. Repeat with a conflicting local `copilot-demo-leader.agent.md`, then with a persistent install. Uninstall it by the name returned by `copilot plugin list`.
- Expected. Four matching IDs are attributable to the intended plugin, the Leader is selectable, a conflict can be diagnosed, and the plugin and its roles disappear after uninstall and session restart.
- Observed. The packaged preflight reports exact role IDs and rejects documented local conflicts. A complete verified CLI was unavailable in this worktree, so native discovery, install, and removal remain unobserved.
- Done when the report includes sanitized host evidence for IDs, plugin source, conflict behavior, install, and uninstall, plus the actual version. Stop and record any authentication requirement.

## Verify optional hooks, Fleet, and independent review on a harmless project

- Steps. After discovery passes, use the demo Leader and a disposable project with one function and one test. Submit a read-only inspection via the launcher and compare task records with local hook evidence. Observe independent Explorer and Analyst assignments, handoff to Reviewer, and the Leader's final report. Record any inactive hook or denied operation using sanitized IDs and status only.
- Expected. The host resolves the hook script, records the intended agents and overlapping independent tasks, and receives the review before the Leader finalizes. The documented approval behavior is visible, including what happens when an expected hook is absent.
- Observed. The generated config and simulated hook inputs have been tested locally. Host placeholder expansion, actual task overlap, result delivery, and review independence remain unobserved.
- Done when one authorized native run records hook activation, distinct role identities, task evidence, handoff, and the real approval behavior. Record unsupported capabilities explicitly if the host cannot expose them.

## Verify VS Code projection, profile edits, and upgrades

- Steps. Arrange a GUI session. Prepare fresh user-data, extensions, and shared-data roots, verify isolation, and let the user handle any trust and account actions. In Agent Customizations inspect the role source. In an explicitly separate native fork, edit and save one role, change a Team rule at its CrewBee source, rebuild into a new directory, compare snapshots, then reload and roll back.
- Expected. The IDE selects the intended Leader and retains the separate custom snapshot. Old and new generated revisions remain distinguishable, and conflicts are explicit before any replacement.
- Observed. VS Code 1.147.0 showed the Customizations entry, then stopped at sign-in and Restricted Mode. The shared-data cause was identified and the three-root launcher inputs were prepared offline. The byte-level upgrade audit works offline. Native role loading, GUI edits, and rollback are pending.
- Done when one arranged session captures role provenance, the changed role and rule after reload, and preserved custom content after rollback.

Cloud execution and a dedicated Team editor remain deferred. Consider a separate proposal when there is an official integration path and a concrete workflow to validate.
