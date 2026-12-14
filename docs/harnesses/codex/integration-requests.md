# Codex 公共集成请求（待评估，不要求本轮实现）

当前“有限验证”。以下是继续投入的前置问题；没有修改任何公共文件。

## 静态自审新增：已知对象内的未知嵌套字段（2026-11-29）

公共基线 `854ec24` 的 `src/agent-teams/parsers.ts` 中，`mapTeamManifest` 重建 mission 等对象、`mapRuntimeConfig` 重建 runtime_config，只返回已知字段。合法源增加 `mission.x_review_policy` 或 `runtime_config.x_required_capability` 后，这些键不会进入返回模型，且没有相应诊断；顶层 extraContent 保留不涵盖此路径。Codex 的 `team.json` 因而不是完整源资产备份。此结论来自静态代码路径，未运行新的 loader 测试。

请公共负责人决定保留未知嵌套字段或提供来源明确的诊断，并补定向回归；本适配不复制 parser。当前仅新增 normalized-source-not-lossless 警告，不假装已恢复未知内容或将其应用到角色。原始 YAML/Markdown 不改写，继续作为唯一编辑源；完整往返仍阻塞。

## 已解决：default library 严格正文选项（2026-11-29）

公共负责人在 `LoadDefaultTeamLibraryOptions` 增加可选 `strictBody`，并向 global/project 配置来源的目录加载传递；默认兼容原调用者。Codex 现已在 `loadCodexLibrary` 显式启用，不再请求额外公共补丁。

`tests/harnesses/codex/strict-body.test.mjs` 的 10 项定向回归通过：两种来源下 malformed override 均产生诊断；即使公共库保留内置 fallback，Codex CLI export 也拒绝写出。合法补充正文在资产模型/快照中保留，实际角色文本遵守显式 projection include。没有重跑 G1/resume，也不涉及公共 C07/C08 parser 实现修改。

下面两项此前的权限语义与 provenance 请求仍待评估，不能用 strictBody 修复替代。

## 1. 表达能力继承与约束强度

影响候选：`src/core/index.ts`、`src/agent-teams/parsers.ts`、`src/agent-teams/validation.ts`。

事实：公共 validator 要求非空 `runtimeConfig.requestedTools` 和 `permission`。当前 Codex 原生角色不能等价表达这些逐工具/路径规则；适配器 strict 因此对现有 Team 阻断。不能把这些数组清空来绕过要求，也不能把 deny 降格为提示后声称兼容。

建议先决定产品语义，再考虑向后兼容的可选字段，例如：

```ts
type HostRuntimeIntent = {
  capabilityMode?: "explicit" | "inherit-host";
  constraintStrength?: "required" | "advisory";
};
```

这只是讨论签名，尚非接口承诺。默认必须保留既有严格语义；只有用户显式选择 inherit/advisory 后，validator 和适配 capability checker 才能按新语义解释。不能仅为使 Codex 测试变绿而全局放宽 validator。若仍要求逐成员强制 deny，应等待能验证的原生机制或暂缓适配。

## 2. 提供可审阅的 source provenance

影响候选：`src/agent-teams/library.ts`、`src/core/index.ts`。

当前 loader 提供最终 Team 和 loadIssues，没有逐 artifact 来源。规范化快照/hash 能证明加载结果不同，但不能完整解释每一段政策来自哪个源。

候选增量签名：

```ts
type TeamLoadProvenance = {
  teamId: string;
  scope: "project" | "global" | "embedded";
  artifact: "manifest" | "policy" | "agent";
  agentId?: string;
  sourceId: string; // UI 可显示的源标识；不要默认发布绝对私人路径
};
// 新的可选返回属性，保留现有调用者。
```

适配器已使用公共合并逻辑，不复制 loader 来伪造该信息。应由主 session 统一判断其他宿主是否也需要。

## 暂不请求

不请求根 CLI 接入、npm exports、根依赖、全局 adapter registry、公共 runtime 或 release 工作流改动；待价值/能力验收后再做这些集成。
