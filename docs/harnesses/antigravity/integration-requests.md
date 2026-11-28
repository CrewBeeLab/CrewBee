# 公共集成请求（暂不执行）

优先级为有限验证，当前原型不要求修改公共层，也不注册为正式支持宿主。

若真机和维护价值实验成功，再由主 session 决定：

| 最小需求 | 涉及公共位置 | 候选接口与兼容性 |
| --- | --- | --- |
| 对外暴露“完整 Team 目录加载” | src/agent-teams/index.ts / package exports | 复用已有 loader 与 normalizeTeamAgentIds，增加显式 strictPartialLoad 选项；保持 OpenCode 宽容加载默认行为 |
| 用户统一导出入口 | bin/crewbee.js、根 package.json | `crewbee export --harness antigravity --team-dir <dir> --routing <policy> --output <new-dir>`；仅新增子命令，不改变 setup 默认宿主 |
| 能力损失报告 | src/adapters/index.ts 或独立公共合同 | errors/warnings 区分 unsupported、prompt-only、native-unverified；不能用全局布尔 supportsTeamCollaboration 掩盖客户端/执行证据差异 |

暂不要求宿主通用运行时、消息总线或新 UI。模型/技能/权限映射先在独占适配器内验证；不要提前把 Antigravity 特定字段塞进 core。现有接口足以完成本轮有限实验，不因公共层未改而停止离线验证。
