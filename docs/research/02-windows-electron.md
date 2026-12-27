# 02 · Windows 桌面封装（Electron）技术预研

- 项目：班级王朝（2D 校园模拟 / 班级权力策略游戏）
- 方向：Windows 桌面封装（只研究 Electron 与 Windows 分发，不含 Phaser 核心与 Android）
- 核查日期：**2026-12-26**（Asia/Hong_Kong）
- 状态：**只做研究与文档**；本机未安装任何软件、未 `npm install`、未初始化项目、未运行构建。版本结论来自 npm 只读查询、GitHub API 与官方文档。
- 标注约定：
  - **已验证**：有官方文档 / 官方仓库 / npm 注册表 / 本机只读命令的直接证据。
  - **推断**：基于已验证事实的工程判断，未直接实测。
  - **未验证**：需要后续 MVP 构建或真机测试才能确认，不能写进最终承诺。

---

## 0. 结论速览（TL;DR）

| 问题 | 结论 |
|---|---|
| Electron 最新稳定版 | **45.8.2**（2026-12-18 发布），45 线；Chromium 156.0.8078.159、Node 24.24.0、V8 15.6。45.0.0 于 2026-10-20/21 stable，线索正确。**已验证** |
| 支持周期 | 官方支持最新 3 个稳定大版本（当前 43/44/45）；45 线 EOL 约 **2027-04-27（暂定）**；46 稳定版计划 2027-01-05（暂定）。**已验证** |
| 用户是否需要预装运行时 | **不需要**。Electron 把 Chromium + Node.js 打进应用，只需 Windows 10 及以上、x64 或 arm64；无需 Node/npm/WebView2/.NET。**已验证** |
| 平台限制 | Electron 45 只提供 **Windows 10+ x64/arm64**；**Windows 7/8/8.1 不支持**（Electron 23 起）；**Windows 32 位不支持**（Electron 44 起）。**已验证** |
| 打包工具推荐 | **electron-builder 26.18.0**（当前 stable；27 仍是 alpha）。Electron Forge 8.1.2 是官方推荐工具，但**要求 Git**（本机没有）、没有 portable 目标、Squirrel 被 electron-builder 文档列为 legacy。**已验证 + 推断** |
| 推荐分发格式 | **NSIS 单文件安装包为主**（`..Setup..exe`），**portable 单文件 EXE 为辅**（`.exe` 绿色版）；zip 可作备用；MSI 可行但不适合「分享给朋友」。**已验证能力，推荐为推断** |
| 包体量级 | 官方 `electron-v45.8.2-win32-x64.zip` = **151.3 MB**（已验证）；不含游戏资源的 NSIS/portable 预计 **≈90–120 MB**（推断，未实测）；安装后磁盘占用预计 350–500 MB 级（推断）。游戏素材会在此基础上叠加。 |
| 代码签名 | 不签名 → 首次运行出现 SmartScreen「Windows 已保护你的电脑」，Win11 Smart App Control 还可能直接拦截；OV 证书约 **$150–300/年**，新文件仍会先警告，之后靠同一发布者累积信誉；**EV 自 2024 年起不再免 SmartScreen 警告**（$400+/年，不推荐为 SmartScreen 买）；Azure Artifact Signing 约 $9.99/月，但个人仅限美/加，国内个人大概率不可用。**是否签名需用户决定**。**已验证（Microsoft）** |
| 离线关键点 | 不引入 `electron-updater`、不配 `publish`、不调用 `autoUpdater` / `crashReporter.start`；**必须 `spellcheck: false`**（否则 Chromium 可能联网下载拼写词典）；使用 CSP + 运行时拦截 http(s)/ws + 权限全拒绝。**已验证 API 行为** |
| 本机缺口 | Node v24.23.0 / npm 11.21.3 / Python 3.14 有；**git 缺失**、**Visual Studio Build Tools 缺失**（纯 JS 项目暂不需要）、WiX/NSIS/signtool 未预装（electron-builder 会自行下载，不需要预装）。**已验证（本机只读检查）** |
| 最大风险 | 包体大（100 MB+）、SmartScreen/杀软误报、Win7/32 位与国产 Linux 无法运行、首次构建需联网下载工具集、路径含中文（`E:\班级王朝`）需实测、代码签名成本与资质。 |

---

## 1. Electron 版本、依赖与支持周期

### 1.1 版本核实（2026-12-26）

只读命令（**已执行，仅查询**）：

```bash
npm view electron version          # 45.8.2
npm view electron dist-tags.latest # 45.8.2
```

| 项目 | 值 | 证据 |
|---|---|---|
| npm `latest` | **45.8.2**（2026-12-18 发布） | `npm view`、GitHub Release v45.8.2 资产、`releases.electronjs.org/releases.json` |
| Electron 45.0.0 stable | 2026-10-20/21（schedule 写 10-20，release JSON 写 10-21），45.8.2 是其补丁版 | Electron Blog《Electron 45》、Release API |
| Chromium（45.8.2） | **156.0.8078.159** | releases.json |
| Node.js（45.8.2） | **24.24.0** | releases.json（45.0.0 首发为 24.22.0，随补丁升级） |
| V8（45.8.2） | 15.6.75.113-electron | releases.json |
| 46 线 | 46.0.0-beta.7（2026-12-21）；稳定版计划 2027-01-05（暂定） | schedule / releases.json |
| 当前支持的大版本 | 43（43.10.1）、44（44.13.3）、45（45.8.2）；42 已 EOL（2026-10-20） | Electron 45 Blog、schedule |

**支持周期规则（已验证）**：Electron 官方只支持最新 3 个稳定大版本，每条线只维护最新小版本；每条线大约随每 8 周一个大版本滚动。45 线 EOL 在 schedule 上标注为 **2027-04-27（†暂定）**；43 线 2027-01-05 结束，44 线 2027-03-02 结束。**推断**：若项目 2027 年才正式发布，应计划升级到 46/47；在当前（2026-12）把 `electron` 精确锁在 `45.8.2`，并在接近发布时复核。

### 1.2 用户机器是否需要预装运行时

**不需要（已验证）**：
- Electron 官方定义：*"By embedding Chromium and Node.js into its binary..."*（[Electron 文档 Introduction](https://www.electronjs.org/docs/latest/)）。
- Electron 45 的 Windows 发行包 `electron-v45.8.2-win32-x64.zip` 已包含可执行文件、Chromium 资源与 Node 运行时；NSIS/portable 只是把它们再封装。
- 用户不需要安装 Node.js、npm、Chromium、WebView2 或 .NET；**只要能运行 Windows 10 及以上 x64/arm64 的机器**。
- Electron 自身不提供 Windows「运行时安装包」；应用即运行时。

**平台硬限制（已验证）**：
- README（v45.8.2）：*"Windows (Windows 10 and up): Electron provides x64 (amd64) and arm64 binaries"*。
- Electron 44 起移除 32 位构建：*"Windows 32-bit (ia32) support removed; only 64-bit x64 and arm64"*（Electron Blog《Electron 44》，Breaking Changes）。
- Electron 23 起不再支持 Windows 7/8/8.1（Electron Blog《Farewell, Windows 7/8/8.1》，2022-11-29）。

**未验证**：Windows 10 具体最低 build（例如 22H2）官方 README 只写「Windows 10 and up」；Chromium 156 在 2026 年底对 Windows 10 的实际最低 build 需真机验证。**不要向用户承诺 Windows 10 的所有旧版本都能运行**。

### 1.3 对项目的版本建议

- **阶段 1–2**：`electron@45.8.2` 精确版本（`devDependencies`，不用 `^` 自漂移），并提交 lockfile。
- 升级窗口：每 8 周一个大版本；安全补丁跟随 45.x。发布前检查 `npm view electron dist-tags.45-x-y`，确保用的是 45 线最新。
- 若发布时 46 已稳定且 45 即将 EOL，升级到 46 线即可（Electron 45→46 的 breaking changes 需按官方文档评估；本项目无 Node 原生模块，迁移面较小）。**未验证**。

---

## 2. 打包工具：electron-builder vs Electron Forge

### 2.1 当前版本与活跃度（2026-12-26 查询）

| | electron-builder | Electron Forge |
|---|---|---|
| 最新版 | **26.18.0**（2026-10-20 发布；npm `latest`） | **8.1.2**（2026-12-17 发布） |
| 维护方 | 社区项目（electron-userland，主要维护者 mmaietta 等），Electron 官方文档将其列为**第三方社区工具**（不提供官方支持） | Electron 官方（OpenJS Foundation） |
| Node 要求 | `engines.node >= 14`（**已验证**）；本机 24.23.0 满足 | 文档要求 Node **≥ 22.17.0**，npm `engines` 写 `>= 22.13.0`；本机 24.23.0 满足 |
| Git 前置 | 官方前置条件**未列 git**（本地打包不需要 Git；见 §4.6） | 官方 Getting Started 明确要求 **Git**（**已验证**） |
| Windows 安装包 | `nsis`（默认）、`nsis-web`、`portable`、`zip` 等 | Squirrel.Windows、WiX MSI（需预装 WiX Toolset v3）、ZIP、AppX(legacy)、MSIX |
| 代码签名 | 内置 signtool / Azure Trusted Signing（现 Artifact Signing）配置 | 内置（证书配置 + maker 透传） |
| 自动更新 | electron-updater（NSIS 支持最好） | 官方 autoUpdater / 第三方 |
| 仓库活跃度 | ★约 14.7k，开放 issue 约 93，最近 push 2026-12-25 | ★约 7.2k，开放 issue 约 262，最近 push 2026-12-23 |
| 版本线 | v26 稳定、v27 alpha（`27.0.0-alpha.18` 存在） | v8 稳定 |
| 文档注意 | 官网默认展示 **next(v27，未发布)** 文档，查看当前行为必须切到 **v26**（URL 带 `/v26/`） | 文档与 v8.1.2 一致 |

（星标 / issue 数来自 GitHub API，2026-12-26；为动态数字，仅说明活跃度。）

### 2.2 推荐：electron-builder 26.18.0

**推荐理由（已验证事实 + 推断）**：
1. 本项目「通过文件分享给朋友」最需要 **NSIS 单文件安装包** 与 **portable 单文件 EXE**，electron-builder 两者都是一等公民；Forge 没有这两者（Squirrel 体验不同且被 electron-builder 文档标为 legacy、不推荐；MSI 需额外 WiX）。
2. 本机**没有 Git**：Forge 的入门文档把 Git 列为前置条件（`npx create-electron-app` / 官方文档），选择 Forge 意味着必须先装 Git（本阶段禁止安装）；electron-builder 的本地打包不依赖 Git。
3. 单文件 `electron-builder.yml` 可同时声明 appId、目标、arch、icon、NSIS 选项、fuses、签名，后续接入 electron-vite 只需 `electron-vite build && electron-builder --win --x64`。
4. 风险：electron-builder 是社区项目、v27 尚未稳定、27 文档与 26 行为可能不同；**必须锁 26.18.0 并读 v26 文档**。

**何时改用 Forge（保留选项）**：若主团队希望全程使用 Electron 官方工具链、可安装 Git、并接受 Squirrel/zip（或另装 WiX 做 MSI），Forge 8.1.2 也完全可用，且有 Vite + TypeScript 官方模板。**两者不要混用**。**推断**：以本项目场景，Forge 的优势主要体现在「官方 + 自动更新/发布生态」，而本项目的硬约束是纯离线、无需发布，因此优势发挥不出来。

### 2.3 各工具能产出什么（Windows）

| 格式 | electron-builder | Electron Forge | 说明 |
|---|---|---|---|
| NSIS 安装包 `.exe` | ✅ 默认 | ❌（无 NSIS maker） | 单文件、可自定义安装/卸载、支持多语言与 LZMA 压缩 |
| portable 单文件 `.exe` | ✅ | ❌ | 免安装，运行前解压到 TEMP |
| zip | ✅（通用归档目标，源码 `archiveTargets` 含 `zip`，不在 Windows 目标表中，⚠️未实际构建验证） | ✅ `@electron-forge/maker-zip`（文档：无平台依赖，任何平台可运行） | 解压即用，无安装/卸载/快捷方式 |
| MSI | ✅ `msi` / `msi-wrapped`（需下载 WiX 工具集；⚠️未实测） | ✅ `@electron-forge/maker-wix`，但**必须预装 WiX Toolset v3** | 面向企业 GPO/SCCM/Intune；安装需管理员 |
| AppX / MSIX | `appx`（v26）；MSIX 在 v27 docs 有（未发布） | Forge v8 有 `maker-msix`（另有 legacy AppX） | 商店 / MDM；侧载需受信任证书 |
| Squirrel.Windows | ✅（legacy） | ✅ 默认 Windows 安装器 | electron-builder 文档明确「Legacy (not recommended)」；非本项目首选 |
| nsis-web | ✅ 小引导器 + 安装时联网下载 | — | **安装时需要互联网，违反离线前提，禁用** |

来源：electron-builder v26 `targets.md`、`nsis.md`、源码 `targetFactory.ts`；Forge 各 maker 文档。

---

## 3. 推荐分发格式与包体量级

### 3.1 各格式对「分享给朋友」的适用性

| 格式 | 分享便利 | 用户安装体验 | 离线 | 管理/卸载 | 结论 |
|---|---|---|---|---|---|
| **NSIS 安装包** | 一个 `.exe`，微信/QQ/网盘直接发 | 双击 → 安装 → 开始菜单/桌面快捷方式；默认 **one-click、per-user，通常不弹 UAC** | ✅（不用 `nsis-web`） | 有卸载项；写入注册表 | **主推** |
| **portable 单文件 EXE** | 一个 `.exe`，最省事；可放 U 盘 | 双击即用；首次启动需解压到 `%TEMP%`，**启动较慢**；可能被杀软/安全策略更敏感 | ✅ | 无卸载/快捷方式；换版本即覆盖 | **副推**（给不想安装的朋友） |
| zip | 需先解压 | 解压后双击 exe；无快捷方式 | ✅ | 手动删 | 备用/测试 |
| MSI | 体积相近 | 企业式安装，通常 per-machine **需管理员** | ✅ | 有卸载 | 不推荐（除非企业分发） |
| nsis-web | 小文件 | 安装时联网 | ❌ | — | **禁用** |
| Squirrel | 多文件（Setup.exe + nupkg + RELEASES） | 无提示安装；对文件分享不友好 | ✅ | 有 | 不推荐 |
| AppX/MSIX | 侧载需信任证书 | 商店式 | ✅ | 有 | 不走商店就不建议 |

**建议输出（MVP 到发布）**：
1. `ClassDynasty-Setup-<version>.exe`（NSIS，x64，per-user，one-click）——发给朋友的首选。
2. `ClassDynasty-Portable-<version>.exe`（portable，x64）——绿色版备用。
3. 不构建 MSI、AppX/MSIX、nsis-web、Squirrel。

**具体建议配置**：
- NSIS 保持默认 `oneClick: true`、`perMachine: false`（**与用户无管理员权限的默认一致**），避免 UAC 和安装模式选择页；如果要「选择安装目录」，改为 `oneClick: false` 会进入 assisted 模式并出现 per-user/per-machine 选择页（**可能触发 UAC**），与「点两下就装好」的目标冲突，MVP 不建议。
- `requestedExecutionLevel: asInvoker`（schema 默认；**不要**设成 `requireAdministrator`）。
- `deleteAppDataOnUninstall: false`（默认）：卸载后 `%APPDATA%` 里的存档保留；若将来想「卸载即清档」需用户确认，避免误删存档。
- 安装包与 portable 的文件名用**纯 ASCII**（`ClassDynasty-...exe`），产品窗口/快捷方式名仍可叫「班级王朝」；减少网络传输、杀软和旧工具的乱码风险。

**已知限制（已验证）**：
- portable 目标本质是自解压包，`PortableOptions.unpackDirName` / `useZip` 等选项说明它会把应用资源解压到 TEMP（默认按 UUID 目录），因此**启动更慢**、且可能更容易触发启发式查杀。**推断**：对包含大量游戏素材的项目，优先推荐 NSIS 安装包，portable 作为备选。
- NSIS 安装到 per-user 时通常落在 `%LOCALAPPDATA%\Programs\...`（⚠️**未在本机实测**，以实际构建为准）；用户数据仍写 `%APPDATA%`（见 §6.5）。
- portable 的存档**默认也不在 EXE 旁边**，而在 `%APPDATA%\<应用名>`；若希望「数据跟着 U 盘走」，需要主进程显式 `app.setPath('userData', ...)` 并使用 `PORTABLE_EXECUTABLE_DIR` 等环境变量（electron-builder `nsis.md` 列出这些变量），但可写性/权限需自己处理。**推断**。

### 3.2 包体量级（区分已验证与估算）

| 项 | 数值 | 性质 |
|---|---|---|
| `electron-v45.8.2-win32-x64.zip` | **151.3 MB** | **已验证**（GitHub Release API，2026-12-26） |
| `electron-v45.8.2-win32-arm64.zip` | **149.0 MB** | **已验证**（同上） |
| 空白 Electron 应用的 NSIS 安装包（LZMA） | 约 **90–120 MB** | **推断/估算**：官方文档称 NSIS 的 LZMA 压缩效果很好，但未给数字；未构建实测 |
| 空白应用的 portable EXE | 约 **90–120 MB** | **推断**（同为 7z/LZMA 自解压） |
| 空白应用的 zip | 约 **150–170 MB** 级 | **推断**（接近官方 zip） |
| 安装后磁盘占用 | 约 **350–500 MB** | **推断**（Electron 45 解压后的 Chromium+Node 体量；需实测） |
| 加入游戏素材后 | 在以上基础叠加；PNG/WebP/OGG/MP3 已压缩的素材**几乎 1:1 增加**，未压缩素材按压缩比折算 | **推断** |

**降体积手段（已验证的配置项 + 推断效果）**：
- `electronLanguages: [zh-CN, en-US]`（electron-builder 支持，默认保留全部 locale）——可裁掉大量语言 `.pak`，具体节省多少需实测。**已验证字段存在，节省量未验证**。
- `asar: true`（默认开启）减少文件数，但不显著减小体积；不要把已压缩媒体再指望 asar 压缩。
- 素材格式压缩（WebP/OGG）、纹理图集、去掉未使用素材；Vite 构建 `sourcemap: false`。
- 不需要 Node 原生模块；`files` 只包含 `out/**/*`、`package.json`（及必要的运行时依赖），不要把 `node_modules`、测试、源码、`docs/` 打进包。
- **不要把 Electron 换成「不带 Chromium」的壳来省体积**（如 Tauri/WebView2）：那属于另一条技术路线，不在本预研范围，且本项目已确定 Electron。

---

## 4. 关键配置要点

### 4.1 身份：appId、productName、executableName、图标

| 配置 | 建议值 | 依据 / 说明 |
|---|---|---|
| `appId` | `com.classdynasty.game`（ASCII，一次定死） | NSIS/Windows 的注册表键与安装 GUID 由 appId 派生（UUID v5）；**上线后改 appId 会被当成新应用**，升级/卸载识别会出问题（electron-builder NSIS 文档）。同时用于 `app.setAppUserModelId(appId)`，Windows 通知/任务栏分组靠它。 |
| `productName` | `班级王朝` | 决定窗口/快捷方式/应用显示名；可以用中文。 |
| `package.json name` | `class-dynasty`（ASCII） | npm 包名；避免中文/空格。 |
| `win.executableName` | `ClassDynasty`（ASCII） | 默认等于 productName；显式设 ASCII 可避免含中文的 exe 名在路径/命令行/杀软规则中带来不确定性。**推断**（electron-builder 支持该字段，已验证字段存在）。 |
| `win.icon` | `build/icon.ico` | Windows 图标至少 256×256（electron-builder 文档建议源图 512/1024 或 SVG，自动转换）。准备 16/24/32/48/64/128/256 多尺寸 `.ico` 最稳妥；`installerIcon` / `installerHeaderIcon` 可另配。 |
| `copyright` / `author` | 中文/英文均可 | 安装器与 exe 元数据；`author` 缺失时部分目标/打包器会告警，建议填。 |
| `artifactName` | ASCII，如 `${productName}` 的 ASCII 别名 | 见 §3.1。 |

### 4.2 asar

- `asar: true` 为默认（electron-builder 26.18.0 schema 已确认默认值 true）。**保持开启**。
- 存档、日志、截图、下载物**绝不能写进 app.asar**（只读、且在安装目录）；必须写 `app.getPath('userData')`（§6.5）。
- Vite 打包后的 `index.html`、JS、CSS、图片、音频放进 asar 正常；Phaser 通过相对路径/XHR 读取 asar 内资源由 Electron 的 asar 文件协议支持。
- Electron 45 起，`fs.open()/createReadStream()/copyFile()` 等读取 asar 内文件直接读归档、不再临时解压，冷读大文件速度提升（Electron 45 Blog，已验证）；对「大量素材放 asar」是利好。
- 仅当出现「必须拿到真实磁盘路径」的模块（原生模块、外部播放器、`child_process` 参数）才用 `asarUnpack`；本项目建议零原生模块，用不到。
- **不要**为了调试把 `asar: false` 带进发布包（会暴露源码/资源目录）。
- `asar.disableIntegrity`：electron-builder 26.18.0 的 schema 中**没有**该字段；v27 文档才出现。见 §6.7 的 fuse 说明。

### 4.3 架构：x64 与 arm64

- **MVP/首版：只出 x64**。理由：学校/个人 Windows 绝大多数是 x64；Windows on ARM 可通过系统 x64 模拟运行我们的 x64 包（⚠️性能略低、需实测）。**推断**。
- Electron 45 官方提供 arm64 二进制（已验证）；electron-builder 支持 `--arm64` 与 `target.arch: [x64, arm64]`。若同一 NSIS 同时打 `--x64 --arm64`，electron-builder 文档说会生成**一个**安装包并按系统架构自动选装（已验证，NSIS 文档「32 bit + 64 bit」一节，同理适用多 arch）。代价：包体约翻倍（多一套 Electron + 资源）。
- 建议：x64 出 NSIS + portable；arm64 在有真机测试能力后再加，且先只出 NSIS。不要为「看起来支持」而加入未经测试的 arm64 包。
- 32 位（ia32）不可用：Electron 44+ 已移除；electron-builder 若写 ia32 会失败（`Resource does not exist`，其 troubleshooting 提到）。**已验证**。

### 4.4 Windows 10/11 兼容

- 官方支持口径：Windows 10 and up、x64/arm64（已验证）。Windows 7/8/8.1 不支持（Electron 23 起），32 位不支持（Electron 44 起）。
- 建议真机测试矩阵（**未验证/待做**）：
  - Windows 10 22H2 x64（最常见旧机）
  - Windows 11 24H2/25H2 x64（含 Smart App Control 开启/关闭两种状态）
  - 集成显卡（Intel UHD 等）与较老的显卡驱动；VM/远程桌面（GPU 可能退化为软件渲染）
  - 无网络环境（断网 + 防火墙出站全禁）
  - 中文用户名 / 中文安装路径 / 低 DPI 与 125%/150% 缩放
- 本机观测（仅作环境记录）：`reg query` 显示 **Windows 10 Pro for Workstations，DisplayVersion 26H2，Build 26340**（注册表原样，可能是特殊/预览构建，不代表标准用户环境）。**已验证（本机读数）**。
- Windows 11 的 **Smart App Control** 可能拦截未签名（或没有正信誉的）可执行文件，这与 SmartScreen 是两层不同机制（Microsoft 文档）。**已验证**。

### 4.5 是否需要管理员权限

| 场景 | 是否需要管理员 | 依据 |
|---|---|---|
| 安装 electron-builder 等 npm 依赖 | 否（用户目录 npm 缓存；全局安装才可能涉及） | 常规 npm 行为 |
| 运行 `electron-builder` 打包 | **否**（默认） | 官方文档未要求管理员；不写系统目录 |
| NSIS 安装包默认安装 | **否**（oneClick + perMachine:false → per-user） | schema 默认值：`oneClick=true`、`perMachine=false`；targets 文档：Admin Required 为 per-user 可选 |
| NSIS 设 `perMachine: true` / 用户选择「为所有用户安装」 | 是（UAC） | 同文档：per-machine 模式需提升 |
| 应用运行时 | 否（`requestedExecutionLevel` 默认 `asInvoker`） | schema 默认值 |
| 首次打包解压 `winCodeSign` 工具集 | **可能需要**：该工具集归档含符号链接，Windows 默认只允许管理员或开发者模式创建符号链接；社区大量报告 `Cannot create symbolic link`。启用「开发者模式」或首次以管理员身份运行一次可绕过（之后缓存）。 | **社区经验（⚠️未在本机复现/未验证）**；electron-builder troubleshooting 只说工具集首次会下载并缓存 |
| 签名（OV/EV） | 否，但证书可能绑定 USB Token/HSM，需在构建机插入并输入 PIN | CA/B Forum 规则与 Microsoft 文档（OV 私钥须在 HSM/硬件令牌中，2023-06 起） |

**结论**：electron-builder 构建与默认 per-user 安装不需要管理员；如果真遇到 `winCodeSign` 解压符号链接错误，再让用户决定是否开开发者模式/管理员一次，而不是默认要求管理员运行游戏或安装器。

### 4.6 Visual Studio Build Tools 与 Git

**Visual Studio Build Tools：纯 JS/TS 项目暂不需要（已验证 + 推断）**
- Electron 原生模块（native modules）需要为 Electron ABI 重新编译；Windows 上用 `node-gyp` 编译需要 C++ 工具链（node-gyp README：安装 Visual Studio C++ Build Environment / Build Tools 的「使用 C++ 的桌面开发」工作负载）。**已验证**（node-gyp 文档 / Electron Native Node Modules 文档）。
- electron-builder 的 `npmRebuild` 默认 `true`，它会在打包前重建原生依赖；**如果依赖树中没有原生模块，就不会触发 node-gyp，也就不需要 VS Build Tools**。**推断**（基于 npmRebuild 描述与 node-gyp 触发条件；本机未实测构建）。
- 本项目存档若使用 `localStorage` / IndexedDB / 纯 JSON 文件（全部由 Chromium/Node 标准能力提供），**不需要任何原生模块**。强烈建议 MVP 不引入 `better-sqlite3`、`sharp` 等原生依赖；若将来必须引入，再安装 VS Build Tools（以及可用的 Python；本机已有 Python 3.14，node-gyp 对 Python 版本有范围要求，⚠️未验证 3.14 兼容性）。
- 本机检查：`where msbuild/cl/vswhere` 均无结果，无 `Visual Studio` 目录 → **未安装 VS Build Tools**。

**Git：**
- **electron-builder 本地打包不需要 Git（推断；官方前置条件未列 Git）**。它从 GitHub Releases 用 HTTPS 下载 Electron 发行包与 NSIS/winCodeSign/7zip 等工具集，全程不用 git 客户端；npm 安装也只走 registry。**未在本机实测**（本机缺 git，且本阶段不能 `npm install`）。
- **Forge 需要 Git**：官方 Getting Started 的 Prerequisites 明确写 `Git`（已验证）；因此选 Forge 必须先装 Git，机器当前没有。
- 若将来使用 GitHub 发布、CI、依赖 `git+https://` 的 npm 包、或某些统计/版本生成工具，才会需要 Git；与本次离线单机目标无关。
- **推断/风险**：`npm install` 时某些间接依赖若以 git 地址声明会失败；本项目计划只用常规 registry 包（Electron、electron-builder、electron-vite、Phaser、Vite、TypeScript），不需要 git。

### 4.7 构建期联网与缓存（离线只指运行期）

- 运行时零网络是硬要求；**构建期需要网络**：
  - `npm install`：下载 npm 包；`electron` 包的 postinstall 会下载对应平台的 Electron 二进制（45.8.2 win32-x64 约 151 MB）。`npm install` 时设置 `ELECTRON_SKIP_BINARY_DOWNLOAD` 只对 electron 包本身有意义，electron-builder 不读它（v27 offline 文档）。
  - 首次 `electron-builder`：下载 NSIS、winCodeSign（用于 rcedit 写图标/元数据）、7-Zip 等工具集（Electron 45.8.2 的 `electron-builder` 26.x 对应工具集版本会由其内部锁定）。
- 缓存位置（已验证，electron-builder troubleshooting / offline 文档）：
  - Electron：`%LOCALAPPDATA%\electron\Cache`
  - electron-builder 工具集：`%LOCALAPPDATA%\electron-builder\Cache`（可用 `ELECTRON_BUILDER_CACHE` 重定向）
  - 第二次起若缓存完整，正常构建立即命中、不再下载（官方 troubleshooting：「On every subsequent build it reads from that cache and makes no network request」）。
- 官方离线/隔离网构建指引在 v27 docs 的 **Offline / Air-Gapped Builds**（本机可访问的当前版文档）：先联网跑一次完整构建预热缓存，再拷贝两个缓存目录到离线机；另可通过 `electronDist`、`toolsets`、镜像变量（`ELECTRON_MIRROR`、`ELECTRON_BUILDER_BINARIES_MIRROR`）指定本地/内网源。**v26.18.0 与 v27 的缓存契约可能不同**（该文档注明 26.15 之前的旧布局不再被读取；26.18.0 是否完全支持该文档的全部机制，⚠️未验证）。**推断**：对本项目，只需要「构建机首次联网」；不要求构建机永久在线。
- 国内网络：GitHub 下载可能慢；社区常用 npmmirror 的 Electron 镜像与 electron-builder-binaries 镜像（通过 `.npmrc` 的 `electron_mirror` 等），**未验证且非官方**，如使用需自行核对哈希与来源。
- 签名时时间戳服务器（默认 `http://timestamp.digicert.com`）也是**构建期**网络；运行时不受影响。签名发布包需要联网打时间戳（除非使用 offline 跳过时间戳，但证书过期后签名验证会失效，不建议发布用）。

### 4.8 推荐的最小 `electron-builder.yml`（参考，**未执行**）

```yaml
# 放在项目根目录；与 electron-vite 的 out/ 输出配合
appId: com.classdynasty.game
productName: 班级王朝
copyright: Copyright © 2026 班级王朝

directories:
  buildResources: build     # 这里放 icon.ico 等
  output: release           # 不要和 Vite 产物混淆

files:
  - out/**/*
  - package.json
  - "!**/*.map"             # 不发布 sourcemap

asar: true
electronLanguages:
  - zh-CN
  - en-US

win:
  icon: build/icon.ico
  executableName: ClassDynasty
  artifactName: ClassDynasty-${version}-${arch}.${ext}
  requestedExecutionLevel: asInvoker
  target:
    - target: nsis
      arch: [x64]
    - target: portable
      arch: [x64]

nsis:
  oneClick: true            # 默认；per-user 一键安装，无管理员
  perMachine: false         # 默认；不装到 Program Files
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: 班级王朝
  artifactName: ClassDynasty-Setup-${version}.${ext}
  deleteAppDataOnUninstall: false   # 默认；保留存档

portable:
  artifactName: ClassDynasty-Portable-${version}.${ext}

# 离线策略：不配置 publish，不装 electron-updater（见 §6.6）

# 安全 fuse（见 §6.7；各项含义以 Electron 45 fuses 文档为准）
electronFuses:
  runAsNode: false
  enableCookieEncryption: true
  enableNodeOptionsEnvironmentVariable: false
  enableNodeCliInspectArguments: false
  onlyLoadAppFromAsar: true
  grantFileProtocolExtraPrivileges: true   # 仍用 file:// 加载时必须保留
  enableEmbeddedAsarIntegrityValidation: false  # 见 §6.7，验证前不启用
```

**说明与注意**：
- `files` 只列 `out/**/*` 与 `package.json`；若主进程/preload 使用了未被打包的外部依赖（如 `electron-log`），必须显式加入或改为由 electron-vite 打包进去；本项目建议主进程保持「仅依赖 Electron 内置模块」。
- `electronFuses` 会改写 Electron 二进制；必须在代码签名**之前**（electron-builder 的流程顺序如此）。`runAsNode: false` 之后不能用 `ELECTRON_RUN_AS_NODE`；本项目不需要。
- `enableCookieEncryption: true` 是「单向转换」：一旦开启，关掉会让 cookie 库不可用；本项目不用 cookie，安全。**已验证（fuses 文档）**。
- `grantFileProtocolExtraPrivileges`：Electron 45 默认 `true`；用 `file://` 加载时（尤其依赖 XHR/fetch 读本地资源、Phaser 的加载器）**不要关**，否则可能读不到资源（fuse 文档说明它给 file:// 页面 fetch 本地资源、service worker 等特权）。改用自定义 `app://` 协议后再考虑关闭。**推断 + 文档描述**。
- `electronLanguages` 若只留中英，需确认系统菜单/对话框与 Electron 内建界面文案不缺（英文兜底）；**未验证**。
- 若之后要签名：加 `win.signtoolOptions` 或 `win.azureSignOptions`，不要把证书口令写进仓库；用环境变量（`CSC_LINK`/`CSC_KEY_PASSWORD` 等）。

---

## 5. 代码签名与 SmartScreen

### 5.1 不签名会发生什么（已验证，Microsoft Learn）

来源：[Code signing options for Windows app developers](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)（2026-11-10 更新）、[SmartScreen reputation](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation)（2026-05-06 更新）。

- 不签名：SmartScreen 显示 **「Windows 已保护你的电脑」**，用户必须点「更多信息 → 仍要运行」；企业策略可完全禁止继续。
- 不签名时，信誉只能按**每个新文件版本**从零累积，版本间不能继承（因为没有同一发布者证书）；每次发新版都会被重新拦。
- Win11 的 **Smart App Control** 可能直接阻止未签名或没有正信誉的可执行文件（其检查覆盖所有可执行文件，不只是下载来源）。
- 通过 Microsoft Store 的 MSIX 由微软重新签名，天然无 SmartScreen 警告；但这条路不是「发文件给朋友」的模式。
- Microsoft 明确：**消费者端没有「手动提交文件审核信誉」的机制**；信誉靠下载量/行为自然累积（企业 IT 可通过 Microsoft Security Intelligence 提交，另当别论）。

### 5.2 证书选项与大致成本

| 选项 | 大致成本（Microsoft 口径） | 可用性 | SmartScreen | 适用 |
|---|---|---|---|---|
| 不签名 | 0 | 全球 | 强警告；Smart App Control 可能直接拦 | 内部测试/小圈子，告知朋友「仍要运行」 |
| 自签名 | 0 | — | 与不签名相同（公网用户机器不信任） | 仅开发/受管企业内部分发 |
| **OV 证书**（DigiCert、Sectigo、GlobalSign 等） | **约 $150–300/年** | 全球（个人/组织资格需向 CA 确认） | 首次仍可能警告；显示「已验证的发布者」；同一发布者后续版本可累积证书信誉 | 非商店、非 Azure 可用地区的现实选择 |
| **EV 证书** | **$400+/年** | 全球 | **自 2024 年起与 OV 相同，不再免 SmartScreen 警告**；仍可能在政企采购中有意义 | **不推荐仅为 SmartScreen 买 EV** |
| **Azure Artifact Signing**（原 Trusted Signing） | 约 **$9.99/月** | 组织：美/加/欧盟/英国；**个人：仅美国、加拿大** | 仍靠信誉累积，新文件可能先警告；无硬件令牌、可 CI 集成 | 符合条件的团队首选；**中国个人大概率不适用** |
| Microsoft Store（MSIX） | 免费（微软重签） | 全球 | 无警告 | 走商店时；不适用于文件分享目标 |
| SignPath Foundation | 免费（开源项目） | 需申请/资格 | OV 级 | 若项目开源可评估 |

**注意文档矛盾**：electron-builder 的 Windows 签名文档仍写「EV 证书更受信任，可立即无警告」，这与 Microsoft 2024 年后的官方说明不一致。**以 Microsoft 为准**：EV 不再免警告。electron-builder 文档的其余部分（signtool/Azure 配置）仍有参考价值。

### 5.3 流程与配置（概念级，不涉及精确报价/不代签）

1. **先决定**：项目是否公开发布？是否开源？预算多少？是否愿意走 Microsoft Store？——这些决定签名路线。
2. **OV（现实路线）**：
   - 联系 CA 询价并确认「个人开发者是否可申请、所在地区是否支持」；准备身份/组织验证（通常数个工作日）。
   - 2023-06 起 CA/B Forum 要求 OV 私钥存放于 HSM 或硬件令牌；多数 CA 提供 USB Token 或云 HSM。
   - 在构建机安装证书/驱动；electron-builder 用 `win.signtoolOptions`（`certificateFile`/`certificateSubjectName`/`certificateSha1`、时间戳服务器等）或环境变量 `CSC_LINK`/`CSC_KEY_PASSWORD`（`.pfx` 方式）。EV 更常见的是 `certificateSubjectName`（证书在系统存储中）。
   - 每个发布文件（安装包、exe/dll）都要签；electron-builder 会自动签 exe/dll 与安装包；`verifyUpdateCodeSignature`/`publisherName` 仅用于更新路径，本项目离线不需要。
   - 时间戳：默认 `http://timestamp.digicert.com`（构建期联网）；`rfc3161TimeStampServer` 可换。
3. **Azure Artifact Signing**：`win.azureSignOptions`（`publisherName`、`endpoint`、`certificateProfileName`、`codeSigningAccountName`）+ 环境变量 `AZURE_TENANT_ID`、`AZURE_CLIENT_ID`、`AZURE_CLIENT_SECRET`（或其它凭据方式）。资格限制见上表；**不适用于当前个人/中国场景**（推断）。
4. **验证**：对最终安装包与解压后的主 exe 执行 `Get-AuthenticodeSignature` / `signtool verify /pa /v`，并在**干净的 Windows 10/11 虚拟机**里从「网络下载」的路径双击测试 SmartScreen 弹窗与安装（**未执行**）。
5. **若暂时不签名**：首次发布前明确告知朋友来源、引导「更多信息 → 仍要运行」；**不要**把杀软提示说成「正常现象」而忽略——需收集具体误报样本并提交误报/再决定签名。**推断**。

### 5.4 对当前项目的建议

- **Stage 0 / 内部可用版**：不签名即可，但要把「首次运行有 SmartScreen 提示」写进交付说明，不能对外承诺「双击即开」。
- **面向更多同学/公开发布前**：优先 OV；EV 溢价无 SmartScreen 收益；Azure Artifact Signing 先确认资格（个人仅美/加）；Microsoft Store 只有在愿意走商店时才考虑。
- **签名是唯一「用户决策 + 预算 + 时间」事项**，不应由技术预研替用户决定；建议在主报告里列为「需用户决定项」。**未验证**：国产 CA 的 OV 个人签名证书供应与价格（需询价）。

---

## 6. Electron 安全与离线最佳实践

### 6.1 渲染进程安全基线（Electron 45 默认值已核对）

| `webPreferences` | 建议 | 依据 |
|---|---|---|
| `nodeIntegration` | `false`（默认） | Electron 安全文档第 2 条 |
| `contextIsolation` | `true`（默认） | 安全文档第 3 条；context isolation 教程 |
| `sandbox` | `true`（默认，Electron 20+） | 安全文档第 4 条；sandbox 文档 |
| `webSecurity` | `true`（默认，绝不关闭） | 安全文档第 6 条 |
| `allowRunningInsecureContent` | `false`（默认） | 安全文档第 8 条 |
| `experimentalFeatures` / `enableBlinkFeatures` | 不开 | 安全文档第 9/10 条 |
| `webviewTag` | `false`（默认） | 无需 `<webview>`；避免 webview 攻击面 |
| `spellcheck` | **`false`（默认是 true，必须显式关）** | 内置拼写检查可能联网下载 Hunspell 词典（见 §6.6） |
| `devTools` | 生产 `false`，开发 `true`（`!app.isPackaged`） | webPreferences 文档：`devTools:false` 时不能 `openDevTools()` |
| `backgroundThrottling` | 保持默认 `true`；除非有明确理由 | 见 §6.8 |
| `preload` | 指向打包后的 preload（contextBridge） | 见 §6.2 |

**额外建议**：
- `Menu.setApplicationMenu(null)`（不需要默认菜单时；同时减少 DevTools/Reload 等菜单入口）。
- `win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))`；`will-navigate` 只允许本地/开发服务器 URL（安全文档第 13/14 条）。
- `session.setPermissionRequestHandler((_wc, _p, cb) => cb(false))` 与 `setPermissionCheckHandler(() => false)`：游戏不需要摄像头/麦克风/通知/剪贴板读取等权限（安全文档第 5 条；默认 Electron 会批准权限，必须显式拒绝）。
- IPC：`ipcMain.handle` 内校验 `event.senderFrame.url`（只接受本地页面/开发服务器）与参数形状；preload 只暴露**每个动作一个函数**，不要暴露 `ipcRenderer.send` 本体（安全文档第 17 条 / contextIsolation 教程）。
- 不加载任何远程页面/远程脚本/远程字体；不设 `shell.openExternal` 于不可信内容（安全文档第 15 条）。
- 不打包 sourcemap（`build.sourcemap: false` / `"!**/*.map"`）；不过这只是提高逆向成本，不是安全边界。

### 6.2 主进程 + preload 参考（结构示意，**未创建、未运行**）

```ts
// out/main/index.js 对应源码（electron-vite 结构示意）
import { app, BrowserWindow, Menu, session, ipcMain } from 'electron'
import path from 'node:path'

const APP_ID = 'com.classdynasty.game'
const isDev = !app.isPackaged

if (!app.requestSingleInstanceLock()) app.quit()
app.setAppUserModelId(APP_ID)
Menu.setApplicationMenu(null)

function isAllowedUrl(url: string) {
  return isDev ? url.startsWith('http://localhost:5173') : url.startsWith('file://')
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#101014', // 不透明背景，避免透明窗口的合成开销
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webviewTag: false,
      spellcheck: false,
      devTools: isDev,
      // backgroundThrottling 保持默认 true；游戏在失焦时自行暂停
    },
  })

  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedUrl(url)) event.preventDefault()
  })
  // 生产环境禁用 F12 / Ctrl+Shift+I（与 devTools:false 叠加；不是安全边界）
  win.webContents.on('before-input-event', (event, input) => {
    if (!isDev && (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i'))) {
      event.preventDefault()
    }
  })

  if (isDev) win.loadURL('http://localhost:5173')
  else win.loadFile(path.join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  // 拒绝一切权限请求（按需收窄；本项目游戏不需要任何浏览器权限）
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)

  // 运行时硬拦截：任何 http(s)/ws(s) 请求直接取消（本地 file:// 资源不受影响）
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: /^(https?|wss?):/i.test(details.url) })
  })

  // 存档 IPC 示例：只接受本地页面 sender，数据按 slot 存到 userData/saves
  ipcMain.handle('save:read', async (event, slot: string) => { /* 校验 sender / slot / 读文件 */ })
  ipcMain.handle('save:write', async (event, slot: string, json: string) => { /* 校验后原子写入 */ })

  createWindow()
})
```

```ts
// out/preload/index.js（preload 只暴露窄接口）
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('gameAPI', {
  readSave: (slot: string) => ipcRenderer.invoke('save:read', slot),
  writeSave: (slot: string, json: string) => ipcRenderer.invoke('save:write', slot, json),
})
```

**Electron 45 的重要 breaking change（已验证）**：sandbox 化 preload 中移除了 `Buffer`、`setImmediate`、`clearImmediate` 以及 `events`/`timers`/`url` 模块 shim；`require()` 只能加载 `electron`、`electron/renderer`、`electron/common`。因此 preload 里不要依赖 Node 模块或 `Buffer`；用 Web API（`TextEncoder`、`URL`、`setTimeout`/`queueMicrotask`）或把所需 polyfill 打包进去。本示例仅用 `ipcRenderer`/`contextBridge`，满足该限制。

**关于 file:// 与自定义协议（推断/建议）**：
- MVP 可用 `loadFile` + Vite `base: './'`（否则资源会是 `/assets/...` 绝对路径，`file://` 下加载不到）。
- 安全文档第 18 条建议「避免 file://，优先自定义协议」。更严格的做法是 `protocol.handle('app', ...)` 提供本地资源，并在响应头下发 CSP、启用严格 `'self'`，同时可关闭 `grantFileProtocolExtraPrivileges` fuse。代价：要处理 MIME、路径穿越、asar 内资源读取、Phaser 资源 URL 等。
- **已知语义**：在 `file://` 下，CSP 的 `'self'` 与「本地文件系统」接近等价（社区安全研究结论），所以**用 file:// 时 CSP 的主要价值是“不加载远程内容”，而不是限制本机其它文件**；这是可接受的风险，但应在文档里说明。**推断/未官方验证**。
- **CSP 建议**（生产 `index.html` 的 `<meta>`，开发环境不注入，以免 dev server/HMR 被拦）：

```html
<meta http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
           img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:;
           connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none';
           base-uri 'none'; form-action 'none'; frame-src 'none'">
```

- 为什么 `connect-src` 是 `'self'` 而不是 `'none'`：Phaser 的 Loader 读取音频/JSON 等会发 XHR/fetch；对本地资源的 XHR 需要被 `connect-src` 允许（**推断**，需实测）。文字资源/图片主要受 `img-src`/`font-src` 约束。若设成 `'none'` 导致启动加载失败，就是这个原因。
- 若控制台出现 CSP 报错，先定位具体资源，不要直接加 `'unsafe-eval'`；本项目不需要 eval。`style-src 'unsafe-inline'` 通常是 Phaser/UI 内联样式所必需，可保留。**未验证** Phaser 具体版本是否需要其他放宽。
- 推荐在 MVP 用「带 devtools 的测试构建」核对 Console 是否零 CSP 报错。

### 6.3 运行时零网络请求：检查清单

**设计层面（必须做到）**
- [ ] 不引入 `electron-updater`；**不配置 `publish`**。electron-builder 26 的源码中，只有在 publish 配置非空时才写 `resources/app-update.yml`（已验证 `PublishManager.ts`）；没有它，应用没有更新源。
- [ ] 不调用 Electron 内置 `autoUpdater`（`autoUpdater` 文档：需要应用显式调用检查/下载）；不添加「检查更新」菜单/按钮。
- [ ] 不调用 `crashReporter.start()`；Electron 45 的 WER helper 只在调用 `crashReporter.start()` 时注册（Electron 45 Blog，已验证）。不调用就不会上传崩溃报告。
- [ ] `spellcheck: false`。Chromium 内置拼写检查在启用时会下载 Hunspell 词典（session 文档有 `spellcheck-dictionary-download-*` 事件，验证了该行为）；Electron 的默认是开启。**游戏不需要拼写检查**。
- [ ] 字体、图标、音效、JSON 全部打包在应用内；**不用 Google Fonts/CDN**；不引用任何 `http(s)` URL。
- [ ] 不接入统计/埋点/崩溃上报/账号/云存档/AI API。
- [ ] 不用 `nsis-web`（安装时联网）；用 `nsis`/`portable`。
- [ ] CSP：`default-src 'self'`，`connect-src 'self'`，`object-src 'none'`，`base-uri 'none'`。
- [ ] 权限全拒绝、禁止新窗口、禁止非本地导航；`webviewTag:false`。
- [ ] 可选但推荐：`session.webRequest.onBeforeRequest` 拦截所有 `http:`/`https:`/`ws:`/`wss:`（§6.2 代码）作为防线；**注意**如果将来需要外链帮助/反馈，必须先移除该拦截并评估。
- [ ] fuses：`runAsNode:false`、`enableNodeOptionsEnvironmentVariable:false`、`enableNodeCliInspectArguments:false`、`onlyLoadAppFromAsar:true`；`grantFileProtocolExtraPrivileges` 在仍用 `file://` 时保持 true。
- [ ] 版本升级时，`publish`/更新相关配置不会意外「继承」；CI/构建脚本不偷偷加入 `electron-updater`。

**验证层面（MVP 必须做，当前未做）**
- [ ] 在**断网**（拔网线/断 Wi-Fi + Windows 防火墙对该 exe 出站全禁）的干净机器上，从启动到玩一局、存读档、退出，全流程无报错。
- [ ] 临时在测试构建里开启 DevTools → Network 面板 → 勾选 Disable cache → 完整游玩，确认只有 `file://`（或 `app://`）/`data:`/`blob:` 请求，**没有任何 http(s)/ws 请求**。
- [ ] 用 `netstat -ano` / 资源监视器 / Wireshark 观察整个进程树（主进程、renderer、GPU、utility、network service）无外联；或直接抓包确认。
- [ ] 发布目录中**不存在** `app-update.yml`、`latest.yml`、`*.blockmap` 等更新相关文件（`app-update.yml` 已验证由 publish 配置触发；其它文件由目标与配置决定，⚠️以实际构建为准）。
- [ ] 断网情况下首次运行、安装、卸载都正常（安装包本身不得依赖网络）。
- [ ] Windows 防火墙规则下首次启动不会弹「是否允许网络访问」（若弹，说明有网络监听/外联，必须查）。
- [ ] 断网 + 杀软开启（Defender 及 360/火绒）下不误报/不拦截（见 §8）。

**关于「Electron 自身会不会偷偷联网」**：在应用不调用 `autoUpdater`/`crashReporter`、不加载远程内容的前提下，Electron/ Chromium 的自动更新与崩溃上报路径不会被激活（文档层面已验证各 API 需显式调用）；但 Chromium 的某些内部行为（如受系统代理/PAC 影响的连通性探测、系统证书检查）无法从文档上逐条保证。因此**以断网/抓包实测为准**；运行时拦截 http(s) 可以把应用层请求压到 0。**推断 + 以实测收口**。

### 6.4 DevTools 暴露

- 生产用 `devTools: !app.isPackaged`（已验证：设为 false 时无法 `openDevTools`）；`Menu.setApplicationMenu(null)`；屏蔽 F12/Ctrl+Shift+I。
- **它不是安全边界**：能修改本机文件的人仍可能通过替换二进制、调试器、环境变量等方式分析；fuses（禁用 `--inspect`、`ELECTRON_RUN_AS_NODE`、`NODE_OPTIONS`）与 `onlyLoadAppFromAsar` 提高了门槛，但离线单机游戏不必按对抗级 DRM 设计。
- 发布包不包含 sourcemap、不包含测试代码、不保留 `electron-builder` 的 dev 工具；`devDependencies` 不进包（`files` 白名单）。
- 如果测试需要看 Console，可临时用 `--dev` 环境或测试构建打开 `devTools`；**不要把测试开关带进最终包**。

### 6.5 存档位置：`app.getPath('userData')`

- Electron 文档（app，v45.8.2）：`userData` 是「存放应用配置文件的目录，默认是 `appData` 目录 + 应用名」；Windows 上 `appData` 即 `%APPDATA%`；`sessionData`（localStorage、缓存、下载的词典、GPU shader 缓存等）默认也指向 userData；**不要**在 userData 根目录直接堆文件，建议放子目录，并**不要在这里存大文件**。
- 建议：存档目录 `path.join(app.getPath('userData'), 'saves')`；`app.getPath('userData')` 在 Windows 的默认值通常是 `%APPDATA%\班级王朝`（应用名来自 productName/name，⚠️具体目录名需实测）。若想固定 ASCII 路径，可在 `app.whenReady()` 之前 `app.setPath('userData', path.join(app.getPath('appData'), 'ClassDynasty'))`；但一旦发布，**不要改路径**，否则用户老存档找不到。**推断**。
- 不要写安装目录（`Program Files`/per-user `Programs` 可能只读或随更新被替换）；不要写 asar 内。
- 便携版：默认仍写 `%APPDATA%`，**不会**自动写到 exe 旁边（除非显式改 `userData`）；这对「换版本不丢档」是好事，但与「U 盘绿色」的直觉不同，需在说明中写清。
- 卸载默认不删 %APPDATA% 存档（`deleteAppDataOnUninstall` 默认 false）；若做「清档」功能，应独立提供并二次确认（存档设计由本地存档方向负责）。
- 存档读写建议异步 + 原子写入（写临时文件再 rename）+ 版本迁移/损坏备份；具体由存档/核心方向定，这里只强调路径与离线。

### 6.6 自动更新、崩溃上报、拼写词典（离线易踩点汇总）

| 组件/API | 默认行为 | 离线策略 |
|---|---|---|
| `electron-updater`（npm 包） | 未安装就不存在 | **不安装**；不配 `publish`；不写更新代码 |
| Electron 内置 `autoUpdater` | 模块存在但不主动检查；需应用调用 | 不调用、不配置更新源 |
| `publish`（electron-builder） | 无则**不写** `app-update.yml` | 保持不配置（已验证源码条件） |
| `crashReporter` | 需 `crashReporter.start({ submitURL })` 才提交；45 的 WER helper 也仅在调用后注册 | 不调用；如要本地崩溃日志，改用自己的日志文件，不上传 |
| `spellcheck`（webPreferences） | **默认 true**；可下载词典 | **显式 `false`** |
| Google Fonts / CDN / `<script src="http...">` | 由页面决定 | 全部改为本地打包；CSP 禁止 |
| `nsis-web` | 安装时联网下载包 | 不用 |
| 运行时更新检查 UI/菜单 | 由应用决定 | 不提供；如需要「重新安装」就发新安装包 |

### 6.7 Electron Fuses（安全加固）

官方文档（v45.8.2）：[Electron Fuses](https://www.electronjs.org/docs/latest/tutorial/fuses)。

| Fuse | 默认 | 本项目建议 | 说明 |
|---|---|---|---|
| `runAsNode` | 启用 | **关闭** | 禁止 `ELECTRON_RUN_AS_NODE`；防「借壳」运行 Node |
| `nodeOptions` | 启用 | **关闭** | 不读 `NODE_OPTIONS`/`NODE_EXTRA_CA_CERTS` |
| `nodeCliInspect` | 启用 | **关闭** | 不响应 `--inspect` 等；防生产开调试器 |
| `onlyLoadAppFromAsar` | 关闭 | **启用** | 只加载 `app.asar`；配合 integrity 更强 |
| `enableEmbeddedAsarIntegrityValidation` | 关闭 | **暂不启用**（见下） | Windows 需 Electron ≥30；要求 asar 内嵌哈希 |
| `enableCookieEncryption` | 关闭 | 可启用 | 本项目不用 cookie，无副作用；文档称多数应用可安全启用 |
| `grantFileProtocolExtraPrivileges` | 启用 | **保持启用**（若用 file://） | 关闭会限制 file:// 页面 fetch 本地资源等能力，可能弄坏 Phaser 资源加载；改自定义协议后再评估关闭 |
| `loadBrowserProcessSpecificV8Snapshot` | 关闭 | 不动 | 与安全/性能相关，非必需 |
| `wasmTrapHandlers` | 启用 | 不动 | 不涉及 WASM |

**关于 ASAR integrity 的未验证点（重要）**：
- Electron 文档说 ASAR integrity 在 Windows 自 Electron 30 可用；**Forge/Packager 会自动把哈希写进资源**；**「其它构建系统需自行写入 `ElectronAsar` 资源」**（ASAR Integrity 文档，已验证其表述）。
- electron-builder 26.18.0 的配置 schema 中没有 `asar.disableIntegrity`（该选项出现在 v27 文档中），FuseOptionsV1 的说明也未提及自动嵌入策略。因此**不能确认 electron-builder 26.18.0 会自动生成该哈希**；贸然启用 `enableEmbeddedAsarIntegrityValidation` 可能导致应用启动即退出（哈希缺失/不匹配时 Electron 会强制终止）。**未验证**。
- 结论：MVP 先启用 `onlyLoadAppFromAsar`，**暂不启用** `enableEmbeddedAsarIntegrityValidation`；若需要该级别防篡改，先用测试构建验证（`electronAsarIntegrity` 资源存在、应用能启动、改 asar 后启动失败），或改用 Forge/Packager 作为打包器。**需实测**。

### 6.8 Phaser / WebGL 在 Electron 下的性能注意事项

**GPU/WebGL：保持硬件加速（推断 + 官方 API 事实）**
- Electron 使用 Chromium 的 GPU 进程；**不要**调用 `app.disableHardwareAcceleration()`，否则 Phaser 的 WebGL 很可能退化为软件渲染/SwiftShader，2D 大量精灵时帧率与功耗明显变差。
- 验证机器 GPU 能力（测试用）：开发期可在 DevTools 打开 `chrome://gpu`（Electron/Chromium 诊断页）或主进程调用 `app.getGPUFeatureStatus()` / `app.getGPUInfo('complete')` 打印结果（**未实际运行**）。老显卡驱动/虚拟机/远程桌面可能没有 WebGL → Phaser 需有 Canvas 回退策略（由核心方向确认 Phaser 版本的 fallback 行为）。
- 不要用 `--disable-gpu`、`--ignore-gpu-blocklist` 等开关去「强行开/关」GPU；除非真机验证有明确问题。**推断**。
- 监听 `render-process-gone` / `child-process-gone`（app 事件）记录 GPU/渲染崩溃，便于真机收集。**建议**。

**后台节流：保留默认，游戏自己暂停（有依据的推断）**
- webPreferences 文档：`backgroundThrottling` 默认 `true`，会节流后台页面的动画与定时器，并影响 Page Visibility API；设为 false 会让整个窗口持续绘制。**游戏是单机策略/模拟类**，最小化时没必要继续跑满 60fps；建议保持默认 `true`，在 `visibilitychange`/窗口 `blur` 时暂停 Phaser 场景/音效，恢复时继续。这样可以省电、减少笔记本风扇与误判「后台跑满 CPU」。
- 如果未来有「挂机/后台收益」，也不要简单设 `backgroundThrottling:false` 让游戏空转；应由游戏逻辑按时间差结算。**推断**。
- Electron 45 新增 `webPreferences.disableWakeLocks`（Electron 45 Blog），可避免音频播放等活动阻止系统睡眠；若游戏长时间放 BGM 导致不休眠，可在测试后评估启用。**未验证**。

**渲染与资源（推断，需结合 Phaser 版本实测）**
- Phaser 配置 60fps 上限（不要无限帧）；`render.powerPreference: 'high-performance'`；窗口化 1280×720 起步，避免默认全屏 4K + 高 DPR 直接拉满；`scale` 用 FIT/自适应。
- 素材：图集合并（texture atlas）、WebP、音频 OGG/MP3 压缩；预加载阶段完成解码；避免每帧创建对象/字符串/数组；粒子与滤镜（blend modes/shader）控制数量。
- 大素材放 asar 内读取已在 Electron 45 变快，但仍受磁盘/解压影响；首屏只加载必要资源，其余按章节懒加载。
- 主进程不要做同步 I/O/大文件解析；存档与日志走异步 IPC，必要时防抖；避免同步 IPC（Electron 性能文档）。
- `Menu.setApplicationMenu(null)` 可省启动开销（性能文档第 8 条）。不要用透明/无边框+大量模糊（额外合成开销）。
- 性能验收建议（未做）：在中低端集显 + Win10 22H2 上以 1080p 窗口跑 10 分钟，记录平均帧率、掉帧、内存与主进程 CPU；对比开发版（未打包）与安装版，避免 Electron 打包后路径/ASAR 导致加载差异。

---

## 7. 构建流程概览与本机工具现状

### 7.1 预期构建流程（命令级，**未执行**；具体脚手架由主团队定）

```powershell
# 0) 前置：Node（本机 v24.23.0）、npm（11.21.3）；纯 JS 项目不需要 VS Build Tools
#    若用 Forge 才需要 Git；本机没有。electron-builder 不需要 Git。
#    首次构建需要联网下载 Electron 二进制与打包工具集。

# 1) 依赖（由主团队在真正进入开发时执行；本阶段不执行）
npm install
npm install -D electron@45.8.2 electron-builder@26.18.0 electron-vite@6.0.0

# 2) 开发
npx electron-vite dev

# 3) 构建渲染层/主进程/preload（输出到 out/）
npm run build            # 建议脚本：electron-vite build

# 4) 打包（按 electron-builder.yml 的 win.target 同时出 NSIS + portable）
npx electron-builder --win --x64

# 5) 检查产物（预期在 release/，名称以配置为准）
#    release/ClassDynasty-Setup-<version>.exe
#    release/ClassDynasty-Portable-<version>.exe
#    release/win-unpacked/   （未压缩目录，仅用于调试/验证）
#    ⚠️ 不应出现 latest.yml / app-update.yml（离线）
```

- 只出 x64；要加 arm64 时：`npx electron-builder --win --arm64` 或把 `arch` 改为 `[x64, arm64]`（体积约翻倍，需真机测试）。
- 签名：未决定签名前，不配置 `signtoolOptions`/`azureSignOptions`；决定后按 §5.3 加。
- 常见构建环境注意：
  - 首次 `winCodeSign` 解压符号链接问题（§4.5）：如遇 `Cannot create symbolic link`，再决定开启开发者模式或管理员运行一次；之后用缓存。
  - 内存不足：官方 troubleshooting 建议 `NODE_OPTIONS=--max-old-space-size=4096`（大应用打包 OOM 时）。**仅被告知，未执行**。
  - 如果 npm install 时 Electron 下载慢/失败：设置 `ELECTRON_MIRROR`/`electron_mirror`（社区镜像，⚠️未验证）；不改变运行期离线属性。
  - 构建机代理：官方文档提示 `npm install` 与 electron-builder 下载 Electron 会遵循 `HTTP_PROXY`/`HTTPS_PROXY`（第三方文档亦提及；electron-builder 未在已读官方页明确写代理变量，⚠️以实际为准）。

### 7.2 本机环境只读检查结果（2026-12-26）

| 工具/项 | 结果 | 说明 |
|---|---|---|
| Node.js | **v24.23.0** | 满足 electron-builder（>=14）与 Forge 文档（>=22.17，npm engines >=22.13） |
| npm | **11.21.3** | 可用 |
| git | **未安装**（`git` 未找到） | **electron-builder 本地打包不需要**；Forge 需要 |
| Visual Studio / MSBuild / cl | **未安装**（无 VS 目录；`where` 无结果） | 纯 JS 项目不需要；引入原生模块才需要 |
| Python | **C:\Program Files\Python314\python.exe**（3.14） | node-gyp 若用到需版本兼容（⚠️3.14 兼容性未验证）；本项目不需要 |
| WiX / NSIS (`makensis`) / signtool | 未预装 | electron-builder 会下载 NSIS/winCodeSign 工具集，无需预装；Forge 的 MSI 才要求预装 WiX Toolset v3 |
| 架构 | AMD64（x64） | 匹配 x64 目标 |
| 操作系统 | 注册表读数：Windows 10 Pro for Workstations，DisplayVersion **26H2**，Build **26340** | 非标准发布名，仅记录；说明「Windows 10」并不等于普通 22H2 环境，测试矩阵仍需真机 |
| 网络 | 本次可访问 npm registry、GitHub API/raw（用于只读查询/下载文档） | 首次构建的下载通道当前可达 |
| 项目现状 | 工作区仅有任务 MD 与 `docs/research/`（另有同事的 `01-core-phaser.md`）；无 package.json、无源码 | **未初始化项目**，符合本阶段边界 |

**需要在真正进入开发/构建前补齐（待用户决定，不由本阶段执行）**：
1. 若选 Forge：安装 Git；若坚持 electron-builder：Git 可不装（但建议装，便于版本管理与回滚）。
2. 若将来引入 Node 原生模块：安装 VS Build Tools（C++ 桌面工作负载）；当前不需要。
3. 首次打包现实风险：`winCodeSign` 符号链接解压失败 → 开发者模式/管理员一次；建议在用户授权后再做。
4. 签名证书：用户决定后再购买/配置。
5. 测试：断网真机、Win10 22H2、Win11（Smart App Control 开/关）、国产杀软。

---

## 8. 风险与缓解

| # | 风险 | 影响 | 可能性 | 缓解 | 性质 |
|---|---|---|---|---|---|
| 1 | **包体大**：Electron 基线 151 MB zip，安装包 100 MB 级；加素材更大 | 朋友下载慢（微信/QQ 单文件限制、网盘）、安装占空间 | 高 | 选 NSIS（压缩好）；`electronLanguages` 裁语言；素材 WebP/OGG + 图集；`files` 白名单；发布页写清体积；接受「桌面游戏换跨平台一致性」的代价 | 已验证基线 + 推断缓解 |
| 2 | **SmartScreen 拦截**（未签名） | 朋友看到「Windows 已保护你的电脑」就放弃；被误认为病毒 | 高（首次） | 交付说明写明「更多信息→仍要运行」；公开发布前签名（OV 或符合资格的 Azure Artifact Signing）；同一证书签所有版本以累积信誉；不要承诺「零提示」 | 已验证 |
| 3 | **Win11 Smart App Control 直接拦截**未签名文件 | 连「仍要运行」都没有，无法安装 | 中（取决于用户系统设置） | 签名；或告知用户在系统设置中关闭 Smart App Control（会影响全局安全，需用户自行决定）；MVP 内部测试先确认测试机状态 | 已验证机制 + 未验证体验 |
| 4 | **杀软误报/启发式查杀**（尤其 portable 自解压） | 文件被隔离、安装被阻断；国内 360/火绒/腾讯电脑管家 | 中 | 尽量用 NSIS 安装包作为主分发；不混淆/不加壳/不用 UPX；签名；向各厂商提交误报样本；用干净真机+国产杀软测；保留哈希与发布记录 | 经验/未验证 |
| 5 | **意外联网**：拼写词典下载、自动更新、远程字体、后续误引入 electron-updater | 违反离线硬约束；校园网络无网时功能异常或弹窗 | 中 | §6.3 清单：`spellcheck:false`、无 publish/electron-updater、CSP、`webRequest` 拦截、断网验收；把「零网络」做成发布前检查项 | 已验证 API 风险点 |
| 6 | **DevTools / 源码暴露** | 被同学改存档/解包素材/看代码；对单机游戏通常非致命 | 中 | 生产 `devTools:false`、fuses、`onlyLoadAppFromAsar`、去 sourcemap、不放 devDependencies；不要把它当强 DRM | 已验证能力 + 推断 |
| 7 | **签名成本/资质** | OV $150–300/年，EV 更贵但无 SmartScreen 收益；Azure 个人仅美/加；国内个人 OV 资格需确认 | 高（若公开发布） | 先不签做内部/小圈子；公开前由用户决定预算与路线；开源可评估 SignPath；不要为 EV 溢价 | 已验证 + 待用户决定 |
| 8 | **构建期必须联网**（Electron/NSIS/winCodeSign 下载） | 无网/公司网限制导致首次构建失败 | 中 | 提前联网预热缓存；缓存路径备份；必要时离线种子/内网镜像（v27 文档；26.18 兼容性未验证）；npm 依赖用 lockfile，`npm ci` 重装 | 已验证 + 部分未验证 |
| 9 | **Win7 / Win8 / 32 位 Windows 无法运行** | 学校/家里旧电脑装不上；学校机房可能是 32 位 Win10 | 中–高（目标用户不明） | 先确认目标用户的系统分布；若必须支持，需另立路线（旧 Electron 22 已 EOL，不安全，不推荐；Web 版仅作补充）；在下载页明确系统要求 | 已验证限制 + 待确认 |
| 10 | **国产系统（统信 UOS、银河麒麟等 Linux 桌面）** | `.exe` 完全无法运行；龙芯/LoongArch 无 Electron 预编译二进制 | 中（若为「信创」场景） | 明确目标平台为 Windows；如需 Linux 国产系统，另建 Linux 构建与适配（Electron 支持部分 Linux，但需单独测试与打包）；不要承诺现有 EXE 可用 | 推断（架构/系统判断） |
| 11 | **路径含中文**（`E:\班级王朝`）或中文用户名/安装路径 | electron-builder/NSIS/winCodeSign/node-gyp 某些步骤可能在非 ASCII 路径出问题 | 低–中 | 产物用 ASCII 名；把 `ELECTRON_BUILDER_CACHE` 指到 ASCII 路径；如遇工具报错，用 ASCII 目录构建（junction/临时目录）并记录；⚠️需实测 | 未验证 |
| 12 | **Electron 45 生命周期与安全补丁** | 45 线 2027-04 左右 EOL，之后 Chromium 漏洞无补丁；Win10 也逐步退出主流支持 | 中 | 开发周期内锁定版本并跟踪补丁；发布前评估 46/47；建立每 8 周一次升级检查的小任务；不长期停在 EOL 大版本 | 已验证 EOL + 推断流程 |
| 13 | **electron-builder 社区项目 + v27 alpha** | 后续升级破坏配置；文档默认展示 v27 导致误读 | 中 | 锁 `26.18.0`；读 `/v26/` 文档；升级前读 migration/breaking changes；保留 lockfile；必要时可切 Forge | 已验证文档现状 |
| 14 | **ASAR integrity fuse 误用** | 启用后应用启动即退出（哈希缺失）；或误以为已防篡改 | 中 | 暂不启用 `enableEmbeddedAsarIntegrityValidation`；先用测试验证；或用 Forge/Packager 自动处理；不要「打开所有 fuse」 | 未验证 |
| 15 | **构建工具链/Node 版本组合**（electron-builder 26 发布较早，官方未承诺 Node 24 组合；Forge 文档与 engines 版本号有出入） | 依赖解析/构建脚本异常 | 低–中 | 首次构建时验证；必要时用 Node LTS 22 的便携版本构建（不改系统）；提交 lockfile；把「环境验证」作为最小 MVP 验证项 | 未验证 |
| 16 | **管理员/符号链接权限** | 首次构建失败（winCodeSign 解压）；误以为打包必须管理员 | 中（首次） | 不要默认管理员运行应用/安装器；仅在首次构建报符号链接错误时开启开发者模式或以管理员运行一次；记录到团队构建手册 | 社区经验/未验证 |
| 17 | **存档位置与卸载/便携语义误解** | 朋友以为便携版把存档放 U 盘，结果换了电脑没档；卸载后以为删档 | 低–中 | 说明文档写清：默认 `%APPDATA%`；提供「导出/导入存档」功能（由存档方向）；`deleteAppDataOnUninstall:false` 明确 | 已验证默认 + 推断 |
| 18 | **WebGL/GPU 兼容与性能**（老集显、远程桌面、虚拟机） | 帧率低、黑屏、崩溃；Phaser 退化为 Canvas 后性能差 | 中 | 保持硬件加速；真机 GPU 矩阵测试；禁用不必要的透明/模糊；`backgroundThrottling` 默认；Render 崩溃日志与回退 | 推断/未验证 |
| 19 | **Windows 10 具体最低版本/Chromium 要求** | 部分旧 Win10 build 可能无法运行 Chromium 156 | 低–中 | 以 Win10 22H2 为最低目标做真机验收；超出官方 README 的承诺不要写 | 未验证 |
| 20 | **时间/成本** | 签名验证、杀软白名单、真机测试都比写代码耗时 | 中 | 把签名/测试排进发布里程碑；MVP 先跑通「构建 + 安装 + 断网验证」最小闭环 | 推断 |

---

## 9. 仍需用户决定的关键事项

1. **发布范围与签名预算**：只发给朋友/班级（可先不签）还是公开分发？若公开，是否购买 OV 证书（约 $150–300/年）？项目是否开源（可评估 SignPath 免费签名）？——这是影响流程与成本最大的决策。
2. **最低系统目标**：是否必须支持 Windows 7/8/32 位、或国产 Linux 桌面？若是，当前 Electron 45 路线需要重做平台方案（不在本次推荐内）。
3. **分发形态**：只出 NSIS，还是 NSIS + portable 双份？（建议双份，但需接受 portable 启动慢、可能更易被查杀。）
4. **是否接受安装 Git**（仅当选择 Electron Forge 时必需；electron-builder 不需要）。
5. **首次构建遇到符号链接权限错误时**，是否允许开启 Windows 开发者模式或以管理员运行一次构建。

**最推荐先做的最小验证（下一阶段，不本阶段执行）**：用最小 Electron + Vite 页面（任意内容）跑通一次 `electron-builder --win --x64`，验证三件事：① 本机 Node 24 + electron-builder 26.18 能构建；② NSIS 安装包与 portable 能安装/运行；③ 断网启动无网络请求、`app.getPath('userData')` 存档路径可写。验证通过后再进入正式游戏外壳接入。

---

## 10. 官方来源与核查记录（全部访问/查询于 2026-12-26）

### Electron 版本与平台
1. Electron Releases 计划（版本 / Chromium / Node / EOL）：https://releases.electronjs.org/schedule
2. Electron Releases JSON：https://releases.electronjs.org/releases.json
3. Electron 45 发布博客：https://www.electronjs.org/blog/electron-45-0
4. Electron 44 发布博客（移除 Windows 32 位）：https://www.electronjs.org/blog/electron-44-0
5. Electron README v45.8.2（平台支持）：https://github.com/electron/electron/blob/v45.8.2/README.md
6. Farewell Windows 7/8/8.1：https://www.electronjs.org/blog/windows-7-to-8-1-deprecation-notice
7. Electron 45.8.2 Release（资产体积）：https://github.com/electron/electron/releases/tag/v45.8.2

### Electron 文档
8. 安全清单：https://www.electronjs.org/docs/latest/tutorial/security
9. Context Isolation：https://www.electronjs.org/docs/latest/tutorial/context-isolation
10. 性能：https://www.electronjs.org/docs/latest/tutorial/performance
11. Electron Fuses：https://www.electronjs.org/docs/latest/tutorial/fuses
12. ASAR Integrity：https://www.electronjs.org/docs/latest/tutorial/asar-integrity
13. session（拼写词典下载事件等）：https://www.electronjs.org/docs/latest/api/session
14. app（getPath / userData 等）：https://www.electronjs.org/docs/latest/api/app
15. WebPreferences：https://github.com/electron/electron/blob/v45.8.2/docs/api/structures/web-preferences.md
16. crashReporter：https://www.electronjs.org/docs/latest/api/crash-reporter
17. autoUpdater：https://www.electronjs.org/docs/latest/api/auto-updater
18. Native Node Modules：https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules
19. Distributing Apps With Electron Forge（列出 electron-builder 为第三方社区工具）：https://www.electronjs.org/docs/latest/tutorial/forge-overview
20. node-gyp Windows 工具链（C++ Build Tools）：https://github.com/nodejs/node-gyp#on-windows

### electron-builder（v26.18.0 文档/源码）
21. Targets（Windows 目标表）：https://www.electron.build/docs/targets/ （当前默认 v27；v26 文档：https://www.electron.build/v26/targets 与仓库 tag `electron-builder@26.18.0` 的 `website/docs/targets.md`）
22. NSIS：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/website/docs/nsis.md
23. Windows 配置/签名：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/website/docs/win.md 与 `website/docs/features/code-signing/code-signing-win.md`
24. 图标与图片：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/website/docs/features/icons-and-images.md
25. 配置 Schema（默认值来源：oneClick/perMachine/requestedExecutionLevel/asar/electronLanguages 等）：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/packages/app-builder-lib/scheme.json
26. Troubleshooting（缓存/离线/内存）：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/website/docs/troubleshooting.md
27. Offline / Air-Gapped Builds（**当前默认 v27 文档**；26.18 的兼容性未验证）：https://www.electron.build/docs/tutorials/offline-air-gapped-builds/
28. Auto Update（electron-updater 机制）：https://www.electron.build/docs/features/auto-update/
29. 通用归档目标（zip 等）源码：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/packages/app-builder-lib/src/targets/targetFactory.ts
30. app-update.yml 仅在有 publish 配置时写入：https://github.com/electron-userland/electron-builder/blob/electron-builder%4026.18.0/packages/app-builder-lib/src/publish/PublishManager.ts

### Electron Forge
31. Getting Started（Prerequisites：Node ≥22.17.0、Git）：https://forge.electronjs.org/getting-started/
32. Makers 总览：https://forge.electronjs.org/config/makers/
33. Squirrel.Windows：https://forge.electronjs.org/config/makers/squirrel.windows/
34. WiX MSI（需预装 WiX Toolset v3）：https://forge.electronjs.org/config/makers/wix-msi/
35. ZIP：https://forge.electronjs.org/config/makers/zip/

### Microsoft（签名与 SmartScreen）
36. Code signing options for Windows app developers：https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options
37. SmartScreen reputation：https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation

### 本机只读查询（2026-12-26）
- `npm view electron version` → 45.8.2；`npm view electron dist-tags.latest` → 45.8.2
- `npm view electron-builder version` → 26.18.0；`npm view @electron-forge/cli version` → 8.1.2；`electron-updater` → 6.8.11（未使用）；`electron-vite` → 6.0.0（可选）
- `node -v` → v24.23.0；`npm -v` → 11.21.3；`git` → 未找到
- `where msbuild/cl/vswhere/git/makensis/wix/signtool` → 均无结果；无 Visual Studio 目录
- `reg query "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion"` → ProductName=Windows 10 Pro for Workstations，DisplayVersion=26H2，Build=26340
- `$PROCESSOR_ARCHITECTURE` → AMD64

---

## 附：给主报告的一句话结论

> Windows 端用 **Electron 45.8.2**（Chromium 156 / Node 24.24，2026-12 最新稳定，EOL 2027-04 左右）+ **electron-builder 26.18.0** 打包，主推 **NSIS 单文件安装包**、辅以 **portable 单文件 EXE**；用户机器无需预装运行时，但仅支持 Windows 10+ 的 x64/arm64（32 位与 Win7/8 不可用）。运行时保持 `contextIsolation/sandbox`、关闭 `nodeIntegration`、关闭拼写检查、不引入自动更新/崩溃上报并配合 CSP 与请求拦截；签名暂不强制，公开发布前建议 OV（EV 已无 SmartScreen 溢价）。当前机器缺 Git（仅 Forge 需要）、缺 VS Build Tools（纯 JS 暂不需要），首次构建需联网下载 Electron 与打包工具集。
