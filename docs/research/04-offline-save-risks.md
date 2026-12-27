# 04 离线运行与本地存档方向研究报告

> 项目：班级王朝（Stage 0 技术预研）
> 方向：离线保障、本地存档机制、存档可靠性、离线带来的产品/技术限制、MVP 阶段与风险
> 核查日期：2026-12-26
> 工作状态：仅研究与文档。**未安装任何软件/依赖、未执行 npm install、未初始化项目、未运行构建或测试、未修改系统配置。** 文中的版本号来自只读 `npm view` 查询。
> 交叉边界：Phaser 核心选型、Electron/Capacitor 打包格式由其他同事负责；本文只在必要处提出与离线/存档直接相关的约束（如 Electron 自定义协议、Android Manifest）。

## 证据标注

- **✅ 已核实（官方）**：官方文档、官方源码或官方模板中明确写明。
- **🟡 已见官方材料，但本项目需实测**：官方有依据，或行为依赖版本/平台/配置，不能直接当作本项目结论。
- **🔴 未验证/推断/社区证据**：来自社区报告、经验推断或本文建议，不得写成"已确定"。

> "离线"在本报告中指：**应用自身不发起网络访问、不依赖网络即可完成全部功能**。设备/操作系统层面的联网（Windows SmartScreen、系统更新、Android Play 服务/WebView 更新等）不在应用可控范围内，见 2.9。

---

## 0. 结论摘要（先看这里）

1. **离线保障可控，但 Electron 有两个容易被忽视的官方默认联网面**：内置拼写检查器默认从 Chromium CDN 下载 Hunspell 词典（官方文档明确）；DoH 默认 `automatic`，DNS 提供商支持时会先走 DoH（官方文档明确）。必须显式关闭并配合 Chromium 后台网络开关、`netLog` 验收；`crashReporter`、`autoUpdater` 默认不启动，但开启后行为不同（见 2.3）。
2. **Capacitor 侧最大风险不是运行时"偷偷联网"，而是配置和系统备份**：① 生产包遗留 `server.url`（Live Reload）会让应用依赖开发机/局域网；② 官方 Android 模板默认带 `INTERNET` 权限且 `android:allowBackup="true"`，后者会让系统把存档/Preference 自动上传到用户的 Google Drive（Android 官方 Auto Backup 文档明确），与"存档只在本设备本地"冲突，必须修改 Manifest；③ Capacitor CLI 有 opt-out 遥测，但只在构建机，不进游戏运行时。
3. **存档不要用 localStorage / IndexedDB / Preferences 存整份进度**：Capacitor 官方明确 localStorage "必须视为临时数据"、可能被系统回收；Preferences "仅适合轻量数据，不是本地数据库"。**推荐**：共享核心 `SaveRepository` + 平台 `StorageAdapter`；Electron 主进程 `fs` 写 `app.getPath('userData')/saves`（preload + IPC）；Android 用 `@capacitor/filesystem` 的 `Directory.Data`（应用私有文件）。两端存档不要求互通，导出/导入文件是唯一桥接。
4. **可靠性方案**：JSON 信封（magic / formatVersion / schemaVersion / seq / checksum / payload）；单调递增代数文件名 `slot.<seq>.json` + 先写 `.tmp` 再 rename（不覆盖已有文件）；每个槽保留最近 3 代；CRC32 校验；解析/校验失败自动回退到旧代；迁移函数链 + 版本门禁 + 夹具测试；启动/切换前台不单独依赖，**按游戏日自动存档 + 手动多槽**。
5. **槽位建议**：1 个自动槽 + 3 个手动槽，每槽保留 3 代（共最多 12 个文件）；MVP 存档量级预计 20–100 KB，完整内容阶段单槽 < 2 MB。导出格式即信封文件；防篡改不是目标，CRC 只防意外损坏，不防修改。
6. **MVP**：Stage 1 只做 Web 最小垂直切片（1 天循环 + 1 次抉择 + 资源全本地 + 存档契约/内存实现），Stage 2 做双端封装 + 真正本地存档 + 导出导入 + 离线取证，Stage 3 扩内容并冻结迁移/性能/发布验收。Stage 1 必须冻结 SaveData 数据边界并保证"纯数据可序列化"。
7. **Top 风险**：离线泄漏（拼写检查/DoH/后台组件更新/遗留 Live Reload）、存档损坏与强杀丢失、Android 自动云备份与 `INTERNET` 权限、Android WebView 差异与性能、构建/签名环境缺失、CSP 与 Phaser/file:// 冲突。
8. **下一最小任务**：做"Save-Core v1 可靠存档内核 Spike"（纯 TS，不接 Phaser/Electron/Capacitor），用假文件系统 + 崩溃注入测试证明：任意写步骤中断都不会同时丢失新旧两代，损坏/迁移/轮转/导入导出均有夹具。完成标准见第 8 节。

---

## 1. 版本与官方依据快照（2026-12-26）

只读 `npm view` 结果（查询时 latest）：

| 包 | latest |
|---|---|
| electron | 45.8.2 |
| @capacitor/core | 9.2.1 |
| @capacitor/android | 9.2.1 |
| @capacitor/filesystem | 9.0.0 |
| @capacitor/preferences | 9.0.3 |

Capacitor v9 官方 Android 模板（GitHub `android-template`，main 分支，2026-12-26 读取）：`minSdkVersion = 26`、`compileSdkVersion = 37`、`targetSdkVersion = 37`；Manifest 默认声明 `INTERNET` 权限，且 `<application android:allowBackup="true">`。模板会随版本变动，**以实际 `npx cap add android` 生成结果为准**。✅（官方模板文件）

Capacitor 官方文档当前默认版为 v9；Electron 文档为 latest（对应 45.x 时间线）。若项目锁定旧版本，须回查对应版本文档。✅

---

## 2. 离线保障设计

### 2.1 资源本地化与构建（Vite + 游戏资源）

**目标：构建产物 `dist/` 自包含；运行期只读取包内资源。** 验收不只看代码，还要看产物和运行期取证。

| 检查项 | 要求 | 级别/证据 |
|---|---|---|
| JS/CSS 打包 | 由 Vite 构建并输出哈希文件；`index.html` 只引用包内相对路径；无 `<script src="https://...">`、无 `<link href="https://...">` | ✅ 构建实践；需扫描产物 |
| 字体 | `.woff2`/`.ttf` 放仓库，`@font-face` 本地引用；不用 Google Fonts、不用远程字体 CSS `@import`；Phaser 文本等待 `document.fonts` 就绪 | ✅ 设计约束 |
| 图片/图集/音频 | 全部在 `src/assets` 或 `public` 内；Phaser Loader 只加载本地 URL；**禁止** 运行时远程图/音/视频/流媒体 | ✅；需产物扫描 |
| 静态目录 | 谨慎用 `public/`：其内容按原样复制，引用方式不受哈希保护；能用 `import`/`new URL(..., import.meta.url)` 就用导入，便于构建期发现缺失 | ✅ Vite 资产机制 |
| base 路径 | Electron 若走自定义协议可由协议根决定；若走 file://，Vite 需 `base: './'` 或 `''`（官方文档说明这是给未知 base 路径的相对入口）。**更推荐自定义协议，见 2.3** | ✅ Vite 文档 |
| 运行时请求 | 不写 `fetch`/XHR/WebSocket/EventSource 到远程；配置、剧情文本、活动表全部随包；无远程 JSON/远程配置 | ✅ 设计约束 |
| 无外部嵌入 | 不用远程 iframe、外部视频嵌入、外部地图、广告 SDK、第三方登录/分享 SDK | ✅ 设计约束 |
| 无 Service Worker | 最终不是 PWA；不注册 Service Worker，避免缓存/更新语义混淆与额外网络路径（Capacitor 本地资源由 APK 提供） | 🔴 建议 |
| 产物扫描 | 对 `dist/` 执行 `rg -n "https?://" dist`、检查 CSS 的 `url(`/`@import`、检查字体文件存在；**已知库字符串（许可证、注释、Phaser 内部默认 URL）需白名单**，扫描只能作第一道关 | ✅ 方法；Phaser 等库会含 URL 字符串 |
| 许可证/来源 | 每个字体/图片/音频记录来源与许可，避免"临时引用网络素材"回流 | ✅ 设计约束 |

构建机首次 `npm install`/Gradle 下载依赖需要网络，这属于**开发/构建过程**，不是游戏运行依赖；"完全离线"验收针对安装后的运行期。若要求构建也离线，需要额外依赖缓存/离线镜像，未在本文范围。

### 2.2 明确禁止的功能与依赖

- 统计/分析/遥测：Google Analytics、Sentry、Firebase Analytics、Mixpanel、Amplitude 等一律不接；Electron 的 `crashReporter` 不启用（见 2.3）。
- 广告：AdMob/Unity Ads 等横条/插屏/激励视频不接；无广告 ID、无广告归因。
- 远程配置/实验：Firebase Remote Config、LaunchDarkly、自有配置接口不接。
- 热更新：Appflow Live Deploy、Capgo/CodePush 类、Electron 的 `electron-updater` 不接。
- 自动更新：Electron `autoUpdater` 不调用；打包配置不生成 `app-update.yml`、不配置 publish/更新源。
- 登录/账号：无注册、登录、第三方 OAuth、邀请码、云存档。
- 运行时 AI API：不调用任何在线模型；AI 角色用本地规则/状态机（边界与本地 LLM 的现实限制见第 5 节）。
- 网络类插件：Capacitor 的 `@capacitor/http`、`@capacitor/browser`、`@capacitor/file-transfer`、Filesystem 的 `downloadFile`/`uploadFile`、推送/地图/本地 LLM 下载等不引入或明确不用；插件白名单最小化（见 3.2）。
- 依赖审计：`package.json` + lockfile 审计；`npm ls` 只读检查；升级依赖时重跑离线验收。

### 2.3 Electron 的默认联网面（已核实 / 需实测）

Electron 不内置自动更新，也不默认开启 Crashpad 上传；但 Chromium 的若干后台能力需要显式处理。以下逐项列出。

| 项目 | 默认/触发条件 | 官方依据 | 级别 | 处置 |
|---|---|---|---|---|
| 拼写检查词典下载 | `webPreferences.spellcheck` 默认 `true`；Electron 官方 session 文档写明"默认从 Chromium CDN 下载 Hunspell 词典"；会话启动时还会按当前 OS locale 填充语言列表 | Electron `web-preferences`、`session` 文档 `setSpellCheckerDictionaryDownloadURL` / `getSpellCheckerLanguages` | ✅ 默认行为明确；具体触发时机/是否仅首次需实测 🟡 | 不用文本输入时：`webPreferences.spellcheck: false`；同时尽早 `session.setSpellCheckerEnabled(false)`（官方 API）。社区称还应在 `session-created` 时 `setSpellCheckerLanguages([])` 才能保证在下载前拦住（🔴，且官方文档称空列表会回退 en-US，需用 netlog 实测取舍）。Windows 是受影响平台，macOS 用系统拼写不下载 |
| DoH（DNS over HTTPS） | `app.configureHostResolver` 的 `secureDnsMode` 默认 `automatic`：若 DNS 提供商支持，先走 DoH，再回退内置/系统解析器；Windows 上内置解析器默认关闭 | Electron `app` 文档 `configureHostResolver` | ✅ 默认配置；本项目是否实际发起 DoH 查询需实测 🟡 | `app.whenReady()` 后、创建窗口前调用 `app.configureHostResolver({ secureDnsMode: 'off' })`。若只加载本地资源，预期不会解析外网域名，但不应依赖"预期" |
| 隐身网络探测/系统代理 | 代理配置未指定时回退系统设置；`auto_detect` 模式会请求 `http://wpad/wpad.dat` | Electron `proxy-config` 文档 | 🟡 默认路径与 WPAD 触发需实测；社区有 Windows WPAD 探测报告 🔴 | 离线应用不需要代理：`session.setProxy({ mode: 'direct' })`；验收时用 netlog 确认无 WPAD/系统代理请求。注意：这会让应用绕过任何系统代理，离线场景可接受 |
| Chromium 后台网络/组件更新 | Chromium 有 `--disable-background-networking`、`--disable-component-update`、`--disable-domain-reliability`、`--no-pings` 等开关；社区报告 Electron 出现组件更新请求（gvt1.com） | Chromium `chrome_switches.h` 源码有这些开关；社区报告与 README 是 🔴 | 🟡 Electron 实际触发需 netlog 实测 | 启动 `ready` 前追加这些开关（见 2.6）；每次升级 Electron 重测。不要把这些开关当作唯一保证 |
| Crash reporting | **默认不收集/上传**；只有主进程调用 `crashReporter.start()` 才启动 Crashpad；一旦启动，`uploadToServer` 默认 `true` | Electron `crash-reporter` 文档与 crash-reporting 教程 | ✅ | 不调用 `crashReporter.start()`。若将来要本地崩溃转储，必须 `uploadToServer: false`，且把它算作本地诊断、不再联网 |
| 自动更新 | Electron `autoUpdater` 只在应用代码主动使用并配置更新源时工作；不是默认行为。electron-builder 的 `electron-updater` 属于应用侧额外集成 | Electron `auto-updater` 文档 | ✅ | 不引入 electron-updater；不实现更新检查 UI；打包不产出 `app-update.yml`；检查 `resources` 目录无更新配置 |
| Safe Browsing（安全浏览） | Electron 维护者明确表示不会集成 Safe Browsing（"Safe Browsing is only meaningful for browsers, Electron is designed for desktop apps so we will not integrate it"，2016）；Chrome 的 Safe Browsing 依赖 Google API key，Chromium 衍生构建通常无 key | Electron issue #4440；Chromium API Keys 文档 | 🟡 方向明确，但版本较旧，需在目标 Electron 版本上用 netlog 复核 🔴 | 不指望 Electron 提供安全浏览；不引入相关组件。验收以 netlog 为准；若未来异常出现 `safebrowsing.googleapis.com`，用请求拦截/开关再处理 |
| 渲染进程远程内容 | 若 `loadURL` 远程、页面含远程资源、`<webview>` 或外部链接，都会联网 | Electron 安全教程（只加载安全内容、限制导航、限制新窗口、CSP） | ✅ | 生产只加载包内自定义协议/本地资源；`webRequest.onBeforeRequest` 白名单；禁止外部导航与新窗口；CSP；不提供外部链接；权限请求全部拒绝 |
| 开发服务器/HMR | Vite dev server + HMR WebSocket 仅开发期；生产不得加载 `http://localhost:5173` | Vite/Electron 常规实践 | ✅ 设计约束 | 生产入口固定包内资源；验收用发布构建，不用 dev 模式截图 |
| 进程外/OS 行为 | Windows SmartScreen、Defender、Windows Update、WER、OneDrive/漫游配置可能联网 | OS 行为 | 🟡 越出应用边界 | 在离线声明里明确边界；不对 OS 做修改（Stage 0 尤其禁止） |

**`file://` 的额外问题（重要）**：Electron 安全教程建议**不要用 `file://`，优先自定义协议**（`protocol.handle`），原因是 `file://` 在 Electron 中权限更大、行为与 http(s) 不同。对本项目还有一个工程影响：Phaser 的加载器常用 XHR 读取本地资源，社区反馈在 `file://` 下会被 CORS 拦截、`blob:` 图片也需要 CSP 放行（🔴 社区证据，需 Stage 1/2 实测）。因此**建议 Electron 侧用 `app://` 之类自定义标准/安全协议提供 `dist` 与存档导出下载，而不是 `file://`**；这与 Electron 封装负责人直接相关，需对齐。若坚持 `file://`，必须单独验证 Phaser 资源加载与 CSP `'self'` 行为。

### 2.4 Capacitor / Android 的联网面

| 项目 | 默认/触发条件 | 官方依据 | 级别 | 处置 |
|---|---|---|---|---|
| Live Reload / `server.url` | 设置 `server.url` 后 WebView 加载外部/局域网地址；官方明确"不用于生产"；`npx cap run --url`/`ionic cap run -l` 会临时生成 server 配置 | Capacitor Config、Live Reload 文档 | ✅ | 生产 `capacitor.config.ts` **绝不设置 `server.url`**；`allowNavigation: []`；发布前检查 `android/app/src/main/assets/capacitor.config.json` 与 APK，无 IP/局域网地址、无 `server` 的远程地址 |
| 本地资源来源 | `npx cap sync` 把已构建 web bundle 复制进原生工程；运行时由 Capacitor 本地服务器/请求拦截从 APK 读取；默认本地 hostname `localhost`、Android `androidScheme` 默认 `https` | Capacitor 工作流、Config 文档；`WebViewLocalServer.shouldInterceptRequest` 官方源码 | ✅ 机制 | 生产只走包内资源；验收确认 `webDir` 产物同步完整、离线可启动 |
| Android 17 本地网络权限 | Android 17（API 37）target 的应用连接局域网设备需 `ACCESS_LOCAL_NETWORK`；影响 Live Reload/`server.url` 指向局域网，不影响包内本地资源 | Capacitor Live Reload 文档（Android 17 小节） | ✅ | 不设置 `server.url` 就不需要该权限；不要把 localhost 本地服务误当"局域网服务" |
| CLI 遥测 | Capacitor CLI 会在首个命令成功后自动加入匿名遥测；可 `npx cap telemetry off`；CI 等非交互环境不运行 | Capacitor CLI Telemetry 文档 | ✅（构建机行为，非游戏运行时） | 为洁净构建环境可关闭；不要把"构建机遥测"算作应用联网 |
| Appflow 实时更新 | 官方把 Live Deploy 作为 Appflow（Ionic 商业平台）能力单独介绍，不是 Capacitor 运行时默认行为 | Capacitor Deploying and Updating 文档 | ✅ | 不接入 Appflow/Capgo 等热更新；不使用其 SDK |
| 插件网络 | Http、Browser、File Transfer、Filesystem.downloadFile/uploadFile、Google Maps、Push（Firebase）、Local LLM（Android 需下载模型）等会联网或触发下载 | 各官方插件文档 | ✅ | 只引入存档/分享所需最小插件：Filesystem，可选 Share/Preferences；逐个审计合并后的 Manifest 权限 |
| Android 自动备份（不是应用发起，但会把数据送出设备） | 官方模板 `android:allowBackup="true"`；Android 6.0+ 默认参与 Auto Backup，系统将应用私有数据（SharedPreferences、`getFilesDir()` 文件等）上传到用户 Google Drive；每应用每用户最多 25 MB；条件包括用户开启备份、充电/空闲/Wi-Fi 等 | Android Auto Backup 文档；Capacitor 模板 Manifest | ✅ 官方明确 | **与"本地存档"直接冲突**：设置 `android:allowBackup="false"`，并按 Android 12+ 要求配置 `android:dataExtractionRules` 的 `<cloud-backup>` 与 `<device-transfer>` 排除；`allowBackup=false` 在部分厂商 Android 12+ 上不禁设备间迁移（D2D），需要规则文件。Stage 2 用 Manifest/`bmgr` 验证。代价：失去系统云备份，靠导出文件备份 |
| System WebView / Play 服务 | Android System WebView 自身可能由系统更新/Play 服务管理并联网；WebView 的安全浏览等系统服务不属于应用代码 | Android/Google 平台行为 | 🔴 未逐项核实 | 应用层用"移除 INTERNET 权限 + 飞行模式"降低影响；文档声明 OS 层不在可控范围。WebView 版本与更新策略需在 Stage 2 实机确认 |
| 网络调试/日志 | `webContentsDebuggingEnabled` 默认 false；`loggingBehavior` 默认 debug（仅 debug 构建输出）；不是联网项但影响信息暴露 | Capacitor Config 文档 | ✅ | 发布构建保持调试关闭、`loggingBehavior: 'none'`（或至少确认 debug 构建才输出），不要开启 `webContentsDebuggingEnabled` |
| CSP | Capacitor 官方安全指南建议在 `index.html` 加 CSP meta | Capacitor Security 文档 | ✅ | 使用 2.5 的 CSP；用发布构建验证无违规 |

**Capacitor 运行时是否有未文档化的遥测？** 未发现官方文档说明 Capacitor 运行时会主动上传；但"未发现"不等于"证明没有"。列为**需实测**：发布包在飞行模式/移除 INTERNET 权限下完整运行，并用 PCAPdroid/路由抓包复核（见 2.8）。🔴

### 2.5 CSP 建议

CSP 是纵深防御，不等于网络防火墙；但它能把"意外的远程加载"变成可见的 console 违规。**建议同时做运行期拦截（Electron `webRequest`）与证据采集（netlog / 断网 / 权限清单），CSP 只作第三层。**

**Capacitor（meta，v 示例）：**

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'none';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  media-src 'self' data: blob:;
  font-src 'self';
  connect-src 'self';
  worker-src 'self' blob:;
  child-src 'self' blob:;
  frame-src 'none';
  object-src 'none';
  base-uri 'none';
  form-action 'none';
  manifest-src 'self';
">
```

要点与理由：

- **`connect-src 'self'` 而不是 `'none'`**：Phaser 的 Loader 会用 XHR 加载本地图片/音频/JSON（社区实测 Phaser 会将 XHR 结果转成 `blob:` 交给 `<img>`，🔴）；`connect-src 'none'` 很可能直接打断资源加载。`'self'` 在 Capacitor 下是 `https://localhost`，已经不允许远程；在 Electron 自定义协议下是本地协议 origin。若未来所有资源都改为纯 DOM/预加载且确认不需要 XHR，可收紧到 `'none'`，但需实测。
- **`img-src ... blob:`**：Phaser 从 XHR 结果创建 blob URL（🔴 社区证据）；需在目标 Phaser 版本上验证。`data:` 用于内联小图/字体等。
- **`style-src 'self' 'unsafe-inline'`**：先允许内联样式以容纳 Phaser/DOM 控件；这是"样式注入"风险不是联网风险，后续可尝试去掉 `'unsafe-inline'`，但不要为了省事放开 `script-src`。
- **`script-src 'self'` 不预设 `'unsafe-eval'`**：Vite 生产构建通常不需要 eval；Phaser 3 一般也不需要（🔴 社区有"无 eval"的环境，但未在本项目验证）。如果实测某个 Phaser 版本/插件必须 eval，记录原因并评估替代，不要通过加 `https:` 或 `*` 解决。
- **`frame-ancestors` 只能通过响应头**，meta 中无效；Electron 自定义协议响应头可加，Capacitor 侧可忽略（APK 内嵌、无外部宿主，风险低）。
- **开发期 CSP 与生产不同**：Vite HMR 需要 `ws:`/eval 类能力；不要把 dev 的宽松 CSP 带进发布构建。建议通过构建期注入生产 meta（或条件模板），Stage 1/2 验收时检查发布产物里的 CSP。
- **Electron 用响应头下发 CSP** 更强（可包含 `frame-ancestors 'none'`）；Capacitor 用 meta。若 Electron 仍走 file://，CSP 的 `'self'` 语义需要实测（file:// origin 特殊），这是推荐自定义协议的另一个理由。

### 2.6 Electron 加固草图（主进程，示意，非完整实现）

```ts
// 必须在 app ready 之前追加
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-domain-reliability')
app.commandLine.appendSwitch('no-pings')
// 仅验收构建：app.commandLine.appendSwitch('log-net-log', netlogPath)

app.whenReady().then(async () => {
  // 1) 关闭 DoH（官方默认 automatic）
  app.configureHostResolver({ secureDnsMode: 'off' })

  const ses = session.defaultSession
  // 2) 拼写检查器不下载词典（配合窗口 webPreferences.spellcheck:false）
  ses.setSpellCheckerEnabled(false)
  // 语言列表清空的时序/效果需实测：官方称空列表回退 en-US，社区称可阻止下载
  // ses.setSpellCheckerLanguages([])

  // 3) 不自动探测/使用系统代理（避免 WPAD）
  await ses.setProxy({ mode: 'direct' })

  // 4) 页面层只允许本地协议；注意：浏览器进程级请求不保证被这里拦截，仍靠 netlog 验证
  ses.webRequest.onBeforeRequest((details, cb) => {
    const u = new URL(details.url)
    const local = u.protocol === 'app:' || u.protocol === 'devtools:' // 按实际本地协议调整
    cb({ cancel: !local })
  })

  // 5) 权限全部拒绝；导航/新窗口全部拒绝
  ses.setPermissionRequestHandler((_wc, _permission, cb) => cb(false))
  app.on('web-contents-created', (_e, wc) => {
    wc.setWindowOpenHandler(() => ({ action: 'deny' }))
    wc.on('will-navigate', (e, url) => {
      if (!url.startsWith('app://')) e.preventDefault()
    })
  })

  // 6) 不调用 crashReporter.start()；不接入 autoUpdater/electron-updater
  // 7) 窗口 webPreferences: contextIsolation:true, sandbox:true, nodeIntegration:false, spellcheck:false
  // 8) 自定义协议 app:// 提供 dist，响应头带 CSP
})
```

说明：
- `--disable-background-networking` 等是 Chromium 开关（Chromium 源码 `chrome_switches.h` 可查到定义）；Electron 文档并未逐个承诺其效果，**必须用 netlog 实测**。🟡
- `webRequest.onBeforeRequest` 只覆盖通过 Electron session 网络栈的请求；Spellchecker/组件更新等浏览器进程请求可能不经过渲染进程的 webRequest，因此 netlog 是主证据。🟡
- 生产环境**不要**加 `--log-net-log`（会持续写日志），只在验收构建中开启。
- 自定义协议需 `protocol.registerSchemesAsPrivileged` 与 `protocol.handle`；建议 `standard: true, secure: true, supportFetchAPI: true, stream: true` 等（以 Electron `protocol` 文档为准），并只映射 `dist` 目录内文件。⚠️ 与 Electron 方向对齐。
- 若最终用 `file://` 而不是自定义协议，需重新验证：Phaser 本地 XHR、CSP `'self'`、Windows 路径/UNC、导航拦截；本文建议不采用。

### 2.7 Android 加固配置（Manifest 与 Capacitor config）

**capacitor.config.ts（示意）：**

```ts
const config: CapacitorConfig = {
  appId: 'com.example.banjichao', // 最终包名由负责人确定
  appName: '班级王朝',
  webDir: 'dist',
  loggingBehavior: 'none',
  server: {
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: [],
    // 不要出现 url！生产包没有 server.url
  },
  android: {
    webContentsDebuggingEnabled: false,
    allowMixedContent: false,
  },
}
```

**AndroidManifest.xml（相对官方模板要改的部分，示意）：**

```xml
<application
    android:allowBackup="false"
    android:dataExtractionRules="@xml/data_extraction_rules"
    android:fullBackupContent="false"
    ... >
...
</application>
<!-- 官方模板默认有： <uses-permission android:name="android.permission.INTERNET" /> -->
<!-- 建议 Stage 2 尝试删除 INTERNET 权限并跑完整功能（见下）；若删除，应写进验收记录 -->
```

**`res/xml/data_extraction_rules.xml`（Android 12+，示意）：**

```xml
<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </cloud-backup>
  <device-transfer>
    <exclude domain="root" path="." />
    <exclude domain="file" path="." />
    <exclude domain="database" path="." />
    <exclude domain="sharedpref" path="." />
    <exclude domain="external" path="." />
  </device-transfer>
</data-extraction-rules>
```

说明与风险：
- **为什么需要规则**：Android 官方说明，targetSdk 31+ 时，部分厂商设备上 `allowBackup="false"` 会关闭云备份，但**不关闭 D2D 迁移**；规则文件能同时排除两类传输。若产品接受"系统本地迁移"则可不排 D2D，但"存档只在本设备本地"的严格口径要求排除。需产品/主 Agent 确认口径。⚠️
- **INTERNET 权限**：官方模板确实包含；Capacitor 本地内容通过 `shouldInterceptRequest` 从 APK 提供（官方源码），理论上不需要网络权限。社区有"移除后正常"的报告（🔴），但**本项目未实测**。建议 Stage 2 先做移除试验：编译、安装、跑完新建/读取/存档/导入导出/分享全流程；通过则保留移除，失败则恢复并在文档记录原因（此时用 CSP + 无远程 URL + 抓包作为补充证据）。删除 `INTERNET` 会让任何漏网的 WebView/插件网络请求直接失败，是比 CSP 更硬的应用级保证。🟡
- 插件合并 Manifest 后可能再引入 `INTERNET`/`ACCESS_NETWORK_STATE`，必须对最终 APK 的合并 Manifest 做审计（`aapt dump permissions`/Android Studio manifest merger），不能只看源码 Manifest。🟡
- Android 16 QPR2 起规则还支持 `<cross-platform-transfer>`；若目标 SDK/系统使用它，也需评估是否排除。本文未验证具体语法适用性。🔴
- 修改 `allowBackup` 后要验证"清除应用数据/卸载"和"系统备份/换机迁移"的实际行为；不要用飞行模式代替 Manifest 审计（Auto Backup 只在充电+Wi-Fi 等条件触发，飞行模式测不出来）。✅ 方法论
- `dataExtractionRules` 与 `fullBackupContent` 的并存/版本分支需按 Android 官方说明逐项验证；`fullBackupContent="false"` 用于旧版本关闭备份，规则文件用于 Android 12+。🟡

### 2.8 离线验证方法（Stage 2 执行，Stage 0 不执行）

> 原则：**发布构建 + 飞行模式/断网 + 权限/清单证据 + 网络日志** 四类证据互相补足；不依赖单一 DevTools Network 面板。每轮发布后重跑，并记录版本/产物哈希/设备/WebView 版本/日期。

**A. 构建产物静态审计**
1. `dist/` 只含本地文件；`index.html` 无远程 `src`/`href`；CSS 无远程 `url(`/`@import`；字体/音频/图片文件齐全。
2. 扫描 `https?://` 并逐项归类（库内字符串/许可证可白名单；任何运行期可达的远程 URL 打回）。检查 `package.json` 依赖与 lockfile，确认无 analytics/ads/remote-config/updater/AI SDK。
3. 检查生产 CSP 已注入；检查原生工程 `capacitor.config.json`/Electron 打包资源中无 dev server 地址、无 `app-update.yml`。
4. `aapt dump permissions`（或 `apkanalyzer`）检查最终 APK 权限；检查合并 Manifest 的 `allowBackup`、`dataExtractionRules`；Electron 检查 `resources/app.asar` 无更新配置/远程 URL 配置。
5. `npm view` 不相关；构建后记录依赖版本。

**B. Electron 运行时**
1. 断网（拔网线/关 Wi-Fi）启动发布版；从新建游戏到退出完整跑一遍；确认无错误提示、无功能缺失、无外部浏览器打开。
2. Windows 防火墙出站规则仅阻止该 exe（测试机管理员操作；Stage 0 不执行）：启动/游玩/读档/导出，功能正常说明不依赖网络；之后删除规则。
3. **netlog**：用验收构建运行 `--log-net-log=<path>`，或 `netLog.startLogging(path)`（默认只记录元数据；不要用 `includeSensitive` 采集 Cookie）；从启动到退出的日志里筛选 `URL_REQUEST`/host，确认只有 `app://`（或本地协议）/`file://`/`devtools://` 等本地地址；无 `http(s)` 外网 host、无 `gvt1.com`、无 DoH 端点、无拼写词典 CDN。隐私：netlog 可能含请求元数据，勿上传到在线查看器，用本地脚本/离线查看器分析。
4. DevTools Network 只作为渲染进程辅助（`openDevTools`/远程调试）；**不能**用来证明浏览器进程后台网络为零，也不能只测 dev 模式。
5. 检查无更新提示、无登录/账号入口、无崩溃上报/遥测 UI；若曾调用 `crashReporter`，确认 `uploadToServer:false` 且无上传。
6. 可选：`Get-NetTCPConnection`/TCPView 观察空闲时是否有该进程外联作为旁证（短连接可能漏掉，不替代 netlog）。

**C. Android 运行时**
1. 准备发布签名 APK；**关闭 Wi-Fi 与移动数据/飞行模式**；安装（可通过文件/`adb install`），完整跑新建→自动存档→强退→重开→手动存档→导出→导入。
2. 若已移除 `INTERNET` 权限：用 `adb shell dumpsys package <pkg> | grep -i permission` 与 `aapt` 确认；全流程通过即证明应用层无网络依赖。
3. 若保留 INTERNET 权限：用 PCAPdroid（第三方、VpnService，无需 root；Stage 2 安装到测试机，非本项目依赖）或旁路 AP/路由器抓包，确认应用进程无外联；配合 `adb logcat` 检查 cleartext/CSP 错误。`chrome://inspect` 仅调试构建可用，发布包不可依赖它。
4. **备份验证**：检查 `allowBackup`/规则文件；执行 `adb shell bmgr backupnow <pkg>`（设备具备备份传输时）并查看 logcat；断网/飞行模式不能证明 Auto Backup 没发生；同时检查 "Settings > Backup" 场景。记录厂商/Android 版本差异。🟡
5. 数据清除/卸载验证：设置中"清除存储/清除数据"后，存档/设置全部消失；卸载重装后同理；导出的文件保留；Windows 侧对照验证卸载/重装后 userData 是否保留（记录安装器行为）。
6. `adb shell am force-stop` 模拟强杀；写入后立即强杀，重启确认读到最近完整代。
7. 至少两台设备/两个 WebView 版本（Stage 2 条件允许时）；记录 WebView 版本（`adb shell dumpsys package com.google.android.webview` 或设置页）。

**D. 验收记录模板（建议入 `docs/`）**
- 版本/提交号、Windows 安装包 SHA-256、APK SHA-256、测试日期、设备型号/OS/WebView；
- 静态审计结果（产物清单、权限、Manifest 规则）；
- Electron netlog 摘要（外部 host 数=0，附日志路径/哈希）；
- Android 断网/权限/抓包结论；
- 存档故障注入结果（强杀次数、损坏注入、恢复来源）；
- 未通过项与例外说明、复测日期。

### 2.9 离线声明的边界（须写进产品说明）

- 游戏**运行期间**不需要网络；无账号、无云、无在线 AI。
- 应用**不主动**发起网络访问（以 netlog/飞行模式/无 INTERNET 权限验证）；但无法控制 OS/设备/平台服务联网（Windows SmartScreen、Defender、Windows Update、WER、OneDrive/漫游配置文件；Android Play 服务、System WebView 更新、系统备份/换机迁移、厂商云服务）。
- 用户**主动**联网（分享、手动下载安装包、浏览器）不算应用联网。
- 若不关闭 Android Auto Backup，则"存档只在本地"不成立（系统会把应用数据上传 Google Drive）；本报告建议关闭并由用户手动导出备份。⚠️ 需确认
- 不能承诺"任何网络环境下的防破解/防篡改"；单机存档可被玩家修改，不在目标内。

---

## 3. 本地存档机制方案

### 3.1 五种机制对比

| 机制 | 持久性/可靠性 | 容量 | 同步性 | 清除应用数据后 | 卸载后 | 双端差异/备注 | 结论 |
|---|---|---|---|---|---|---|---|
| `localStorage` | **差**：Capacitor 官方要求"视为临时数据"，系统可能在 WebView 空间不足时回收；Capacitor 文档明确说手机 OS 可能周期性清空 | 浏览器配额限制，通常几 MB（具体依 WebView；不保证）；不适合整份存档 | 同步，阻塞主线程，逐次 `JSON.stringify` 可能卡帧 | 清除 | 清除 | 两端都有，但 Android/iOS 回收策略不同；同源 `https://localhost` | ❌ 不用于存档；可做非关键草稿（也不建议） |
| `IndexedDB` | 中：异步、容量大；Capacitor 官方说至少 iOS 会被回收（Android 可用 persisted storage API 申请持久化，但非默认） | 大（按配额） | 异步 | 清除 | 清除 | 两端 WebView 行为有差异；WebView 升级/数据迁移风险 | ❌ 不作生产存档；仅可作为 Stage 1 浏览器预览适配器，并需明确非最终 |
| Capacitor Preferences | 中：原生键值，卸载才清除；官方强调**不是数据库**、不适合大量数据/高读写 | 小（官方未给统一硬上限；不要用它存整份存档/大量历史） | 异步 | 清除（SharedPreferences 属于应用数据） | 清除（官方明确） | Android `SharedPreferences`、iOS `UserDefaults`；Web 回退 `localStorage` | ⚠️ 仅存设置/指针（音量、上次槽位等）；不存存档 |
| Capacitor Filesystem | 好：应用私有文件；`Directory.Data` 在 Android 是应用文件目录；读写/rename/readdir/stat 可用 | 磁盘可用空间（受应用存储/设备限制；大文件需 `largeHeap`，存档不需要） | 异步 | 清除 | 清除（官方明确） | Android 用 `Directory.Data`（内部存储）；`Documents` 在 Android 是公共目录、需权限/仅自己创建文件，不建议放存档；Web 端回退实现不是最终目标 | ✅ **Android 存档方案** |
| Electron 主进程 `fs`（`app.getPath('userData')` + preload IPC） | 好：完全可控的普通文件；可 fsync/rename/校验；不依赖 Chromium 存储回收 | 磁盘空间 | 异步（Node fs/promises） | Electron 无系统"清除应用数据"概念；用户/安装器/脚本删目录才会清 | 取决于安装器；Electron 本身不删除 userData，需按最终打包实测 🟡 | Windows：`%APPDATA%\<应用名>` 下的 userData；文档提醒该目录可能被某些环境云备份；建议放子目录 `saves` | ✅ **Windows 存档方案** |

> 证据提示：表中"清除应用数据后=清除"对 Preferences/Filesystem 是按 Android 应用数据模型推断（Capacitor 官方只明确"卸载即清除"）；Electron 没有系统级"清除应用数据"概念。除官方明确项外，这些行为以 Stage 2 实测为准。🟡

**官方依据（要点）**：
- localStorage 临时性/回收、Preferences 仅轻量、Filesystem/原生存储选项：Capacitor Storage Guide（`https://capacitorjs.com/docs/guides/storage`）。✅
- Preferences 在 iOS 用 UserDefaults、Android 用 SharedPreferences；卸载即清除；不是本地数据库：Capacitor Preferences 文档。✅
- Filesystem `Directory.Data`：iOS 用 Documents，Android 是"directory holding application files"；文件在应用卸载时删除；`Cache` 可能被低内存清理；`Documents` 在 Android 是公共 Documents，Android 10 及以下需读写权限、Android 11+ 仅能访问自己创建的文件；`ExternalStorage` 仅 Android 9 及以下。✅（官方 README）
- Filesystem 插件的 `rename` 是官方 API；但**并未承诺 fsync/崩溃原子性**，所以可靠性需上层用代数/临时文件/备份设计（见第 4 节）。✅ 文档未承诺；🟡 实现细节需实测
- Electron `app.getPath('userData')` 默认是 `appData` 加应用名；Windows `appData` 默认 `%APPDATA%`；官方建议用户数据放在 `userData` 的子目录，并提醒该目录可能被某些环境备份到云存储。✅
- Electron `localStorage`/sessionData 存在 `userData` 下、由 Chromium 管理；本项目不用其存关键存档。✅（sessionData 说明）

**排除 SQLite 的理由**：当前存档是单个整块 JSON，不需要复杂查询；引入 SQLite 插件会增加原生依赖/插件维护/双端差异与打包体积，不能直接解决"防损坏"和"导出"的问题。若未来存档需要复杂查询或大量历史事件，再评估 SQLite（官方只推荐第三方/企业插件，非核心内置）。🔴 现阶段不引入。

### 3.2 推荐架构：共享仓库 + 两端适配层

```
shared core (TS, 无平台 API)
  SaveDataV1 / SaveEnvelope
  checksum, migrations, validation
  SaveRepository: listSlots / loadLatest / save / delete / export / import
        │ 依赖 SaveStorageAdapter（按文件名读写、列目录、rename、删除）
        ├── ElectronSaveAdapter  → window.saveBridge(IPC) → 主进程 fs（userData/saves）
        ├── AndroidSaveAdapter    → @capacitor/filesystem Directory.Data（saves/）
        └── MemoryAdapter / IndexedDbAdapter（仅测试 / Stage 1 浏览器预览，不作为最终存档）
```

**文件位置：**

- Electron：`path.join(app.getPath('userData'), 'saves')`，例如 `C:\Users\<user>\AppData\Roaming\<appName>\saves\`。`appName` 若用中文需确认 Windows 路径与备份工具兼容；建议应用显示名保留中文、内部 `name`/目录可用 ASCII（可选，需 Electron 负责人确认）。🟡
- Android：`Filesystem` 的 `Directory.Data` 根目录下 `saves/`（应用内部文件）；**不要**用 `Directory.Documents`/`ExternalStorage` 存放正式存档（公共目录、权限与可见性复杂，还可能被用户/其他应用删除）。✅ 依据 Directory 文档
- 两端都不把存档交给 WebView 的 localStorage/IndexedDB；不依赖 WebView 数据迁移。✅ 设计决策

**为什么不让两端都走 Capacitor Filesystem（Web 同构）？** Electron 侧没有 Capacitor 原生 Filesystem（只有 web/IndexedDB 回退），并且 Electron 主进程 `fs` 更直接、可 fsync、可走系统保存/打开对话框。反过来 Android 侧不应让 JS 直接拿任意路径（Filesystem 插件只允许受控目录），这正好符合沙箱。两端共享的是 **SaveData 协议和可靠性算法**，不是存储调用。✅ 设计决策

**插件最小集（Android）**：`@capacitor/filesystem`（必需）；可选 `@capacitor/share`（导出分享）、`@capacitor/preferences`（仅设置）。不引入网络插件。若为了减少插件数量，也可把设置写入 `saves/settings.json`，仅保留 Filesystem（需权衡 Preferences 的轻量便利）。🔴 建议 Stage 2 决定

### 3.3 平台适配层细节

**Electron（主进程 fs + preload IPC）**

- 渲染进程 sandbox + contextIsolation，不能直接 `require('fs')`；preload 通过 `contextBridge.exposeInMainWorld('saveBridge', { invoke: ... })` 暴露极窄 API。
- IPC 通道白名单：如 `saves:list`、`saves:read`、`saves:writeTemp`、`saves:rename`、`saves:remove`、`saves:exportDialog`、`saves:importDialog`；**只接受槽位名/代数/临时名**，不接受任意路径；主进程用 `path.resolve` + 前缀校验 + 正则校验（如 `^(auto|slot[1-3])\.\d{12}\.(json|tmp)$`）并限制大小。
- 主进程用 `fs/promises`：写临时文件用 `fs.open` + `write` + `filehandle.sync()` + `close`，再 `rename` 到**新文件**；`readdir` 列表；读取时限制单文件大小（如 8 MB 安全上限，超过即视为异常，防导入炸弹）。Node `filehandle.sync()` 官方文档说明请求将数据刷入存储设备（实现依赖 OS/设备）。✅
- 不把 `shell.openExternal` 暴露给页面；不暴露 `dialog` 任意路径。
- "打开存档文件夹"是可选便利功能：主进程 `shell.openPath(savesDir)`，固定路径、用户点击触发，不构成联网。

**Android（Capacitor Filesystem）**

- 在 JS 层用 `Filesystem.writeFile({path, data, directory: Directory.Data, encoding: Encoding.UTF8, recursive: true})` 写临时文件；`Filesystem.rename({from, to, directory: Directory.Data})`；`Filesystem.readFile`；`Filesystem.readdir`；`Filesystem.deleteFile`；`stat` 做存在/大小检查。✅ 官方 API
- 路径在 JS 核心统一构造：`saves/<slot>.<seq>.json` / `.tmp`；不接受用户输入的文件名，杜绝路径穿越。
- 清理旧代用 `deleteFile`；失败容忍，下次启动再清；`list` 时忽略非法名/`.tmp`。
- 写入/重命名要么成功要么抛错；核心捕获异常并保留旧代。插件的 `rename` 是否覆盖已有目标、是否原子，未在官方文档承诺；本设计**不覆盖已有文件**，规避该问题。🟡 需实测最坏情况（断电）下的实际结果。
- Android `Directory.Data` 在卸载时删除；用户"清除数据"也会清；`allowBackup` 另见 2.4；**本地存档不是备份**，导出文件才是。
- 导出：`Filesystem.writeFile` 到 `Directory.Cache`（或 Data 下 export 临时目录）→ 生成 `file://` URI → `@capacitor/share` 的 `files: [uri]` 分享。官方 Share 文档说明 Android 默认只允许分享缓存目录中的文件（其他目录需配 `file_paths.xml`）。✅ 共享到其他应用属于用户主动行为，可能联网（如发给微信/网盘），不在应用网络访问内。
- 导入：优先用 WebView 的 `<input type="file" accept="application/json,...">` 让系统文件选择器返回文件（Capacitor 的 `BridgeWebChromeClient.onShowFileChooser` 支持，但需验证 Android 各版本与包可见性配置；🔴 需实测）；读取为文本→校验→写入新代。若不可靠，再评估第三方文件选择插件（需审计/批准）或提供"粘贴存档文本"兜底（剪贴板操作，不联网）。Stage 2 定案。
- 不要用 Filesystem 的 `downloadFile`/`uploadFile`（网络 API）；不要用 `Directory.Documents` 存存档。

**设置与数据分离**：音量、语言、上次打开槽位等小设置可放 Preferences；存档不依赖 Preferences。若设置丢失不影响存档；若用 Preferences 存"当前槽位指针"也仅作便利，加载时仍以实际文件校验结果为准。✅ 设计

---

## 4. 存档可靠性设计

### 4.1 存档信封与校验和

**推荐信封（示例；JSON 文本，UTF-8）：**

```json
{
  "magic": "CJW_SAVE",
  "formatVersion": 1,
  "schemaVersion": 1,
  "seq": 42,
  "savedAt": "2026-12-26T18:46:50.000Z",
  "appVersion": "0.1.0",
  "checksum": "crc32:7f3a2b1c",
  "payload": { "meta": {}, "calendar": {}, "player": {}, "classState": {}, "npc": {}, "flags": {}, "rng": {} }
}
```

- `magic` 用于识别文件；`formatVersion` 是信封结构版本；`schemaVersion` 是 `payload` 数据版本；二者分开，避免"信封改字段"与"游戏数据迁移"混淆。
- `seq` 是同一槽位内单调递增的代数，用于排序与选最新；**不依赖文件修改时间/设备时钟**（离线设备时钟可能被改）。`savedAt` 仅展示。
- `checksum` 对 `payload` 的规范化字符串计算。建议实现：`checksum = "crc32:" + crc32Hex(JSON.stringify(payload))`；读时 `JSON.parse` 后再 `JSON.stringify` 比较（同一 JS 引擎键序/数值序列化稳定；前提：存档只含 JSON 可表达数据）。若担心对象键序差异，可在写入时单独存 `payloadString` 或采用稳定序列化；本文选择前者简单方案，需在 Save-Core Spike 写单测锁定。🔴 具体要求测试
- CRC32 足以发现**意外损坏/截断**；不是防篡改。若需要更强完整性，可在不增加依赖的前提下用 Web Crypto/Node crypto 的 SHA-256；但单机防篡改不是目标，CRC32 更简单、同步、跨端一致。✅ 设计取舍
- `payload` 内禁止：Phaser 对象、函数、`Date` 对象、Map/Set、undefined、循环引用、base64 图片/音频；只允许 JSON 基础类型。用纯数据模型 + 单测保证。✅
- `appVersion` 用于诊断/展示，不用于迁移决策（迁移只看 `schemaVersion`）。

**SaveDataV1 最小字段（示意，实际字段由游戏设计负责）：**

```ts
export type SlotId = 'auto' | 'slot1' | 'slot2' | 'slot3';

export interface SaveDataV1 {
  meta: { createdAt: string; playtimeSec: number; playerName: string };
  calendar: {
    semester: 1 | 2; week: number; weekday: 1 | 2 | 3 | 4 | 5;
    phase: 'morning' | 'class' | 'break' | 'noon' | 'afternoon' | 'afterSchool';
  };
  player: { energy: number; mood: number; study: number; popularity: number };
  classState: { atmosphere: number; discipline: number; teacherTrust: number };
  npc: Record<string, { affinity: number; suspicion: number; flags: string[] }>;
  flags: Record<string, boolean | number | string>;
  rng: { seed: string; cursor: number }; // 读档后续跑需要
}
```

- 存档保存**权威状态**，不保存"表现层/动画/Phaser 场景状态"；读档后由核心状态重建场景。
- 随机数：必须保存 seed + cursor（或等价物），否则读档后结果不可复现，且容易在存档/读档后出现"重 roll"漏洞或体验不一致。✅ 建议
- 只存必要的长期数据；日志/剧情回顾用 ID 或摘要，避免存档无限膨胀。

### 4.2 写入协议：代数文件 + 临时文件（避免覆盖最后一份好档）

**目录与命名**：`saves/<slot>.<seq 12位补零>.json`，临时文件 `saves/<slot>.<seq 12位补零>.tmp`。每个槽保留最近 **3 代**（含最新）；即每槽最多 3 个有效 json + 临时文件。

**写入步骤（SaveRepository 统一实现）：**

1. 取得写锁（同一时间只允许一个写任务；自动存档合并/排队）；校验 `payload` 可序列化；生成 `seq = 当前该槽最大有效或尝试过的 seq + 1`（读目录取最大文件名数字即可，不看 mtime）。
2. 组装信封，计算 checksum；`text = JSON.stringify(envelope)`。
3. 写 `slot.<seq>.tmp`（Electron：`open` → `write` → `sync` → `close`；Android：`writeFile` UTF8，recursive 确保目录存在）。
4. （推荐）写后读回临时文件，重新校验 checksum/解析（成本小，可发现写坏/截断）。失败则删除临时文件，返回错误，**不动任何旧代**。
5. `rename tmp → slot.<seq>.json`（目标必须不存在；若存在则递增 seq 重试）。这一步是"提交点"。
6. 清理：只在该槽有效代数 > 3 时删除最旧代；删除失败只记录，下次再清。忽略并清理遗留 `.tmp`（不能确定完整性的 `.tmp` 不参与读取）。
7. 返回 `{seq, bytes}`；失败时保留旧代并向 UI 返回可读错误（磁盘满/权限/存储不可用）。

**崩溃窗口分析（断电/强杀/写入被中断）：**

| 中断时刻 | 磁盘状态 | 下次启动结果 |
|---|---|---|
| 写临时文件过程中 | 旧代完整；tmp 半截 | 旧代照常加载；tmp 被忽略/清理；**无数据丢失**（本次新存档未提交，符合预期） |
| 临时文件写完但未 rename | 旧代完整；tmp 完整但无提交 | 旧代照常；新存档视为未提交（可选用校验通过的 tmp 做恢复，不是必须） |
| rename 之后、清理前 | 新代完整、旧代仍在 | 加载最新有效代（新代）；**旧代仍可回滚** |
| 清理旧代过程中 | 至少最新 3 代中 1 个完整；多删文件无妨 | 加载最新有效代；孤儿文件忽略 |
| 断电导致最近写入未落盘（Android 无 fsync API） | 最新代可能损坏/缺失；前一代完整 | 回退前一代；**最多丢失最近一次未确认的自动存档**；fsync/读回校验在 Electron 降低概率 |

**读取/恢复顺序**：按槽位列出所有匹配文件（忽略 tmp/非法名）→ `seq` 从大到小 → 对每个文件：读文本 → `JSON.parse` → 信封结构与 magic/formatVersion → checksum → `schemaVersion` 门禁 → 迁移 → 最小字段校验 → 通过即返回并标记"从第 N 代/备份恢复"。若最新代损坏，继续尝试更早代；记录诊断信息但不自动删除损坏文件（保留给用户/开发分析或导出）。

> 不采用"直接覆盖 `slot.json`"：一旦覆盖中点断电，最后一份好档也没了。代数文件把"最后一份好档"变为不可变历史。也不依赖 "rename 覆盖已有目标" 的跨平台差异。

### 4.3 迁移函数链

**规则：**
- 版本号只增不减；`schemaVersion` 是整数；当前版本为 `CURRENT_SCHEMA_VERSION`。存档版本 > current：**拒绝加载**，提示"存档来自更新版本，请升级游戏，不要覆盖它"；存档版本 < current：按顺序执行 `migrations[v]`（v→v+1），直到 current。
- 迁移函数是纯函数（`unknown -> unknown`），只新增字段/转换字段/给默认值；**不依赖 I/O、时钟、随机数、网络**；不修改输入对象（返回新对象）以便测试与回退。
- 缺失的迁移函数（版本跳跃但无对应步骤）视为不兼容：拒绝加载并给出可操作提示，不猜测、不跳过。
- 读档时迁移只在内存中发生；**不要在加载后立即写回**。用户之后正常保存时，新代就是 current 版本；旧代仍保留到轮转。迁移前的原始代保留在最近 3 代内（跨大版本建议先导出备份）。✅
- 每次发布新版本必须为新增/改名字段提供迁移；用旧版真实存档做夹具；移除内容时迁移到安全默认值，不能让 `npc[id]` 缺失导致崩溃。
- 迁移失败：按"损坏"处理回退旧代；如果所有代都失败，进入恢复界面（新建/导入/查看诊断），不得无限重试或覆盖。

**夹具建议（Save-Core Spike 交付）**：v1 正常、v1→v2 迁移样例、缺少字段的 v1、超长字符串、数值边界、损坏 checksum、截断 JSON、未来版本（vCURRENT+1）。每个夹具配期望结果（成功/回退/拒绝）。🔴 具体夹具待做

### 4.4 自动存档、手动槽与备份轮转

- **1 个自动槽 `auto`**：主 "继续游戏" 读取它；每个游戏日结束时必定尝试写入；关键不可逆选择（如班长选举结果）后也写；写入去抖/串行化，不阻塞帧。
- **3 个手动槽 `slot1..3`**：玩家主动保存；显示摘要（日期/星期/玩家名/游玩时长/保存时间）；覆盖前确认；覆盖时旧代自动保留。
- 每槽保留最近 **3 代**（第 1 代当前 + 2 代历史）。自动槽的 3 代天然形成"最近 3 次自动存档"的轮转备份；手动槽的 3 代覆盖最近 3 次写入。总计最多 12 个文件。
- 为什么 3 个手动槽：足够区分"分支/备份/试验"（如选班长前、考试前、结局前），又不至于 UI 复杂；本地单机没有云槽；MVP 可先做 1 manual 再加到 3，但接口/布局应按 3 设计。🔴 建议值，非官方
- 额外"检查点"需求（如章节开始）可由自动槽在剧情节点写入，不额外开槽；如需长期里程碑，可让玩家手动存到空槽。MVP 不做无限槽。
- 备份轮转只在**新代成功提交**后执行；不要在失败时删旧档；不要把所有旧代交给用户误删；提供"从历史存档恢复"列表（按 seq/savedAt/校验结果），便于损坏恢复。
- 存档总量预算：12 文件 × 500 KB ≈ 6 MB（MVP 实际远小于此）；若系统备份被禁用（本文建议），Android 25 MB Auto Backup 配额不构成约束；即便允许，6 MB 也低于 25 MB，但不能因此默认开启云备份（与本地口径冲突）。

### 4.5 大小量级与性能预算

| 阶段 | 每槽预计 | 依据 |
|---|---|---|
| Stage 1–2 MVP | 约 20–100 KB | 纯数值/标志/少量 NPC 记录；20–40 个 NPC，每个几百字节；无图片/音频嵌入 |
| Stage 3 完整内容 | 约 200 KB–2 MB | NPC 与事件增多；建议历史仅存 ID/摘要；**硬上限 2 MB/槽**，超限时开发期告警并裁剪历史 |
| 全存档（4 槽 × 3 代） | 通常 < 10 MB | 远低于设备容量；Android Auto Backup 25 MB 上限（若启用）也不会是容量瓶颈，但隐私/本地性另论 |

性能建议：`JSON.stringify`/校验在 2 MB 内通常毫秒级；主要耗时在文件 I/O（Android 可几十到百毫秒级）。自动存档放到异步任务/下一帧后执行，避免与场景切换同帧；写入期间只写不读；UI 不显示"保存成功"直到提交成功；启动时按需加载自动槽，手动槽只读摘要（信封外层可放 `summary` 减少全读；若为简化可全读，4 槽 × 3 代仍很快）。🔴 具体数值在 Stage 2 实测

### 4.6 导出 / 导入（分享与备份）

- **格式**：导出文件就是存档信封 JSON，建议扩展名 `.cjwsave.json` 或 `.cjwsave`（内容仍为 UTF-8 JSON），文件名建议 `BanjiChao_<slot>_<YYYYMMDD-HHmmss>.cjwsave.json`（用 ASCII 主体避免跨设备乱码；显示标题可中文）。可加 `exported` 元信息（可选）。
- **Electron**：主进程 `dialog.showSaveDialog` / `showOpenDialog` + `fs` 拷贝/读取；默认目录 `app.getPath('documents')`；不联网。导出前先校验当前存档可读（或导出指定代）；导入先进入临时区校验，再写入目标槽新代；失败不动旧档。
- **Android**：导出到 `Directory.Cache`（Share 默认允许）或 Data 下临时文件→`Share` 分享；导入用系统文件选择器（`<input type=file>`，需实测）或第三方选择器（需批准）。若分享/选择器不可靠，可提供"复制/粘贴存档文本"作为兜底（便于文件分享场景）。
- **校验**：导入时校验 size 上限、magic、formatVersion、checksum、schemaVersion（高版本拒绝、低版本迁移）、结构；确认写入目标槽；覆盖需确认；保留旧代为备份。
- **跨端**：**不要求互通**，MVP 只保证同端导出→同端导入；由于格式平台无关，跨端导入大概率可用，但仅作 best-effort，不纳入验收（除非主 Agent 另行决定）。`seq` 在导入时重新生成，避免与目标槽冲突。任何平台特有字段不进 `payload`。
- 导出文件不加密、不压缩（可选压缩但需跨端一致）；单机不防修改；导出前提示"此文件包含完整存档，可被编辑"。

### 4.7 防篡改/防作弊非目标

- 不加密存档、不做签名绑定设备/账号、不做服务端校验、不做反调试/反修改；玩家可自行编辑导出文件。
- CRC32 只用于发现意外损坏/截断；修改者重算 CRC 即可通过，故**不要**把它宣传为防作弊或安全机制。
- 如果导入的存档字段不合法/缺字段，按校验失败处理；这是健壮性校验，不是反作弊。
- 单机体验中作弊不影响他人；存档损坏/误删的用户支持比防作弊更重要。

### 4.8 TypeScript 接口草图（少量；非完整实现）

```ts
// ---------- 共享核心 ----------
export type SlotId = 'auto' | 'slot1' | 'slot2' | 'slot3'

export interface SaveEnvelope<TPayload = SaveDataV1> {
  magic: 'CJW_SAVE'
  formatVersion: 1
  schemaVersion: number        // payload 数据版本；与 formatVersion 分开
  seq: number                  // 同一槽位单调递增；用于文件名与恢复顺序
  savedAt: string              // ISO；仅展示
  appVersion: string
  checksum: string             // 'crc32:' + hex(JSON.stringify(payload))
  payload: TPayload
}

export interface SlotSummary {
  slot: SlotId
  seq: number
  savedAt: string
  schemaVersion: number
  playtimeSec: number
  playerName: string
  bytes: number
  validGenerations: number
}

export interface LoadResult {
  data: SaveDataV1
  seq: number
  recoveredFrom: 'newest' | 'previous' | 'backup'
  migratedFrom?: number
}

export interface SaveRepository {
  listSlots(): Promise<SlotSummary[]>
  loadLatest(slot: SlotId): Promise<LoadResult | null> // 无有效代返回 null
  save(slot: SlotId, data: SaveDataV1): Promise<{ seq: number; bytes: number }>
  deleteSlot(slot: SlotId): Promise<void>
  exportSlot(slot: SlotId): Promise<string>               // 返回信封文本
  importSave(text: string, target: SlotId): Promise<SlotSummary>
}

export type Migration = (data: unknown) => unknown
export const MIGRATIONS: Record<number, Migration> = {
  // key = 旧版本；函数返回 v+1 版本
  // 1: (v1) => ({ ...(v1 as any), newField: defaultValue }),
}

// ---------- 平台适配层（SaveRepository 只依赖它） ----------
export interface SaveStorageAdapter {
  readonly platform: 'electron' | 'android' | 'memory'
  /** 列出 saves 目录下文件名（不含目录）；返回 [] 表示尚未创建 */
  listFiles(): Promise<string[]>
  /** 不存在返回 null */
  readText(fileName: string): Promise<string | null>
  /** 写入 fileName（通常为 .tmp）；不得覆盖或应保证调用方不依赖覆盖语义 */
  writeText(fileName: string, text: string): Promise<void>
  /** 同一目录内把 from 改名/移动到不存在的 to */
  rename(from: string, to: string): Promise<void>
  remove(fileName: string): Promise<void>
  /** 返回字节数；不存在返回 null（用于 stat/大小检查） */
  size(fileName: string): Promise<number | null>
}
```

- `SaveRepository` 由独立模块实现，可注入 `SaveStorageAdapter`、时钟、日志；单测用 `MemoryAdapter`（可模拟每一步抛错/断电）。
- 适配器只接受核心构造的合法文件名；平台层内部校验；`importSave` 的源文本来自文件/剪贴板，**不**把其文件名交给适配器。
- 文件名规则：`<slot>.<seq 12位>.json` / `.tmp`；`listFiles` 后由仓库解析，非法名忽略并记录。

**Electron preload 暴露面（示意）：**

```ts
contextBridge.exposeInMainWorld('saveBridge', {
  list: () => ipcRenderer.invoke('saves:list'),
  read: (name: string) => ipcRenderer.invoke('saves:read', name),
  write: (name: string, text: string) => ipcRenderer.invoke('saves:write', name, text),
  rename: (from: string, to: string) => ipcRenderer.invoke('saves:rename', from, to),
  remove: (name: string) => ipcRenderer.invoke('saves:remove', name),
  export: (name: string) => ipcRenderer.invoke('saves:export', name),
  import: () => ipcRenderer.invoke('saves:import'),
})
```

主进程校验 `event.senderFrame`/窗口来源（Electron 安全教程第 17 条），只接受 `saves` 目录下的合法槽位名。

### 4.9 Android 适配器映射（示意）

| SaveStorageAdapter | Capacitor Filesystem |
|---|---|
| `listFiles()` | `readdir({ directory: Directory.Data, path: 'saves' })` |
| `readText(name)` | `readFile({ path: 'saves/' + name, directory: Directory.Data, encoding: Encoding.UTF8 })`；ENOENT 返回 null |
| `writeText(name, text)` | `writeFile({ path, data: text, directory: Directory.Data, encoding: Encoding.UTF8, recursive: true })`（顺序写） |
| `rename(from, to)` | `rename({ from: 'saves/'+from, to: 'saves/'+to, directory: Directory.Data, toDirectory: Directory.Data })` |
| `remove(name)` | `deleteFile({ path, directory: Directory.Data })` |
| `size(name)` | `stat({ path, directory: Directory.Data })` 取 size；ENOENT 返回 null |

说明：Android 侧的文件名 `saves/<slot>.<seq>.json` 均为新目标，`rename` 不需要覆盖已有文件；如果插件/系统在异常情况下已存在目标，核心改为递增 seq 重试。🟡 需在目标 Capacitor/Filesystem 版本上做行为测试。

---

## 5. "完全离线 + 本地存档"带来的产品/技术限制清单

**产品层面（应提前写进需求/说明，避免后期反复）：**

1. **无云同步、无跨设备续玩、无跨端存档互通**（按约束不要求）；换设备/重装只能靠导出的存档文件；Windows 与 Android 各存各的。
2. **无排行榜、无在线对战/好友/分享战绩、无服务端活动、无赛季运营**；所有比较/成就/结算在本地完成且不可信（单机本来也不需要）。
3. **无在线更新/热修复**：每次修复或内容更新都要重新分发安装包/APK；用户需手动安装新版本；无法远程回滚/灰度；`schemaVersion` 只能向前迁移，**旧版本读不了新版本存档**，需在发布说明提醒并保留导出备份。Windows 未签名/未上架时可能有 SmartScreen 提示；Android 需允许"未知来源"安装，朋友间分享 APK 可行但更新需再安装。
4. **无在线 AI/在线生成**：若设计中有"智能"角色/动态剧情，只能本地规则/脚本/状态机，或打包本地模型；在线 API 一律不可用（且属于被禁止的联网功能）。**边界声明**：本方向不提出任何联网建议。
   - 官方 Capacitor 有实验性 `@capacitor/local-llm`：iOS 依赖 Apple Intelligence（特定设备/系统）、Android 用 Gemini Nano 且**模型由 Google Play 服务下载、不随 APK 打包**、仅部分设备支持；文档标注 experimental、无支持。因此它**不能作为离线可用的核心依赖**，也不能保证用户设备具备；MVP 不应采用。若未来评估本地 LLM，需另立项目评估包体/性能/硬件覆盖/模型来源与许可。✅ 官方文档；🟡 具体机型未测
5. **无账号、无云备份、无客服远程诊断**：用户丢设备/清除数据/卸载即丢档（除非导出）；问题反馈只能靠用户手动提供截图/导出的本地日志；无法远程统计崩溃率，只能本地实验/内测收集。
6. **无在线广告/内购/订阅**：商业化不能依赖网络广告/商店内购服务；安装包分享适合一次性买断/免费分发，具体商业模式不在本方向。无广告 ID/隐私追踪可作卖点。
7. **时间与随机性**：无服务器时间；日历/每日重置只能信设备时钟（可被改）；单机无需防作弊，但要做"时钟回拨"的健壮性（比如不因系统时间变化破坏存档/奖励）。读档可复现依赖存档内 RNG 状态。
8. **安装与分发**：完全离线安装可行（EXE/APK 文件）；但 Android 的安装来源限制、Windows SmartScreen/杀软误报、签名与升级体验会直接影响"方便分享"；需在安装说明中给出步骤。离线不等于免签名/免安全提示。
9. **平台/系统外部行为**：Android Auto Backup、系统 WebView 更新、Play 服务、Windows 更新/备份等非应用可控；产品文案只能承诺"应用运行不需要网络/不主动联网"（以验收证据为准），不能承诺"设备永不联网"。
10. **体积**：所有内容随包（无懒加载下载）；音频/图片/字体需压缩与预算管理；若未来加本地模型，包体与低端设备门槛会显著上升。

**技术层面：**

- 存档格式是**长期契约**：每次发版都要保留迁移链与旧版夹具；删字段、改类型、改 ID 都要迁移。
- 没有云端做"最后一份好档"的兜底；本地多代 + 导出是唯一恢复路径；用户教育（"重要进度请导出"）必须进入 UI（如退出/覆盖提示、备份提醒）。
- Android "清除数据/卸载"会清空所有存档与设置；Auto Backup 若启用又会把数据送云——两个方向都要按产品口径取舍并在文档写清。
- Windows 的 `userData` 位于 `%APPDATA%`（Roaming），在部分企业漫游配置中可能被系统同步；这不是应用联网，但与"只在本机"严格口径有出入；可选把 userData 指到 `LocalAppData`（需 Electron 负责人评估，`app.setPath` 必须在 ready 前；同时影响 Chromium 会话数据位置）。🟡 需实测
- 无远程配置 → 数值平衡/内容错误只能靠发版修复；QA 成本前移。
- 无法从服务端强制下线/撤销；旧版本会长期存在，存档迁移与兼容必须保守。

---

## 6. MVP 阶段划分与验收标准（离线/存档视角）

> 以下为从本方向提出的建议；主 Agent 可与其他方向（引擎/Electron/Capacitor）合并调整。**Stage 0 不实施任何阶段。**

### Stage 1 — 最小垂直切片（Web 核心，先不封装）

**目标**：用最短路径证明"玩法循环 + 本地资源 + 数据契约"成立，同时让存档接口先于内容冻结。

**范围（最小）：**
- Vite + TypeScript + Phaser 单场景或少量场景：展示教室/校园一屏；一个游戏日 3 个阶段（如 早读 → 上课 → 放学）；1 次关键抉择（≥2 个选项，影响 ≥1 个数值或 NPC 好感）；结束日结算；可重复开始下一天。总游玩 5–10 分钟。
- 资源：1 个本地字体、3–5 张图片/图集、1 段 BGM + 1 个音效（全部本地）；无远程素材、无外部字体。
- 数据：引入 `SaveDataV1`、`SaveEnvelope`、`SaveStorageAdapter`、`SaveRepository` 的**最小骨架**与 `MemoryAdapter`；存档核心纯逻辑单测；**Stage 1 不承诺重启后保留**（浏览器预览可刷新丢进度，明确写清）。
- 离线：生产构建后本地预览；CSP（可先对 Vite 发布产物验证）；无远程请求。
- 明确不做：Electron/Capacitor 原生壳、原生文件存档、导出导入、账号/网络/AI、内容量扩展。

**验收标准（全部可验证）：**
1. 从干净仓库按文档命令完成依赖安装与 `npm run build`，生成 `dist/`；将 `dist` 用本地静态服务器运行（不依赖任何远程服务）能进入游戏；无控制台报错/未处理 Promise 拒绝。
2. 断网状态下可完成"新游戏 → 至少 3 个阶段 → 1 次抉择 → 结算 → 进入下一天"完整循环；用时 5–10 分钟；刷新页面后丢进度这一限制在 README/UI 中明确标示（不属于 Stage 1 缺陷）。
3. 发布预览的 DevTools Network：整局无任何外部请求；`dist` 中无外部 `<script>`/`<link>`/CSS `@import`/字体 URL；所有图片/音频/字体均为包内文件；CSP 无违规（或已记录的、与设计有关的例外，如 Phaser blob 图片，已放行）。
4. 存档契约：`SaveDataV1` 编解码往返后与输入深度相等（含 `rng`）；`checksum` 计算/验证有单测；v1 夹具、缺字段夹具、损坏 JSON/错误 checksum 夹具、未来版本夹具全部有断言；`MemoryAdapter` 满足 SaveRepository 接口（保存/读取/旧代回退在内存中可演示）。
5. 状态边界：Phaser 场景/精灵/音频对象不出现在 SaveData 中；核心状态可由纯函数从 SaveData 重建；单测不启动 Phaser 即可运行。
6. 资源与许可清单：字体/图片/音频来源与许可记录；构建产物大小（JS gzip、总资源）记录为基线；首屏（本地）在参考设备/浏览器上无长时间白屏（给出测量值）。
7. 文档：Stage 1 范围/非目标、运行方式、存档契约（与本文一致的字段与命名）、已知限制（刷新丢档、WebView 未测）写入 `docs/`；后续 Stage 2 接口不变更设计（字段可增加但须迁移）。
8. 不引入网络/分析/广告/远程配置/热更新/在线 AI 依赖；package.json 审计通过。

### Stage 2 — 存档 + 双端封装

**目标**：同一核心在 Windows Electron 与 Android Capacitor 上离线运行；真正落盘存档、可恢复、可导出导入，并留下离线证据。

**范围：**
- Electron 壳：生产用自定义协议加载 `dist`（推荐）或经论证的 file:// 方案；无 dev server；离线加固（2.6）；preload/IPC 存档；`userData/saves`；导出/导入对话框。
- Android 壳：`webDir` 同步；无 `server.url`；CSP；存储用 Filesystem `Directory.Data`；Manifest 修改（`allowBackup`/规则、`INTERNET` 移除试验）；最小插件；Share 导出、文件选择器导入；Auto Backup 验证。
- SaveRepository 完整实现：代数文件、checksum、3 代轮转、1 自动 + 3 手动、迁移链（至少 v1→v2 一个真实迁移）、损坏恢复、导出/导入；各平台适配器；错误 UI。
- 离线验收全流程（2.8）与证据归档。

**验收标准：**
1. Windows 发布安装包在断网干净测试机安装、启动、完整游玩、存档、退出、重开继续；无登录/网络提示；Android 签名发布 APK 在断网设备安装、运行、强退、重开；不依赖开发机或局域网。
2. 离线证据：Electron `netlog` 全流程无外部 URL_REQUEST（仅本地协议/本地资源）；防火墙出站阻止该 exe 后功能正常；Android 若移除 `INTERNET`，最终 APK 权限中无该权限且全流程通过；若保留，抓包/PCAPdroid 证明无应用外联，并记录原因。Android 飞行模式 + Wi-Fi 关闭通过。
3. 存档基础：自动槽在 3 个日结束后可读；3 个手动槽各自可存/读/覆盖，覆盖前有确认；摘要正确；重启后保留（Electron/Android 各自）。
4. 可靠性：对自动槽进行 ≥20 次随机时刻强杀（含写入过程中）；每次重启后至少恢复到最近一次**成功提交**的存档；不得出现无存档/校验失败/损坏被当正常加载。人为截断/改字节最新代：能自动回退到前一代；三代全坏：出现恢复界面（新建/导入/诊断），不崩溃、不覆盖原文件。测试结果记录。
5. 迁移：旧版（至少 v1）夹具在 v2 代码中成功迁移并保存为新版；未知更新版本被拒绝且原文件未被改动；迁移失败可回退；迁移相关单测全绿。
6. 导出/导入：两端各自可导出到文件、删除后从文件导入（含导入到空槽/覆盖已确认）；导入坏文件（截断、错误 magic、错误 checksum、未来版本、超大）被拒绝且不破坏现有存档；文件名/路径安全（无路径穿越）。
7. Android 数据边界：清除应用数据/卸载后存档消失（记录）；Auto Backup 被关闭/规则排除，云备份与（严格口径下）设备迁移验证；导出文件保留；重新安装后无云端恢复（除非产品明确开启）。Windows 卸载/重装后 userData 行为记录（取决于安装器）。
8. 体积/性能：单槽 < 500 KB；自动存档提交 < 200 ms（参考设备/机器，实测记录）；读档 < 500 ms；自动存档不造成明显掉帧（帧时间监控/主观验证）；启动时间记录。
9. 安全/完整性：CSP 在 Electron 响应头与 Android meta 中生效，游玩全程无 CSP 违规；Electron `contextIsolation`/`sandbox`/无 `nodeIntegration`；IPC 仅白名单、校验来源与路径；Android 发布包不可调试/无 WebView 远程调试；无外部导航/新窗口；无裁剪后远程 URL。
10. 无远程更新/配置/遥测/广告/在线 AI 依赖；无 `app-update.yml`；无 Capacitor live reload 配置；合并 Manifest 权限审计记录在案。
11. 测试与文档：存储核心单测（模拟崩溃/损坏/迁移/轮转/导入导出）在离线环境可跑；双端手工验收清单与结果归档（版本、哈希、设备、日期）；已知限制（清除数据丢失、无云、无跨端）写入用户可见说明。
12. 与 Stage 1 的存档字段/信封向后兼容：Stage 1 夹具仍能加载（必要时迁移）。如接口有变更，文档记录原因与迁移路径。

### Stage 3 — 内容规模化与发布固化

**目标**：在可靠底座上扩内容并固化发布/兼容/性能门槛。

**范围：** 完整学期/学年内容、更多 NPC/事件/结局；内容规模下的存档字段与迁移；UI 完善（槽位管理、导出/导入入口、备份恢复）；打包签名与分发；稳定性/性能打磨；发布检查单。

**验收标准：**
1. 至少完整一个学期（或主 Agent 定义的内容量）可从头玩到尾，含自动/手动存档、退出/重开、跨版本迁移；结局后可继续/返回主菜单而不丢档。
2. 存档稳定性：完整流程中每槽 < 2 MB（或实测确认的预算）；连续 50 次自动存档无泄漏/降速；30 分钟连续游玩无崩溃；读档/自动存档耗时满足 Stage 2 预算；低端参考设备帧率/内存记录在案。
3. 迁移链从 Stage 2 的真实存档（以及 Stage 1 夹具）成功；每条历史版本都有夹具测试；旧版本无法读新档的限制在发布说明中说明。
4. 离线复验：Stage 2 的 netlog/权限/抓包证据在最终发布包上重跑通过；无任何网络依赖回归；Auto Backup/权限配置保持。
5. 数据丢失边界：清除数据/卸载/设备丢失的用户提示与导出引导就位；重要覆盖/删除有二次确认；恢复 UI 可用。
6. 发布包：Windows 与 Android 各产出可分发文件，离线安装步骤验证；签名/更新策略（手动）文档化；无需账号/商店即可安装；包体在预算内。
7. 所有新增依赖/插件经过离线审计；无 analytics/ads/remote config/updater/AI API；追踪所有平台的权限与 Manifest。
8. 测试成本可控：核心单测 + 每轮双端冒烟 + 至少一台真实 Android 设备；验收记录归档、可复跑。

---

## 7. 风险清单与缓解

> ★ = 本方向 Top 风险。可能性/影响为预判（🟡），需实测修正。

| # | 风险 | 影响 | 可能性 | 缓解 | 验证/阶段 |
|---|---|---|---|---|---|
| ★1 | **离线泄漏**：Electron 拼写词典/CDN、DoH、组件更新/后台网络、WPAD；Capacitor 遗留 `server.url`；插件或依赖引入联网 | 违背"完全离线"卖点；隐私与信任受损；可能在断网时产生报错重试 | 中高 | 按 2.3/2.4 加固；禁用 spellcheck、DoH off、proxy direct、后台开关、请求白名单；无 updater/telemetry；发布配置审计；每版 netlog + 断网 + 权限验证 | Stage 2 每轮；升级 Electron/Capacitor 后必测 |
| ★2 | **存档损坏/强杀丢失**：写入中断、Windows 杀软锁文件、Android 无 fsync、磁盘满 | 玩家丢进度、口碑受损 | 中 | 代数文件 + tmp + rename + 3 代轮转 + checksum + 自动回退 + 读回校验；Electron fsync；崩溃注入测试；错误可见 | Stage 2 可靠性验收 |
| ★3 | **Android Auto Backup / INTERNET 权限**：模板默认允许云备份；移除 INTERNET 失败或遗漏插件权限 | 存档上传 Google Drive 违背本地口径；或移除后功能受损 | 中高（默认即有问题） | `allowBackup=false` + dataExtractionRules 排除；`aapt`/`bmgr` 验证；INTERNET 做移除 A/B 试验；合并 Manifest 审计；产品口径确认 | Stage 2 |
| ★4 | **Android WebView 差异与性能**：旧 WebView、Canvas/WebGL、音频解锁、字体渲染、低端机卡顿；Auto Backup/清除数据造成丢档 | 页面异常、性能不达标、玩家丢档 | 中高 | 明确最低 WebView/Android 版本；性能基线；Canvas 回退预案；2 台设备矩阵；每轮冒烟；用户导出引导 | Stage 2–3 |
| ★5 | **构建/签名环境缺失**：Android SDK/JDK/Gradle 下载、Windows 签名证书、keystore 丢失 | Stage 2 延期；无法升级；用户安装受阻 | 高 | Stage 0 只检查不安装；Stage 1 仅 Web；尽早列出工具链版本；固定 Gradle/依赖版本；keystore 尽早生成并安全备份；把离线构建依赖缓存纳入计划 | 主 Agent/封装负责人；Stage 2 前 |
| 6 | **CSP 与 Phaser/file:// 冲突**：XHR/CORS、blob 图片、eval、inline 样式；CSP 过严导致资源不显示 | Stage 1 返工；被迫放宽安全策略 | 中 | 尽早用发布构建验证 CSP；允许 `connect-src 'self'`、`img-src blob:`；Electron 自定义协议；不预设 unsafe-eval；记录最小必要放行 | Stage 1 末 / Stage 2 |
| 7 | **迁移缺陷/版本不兼容**：删改字段、内容 ID 变化、未来版本无法降级 | 旧档无法加载或数据错乱 | 中 | 迁移链 + 夹具 + 版本门禁 + 不自动写回 + 保留旧代；发版前真实旧档回归；显式"旧版不读新档"提示 | Stage 2–3 每版 |
| 8 | **包体超预算**：Electron 本身体积大；音频/图片多；若引入本地模型更大 | 下载/分享不便、低端设备存储压力 | 中 | 资源压缩/预算；不打包本地 LLM；Electron 精简语言包/删除未用资源；APK 资产审计；Stage 1 起记录体积 | Stage 1 基线、Stage 3 门槛 |
| 9 | **测试成本高**：双端 + 离线 + 损坏注入 + 设备矩阵 | 遗漏回归、发布延期 | 中 | 核心纯 TS 单测；假适配器故障注入；设备冒烟清单；每轮只跑关键项；证据模板；自动化静态审计 | 全阶段 |
| 10 | **导出/导入在 Android 不可靠**：文件选择器/包可见性/Share 缓存策略 | 分享/备份功能失效或体验差 | 中 | Stage 2 实测 `<input type=file>` 与 Share；准备"粘贴存档文本"兜底；导出用 Cache（Share 文档支持）；失败提示明确 | Stage 2 |
| 11 | **Windows userData 被系统/备份工具同步**：Roaming 配置、OneDrive、漫游用户 | "只在本机"严格口径被打破；但非应用联网 | 低中 | 文档说明 + 可选 `app.setPath('userData', LocalAppData)`；不影响存档功能；不要宣称应用防云备份 | Stage 2 文档 |
| 12 | **误用 localStorage/Preferences**：为了省事把整份存档放进去 | 被系统回收/性能差/丢档 | 低（有设计约束） | 代码审查/静态禁用；核心只依赖适配器；评审检查 | Stage 1 起 |
| 13 | **供应链/插件引入网络**：第三方文件选择器/热更新/统计 SDK；plugin 更新引入 INTERNET | 破坏离线承诺、增大包体与隐私面 | 中 | 最小插件；新增依赖审查（网络 API/权限）；锁版本；合并 Manifest 审计；permission diff | 全阶段 |
| 14 | **Android 清除数据/卸载导致不可恢复**：无云、无 D2D（若排除）；用户误操作 | 玩家进度永久丢失 | 中 | UI 警示与导出入口；覆盖/删除确认；首次退出时提醒备份；帮助文档；恢复界面 | Stage 2–3 |
| 15 | **OS/设备层联网不可控**（Play 服务、WebView 更新、SmartScreen、Windows Update 等） | 用户误解"完全离线"承诺；信任问题 | 中（无法消除） | 明确声明边界；验收只承诺应用层；移除 INTERNET 权限降低 Android 应用进程外联；不修改系统 | 全阶段/文案 |

---

## 8. 下一步建议的单个最小任务

**任务名：Save-Core v1 可靠存档内核 Spike（纯 TypeScript，不接 Phaser / Electron / Capacitor）**

**内容：**
- 新增独立模块（建议路径后续由主 Agent 定，如 `src/core/save/`），实现第 4.8 节的 `SaveEnvelope`、`SlotId`、`SaveDataV1`（最小字段）、`SaveStorageAdapter`、`SaveRepository` 纯逻辑；包含 CRC32、信封校验、`schemaVersion` 门禁、迁移函数表（至少一个 v1→v2 虚拟迁移）、代数文件名/临时文件提交/3 代轮转/从旧代恢复/导出导入文本。
- 提供 `MemoryAdapter`（可配置在写临时文件、rename、删除各步骤抛错或模拟丢弃）与测试用 `NodeFsAdapter`（仅测试；不用于正式 Electron 集成）；提交 5–8 个 JSON 夹具（v1 正常、旧版、缺字段、损坏 checksum、截断 JSON、未来版本、超大 payload）。
- 不引入任何运行时网络依赖或 UI；不改动现有游戏代码；不安装 Electron/Capacitor 依赖。

**完成标准：**
1. `npm test`（或项目既定测试命令）在**离线**环境通过；覆盖：checksum 正确/错误、JSON 截断、格式/magic 错误、schema 迁移链成功与缺失、未来版本拒绝、代数递增、保留 3 代、旧代回退、临时文件忽略/清理、导入导出往返、路径/文件名注入拒绝。
2. 崩溃注入测试证明：在写入任一阶段（写 tmp 中、tmp 完成未 rename、rename 后清理前、清理中）中断后，重启加载都能得到"最近一份完整存档"且不会同时丢失新旧两代；至少 100 次随机序列 + 每次步骤故障注入。
3. 性能测试：500 KB payload 下 `serialize+checksum` 与读回校验的时间记录；无同步阻塞式 API（除纯 CPU 的序列化/校验，接口仍为 async）。
4. 接口文档/ADR（一页）：字段、文件名、恢复优先级、迁移规则、为何不用 rename 覆盖已有文件；评审通过；后续 Stage 1/2 直接使用该契约。
5. 无新增运行时依赖（测试依赖除外），不联网、不启动 Electron/Capacitor，不改系统配置。

**为什么是这一个**：它是本方向技术风险最高、又最不依赖 Android/Electron 构建环境的部分；用纯 TS 先证明"永不覆盖最后一份好档 + 可迁移 + 可恢复"，能让 Stage 1 的存档数据模型一次定型，并在 Stage 2 只替换适配器。

---

## 9. 需主 Agent / 用户确认的事项（建议不超过 1 个问题）

1. **最需要确认（产品口径）**：是否接受**彻底关闭 Android 系统自动备份/迁移**（`allowBackup=false` + 排除 cloud-backup/device-transfer），以严格满足"存档只在本设备本地"？
   - 建议：接受，并在游戏内提供显眼的手动"导出存档"作为备份；否则若保留 Auto Backup，必须把"系统会把应用数据上传到用户 Google Drive"写入隐私/产品说明，且"只在本机"表述要收敛。
2. 手动槽位数：建议 1 自动 + 3 手动、每槽 3 代；如内容团队认为槽位过多，可降到 1 自动 + 2 手动，但接口按 3 预留。
3. 跨端导入是否作为 MVP 承诺：建议不承诺（best-effort），只保证同端；与"双端存档不要求互通"一致。
4. 技术对齐项（非用户问题）：Electron 自定义协议（建议采用，避免 file:// 的 Phaser XHR/CSP 问题）；Android 是否移除 `INTERNET` 权限（先试验再定）；最终包名/显示名/是否用 Preferences。

---

## 10. 官方来源与核查日期

> 全部链接核查日期：**2026-12-26**（Asia/Hong_Kong）。文档可能随后更新；发版前按锁定版本回查。

### Capacitor / Android

| 来源 | 链接 | 本文用途 |
|---|---|---|
| Capacitor — Data Storage in Capacitor | https://capacitorjs.com/docs/guides/storage | localStorage/IndexedDB 临时性、回收；Preferences 轻量；存储选型 |
| Capacitor — Preferences API | https://capacitorjs.com/docs/apis/preferences | UserDefaults/SharedPreferences；卸载清除；非数据库 |
| Capacitor — Filesystem API | https://capacitorjs.com/docs/apis/filesystem | API 总览、权限、Directory 语义 |
| Capacitor Filesystem README（官方仓库） | https://github.com/ionic-team/capacitor-filesystem/blob/main/README.md | `Directory.Data` 定义、卸载删除、`rename` 等 API |
| Capacitor — Configuration | https://capacitorjs.com/docs/config | `server.hostname` 默认 localhost、`androidScheme` 默认 https、`server.url` 不用于生产、`cleartext`、`allowNavigation`、`webContentsDebuggingEnabled`、`loggingBehavior` |
| Capacitor — Live Reload | https://capacitorjs.com/docs/guides/live-reload | 开发期 `server.url`；Android 17 本地网络权限 |
| Capacitor — Development Workflow | https://capacitorjs.com/docs/basics/workflow | `npx cap sync` 将 web bundle 复制进原生工程 |
| Capacitor — Security | https://capacitorjs.com/docs/guides/security | CSP meta 建议 |
| Capacitor — Deploying and Updating | https://capacitorjs.com/docs/guides/deploying-updates | Appflow Live Deploy 为商业/独立能力，不默认包含 |
| Capacitor CLI — Telemetry | https://capacitorjs.com/docs/cli/telemetry | 构建机遥测、opt-out |
| Capacitor — Share API | https://capacitorjs.com/docs/apis/share | Android 默认仅分享缓存目录文件；`files` 参数 |
| Capacitor — Local LLM（experimental） | https://capacitorjs.com/docs/apis/local-llm | 本地 LLM 的硬件/系统限制、Android 模型需 Play 服务下载（AI 边界） |
| Capacitor Android template Manifest | https://github.com/ionic-team/capacitor/blob/main/android-template/app/src/main/AndroidManifest.xml | 默认 `INTERNET` 权限、`allowBackup="true"` |
| Capacitor Android template variables.gradle | https://github.com/ionic-team/capacitor/blob/main/android-template/variables.gradle | 模板 minSdk 26 / targetSdk 37（2026-12-26） |
| Capacitor Android local server 源码 | https://github.com/ionic-team/capacitor/blob/main/android/capacitor/src/main/java/com/getcapacitor/WebViewLocalServer.java | 通过 `shouldInterceptRequest` 从包内提供本地资源 |
| Android — Auto Backup | https://developer.android.com/guide/topics/data/autobackup | 自动上传 Google Drive、25 MB、`allowBackup` 默认 true、D2D/Android 12+ 规则、包含 SharedPreferences/internal files |

### Electron / Chromium / Vite / Node

| 来源 | 链接 | 本文用途 |
|---|---|---|
| Electron — app（getPath / configureHostResolver） | https://www.electronjs.org/docs/latest/api/app | userData 位置；DoH 默认 `automatic`；`secureDnsMode` |
| Electron — session | https://www.electronjs.org/docs/latest/api/session | 拼写检查器词典下载（默认 Chromium CDN）、setSpellCheckerEnabled、权限处理器、setProxy |
| Electron — WebPreferences | https://www.electronjs.org/docs/latest/api/structures/web-preferences | `spellcheck` 默认 true 等 |
| Electron — crashReporter | https://www.electronjs.org/docs/latest/api/crash-reporter | 仅显式 `start()`；`uploadToServer` 默认 true |
| Electron — Crash Reporting 教程 | https://www.electronjs.org/docs/latest/tutorial/crash-reporting | `crashReporter.start()` 才启动 Crashpad |
| Electron — autoUpdater | https://www.electronjs.org/docs/latest/api/auto-updater | 自动更新需应用使用；平台说明 |
| Electron — netLog | https://www.electronjs.org/docs/latest/api/net-log | 网络日志取证（`startLogging` / `--log-net-log`） |
| Electron — Security | https://www.electronjs.org/docs/latest/tutorial/security | CSP、上下文隔离、沙箱、导航/新窗口限制、避免 `file://` 用自定义协议、IPC 校验 |
| Electron — protocol | https://www.electronjs.org/docs/latest/api/protocol | `protocol.handle`、`registerSchemesAsPrivileged` |
| Electron — Command Line Switches | https://www.electronjs.org/docs/latest/api/command-line-switches | `--log-net-log` |
| Electron — ProxyConfig | https://www.electronjs.org/docs/latest/api/structures/proxy-config | `direct` / `system` / `auto_detect`（WPAD）语义 |
| Chromium — chrome_switches.h | https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/common/chrome_switches.h | `disable-background-networking`、`disable-component-update`、`disable-domain-reliability`、`no-pings` 开关定义 |
| Chromium — API Keys | https://www.chromium.org/developers/how-tos/api-keys/ | 安全浏览等 Google API 需要 key（辅助判断 Electron 不集成） |
| Electron issue #4440 | https://github.com/electron/electron/issues/4440 | 维护者表态不集成 Safe Browsing |
| Vite — Build（相对 base） | https://vite.dev/guide/build.html | `base: './'` / `''` 相对 base |
| Node.js — fs（filehandle.sync） | https://nodejs.org/api/fs.html#filehandlesync | fsync：请求将数据刷入存储设备（实现依赖 OS） |

> 说明：ngrok/在线 netlog 查看器、第三方 PCAPdroid、社区证据（Phaser/XHR、Electron 组件更新、spellcheck 时序等）不属于上表官方来源，已在正文以 🔴 标注；若需引为决策依据，应在 Stage 2 实测。

---

### 附：本报告明确的"未做/未验证"清单

- 未执行任何项目构建、未运行 Electron/Capacitor、未抓包、未实测 Android 设备；上表"✅"仅表示官方材料已核查，不代表本项目实测通过。
- Electron 在目标版本上是否真的零外联、拼写检查器禁用效果与时机、组件更新/ WPAD / Safe Browsing 的实际请求：**未验证**。
- Android 移除 `INTERNET` 后的完整功能（Filesystem/Share/文件选择器/WebView 本地服务）：**未验证**。
- Android Auto Backup 排除规则在目标 targetSdk（模板 37）与厂商设备上的实际效果：**未验证**。
- Capacitor Filesystem `rename`/写入在断电、存储满、应用被强杀下的行为与原子性：**未验证**。
- CSP 现行建议与 Phaser 目标版本的真实兼容性（是否需要 `unsafe-eval`、`blob:` 图片、内联样式）：**未验证**。
- 导出/导入用 `<input type=file>` 与 Share 在目标 Android 版本的可靠性：**未验证**。
- 存档实际大小、自动存档耗时、低端设备性能：**未验证**（仅有量级估算）。
- 本地 LLM 仅根据官方文档判断不适合作离线核心依赖；未做机型实测。
