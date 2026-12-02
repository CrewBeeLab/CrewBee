# 公共集成请求（暂不执行）

结论为有限验证，**当前无需主 session 合并公共接口或挂接根 CLI**。独占切片已复用公共 loader/normalizer/validator/render/runtime projection，未改公共核心、根 package/lock/tsconfig/bin 或已有工作流。

若最小真实使用实验通过，再考虑以下两项：

1. `src/cli` / `src/adapters/index.ts` 的显式 export/doctor 分发：建议语义 `exportTeam({ harness: 'qwen-code', teamDir, bindingPath, outputDir })`，要求新目录、返回产物及诊断；不调用 OpenCode 默认配置扫描/修复。现有脚本足以证明切片，无需先造通用 runtime。
2. 如要支持现有 Coding Team，公共层需要区分“声明工具意图”与宿主工具/模型/skills/hooks 的具体绑定，建议只新增可报告 `unsupported` 的 capability mapping 接口。不要把 OpenCode 名称或任意 runtime 字符串自动投影成 Qwen 字段。具体签名待真实需求证据，当前不请求大规模 schema 变更。

Team 消息边强制执行、完整运行状态与恢复尚无必要公共请求：先证明宿主接线与用户价值，再决定是否需要宿主原生 hook；不预设额外消息代理。
