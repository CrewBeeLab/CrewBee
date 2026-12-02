# OpenCode 适配交付

保留现有 npm `crewbee` 双版本插件；本目录只存隔离验证与候选产物，不维护第二套插件。

正式包用 `npm run pack:release` 从独占目录生成。运行 `node scripts/harnesses/opencode/release-plan.mjs --check-registry` 生成结构化预检、归档摘要与英文生态索引草稿。正式包、CI 材料白名单与实际发布权限见 [发布准备](../../docs/harnesses/opencode/release.md)。

- [状态和价值判断](../../docs/harnesses/opencode/status.md)
- [官方能力调研](../../docs/harnesses/opencode/research.md)
- [用户路径](../../docs/harnesses/opencode/design.md)
- [协作边界](../../docs/harnesses/opencode/collaboration.md)
- [发布与 CI](../../docs/harnesses/opencode/release.md)

从仓库根执行 `node scripts/harnesses/opencode/verify.mjs`。结果在本目录 `.artifacts/latest.json`，包含 packageRoot、tarball、SHA-256、测试摘要。独立 host smoke 脚本只加载指定版本 CLI，未替代真实模型协作验收。

已有 2.x 客户端可运行 `node scripts/harnesses/opencode/local-host-round.mjs <executable>`，无需下载或改真实配置。2.4.1 的真实发现、定制值和重启重载结果见 [本轮摘要](native-round-2026-11-28.json)；模型协作、GUI 和升级冲突仍未验收。

后续 G5 显式冲突处理/回滚已通过，见 [升级实验摘要](upgrade-round-2026-11-29.json)，复验入口 `upgrade-round.mjs <executable>`；它不是自动升级器。G3 的无凭据准备和用户就绪运行见 [provider runbook](../../docs/harnesses/opencode/g3-provider-runbook.md)，模型路径仍未执行。
