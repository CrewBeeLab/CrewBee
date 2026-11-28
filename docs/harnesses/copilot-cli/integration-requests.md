# 公共集成请求（未修改公共层）

## 1. 严格资产加载诊断（C07 已解决并接入，2026-11-29）

此前 `parseMarkdownBodySections()` 的兼容模式会丢弃第一节前/无标题正文，重复节 key 可能覆盖。最初示例正文未进入包的测试暴露了这一问题。

主 session 已提供 `loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true })`。Copilot 已改用公共严格选项并继续拒绝全部 issues，移除局部正文预检查和无用 imports；默认兼容行为由公共层保留。未修改公共 parser，也不再请求重复接口。相关 Copilot 契约验证见 status.md。

## 2. 宿主能力绑定

目前 Coding Team 的 runtimeConfig 包含 OpenCode 工具与 registry 名称。Copilot 不能可靠翻译 delegate_status/cancel、skill registry、memory、lsp 等，因此本轮明确失败，未删字段。

后续若升为优先推进，建议主 session 提供宿主无关的 capability binding（含 required/optional 和兑现级别）；至少区分 subagent.spawn、observe、message、cancel 与宿主名称，并保留 source model、宿主模型、strict/fallback 的区别。具体 schema 需主 session 统一，当前不在宿主目录私造第二个 loader。

## 3. 公开入口（后置）

现有根 exports/bin 只服务 OpenCode。本轮不接入 `src/adapters/index.ts`、根 package.json/bin/通用工作流。达到真实验收门槛后再讨论 `crewbee project --host copilot --client cli|vscode|cloud` 的公共命令；当下独立 package.mjs 已足够做有限实验，不要求立即合并公共改动。
