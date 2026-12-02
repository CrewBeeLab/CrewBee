# WorkBuddy project preview

Build a project archive from the repository root with Node.js, Python 3 and the existing CrewBee dependencies:

```sh
node scripts/harnesses/workbuddy/pack-project.mjs --sample general-team
```

The command prints the ZIP path, SHA256 and Team slash command. Choose another source with `--team-dir DIR` or `--embedded coding-team`. Add `--out NEW_DIR` to set a new output directory. Read the generated `README.md` for the exact project, customization and uninstall steps. See the [project preview guide](project-preview.md) and [issue-ready follow-ups](../../docs/harnesses/workbuddy/preview-follow-ups.md).

Repository samples use the CrewBee MIT notice. A custom export needs `--license ID --license-file FILE` to clear the release plan's licensing check. Use an approved declaration that covers all contents. The local preview can still be built with unknown licensing.

The WorkBuddy pull request workflow provides the General Team ZIP and its checksum in the `workbuddy-general-team-preview` Actions artifact.

See the [release preparation guide](../../docs/harnesses/workbuddy/publishing.md) for archive verification, independent versions, review packets, and the official Expert Team submission blockers.

The private Expert Team ZIP export below remains an offline experiment.

这里保存原生专家团包的展示元数据和隔离构建配置。**未正式支持 WorkBuddy；没有安装或发布。**

- 投入判断、验证结果：[status](../../docs/harnesses/workbuddy/status.md)
- 官方证据与差异：[research](../../docs/harnesses/workbuddy/research.md)
- 用户路径：[design](../../docs/harnesses/workbuddy/design.md)
- 协作能力：[collaboration](../../docs/harnesses/workbuddy/collaboration.md)
- 本地命令与发布阻塞：[release](../../docs/harnesses/workbuddy/release.md)

当前原始 Team 的每角色权限、模型或 runtime 绑定无法直接迁移。strict 会失败，preview 只用于审阅迁移缺口；不应通过删除实际需求来“修复”失败。`metadata.example.json` 不是正式市场信息；`.artifacts/` 已由仓库既有 ignore 规则忽略。
