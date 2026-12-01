# Kimi 本地打包与发布边界

2026-12-02 06:30 轮次：按预览交付优先的现行授权，新增 `harness-kimi-code-ci.yml`，在 Linux、Windows 复用现有 `verify.mjs` 完成隔离类型检查、契约测试、导出与打包，独立核验最终 ZIP、SHA-256、文件集合和逐文件摘要。Actions 仅上传示例 ZIP 与校验和，不上传 CLI、临时测试目录、原生配置或凭据。没有 CD 或发布，也没有启动 Kimi 宿主、登录或运行模型。以下“暂不建立 CI/CD”是先前阶段决定，CI 部分以本段为准；发布与原生验收边界不变。

2026-12-02 更新：当前可从预览分支构建并交付本地 ZIP 候选。安装、选择、升级预检、卸载和反馈入口见 [English user guide](../../../integrations/kimi-code/README.md)。本轮不创建正式发布或市场上架。

优先级调整后保留已实现的本地包实验，**暂不建立 CI/CD，不发布、不上传市场**。当前输出是开发预览，不是正式支持版本。

## 已实现

`node scripts/harnesses/kimi-code/verify.mjs` 执行宿主目录隔离的类型检查、esbuild 打包、Node 契约测试、CLI 发现/导出/哈希核验、Python ZIP 打包与读取验证。根 `package.json`、lockfile、tsconfig、共享 dist 和已有 workflow 没有修改。

插件目录包含 `kimi.plugin.json`、四个 `agents/*.md`、`commands/start.md`、README、`crewbee.projection.json`。不包含原始用户配置、凭据、会话日志、内部资料或绝对来源路径。来源记录为语义哈希；包内容 hashes 用于检测意外手工修改，不是签名或信任保证。CLI bundling 的法律声明由 esbuild 生成并随本地构建保留；本轮不分发 CLI。

```sh
python scripts/harnesses/kimi-code/package.py <generated-plugin-directory> <new-output.zip>
```

ZIP 文件名排序、固定 entry 时间戳；同一输入在当前 Python/zlib 环境连续打包字节一致。打包前严格检查哈希与文件集合，拒绝符号链接、缺文件、额外文件、手改产物和已存在的 ZIP。产出 `.sha256`。跨 Python/zlib 版本不保证压缩字节一致。

2026-11-29 自审修正：归档集合限制为声明的 `agents/<id>.md`、固定 plugin/command/README/provenance 文件；修改 hash manifest 不能把任意配置、测试或私有文件加入归档。原生 plugin 的名称、版本、发现入口及字段集合一起检查。根/内部符号链接和 Windows reparse point（含 junction）均拒绝。内容哈希仍不是签名，不证明源资产可信或原生已经加载。

打包在目标父目录下新建独占临时目录，验证 ZIP 后先创建回执、最后创建最终 ZIP；目标和回执都使用不可覆盖的硬链接。文件系统不支持硬链接时直接失败，不降级覆盖。正常异常清理只移除本次临时内容及仍指向本次内容的回执；进程被强杀可能留下临时目录或孤立回执，重试应使用新输出名并由人审阅残留。不存在自动清理用户目录或安装副本的行为。

基线：Kimi Code CLI 2.8.1 / Node >=22.19.0。开发构建使用仓库已有 TypeScript、esbuild、yaml、zod；ZIP 用 Python 标准库。生成后的插件不需要 Node CrewBee 服务或 Python 常驻程序。

## 将来升为优先推进后的流程（未实施）

- 单独 preview 版本，不改 CrewBee 根发布版本。Team version 与 adapter version 分开追踪；本地样例当前为 `0.1.0-preview.1`。
- CI 复用现有独立 verify 入口，在 Linux/Windows 干净 checkout 测试；真实宿主测试单独门禁，不能用 mock 代替。
- CD 默认仅预检/打包；人工触发，并且完成真实加载/并行/权限/介入验收后才进入发布。代码审阅、发布账号与审批设置仍需用户授权。
- Kimi 插件安装可使用已批准的 ZIP URL/固定 GitHub tag。CrewBee monorepo 根没有 Kimi manifest，不能未经验证就让用户安装仓库根 URL。
- 回滚保留旧包和源资产，用户重装对应目录/固定版本，然后开新会话。当前会话绑定和快照不承诺自动迁移。
- 市场上架的审核流程与条件本轮未验证，不设计自动上传脚本，不假称已接入市场。

暂不创建 `.github/workflows/harness-kimi-code-ci.yml` 或 `harness-kimi-code-release.yml`，避免在增益与宿主约束尚未确认时扩大维护成本。
