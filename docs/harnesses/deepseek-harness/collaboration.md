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

所有“已验证”仅指模拟 native port 的契约。尚未验证 Cordis 的真实 effect/scope 销毁顺序、工具输出 schema 校验、真实通知顺序、宿主重启、容量/错误回收及 UI 用户接管。宿主已有 Team task board，但该原型没有挂载其模型工具；不要把原生 task board 的能力算作本适配已交付。
