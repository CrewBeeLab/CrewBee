# DeepSeek Harness 预览版发布

候选为 `crewbee-deepseek-harness@0.1.0-preview.1`，npm channel 固定 `preview`。包中包含原生 DSH Cordis bridge、只读 Team 投影、四个 preset、可复制的公开样例、CLI 与许可证。发布单元独立于根 `crewbee`。适用范围为 DSH Web `0.2.3-alpha.3`。Node `24.22.3` 是固定验证版本，其他引擎范围沿用宿主要求。

## 构建和只读发布预检

依赖安装完成后，从仓库根运行：

```sh
node scripts/harnesses/deepseek-harness/package-preview.mjs --test
node scripts/harnesses/deepseek-harness/release-plan.mjs --artifact "<pack-preview directory>" --commit "<full trusted build commit>" --out "<new output directory>"
```

构建在 `.artifacts/harnesses/deepseek-harness/` 下输出精确归档、校验与 Git 来源。预检复核包名、预览版本、npm 发布元数据、Cordis 补丁、23 文件白名单、归档 SHA256、SHA512 SRI、preset 与原生验证回执。构建提交取自 CI 任务或所审阅的可信提交记录。PR 任务用实际 merge checkout 的提交。回执与摘要用于核对同一候选，发布时还应从可信 CI run 取原始产物。预检可离线运行。加 `--check-registry` 仅对公开 npm registry 发起读取请求。404 表示未查到公开包，仍需核验发布权限。

输出目录提供 tarball、`SHA256SUMS`、`release-plan.json`、GitHub 预览说明、社区发现材料及 Discover 草稿。既有输出目录会被拒绝。计划以 `blocked` 列出缺少的权限或证据。损坏输入或无法保存材料时退出码为 1；成功完成预检的退出码为 0，发布条件仍以 JSON 为准。

CI 也可由维护者手动触发预览验证。手动运行生成审阅归档，来源仍为 `workflow_dispatch`，正式发布使用对应 `main` push 产物。

## 合入和候选质量门槛

1. PR #24 依赖的公共 loader 已通过 #12 合入 `main`。检查 PR 只包含本宿主改动、通用 CI 和 **DeepSeek Harness preview** 检查均通过，并由维护者审阅。
2. 候选 CI 检查 TypeScript、契约、自审回归和隔离打包。归档清单用构建输出与解包实物交叉核对，校验逐文件 SHA256、归档 SHA512 SRI、包名和 preview channel。解包后执行独立 Team 创建和投影，核对四角色及 Team digest。
3. 同一归档通过固定版本的 DSH 官方 CLI 安装进全新 Web profile。真实宿主校验归档来源、pnpm lock SRI、健康启用的 bundle、四个空会话 preset、逐角色系统提示、精确工具集合及禁止工具守卫。随后用官方 CLI 卸载并冷启动，确认四个 preset 已移除，原归档摘要一致。CI 无需模型登录。检查成功后上传 tarball、`verification.json`、`native-verification.json` 和 `build-provenance.json`。后者记录实际构建的 commit、tree、触发事件、归档 SHA256 和 PR 的 base/head。
4. 实际合入后采用对应 `main` 提交的 `crewbee-deepseek-preview-push-<sha>` artifact。核对 provenance 的 `refs/heads/main`、提交和归档 SHA256，再核对 `verification.json` 的 SHA256 和 SRI。`pull_request` artifact 用于评审，可从其 provenance 确认实际测试的 base。无产物或步骤失效时，从合入提交重新按相同流程生成并校验。

## 授权发布后的维护者操作

在独立的授权发布环境下载上一步的候选。核对计划中的来源、摘要、npm registry、包名所有权及版本状态。GitHub 可使用独立 tag `deepseek-harness-v0.1.0-preview.1` 创建 prerelease、保持仓库 Latest 指向稳定版本，并附上已验证的 tarball 与 SHA256。根 `v*` tag 由 OpenCode 使用。后续若采用 npm OIDC，维护者在 npm 侧为独立包配置匹配仓库、工作流及审核权限。npm 首发命令仅供已获授权的维护者手工执行：

```sh
npm publish ./crewbee-deepseek-harness-0.1.0-preview.1.tgz --access public --tag preview
npm view crewbee-deepseek-harness@0.1.0-preview.1 dist.integrity
npm view crewbee-deepseek-harness dist-tags --json
```

将 registry SRI 与已验证产物对比。随后用新隔离 Web profile 验证官方按名称和固定版本的安装，记录解析来源和四个 preset。已有会话继续绑定匹配的 Team revision。若预览存在问题，维护者先停止推荐该版本，待授权后处理 dist-tag 或记录修复版本。当前工作流只生成候选，发布由维护者在独立授权环境执行。

若需要 Discover 收录，从相同归档重跑预检并增加 `--check-registry`。公开 npm 的精确版本、摘要、tarball 字节和 `preview` 标签一致后，脚本使用注册表时间生成 `discover-index.json`。维护者可获准后将其部署到 HTTPS 静态地址，由用户在 Discover 自行添加。还可另行授权给公开仓库加 `dsh-plugin` topic。未查到 DeepSeek 官方内置目录的公开投稿机制。 [官方 Discover 规范](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market) · [官方目录实现](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/util/official-bundles/README.md)

## 实证和预览范围

- [官方 CLI 安装与空会话](evidence/native-install-2026-11-29.json) 是 Windows 上原始验收对象的脱敏记录。原生 profile 的单字段定制可在同名本地归档更新后保留。同一行的默认值需要基于当前继承配置显式重放已知用户值。已核对冷启动。
- [版本和回滚证据](evidence/upgrade-rollback-2026-11-29.json) 验证可保留旧 revision、显式处理自定义冲突、审计完整新 revision 后切换默认、回滚并冷启动。探针 fork digest 仅代表探针生成的 revision。升级事务、原子 Team staging 和普适三方合并未验证。
- [原生协作验收](collaboration.md) 使用之前的固定 Windows 包，覆盖两个在途成员、通过 Leader 委派完成交接、独立 Reviewer 和一个声明的成员直连边。当前候选由无模型原生检查验收，模型历史证据仍对应其原始归档。
- GUI Team 编辑、资产回写、活跃会话迁移、用户实时介入、通用取消和恢复、更多模型与 DSH 版本处于预览范围之外。迁移时保留原始源资产及旧 revision。未知约束可能无法在宿主生效。
- [英文安装和卸载指南](../../../integrations/deepseek-harness/README.md) 与 [后续 issue 草案](follow-up-issues.md) 随预览交付。
