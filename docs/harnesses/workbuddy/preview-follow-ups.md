# WorkBuddy preview follow-up issues

These drafts are ready to file once the maintainer coordinates issue creation. Use a disposable project and synthetic text when collecting evidence.

## Verify desktop discovery and reload for project commands, Agents and rules

- **Reproduce** — Build and extract the project preview into a new folder. Open it as the project working directory and trust only that directory if prompted. Start a new code development task. Type `/crewbee-general-team` without submitting to check discovery. Repeat in restricted mode and in a second project. In a permitted test, add unique markers to two Agent profiles and the rule, then start a fresh task to verify the selected definitions and rule load. Change the markers and repeat in another new task.
- **Expected** — The command is listed only for the intended trusted project. The two Agent identifiers, their source files and the matching rule can be independently confirmed. Edited definitions load in a new task. Switching projects does not leak the first project's files.
- **Actual** — Archive shape, names and checksums pass offline. Official documentation describes discovery and trust behavior. The desktop discovery, effective Agent and rule sources, and reload have not been captured. A slash suggestion alone proves only command discovery.
- **Done when** — Record host version, OS, project mode, trust status and the exact observable results for both projects, including a comparison before and after modification. Document version or region restrictions and any steps requiring a model.

## Verify the exported workflow's native delegation and review behavior

- **Reproduce** — After discovery is confirmed, submit a permitted task with two small synthetic inputs that specify independent exploration and review. Compare the visible role IDs and actual task results against the archive and its policy.
- **Expected** — An available Agent performs each delegated step, hands back role-specific evidence, and the work visibly distinguishes review from execution. If delegation is unavailable, the result names the missing role and incomplete checks.
- **Actual** — The ZIP carries role and rule prompts, with explicit omission of runtime and permission bindings. Native delegation, concurrency, review status and host enforcement are unverified.
- **Done when** — Record separate role evidence or document the exact host limitation and the supported manual workflow. Verify direct or parallel execution only if the client exposes evidence for it.

## Identify the supported private Expert Team import and update contract

- **Reproduce** — Compare the official Expert Team specification and its downloadable example. Check for a documented private install, saved-definition readback, version selection and rollback entry in the intended WorkBuddy desktop version.
- **Expected** — Official instructions identify the accepted settings filename, import path, stable identity, replacement behavior and how local changes are preserved.
- **Actual** — The specification names `settings.json` while the checked template includes `setting.json`. No documented end-to-end private import and update contract has been confirmed.
- **Done when** — Attach official documentation or reproducible results in an isolated client. Add an installer only after the public contract and non-overwrite behavior are established.
