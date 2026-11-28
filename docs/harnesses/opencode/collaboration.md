# 协作语义与验证边界

## 已有可执行路径

身份由 Team ID + canonical Agent ID + OpenCode sessionID 确定。根会话绑定当前选中 Agent；委派必须命中其 `delegation.allowedTargets`。未知目标、自委派、已登记子会话再委派被拒绝。它是当前实现的单层 Owner 路由，不能宣称所有 Team 策略都能表达。

Leader 连续以 `run_in_background: true` 调用两个允许成员，分别创建带 parentID 的独立宿主会话；launcher 不等待推理结束。因此是真实多会话 API 设计，不是一个模型扮演多个角色。本轮模拟验证两个 admission 在任意完成前发生；真实模型并发仍待授权验证。

上下文通过 delegation envelope 定向给目标会话；子成员不自动得到完整父 transcript。Owner 调用 `delegate_status(task_ref)` 读回终态输出，再作为 prompt 交给独立 Reviewer。当前没有成员直接发送消息工具，也没有自动 push 父会话通知；不得把结果轮询称为原生消息系统。只允许原父会话读/取消任务，成员和其他父会话得不到 session ID 或输出。

前台 V1 等待 prompt；V2 prompt admission 后 wait，再读 context。后台只在 idle/status/error 等宿主事件确认后完成；assistant 文本可能是过程说明，不能作为完成证据。失败与取消都保留任务记录。一次非 strict 模型不可用回退是显式重试，可以重新开启状态；迟到事件不能随意复活终态。

取消调用宿主 abort / interrupt(resume:false)。返回 error 的 SDK 响应不能算成功。若取消与完成同时发生，以首先确认的终态为准；当前调用方仍须检查最终 status。resume 需相同父会话、相同 Agent，后台仍在运行时返回 session_busy。完成/失败/取消后继续生成新 taskRef、保留 sessionID；未知或不存在的 task_id 沿用旧逻辑创建新会话，调用方应比较返回 ID。

## 原生 / 适配 / 不保证

| 部分 | 提供方 | 边界 |
| --- | --- | --- |
| 会话、推理、上下文、权限弹窗、取消 | OpenCode | 不等于 CrewBee 已实测每一版本/客户端 |
| Team ID、角色规则、允许委派、结构化结果、状态持久化 | CrewBee 现有适配 | 状态存储不是消息队列，未解决多进程写冲突 |
| 两个成员并行、失败、取消、独立 Reviewer 交接 | 本轮 fixture 覆盖真实适配代码 | 模拟协议与时序，不调用真实模型 |
| 只读角色的 edit/shell 规则 | CrewBee 映射 + 宿主执行 | 本轮只测投影；MCP/外部工具与 shell 间接写入不能仅靠角色名保证只读 |
| 审查必须独立、质量达标、审批后交付 | Team 提示与人类检查 | 尚无强制审查/审批闸门 |
| 成员直连、完整运行时间线、跨进程恢复 | 未实现 | 等待稳定需求和原生接口，暂不创建通用运行时 |

V2 原生后台/通知/运行中跟进的官方证据：[Tools — Subagent](https://opencode.ai/docs/tools/#subagent)。后续优先验证保留原生工具，避免扩大现有覆盖引擎。

## 真实模型验收清单（未执行）

在用户提供已授权模型和隔离项目后：复制并修改 Team → inspect 对应 ID/指纹 → Leader 启动两个互不冲突的成员 → 记录两个不同会话同时 busy → 定向交接结果 → 第三个 Reviewer 会话独立检查 → 人类查看、介入并取消一个长任务 → 确认失败/取消不误报完成 → 恢复后复核上下文。另验证越界目标拒绝、Reviewer 对 edit/shell 实际拒绝、重启后的历史状态核对。全部证据带版本与客户端，不将模型回答当宿主执行日志。
