# CrewBee Team exporter for TRAE China

This experimental offline exporter targets the TRAE China desktop Subagent file interface. The archive is ready for early adopters. Native discovery, GUI editing, and live collaboration await user feedback. International TRAE supports preview export only.

## Get the candidate

Download the artifact from a successful `harness-trae-ci` run on the PR commit, then check the archive SHA-256 against the adjacent `.sha256` file. Extract the tar.gz into a new directory. The package contains its own bundled CLI, sample Team, licenses, file checksums, and documentation. Running the archive needs Node.js 20 or later. Building from source additionally needs the repository dependencies and `tar`.

## Export and try the Team

Run these commands from the extracted `crewbee-trae` directory. Choose new output paths each time.

```powershell
Copy-Item -Recurse example-team ../my-team-source
node cli.cjs --team ../my-team-source --out ../my-team-preview
node cli.cjs --team ../my-team-source --out ../my-team-native --mode native --acknowledge-owner-policy
```

1. Edit `team.manifest.yaml`, `team.policy.yaml`, and Agent Markdown in your source copy. Keep this directory under version control. The supplied example has Chinese role instructions that can be customized.
2. Inspect `capability-report.json` in the preview. Resolve unsupported constraints in the source. Native export rejects errors. Omitting `--team` selects the embedded Coding Team, whose host-specific constraints prevent native export.
3. Review the native output's `manifest.json` and the three files under `.trae/agents/`. Compare each filename with the target project's `.trae/agents/` and copy only files whose names are unused. Retain the output directory and its checksums as the installation record.
4. In TRAE China, enable the Subagents feature under Settings > Beta if required by your client version. Open the project, select the built-in Agent, attach the exported `start.md`, and describe the task. The built-in Agent handles member dispatch. A custom Leader cannot provide nested dispatch in this mapping.
5. Ask for a read-only repository inspection with structure and test findings and independent review. Observe which actual subagents execute and report unexpected behavior through the issue link below.

## Customize, update, and remove

The source copy is the editing source. Export each revision into a fresh staging directory. Compare new files against both the installed files and the previous export before replacing anything. If an installed file differs from the previous export, preserve it and incorporate the desired changes into your source first. Keep the previous source and export for manual rollback. The JSON snapshot is normalized data and does not preserve source comments.

To remove the candidate, compare each installed file listed in `manifest.json` with the previous export and remove only matching files. Preserve modified files for review. Keep your source Team. The exporter refuses existing output directories and live `.trae` paths.

## Limits and feedback

Owner routing and review rules are prompt instructions. The exporter does not enforce concurrency, review completion, direct member messages, or runtime identity. Candidates retain `runtimeVerified=false`. Full Team integration remains deferred until supported interfaces and useful user workflows are demonstrated. Early archive delivery does not require completing the full G1–G6 acceptance plan.

[Report a problem](https://github.com/CrewBeeLab/CrewBee/issues/new) with the PR commit, archive SHA-256, TRAE edition/version, OS and Node version, export command, expected result, and redacted error or discovery result. Omit credentials and private Team content. The package includes `docs/follow-up.md` with specific pending checks.

## Build from source

```powershell
npm ci --ignore-scripts
node node_modules/typescript/bin/tsc -p integrations/trae/tsconfig.json
node scripts/harnesses/trae/pack.mjs
node scripts/harnesses/trae/verify-archive.mjs --candidate <delivery-directory>
```

The packer builds into an exclusive directory, creates the archive, verifies all extracted files, and runs the extracted CLI against the example. Use the path returned by the packer, under `integrations/trae/.artifacts/release-*/delivery`. See the packaged `docs/release.md` for the GitHub prerelease plan, independent version, and review steps.
