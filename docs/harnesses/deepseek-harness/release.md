# 打包实验与发布边界

状态：**本地候选包，未发布，停止扩展 CI/CD**。后续优先级修正要求仅解除关键不确定性；已有构建脚本保留，未新建工作流、远端环境、npm release 或市场条目。

2026-11-29 原生安装已验收。当前本地预览 `crewbee-deepseek-harness-0.1.0-preview.1.tgz` 共 23 文件、175265 bytes，SHA256 `da7d0fae3e3c8c67ac5d5700935057d1aef646998c8d2b4eae23388e6c34d2ad`。其工具根已修复并通过四角色空会话检查。离线安装使用官方 `dsh plugin --profile web add <本地归档> --offline --ignore-scripts --config.auto-install-peers=false`，归档与宿主版本均固定。[安装与哈希证据](evidence/native-install-2026-11-29.json)

同名本地 v2 归档可经相同命令更新。官方 profile 编辑器保存整行，同行的上游默认值会受旧覆盖影响。对本实验唯一已知的名称定制，使用官方 editor 从当前继承配置重新应用该字段，再冷启动核对。实际用户配置需先比较并明确保留其定制，不能直接照搬覆盖。该试验未验收通用升级器、变更 preset ID 后的迁移或 GUI 安装。旧归档均为历史证据。

**2026-11-29 PR 自审后：下列 tarball 仅为历史候选，尚不包含源文件复制/链接保护/失败输出修复。本轮按要求只做受影响回归，未重新 build/pack 或运行宿主。下一次真正生成候选须包含本次修复并重新核对归档，不能把旧 SHA 当当前源码产物。**

2026-11-29 最新：原生 CLI/profile 加载、configEditor 保存重启、v1/v2 显式选择及回滚已通过；本地 profile 的正式 package-name 解析加载通过。两处原生 schema 修复已重新构建、pack 并解包核对。旧损坏 tarball 只作历史；未发布。官方 Plugins GUI/远端 npm 安装仍未验收。

当前候选路径：`.artifacts/harnesses/deepseek-harness/build-dba41773-66d7-41f4-9eb7-73944f413dae/pack-23ad86d4-37aa-4111-aa7b-71dcd35bcf09/crewbee-deepseek-harness-0.1.0-preview.1.tgz`，23 文件、174824 bytes，SHA256 `9a3d0739ae315d30fde5a889ac27851f645b4112aca79487ae606f84080404df`。同目录 `pack-result.json`、`verification.json` 保存 npm integrity、全文件哈希比对和解包 init/project 结果；脱敏摘要见 [G5/打包证据](evidence/upgrade-rollback-2026-11-29.json)。

此最终候选还启用公共 `strictBody`：拒绝无标题正文/重复归一化 key，合法补充段落在资产中保留并遵循显式投影 include。typecheck/build、12/12 契约测试及解包检查通过。标准四角色投影摘要未变，native G5 未重复；其真实宿主证据对应前一构建，最终仅增加源加载诊断，不宣称最终 tarball 已经走远端分发验收。

## 包形态

`crewbee-deepseek-harness@0.1.0-preview.1` 是本地暂定名称/版本，未核验名称占用或发布权限。ESM Cordis plugin，`dsh.bundle.patch` 指向生成的 `cordis.patch.yml`。内含 adapter、CLI、薄 plugin bridge、plan、公共派生只读 Team source/template、README、MIT LICENSE 与 bundled yaml 第三方许可。没有模型凭据、profile 配置、私有资料或 downloaded upstream source。

源码兼容目标固定 DSH `0.2.3-alpha.3`；Node 要求 `^24.22.3 || >=26.13.1`；运行 peer 为 `@deepseek-ai/dsh-tools` 同版。Cordis/宿主服务不被重新打包。真实加载仅证明本轮固定版本/隔离 overlay 路径可行，尚不构成广泛兼容或完整发布支持承诺。

## 已有本地流程

```sh
node node_modules/typescript/bin/tsc -p scripts/harnesses/deepseek-harness/tsconfig.json
node scripts/harnesses/deepseek-harness/build.mjs
node --test tests/harnesses/deepseek-harness/contract.test.mjs
```

读取 `.artifacts/harnesses/deepseek-harness/latest.json`，切换到其 `package` 目录后：

```sh
npm pack --ignore-scripts --json --pack-destination <该次run目录>
```

此命令不执行根 package 的 prepack/build/clean。每次 build 新建 UUID 路径，不清理共享 dist，不覆盖源资产。解包到新目录后运行包内 `cli.mjs init/project` 验证携带依赖后的独立使用，不需要安装 DSH 或 API key。

自定义 Team `project` 生成独立名称 `crewbee-dsh-<teamId>`，目标必须不存在；不会自动发布或安装。包含的 Team 内容应由用户审阅是否允许分发。

## 后续真正发布前置条件

1. 真实受支持 Node/DSH Loader 导入和 preset 激活已通过；2026-11-29 profile API 保存、重启及重复 ID 冲突验证通过。模型端到端并行/review/介入/恢复尚未验收；实验授权已具备，缺隔离模型就绪。
2. 对真实目标用户比较原生 Creator/preset 维护成本，证明存在足够增益，再决定恢复 CI/CD 建设。
3. CI 应覆盖独占 typecheck、契约、打包/解包、真实无凭据导入，并锁宿主版本；模型检查为独立显式作业。
4. CD 应先产出审阅候选包与摘要，人工触发且有发布环境审批；用户批准后才进行 npm preview 标签发布或市场提交。本轮没有实现这些自动化，也未配置托管审批。

原生安装/卸载入口是 Plugins 或 `dsh plugin --profile web add/remove`；实际修改用户 profile 仍需明确授权。回滚保留旧包与 Team revision，并使用匹配 preset 的会话；旧 revision 未保留时冷恢复可能失败。不要在活跃任务期间无提示卸载插件。

追加 G5 实验验证 `configEditor` 插入两代完整原生副本、接受非冲突默认/明确保留用户冲突、切换 selectedDefault、冷启动和回滚；本地包名解析通过，分发安装未验收。实验 fork digest 和诊断插件未纳入候选包；不声称实现产品级三方合并、多行事务、源资产同步或活跃会话迁移。新候选仅重建当前修复源码；无发布或 CD。

候选解包后可运行 `node scripts/harnesses/deepseek-harness/verify-pack.mjs <fresh-pack-directory>`，验证 tarball 文件与同 run 构建一致并执行独立 init/project；该脚本创建新 smoke 目录与证据，拒绝重复使用已有目标。升级策略保留旧 revision，完整新 revision audit 后才切换未来会话默认值；插入中的部分新版仍可能出现在 picker，尚无原子 Team staging 保证。

自审修复后的生成边界：模板与源副本只收录 `*.agent.md`（与 loader 相同，不限制 basename 大小写）、两个 Team YAML、TEAM.md/README.md 普通文件。链接源/非普通输入拒绝；字节读取后写新文件，不保留文件链接。全部输入与模板转换预检完成后才独占创建目标；Team/package 清单最后写入，build 的 latest 只在成功后更新。坏输入不会留下可用清单，运行中磁盘等 I/O 失败可能留下未完成目录，保留供检查，不自动删除。未承诺任意并发文件系统攻击下的原子性或源配置升级能力。
