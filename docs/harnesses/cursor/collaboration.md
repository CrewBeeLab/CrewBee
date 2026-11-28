# 原生协作合同与验证界限

Cursor 原生负责执行上下文、调度、后台子任务和结果返回；CrewBee 提供角色合同与交接约定。这里没有 agent spawn/message/wait SDK 实现，也不宣称测试已产生真实并发。

## 身份与通信

Team 使用 manifest id/version，成员使用共享 normalizer 产生的 canonical ID；每次任务由 Owner 给 taskId，host agent ID 只能从实际启动结果取得。父 Owner 使用 Team skill，成员从原生 agent 文件取得自己的合同。

每次交接包含 `taskId, from, to, objective, paths, constraints, context, expectedOutput, validation`。子 Agent 初始没有父聊天历史，不能只发送“继续上面的任务”。结果包含 host agent ID、任务状态、证据、变更路径、验证和阻塞。返回原生父对话后，由 Owner 将相关结果定向交给下一成员。

默认 `owner-relay` 是基于当前可核实机制的选择：允许成员调用自身 collaboration 中的目标时仍是父子委派；**不等于两个已经运行的 sibling 可以互发消息**。`direct-required` 直接拒绝。Team runtime 明确禁止委派时，合同要求成员停止委派；当前没有 hook 强制拦截，因此不得称之为硬边界。

2026-11-28 UI 调查补正：上段仅描述当前适配的本地 subagent 切片。[Projects](https://cursor.com/docs/agent/projects) 及 [Cloud release notes（2026-10-05 周）](https://cursor.com/docs/release-notes/cloud-agents) 已有 coordinator 间、被 @ 提及且可访问的 Agent 间消息机制；不能用 parent-driven cloud subagent 的外部 follow-up 限制推导所有 worker 都不能直连。当前未实现这种 Project 身份/访问范围映射，云端仍为后续阶段。

## 执行与介入

| 环节 | 原生提供 | 适配补充/缺口 |
| --- | --- | --- |
| 两个成员并行 | 同一父消息多个 Task；后台模式 | Owner 选择独立子任务、写入路径/隔离要求；不以文件里写了 parallel 当作并发证据 |
| 文件隔离 | 当前官方文档支持 subagent 独立 worktree/云环境请求；默认共享 checkout | 合同提醒分配 disjoint scope；未实现自动 worktree 管理 |
| 等待/状态 | 任务卡片与后台输出，父读取进度 | 要求记录真实状态；无 CrewBee 状态数据库/轮询进程 |
| 失败恢复 | 原生返回错误；按 agent ID resume | 保留错误与产物，重新给上下文；未知实际恢复细节需在客户端测试 |
| 取消 | 原生 stop，2.5 changelog 声明父停止子停止 | 不新派任务；取消不等于回滚文件；客户端行为待验收 |
| 用户介入 | 直接给父对话消息、停止/恢复 | 由 Owner 收束新约束；不绕过宿主审批 |
| 独立 review | 新 reviewer 子上下文 | 必须交付要求/改动/真实检查结果；Owner 依据反馈收口，不能同模型口述多角色冒充独立 review |

## 最小真机验收记录模板

每个客户端单独记录版本/build、操作系统、日期、来源 Team hash、实际模型、安装路径作用域（公开证据脱敏）。

1. 复制定制 Team 并 verify；新会话发现 Team skill 与正确 agent 列表。
2. Owner 同时启动两个只读成员，记录两个真实 host IDs 和开始/结束时间证明重叠。
3. 将 A 的具体结果交给 B 或独立 reviewer，记录所含 taskId、来源及下游正确引用。
4. Reviewer 新上下文对证据作出判断；用户在运行中添加限制并观察 Owner 处理。
5. native readonly 尝试文件写入/有副作用命令应被拒绝；受限委派测试若只靠提示遵守，记为 advisory，不计强制边界通过。
6. 失败、stop、resume 各记录一次；检查取消后文件状态与残留任务。

全部目前未执行。通过资产解析/本地文件测试不能替代以上场景；严格隔离若是必要条件，当前适配不满足。
