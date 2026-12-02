# 打包与发布边界

状态：可构建的 CLI 预览，包含原生 ZIP、独立 marketplace 目录和送审资料。原生验证和账号审核仍待补。使用方式见 [英文使用指南](../../../integrations/claude-code/README.md)，版本、预检及维护者操作见 [分发指南](distribution.md)。当前 CLI 文档目标为 2.1.319（preflight 接受 2.1.319+ 的 2.1 系列）。运行 Hook 需 Node 18+；构建使用 Node 24、仓库现有依赖、系统 tar，Unix ZIP 另需 zip/unzip。

## 本地可复核命令

```powershell
node scripts/harnesses/claude-code/verify.mjs
node scripts/harnesses/claude-code/pack.mjs integrations/claude-code/example-team
node scripts/harnesses/claude-code/smoke.mjs <生成的插件目录>
node scripts/harnesses/claude-code/preflight.mjs <生成的插件目录>
node scripts/harnesses/claude-code/distribution.mjs build
node scripts/harnesses/claude-code/distribution.mjs check <分发候选目录>
node scripts/harnesses/claude-code/release.mjs
```

前三项是无模型调用的类型/契约/打包验证；preflight 只探测本机宿主版本并尝试原生 validate；release 默认重新预检打包，不改版本、不发布、不打 tag。输出全部在 `.artifacts/harnesses/claude-code/` 唯一子目录，旧产物保留，无根 build/test/pack 或 clean。

预览包为 `<plugin>-<version>.tgz`，分发候选含相同插件目录和 Claude 原生 ZIP。两者各附 SHA-256。打包仅取生成文件白名单，不复制源资料、认证或用户设置。不同构建的归档元数据可能不同，因此发布只使用已审阅的同一候选字节。

## 安装、升级和回滚

当前推荐审核本地目录，再 `claude --plugin-dir <目录> --agent <receipt中的leader>`。升级重新生成并开新会话；回滚重新选旧目录。此入口不持久写用户设置，不需 CrewBee 卸载器。宿主安装/市场管理的官方入口见 [插件组件文档](https://code.claude.com/docs/en/plugins/components)；市场接入、索引、提交审核均未实施，不能将 tgz 误称为可直接 `/plugin install` 的市场条目。

## CI/CD

- `harness-claude-code-ci.yml` 在 PR 和手动触发时验证 Ubuntu/Windows，分别上传一次验证的预览归档与分发候选。文件范围来自脚本验证的独立输出目录。[Actions](https://github.com/CrewBeeLab/CrewBee/actions/workflows/harness-claude-code-ci.yml)
- `harness-claude-code-release.yml` 的默认手动入口运行 `release.mjs`，生成可审阅归档和结构化阻塞清单。显式 `publish=true` 的 job 先把固定 CI 候选暂存为同次运行的 artifact，发布 job 下载并重新计算摘要，不重建归档。工作流发布 job 使用专属 environment。管理员须先配置 required reviewers 和受限分支或标签规则。
- 版本取适配器 `adapterVersion`，对应独立标签 `harness-claude-code-v0.1.0-preview.2`。发布 job 校验本地与远端已有标签都指向 HEAD，候选来源为同仓库成功的手动 CI run，且被测 revision 是 HEAD 的祖先、构建输入相同。证据必须绑定候选 ZIP 摘要并经过人工复核。详见 [英文发布运行手册](distribution.md#publish-an-approved-preview)。
- 默认预检、PR CI 与打包脚本只有本地或 CI artifact 行为。现有可选发布通道只交付 GitHub ZIP 预发行版和 checksum，CrewBee 市场仓库和 Anthropic Directory 条目由获准维护者另行处理。

本任务未核验远端审批配置、token 或市场账号。当前发布计划仍标为 blocked。

2026-11-29 B1 环境补验：新增 `acquire-native-client.mjs` 仅做一次官方 HTTPS 二进制获取（120 秒上限、零重试、新目录、摘要检查，不安装），本轮超时且保留部分文件。`probe-native-loop.mjs <round> [完整官方2.1.332文件路径]` 在启动前核对大小/SHA-256/Authenticode；本轮实际通过了拒绝不完整文件的分支，原生 validate 尚未运行。详情、固定地址、摘要、用户前置条件和 G1–G6 状态见 [status.md](status.md#2026-11-29-b1-有界环境补验)。此结果不解除发布门槛，也不新增发布动作。

2026-11-29 修复后本地候选：`package-Dxt25O/crewbee-native-review-team-0.1.0-preview.1.tgz`（位于 `.artifacts/harnesses/claude-code/`），SHA-256 `bb22f2438787736eb34ece2a666237704223adeaeb6fa165b4c6db22789312ac`。源加载现在启用公共 strictBody，无标题或重名正文会使打包失败；合法补充字段保留并按 include 渲染。独占 scripts/tests 子进程均显式隐藏 Windows 窗口。6 项相关回归、类型检查与新候选离线归档 smoke 通过；证据为 `strict-body-fix-2XLlgy/verification.json`。预览版本保持不变，候选以独立目录及摘要区分；无实际发布。旧候选及其历史环境记录不移用为新候选宿主证明，真实验收和发布门槛仍未满足。

PR #16 自审后：打包先使用 `.pending-package-*`，只有归档及摘要成功后才转为 `package-*`，失败不会被现有候选上传 glob 选中；待诊断文件保留，不自动清理。重复运行不覆盖已有候选，也不合并用户手改投影。只消费普通 manifest/policy/Agent 源文件；源符号链接应改为显式复制的普通文件，防止引入 Team 外资产。预检使用隔离 home 和 OS 环境白名单，不继承认证/provider 配置。协作 binding 说明随投影保留。新增回归内候选 SHA-256 为 `763b643767a548a45ab2fe1b60f8d5a4cb5a97ace52856822fbef9a1fd9a7c52`，仅离线验证；Windows 本地 symlink 回归因权限跳过。仍需 #12 的公共 strictBody 冲突修复及独立真机验收，不解除发布门槛。详见 [status 自审记录](status.md#2026-11-29-pr-16-代码自审)。

2026-12-02 交付更新：#12 的公共修复已随 main 合入组合树，新候选构建通过。候选交付走 PR CI artifact，独立的 GitHub Release 仍要满足真机证据和人工授权门槛。剩余工作见 [英文 issue 草稿](follow-up-issues.md)。
