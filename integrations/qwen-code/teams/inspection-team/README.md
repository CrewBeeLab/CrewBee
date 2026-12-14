# Repository Inspection Team

这是 Qwen Code 适配的最小原生协作样板：Leader 在主会话接收任务，Explorer 与 Analyst 独立并行调查，Reviewer 在结果交接后独立审查。所有成员仅可读取仓库；本样板不执行代码修改。

复制整个目录到自己的 Team 资产库，修改 manifest、policy 与 Agent 文件，保存后重新打包。不要编辑生成的 extension。成员 canonical id 为 `inspection-<角色>`；改 Team id 后须同步修改 binding 中的 `readOnlyMembers`。

只有用户已授权的真实 Qwen 会话才能验证实际并行、消息到达、用户介入和取消。随包的契约测试仅验证资产与调用结构。
