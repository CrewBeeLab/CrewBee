# PR #18 代码自审（2026-11-29）

审阅起点：796fc84f6aa24dff78252c0812c6678c0514307e，base harness/shared（本地基线 854ec24）。这是作者自审，不是外部批准；保持 Draft、有限验证，不合并、不发布。此次没有桌面、登录、模型或宿主安装操作。

## 四项结论

| 项目 | 代码路径与结论 |
| --- | --- |
| 原生接入 | index.ts:140 / package.mjs:76–82 使用 Agent Plugins 1.0 manifest、com.github.copilot/agents 和 hooks 目录；launch.mjs:6 采用 plugin-dir/agent/fleet 参数。复核官方 schema 与插件、hooks 文档后，布局和 exec/args 格式一致；路径占位符实际替换、Agent 来源与刷新仍无真机证据。插件 Agent 可被用户/项目同名定义遮蔽，启动器不能认证宿主最终选择，保留运行阻塞与人工核对要求。guard 为附加提示/工具边界，非完整沙箱。 |
| 准确加载 | index.ts:49 拒绝公共严格 loader 的所有 issues，随后 canonical ID 与语义校验。发现 manifest 中已被 loader 保留的 Leader 职责、治理和扩展说明被投影遗漏，已修复 index.ts:88/138。模型与 promptProjection 仍分别由绑定/renderer 处理，不混成原生 runtime 配置。公共 parser 对正文冲突和未知 policy/runtime 字段的边界另交主线程，不能宣称全部未知字段均可执行。 |
| 定制保留 | package.mjs:8 在写目录之前检查完整输出映射，拒绝路径穿越、Windows ADS/设备名、路径别名与大小写/文件目录冲突；已有目录仍拒绝合并覆盖。package.mjs:36 和 upgrade-audit.mjs:12 修正原型命名文件的丢失/继承问题，拒绝根和子目录链接。仅进行字节级审计，不是产品升级器、自动合并或宿主回滚。不能防御同一机器上有写权限进程并发替换路径的所有竞态。 |
| 打包边界 | package.mjs:67 从投影映射与显式 runtime/LICENSE/README 清单组包，不复制整个源码目录、其他宿主或用户配置；此次受影响的真实归档回读通过。package.mjs:54 先写 .incomplete，tar 成功和校验和写入后才无覆盖地建立最终归档；失败内容不会以正式 .tgz 名称冒充成功。没有发布或 CI/CD 开关变化。 |

## 修复项与触发条件

- **P2：Team 说明丢失。** team.manifest.yaml 添加 custom_delivery_note 或修改 leader.responsibilities，公共 loader 已加载，但原 adapter 只序列化 mission/scope/workflow，其他指南不进入 profile。现在保留加载后的 Team 上下文（排除另行处理的模型/渲染配置），每个角色均可读到。新增真实文件加载回归覆盖扩展标记和 Leader 标记。
- **P2：快照清单漏文件/链接穿透。** 用户快照含 __proto__ 时普通对象赋值不会创建对应条目；constructor 在另一个快照中缺失时可能读到继承值。清单改用 Object.fromEntries，查询改为 own-property 检查；入口目录的 symlink/junction 也被拒绝，不再只检查子条目。
- **P2：输出失败留下半成品或平台路径别名。** writeProjection 接受合法首文件后才检查后续非法键，且 Windows 冒号可指向 ADS。现在全量预检路径和数据类型后才创建目录，拒绝确定的别名/冲突；未修改已存在目录。
- **P2：tar 失败留下正式归档名。** tar 开始写入后失败，旧逻辑仍留下 .tgz。现在使用独占 .incomplete，成功后同文件系统 hard-link 原子无覆盖晋升，移除本次 scratch；不支持 hard-link 的文件系统会报错，不静默改用覆盖式写入。诊断目录可能保留，不作为成功发布产物。

## 公共依赖与尚未解决项

- strictBody 后的 mapAgentProfile 曾过滤与 frontmatter/reserved key 冲突的正文。主 session 已报告在共享分支修复及回归；本 adapter 继续拒绝 issues，没有复制 parser、rebase、merge 或 cherry-pick。该公共变更需随 #12 合成树验证，本轮不重复公共用例。
- mapTeamPolicy（基线 parsers.ts:981）和 mapRuntimeConfig（:488）构造固定字段对象，对未知键不保留也不诊断。例如未知 custom_release_gate 并不因源文件保留就进入宿主；已交共享请求，等待公共可选严格字段诊断/保留机制。当前候选不可宣称任意未知 policy/runtime 字段均受支持。
- CLI 原生发现/消息、VS Code G1–G6、真实升级/回滚、源与 native profile 双向同步、模型凭据隔离继续待验证。现在无需用户登录；后续 GUI 需另行安排，不因代码自审提高产品评级。Codex 本机接入及验收继续暂停。

## 本轮最小验证

1. package-boundaries.test.mjs：5/5 通过，覆盖预检不落半成品、原型命名文件、根/嵌套 junction、真实 tar 失败与成功归档白名单/不覆盖。
2. adapter.test.mjs 仅按名称选择 loaded custom Team guidance 与 package roundtrip：2/2 通过。包含所需的隔离 esbuild 与受影响的 packageTeam 归档回读；没有重复其余旧用例。
3. 本宿主 tsconfig 的 noEmit 类型检查通过；git diff --check 通过。

未重跑完整九项契约套件、三项旧升级审计、根 build/verify/pack、公共 parser 回归、G1–G6 或宿主/模型验收。先前 CI 对旧 head 的成功不代表本次新候选通过；新 head 的自动 CI 状态在 PR 与机器回执单列，不手动 rerun。

官方复核：[manifest schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json)、[插件布局与优先级](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)、[hooks exec/args](https://docs.github.com/en/copilot/reference/hooks-reference)。源码位置均为本 PR 分支；具体 G1–G6 历史证据见 status.md。
