# CodeBuddy Code preview follow-up issues

These drafts are ready for maintainers to file after checking for duplicates. Use an isolated CodeBuddy workspace and a public read-only fixture in reproductions. Record the CLI version and platform, adapter version, Team ID, mode, and archive SHA-256. Sanitize logs before sharing.

## 1. Verify a supported CLI binding for the plugin Leader

**Reproduction.** On Windows CodeBuddy Code 2.187.0, load the `buddy-review-team` Owner plugin with `--plugin-dir`. Try `--agent crewbee-buddy-review-team:buddy-review-leader`. In a second isolated run, use a disposable plugin copy with root `settings.json` containing `{"agent":"buddy-review-leader"}` and omit the flag. Use an authorized ACP empty session or another public host identity surface. Check the active ID and source.

**Expected.** The host reports the exact plugin Leader as the active Agent with the plugin as its source, or rejects the binding explicitly.

**Observed.** The qualifier appeared as `defaultAgentName` when passed via the CLI flag. The eligible Web dispatch catalog contained only `cli`. A bare key in plugin settings was discovered and the dispatch default stayed `cli`. ACP initialization succeeded, but `session/new` returned `Authentication required` before exposing the actual role.

**Completion criteria.** Document and verify one supported binding or an explicit host rejection. Include positive and unknown-ID cases. Show that another similarly named role cannot satisfy the check. Keep the Team start skill gated until the effective identity can be confirmed. [Official CLI reference](https://www.codebuddy.cn/docs/cli/cli-reference) · [Official ACP integration](https://www.codebuddy.cn/docs/cli/acp)

## 2. Verify member identity, parallel work, handoff and independent review

**Verification.** After Leader binding is verified, use the Owner example on two small public code files. Capture distinct task and session IDs for Explorer and Analyst, qualified role IDs, overlapping execution, the Owner forwarding both results, and a separate Reviewer checking the evidence. Try one unavailable role and one write request in the read-only fixture.

**Expected.** Both assigned members run under their projected roles and the Reviewer receives both results. The out-of-contract calls are rejected. The Owner describes checks only after observed completion.

**Observed.** The native plugin loader reported four Agent entries. Per-member execution, model behavior, tool and permission enforcement, and live handoff were not exercised. Hook-unit checks do not establish caller identity or host execution.

**Completion criteria.** Attach sanitized native traces for two independent members and the review handoff. Document actual enforcement and any fallback or refusal. Track direct-preview peer messaging separately from the Owner path.

## 3. Define Web Leader selection and a single editable Team source

**Reproduction.** Load the verified Owner example, inspect the public `GET /api/v1/jobs/dispatch-context` response, and compare it with the inline plugin registration and expected Leader ID. When a supported route exists, use an isolated Web client to change one role and one Team rule and observe effective state before and after restarting.

**Expected.** The enabled plugin Leader is selectable by exact ID and source. Saved changes have a documented scope and refresh rule. A new generated version preserves the user-owned Team source and provides explicit conflict feedback when relevant.

**Observed.** The plugin registered and the dispatch catalog lacked its Leader. The documented plugin setting did not change the tested dispatch default. An ordinary project role refreshed only after a process restart. The tested dotted settings key returned 404. No Web Team editing loop was run.

**Completion criteria.** Identify a public selection and persistence contract, verify complete save/reload behavior without maintaining duplicate roles, and document the actual scope of the single source and rollback. Defer the Web integration until that path exists.

## 4. Diagnose unknown source constraints before CodeBuddy projection

**Reproduction.** Copy the example Team and add an unknown nested runtime, mission or policy field intended to restrict behavior. Pack it and compare the source with the normalized contract and projected role prompt.

**Expected.** Unsupported or unknown constraints are preserved or rejected with a location-aware diagnostic before an archive can be mistaken for an enforced contract.

**Observed.** Shared normalization can omit unknown nested constraints. The CodeBuddy preview keeps the original source untouched, but its normalized projection is not a backup. The shared strict Markdown body checks cover a different boundary.

**Completion criteria.** Agree on a shared strict-source or unknown-field contract, add regression cases for each affected field group, and make the adapter surface any resulting diagnostics. [Existing integration request](integration-requests.md)
