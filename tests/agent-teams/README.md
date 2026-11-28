# Coding Team language checks

Run through `npm test` (which builds first), or after a build:

```sh
node --test tests/agent-teams/*.test.mjs tests/install/coding-team-language-sync.test.mjs
```

`coding-team-zh-CN-baseline.json` records the original Chinese definition before translation on 2026-11-28. Its definition hash was checked against both the original embedded Team and the parsed Chinese asset. Schema normalization only accounts for camel/snake case, extension-section wrapping, legacy example grouping, empty optional template arrays, and agent/object ordering. Documentation references are excluded.

The prompt hashes represent the parsed Chinese asset. The existing file parser groups legacy examples under `fit` and orders template fields, so some rendered prompts differ in formatting from the original embedded prompts. Their definition content is preserved.

The English comparison checks structure, complete text replacement, and unchanged non-translated values, including IDs, models, permissions, numbers, and projection settings. It cannot prove natural-language semantic equivalence or identical model behavior. Review paired Chinese/English text when changing either version. Update a baseline only after reviewing the intended definition or renderer change; do not regenerate it merely to make a failing test pass.

## 中英文逐项审校（2026-11-28）

本轮以保留的中文资产为基线，逐项对照 Team manifest、共享 policy 和全部 8 个 Agent Profiles，覆盖 1,160 条去重译文（源码中共 1,208 处）。重点核对义务与许可、默认与优先、禁止与例外、条件的且/或关系、责任主体、执行顺序和完成证据。

修正 38 处英文表述；其中既有条件或责任主体偏差，也有为消除歧义而补回限定词的收紧。中文资产及其基线哈希未改动，Team/Agent ID、权限、模型、协作引用、数值限制与投影配置未改动。

| 审校范围 | 修正处数 | 结果 |
| --- | ---: | --- |
| Team manifest / policy | 0 | 共享审批、单一 owner、委派契约、强制评审与验证责任未发现翻译偏差 |
| codebase-explorer | 6 | 恢复优先级、禁止强度、同时覆盖与条件修饰范围 |
| coding-executor | 5 | 修正适用条件的或关系、咨询许可与禁止强度 |
| coding-leader | 6 | 恢复默认/优先限定、完成责任与代码修改授权范围 |
| coordination-leader | 5 | 恢复默认/优先限定、前置步骤裁量与等待用户选择的要求 |
| multimodal-looker | 1 | 保留“尽量”的尽力要求 |
| principal-advisor | 6 | 保留优先级、路径切换许可、禁止强度与目标性表述 |
| reviewer | 7 | 修正通过的证据条件、拒绝对象及义务/许可强度 |
| web-researcher | 2 | 明确不确定性说明的触发条件和版本回退许可 |

### 修正明细

以下位置相对于仓库根目录；行号对应本轮审校后的版本。

| 源码位置（`src/agent-teams/embedded/coding-team/agents/` 下） | 审校结论与修正 |
| --- | --- |
| `codebase-explorer.ts:17` | “优先扩大搜索与补证据”恢复为 `prioritize`，不扩大为任何结论的一律前置条件 |
| `codebase-explorer.ts:108` | 并行搜索与交叉验证保留优先级限定 |
| `codebase-explorer.ts:117` | 用 `and, when needed, historical clues` 明确“必要时”只修饰历史线索 |
| `codebase-explorer.ts:153` | `avoid` 改为 `do not`，保留严格前置依赖的串行例外 |
| `codebase-explorer.ts:154` | 补回多个维度同时覆盖的要求 |
| `codebase-explorer.ts:158` | 历史线索恢复为优先补充，而非无条件追加 |
| `coding-executor.ts:19` | 抽象争论保留禁止强度；落实改动保留优先级 |
| `coding-executor.ts:35` | `scope and file entry points` 改为 `scope or file entry point`，保留快速探索补齐上下文的另一适用分支 |
| `coding-executor.ts:109` | “非必要不更新”明确为 `Do not ... unless needed` |
| `coding-executor.ts:150` | 代码库咨询补回 `may`，避免把许可变为命令 |
| `coding-executor.ts:151` | 外部研究咨询补回 `may` |
| `coding-leader.ts:21` | 持有 ownership 补回 `By default` |
| `coding-leader.ts:23` | 最短可验证路径补回 `Prefer` |
| `coding-leader.ts:48` | `organize complex engineering tasks` 改为 `organize their completion`，保留组织完成任务的交付责任 |
| `coding-leader.ts:135` | 明确用户授权的是代码实现、修改或修复，不能泛化到任意修复请求 |
| `coding-leader.ts:137` | 无关重构的 `avoid` 改为 `do not perform` |
| `coding-leader.ts:215` | 对非琐碎任务持有主链路补回 `prefer` |
| `coordination-leader.ts:18` | 问题、路径、交接的澄清保留优先级，不增加固定前置要求 |
| `coordination-leader.ts:77` | 补回可决定先澄清、先调研或先规划的顺序裁量 |
| `coordination-leader.ts:214` | 编排路径补回 `by default` |
| `coordination-leader.ts:218` | `requires the user's explicit choice` 改为 `must wait for the user's explicit choice`，明确等待要求 |
| `coordination-leader.ts:254` | 判断主路径补回 `By default` |
| `multimodal-looker.ts:19` | 深读与覆盖补回 `as ... as possible`，保留无法确认时说明缺失或不确定性的要求 |
| `principal-advisor.ts:129` | 已有上下文判断恢复为优先策略 |
| `principal-advisor.ts:137` | 推荐最简有效方案补回 `Prefer` |
| `principal-advisor.ts:163` | 替代研究路径补回 `may switch` |
| `principal-advisor.ts:165` | 无边界分析的 `avoid` 改为 `do not conduct` |
| `principal-advisor.ts:174` | 现有上下文保留优先级，必要时补检索 |
| `principal-advisor.ts:216` | “以调用方可立即行动为目标”译为 `must aim to let ...`，不扩大为绝对结果保证 |
| `reviewer.ts:15` | `approval-oriented by default` 改为 `approving by default`，保留默认批准策略 |
| `reviewer.ts:19` | 无边界挑刺与完美主义拉扯的 `avoid` 改为 `do not engage` |
| `reviewer.ts:134` | “不应”保留为 `should not` |
| `reviewer.ts:159` | 切换核验路径补回 `may switch` |
| `reviewer.ts:160` | “足够证据即可收口”保留为 `may close`，不增加立即结束的命令 |
| `reviewer.ts:170` | `No genuine blockers were confirmed` 改为 `It has been confirmed that there are no genuine blockers`，保留确认无阻塞的证据要求 |
| `reviewer.ts:217` | 明确 `reject the review target`，拒绝对象不是安全、性能或架构疑点本身 |
| `web-researcher.ts:50` | `where needed` 改为 `Where uncertainty exists`，明确触发条件 |
| `web-researcher.ts:113` | 最新版本回退补回 `may`，采用回退后的依据说明保留 `must` |

### 验证与边界

本轮隔离 TypeScript 构建和 OpenCode bundle 构建通过，18 个相关测试文件共 145 项测试通过，包括中文基线、双语结构和非翻译值、中文投影、语言切换、安装同步与打包内容检查。未修改测试断言或基线以迁就本轮译文修正。

自然语言语义由逐项审校确认；上述自动测试验证结构、配置与运行路径，不证明真实模型的双语行为完全一致。本轮未运行真实模型行为对照。

原文已有的策略张力不作为翻译偏差改写，例如 coding-leader 的不同澄清触发条款、coding-executor 的既有测试失败说明与完成闸门要求。这些条款在两版中均保留；本轮仅校正翻译。
