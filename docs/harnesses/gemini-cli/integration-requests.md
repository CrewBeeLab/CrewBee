# 公共层集成请求（候选，非本轮必须修改）

有限验证阶段无需修改公共核心。以下只在决定继续适配时讨论；本 session 未改公共源码、bin、package.json、lockfile、tsconfig 或公共工作流。

1. **宿主无关显式 Team 加载入口**：现有 `loadTeamDefinitionFromDirectoryWithIssues` + `normalizeTeamAgentIds` + `validateTeamDefinition` 已可复用。建议公共层将组合入口导出，例如 `loadValidatedTeamDirectory(directory, { strict: true }): { team, issues, provenance }`，保留当前 API；不要让非 OpenCode 适配误用默认 OpenCode config root/ensure。当前 Gemini 仅做小组合，无 schema 副本。
2. **结构化来源与非语义字段摘要**：投影当前仅 hash manifest/policy/agents，排除本地文档路径。未来公共 `TeamProvenance` 应表达 source kind、相对来源、版本、digest、merge precedence；不得自动把绝对用户路径打进分发包。
3. **协作传输需求**：现有 defaultConsults/defaultHandoffs 没有“需要直连/允许 Owner 中转”的类型。建议公共契约增加可选 `communication?: { routing: 'owner-relay' | 'direct-required' | 'host-native' }`，旧资产行为保持兼容。当前用显式投影选项，不擅改源 schema。
4. **宿主配置绑定**：跨宿主 `runtime_config.instructions`、工具名称、模型回退不等价。应通过可验证的宿主 binding 显式覆盖，不能将 OpenCode 字段无声删掉。当前遇到不支持字段即失败；完整 Coding Team 因此尚不能直接使用。
5. **C08 公共 `$default` 解析一致性——已解决（2026-11-29）**：原先 `agent_runtime: { $default: { model: inherit } }` 被 snake_case 检查拒绝。主 session 已修复公共 parser；本 session 核对当前源码并完成一次 Gemini 定向回归：真实文件 fixture 经公共 loader 保留 `$default.model=inherit`，成员投影继承该值；额外声明 reviewer 模型后，canonical reviewer 投影采用角色显式值，其余成员仍 inherit。测试名 `C08 filesystem default inherit projects and explicit role model takes precedence`，1/1 通过。子字段/其他位置的 snake_case 回归由主 session 负责，本 session 未改公共层。此项不再是加载阻塞；真实 Gemini 宿主与模型可用性仍未验收。

不请求引入通用消息服务、DAG runtime 或将 Gemini 接到 OpenCode delegation store。

## 自审发现的公共加载限制（2026-11-29）

- Gemini 已启用 `strictBody: true` 并拒绝所有 `loadIssues`。原基线 `parsers.ts` 对正文与 frontmatter/reserved keys 同名章节仍会过滤；主线程已宣布在 #12 修复 strictBody 的冲突诊断。本分支不复制公共补丁，后续合成树验证由主线程统一记录。
- `mapTeamPolicy` 和 `mapRuntimeConfig` 只映射已知字段；例如 policy 的自定义规则字段或 runtime 的未知限制字段可被静默丢弃。请求公共层提供严格诊断/保留策略，避免适配器重复解析原始 YAML 来绕过公共 loader。当前不能承诺所有未知字段进入运行提示或权限；源资产未被重写。此问题作为正式接入前阻塞保留，不因离线投影通过而关闭。
