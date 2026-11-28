# GitHub Copilot 有限验证切片

状态、范围、官方证据与操作路径见 `docs/harnesses/copilot-cli/`。CLI 与 VS Code 为有限验证，云端后置；不代表全端支持。

从仓库根运行 `node scripts/harnesses/copilot-cli/package.mjs` 生成只读示例 Team 的 CLI 预览包。源目录 `teams/copilot-demo-team` 是可复制定制的真实 Team 资产；`cli.json`、`vscode.json`、`cloud.json` 明确分离客户端。

默认只生成新隔离目录，不安装配置、不调用模型、不发布。包内 launch.mjs 默认显示启动参数，加 --execute 才会开始真实 CLI 会话。运行前阅读 contract 限制和宿主来源，特别是同名 Agent、hook 超时和入口切换限制。
