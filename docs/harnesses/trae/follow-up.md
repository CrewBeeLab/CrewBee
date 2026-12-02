# TRAE preview follow-up

The offline export is available for early feedback. These checks do not block delivering the candidate archive. Native Team runtime support remains unverified.

## Verify TRAE China discovers the exported members

- Setup: a clean test project, supported TRAE China desktop version, and the three native member files from the candidate manifest.
- Steps: enable Subagents where required, open the project, attach start.md to the built-in Agent, and request a read-only inspection with independent review.
- Expected: actual member identities match the manifest, assigned members read their scope, and the Reviewer reads source evidence independently.
- Current result: the archive produces the expected three files. No native client run has established discovery, selection, or dispatch.
- Completion: record the client version, file hashes, discovered identities, dispatch and review evidence, and any unsupported behavior. Login and GUI time are arranged by the tester.

## Verify edits and version replacement preserve user changes

- Setup: keep original source, export v1, and installed file copies. Modify one installed file and one source rule, then export v2.
- Steps: compare installed/v1/v2 files, retain manual changes, install the resolved version, restart or refresh the native client, and restore v1.
- Expected: deliberate changes are preserved and the selected native roles use the intended revision after refresh and rollback.
- Current result: offline export refuses overwrites and preserves independent source files. No automatic merge or GUI-to-source writeback is provided.
- Completion: publish a redacted native reproduction with the actual refresh path and verify both user changes and rollback.

## Establish a supported full Team lifecycle

- Current gap: public evidence has not established nested Leader dispatch, direct member communication, GUI/file identity mapping, or safe automatic upgrades.
- Next step: evaluate documented native APIs and an existing-user workflow before expanding runtime integration.
- Completion: identify a supported mechanism and show a repeated Team workflow with lower maintenance overhead than manually maintaining the same native files.

Report findings in English at https://github.com/CrewBeeLab/CrewBee/issues and include the candidate commit and SHA-256.
