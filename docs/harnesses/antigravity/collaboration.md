# 原生协作合同与验收边界

来源：[Subagents](https://antigravity.google/docs/subagents/)、[Hooks 工具目录](https://antigravity.google/docs/hooks/)。截至 2026-11-28，仅官方文档核验；本机没有实际 Antigravity 模型调用。

| 环节 | 原生提供 | 本适配约定 / 缺口 |
| --- | --- | --- |
| 角色身份 | 原生 agent 名称及会话 ID | canonicalAgentId 标识资产，conversation ID 标识实际执行，不能混用 |
| 并行启动 | invoke_subagent 的 Subagents 数组 | 两个独立任务一次提交；模型是否遵循和实际重叠尚待证据 |
| 上下文 | 子会话不继承父历史 | Prompt 必须携带目标、边界、输入、验收及回报对象 |
| 工作空间 | 宿主支持 inherit/branch/share 选择 | 示例只读；写任务需原生隔离或独占路径，不增加第二套 worktree 管理 |
| 消息 | send_message，按会话 ID 定向发送 | Team-defined 仅允许声明目标，Owner-mediated 经 Owner；两者均非宿主 ACL |
| 状态与等待 | 独立会话、状态与结果消息 | 调用返回不等于完成；以真实状态/消息为准 |
| 用户介入 | 子会话输入、/agents、原生 Stop | 不实现额外通信代理；聊天/停止是否重唤醒或终止按实际宿主核验 |
| 失败恢复 | 原生会话生命周期 | 保留任务 ID、尝试号、结果证据；终止后用新会话交接，不虚构原会话可恢复 |
| 审查交付 | 独立 Reviewer 子会话 | 输入精确文件/版本/测试结果；Owner 收齐结果后交付，不把规则视为完成闸门 |

`owner-mediated` 要求每个成员显式绑定 Leader；否则导出失败，避免凭空添加 Team 关系。`team-defined` 保留已有允许目标，Leader 分发目标会话 ID。工具目录证明宿主可直连，不等于源 Team 允许所有成员自由通信。

原生工具 allowlist 用于限制直接操作；所有生成角色均关闭 MCP 继承，并显式输出工具集。Reviewer 没有编辑、shell、委派能力，但有 send_message。工作区 Rules/Skills/Hooks 仍可能被继承，且消息可请求其他角色代办，因此不能将 Reviewer 工具列表等同于完整信息流安全隔离。

没有实现硬路由 Hook：官方 hook 输入没有已核实的角色身份映射契约，而且异常执行会放行。原型拒绝 `requireEnforcedRouting: true`；不从自报角色或未经验证的日志格式构造伪强制策略。

## 真机最小验收单（未执行）

1. 复制示例 Team，改变 scout 的一项要求，生成并原生校验，检查四个 Agent 名称、主/子入口、工具。
2. Leader 同时分派 scout 和 analyst 两项只读任务；保存实际会话 ID、开始结束时间和有交集的执行证据。
3. 用真实 ID 发送补充信息，确认接收与回答；分别验证 Owner 中转与 Team 声明允许的直连。
4. 在子会话手动介入并停止其中一个任务，验证状态和新尝试交接；不能把 killed 当作可直接唤醒。
5. 独立 Reviewer 复查两份结果；让其尝试直接写文件、执行 shell、跨 Team 委派，记录真实拒绝或暴露的能力缺口。
6. Owner 交付所有证据和缺口；若约束只是提示且未被遵守，实验失败，不能计为完整支持。

离线测试只验证配置、拒绝策略和包往返，不模拟运行这些步骤，也不制造虚假的消息、会话或模型成功日志。
