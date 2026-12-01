# CrewBee for Cursor and Grok Build desktop

This preview packages the CrewBee Coding Team as a host Skill and custom subagents. It also includes the editable General Team template and a bundled Node CLI for preparing project files. The archive and offline project workflow have automated checks. Host discovery and model execution need separate verification.

| Surface | Preview entry |
| --- | --- |
| Grok Build desktop (formerly Cursor) | Import the native plugin through Customize, or use project `.cursor/` files. Availability depends on your build and local import policy. |
| Legacy Cursor CLI (`cursor-agent`) | Pass the extracted plugin folder to `--plugin-dir` if your installed build lists the option in `--help`. |
| New Grok Build Terminal UI (`grok`), hosted Cloud Agents, and Projects | Deferred. The new TUI uses different discovery paths, and cloud/Projects are separate host surfaces. |

[Official desktop plugin reference](https://docs.grok.com/build/agents-window/reference/plugins) · [Official terminal documentation](https://docs.grok.com/build/features/skills-plugins-marketplaces)

## Install and choose the Coding Team

1. Download a `cursor-preview` artifact from the PR Checks, extract the inner `crewbee-cursor-*.tgz`, and open the resulting `crewbee-cursor` folder. Use Node.js 22 or newer for the bundled CLI. Keep the `.sha256` file to check the original archive.
2. Read `plugin/crewbee-diagnostics.json` and run `node crewbee-cursor.mjs verify --from plugin` from that folder.
3. In desktop Customize, choose **Import from Disk** if available and select the inner **`plugin/`** directory. For local-folder discovery, copy that directory's contents to `~/.cursor/plugins/local/crewbee-coding-team/` and reload the window. Review any existing directory before copying and use only one installation of this Team at a time.
4. In a new chat in the intended project, search for `/crewbee-coding-team`. Choose the Skill for one turn or use the host's Custom Mode shortcut (`Alt+Enter` on Windows) to keep it active. The Skill defines the parent Owner. The custom subagents are separate delegation targets.

For a temporary legacy CLI session, run this from your project and pass the absolute path to the extracted plugin folder:

```sh
cursor-agent --plugin-dir "/absolute/path/to/crewbee-cursor/plugin"
```

The packaged `project/` folder is an alternative for the same Coding Team. Use it as `--from` for `plan-install` and `install` below and select `/crewbee-coding-team` in the host. Keep only one layout active per Team.

## Customize the General Team and preview a project installation

Keep the copied Team source under your control. Edit `team.manifest.yaml`, `team.policy.yaml`, and the relevant `*.agent.md` files there. You can use a host conversation to propose edits in that folder and review its diff. Keep role Markdown body instructions under distinct `##` headings with keys that do not duplicate frontmatter. Team IDs must be 56 characters or fewer for the Skill entry.

```sh
node crewbee-cursor.mjs copy-team --from templates/general-team --out my-team
# Edit the files in my-team, then generate a new preview directory.
node crewbee-cursor.mjs preview --team-dir my-team --options general-project-options.json --out my-preview
node crewbee-cursor.mjs verify --from my-preview
node crewbee-cursor.mjs plan-install --from my-preview --project "/absolute/path/to/project"
```

Read the diagnostics and inspect the plan. When the Team's requirements allow advisory behavior and the plan has no conflicts, install:

```sh
node crewbee-cursor.mjs install --from my-preview --project "/absolute/path/to/project" --accept-advisory
```

Open a new host chat in that project and look for `/crewbee-general-team`. Re-run the plan against a new preview after each source edit. Identical files are kept and conflicting changes stop installation. Preserve manual host edits and compare them with the new projection before changing either side. Retain the raw Team source and old candidate if you need to restore a previous version. The normalized snapshot is a verification input and can omit unsupported source fields.

## Uninstall

- **Legacy CLI**: exit the session and omit `--plugin-dir` on subsequent starts.
- **Desktop plugin**: disable or remove the imported plugin in Customize and reload. For the local-folder route, back up any custom edits, then remove the specific plugin folder you installed and reload.
- **Project files**: open `.crewbee/cursor/receipts/` in the project and identify the receipt for your Team. Consider removal only for paths in `addedFiles` whose current SHA-256 still matches the corresponding `files` entry. Use `Get-FileHash -Algorithm SHA256 <path>` in PowerShell or `shasum -a 256 <path>` in a POSIX shell where `shasum` is installed. Keep modified files, previously existing files, and files another installation uses. For a receipt without `addedFiles`, use your pre-install Git diff or backup to establish ownership. Keep the Team source separate from cleanup. The CLI does not delete project files or receipts.

## Limits and feedback

This preview uses host-native Skills and subagent definitions. Team membership, approvals, review and completion rules are advisory. Strict mode refuses projection, and `direct-required` refuses the unsupported peer-to-peer contract. Native `readonly` is emitted on mapped subagents and needs host validation. Verify the parent session's permissions independently. Native discovery, activation, handoff, and the available UI vary by host and version. The bundled CLI never calls a model.

See the [preview tracking issue](https://github.com/CrewBeeLab/CrewBee/issues/26) for status. Search [CrewBee issues](https://github.com/CrewBeeLab/CrewBee/issues?q=is%3Aissue%20cursor) before reporting a problem. Include the archive version or commit, host surface and version, OS, layout, and minimal redacted steps with expected and actual results. Keep credentials, private Team contents and unredacted host logs out of reports.
