# 原生协作映射

实现位于 `src/adapters/deepseek-harness/native.ts` 与 `integrations/deepseek-harness/mount.mjs`。这是受限策略适配，Session、activation、inbox、持久化与调度均由 DSH 所有。

| 主题 | 原生机制 | 适配行为与限制 |
| --- | --- | --- |
| 身份 | exact live Agent、durable `session.id`、preset projection | 每次验证调用者 preset；目标通过 root catalog 和 session projection 核对 Team revision，不把名字当授权 |
| 启动 | `getProvider('spawn')` / `startActivation` | 要求 fresh continuable provider、preset/depth 能力；固定 maxDepth 3；传入自包含任务，不复制父历史 |
| 并行 | 多个 activation 各自拥有 result promise | delegate 返回 admission receipt，不等待 result；两次调用可并行进入原生服务；capacity 仍由宿主决定 |
| 委派边界 | 原生 service 不懂 CrewBee 角色关系 | 只允许 profile 定义的 consult/handoff 目标；guard 拦截任意原生委派和插件管理绕过 |
| 成员直连 | 同 root tree 的 `sendMessage` | owner 模式仅 Leader↔成员；direct 模式另允许发送角色声明的 edge；不是“全员任意互发” |
| 上下文交接 | fresh spawn 无父历史；inbox 接受一条消息 | 任务需附目标、范围、证据、输出合同；返回 messageId 只表示已接收 |
| 结果与等待 | activation.result + delivery:'parent'，原生 idle/turn-loop | 保留宿主结果通知；没有新轮询引擎或模型-facing wait 工具；不会把无消息/闲置当完成 |
| 取消 | caller signal 用于 admission；interrupt 的 ancestor authority；exact activation.dispose | 插件停止会中止未发布 startup 并释放已启动且未结算的 activation；interrupt 返回只是请求受理 |
| 启动失败 | 原生异常、capacity 拒绝、服务缺失 | 原样失败，不伪造子会话；禁止自动重试造成重复任务 |
| 恢复 | `sendMessage` 对 inactive local session 冷恢复 | 不创建替代 Session 冒充续接；仍须保有相同 preset ID；进程重启使用宿主当前定义，不能保证已卸载 revision 可恢复 |
| 审查 | Reviewer preset 与独立会话 | 支持可执行角色分离，但不实现审核签名或强制完成门禁；同一宿主模型不意味着独立事实验证 |
| 权限 | native tool guard + scoped registries | 只读工具集合；不是 OS/文件路径安全沙箱，不能约束可信插件直接调用服务的行为 |

## 固定版本的原生验收

2026-11-29 在 Windows 隔离 Web profile 上使用 DSH `0.2.3-alpha.3`、Node `24.22.3`、`deepseek-account/deepseek-flash`，安装基于 `2372199` 的 `0.1.0-preview.1` 归档。两位成员分别成功读取资料并结束，原生执行区间重叠 2,202 ms。Leader 通过第三次成功委派将两份发现交给独立 Reviewer。Reviewer 重读三份 fixture 后完成审查。一项任务共 17 次模型流。归档 SHA256 为 `da7d0fae3e3c8c67ac5d5700935057d1aef646998c8d2b4eae23388e6c34d2ad`。

2026-11-30 复用该归档和模型，使用明确声明 Researcher → Executor 的临时 `direct` 投影。Researcher 的一次 `crewbee_message` 成功返回消息 ID。已经闲置并释放运行实例的 Executor 在原会话冷续接。原生入箱和消费事件含相同 ID、`agent-message` 及 Researcher 来源。Executor 确认唯一标记后结束，共 4 次模型流。宿主随后产生一次 Leader 结果通知，探针拦住了额外模型请求。两轮的离线事件复核均无新增模型调用。[PR #24 的脱敏事件摘要](https://github.com/CrewBeeLab/CrewBee/pull/24)

验收覆盖单次固定只读任务和单个声明直连边。用户接管、生产取消、容量和错误回收、跨宿主进程恢复、通知顺序的普遍性及 Cordis 销毁顺序仍有待验证。宿主 Team task board 的模型工具未挂载。当前候选无凭据原生检查与这两轮真实模型证据分别记录。
