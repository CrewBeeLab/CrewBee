# 公共集成请求（待优先级复核，不阻塞本地实验）

没有修改公共核心、根配置、bin、通用 workflow。以下是后续最小接口建议，不要求主 session 立即扩大实现。

1. **宿主无关的显式来源加载与来源记录**：`src/agent-teams/library.ts` 当前默认发现耦合 OpenCode。建议提供 `loadTeamLibrary({ sources: TeamSource[], workspaceRoot }): { library, diagnostics, provenance }`，保留现有 `loadDefaultTeamLibrary` 为兼容 wrapper。复用既有逐 artifact 合并与 normalizer；不要再写第二份 loader。当前 Kimi 仅显式加载单一完整目录，不支持项目覆盖嵌入 Team。
2. **能力降级与硬约束表达**：在公共 core/runtime 允许宿主返回 `{ enforcement: "native" | "prompt" | "unsupported" | "unverified", diagnostics }`。需区分 delegation allowlist、运行中消息、readonly tool surface、权限 pattern、可见入口、每 Agent 模型。现有布尔 HostCapabilityContract 无法表达关键差别；新字段建议可选，避免影响 OpenCode。
3. **附件解析**：现有 runtimeConfig.skills/instructions/mcpServers/memory/hooks 是标识引用，没有给 Kimi 一个已解析且允许分发的内容/能力集合。建议公共 resolver 返回宿主无关 descriptor + 实际存在性。Kimi 现在对未解析附件 fail closed，不迁移用户的 OpenCode 配置，不静默删除 repo-core 等引用。
4. **完整 Coding Team 验收后再注册入口**：届时再在 `src/adapters/index.ts`、根 CLI/build/package exports 中注册 Kimi adapter 与显式宿主参数。当前只有独立实验 CLI，不请求立即改默认 setup/发布路径。不要把可生成示例 ZIP 当成正式内置 Coding Team 支持。

本地可复用签名：`loadKimiTeam(teamDir)`、`projectKimiTeam(team, binding)`、`writeKimiBundle(bundle, newOutputDir)`、`verifyKimiBundle(directory)`。现有 CrewBee 数据结构保持兼容，宿主选项只在独占目录定义。
