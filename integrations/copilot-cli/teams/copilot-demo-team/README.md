# Copilot Evidence Team

这是最小只读验收 Team：Leader 同时委派 Explorer 调查实现、Analyst 调查测试，收到两份证据后再交给 Reviewer 独立检查。Reviewer 不修改文件、不执行 shell，也没有委派工具。

复制整个目录到自己的新资产目录，修改 mission、policy 与各 Agent，再运行本宿主 package.mjs。保持成员引用、permissions 和工具清单一致；不要直接修改生成包。命名独立 Team ID 可避免覆盖另一套 Team。

真实宿主验收必须提供两个子任务独立身份、时间重叠、结果交接、第三个 Reviewer 的证据；静态文件和模拟事件不满足此条件。此示例不等于完整 Coding Team 已移植。
