# 本地打包与分发边界

更新（2026-12-03）：现行命令、双平台归档检查、独立标签规则和提审材料见 [WorkBuddy release preparation](publishing.md)。下文记录早期实现和历史验收。

更新（2026-12-03）：项目文件路径已提供 WorkBuddy 项目预览 ZIP。仓库示例通过 `node scripts/harnesses/workbuddy/pack-project.mjs --sample general-team` 构建。自定义 Team 的许可声明和归档校验见 [发布准备指南](publishing.md)，安装、选用、定制保护与卸载见 [项目预览指南](../../../integrations/workbuddy/project-preview.md)。PR CI 检查归档，桌面发现与运行留作 [后续验证](preview-follow-ups.md)。本文以下是独立的私有 Expert Team ZIP 实验记录，该路径仍暂缓。

状态：有限验证，未发布。用户新增优先级要求后，**不新增 CI/CD workflow**，不申请市场账号，不上传。已有脚本用于本地审阅，保留供后续是否投入的判断。

2026-11-29 决定：**完整专家团 ZIP 导入/升级适配暂缓（后续阶段）**。公开规范与模板只证明包格式；尚未查明本地精确导入、保存定义导出、版本替换、刷新、冲突保留与回滚。模板复查仍为 `setting.json`，规范为 `settings.json`；既有复数输出不代表兼容验收，不新增双文件猜测。Buddy App 的 JSON 配置往返及发布审核不等于专家团 ZIP 生命周期。项目代码模式的 `.codebuddy/agents/` 是单独的待验证候选，不能使用下列包命令冒充该路径。恢复条件与用户后续动作见 [status.md](status.md#继续条件与确切用户动作)。

依赖：现有仓库 Node.js 依赖（esbuild、yaml、zod、TypeScript），Python 3 ZIP 标准库。本地未新增依赖或改 lockfile；脚本目标 Node 18+，实际版本与执行结果见 status。没有认证或网络调用。

从仓库根运行：

```powershell
node node_modules/typescript/bin/tsc -p integrations/workbuddy/tsconfig.json
node --test tests/harnesses/workbuddy/adapter.test.mjs
node scripts/harnesses/workbuddy/pack.mjs --team-dir templates/teams/general-team --metadata integrations/workbuddy/metadata.example.json --mode preview
```

此命令生成预览原生专家团：`.codebuddy-plugin/plugin.json`、`settings.json`、`agents/*.md`、`avatars/*.png`、`README.md`、`crewbee-projection.json`、`checksums.json`。产物及确定性 ZIP/SHA256 位于 `integrations/workbuddy/.artifacts/packages/candidate-*/`，没有复制源码、账号配置或第三方官方模板。

默认 strict 会因原始 Team 迁移缺口失败。这是正确行为；preview 用于检查，不能作为生产安装证明。metadata.example 包含占位作者、待确认分类、测试头像，均不具备市场交付质量。头像为程序生成的测试标记；`--avatars` 可以指向作者提供的 PNG 目录（文件名对应包内 avatar basename），只作大小、尺寸和 chunk CRC 基础校验，未代替图片解码或艺术审核。

复制源资产示例（目标父目录须已存在、目标本身不存在）：

```powershell
node scripts/harnesses/workbuddy/copy-team.mjs templates/teams/general-team integrations/workbuddy/.artifacts/my-team
```

`pack.mjs --out NEW_DIRECTORY` 和复制工具均拒绝覆盖已有目录。未实现对用户配置的安装/更新/卸载写入，因为公开专家团入口仍未完成核验；不能运行 CodeBuddy CLI 安装命令来冒充 WorkBuddy 验证。

已有发布预检：

```powershell
node scripts/harnesses/workbuddy/preflight.mjs PACKAGE_DIRECTORY
```

预览包退出 2 并列出阻塞。未来第二个参数可提供人工真机验收 JSON：kind=`human-host-acceptance`、checksumsSha256、clientVersion、platform、region、reviewedBy、recordedAt，以及 checks 下各项 `{status:"pass",evidence:"可追溯证据说明"}`。所需项目在脚本内列明，包含导入、定制选择、并行、交接、审查、用户介入、越界、只读、失败、取消、恢复、升级回滚。脚本只校验报告结构和当前包匹配，不认证报告真实性，不执行发布。没有审核证据时不补造通过值。

未来若升级为优先推进：先验证公开本地导入/更新，再评估市场发布是否必要。CI 在独立 runner 覆盖类型、契约、打包和无凭据 smoke；CD 仅人工触发候选生成，实际市场发布是独立人工边界。未经用户批准，不配置远端审批环境或凭据。建议将来使用 `workbuddy-v<包版本>` 独立标签；当前没有创建标签，包示例版本也不是正式发布。

回滚设计：保留前版源、元数据、ZIP 和 SHA256，新版本始终生成到新目录。宿主侧的替换、卸载与恢复必须先核验实际管理入口；没有证据时不推荐覆盖内部文件。升级和回滚本轮均未执行。

2026-11-29 自审修正：写包与校验只接受固定元数据文件、manifest 声明的 Agent Markdown 和头像；checksums 本身不能授权夹带其他文件。ZIP helper 独立核对文件集合与内容哈希、拒绝链接，完整快照和 CRC 检查后才以同目录临时文件和硬链接建立最终 ZIP；已有目标不会被替换。输出文件系统不支持硬链接时失败，可能保留用于排查的候选目录；异常中断留下的 `.partial` 不是完成产物。helper 只验证归档边界，原生语义仍需前置 `verifyPackage` 与真机证据。发布预检不验证人工报告真实性，不发布也不构成批准。

文件 Team 加载现启用 `strictBody` 并拒绝全部 load issues；未映射 manifest 字段会阻断 strict，preview 保留字段与诊断。共享 mapper 的正文冲突和未知嵌套字段问题仍依赖公共层处理，不能承诺原文级无损升级。
