# CrewBee — Agent Team 定义与任务执行系统

[English](README.md) | 简体中文

[![npm version](https://img.shields.io/npm/v/crewbee?color=f59e0b&label=npm%20crewbee)](https://www.npmjs.com/package/crewbee)
[![OpenCode 1.x & 2.x](https://img.shields.io/badge/OpenCode-1.18.29%2B%20%7C%202.2.0%2B-10b981)](docs/developer/opencode-v2-port.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-crewbee.art-f59e0b)](https://www.crewbee.art)
[![Discussions](https://img.shields.io/badge/discussions-Show%20your%20Team-8b5cf6)](https://github.com/CrewBeeLab/CrewBee/discussions)
[![GitHub Stars](https://img.shields.io/github/stars/CrewBeeLab/CrewBee?style=social)](https://github.com/CrewBeeLab/CrewBee/stargazers)

[![CrewBee — 把分散的智能体变成真正的团队。](./assets/web-home-cn.png?v=2)](https://www.crewbee.art)

**CrewBee** 是从 **OpenCode** 起步的开源 **Agent Team 定义与任务执行系统**。它把研发工作中散落的 prompts、自定义 subagents、协作规则、项目策略、review 清单与验收标准，整理为 **可版本化、可维护、可跨项目复用的 Agent Team 资产**，并在任务执行中通过 **多角色并行隔离上下文与独立审查** 从多维度推进和约束交付。

- **定义 Team，而不是堆 Prompt Pack。** 一支 Team 是可版本化的 4 文件资产：涵盖使命边界、Leader、成员职责、`delegate_when` 委派规则、共享策略、审查流程与完成标准，支持跨项目复用与单角色局部覆盖而无需分叉。
- **定义多 Agent 的协作方式。** 谁主负责、谁探索代码、谁查外部资料、谁实现、谁独立审查、何时调用，全部沉淀在 Team 定义中，而不是每次会话临时发挥。
- **多上下文并行与多维度约束执行。** 代码探索、外部调研、实现与独立审查在隔离上下文中进行（前台或后台并行），保持主 Leader 上下文干净，同时从多个维度约束和检验交付。

CrewBee 运行在你已在使用的宿主中：当前以 **OpenCode plugin**（npm 包 `crewbee`）形态支持 OpenCode 1.x 与 2.x。

> **正在对比或规划多 Agent 编程工作流？** 欢迎点亮右上角 ⭐ **[Star 收藏本仓库](https://github.com/CrewBeeLab/CrewBee)**，方便随时查阅并跟进后续 Team 模板与多宿主适配器更新。

---

## 30 秒快速上手（OpenCode plugin）

CrewBee 以 OpenCode plugin 形式安装。一行命令即可把 `crewbee` 插件写入当前用户的 OpenCode 配置（1.x 为 `plugin`，2.x 为 `plugins`）并自动执行 doctor 自检，不改动业务代码仓库：

```bash
# 若尚未安装 OpenCode 会一并引导安装，写入 "crewbee" 插件配置并自动执行 doctor 自检
npx crewbee@latest setup --with-opencode

# 若本机已安装 OpenCode（支持 1.18.29+ 与 2.2.0+）：
npx crewbee@latest setup
```

进入任意真实工程目录，启动 `opencode` 并选择 **`coding-leader`** 执行任务：

```bash
cd /path/to/your-project
opencode
```

```text
使用 CrewBee Coding Team 修复这个问题：并行定位代码、核对上游文档，完成前由独立 Reviewer 审查验证。
```

随时运行 `npx crewbee@latest doctor` 检查配置健康状态。完整说明见 **[安装指南](docs/guide/installation.zh-CN.md)**。

![CrewBee 在 OpenCode 桌面端运行：选择 Coding Team 入口并执行带独立 Review 验收的研发任务](./assets/opencode-desktop.png?v=2)

---

## 为什么需要 CrewBee？（与常见方案不在同一层）

AI 编程工具早已跨过“能不能生成代码”的阶段。真实工程交付的痛点在于：**需求理解、代码定位、方案权衡、代码修改、独立审查与交付验证**散落在不断膨胀的长 Prompt 和临时约定里，或者完全依赖单个 Coder Agent 写完代码“自证完成”。

| 方案形态 | 基本管理单元 | 跨项目演进体验 | CrewBee 的核心差异 |
| --- | --- | --- | --- |
| **Prompt Pack（提示词包）** | 零散 `.md` 提示文本 | 手工复制粘贴，项目一多规则与验收标准迅速漂移 | 将 **目标边界、Leader、成员分工、协作规则、tools/skills 策略、共享规则、review 流程与完成标准** 打包为完整可维护的 Team 资产 |
| **平铺 Subagent 列表** | 彼此孤立的角色定义 | 每次靠人脑临时判断该调哪个角色、何时收尾 | 明确唯一默认入口 **Leader**（如 `coding-leader`）与 `delegate_when` 委派契约，由主干统一审查闭环 |
| **重型 Runtime / 执行增强层**（如 `oh-my-openagent`） | 更深的宿主 Hook、更多工具与强自动化循环 | 侧重单宿主内的执行力增强与自动化堆叠 | 处于不同抽象层：专注 **Team 定义与协作编排**，通过宿主自身运行时执行——简单任务不走多 Agent 仪式，复杂任务多上下文并行与结构化审查 |
| **CrewBee** | **Agent Team：定义 + 执行** | 支持版本化管理与单角色局部覆盖（Partial Override），跨项目复用 | 多上下文、多视角执行加独立审查；开箱内置 **Coding Team 旗舰样板**，同时支持为 Code Review、排障、发版、文档等专项场景定制 Team |

---

## 定义一支 Team（可复用的 Agent Team 资产）

在 CrewBee 中，一等公民是扁平、直观的文件化 Team 目录，同时定义成员与它们的协作方式，无需嵌套繁琐模板：

```text
teams/<team-name>/
├── team.manifest.yaml   # Team 标识、使命边界、formal Leader、成员分工与 delegate_when 委派规则
├── team.policy.yaml     # 指令优先级、工作纪律（Working Rules）、审批安全边界与质量底线
├── <role>.agent.md      # 单个角色的结构化 Profile（职责、边界、工具策略、completion_gate）
└── TEAM.md              # 可选的人类可读导览说明（真实运行逻辑以 manifest/policy/agent.md 为准）
```

在 `~/.config/opencode/crewbee.json`（或项目级配置）中启用与编排优先级：

```json
{
  "teams": [
    { "id": "coding-team", "enabled": true, "priority": 0 },
    { "path": "@teams/release-ops-team", "enabled": true, "priority": 1 }
  ]
}
```

### 零分叉局部覆盖（Partial Override：只改你想改的那一个角色）

想给内置 `coding-team` 换一个更严格的自定义 `reviewer`，又不想复制维护其余 7 个角色？只需放置变更文件，其余成员与策略自动继承上游更新：

```text
~/.config/opencode/teams/coding-team/
├── team.manifest.yaml   # Team 成员清单声明
└── reviewer.agent.md    # 仅覆盖自定义 reviewer；其余 7 个角色与 policy 自动沿用内置版本
```

开始定制专属团队：**[自定义 Agent Team 指南](docs/guide/custom-agent-team.md)** · **[项目级 Team 配置指南](docs/guide/project-team-config.md)**。

---

## 内置旗舰样板：Coding Team

复杂研发任务不应交给单个 Coder Agent 自己写完、自己宣布结束。CrewBee 内置以主责任人为中心、多上下文协作并带独立审查的 **`coding-team`**：

```text
coding-leader（默认入口 · 完整上下文持有者 · 最终交付负责人）
  ├── codebase-explorer   （隔离上下文：代码入口、调用链与历史实现定位）
  ├── web-researcher      （隔离上下文：官方文档、外部源码与版本差异核查）
  ├── coding-executor     （聚焦实现变更、缺陷修复与局部重构）
  ├── reviewer            （独立质量视角：审查遗漏、回归风险、验证证据与完成标准）
  ├── principal-advisor   （按需介入：架构权衡、性能瓶颈与复杂度判断）
  ├── multimodal-looker   （截图、架构图、PDF 与 UI 视觉材料解析）
  └── task-orchestrator   （大型多批次计划与统一 QA 编排）
```

1. **主 Agent 持有最完整决策上下文**：`coding-leader` 持有用户目标、仓库约束、调研证据与最终签收，避免多 Agent 传话失真。
2. **简单任务绝不强行组队**：拒绝把多 Agent 协作变成拖慢日常小改动的默认仪式，支援角色只在复杂度或风险需要时启用。
3. **最有价值的独立角色通常是 `Reviewer` 而非 `Planner`**：编码中的规划、执行与验证高度耦合，真正稀缺的是交付前对照完成标准的独立质量把关。
4. **并行的隔离上下文**：`codebase-explorer` 与 `web-researcher` 在各自独立上下文中收集证据，必要时并行推进，保持 Leader 上下文干净，每个维度都有专门的视角——在复杂任务上有意识地以多上下文与额外 Token 投入换取更高的项目质量。

---

## 宿主兼容矩阵与 11 个多宿主源码预览

CrewBee 当前唯一正式稳定发布的宿主为 **OpenCode**；同时 `main` 分支已合入 **11 个主流行程宿主的源码级适配预览**，供开发者尝鲜与共建：

| 支持层级 | 覆盖宿主 | 分发形态与诚实边界 |
| --- | --- | --- |
| **正式稳定版（Official Stable）** | **OpenCode**（`1.18.29+` 1.x 与 `2.2.0+` 2.x） | 已发布至 [`npm` (`crewbee`)](https://www.npmjs.com/package/crewbee)；支持一键 `setup`、`doctor`、运行时委派与完整发版回归门禁（[V2 兼容说明](docs/developer/opencode-v2-port.md)）。 |
| **`main` 源码预览（Source Previews）** *（未包含在稳定 npm 包内）* | **Claude Code** · **Cursor** · **Gemini CLI** · **GitHub Copilot CLI** · **Google Antigravity** · **Kimi Code** · **DeepSeek Harness** · **Qwen Code** · **Trae** · **CodeBuddy Code** · **WorkBuddy** | 需从源码独立检出体验，各宿主的原生加载、GUI 与多角色实时协作验证深度不同；完整边界与安装入口见 **[多宿主预览索引](docs/harnesses/PREVIEW.md)**。 |

---

## 文档导航与演进路线（Roadmap）

- **用户文档**：[指南总览](docs/guide/README.zh-CN.md) · [安装指南](docs/guide/installation.zh-CN.md) · [自定义 Agent Team](docs/guide/custom-agent-team.md) · [项目级 Team 配置](docs/guide/project-team-config.md)
- **开发者与运行时机制**：[开发者文档索引](docs/developer/README.zh-CN.md) · [OpenCode 运行时 Hook、模型回退与维护脚本参考](docs/developer/opencode-runtime-and-scripts.md) · [发布与 CI/CD](docs/developer/release.zh-CN.md)
- **社区贡献与品牌治理**：[贡献指南](CONTRIBUTING.md) · [治理模型](GOVERNANCE.md) · [商标与品牌声明](TRADEMARKS.md)
- **下一阶段方向（Roadmap，非当前成熟能力承诺）**：
  - **Project Context**：持续演进的跨会话项目上下文，避免长期项目中 Agent 每次会话从零重新读库；
  - **专项业务 Team 模板生态**：围绕 Code Review、Bug Triage、ReleaseOps、文档与调研沉淀社区可共享样板；
  - **多宿主适配器成熟化**：随各宿主扩展机制稳定逐步晋级正式分发通道。

---

## CrewBeeLab 生态与深度工程复盘

- **[CrewBee 官方网站 (`crewbee.art`)](https://www.crewbee.art)** —— 产品理念与可视化导览。
- **[CrewBeeLab/Waggle](https://github.com/CrewBeeLab/Waggle)** —— 软件产品优先的受控 Agent Harness 与控制面（`RunPermissionBoundary`、`Tool Proxy`、产品侧确认协议与审计证据）。
- **[PerrinYong/jops-for-jenkins](https://github.com/PerrinYong/jops-for-jenkins)** —— 面向 AI Agent 的 Jenkins CI/CD 工程 Skill 与零依赖 Go CLI `jops`（[设计文章已刊载于 `jenkins.io/blog` 官方博客](https://www.jenkins.io/blog/2026/12/23/why-ai-agents-still-need-jenkins/)）。
- **[PilotDeckAgentLabs/PilotDeck](https://github.com/PilotDeckAgentLabs/PilotDeck)** —— 轻量自托管 `ProjectOps × AgentOps` 控制台（`Flask + Vue 3 + 单文件 SQLite`），覆盖多项目进度追踪、审计时间线与 Token 成本统计。
- **[PerrinYong/awesome-cli-for-agents](https://github.com/PerrinYong/awesome-cli-for-agents)**：精选 87 个面向 AI Coding Agent 的低 Token 命令行工具、无头微引擎与输出压缩器（附[在线可筛选目录](https://perrinyong.github.io/awesome-cli-for-agents/)）。
- **`perrinyong.com` 实战案例复盘**：[如何看待 Agent Harness 的能力：记一次 OpenCode 上下文溢出问题的解决过程（Codex vs OpenCode + CrewBee 同题对照）](https://perrinyong.com/notes/agent-harness-context-overflow-case-study/)（[English](https://perrinyong.com/en/notes/agent-harness-context-overflow-case-study/)）。

## 支持与反馈

如果 CrewBee 对你的多 Agent 研发协作有所启发或帮助，欢迎点个右上角 ⭐ **[GitHub Star](https://github.com/CrewBeeLab/CrewBee)** 支持项目被更多开发者看到，也欢迎在 [GitHub Discussions](https://github.com/CrewBeeLab/CrewBee/discussions) 交流你的 Team 实践。

## 开源许可与品牌声明

代码采用 [MIT License](LICENSE) 开源；CrewBee、CrewBeeLab 名称、Logo 与视觉品牌资产受 [TRADEMARKS.md](TRADEMARKS.md) 保护。
