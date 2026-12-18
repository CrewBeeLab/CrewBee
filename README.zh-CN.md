# CrewBee — Agent Team 定义与任务执行系统

[English](README.md) | 简体中文

[![npm version](https://img.shields.io/npm/v/crewbee?color=f59e0b&label=npm%20crewbee)](https://www.npmjs.com/package/crewbee)
[![OpenCode 1.x & 2.x](https://img.shields.io/badge/OpenCode-1.18.29%2B%20%7C%202.2.0%2B-10b981)](docs/developer/opencode-v2-port.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-crewbee.art-f59e0b)](https://www.crewbee.art)
[![Discussions](https://img.shields.io/badge/discussions-Show%20your%20Team-8b5cf6)](https://github.com/CrewBeeLab/CrewBee/discussions)

[![CrewBee — 把分散的智能体变成真正的团队。](./assets/web-home-cn.png?v=2)](https://www.crewbee.art)

**CrewBee** 是从 **OpenCode** 起步的开源 **Agent Team 定义与任务执行系统**。你只需定义一次 Team——Leader、成员、协作规则、审查关卡与完成标准——CrewBee 就用这支 Team 执行任务：各专项 Agent 在**各自独立的上下文中并行推进**，从不同视角推动并约束任务，由 Leader 持有全局。这是一笔有意识的交换：**用更多 Token，换更高的项目质量**。

- **定义 Team，而不是堆 Prompt。** 一支 Team 是可版本化的 4 文件资产：使命边界、Leader、成员职责、`delegate_when` 委派规则、共享策略、审查流程与完成标准。优质 Team 可跨项目复用，单个角色可局部覆盖而无需分叉。
- **定义多 Agent 如何协作。** 谁主负责、谁探索代码、谁查外部资料、谁实现、谁独立审查、何时调用，都写在 Team 里，而不是每次会话临时发挥。
- **多上下文、多视角执行任务。** 代码探索、外部调研、实现与审查在隔离上下文中进行（前台，或后台并行），从多个维度约束和检验工作，而不是由一条线程自写自评。

CrewBee 运行在你已在使用的宿主中：当前以 **OpenCode plugin**（npm 包 `crewbee`）形态支持 OpenCode 1.x 与 2.x。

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

## 为什么需要 CrewBee？用 Token 换质量

单个 Agent 在单一上下文里工作成本最低，但它用同一个视角探索、实现并评判自己的工作——容易过早收口，也看不到自己没看过的地方。往一个长 Prompt 里堆更多规则改变不了这一点。CrewBee 有意多花 Token：代码探索、外部调研、实现与审查各用独立上下文，每个上下文从不同维度增加一重约束，再由一个 Leader 综合证据并对结果负责。

| 方案形态 | 基本管理单元 | 跨项目演进体验 | CrewBee 的核心差异 |
| --- | --- | --- | --- |
| **Prompt Pack（提示词包）** | 零散 `.md` 提示文本 | 手工复制粘贴，项目一多规则与验收标准迅速漂移 | 把 **目标边界、Leader、成员分工、协作规则、tools/skills 策略、共享策略、review 流程与完成标准** 定义为一支可维护的 Team |
| **平铺 Subagent 列表** | 彼此孤立的角色定义 | 每次靠人脑临时判断该调哪个角色、何时收尾 | 明确唯一默认入口 **Leader**（如 `coding-leader`）、`delegate_when` 委派契约与独立审查关卡 |
| **重型 Runtime / 执行增强层**（如 `oh-my-openagent`） | 更深的宿主 Hook、更多工具与强自动化循环 | 侧重单宿主内的执行力增强与自动化堆叠 | 处于不同层：定义 Team 与队内协作方式，再通过宿主自身的 Agent 运行时执行任务 |
| **CrewBee** | **Agent Team：定义 + 执行** | 支持版本化管理与单角色局部覆盖（Partial Override），跨项目复用 | 多上下文、多视角执行加独立审查；开箱内置 **Coding Team**，并支持为 Code Review、排障、发版、文档等场景定义 Team |

---

## CrewBee 如何执行一个任务

1. **Leader 接下任务**，判断规模与风险；小改动走单 Agent 快速路径。
2. **复杂任务按 Team 规则拆分**：Leader 依 `delegate_when` 委派给支援角色，每个角色在自己的上下文中运行，可前台执行，也可后台并行（`task`、`delegate_status`、`delegate_cancel`）。
3. **独立 Reviewer 审查结果**：在干净上下文中对照 Team 的完成标准检查。
4. **Leader 综合各上下文的证据**并收口交付。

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
2. **并行的隔离上下文**：`codebase-explorer` 与 `web-researcher` 在各自上下文中收集证据，必要时并行推进，保持 Leader 上下文干净，每个问题都有专门的视角。
3. **最有价值的独立角色通常是 `Reviewer` 而非 `Planner`**：编码中的规划、执行与验证高度耦合，真正稀缺的是交付前对照完成标准的独立质量把关。
4. **把 Token 花在换得来质量的地方**：简单任务绝不强行组队，支援角色只在复杂度或风险需要时启用。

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
- **`pystone.net` 实战案例复盘**：[如何看待 Agent Harness 的能力：记一次 OpenCode 上下文溢出问题的解决过程（Codex vs OpenCode + CrewBee 同题对照）](https://www.pystone.net/notes/agent-harness-context-overflow-case-study/)（[English](https://www.pystone.net/en/notes/agent-harness-context-overflow-case-study/)）。

## 开源许可与品牌声明

代码采用 [MIT License](LICENSE) 开源；CrewBee、CrewBeeLab 名称、Logo 与视觉品牌资产受 [TRADEMARKS.md](TRADEMARKS.md) 保护。
