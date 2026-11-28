# Antigravity 实验集成

优先级：**有限验证**。这是复用 CrewBee Team 资产的原生插件投影原型，不是完整运行时或已发布宿主支持。

- 入口与价值判断：`docs/harnesses/antigravity/research.md`
- 当前验证：`docs/harnesses/antigravity/status.md`
- 示例：`example-teams/audit-team/`，Leader + 两个只读成员 + 独立 Reviewer。
- 构建：从仓库根运行 `node scripts/harnesses/antigravity/package.mjs integrations/antigravity/example-teams/audit-team`。
- 输出：本目录 `.artifacts/` 下的唯一新目录，保留旧产物，不修改用户配置。

未安装、未发布、无模型调用。宿主原生校验缺失时 host-check 默认报告 skipped；发布门禁应使用 `--required`。不可把 offline tests 通过当作真实并行或只读边界验收。
