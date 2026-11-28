# CrewBee Codex 有限验证原型

> **当前暂停构建、安装及验收（2026-11-29）**：用户要求仅在项目内修改，不操作或影响现有本机 Codex 环境。以下命令保留为开发记录，当前不执行；不要求登录或恢复实验。以 [status](../../docs/harnesses/codex/status.md) 的最新执行边界为准。

本原型验证 Team 资产转换与原生入口，**没有完成真实多 Agent 验收**。当前工具/权限不能等价映射，strict 会阻断现有 Team。状态与重新启动条件见 [status](../../docs/harnesses/codex/status.md)。

开发检查（已有根依赖，Node 24）：

```text
node node_modules/typescript/bin/tsc -p integrations/codex/tsconfig.json
node scripts/harnesses/codex/build.mjs
node --test tests/harnesses/codex/adapter.test.mjs
node scripts/harnesses/codex/host-probe.mjs
```

不运行根 build/test/pack，不清理共享 dist。host-probe 仅对新建的隔离 CODEX_HOME 使用 initialize、config/read、skills/list；不执行模型、登录或安装用户配置。

独立导出入口：

```text
node integrations/codex/.artifacts/build/cli.mjs list --global-root <explicit-config-root> --project <project>
node integrations/codex/.artifacts/build/cli.mjs inspect --global-root <explicit-config-root> --project <project> --team coding-team
node integrations/codex/.artifacts/build/cli.mjs export --global-root <explicit-config-root> --project <project> --team coding-team --mode guidance --out <new-review-directory>
node integrations/codex/.artifacts/build/cli.mjs verify --out <new-review-directory>
```

global root 内使用原 CrewBee `crewbee.json` 格式；例如 `{"teams":[{"id":"coding-team","enabled":true}]}`。项目覆盖继续用项目 `.crewbee/crewbee.json`。CLI export 遇 loader 诊断会停止，避免坏覆盖悄悄回退到内置 Team。guidance 不是权限降级授权，也不代表已安全安装/运行。

打包脚本已写但未运行/验收，CI/CD 已按用户优先级修正暂缓。不要将原型版本视为发布版本。
