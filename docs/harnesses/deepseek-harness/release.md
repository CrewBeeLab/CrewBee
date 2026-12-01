# DeepSeek Harness 预览版发布

候选为 `crewbee-deepseek-harness@0.1.0-preview.1`，npm channel 固定 `preview`。包中包含原生 DSH Cordis bridge、只读 Team 投影、四个 preset、可复制的公开样例、CLI 与许可证。发布单元独立于根 `crewbee`。适用范围为 DSH Web `0.2.3-alpha.3`。Node `24.22.3` 是固定验证版本，其他引擎范围沿用宿主要求。

## 合入和候选质量门槛

1. PR #24 依赖的公共 loader 已通过 #12 合入 `main`。检查 PR 只包含本宿主改动、通用 CI 和 **DeepSeek Harness preview** 检查均通过，并由维护者审阅。
2. 候选 CI 检查 TypeScript、契约、自审回归和隔离打包。归档清单用构建输出与解包实物交叉核对，校验逐文件 SHA256、归档 SHA512 SRI、包名和 preview channel。解包后执行独立 Team 创建和投影，核对四角色及 Team digest。
3. 同一归档通过固定版本的 DSH 官方 CLI 安装进全新 Web profile。真实宿主校验归档来源、pnpm lock SRI、健康启用的 bundle、四个空会话 preset、逐角色系统提示、精确工具集合及禁止工具守卫。随后用官方 CLI 卸载并冷启动，确认四个 preset 已移除，原归档摘要一致。CI 无需模型登录。检查成功后上传 tarball、`verification.json`、`native-verification.json` 和 `build-provenance.json`。后者记录实际构建的 commit、tree、触发事件、归档 SHA256 和 PR 的 base/head。
4. 实际合入后采用对应 `main` 提交的 `crewbee-deepseek-preview-push-<sha>` artifact。核对 provenance 的 `refs/heads/main`、提交和归档 SHA256，再核对 `verification.json` 的 SHA256 和 SRI。`pull_request` artifact 用于评审，可从其 provenance 确认实际测试的 base。无产物或步骤失效时，从合入提交重新按相同流程生成并校验。

## 授权发布后的维护者操作

在独立的授权发布环境下载上一步的候选。核对 npm registry、包名所有权及版本状态。公开查询无记录仅代表该查询未看到包。确认只发布自带公开模板的归档，使用明确的 preview tag：

```sh
npm publish ./crewbee-deepseek-harness-0.1.0-preview.1.tgz --access public --tag preview
npm view crewbee-deepseek-harness@0.1.0-preview.1 dist.integrity
npm view crewbee-deepseek-harness dist-tags --json
```

将 registry SRI 与已验证产物对比。随后用新隔离 Web profile 验证官方按名称和固定版本的安装，记录解析来源和四个 preset。已有会话继续绑定匹配的 Team revision。若预览存在问题，维护者先停止推荐该版本，待授权后处理 dist-tag 或记录修复版本。当前工作流只生成候选，发布由维护者在独立授权环境执行。

## 实证和预览范围

- [官方 CLI 安装与空会话](evidence/native-install-2026-11-29.json) 是 Windows 上原始验收对象的脱敏记录。原生 profile 的单字段定制可在同名本地归档更新后保留。同一行的默认值需要基于当前继承配置显式重放已知用户值。已核对冷启动。
- [版本和回滚证据](evidence/upgrade-rollback-2026-11-29.json) 验证可保留旧 revision、显式处理自定义冲突、审计完整新 revision 后切换默认、回滚并冷启动。探针 fork digest 仅代表探针生成的 revision。升级事务、原子 Team staging 和普适三方合并未验证。
- [原生协作验收](collaboration.md) 使用之前的固定 Windows 包，覆盖两个在途成员、通过 Leader 委派完成交接、独立 Reviewer 和一个声明的成员直连边。当前候选由无模型原生检查验收，模型历史证据仍对应其原始归档。
- GUI Team 编辑、资产回写、活跃会话迁移、用户实时介入、通用取消和恢复、更多模型与 DSH 版本处于预览范围之外。迁移时保留原始源资产及旧 revision。未知约束可能无法在宿主生效。
- [英文安装和卸载指南](../../../integrations/deepseek-harness/README.md) 与 [后续 issue 草案](follow-up-issues.md) 随预览交付。
