# CrewBee for Gemini CLI（实验适配）

[English quick start and feedback](PREVIEW.md)

基线：Gemini CLI `0.71.1`，Node.js 20+；建议 Node.js 24。当前包为只读研究与独立审查示例，包含 Leader、两个研究成员与 Reviewer。不是完整 Coding Team 的兼容声明。

本目录的 `teams/` 保存可编辑 CrewBee 源资产；生成 Extension 是只读运行投影。不要直接修改生成的 `agents/`、`GEMINI.md` 或边界文件。修改源资产后输出到新目录，保留旧版本用于回滚。

普通用户的优先定制路径：在未启用本只读 Team 的普通 Gemini 作者会话中描述需求，让 Agent 对模板副本提出修改；有 VS Code Companion 时通过原生 diff 审阅接受。已加载成员的模型、采样与执行限额优先用 `/agents config <name>` 的原生 **TUI** 表单调整。它自动保存宿主 `agents.overrides`，不回写 Team 源文件，也不随 Extension 导出。没有已核实的完整 Team GUI；手工编辑 YAML/Markdown 保留为高级与后备入口。以上 UI 路径未真机验收，详细字段、冲突及升级条件见仓库 `docs/harnesses/gemini-cli/design.md`。

仓库内使用：

```sh
node scripts/harnesses/gemini-cli/verify.mjs
node scripts/harnesses/gemini-cli/cli.mjs check --team-dir integrations/gemini-cli/teams/research-team --communication owner-relay
node scripts/harnesses/gemini-cli/cli.mjs pack --team-dir integrations/gemini-cli/teams/research-team --communication owner-relay --out integrations/gemini-cli/.artifacts/release-candidate
```

审阅生成内容、`crewbee-projection.json` 与 `crewbee-files.json` 后，由人类执行：

```sh
gemini extensions install <generated-extension-directory>
gemini extensions list
gemini --extensions crewbee-research-team
```

安装不使用 `--consent`；阅读宿主确认。确保只启用一支 CrewBee Team，且 `experimental.enableAgents` 与 Hooks 未关闭。主会话承担 Leader；`/agents` 检查成员，`/memory show` 检查上下文，输入 `/crewbee:research-team <任务>`。成员由原生 `invoke_agent(agent_name, prompt)` 启动；不要以 `@reviewer` 代替主会话 Leader。

示例验收任务：让 explorer 与 analyst 分别研究两个互不依赖的目录，在同一批次调用；汇总后将结论与证据交给 reviewer 独立审查，最后由 Owner 汇报。检查真实调用时间重叠和结果归属；提示词要求并行不等于实际发生并行。成员需其他成员帮助时，把收件人、任务与证据交给 Owner 中转。

默认 `Ctrl+C` 取消当前请求；`Esc` 关闭对话框或取消当前焦点。通过主会话补充约束，等待宿主确认停止后再重试，取消对子 Agent 的传播尚未真机验证。子 Agent 超时/失败后重新委派属于新运行，不承诺原会话恢复。用户可拒绝审批；查看 `/agents`、`/extensions list` 和宿主工具输出。只读成员无 shell/write/edit/MCP 工具；它们仍可能读取宿主允许的工作区文件，不能保证目录级沙箱隔离。

升级时先在新会话验证新包，保留源 Team、旧包和校验和；`gemini extensions update crewbee-research-team` 使用原安装来源。对于手工解包目录，先审阅、卸载旧 Extension，再安装新目录并重启。回滚同理安装保留的旧目录。卸载命令：`gemini extensions uninstall crewbee-research-team`。这些命令会修改宿主配置，本次开发没有执行真实用户安装。

限制：预览版；不提供成员直连、子 Agent 再委派、持续消息邮箱、独立成员恢复、强制审核完成状态机。Hooks/Policy 由宿主执行，用户/管理员可覆盖或关闭，不是安全沙箱。未知工具、模式权限、模型回退、skills/MCP/指令引用等不支持配置会显式报错，不静默删除。
