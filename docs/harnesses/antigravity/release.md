# 有限验证产物与未来发布边界

2026-11-28：已有本地打包脚本保留；根据用户优先级修正，**不新增 CI/CD 工作流，不实际发布，也不将此实验作为根 npm 包入口**。没有注册 Antigravity 插件市场条目。

产物是原生插件目录及 `.tgz` 传输包。安装时先解压，传给 `agy plugin install` 的是目录；未声称宿主接受任意 tarball URL。包含 plugin.json、4 个原生 Agent 定义、规范化 Team/投影清单、README、LICENSE、逐文件摘要。构建不会生成 Skills、MCP Server 或新的会话运行时。

开发依赖复用仓库 TypeScript、esbuild、yaml；不新增依赖或修改 lockfile。本地需要 Node 20+ 与 tar。宿主实际加载纯文件插件，不要求 Node 服务。可验证的文档基线为 App 2.36.0 / CLI 1.5.16；没有声明经过实测的最低支持版本。

```powershell
node node_modules/typescript/bin/tsc -p integrations/antigravity/tsconfig.json
node --test tests/harnesses/antigravity/adapter.test.mjs
node scripts/harnesses/antigravity/package.mjs integrations/antigravity/example-teams/audit-team
node scripts/harnesses/antigravity/verify-package.mjs <插件目录>
node scripts/harnesses/antigravity/host-check.mjs <插件目录> --required
```

所有构建和测试输出均在 `integrations/antigravity/.artifacts/` 的唯一新目录；不清理共享 dist、不运行根 prepack/build/test。逐文件内容可复现；tar 的时间戳未规范化，不承诺归档字节级可复现。SHA-256 用于完整性，不是签名或发布者认证。

本轮没有安装或卸载。未来经用户确认后可使用原生命令安装、列举、禁用和卸载，或 App Installed 页管理。卸载插件不会删除用户的源 Team。升级前留存原包与摘要，停止旧会话；禁用旧版本后安装新目录，回滚则恢复保存的旧目录。宿主自动更新、同名替换与运行中会话影响均需真机验证。[安装管理依据](https://antigravity.google/docs/plugins/)

若有限实验通过，下一阶段才增加独占 CI：类型检查 → 契约/打包往返 → 产物摘要 → 已安装固定版本宿主上的 `agy plugin validate --strict`。真实模型测试另设人工触发，不使用默认凭据或普通 PR 自动消费。CD 默认只产出候选包，正式发布需用户授权及已配置的人工审批；此处只是设计，没有创建托管环境或执行工作流。

插件版本使用 Team manifest 版本（示例 0.1.0），adapterVersion 单独记录。拟议未来标签为 `harness-antigravity/vX.Y.Z`，尚未创建。市场发布还要求完整 author/logo 等字段、无未解决警告、伙伴 intake 人工提交；当前 manifest 仅用于本地实验，未完成市场材料。不存在已实现的一键市场上传脚本。[官方发布说明](https://antigravity.google/docs/build-plugins/)

## 2026-11-29 自审补充

候选打包先运行内部 verifyPackage，使用独立白名单（plugin.json、README、LICENSE、checksums、两个 crewbee JSON、源角色对应 agents）和 Team 身份比对；归档按明确文件列表生成，不递归收集目录。摘要不是签名，白名单也不证明受信发布者。`.partial` 和失败遗留插件目录不得作为发布候选；只使用成功返回的 `.tgz` 与摘要。输出树与校验 bundle 根拒绝符号链接/junction，不声称抵御检查后的恶意并发替换。

本轮成功候选仅通过离线检查，未运行官方校验。host-check 的 `--required` 仍只验证原生 schema/加载检查命令退出状态；它不是安装、执行、GUI、权限或价值验收，更不能取代内部白名单检查。公共 parser 未知字段诊断和正文冲突修复需由 #12 解决，见 status.md。本 PR 仍为草稿，不新增工作流或发布行为。


## 2026-12-02 CLI 预览交付

本轮包按当前 `main` 组合树重新生成，继续使用单独的 `.tgz` 和相邻 SHA-256。专属 `harness-antigravity-ci` 在目标为 `dev` 或 `main` 的相关 PR 上运行类型检查、投影和归档回归。通过后生成样例归档，在 Actions 运行页提供 `antigravity-cli-preview`，内含归档和已核对的 SHA-256 文件。CI 不下载宿主或调用模型；CLI 1.5.20 的严格校验与隔离发现有独立的本轮原生证据。

[用户交付指南](../../../integrations/antigravity/README.md) 提供可执行安装与卸载命令、定制保护和反馈路径。本轮使用隔离文件放置验证原生发现。安装、卸载和同名替换是官方路径及待验证项，实际 App 或 Team 会话也留待后续。候选仍通过草稿 PR 审阅，正式发布留待后续授权。 [原生证据](evidence/native-preview-2026-12-02.json)

## 2026-12-03 独立发布准备

构建归档、固定标签约束、元数据阻塞清单和人工提审材料已独立实现。详见 [发布准备手册](publishing.md)。历史 CI 与原生证据仅适用于所记录的构建及宿主版本。
