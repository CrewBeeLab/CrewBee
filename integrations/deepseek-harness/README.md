# CrewBee for DeepSeek Harness

Use a CrewBee Team as native agent presets in DeepSeek Harness Web. The bundled team has a Leader, Researcher, Executor, and independent Reviewer for read-only local research and review. The tested host is DeepSeek Harness `0.2.3-alpha.3` with Node.js `24.22.3`.

## Install and select the Team

1. Download `crewbee-deepseek-harness-0.1.0-preview.1.tgz` from the [DeepSeek Harness preview check on PR #24](https://github.com/CrewBeeLab/CrewBee/pull/24/checks). Use the tarball inside the GitHub Actions artifact.
2. Run this command from the directory containing the tarball:

   ```sh
   dsh plugin --profile web add ./crewbee-deepseek-harness-0.1.0-preview.1.tgz --ignore-scripts
   ```
3. Restart the Web profile. Open a workspace and start a new session. In the agent preset selector, choose `research-preview-team · research-preview-leader`. The package's `plan.json` lists the exact preset IDs and Team digest.
4. Give the Leader a read-only task and name the files you want the Team to inspect. The Leader can delegate to separate native sessions and send their findings to the Reviewer.

## Customize and keep your changes

Extract the tarball into a fresh directory and enter its `package` directory. Run `node ./cli.mjs init ./my-team` to create an editable copy. Change `my-team/team.manifest.yaml`, `team.policy.yaml`, and the role files as needed. For side-by-side testing with an older custom bundle, assign the new source a different Team ID in its manifest before projecting. Bundle names are derived from that ID.

From the same `package` directory, project the edited source to a new output directory:

```sh
node ./cli.mjs project ./my-team ./my-team-bundle owner
cd ./my-team-bundle
npm pack --ignore-scripts
```

Install the resulting `crewbee-dsh-<team-id>` tarball with the same `dsh plugin --profile web add` command. Select that bundle's Leader in a new session. Review the included Team files before sharing a custom tarball.

Keep the source directory and the tarball for each revision you use. The projection command refuses existing output paths. If you have native Web profile overrides, record the fields you changed and check or reapply them on the new revision before switching. Start new sessions on the new revision and retain the old bundle while sessions still rely on it.

For a Team created by an earlier preview, if a role contains both YAML `examples` and a Markdown `## Examples` section, rename the Markdown heading to `## Supplemental Examples`. Keep the contents of both sections.

The default `owner` mode routes communication through the Leader. To enable direct member messages, use `direct` when projecting. A direct route requires an explicit `default_consults` or `default_handoffs` edge within the same native session tree and Team revision.

## Uninstall

Finish active Team sessions and keep a copy of their source and tarball. Run `dsh plugin --profile web remove crewbee-deepseek-harness` and restart the Web profile. For a custom bundle, pass its `crewbee-dsh-<team-id>` package name. To use an earlier revision again, reinstall its saved tarball and select its preset.

## Preview scope and feedback

The file tools are `read`, `glob`, and `grep`. Unsupported write permissions, explicit model overrides, approval rules, and runtime extensions are rejected when recognized. The native guard limits model tool calls. The host process and trusted plugins retain their host permissions.

Team authoring uses source files. The host's preset view supports inspection. GUI Team editing, profile-to-source sync, generalized upgrade merges, and active-session migration are deferred. The checks use local tarballs. Registry installation by package name is a post-publication check.

For an installation, preset, or collaboration problem, include the DSH and Node versions, archive filename, Team digest from `plan.json`, and steps with expected and actual behavior. Remove credentials and private workspace data from logs. [Report an issue](https://github.com/CrewBeeLab/CrewBee/issues/new/choose)

Follow known gaps and work across preview hosts in the [harness preview tracker](https://github.com/CrewBeeLab/CrewBee/issues/26).
