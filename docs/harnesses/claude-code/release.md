# 打包与发布边界

状态：可构建的 CLI 预览，使用方式见 [英文使用指南](../../../integrations/claude-code/README.md)。当前 CLI 文档目标为 2.1.319（preflight 接受 2.1.319+ 的 2.1 系列），原生验证待补。运行 Hook 需 Node 18+；构建使用仓库已有 TypeScript/esbuild/yaml 和系统 tar，本地检查在 Node 24.13.1 完成。

## 本地可复核命令

```powershell
node scripts/harnesses/claude-code/verify.mjs
node scripts/harnesses/claude-code/pack.mjs integrations/claude-code/example-team
node scripts/harnesses/claude-code/smoke.mjs <生成的插件目录>
node scripts/harnesses/claude-code/preflight.mjs <生成的插件目录>
node scripts/harnesses/claude-code/release.mjs
```

前三项是无模型调用的类型/契约/打包验证；preflight 只探测本机宿主版本并尝试原生 validate；release 默认重新预检打包，不改版本、不发布、不打 tag。输出全部在 `.artifacts/harnesses/claude-code/` 唯一子目录，旧产物保留，无根 build/test/pack 或 clean。

包为 `<plugin>-0.1.0-preview.1.tgz`：`.claude-plugin/plugin.json`、agents、hooks/hooks.json、bundled guard.mjs、policy、projection receipt、README、LICENSE、checksums.json；外置 tgz.sha256。打包仅取生成文件白名单，不复制源资料/认证/用户设置。tar 元数据未归一化，因此不同次 archive hash 不保证相同；同输入投影内容是确定的。

## 安装、升级和回滚

当前推荐审核本地目录，再 `claude --plugin-dir <目录> --agent <receipt中的leader>`。升级重新生成并开新会话；回滚重新选旧目录。此入口不持久写用户设置，不需 CrewBee 卸载器。宿主安装/市场管理的官方入口见 [插件组件文档](https://code.claude.com/docs/en/plugins/components)；市场接入、索引、提交审核均未实施，不能将 tgz 误称为可直接 `/plugin install` 的市场条目。

## CI/CD 候选

- `harness-claude-code-ci.yml`：PR 路径过滤和手动触发，Ubuntu/Windows，Node 24。每个 job 将该次验证的一个候选归档、SHA-256 sidecar 与 `verification.json` 上传为 CI artifact。在 [Actions 页面](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-claude-code-ci.yml) 选择对应修订的成功运行。
- `harness-claude-code-release.yml`：手动 prepare 为默认；显式 publish=true 才进发布 job，指定 environment，最小 contents 权限。**命名 environment 不等于已配置 required reviewer**，须管理员另行设置并取得用户授权。
- 版本来自适配器 `adapterVersion`，与根 npm 版本分离；候选标签 `harness-claude-code-v0.1.0-preview.1`。不创建、不推送 tag。发布脚本只允许预先存在且指向 HEAD 的正确标签、干净 checkout、真实宿主证据，创建 GitHub prerelease；不发布 npm、不上传插件市场。
- 真机证据 JSON 须包括 revision、client=cli、version、references（人工可复核证据）和 nativePluginValidation/parallelWorkers/messageHandoff/independentReview/userIntervention/readonlyDenied/outOfTeamDenied/failureCancelResume 全部为 true。证据可以在被测 revision 之后另行提交，但被测 revision 必须是 HEAD 祖先，代码、源资产、构建脚本、测试、工作流、依赖和 TypeScript 配置必须无差异。不存在填写好的证据文件，离线结果不可代填。布尔字段检查不是对证据内容的独立认证，仍需人类审阅。
- 后续经授权的显式入口：`node scripts/harnesses/claude-code/release.mjs --publish <已有tag> <证据json>`。本轮未运行该入口。

仓库未配置远端审批、token 或市场账号；没有请求这些配置，因为有限验证阶段无需进行外部写入。优先解除真实用户增益和宿主执行不确定性，再决定是否启用发布流程。

2026-11-29 B1 环境补验：新增 `acquire-native-client.mjs` 仅做一次官方 HTTPS 二进制获取（120 秒上限、零重试、新目录、摘要检查，不安装），本轮超时且保留部分文件。`probe-native-loop.mjs <round> [完整官方2.1.332文件路径]` 在启动前核对大小/SHA-256/Authenticode；本轮实际通过了拒绝不完整文件的分支，原生 validate 尚未运行。详情、固定地址、摘要、用户前置条件和 G1–G6 状态见 [status.md](status.md#2026-11-29-b1-有界环境补验)。此结果不解除发布门槛，也不新增发布动作。

2026-11-29 修复后本地候选：`package-Dxt25O/crewbee-native-review-team-0.1.0-preview.1.tgz`（位于 `.artifacts/harnesses/claude-code/`），SHA-256 `bb22f2438787736eb34ece2a666237704223adeaeb6fa165b4c6db22789312ac`。源加载现在启用公共 strictBody，无标题或重名正文会使打包失败；合法补充字段保留并按 include 渲染。独占 scripts/tests 子进程均显式隐藏 Windows 窗口。6 项相关回归、类型检查与新候选离线归档 smoke 通过；证据为 `strict-body-fix-2XLlgy/verification.json`。预览版本保持不变，候选以独立目录及摘要区分；无实际发布。旧候选及其历史环境记录不移用为新候选宿主证明，真实验收和发布门槛仍未满足。

PR #16 自审后：打包先使用 `.pending-package-*`，只有归档及摘要成功后才转为 `package-*`，失败不会被现有候选上传 glob 选中；待诊断文件保留，不自动清理。重复运行不覆盖已有候选，也不合并用户手改投影。只消费普通 manifest/policy/Agent 源文件；源符号链接应改为显式复制的普通文件，防止引入 Team 外资产。预检使用隔离 home 和 OS 环境白名单，不继承认证/provider 配置。协作 binding 说明随投影保留。新增回归内候选 SHA-256 为 `763b643767a548a45ab2fe1b60f8d5a4cb5a97ace52856822fbef9a1fd9a7c52`，仅离线验证；Windows 本地 symlink 回归因权限跳过。仍需 #12 的公共 strictBody 冲突修复及独立真机验收，不解除发布门槛。详见 [status 自审记录](status.md#2026-11-29-pr-16-代码自审)。

2026-12-02 交付更新：#12 的公共修复已随 main 合入组合树，新候选构建通过。候选交付走 PR CI artifact，独立的 GitHub Release 仍要满足真机证据和人工授权门槛。剩余工作见 [英文 issue 草稿](follow-up-issues.md)。
