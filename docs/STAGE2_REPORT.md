# Stage 2（Windows）交付与验证报告 — Electron 桌面封装

| 项目 | 内容 |
|---|---|
| 阶段 | Stage 2-Windows：Electron 45.8.2 + electron-builder 26.18.0 封装 |
| 完成时间 | 2026-12-26（Asia/Hong_Kong） |
| 范围 | 仅 Windows x64 桌面封装；未接入 Android / Capacitor |
| 结论 | 本地运行、打包版运行、portable 版运行与 IPC 存档/读档冒烟全部通过；NSIS 安装器已产出但**未实际执行安装** |
| 状态 | 等待用户确认（Android 的系统级安装需另行批准） |

> 注（2026-12-26，Stage 3 视觉升级后）：教室像素美术与像素字体已合入，`release/` 下的同名 0.2.0 安装包/portable/`win-unpacked` 已重新构建；本报告对 Electron 外壳、IPC 存档与离线加固的结论仍适用，最新产物大小见 `docs/STAGE3_ART_REPORT.md` §5。

---

## 1. 交付物

| 产物 | 大小 | 说明 |
|---|---|---|
| `release/ClassDynasty-Setup-0.2.0.exe` | **136,215,438 字节（约 129.9 MiB）** | NSIS 安装包（one-click、per-user、无需管理员） |
| `release/ClassDynasty-Portable-0.2.0.exe` | **120,150,013 字节（约 114.6 MiB）** | portable 单文件 EXE（启动时自解压到临时目录） |
| `release/win-unpacked/` | `app.asar` **106,886,156 字节**；主程序 `ClassDynasty.exe` 约 250.9 MB | 免安装目录（用于冒烟/调试） |
| `release/ClassDynasty-Setup-0.2.0.exe.blockmap` | 143,700 字节 | 构建副产物（离线应用不使用） |
| `build/icon.ico` / `build/icon.png` | — | 自绘应用图标（墨绿圆角底 + 金冠 + “王”） |

**新增/修改的代码与配置**：
- `electron/main.cjs`：主进程——`app://bundle/` 自定义协议加载 `dist/`、IPC 存档（`userData/saves`）、离线加固、单实例锁、窗口生命周期。
- `electron/preload.cjs`：sandbox preload，仅通过 `contextBridge` 暴露 `classDynasty.save.{list,read,writeAtomic,remove}`。
- `src/platform/electron/ipc-storage.ts`：渲染进程侧的 `SaveStorage` 实现；`src/main.ts` 在检测到 `window.classDynasty` 时优先使用，否则回退 IndexedDB。
- `package.json`：`main`、`electron:start`、`dist:win`、`build` 配置、图标与目标格式。
- `README.md`、`docs/DEVELOPMENT_LOG.md` 更新。

---

## 2. 实现要点

### 2.1 加载与安全
- 自定义标准安全协议 `app://bundle/`：`protocol.handle` 从 `app.getAppPath()/dist` 读取文件并返回正确 MIME；拒绝路径穿越与非 `bundle` host。
- `BrowserWindow`：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`、`webPreferences.spellcheck: false`；`preload.cjs` 在 sandbox 下运行。
- 拒绝外部导航、新窗口、webview 挂载、所有网页权限请求；`setWindowOpenHandler` 只允许 `app://bundle/`。
- 关闭菜单；生产不打开 DevTools。
- 不引入 `electron-updater` / `autoUpdater` / `crashReporter`；不配置 publish。
- 启动前追加 `--disable-background-networking`、`--disable-component-update`、`--disable-domain-reliability`、`--disable-sync`、`--no-pings`。
- ready 后：`setSpellCheckerEnabled(false)`、`configureHostResolver({ secureDnsMode: 'off' })`、`setProxy({ mode: 'direct' })`；`webRequest.onBeforeRequest` 拦截全部 `http(s)/ws(s)` 请求（导出下载走 blob，不受影响）。

### 2.2 存档（IPC）
- 主进程写 `%APPDATA%\ClassDynasty\saves\<slot>.<seq>.json`（`app.setName('ClassDynasty')`）。
- `write`: 写 `<target>.tmp` 后 `rename`；失败清理 tmp，不破坏旧代。
- `list`: 读取目录并按 `slot` 过滤；`read`/`remove` 按 `slot + seq` 校验；槽位名/代数严格校验。
- 渲染层 `SaveRepository` 不感知平台；自动槽/手动槽、每槽 3 代、回退与迁移逻辑与 Web 完全相同。
- 首次启动（干净 userData）显示初始状态；日终自动存档后刷新可恢复（已实测）。

### 2.3 构建配置
- `appId: com.classdynasty.game`、`productName: ClassDynasty`（可执行文件名/开始菜单用 ASCII，界面内标题仍为「班级王朝」）、`asar: true`、`files: dist/**/*, electron/**/*, build/icon.png, package.json`。
- Windows 目标：`nsis`（x64）+ `portable`（x64）；`nsis.oneClick: true`、`perMachine: false`。
- `win.icon: build/icon.ico`；自定义窗口图标使用 `build/icon.png`（已打进 asar）。

---

## 3. 依赖变化

| 类型 | 包 | 版本 | 说明 |
|---|---|---|---|
| 开发 | `electron` | **45.8.2** | Windows 桌面运行时（electron 包惰性下载二进制，首次运行下载 250,922,496 字节的 `electron.exe`） |
| 开发 | `electron-builder` | **26.18.0** | 打包 NSIS/portable（并在用户缓存目录下载 7zip、winCodeSign 等构建工具集） |

- `npm install` 结果：`added 280 packages`（含两者的传递依赖）；顶层 `node_modules` 共 247 个目录；全部为项目本地安装，无全局安装、无系统级安装。
- npm 提示 `esbuild@0.25.12`、`electron-winstaller@5.4.0` 的 install script 未在 `allowScripts` 白名单；构建/运行未受影响（electron-builder 的 winCodeSign/NSIS 工具集在构建时自动下载到用户缓存，不依赖该脚本）。
- 直接依赖共 6 个：`phaser`（运行时）；`electron`、`electron-builder`、`typescript`、`vite`、`vitest`（开发）。

---

## 4. 实际验证

执行环境：Windows 11 10.0.26340 x64；Node v24.23.0；npm 11.21.3。

### 4.1 构建与静态检查

- `npm run verify`：`tsc --noEmit` 0 错误；63 项单测通过；core 边界 9 文件通过；Vite 构建成功；离线产物检查通过。
- `npm run dist:win`：exit code 0；electron-builder 26.18.0 完成打包；`no code signing certificate configured, signing is skipped`；产出上述安装包与 portable 包。
- 构建警告：`author is missed in the package.json`（仅元数据提示，不影响产物）；未签名（预期）。

### 4.2 Electron 开发运行冒烟（`npm run electron:start`，CDP 连接）

| 检查 | 结果 |
|---|---|
| 页面加载 | `app://bundle/index.html`，标题「班级王朝 · Stage 1-B 正式框架（示例内容）」 |
| preload 桥 | `window.classDynasty.save.list` 可用 |
| Phaser 场景 | `#boot-status` = 「Phaser 场景已就绪」；canvas 存在 |
| 初始状态 | 第 1 天 / 周一 / 上午 / 教室 / AP 2/2 / 精力 70 / 学业 10 / 影响力 15 |
| 日终存档 | 推进 3 个时段 → 第 2 天；日志「自动存档成功（第 1 代）」；`%APPDATA%\ClassDynasty\saves\auto.1.json` 落盘 |
| 刷新恢复 | `Page.reload` 后自动读取自动档：第 2 天 / 周二 / 上午，精力 80 |
| 网络审计 | 18 个请求全部为 `app://bundle/...`；非 app:// 外部请求 **0** |
| 控制台错误 | 0 |

> 注意：某些 IDE/代理环境会设置 `ELECTRON_RUN_AS_NODE=1`，这会让 Electron 退化成普通 Node，表现为 `Cannot read properties of undefined (reading 'setName')`。本轮启动时用 `env -u ELECTRON_RUN_AS_NODE` 规避；普通用户双击不受影响（已写入 README）。

### 4.3 打包版冒烟（`release/win-unpacked/ClassDynasty.exe`）

使用干净的 `%APPDATA%\ClassDynasty\saves` 启动，重复上述流程：初始状态正确 → 日终自动存档 → `auto.1.json` 落盘 → 刷新恢复第 2 天；网络 18 个请求全部 `app://`，外部 0，控制台 0 错误。**通过**。

### 4.4 portable 版冒烟（`release/ClassDynasty-Portable-0.2.0.exe`）

同样使用干净存档启动：自解压后页面加载正常、IPC 存档落盘、刷新恢复第 2 天；网络/控制台同上。**通过**。

### 4.5 签名检查

`Get-AuthenticodeSignature` 结果：安装包与 portable 包均为 **NotSigned**。因此首次运行预计会出现 Windows SmartScreen「Windows 已保护你的电脑」提示；Win11 Smart App Control 可能进一步拦截（未在真实交互中验证）。

---

## 5. 尚未验证 / 已知限制

1. **NSIS 安装器未实际执行**：为避免在本机产生安装/注册表/开始菜单副作用，只验证了 `win-unpacked` 与 portable；安装、卸载、快捷方式、UAC/权限、覆盖升级流程均未实测。
2. **SmartScreen/杀软**：未交互式验证警告界面与“仍要运行”流程；未签名。
3. **Electron 内的导出/导入 UI 未逐项验证**：主链路只测了自动存档 + 刷新恢复；导出（Blob 下载）与导入（`<input type=file>`）在 Electron 下的文件对话框/下载目录行为未实测（同一渲染代码在 Web 版已验证过导出/导入逻辑）。
4. **只验证了本机 x64**：未验证 Windows 10、arm64、其他分辨率/DPI、多显示器；未验证 32 位（Electron 45 已不支持）。
5. **`author` 缺失警告**：构建日志提示；不影响运行，后续可补 `author` 字段。
6. **应用显示名**：exe/开始菜单/安装目录使用 `ClassDynasty`；界面标题为中文「班级王朝」。如需中文应用名/快捷方式，可后续调整（注意非 ASCII 路径风险）。
7. **应用图标**为自绘占位图标；正式美术图标待设计。
8. **正式玩法内容**仍为示例；**Android** 未接入。

---

## 6. 下一步（需用户决定）

- **Android**：进入 Stage 2-Android（Capacitor 9.2.1 + `@capacitor/filesystem`）需要先安装 **Android Studio ≥ 2026.1.4 + Android SDK（Platform 37、Build-Tools 36.0.0、Platform-Tools）**，当前会话非管理员，这属于**系统级安装**，需用户明确批准；预计占用数 GB 磁盘（C 盘约 34 GB 可用，E 盘约 252 GB 可用）。
- **正式内容**：需要用户提供或确认游戏设计文档，再把 `src/content/` 的示例替换为正式内容（核心代码无需改动）。
- **可选打磨**：NSIS 安装包实测、代码签名、正式图标、Electron 导出/导入冒烟、主菜单/音效/美术、性能测试。

---

## 7. 文件路径

- `package.json`（构建配置/脚本）
- `electron/main.cjs`、`electron/preload.cjs`
- `src/platform/electron/ipc-storage.ts`、`src/main.ts`
- `build/icon.ico`、`build/icon.png`
- `release/ClassDynasty-Setup-0.2.0.exe`、`release/ClassDynasty-Portable-0.2.0.exe`、`release/win-unpacked/`
- 报告：`docs/STAGE1B_REPORT.md`、`docs/STAGE2_REPORT.md`、`docs/DEVELOPMENT_LOG.md`
