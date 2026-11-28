# CrewBee / DeepSeek Harness：有限验证原型

面向已有 CrewBee Team 用户的本地只读研究、分析与独立 review。不是完整 Coding Team 适配。固定版本的真实 DSH CLI overlay 插件/preset 加载已验证，尚未完成 GUI 定制、package-name 安装或模型协作验证。官方对照提交为 `841f76d3c51966375ebed9b25512ebce4ac02079` / `0.2.3-alpha.3`。

原型将现有 Team 文件通过公共 loader/normalizer/renderer 变成原生 preset，使用原生 `spawn`、inbox、catalog、interrupt 和 dispose。支持 read/glob/grep，无法映射的权限、模型、MCP/skills/hooks/instructions 明确报错。守卫约束模型工具调用；插件和 preset 都不是不可信代码沙箱。

仓库内隔离验证：

```sh
node node_modules/typescript/bin/tsc -p scripts/harnesses/deepseek-harness/tsconfig.json
node scripts/harnesses/deepseek-harness/build.mjs
node --test tests/harnesses/deepseek-harness/contract.test.mjs
```

构建路径写入 `.artifacts/harnesses/deepseek-harness/latest.json`。以下命令中的 `<package>` 为其中 `package` 路径；所有目标必须是新目录：

```sh
node <package>/cli.mjs init <new-team-dir>
node <package>/cli.mjs project <team-dir> <new-bundle-dir> owner
```

编辑 Team YAML 和 Agent Markdown 后重新 project；`direct` 模式仅放行角色 `default_consults/default_handoffs` 列出的成员直连。`plan.json` 含内容摘要，preset ID 绑定该摘要，避免旧会话悄然使用新版本。不要手改生成配置。生成包可能包含你的 Team 内容，只应在确认可公开后发布。

后续用户闭环验证：复用已验证的 Node v24.22.3 与固定 DSH 版本 → 原生 Plugins 安装本地 bundle → 新会话选择 `plan.json` 中 Leader preset。Settings 仅查看 preset 配置；Creator 是对话辅助，文件 CLI 为高级后备。本原型尚无 source-aware GUI writer。CLI overlay 的 preset 无法被低优先级 profile 保存静默覆盖，这一点已用官方 configEditor 实测。当前不操控桌面；GUI 验收须待用户安排，模型认证/消费与发布另行授权。

Leader 使用 `crewbee_delegate` 启动两个成员，通过 `crewbee_list` 获取会话 ID，`crewbee_message` 交接，随后委派 Reviewer。人类通过原生会话界面观察和介入。此路径依据官方源码设计，尚未真机验证；不要将契约测试描述为多 Agent 实测。

优先级、恢复/升级限制和下一步见仓库 `docs/harnesses/deepseek-harness/`。按用户修正后的范围，暂不增加发布 CI/CD。
