# 预览打包与后续发布门槛

2026-12-03 增加 [独立发布准备](release-readiness.md)。Copilot Windows / Ubuntu CI 使用同一脚本生成并校验原生插件和自建目录，并保留 Awesome Copilot 草稿及结构化阻塞项。此前 `package.mjs` 仍可直接构建 preview.2。新的准备命令默认 preview.3，使用独立的 `copilot-cli-v…` 标签前缀。

2026-12-02 已准备 CLI `0.1.0-preview.2` 本地预览交付。默认打包包含 [英文操作指南](../../../integrations/copilot-cli/preview-guide.md)，覆盖安装、选 Team、定制保留、卸载和反馈。原生行为缺口已整理为 [待登记事项](preview-follow-ups.md)。这是待评审归档，发布仍单独处理。

当前交付为可构建预览。Copilot CLI 的 PR 检查只验证打包与启动预检，并把 `.tgz`、校验和与文件清单上传为 Actions 审阅产物。发布与原生运行验收另行处理。

2026-11-28 原生 UI 实验已实际打开 VS Code 1.147.0，因登录/工作区信任未完成，G1 仅受限、G2–G5 未验证、G6 仅流程对照。保持预览状态，不把这次启动视为发布门槛通过。`prepare-ui-probe.mjs` 仅准备一次性工作区，不自动登录、信任、安装或升级；完整记录见 [native-ui-experiment.md](native-ui-experiment.md)。

2026-11-29 已修正实验准备的 shared-data 隔离遗漏，并补只读 upgrade-audit.mjs 与三项离线回归。仍无真实宿主重载/升级验收，不改变发布门槛；不要在旧实验实例登录。公共 strictBody 选项已接入，相关九项契约测试通过。详情见 [isolation-followup.md](isolation-followup.md)。

现有本地命令（从仓库根运行）：

```powershell
node node_modules/typescript/bin/tsc -p scripts/harnesses/copilot-cli/tsconfig.json
node --test tests/harnesses/copilot-cli/adapter.test.mjs
node scripts/harnesses/copilot-cli/package.mjs
```

`package.mjs TEAM_DIRECTORY BINDING_JSON VERSION` 可生成指定目标的候选；默认仅 CLI 示例。VS Code/cloud 代码为已有投影候选，云端本轮不继续打包。

依赖使用仓库现有 esbuild/yaml/zod/TypeScript；没有根依赖或 lockfile 修改。构建/验证目录全部是 `.artifacts/harnesses/copilot-cli/` 下唯一子目录，旧结果保留。预览包运行 hook 需要 Node 22+ 与 Copilot CLI 1.0.117 基线，归档需要 tar。仅在本机 Node 24/Windows 验证，不能宣称 Linux/macOS 已通过。

CLI 包含 Agent Plugins 1.0 plugin.json、com.github.copilot/agents、hook 配置、独立 guard/runtime、只预览默认的启动器、Team contract、README、LICENSE。发布目录提供 tgz SHA-256 以及解包逐文件哈希；哈希证明产物一致性，不是作者签名。没有账户、模型凭据或私有产品资料。源 Team 仍在源码目录，不复制安装缓存。

本地插件升级通过原生重新安装新目录，回滚选旧版本目录；源资产版本、适配预览版本与宿主版本分开。包不能原地覆盖已存在输出。安装/更新/卸载是用户显式操作；当前脚本不操作个人配置。

PR 自审补充：输出映射在创建目录前整体校验，拒绝 Windows 路径别名/ADS 和冲突。归档先写独占 .incomplete；tar 成功及 SHA256 写入后才通过同文件系统 hard-link 无覆盖地生成正式 .tgz，再移除本次 scratch。失败诊断目录/不完整文件保留，不作为成功发布产物；不支持 hard-link 的文件系统报错，不回退到覆盖式晋升。新增小型归档失败/成功回归与受影响 packageTeam 回读均通过，不表示正式发布验收通过。

若真实验收证明增益，再由主 session 集成公共入口、设计独立发布标签（建议 `copilot-cli-vX.Y.Z`），增加 Windows/Linux 类型检查、契约、归档回读及无凭据宿主 smoke CI。CD 应默认只预检，人工触发、保护环境审批后上传固定产物；市场目录、GitHub Release、远端配置都需要另外授权。本轮未创建市场条目或远端 release。
