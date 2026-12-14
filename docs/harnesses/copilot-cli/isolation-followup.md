# VS Code 隔离核查与离线升级回归

日期：2026-11-29。全程静默文本/源码读取与隔离测试；无 computer use、窗口盘点、截图、可见窗口启动、数据库读取或凭据访问。

## 最近项目出现的原因

**已查明配置层原因：原启动命令漏了 shared-data 隔离。** `--user-data-dir` 和 `--extensions-dir` 不涵盖 1.147.0 的 application shared storage。此次结论来自官方固定版本源码和本机发行代码，不需要检查任何最近项目数据库。

| 证据 | 确认内容 |
| --- | --- |
| [1.147.0 GettingStarted](https://github.com/microsoft/vscode/blob/1.147.0/src/vs/workbench/contrib/welcomeGettingStarted/browser/gettingStarted.ts) | 欢迎页的最近项目调用 workspacesService.getRecentlyOpened；不是只能由 Windows Jump List 解释 |
| [实际旧 commit 的 WorkspacesHistoryMainService](https://github.com/microsoft/vscode/blob/8a14f0cc1b08d531eb83255ea3764ae22aa932b5/src/vs/platform/workspaces/electron-main/workspacesHistoryMainService.ts) | 最近列表从 `history.recentlyOpenedPathsList`、`StorageScope.APPLICATION_SHARED` 读取，并写回该共享作用域 |
| [同 commit 的环境路径解析](https://github.com/microsoft/vscode/blob/8a14f0cc1b08d531eb83255ea3764ae22aa932b5/src/vs/platform/environment/common/environmentService.ts) | appSharedDataHome 优先 shared-data-dir，其次 portable shared-data，最后 userHome + product.sharedDataFolderName；不以 user-data-dir 为基准 |
| [StorageMainService](https://github.com/microsoft/vscode/blob/1.147.0/src/vs/platform/storage/electron-main/storageMainService.ts) | 在 appSharedDataHome 下创建 sharedStorage；可从该实例本地 application storage 迁移回退 |
| [参数 schema](https://github.com/microsoft/vscode/blob/1.147.0/src/vs/platform/environment/node/argv.ts) | shared-data-dir 是正式源码注册的 string 参数，但没有普通 help 描述；按已核验版本使用，不宣称长期稳定公开 API |
| 本机安装包静态读取 | 旧版 product.json 的 version/commit 为 1.147.0 / 8a14f0cc1b08d531eb83255ea3764ae22aa932b5，sharedDataFolderName 为 `.vscode-shared`；mainImpl.js 包含上述路径分支，最近列表读取 shared scope；cli.js 注册 shared-data-dir |

因此，原实验在默认 shared-data 根读取已有最近列表，是与源码和启动参数一致的解释。**未读取数据库逐条溯源，不声称知道每条记录由哪个进程产生。** 这不证明 user-data 参数整体失效，也不证明账号、密钥、模型缓存隔离成立。原实验也可能正常写入共享最近列表；本轮不删除或修复用户共享数据。

排除/限制：此前安装目录无 portable data、无 VSCODE_PORTABLE；本轮再检查 VSCODE_PORTABLE / VSCODE_APPDATA / VSCODE_DEV 均未设置，但不能反推启动当时全部环境。源码显示 VSCODE_APPDATA 优先于 user-data-dir，未来必须检查。[解析顺序](https://github.com/microsoft/vscode/blob/1.147.0/src/vs/platform/environment/node/userDataPath.ts)。

版本漂移：当前 code.cmd 已指向另一个已安装构建 1.148.0 / 661626d0e72f97806550790a98fb87116c9db825；其 product.json 同样使用 `.vscode-shared`，cli.js 同样有 shared-data-dir。没有启动它。后续不能把旧 1.147.0 观察当成新版本验收，须重新记录实际启动版本并核对其源码分支。

## 修正与验收条件

已修正 prepare-ui-probe.mjs，新增独立 shared-data 空目录，probe.json 给出三根启动参数预览。新准备产物是 `.artifacts/harnesses/copilot-cli/native-ui-8ynwjH/`，**未启动 VS Code**。旧的 native-ui-jVDkMf 保留作证据，**不要在旧实例登录**，也不要复用其 user-data 作为“全新”实例。

在用户安排 GUI 时间后，满足以下条件才进入登录步骤：

1. 新建同一实验根下互不重叠的 user-data、extensions、shared-data；三者启动前为空，不从旧根迁移，路径无符号链接/重解析点。记录绝对路径、原生版本及参数。环境无 VSCODE_PORTABLE / VSCODE_APPDATA / VSCODE_DEV 覆盖。所有 workspace 文件来自已审阅的只读夹具。
2. 按 probe.json 的 launchArgsPreview 使用三个参数。该命令会打开窗口，**本轮没有执行，也不应在未安排时间时执行**。不得关闭用户其他窗口，不使用 disable-workspace-trust 或导入个人 Profile/Settings Sync。
3. 只核对新实验目录的文件路径/创建时间等元数据，确认三根被实际采用；不读取 state.vscdb 或认证存储。界面核对 Recent 不再出现非实验项目，原生扩展和用户设置没有继承个人定制。若仍出现外部记录，立即停止登录，保留元数据并回到源码核查。
4. 核对尚未登录且未开启 Settings Sync，不把原生内置扩展误判为用户扩展泄漏；如意外已有账号/会话则停止，不读取令牌也不自动登出。以上只能验收本次配置/历史的隔离边界，**不是 OS 级凭据沙箱证明**。若用户要求完全隔离所有账户状态，应另行安排独立 OS 用户或 VM；本轮不创建此环境。
5. 登录后的真实模型运行另行记录 harness、模型、角色来源与执行证据；COPILOT_HOME/CACHE_HOME 是否被 IDE 路径采用仍未验证，不能以环境变量存在代替证明。

## 用户届时的手动步骤

当前无需操作。安排时间后，先完成以上隔离检查，再按下列最小步骤继续：

1. 若欢迎层要求登录，先选择不登录的继续入口以检查隔离；不要在旧实例认证。只打开新实验工作区。
2. 查看该工作区内容后，使用状态栏 Restricted Mode 或命令 `Workspaces: Manage Workspace Trust`，只信任 `crewbee-ui-probe` 文件夹，不信任仓库父目录或整块磁盘，不禁用 Workspace Trust。[官方信任入口](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)。
3. 从 Copilot 状态菜单选择 Sign in to use Copilot，或命令 `GitHub Copilot: Sign in`，由用户在官方认证页面自行完成并核对账户；不向助手发送密码/验证码/令牌，不启用 Settings Sync，不购买或升级订阅。若现有资格不足则停止模型实验。[官方登录入口](https://code.visualstudio.com/docs/setup/copilot)。
4. 进入 Open Customizations → Agents，核对四个角色来源；之后才执行 design.md 的 G2–G4 独特值与只读协作实验。此处是待执行步骤，非本轮完成记录。

## 离线升级回归范围

新增 upgrade-audit.mjs，输入 baseline/local/incoming 三份目录，只读逐文件 SHA-256 比较，不解析或重新序列化未知字段，也不合并/安装/修改任何目录。报告 unchanged、same-change、take-incoming、preserve-local、conflict；双方不同修改/修改与删除冲突返回退出码 2。存在用户改动时 requiresReview=true；无冲突不代表适合无人审阅发布。

执行 `node --test tests/harnesses/copilot-cli/upgrade-audit.test.mjs`：**3/3 通过**。证据目录 `.artifacts/harnesses/copilot-cli/upgrade-audit-Cw1ZN5/`，含 v1、v1-custom、v2、audit.json、resolved-local-win、rollback-custom-v1。

覆盖：角色双方修改、上游删除但本地修改、Team 规则仅本地修改、仅上游修改、用户未知文件；保留未知 YAML 字段、注释、BOM、CRLF 与原始字节；比较前后哈希不变；模拟明确选择保留本地的独立候选，再复制旧定制快照回滚；已有输出拒绝覆盖。

这是离线文件级回归，模拟决策由测试显式给定。不是 UI 冲突解决器、完整语义合并、源/投影双向同步或真实宿主重载。G5 的这一子项有证据，完整 G5 仍待安排 GUI 验证。
