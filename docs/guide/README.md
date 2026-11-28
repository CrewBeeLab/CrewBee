# CrewBee User Guides

Language: English | [中文](./README.zh-CN.md)

Use this page to choose the right guide for your role.

These guides are for people who want to install CrewBee, use it in OpenCode, or configure Agent Teams for their own projects.

- [Installation Guide](./installation.md)
- [Custom Agent Team Guide](./custom-agent-team.en.md)
- [Project-level Team Configuration Guide](./project-team-config.en.md)

The built-in `coding-team` uses English prompts by default. The complete Simplified Chinese equivalent is shipped in `templates/teams/coding-team-zh-CN/` and copied to the OpenCode configuration directory under `teams/coding-team-zh-CN/` on install/startup. In `crewbee.json`, enable the entry with `"path": "@teams/coding-team-zh-CN"` and keep the built-in `coding-team` enabled. Restart the OpenCode service to load the Chinese override; disable that file entry to restore English. Both versions use the same Team and Agent IDs, so only one effective Coding Team is loaded.

Asset synchronization fills missing files and preserves existing customizations. It does not update existing asset files automatically. See the [Chinese asset instructions](../../templates/teams/coding-team-zh-CN/TEAM.md) for project-level configuration and maintenance. Prompt language does not override the user's requested response language.

User guides do not require repository write access, GitHub Actions access, npm publish access, or maintainer credentials.

Developer and maintainer workflows live in the [developer guide index](../developer/README.md).
