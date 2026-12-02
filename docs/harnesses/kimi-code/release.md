# Kimi Code preview release preparation

The repository-owned Audit Team ships as an installable Kimi Code plugin ZIP.
Windows and Ubuntu packaging CI use the same local build. Kimi Code CLI 2.8.1
on Windows is the historical native validation baseline. See the
[user guide](../../../integrations/kimi-code/README.md) and
[validation status](status.md).

## Build and inspect

From the root of an isolated checkout, use Git, Node.js 22.19 or later,
Python 3.10 or later, and the repository dependencies.

```sh
node scripts/harnesses/kimi-code/verify.mjs
```

The script typechecks and builds the adapter in isolation, runs the Kimi
contract tests, projects the repository example, and verifies the generated
folder and final ZIP. It prints a fresh
`.artifacts/harnesses/kimi-code/build-*/release-candidate/` directory with:

- `crewbee-audit-team-0.1.0-preview.2.zip` and its `.sha256` sidecar.
- `verification.json` tying the archive digest to the checkout commit and
  recording local checks and checkout cleanliness.
- `release-plan.json` with separate GitHub Release and official catalog blockers.
- `release-notes.md` with installation, permission, and reviewer information.

The ZIP contains a root `kimi.plugin.json`, four Agent Markdown files, the
start command, README, provenance, and the actual repository MIT license.
The release sample declares its author, license, and display information.
Custom Team exports retain their source owner's license choice. The ZIP
verifier checks the checksum, archive inventory, regular-file entries,
JSON and plugin schema, exact MIT notice, and each declared file digest.
The checksum checks integrity. Review the build's source separately.

The workflow uploads only the five files listed above. The build also leaves
the exported `plugin/` directory and CLI in the parent directory for local
customization. The installed plugin requires no CrewBee service or Python.
The CI job has read-only repository permission and runs no Kimi session.

Use the same preflight without generating any files:

```sh
python scripts/harnesses/kimi-code/release.py --archive <candidate-zip> --tag crewbee-kimi-code-v0.1.0-preview.2
```

The tag defaults to the version in the archive. Exit `0` means the local checks
passed. GitHub and marketplace can still be `blocked` with next actions in JSON.
Missing or invalid materials and tag mismatches return exit `1`. The script
makes no network requests and requires no publisher identity. If manually
preparing another clean candidate, `--write-review-materials` creates the two
review files alongside the ZIP and refuses to overwrite them.

Developers can also package a generic CrewBee projection locally:

```sh
python scripts/harnesses/kimi-code/package.py <generated-plugin-directory> <new-output.zip>
```

The packager validates the inventory and file hashes before exposing a ZIP.
It rejects links, altered files, and existing targets. It stages the archive
in the destination directory, verifies the ZIP, and uses create-only hard
links for the checksum and ZIP. A filesystem without hard-link support fails
closed. Sorted entries and fixed timestamps give repeatable bytes within the
same Python/zlib environment. Use the checksum from the actual asset on other
environments.

## GitHub distribution after approval

1. A maintainer reviews the source and authorizes the exact clean commit and
   version. Rebuild from that checkout and verify the Windows/Ubuntu CI
   results, release plan, and asset digest. If the checkout was dirty or used
   a PR merge test commit, prepare the actual release from the approved commit.
2. Check GitHub Releases and remote tags for an existing version. Use
   `crewbee-kimi-code-v<preview-version>` and keep the proposed tag identical to
   the plan. The root `v*` namespace triggers CrewBee's npm publish workflow.
3. An authorized maintainer creates a draft prerelease with the verified ZIP
   and SHA-256 file as its two assets. Use the approved source SHA as the tag
   target. After checking both uploads and the notes, publish it as a
   prerelease with Latest disabled. [GitHub CLI release flags](https://cli.github.com/manual/gh_release_create)

   ```sh
   gh release create <planned-tag> <candidate-zip> <sha256-file> --repo CrewBeeLab/CrewBee --target <approved-full-sha> --draft --prerelease --latest=false --notes-file <reviewed-release-notes>
   ```

4. Before announcing it, verify the checksum of the exact downloaded asset and
   install that asset's direct HTTPS URL in an isolated Kimi Code CLI profile.
   Test role binding and removal. If direct URL installation fails, record the
   error and use the documented local-directory installation for preview
   distribution. Keep prior assets and independent Team sources for rollback.
   The monorepo's repository or tag page resolves to a source ZIP in Kimi.
   Use the actual attachment URL or its extracted plugin root.
   [Kimi CLI plugin sources](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins#installation-and-management)

## Official catalog

As of 2026-12-03 the Kimi Code plugin manager documents Official, Curated and
Custom sources. Its public documentation and CLI 2.8.1 source establish local
and remote installation and the manifest fields used in the candidate.
The available personal-plugin review form follows the Kimi Work Desktop
Personal workflow. A public Kimi Code-specific submission mechanism and
cross-listing from Kimi Work are unconfirmed.
[Kimi Code plugin docs](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins)
· [CLI 2.8.1 manifest parser](https://github.com/MoonshotAI/kimi-code/blob/62402f1/packages/agent-core-v2/src/app/plugin/manifest.ts)
· [Create a personal plugin](https://www.kimi.com/en/help/plugins-and-skills/create)
· [Kimi review form instructions](https://www.kimi.com/en/help/plugins-and-skills/publish)

Before applying, ask Kimi to confirm the target client, eligibility of the
external ZIP, and required evidence. If Kimi confirms the Work route, a
maintainer with a Kimi account opens the personal plugin's details, selects
the publication application in the feedback form, and supplies a contact
email. Review the generated notes, immutable source and ZIP links, tool
permissions, and native test evidence before sending. The public process
describes human review. No marketplace publication is wired into CI.
