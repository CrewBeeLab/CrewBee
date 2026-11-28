# Codex 分发设计：暂缓发布

日期：2026-11-28。优先级：有限验证。没有发布包、市场条目或 CI/CD 工作流。

2026-11-29 静态自审修订：本机接入、构建、打包、安装及验收仍暂停。脚本现在等待 build 后再动态加载产物，显式选定无诊断的 coding-team；仅复制列明的文档/许可证及生成资产，拒绝文档/许可证路径中的链接。归档先写 `.pending`，精确文件集/字节摘要与 smoke 成功后才改名 `.tgz`。包内使用独立说明而非仓库 README 的相对路径。仅语法检查通过，**未运行打包及上述失败路径，不是发布 gate 已验收**；`.pending` 和 staging 目录不应被分发。脚本不提供发布或自动安装入口，暂停由当前操作约束控制，不能把存在脚本理解为获准运行。

## 已写内容与实际状态

- `scripts/harnesses/codex/build.mjs`：已运行，esbuild 将公共依赖和适配器打包到 `integrations/codex/.artifacts/build`，不运行根 build/clean。
- `scripts/harnesses/codex/pack.mjs`：优先级调整前已写，**未运行、未验收**。设计为新版本目录、bundle + project assets + portable plugin + 文档/许可证、逐文件哈希、tar 解包检查；不能当作已经通过的发布流程。
- 适配器常量版本 `0.1.0-preview.1` 只标识本地原型，不改变 CrewBee 根包版本。
- 不创建 `.github/workflows/harness-codex-ci.yml` / `harness-codex-release.yml`。不因形式完整而补发布流水线。

## 候选分发结构

若后续通过价值与真机验收，候选为独立 tgz（Node 24 CLI 工具 + 原生项目资产），外加技能插件。插件 portable `plugin.json` 使用 [官方打包规范](https://developers.openai.com/plugins/build/plugins)，无需 MCP 服务即可分发工作流。原生角色安装仍是单独动作，不宣称插件安装自动发现 `project/.codex/agents`。

本机 CLI 探针版本 0.146.0 是验证点，**不是最低版本承诺**。桌面、IDE、其他系统需独立验证。bundle 依赖已有 yaml/zod/esbuild，未新增依赖或修改 lockfile；未来独立分发需核验许可证、包内容和供应链摘要。

## 安装、更新与回滚边界

当前只提供全新目录导出/verify。用户真实 `.codex` / `.agents` 配置未改。未来安装器应先显示碰撞和差异，核对先前 receipt，保留可恢复版本；不能覆盖人工修改。卸载只处理明确由适配器创建且未漂移的文件；本轮没有实现删除操作。

已启用插件的更新遵循宿主重新发现/新会话机制，角色/权限变更不得追认旧会话已应用。插件开关与项目角色是两个来源，卸载插件不等于移除项目角色。

## 重启后 CI/CD 验收门槛

只有 [status.md](status.md) 的重启条件成立才实施：隔离 typecheck、契约测试、打包解包校验、无凭据宿主加载；真实模型验收单独显式触发。先验证预览包，再考虑人工触发发布及版本/tag 对齐。正式市场提交、上传、GitHub Release、配置 token/远端审批均需另行授权；本轮未执行或配置这些动作。
