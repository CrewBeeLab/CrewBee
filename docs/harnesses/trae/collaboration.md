# 协作合同与未验证边界

- 身份采用 teamId + sourceId + canonicalAgentId；宿主 name 根据身份生成稳定短名称，manifest 映射可追溯。Leader 只绑定 built-in-Agent 的提示上下文，不伪造宿主 Agent ID。
- Owner 请求成员时应附 task ID、范围、上下文、允许修改和验收证据。成员返回事实、证据、失败与阻塞；仅借调用返回值回到 Owner。
- 只有宿主内置 Agent 能调度；成员含直接 consultation/handoff 边时 native 拒绝。没有 SendMessage、后台会话或 mailbox 的虚构实现。不能静默改成 Owner 中转后宣称语义完整；用户须在源资产中明确改为叶子角色。
- 导出器不启动、等待、取消或恢复会话。两个成员可成为用户要求并行的候选，但真实并发必须由宿主记录证明。没有重叠运行证据时标记未验证。
- 失败时 Owner 报告具体 task、证据和未完成项。用户在宿主停止或重试；停止控件、独立取消粒度、重试上下文和重启恢复待真机确认。导出器不生成成功事件。
- 成员工具显式白名单；未映射工具/路径权限/ask 拒绝 native。权限错误的 preview 清空工具。Owner 不受成员工具列表约束，需宿主权限机制和人类审阅。
- 审批、Team 内委派范围、独立审查、completion gate 属提示合同，本适配器无法强制。requireCapabilities 要求 parallelExecution/memberMessaging/sessionControl 时 native 失败。

完整验收须保留不同成员上下文、双任务重叠、定向输入和结果、独立 Reviewer 证据及用户介入记录。当前没有这些记录；本地测试仅证明资产合同和失败边界。
