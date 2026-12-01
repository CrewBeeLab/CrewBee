# 原生协作契约与验收

本文件描述接线目标和静态调用准备，不代表已跑通模型协作。`collaboration.ts` 只准备/验证参数，不执行远程会话，也未作为宿主 tool hook 安装。

| 事项 | 原生提供 | CrewBee 增加 / 限制 |
| --- | --- | --- |
| 身份 | active team、named teammate、task id | canonical profile id、Team 版本和 source hash；Owner 逻辑 id 映射原生 `team-lead` |
| 启动 | `team_create` 后 `agent` 使用 name/subagent_type | 限定 Team 成员；主会话为 Leader，不把 Leader 嵌套启动 |
| 并行 | 独立 Agent 上下文与任务执行 | 对独立任务一次安排至少两次 launch；单元测试只检查两组参数，不证明实际重叠运行 |
| 上下文 | named teammate 不继承完整父会话 | 每次交付 task id、问题、范围、已有证据、输出要求、写入归属和截止条件 |
| 定向通信 | `send_message({to,message})`；后台继续可使用 task_id | owner 模式要求经 Leader 中转；direct 模式仅允许声明 collaboration 边。纯函数能拒绝错误边，宿主运行时没有 CrewBee 消息 ACL |
| 委派边界 | 工具 allowlist/disallowedTools | 生成成员移除 agent/team_create；源资产请求未知工具直接失败。模型实际受限待真机测 |
| 只读 | Agent read_only 与工具限制 | 检查成员只允许 read_file/glob/grep_search/list_directory，加消息和任务协调工具；没有 shell/MCP 通道 |
| 写入 | 原生 working_dir/worktree | 样板不写；未来写入只允许一个明确 owner 的 writer，终止后再处理 worktree |
| 等待观察 | 原生状态/完成消息、Agent View、list_agents | Owner 不用忙轮询，汇总真正证据；没有适配器后台状态库 |
| 介入取消 | 人类审批/主会话 steering、request_shutdown、task_stop | 按宿主实际 schema 取消并确认停止；工具存在并不证明所有取消路径已验收 |
| 失败恢复 | 宿主后台任务和会话恢复机制 | 重新发现仍存活任务，保留证据，明确重分配；不承诺持久 Team 自动恢复 |
| 审核完成 | 独立 Reviewer 可作为另一个原生成员 | Reviewer 读取两位调查员证据，再由 Owner 交付；审查为工作方法约束，不是完成状态机 |

## 下一次经授权的最小真机实验

1. 在临时 HOME 和测试仓库加载扩展，核对三个 Agent 的来源、名字、工具与命令。
2. 选择一个固定仓库问题，给 Explorer 与 Analyst 不重叠的问题；留存两个任务启动/完成时间，证明执行时间重叠。
3. Explorer 尝试 shell/write/agent，应被宿主拒绝；成员不能靠请求 Owner 以外的工具绕过限制。
4. 记录真实 send_message 工具调用及接收端证据；owner 路由与 direct 路由分别验收。Team 边未强制这一事实必须仍可见。
5. 把两份报告定向发给 Reviewer，留存独立上下文、审核结论与引用。
6. 用户中途缩小范围，确认相关成员收到更新；取消一个任务，确认停止；恢复时检查实际任务状态而非猜测。
7. 完成报告逐项列出任务身份、消息、文件证据、审核和未完成项。未完成任何一步都不把共同验收标为通过。

当前没有账户/模型消费授权，也没有执行此实验。
