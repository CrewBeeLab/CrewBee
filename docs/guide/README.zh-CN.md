# CrewBee 用户指南

语言：[English](./README.md) | 中文

这个页面用于按角色选择正确的指南。

这些指南面向希望安装 CrewBee、在 OpenCode 中使用 CrewBee，或为自己的项目配置 Agent Team 的用户。

- [安装指南](./installation.zh-CN.md)
- [自定义 Agent Team 指南](./custom-agent-team.md)
- [项目级 Team 配置指南](./project-team-config.md)

内置 `coding-team` 默认使用英文提示词。完整中文版本随包保存在 `templates/teams/coding-team-zh-CN/`，安装/启动时同步至 OpenCode 配置目录下的 `teams/coding-team-zh-CN/`。在 `crewbee.json` 中将 `"path": "@teams/coding-team-zh-CN"` 注册项的 `enabled` 改为 `true`，保留内置 `coding-team` 启用，重启 OpenCode 服务即可覆盖为中文；关闭该文件注册项即可恢复英文。两个版本使用相同的 Team 和 Agent ID，运行时只有一个有效 Coding Team。

同步只补齐缺失文件，不覆盖已有定制，也不自动更新已有资产文件。项目级启用和维护方式见[中文资产说明](../../templates/teams/coding-team-zh-CN/TEAM.md)。提示词语言不替代用户要求的回复语言。

用户指南不需要仓库写权限、GitHub Actions 权限、npm 发布权限或维护者凭据。

开发者和维护者流程见[开发者指南索引](../developer/README.zh-CN.md)。
