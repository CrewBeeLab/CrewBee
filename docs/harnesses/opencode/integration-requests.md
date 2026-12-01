# 公共集成请求

均为待主 session 审阅的建议；本 session 没有修改公共层或共享发布工作流。

## 1. 将只读资产检查接入统一 CLI（非阻塞）

影响：`src/cli/run-cli.ts`、CLI help、公共 package scripts。已有实现 `src/adapters/opencode/team-inspection.ts` 导出：

```ts
inspectOpenCodeTeams({ globalConfigRoot: string, projectWorktree: string, teamId?: string })
```

建议 `crewbee teams inspect --host opencode --project ... --config-root ... --team ...` 调用该接口。默认只读，不调用 ensure/repair。prepare 暂保留独立脚本：仅接受不存在的新项目目录，避免不经确认合并用户配置。不要把整个 Team schema 复制到新 CLI。

## 2. 公共 loader 暴露最终来源（非阻塞）

影响：`src/agent-teams/{types,filesystem,library}.ts`、公共 projection metadata。当前只能列出 `sourceScope/configPath/sourcePrecedence` 候选，无法可靠解释每个最终 agent/policy 来自哪个覆盖源。

建议可选字段：`provenance?: { manifest: SourceRef; policy: SourceRef; agents: Record<CanonicalAgentId, SourceRef> }`，`SourceRef = { scope: "global" | "project" | "embedded"; path?: string; version?: string }`。必须跟随 merge 的真正选择生成，不能靠路径猜测；公共行为保持兼容。未来可补内容摘要，避免运行中资产漂移被误认为同一 Team 版本。

## 3. Team 通信策略不要先硬编码新通用 runtime

影响：未来 core 协作合同与能力诊断。当前 nested delegation 一律拒绝，成员直连没有实现。若用户确有该场景，可增加可选 `communication: { routing: "owner" | "direct"; allowedPairs?: ... }` 与明确支持诊断；在宿主不支持时可解释失败。现阶段不要新增公共消息总线，也不要把提示词中的协作关系当成已执行的通信策略。

## 4. 复用既有发布链（非阻塞）

影响：已有 `ci.yml/release-ci.yml/publish.yml` 与共享打包 smoke。建议合并本宿主验证脚本作为 release gate，确认依赖包与 CLI 完整、至少最低 1.x/2.x 版本实际加载，再运行既有发布流程。新增 harness-release 仅产出候选，不与公共发布链竞争。

## 5. 2.x 原生 subagent 的后续实验（适配内即可，有限验证）

保留原生 `subagent`，以 Team 投影和工具执行前目标校验限制允许成员；检查是否需要显式 `ctx.permission` 资源校验以及宿主的 ask/deny 语义。当前自定义 `options.permission: "subagent"` 加 allow-list 不足以证明真实权限弹窗与资源匹配正确，必须真机验证。

成功判据：两个原生子会话重叠执行、父侧自动报告、定向 follow-up、独立审查、禁止目标拒绝、取消/恢复；不破坏 foreign agents/plugins、不依赖私有接口。失败则保持已标明限制的兼容模式，不能无证据扩大支持声明。

## 6. 无损 Team 编辑与升级合同（GUI 后续实验前置）

2026-11-29 补充已以五快照和预先明确的冲突决策验证真实 2.4.1 加载及回滚指纹，G5 显式处理流程通过；通用升级/冲突产品接口仍缺失。若公共层提供编辑接口，应以原始文件及 expectedRevision 为输入，返回预览差异、冲突和新版本；保留未知字段、注释及用户定制，不能把 normalized Team 序列化回源。模板升级应区分 base/user/new-template，冲突拒绝静默写入。接口未确定前，本适配不在 GUI 实验里另造通用资产存储，不将固定实验脚本称作自动升级器。

## 7. 共享宿主 smoke 的 V2 本地引用（已批准本 PR 窄范围修正）

PR #23 的 2.4.2 失败已定位为 file:/… 不满足官方 ConfigPluginSource 的 file:// 本地路径判定。主维护方在 2026-11-29 明确批准本 PR 仅额外修改共享 scripts/smoke-opencode-host.mjs 的 V2 表达式，复用已有 pathToFileURL(packageRoot).href；已按此处理，不推进 harness/shared 基线、不改通用 workflow 或其他公共源。定向回归从实际共享脚本抽取 config initializer 单独求值，验证特殊字符往返与 file:// 判定；修复前准确失败，修复后通过，不运行脚本或宿主。此项窄范围请求已落实，最终验证仍看 PR 最终 head 的自动 CI。
## 8. 结构化的源加载失败诊断（自审请求）

公共 library.ts 当前把 normalization/validation 导致的整 Team 跳过降为 warning，未知 embedded ID 又无 code。宿主仅检查 blocking error 会接受不完整库或不同来源的同名 fallback。OpenCode 已在自己的入口启用 strictBody，拒绝所有 error、team_load_failed、坏配置和现有 Skipped Team 消息；正常 shadow/duplicate 提示允许。请求公共层保留稳定 skipped-source/fatal 标记、原始严重度与来源标识，避免适配依赖诊断文字。不要为此悄然改变其他宿主的 legacy 约定。本轮已单独交付机器回执，未改公共层。

主线程正在 PR #12 修正 strictBody 的正文/frontmatter 冲突漏报；本分支使用已有 opt-in 接口，不复制公共修复，也不宣称旧公共基线已经包含新诊断。公共来源/未知字段的能力诊断仍与前述 provenance、无损编辑请求一起待办。
