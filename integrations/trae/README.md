# CrewBee → TRAE 原生资产候选导出器

状态：`0.1.0`，中国版桌面 Subagent 文件协议候选；未完成真实宿主验收。国际版仅预览。
这不是 TRAE 插件、会话 SDK 或完整 Coding Team 运行适配。

## 仓库开发

需要已有项目依赖、Node.js >=20 和系统 `tar`。共享 checkout 不运行根 build/test/pack。

```powershell
node node_modules/typescript/bin/tsc -p integrations/trae/tsconfig.json
node --test tests/harnesses/trae/adapter.test.mjs
node scripts/harnesses/trae/build.mjs
node scripts/harnesses/trae/pack.mjs
```

build 输出一个新的独占目录，内含 `cli.cjs`、`adapter.cjs`。pack 生成 tar.gz、SHA-256、离线解包 smoke 结果；不发布。

## 使用离线包

解包到新目录后，在解包根目录运行：

```powershell
node cli.cjs --team example-team --out ../my-team-preview
node cli.cjs --team example-team --out ../my-team-native --mode native --acknowledge-owner-policy
```

省略 `--team` 会预览内置 Coding Team；它有尚无法保真的 OpenCode 工具、模型策略等，因此 native 模式会拒绝，而非悄悄省略。

1. 复制 `example-team` 为自己的源目录，编辑 manifest、policy、`*.agent.md` 并版本管理。
2. 先导出 preview，检查 `capability-report.json`。修订 Team 源资产中的不兼容项，不能仅删错误报告。
3. 理解 Owner 合同只作提示约束后，显式选择 native，导出到新 staging 目录。
4. 经用户授权后，把 staging 内的成员 `.md` **逐项检查同名冲突后**放入项目 `.trae/agents/`；本 CLI 不安装、不覆盖用户配置。
5. 在中国版 TRAE 设置 > Beta 确认 Subagents 目录开启；选择内置 Agent，附上 `start.md` 并描述任务。不要选择一个自定义 Leader 期待它能调度其他 Subagent。
6. 在宿主中逐个确认三个成员被实际调用，再按 `docs/host-acceptance.md` 验证。只有本地导出通过时不能宣称多 Agent 已运行。

已有输出目录一律拒绝；升级导出新目录，对比 sourceDigest / checksums 和成员文件；保留旧版本用于人工回滚。卸载只移除本次清单中且内容仍匹配的文件，需要用户授权；不删除整个 `.trae`。

`--region international` 只支持 preview。未核验的自动加载路径、模型映射、MCP 配置、平台密钥均不会生成或安装。

详细范围见 `docs/research.md`、`docs/design.md`、`docs/collaboration.md`、`docs/release.md`。
