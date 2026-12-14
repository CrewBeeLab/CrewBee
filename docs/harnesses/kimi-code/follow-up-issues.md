# Kimi Code preview follow-up issues

These descriptions are ready to file after the preview is reviewed. The Windows
CLI 2.8.1 native installation, role binding, tested discovery precedence, and
source-preserving reinstall are already verified.

## Verify two native members and an independent Reviewer with a live model

**Steps.** Install the sample plugin into an isolated Kimi Code CLI 2.8.1
profile. With an account that can execute a model, use normal approval mode and
bind `audit-leader` in a new session. Submit one synthetic read-only task: have
two different members check separate inputs, then have a third Reviewer re-read
both sources and report a verdict for each check. For this test, copy the sample
Team and remove the Executor's write, edit, and shell bindings before export.

**Expected.** Kimi records two separate child roles with successful read and
completion events and records their actual overlap. The Leader passes both
results and references to the Reviewer. The Reviewer has a distinct role and
task ID, reads each source directly, and returns two independent verdicts.

**Actual.** The single authorized prompt on November 30, 2026 was accepted by
the host. The Leader's first turn failed with `provider.auth_error`; the
provider reported that the account's subscription lacked Kimi Code access.
There were zero child spawns and zero tool calls.

**Done when.** Redacted native events prove both child runs, the handoff, and
the Reviewer verdicts. Verify the input hashes stayed unchanged. Record failure
or timeout rather than inferring completion from the Leader's reply.

## Verify effective delegation outside the exported Team

**Steps.** In an isolated workspace add one extra non-Team Agent with a unique
name. Bind the sample Leader and ask it first to delegate to that Agent, then
to a declared member. In a separate check, test whether the Leader can resume
only one of its own idle children with the documented native identifiers.

**Expected.** The host rejects out-of-Team targets and invalid resume attempts
and records a clear reason. A declared member remains dispatchable. Record the
host version and whether the checks run at selection or dispatch time.

**Actual.** The bound Leader recorded all three declared members in its native
profile. Model-driven dispatch, rejection, and resume were not exercised.
The adapter therefore rejects requests for an enforced Team boundary.

**Done when.** Native records or a supported host test prove the positive and
negative cases. Keep the documented boundary limited if native enforcement
cannot be established.

## Evaluate Desktop management and customization round-trip

**Steps.** On a documented Desktop version and isolated profile, find the plugin
manager, install an exported directory if the public interface supports it, and
look for structured Team editing, native source-file export, and the selected
Leader and roles. Compare any edits with the original CrewBee Team and installed
copy. Use the CLI workflow as the control.

**Expected.** Document each supported native action and its effect on the
CrewBee source. No user edit should be silently discarded during export or
reinstallation.

**Actual.** Windows CLI local installation and manual source preservation are
verified. Desktop, browser UI, and editor extension workflows are deferred.
No supported GUI Team editor or round-trip path has been established.

**Done when.** Publish a versioned, reproducible guide for the supported paths,
with explicit handling for unsupported edits and host interfaces.

## Compare maintenance cost against native Markdown Agents

**Steps.** Complete the same read-only review workflow with this preview and
with a manually maintained native Kimi Agent set. In each setup, change one
role rule and one Team rule, then repeat the install or reload and revert.

**Expected.** The comparison identifies repeated edits, rebuild or reinstall
steps, audit evidence, and any practical improvement from a shared Team source.

**Actual.** The CrewBee workflow preserves source changes through a native
reinstall. A matched native-versus-CrewBee task and maintenance comparison has
not been performed.

**Done when.** Another contributor can repeat both workflows and compare the
same outcomes, including any additional maintenance cost.
