# CrewBee for Gemini CLI

This preview packages a CrewBee research Team as a native Gemini CLI Extension. The main session acts as Leader and delegates to explorer, analyst, and independent reviewer. The tested host is Gemini CLI `0.71.1` with Node.js 24 on Windows.

## Build or unpack

Successful runs of the [Gemini CLI preview workflow](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-gemini-cli-ci.yml) provide `gemini-cli-preview-ubuntu-latest`, `gemini-cli-preview-windows-latest`, and `gemini-cli-preview-macos-latest` artifacts. Each includes the Extension archive and its SHA-256 file. Check the run's source commit before downloading. These jobs verify packaging on each OS; they do not run the Gemini host, authenticate, or exercise model collaboration.

From a checkout with CrewBee dependencies installed, build into a new path:

```sh
node scripts/harnesses/gemini-cli/cli.mjs pack --team-dir integrations/gemini-cli/teams/research-team --communication owner-relay --out integrations/gemini-cli/.artifacts/research-team-preview
```

The command creates an Extension directory, a `.tar.gz` archive, and a SHA-256 file. Choose a fresh output name for each build. The destination filesystem needs hard-link support.

If you received an archive, verify the SHA-256 against its accompanying file, then extract into a new empty directory. Use the directory that directly contains `gemini-extension.json` in the install command. The editable Team source lives in the repository.

## Install and select

Review the generated `GEMINI.md`, role definitions, Hook, Policy, and `crewbee-projection.json`. In a terminal with Gemini CLI and Node.js available:

```sh
gemini extensions install "<absolute path to the generated or extracted directory>"
gemini extensions list
gemini --extensions crewbee-research-team
```

Read the host's folder trust and Extension consent prompts. Enable one CrewBee Team in the session, with subagents and Hooks enabled. In the new session, open `/agents` to find `research-explorer`, `research-analyst`, and `research-reviewer`. Use `/memory show` to inspect the Leader context. Start with a read-only task:

```text
/crewbee:research-team Compare the setup and verification instructions in docs and the root README. Cite any discrepancies and ask the reviewer to check the findings.
```

The Leader relays handoffs through the host's subagent calls. Treat review and parallel execution as observed only when the host output shows the corresponding calls and results. The preview's roles request read-only file tools. Host trust, user or admin settings, and Hook availability still affect enforcement.

## Customize, update, or remove

1. Copy `integrations/gemini-cli/teams/research-team` into a separate source directory. Edit the Team manifest, policy, or role profiles there. Keep matching role IDs and references, and keep the source under version control or back it up.
2. Build with your copy as `--team-dir` and a new `--out`. Inspect the generated change and save the previous source, Extension directory, and checksum. To preserve edits already made in installed or generated files, apply them to your source copy before rebuilding.
3. Verify the new directory in an isolated profile first. Close old Team sessions, uninstall the installed Extension, install the new directory, and open a fresh session. To roll back, reinstall the saved directory for the previous version. The source stays in its separate directory. There is no automatic merge of local edits made to installed files.
4. To remove the Team, run `gemini extensions uninstall crewbee-research-team` and confirm with `gemini extensions list`. Save locally edited files before uninstalling. Review any separately saved host overrides in the host settings.

Gemini's `/agents config <name>` edits host model and execution overrides. Keep track of those overrides separately from the CrewBee source. Team-wide configuration uses the source files. IDE and TUI editing still need end-to-end validation.

## Known limits and feedback

An isolated Windows check installed and discovered this Extension, parsed all three native roles, and uninstalled it while preserving the extracted source. Allow the installer to finish after confirming the prompts. The observed install took about 22 seconds. Runtime collaboration, Hook and Policy decisions, upgrade and rollback in the host, and GUI customization remain follow-up validation.

The preview supports one explicit Team and Owner-relayed handoffs. Member-to-member messaging, nested delegation, session restoration, and a persisted review gate are deferred. The adapter rejects unsupported runtime bindings it can identify. Keep the original Team files and verify any unknown constraints before relying on them.

Report reproducible issues with the CrewBee commit, Gemini CLI and Node versions, OS, the command and exit status, and redacted logs or a small sample Team. Use [CrewBee GitHub Issues](https://github.com/CrewBeeLab/CrewBee/issues). See the [Gemini CLI Extension reference](https://geminicli.com/docs/extensions/reference/) for the host's lifecycle commands.
