# 公共集成请求（暂不合入）

CodeBuddy Code 当前为有限验证。以下仅供主 session 评估，不要求立即实现，不修改公共文件。

1. **显式来源的统一 CLI**：若真实宿主实验成功，在 `src/cli/`/`src/adapters/index.ts` 添加例如 `crewbee project --host codebuddy-code --team-root <root> --team <id> --out <new-dir>`。调用现有 loader，输出新目录；不要隐式读取 OpenCode 用户配置。当前独占 pack 脚本已可验证这一路径，不阻塞研究。
2. **能力诊断合同**：建议公共层暴露 `ProjectionDiagnostic { code, agentId?, field, severity, enforcement: "native" | "hook" | "advisory" | "unsupported" }`，聚合未知工具、模式权限、model/skill/MCP 引用，不以宿主差异重写核心 Team schema。当前实现抛出明确错误，没有复制公共 schema。
3. **来源/摘要与路由的公共支持**：现有 `TeamLibrary` 缺少可靠的逐字段来源和 native/tool runtime bindings。若跨宿主需要，统一提供规范化内容摘要、artifact 来源标识，以及单独的 host binding；禁止把本地绝对私有路径写进分发包。现有 `collaboration` 是咨询/委派关系，不能直接当作 SendMessage ACL。
4. **真实 Hook 身份是宿主缺口**：CodeBuddy 公开 Hook 输入未核验 caller canonical role、teammate/session mapping。公共接口不能凭空补足；没有原生证据前不实现通用消息总线，不宣称逐成员通信强制。

受影响范围仅在未来批准后涉及公共 CLI、adapter 类型和资产 provenance；无需改根依赖，也没有现有 OpenCode 行为的兼容性变更请求。
