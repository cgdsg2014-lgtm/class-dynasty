# Android 封装方向研究：Capacitor

> 项目：班级王朝（Stage 0 技术预研）  
> 方向：Android APK 封装（Capacitor）——不研究 Phaser 核心与 Windows/Electron  
> 核查日期：**2026-12-26**（Asia/Hong_Kong）  
> 状态：**研究完成**；本次**未安装任何软件/SDK、未执行 `npm install`、未初始化项目、未构建 APK、未修改系统配置**。

**证据标记**

- ✅ **已验证**：本次直接读取官方文档、官方 npm 数据、官方 GitHub 仓库源码或本机环境。
- 🟡 **推断/未验证**：合理推断、第三方信息或需要后续实跑/实机验证。
- ❌ **本机阻断**：当前本机缺少、导致现在不能构建的环境项。
- ⚠️ **风险**：需要在方案/流程中显式处理。

---

## 0. 结论摘要

1. **版本**：Capacitor 当前最新稳定大版本是 **v9**，npm 最新稳定版为 **9.2.1**（`@capacitor/core`、`@capacitor/cli`、`@capacitor/android` 同步为 9.2.1；9.2.1 发布于 2026-12-22；v9.0.0 发布于 2026-11-30）。v9 支持状态为 Active；v8 处于 Maintenance（维护期至 2027-05-30、扩展支持至 2027-11-30）；v7 为 End of Support（扩展支持已于 2026-12-08 结束）。**新项目应直接用 v9.2.1，不要从 v8/v7 起步。** ✅
2. **推荐方案**：**Capacitor 9.2.1 + 现有 Phaser/TS/Vite Web 核心**，Android 端不引入额外 Capacitor 插件，游戏逻辑与资源完全共用 Web 核心。**Capacitor 仍是把现有 Web 游戏封装成 APK 的最低成本方案**（见 §7）。✅/🟡
3. **本机环境**：已有 **Node v24.23.0、npm 11.21.3、Eclipse Adoptium（Temurin）JDK 17/21/25（另有 JDK 8）**；**缺少 Android Studio、Android SDK、Gradle、Git**；`JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT` 均未设置，`java`/`gradle`/`adb`/`git`/`sdkmanager`/`keytool` 均不在 PATH。当前会话**非管理员**。❌
4. **JDK 结论（关键）**：Capacitor 9 要求 **JDK 21 或更高**（CLI 源码明确警告 "Capacitor 9 requires JDK 21 or higher"）。本机 JDK 21、25 可用但需显式指定；**JDK 17/8 不满足 Capacitor 9**。Android Studio 2026.1.4 自带匹配的 JetBrains Runtime，建议直接用 Studio 构建。✅
5. **当前不能构建的直接原因**：缺 **Android Studio ≥ 2026.1.4** 与 **Android SDK**（`platforms;android-37`、`build-tools;36.0.0`、`platform-tools`）。这是**环境缺口**，不是方案不可行；按本次边界未安装。❌
6. **离线原理**：`npx cap sync` 把 Vite 产物 `dist/` 拷入 APK 的 `android/app/src/main/assets/public/`；运行时 WebView 从本地 `https://localhost` 读取这些资源，**不需要服务器，也不需要运行时联网**。但**首次构建需要联网**下载 Gradle 9.8.2 与 Google Maven/Maven Central 依赖（本次核查相关地址可达）。✅
7. **最大分发风险**：**Android 开发者验证（developer verification）**。2026-09-30 起在巴西、印尼、新加坡、泰国生效；2027 年全球推行（参与商店包括 Google Play、Galaxy Store、Honor、Oppo、Xiaomi、Transsion、Vivo）。未注册开发者的 APK 通过文件分享安装时，用户可能需要 ADB 或“高级流程”。若 2027 年仍以“发 APK 给朋友”为主，需提前规划开发者/应用注册或转 Google Play。✅（官方公告/FAQ 摘要；中国区实际执行时间与 GMS 覆盖情况 🟡）
8. **发布物**：**DEBUG 只用于自测；对外分享用 RELEASE 签名 APK**。AAB 只用于 Google Play 上架，不能直接发给朋友安装。✅
9. **待用户决定**（不影响本轮结论）：最终 `applicationId`、是否删除 `INTERNET` 权限（建议删除并实机验证）、签名 keystore 由谁生成与保管、屏幕方向（竖屏/横屏）、是否为 2027 年分发注册开发者/应用。

**最小构建路径（将来执行；本次未执行）**

```bat
:: 0) 环境：安装 Android Studio ≥ 2026.1.4；SDK Manager 安装
::    Android SDK Platform 37、Build-Tools 36.0.0、Platform-Tools；接受 SDK 许可
:: 1) 在现有 Vite 项目根目录
npm i @capacitor/core@9.2.1
npm i -D @capacitor/cli@9.2.1
npm i @capacitor/android@9.2.1
npm run build
npx cap init "班级王朝" "com.classdynasty.game" --web-dir dist
npx cap add android
npx cap sync android
:: 2) 调试 APK
cd android
gradlew.bat assembleDebug
:: 产物（推断，AGP 默认布局）：
:: E:\班级王朝\android\app\build\outputs\apk\debug\app-debug.apk
```

Release 签名与 AAB 见 §4.4 / §4.6。

---

## 1. 版本与支持状态核实（2026-12-26）

### 1.1 最新稳定版与 npm 数据（✅ 已验证）

本次只读执行 `npm view`（未安装任何包）：

| 包 | 最新稳定版（`latest`） | 说明 |
| --- | --- | --- |
| `@capacitor/core` | **9.2.1** | 9.2.1 发布于 2026-12-22 |
| `@capacitor/cli` | **9.2.1** | `engines.node` = `>=24.0.0` |
| `@capacitor/android` | **9.2.1** | `peerDependencies`: `@capacitor/core ^9.2.0`；需与 core/cli 同版本 |

其他 dist-tag（同一时间点）：`latest-8` = 8.7.2、`latest-7` = 7.6.11、`latest-6` = 6.2.4；`next` = 9.0.0（已过时，不要用于新项目）。v9.0.0 发布时间 2026-11-30（npm 时间戳与 Support Policy 发布日期一致）。

### 1.2 支持期（✅ 已验证；来源 [C1]）

| 版本 | 状态 | 发布 | 维护结束 | 扩展支持结束 |
| --- | --- | --- | --- | --- |
| **v9** | **Active** | 2026-11-30 | TBD | TBD |
| v8 | Maintenance | 2025-12-08 | 2027-05-30 | 2027-11-30 |
| v7 | End of Support | 2025-01-20 | 2026-06-08 | 2026-12-08 |
| v6 | End of Support | 2024-04-15 | 2025-07-20 | 2026-01-20 |

> **结论**：2026-12-26 时新项目应使用 **v9**。v8 虽仍处于维护期，但已进入“仅关键 bug/安全修复”，且距维护结束不足半年；现在从 v8 起步会在 2027 年被迫迁移。v9 是 4 周前发布的新大版本，存在新版本缺陷风险，建议**锁定精确版本 9.2.1**、避免额外插件，并在发布前做 release 冒烟测试（见 §8）。

### 1.3 兼容性要求（✅ 已验证；来源 [C1][C2]）

| Capacitor | 最低 Node | 最低 Xcode | 最低 Android Studio | 最低 Android |
| --- | --- | --- | --- | --- |
| **v9** | **24** | 27.0 | **2026.1.4** | **8.0（API 26）** |
| v8 | 22 | 26.0 | 2025.2.1 | 7.0（API 24） |
| v7 | 20 | 16.0 | 2024.2.1 | 6.0（API 23） |

v9 的其他硬性事实（✅ 已验证）：

- **Node ≥ 24**；Node 24 默认带 npm 11（本机 Node 24.23.0 + npm 11.21.3 满足）。[C2][C3]
- **Android Studio ≥ 2026.1.4**（Quail 4 系列；2026.1.4 Patch 1 已发布，随 AGP 9.4.1）。[C2][A12]
- **Android 8.0（API 26）及以上**；WebView 需 **Chrome 60+**。Android 8–9 由 Chrome 提供 WebView；Android 10+ 使用 Android System WebView。[C5][C1]
- **JDK 21+**（Capacitor 9 强制；见 §3.2）。[C28]
- **compileSdk = 37、targetSdk = 37、minSdk = 26**。[C20]
- **AGP 9.4.1、Gradle 9.8.2**（Gradle wrapper 随模板自带）。[C22][C23]
- 生成脚本把 Java 编译选项设为 **Java 21**（`sourceCompatibility`/`targetCompatibility`）。[C30]
- **Release 默认启用 R8**（`minifyEnabled true`、`proguard-android-optimize.txt`）。[C3][C21]
- **Capacitor 9 的 Android 模板**启用 **edge-to-edge**（`MainActivity` 调 `EdgeToEdge.enable(this)`）；System Bars 插件默认 `insetsHandling: 'native'`，不再注入 `--safe-area-inset-*` CSS 变量。[C3][C27][C7]
- 目标 API 37（Android 17）意味着应用若访问局域网（如 Live Reload）需要 `ACCESS_LOCAL_NETWORK` 运行时权限；**纯离线本地资源游戏不需要**。[C3][C6]

> 说明：`compileSdk/targetSdk 37` 需要安装 SDK Platform 37；AGP 9.4 的默认/最低 SDK Build Tools 为 **36.0.0**（模板未显式固定 `buildToolsVersion`，由 AGP 选择）。[A1]

---

## 2. 核心原理与“离线资源”如何工作

### 2.1 结构（✅ 已验证；来源 [C19][C13][A13]）

```
┌──────────────────────────── APK（Android 安装包）────────────────────────────┐
│  MainActivity（BridgeActivity，Java）                                        │
│    └─ WebView（Android System WebView / Chrome WebView）                     │
│         ├─ 加载 https://localhost/index.html（默认 hostname=localhost，       │
│         │     androidScheme=https）                                           │
│         ├─ 请求被 WebViewLocalServer / WebViewAssetLoader 拦截，               │
│         │    从 APK 的 android/app/src/main/assets/public/ 读取               │
│         ├─ Capacitor 在页面脚本前注入 native-bridge.js（window.Capacitor）     │
│         └─ JS ↔ Native：postMessage / JS Interface，JSON 数据                 │
│  assets/public/            ← Vite 构建产物 dist/ 被 npx cap sync 拷入         │
│  assets/capacitor.config.json（由 capacitor.config.* 生成）                   │
│  assets/capacitor.plugins.json（插件清单）                                    │
│  Java 运行时（com.capacitorjs:core，来自 Maven Central 的 capacitor-android）  │
│  可选：插件（本项目建议不装）                                                  │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Web 资源是“打进 APK”的**：`npx cap sync` = `copy`（拷贝 Web 构建产物与配置）+ `update`（更新原生依赖/插件与生成的 Gradle 文件）。Android 输出文件明确包括 `android/app/src/main/assets/public/**`、`assets/capacitor.config.json`、`assets/capacitor.plugins.json`、`android/capacitor.settings.gradle`、`android/app/capacitor.build.gradle`。[C19]
- **不做 `file://` 加载**：默认通过本地“虚拟主机”`https://localhost` 提供资源，由 `WebViewAssetLoader`（AndroidX WebKit）拦截请求并读取 APK 内静态资源；同源策略、安全上下文（secure context）与浏览器一致。[C19][A13][C7]
- **运行时不需要任何服务器或网络**：本地资源从 APK 读取；Capacitor 不要求远端服务器；`server.url` 是给 Live Reload/托管前端用的开发/远程选项，**生产必须留空**。[C7][C19]
- **Capacitor 官方有 Phaser 集成指引**：Capacitor 文档的 Games 页明确推荐游戏引擎并给出 “Phaser + Capacitor” 教程链接；Phaser 官方也提供 “Bring your Phaser game to iOS and Android with Capacitor” 教程。[C13]

> **对《班级王朝》的直接含义**：只要 Phaser/TS 代码和所有资源（图片、音频、字体、JSON 数据）都经 Vite 打进 `dist/`，Android 端就是“同一套 Web 核心 + 一个 WebView 壳”，两个平台可以共用全部游戏逻辑与资源。

### 2.2 “完全离线”核查清单

**运行期必须做到（✅ 依据，🟡 最终需实机验证）**

- [ ] Vite 构建产物中**不引用任何 CDN**（如 Phaser CDN、Google Fonts、远程音频/图片、统计脚本）。
- [ ] `capacitor.config.*` 中**没有 `server.url`**、没有 `server.cleartext: true`；`android.allowMixedContent` 保持 `false`；`server.allowNavigation` 保持默认 `[]`。
- [ ] 不安装任何会联网的 Capacitor 插件（如 `@capacitor/network`、`@capacitor/http` 的使用、推送、分析等）；本项目建议**一个额外插件都不装**。
- [ ] 如确认无联网需求，可删除 AndroidManifest 中的 `INTERNET` 权限（见 §5.3；删除后需实机验证本地资源仍正常加载）。
- [ ] 飞机模式 + 关闭 Wi-Fi 启动游戏，完整走一遍开始→存档→读档→退出；用 `adb logcat`/抓包确认无网络请求。

**构建期需要联网（✅ 已验证；运行期不需要）**

| 依赖 | 来源 | 本次核查 |
| --- | --- | --- |
| npm 包（`@capacitor/*` 等） | npm registry（本机为 `https://registry.npmjs.org/`） | 只读 `npm view` 成功 |
| Gradle 9.8.2 发行包 | `services.gradle.org`（wrapper 指向 `gradle-9.8.2-all.zip`） | HEAD 200 |
| AGP 9.4.1 / AndroidX | `google()` → `dl.google.com/dl/android/maven2` | HEAD 200（AGP 9.4.1 POM 可下载） |
| 其他 Java 依赖 | Maven Central（`repo.maven.apache.org`） | HEAD 200 |
| Android Studio 下载 | `developer.android.com/studio` | HEAD 200 |

> 本机未配置 HTTP(S) 代理；上述地址在 2026-12-26 均可直连（HEAD 请求成功）。国内网络环境首次构建可能较慢或不稳定；可预下载缓存或配置镜像/代理（🟡 镜像可用性需现场验证，见 §8）。

**构建期遥测**：Capacitor CLI 会收集匿名使用数据（首次成功执行后自动加入），可用 `npx cap telemetry off` 关闭；仅 CLI 构建期，不影响 App 运行期，也不影响游戏离线要求。学习/隐私考虑可关闭。[C17]

---

## 3. 构建环境要求与本机核对

### 3.1 本机检查结果（✅ 2026-12-26 只读检查）

| 检查项 | 要求（Capacitor 9） | 本机结果 | 判定 |
| --- | --- | --- | --- |
| Node.js | ≥ 24 | **v24.23.0** | ✅ |
| npm | Node 24 自带（npm 11）；Capacitor 文档另提醒 npm 12 的 install-script 新行为 | **11.21.3** | ✅ |
| JDK | **21+**（Capacitor 9；见 §3.2） | Temurin **17.0.21.1、21.0.13.1、25.0.5.1、8.0.512**；`JAVA_HOME` 为空；`java` 不在 PATH | 🟡 已安装但未配置；JDK 21/25 可用 |
| Android Studio | ≥ **2026.1.4** | **未安装**（`C:\Program Files\Android` 不存在） | ❌ |
| Android SDK | Platform 37、Build-Tools 36.0.0、Platform-Tools；接受许可 | **未安装**（无 `%LOCALAPPDATA%\Android\Sdk`、无 `C:\Android`） | ❌ |
| Android SDK 命令行工具 | `cmdline-tools` + `sdkmanager`（可选，供 CLI 安装/接受许可） | 未安装 | ❌（可选） |
| Gradle | 9.8.2；**wrapper 随模板自带**（`gradlew`、`gradlew.bat`、`gradle-wrapper.jar`、properties） | 系统无 Gradle；`~/.gradle` 不存在；项目建立后由 wrapper 首次联网下载 | ✅（依赖 wrapper） |
| Git | 非构建必需；版本管理/keystore 管理建议 | **未安装**（`git` 不在 PATH） | ⚠️ 建议后续安装；不阻断构建 |
| 环境变量 | `JAVA_HOME`（CLI 构建）、`ANDROID_HOME`/`ANDROID_SDK_ROOT` 或 `local.properties` | 三者均未设置 | ❌ 需配置 |
| SDK 许可 | 必须接受已安装包的许可（Studio 安装流程或 `sdkmanager --licenses`） | 未执行（无 SDK） | 待办 |
| 磁盘 | Android Studio + SDK + Gradle 缓存 | C: 约 **33.9 GB** 可用；E: 约 **252.3 GB** 可用 | ✅ 空间充足（具体安装大小未核验） |
| 内存 | Android Studio/Gradle 构建 | 约 **15.9 GB** 物理内存（空闲 7.4 GB） | ✅ |
| 系统 | Windows | **Windows 11 专业工作站版（Insider Preview，10.0.26340）** | ✅ |
| 管理员权限 | 安装 Android Studio 到 Program Files 通常需管理员权限 | 当前会话 **非管理员**（`net session` 失败） | ⚠️ 安装时需用户确认/提权 |
| 其他 Android 工具 | — | `C:\Program Files (x86)\i4Android`（第三方手机助手，带 adb 相关 DLL）**不是** Android SDK；`%USERPROFILE%\.android` 仅有 `adbkey`/`adbkey.pub`（2026-12-06），无 SDK/调试 keystore | 需注意勿混淆 |
| 网络 | 构建期需访问 npm/Gradle/Google Maven/Maven Central | HEAD 可达；无代理变量 | ✅（本次） |

**本机已验证的只读证据（摘要）**

- `node -v` → `v24.23.0`；`npm -v` → `11.21.3`。
- `java -version`（直接运行 JDK 目录，不经 PATH）：`17.0.21.1`、`21.0.13.1`、`25.0.5.1`、`1.8.0_512`。
- `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT`、`GRADLE_HOME` 均为空；PATH 中无 java/jdk/android/gradle/git。
- `where java|gradle|git|adb|sdkmanager|keytool|studio64.exe` 均失败。
- `C:\Program Files\Android`、`C:\Program Files\Java` 不存在；`C:\Android`、`%LOCALAPPDATA%\Android\Sdk` 不存在。
- `%USERPROFILE%\.gradle` 不存在；`%USERPROFILE%\.android` 只有 adbkey 文件。
- 网络 HEAD：Gradle 9.8.2-all.zip 200；AGP 9.4.1 POM 200；Maven Central 200；Android Studio 页面 200。
- **未执行**：`npm install`、`npx cap`、Gradle、SDK 安装、任何写系统配置的操作。

### 3.2 JDK：Capacitor 9 到底要哪个版本？（✅ 已验证，关键）

| 组件 | JDK 要求 | 依据 |
| --- | --- | --- |
| **Capacitor 9** | **JDK 21 或更高** | CLI `cap migrate` 源码：`if (jdkMajor < 21) logger.warn('Capacitor 9 requires JDK 21 or higher...')`；官方 CI 的 Android 任务使用 JDK 21 [C28][C19] |
| AGP 9.4（9.4.1） | 最低/默认 **JDK 17** | AGP 9.4.0 发布说明兼容性表 [A1] |
| Gradle 9.8.2 | 运行 Gradle 需要 **JVM 17–27** | Gradle 9.8.2 兼容性矩阵 [A2] |
| Android Studio 2026.1.4 | 自带 JetBrains Runtime（JBR）；**无需单独安装 JDK** | Capacitor 文档；“Android build 中的 Java 版本”说明 JBR 随 Studio 分发 [C2][A3] |
| 模板生成脚本 | `sourceCompatibility/targetCompatibility = JavaVersion.VERSION_21` | `cap sync` 生成的 `app/capacitor.build.gradle` [C30] |

**对本机的结论**：

- ✅ **JDK 21.0.13 或 25.0.5 可用**。推荐 **Temurin JDK 21**（LTS，与 Capacitor 官方 CI 的 JDK 21 一致）；使用 Android Studio 2026.1.4 时直接使用 Studio 自带 JBR 即可（第三方发布信息显示 2026.1.4 的运行时为 25.0.3；以安装后实际情况为准 🟡）。
- ❌ **JDK 17 不满足 Capacitor 9 的 21+ 要求**（AGP 本身最低 17，但模板编译目标为 Java 21，且 CLI 明确警告）。JDK 8 完全不可用。
- ⚠️ 当前 `JAVA_HOME` 未设置、PATH 无 java：命令行构建必须显式设置，否则 Gradle 找不到 JDK。Android Studio 内构建则用 Studio 的 Gradle JDK 设置（默认 JBR），不依赖 `JAVA_HOME`。[A3]

### 3.3 需要安装的 Android SDK 组件（✅ 要求；本机都未安装）

| 组件 | 版本/包名 | 用途 |
| --- | --- | --- |
| Android SDK Platform | **`platforms;android-37`** | 对应 `compileSdk = 37` / `targetSdk = 37` |
| Android SDK Build-Tools | **`build-tools;36.0.0`**（AGP 9.4 默认；可装更新版本） | aapt2、d8、apksigner、zipalign 等 |
| Android SDK Platform-Tools | `platform-tools` | adb（安装调试、logcat） |
| Android SDK Command-line Tools | `cmdline-tools;latest`（可选） | `sdkmanager`、CLI 方式接受许可/装包 |
| 模拟器/系统镜像（可选） | API 26+（推荐 API 37） | 无真机时测试；注意模拟器 WebView 不会自动更新 [C5] |

示例（未来由用户执行；本次未执行）：

```bat
sdkmanager "platform-tools" "platforms;android-37" "build-tools;36.0.0"
sdkmanager --licenses
```

> 许可：必须在 Android Studio 的 SDK Manager 安装流程或 `sdkmanager --licenses` 中接受许可，否则 Gradle 构建会因未接受许可失败。[A18]

### 3.4 环境变量与配置方式（✅ 依据，需以后配置）

- **用 Android Studio 构建/打开项目**：无需手动设 `JAVA_HOME`；Studio 使用自己的 Gradle JDK（默认 JBR）。`File > Settings > Build, Execution, Deployment > Build Tools > Gradle > Gradle JDK` 可选 `GRADLE_LOCAL_JAVA_HOME`（默认）或 `JAVA_HOME` 等。[A3]
- **命令行构建**：Gradle 用 `JAVA_HOME`（若设置），否则用 PATH 上的 `java`。[A3] 因此必须把 `JAVA_HOME` 指向 JDK 21/25，或将 `java` 加入 PATH；也可在 `%USERPROFILE%\.gradle\gradle.properties` 设 `org.gradle.java.home=C:/Program Files/Eclipse Adoptium/jdk-21...`（机器级配置，不要写进仓库）。
- **Android SDK 定位**：Android Studio 会在 `android/local.properties` 写入 `sdk.dir`（该文件被 `.gitignore` 忽略，不提交）；纯 CLI 方式可设 `ANDROID_HOME`（或 `ANDROID_SDK_ROOT`）。
- **`CAPACITOR_ANDROID_STUDIO_PATH`**：可选，`npx cap open android` 定位 Android Studio 可执行文件（[C7] Environment Variables）。
- **本机尚未设置的任何环境变量都不要假设已存在**；本轮不修改系统配置。

### 3.5 与 Capacitor 9 不一致/易踩的版本点

- Node 24 是本机优势；不要升级到 npm 12 后才首次构建（npm 12 会阻断依赖的 install scripts，Capacitor 提示需 `npx cap doctor` 检查并批准；本项目 npm 11.21.3 不受影响）。[C2]
- Capacitor 9 的 `npx cap run android -l` 等旧 live-reload 参数已合并为 `--url`；本项目生产不用 Live Reload。[C3]
- Capacitor 9 默认移除 Cordova 运行时（仅当项目实际安装 Cordova 插件时才打包）；本项目不使用 Cordova 插件，无需关心，但不要手动保留旧模板的 Cordova include 行。[C3]

---

## 4. 构建流程（命令级；本次未执行）

### 4.1 一次性环境准备（未来）

1. 安装 **Android Studio ≥ 2026.1.4**（本机当前无；安装需管理员确认）。
2. 在 **SDK Manager** 中安装：`Android SDK Platform 37`、`Android SDK Build-Tools 36.0.0`、`Android SDK Platform-Tools`；需要 CLI 构建时再装 `Android SDK Command-line Tools`。接受 SDK 许可。[C2][A18]
3. 如走命令行：设置 `ANDROID_HOME` 指向 SDK（例如 `%LOCALAPPDATA%\Android\Sdk`），`JAVA_HOME` 指向 JDK 21/25。SDK 许可可 `sdkmanager --licenses` 接受。[A18]
4. （可选）安装 Git 用于版本管理；安装后把 keystore/`keystore.properties` 列入忽略。

### 4.2 把 Capacitor 接入现有 Vite 项目（✅ 命令来自官方文档）

前置条件：项目有 `package.json`、独立的 Web 构建产物目录（Vite 默认 `dist`）、其根目录有 `index.html` 且含 `<head>`。[C4]

```bat
:: 在项目根目录（已有 Phaser+TS+Vite 项目）
npm i @capacitor/core@9.2.1
npm i -D @capacitor/cli@9.2.1
npm i @capacitor/android@9.2.1

:: 先产出 dist/（Vite 的构建产物必须已存在）
npm run build

:: 初始化 Capacitor 配置：appName、appId、webDir
npx cap init "班级王朝" "com.classdynasty.game" --web-dir dist

:: 生成 android/ 原生工程（仅一次）
npx cap add android

:: 之后每次改完 Web 代码：构建 → 同步
npm run build
npx cap sync android
```

说明：

- `npx cap init` 会创建 `capacitor.config.ts`（或 `.json`）；`webDir` 必须与 Vite 的 `outDir` 一致（默认 `dist`）。[C4][C9][C7]
- `@capacitor/create-app`（`npm init @capacitor/app@latest`）用于从零创建 Capacitor 应用，**不适合**已有 Vite 项目，不要用它覆盖现有工程。[C4]
- `npx cap add android` 时，CLI 会把配置中的 `appName`/`appId` 写入 Android 工程（`applicationId`、`namespace`、`MainActivity` 包路径、`strings.xml` 的 `app_name` 等）。因此**在 `cap add` 之前定好 appId/appName**；之后再改需要手工同步多处。[C31]
- `npx cap sync android` 每次都会重新拷贝 Web 资源并重新生成 `capacitor.settings.gradle`、`app/capacitor.build.gradle` 等文件；这些生成文件不要手改（会被覆盖）。[C19]
- 可选但推荐先运行 `npx cap doctor` 检查 Android 环境/依赖（npm 12 下还可列出被阻止的 install scripts）。[C2]

### 4.3 调试 APK（Debug）

```bat
cd android
gradlew.bat assembleDebug
```

- Windows 下使用 **`gradlew.bat`**（cmd：`gradlew.bat assembleDebug`；PowerShell：`.\gradlew.bat assembleDebug`；Git Bash：`./gradlew.bat assembleDebug`）。
- Gradle wrapper **随 `android/` 模板自带**：`gradlew`、`gradlew.bat`、`gradle/wrapper/gradle-wrapper.jar`、`gradle/wrapper/gradle-wrapper.properties`（指向 Gradle 9.8.2）。[C22][C23]
- 首次构建会自动下载 Gradle 9.8.2 及 AGP/AndroidX 等依赖（构建期联网）。[C23][C22]
- **推断的产物路径**（AGP 默认布局，本次未构建验证）：`android/app/build/outputs/apk/debug/app-debug.apk`。🟡
- 安装到设备/模拟器（需 `platform-tools`/adb 与设备）：`npx cap run android`（选择目标设备；debug 构建并安装）；或 `adb install -r android\app\build\outputs\apk\debug\app-debug.apk`。🟡
- 用 Android Studio 打开工程：`npx cap open android`（需要安装 Android Studio；之后在 Studio 里点 Run/Debug）。[C5]
- debug APK 由本机自动生成的 debug keystore 签名，带调试能力（可 `chrome://inspect` 调试 WebView）；仅用于自测，不宜对外分发。🟡

### 4.4 Release APK 与签名（核心步骤）

#### 4.4.1 Debug 与 Release 的区别（✅/🟡）

| 维度 | Debug APK | Release APK |
| --- | --- | --- |
| 签名 | debug keystore（本机自动生成，非发布密钥） | **必须用你自己的发布 keystore 签名** |
| 调试能力 | `debuggable`、WebView 可调试（默认开发时启用） | 不可调试；`webContentsDebuggingEnabled` 默认 false |
| 优化 | 不做 R8 压缩/混淆 | Capacitor 9 模板默认 **R8 开启**（`minifyEnabled true`）[C3][C21] |
| 产物 | 可直接安装自测 | 对外分享的正式包 |
| 升级连续性 | debug key 因机器而异，不适合长期分发 | 同一 keystore + 增大的 `versionCode` 才能覆盖升级 |
| 文件体积/性能 | 较大、较慢 | R8 后更小；性能更好（仍需实测） |

> Debug APK 也能装到朋友手机上，但**不建议**：签名不可作为长期发布标识、性能/体积差、可被调试。对外用 Release。

#### 4.4.2 生成发布 keystore（✅ 依据 Android 官方签名文档 [A4]）

用 JDK 21/25 自带的 `keytool`（本机 `keytool` 不在 PATH，用绝对路径或设置 `JAVA_HOME` 后用 `%JAVA_HOME%\bin\keytool`）：

```bat
keytool -genkeypair -v -keystore D:\class-dynasty-keys\class-dynasty-release.jks ^
  -alias classdynasty -keyalg RSA -keysize 2048 -validity 10000
```

- 按提示设置 keystore 口令、key 口令与证书信息；**口令与 keystore 文件都要长期备份**（离线两份、密码管理器）。
- 建议把 keystore 放在**项目仓库之外**（示例为 `D:\class-dynasty-keys\`）；如放进仓库，必须在 `.gitignore` 中加 `*.jks`、`*.keystore`、`keystore.properties`（模板默认把这两条 ignore **注释掉了**，必须手动启用或补充）。[C25][A4]
- **丢失 keystore/口令的后果**：无法再对已安装用户发布“可覆盖升级”的新版（不同签名无法覆盖安装），也无法更新你在 Google Play 发布的 app（若用 Play App Signing，上传 key 丢失可联系 Google 重置，但仍需妥善保管）。🟡/✅

#### 4.4.3 通过 Gradle `signingConfig` 签名（推荐；AGP 自动做 v2/v3 签名）

1. 在 `android/` 下创建 `keystore.properties`（**不要提交**）：

```properties
storeFile=D:/class-dynasty-keys/class-dynasty-release.jks
storePassword=你的keystore口令
keyAlias=classdynasty
keyPassword=你的key口令
```

2. 编辑 `android/app/build.gradle`（示例，未在本机验证 🟡）：

```groovy
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    // ... 保持模板原有内容 ...
    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            // 在模板原有 release 块中补上这一行（保留模板原有的
            // minifyEnabled true 与 proguardFiles 设置）
            if (keystorePropertiesFile.exists()) {
                signingConfig signingConfigs.release
            }
        }
    }
}
```

> 注意：`app/build.gradle` 中已有一个 `buildTypes` 块；不要重复定义一个新的 `buildTypes`，只需把 `signingConfig` 行合并进原块。

3. 构建：

```bat
cd android
gradlew.bat assembleRelease
```

- 已配置 `signingConfig` 时产物（🟡 AGP 默认命名）：`android/app/build/outputs/apk/release/app-release.apk`。
- 未配置签名时产物（✅ 依据 `cap build` 源码）：`android/app/build/outputs/apk/release/app-release-unsigned.apk`；**未签名 APK 不能安装**，必须签名。
- 如不想写 `signingConfig`：可先用 `gradlew.bat assembleRelease` 生成 unsigned，再用 Android SDK `apksigner` 手动签名（需把 build-tools 加入 PATH）：

```bat
apksigner sign --ks class-dynasty-release.jks --ks-key-alias classdynasty ^
  --in app-release-unsigned.apk --out app-release.apk
```

  `apksigner` 会同时写入 v1/v2/v3 签名（取决于参数与版本）；Android 11+（targetSdk 30+）要求至少 v2 签名。[A17]

#### 4.4.4 Capacitor CLI 的 `cap build`（可选捷径，但有坑）

```bat
:: 生成 APK 并签名（注意：--androidreleasetype 默认是 AAB，必须显式指定 APK）
npx cap build android --androidreleasetype APK ^
  --keystorepath "D:\class-dynasty-keys\class-dynasty-release.jks" ^
  --keystorepass 你的keystore口令 ^
  --keystorealias classdynasty ^
  --keystorealiaspass 你的key口令 ^
  --signing-type apksigner
```

- `cap build android` 默认 `releaseType = AAB`、默认签名工具 `jarsigner`；要 APK 必须 `--androidreleasetype APK`。[C8][C29]
- `jarsigner` 路径生成的是 **v1（JAR）签名**（CLI 源码使用 `-sigalg SHA1withRSA -digestalg SHA1`），而 Android 11+ / targetSdk 30+ 要求 **v2+** 签名；**不建议用默认 jarsigner 给发布包签名**，请用 `--signing-type apksigner` 或 Gradle `signingConfig`。[C29][A17] 🟡（未实机验证默认 jarsigner 是否会被 Android 11+ 拒装，但按签名方案要求风险很高）
- `--keystorepass` 等口令写在命令行会进入 shell 历史和进程列表；不如用 Gradle `signingConfig` + `keystore.properties` 安全。
- 产物（✅ 源码命名）：`android/app/build/outputs/apk/release/app-release-signed.apk`（CLI 签名后的名字）。
- Windows 上 `cap build` 内部调用 `./gradlew`；是否自动解析到 `gradlew.bat` 未验证，**建议直接用 `gradlew.bat` 构建**。🟡

#### 4.4.5 AAB（仅上架 Google Play）

```bat
cd android
gradlew.bat bundleRelease
:: 或：npx cap build android   （默认 AAB，再签名）
```

- 产物（✅ `cap build` 源码路径；AAB 名称同名规则）：`android/app/build/outputs/bundle/release/app-release.aab`（CLI 签名后为 `app-release-signed.aab`）。
- **AAB 不能直接安装到手机**，不是“文件分享”格式；只有 Google Play（或部分支持 AAB 的应用商店）会把 AAB 拆成设备对应的 APK。[A5]

### 4.5 直接分享 APK 给朋友安装的注意点

**安装门槛（✅ 官方依据）**

- 设备必须 **Android 8.0（API 26）及以上**（Capacitor 9 minSdk 26）；Android 7 及以下无法安装。[C1][C20]
- Android 8.0+ 没有全局“未知来源”开关，而是**按来源应用授予**：朋友需要在浏览器/文件管理器/聊天软件打开安装时，允许该来源“安装未知应用”（设置 → 应用 → 特殊应用权限 → 安装未知应用 → 允许来自此来源）。[A14]
- Google Play Protect 会对非 Play 来源的安装做实时检查，可能提示“未知应用/未经 Play 保护机制验证”，部分情况下需选择“仍然安装”；开着“改善有害应用检测”时可能把未知应用信息发送给 Google。[A15] 国产 ROM 还可能有额外的安全扫描/纯净模式确认（经验，未验证 🟡）。
- 部分 IM/网盘可能拦截或改写 `.apk` 扩展名（未验证 🟡）；可通过网盘链接、压缩包或文件传输渠道准备备用方案。

**2027 年起的额外门槛（⚠️ 最重要）**

- 官方公告：**2026-09-30** 起，在巴西、印尼、新加坡、泰国，参与计划的应用商店在认证设备上开始实施开发者验证保护；**2027 年全球推行**。参与商店（分发资源页列出）包括 Google Play、Galaxy Store、Honor、Oppo、Xiaomi、Transsion、Vivo；保护将逐步扩展到所有国家、所有安装来源和认证 Android 设备。[A7][A9][A10][A11]
- 对未注册开发者的应用：官方 FAQ 表示仍可通过 **ADB** 或 **高级流程（advanced flow）** 安装（面向愿意承担风险的高级用户；第三方报道称高级流程带等待期/确认，未逐字核验 🟡）。[A8][A11]
- 开发者选择：完成验证并注册应用（Full Distribution 需身份验证，ADC 账号有 **25 美元**费用；**Limited Distribution** 账号无需身份验证、费用豁免，但分发范围受限）——具体以官方 FAQ 为准。[A8]
- **对本项目的判断**：截至 2026-12-26，中国大陆不在 9/30 首批地区；但 2027 年全球推行后，“发 APK 给朋友”可能需要在安装时走高级流程。中国大陆大量机型无 GMS/未认证，实际影响可能有限，但带 GMS 的国际版机型/特定厂商机型可能受影响（🟡 推断，需持续跟踪）。如果《班级王朝》计划在 2027 年继续靠直接分享 APK 分发，建议提前准备：完成开发者/应用注册（Full 或 Limited Distribution），或转 Google Play 上架，或接受“高级流程/ADB”体验。

**建议**

- 现阶段：**直接分享 release APK** 最贴合“文件分享给朋友”的目标；同时保留一份“安装说明”（允许安装未知应用、Play Protect 提示点“仍然安装”、Android 8+）。
- **Google Play**：可选后续渠道。需要 Google Play 开发者账号（一次性 25 美元注册费）[A16]、AAB、目标 API 达标（2026-08-31 起新应用/更新需 target API 36+ [A6]；Capacitor 9 的 37 满足）、政策审核、数据安全表单、内容分级等；同时 App 需注册到 Play Console 验证。Google Play 在中国大陆不可用，朋友大概率用不了，与“文件分享”目标不匹配，**不建议作为当前主渠道**。🟡
- **国内应用商店**：通常需企业/个人主体、软件著作权、App 备案/隐私合规、审核等，成本高（具体合规要求未核验 🟡），与“同学朋友之间分享”的目标不匹配；**本阶段不建议**。
- **AAB vs APK**：对外分享只能 APK；未来上 Google Play 再出 AAB。两者由同一套代码构建，不冲突。
- **版本升级**：同签名 + `versionCode` 递增才能覆盖安装；因此第一版就要固定好 `applicationId` 与发布 keystore。若换了 keystore，朋友必须先卸载旧版再装新版（存档会丢）。

### 4.6 AAB 与 APK 取舍（✅ 官方依据）

| 维度 | APK | AAB |
| --- | --- | --- |
| 能否直接发给朋友安装 | **能** | **不能**（Google Play 生成并下发 APK）[A5] |
| Google Play 新应用要求 | 2021-08 起新应用须用 AAB 上架（Play 上） | **必须** [A5] |
| 分发方式 | 文件/USB/网盘/国内商店/Google Play（部分情况） | Google Play 及部分支持 AAB 的商店 |
| 体积优化 | 单一包包含全部设备资源 | Play 按设备拆分，下载更小 |
| 签名 | 自己签名（或 Play App Signing 后由 Play 再签） | 上传 key 签 AAB；Play 用 app signing key 生成 APK |

> Cap 9 的 `npx cap build android` **默认输出 AAB**；若要 APK 记得加 `--androidreleasetype APK`（或用 `assembleRelease`）。

---

## 5. 应用配置要点

### 5.1 建议的 `capacitor.config.ts`（最小）

```ts
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.classdynasty.game',      // 首次发布前定稿；之后更改 = 新应用
  appName: '班级王朝',
  webDir: 'dist',                       // 与 Vite 默认 outDir 一致
  android: {
    allowMixedContent: false,           // 默认 false；生产不要开
    webContentsDebuggingEnabled: false  // 默认 false；release 保持关闭
    // minWebViewVersion: 60            // 默认 60；可按测试结果提高
  }
  // 不要写 server.url / server.cleartext / server.allowNavigation
  // 不要写 android.buildOptions 里的 keystore 口令（改用 Gradle signingConfig + keystore.properties）
};

export default config;
```

> `loggingBehavior` 默认 `debug`（debug 构建打日志、release 不打），一般无需改；设 `none`/`production` 前考虑排障需要。[C7]  
> `server.errorPath` 可选：WebView 版本过低或加载失败时显示的本地错误页（需随资源打包；该页无 Capacitor 插件）。[C7]

### 5.2 配置项清单

| 项目 | 位置 | 建议/结论 | 证据 |
| --- | --- | --- | --- |
| `applicationId` / `namespace` | `android/app/build.gradle` | **首次发布前定稿**；不要用默认 `com.getcapacitor.app`；须是唯一反向域名（如 `com.classdynasty.game`）；更改后 Android 视为新应用，无法覆盖安装 | ✅ [C6][C20][C31] |
| 应用名 | `android/app/src/main/res/values/strings.xml` 的 `app_name`（与 `title_activity_main`） | 在 `cap add` 前通过 `appName` 配置；之后手工改 strings.xml | ✅ [C6][C26] |
| `versionCode` / `versionName` | `android/app/build.gradle` `defaultConfig`（模板默认 1 / "1.0"） | 每次对外发布**递增 versionCode**（整数）；versionName 用语义化版本（如 0.1.0）；Play 也读这两个值 | ✅ [C21] 🟡（升级规则为 Android 通用机制） |
| 图标 | `android/app/src/main/res/mipmap-*/ic_launcher*` | 可用 `@capacitor/assets`（源图 ≥1024×1024，生成 `npx capacitor-assets generate`）或 Android Studio Image Asset Studio；Android 12+ 启动屏由系统 SplashScreen 展示图标+背景 | ✅ [C14] |
| 启动屏 | `res/` + `core-splashscreen` | `@capacitor/assets` 支持 `splash.png`（≥2732×2732）；Android 12+ 不再支持全屏启动图，改为小图标+背景色 | ✅ [C14] |
| 权限 | `android/app/src/main/AndroidManifest.xml` | 模板**默认只有 `INTERNET`**（外加系统自动项）；离线游戏可移除 `INTERNET`；不要添加存储/相机等权限；`ACCESS_LOCAL_NETWORK` 仅 Live Reload/局域网需要 | ✅ 模板 [C24]；移除后需实测 🟡 |
| `INTERNET` 能否移除 | 同上 | 模板**确实包含** `<uses-permission android:name="android.permission.INTERNET" />`；本地资源通过 WebViewAssetLoader 从 APK 读取，不依赖网络请求，**理论上可移除**；未官方承诺无条件可移除，必须实机验证（若引入任何网络插件/远程资源就会失败） | ✅ 含权限；🟡 移除效果 |
| `allowBackup` | 模板 `android:allowBackup="true"` | 默认允许系统自动备份；会影响存档在换机/重装后的恢复行为（WebView 数据是否被备份未验证）。若希望存档行为完全可预测，可设 `false`（或配置 `dataExtractionRules`）；建议由存档方案统一决定并实测 | ✅ 模板 [C24]；🟡 行为 |
| `server.url` | `capacitor.config` | **生产必须不存在**；仅 Live Reload 调试用；写入即让 WebView 加载远端页面，破坏离线 | ✅ [C7][C11] |
| `server.cleartext` | 同上 | 保持默认 `false`；Live Reload 才需要 `true`；配置后 CLI 会改 network-security-config | ✅ [C7] |
| `android.allowMixedContent` | 同上 | 默认 `false`，保持 | ✅ [C7] |
| `androidScheme` / `server.hostname` | 同上 | **保持默认**（`androidScheme: https`、`hostname: localhost`）。更改 scheme/hostname 会改变 origin，**使既有 localStorage/IndexedDB/cookie 全部失效**；自定义 scheme 在 WebView 117+ 还可能路由异常 | ✅ [C7][C19] |
| `android.minWebViewVersion` | 同上 | 默认 60（最低 55）；设置后低于该版本的设备会写 logcat 错误并跳转 `errorPath`；可结合实机测试提高最低要求 | ✅ [C7] |
| `minHuaweiWebViewVersion` | 同上 | 默认 10（华为 WebView）；华为/无 GMS 设备需特别测试 | ✅ [C7] |
| `webContentsDebuggingEnabled` | 同上 | 默认 false；构建时自动在开发模式启用；**release 保持关闭** | ✅ [C7] |
| `loggingBehavior` | 同上 | 默认 `debug`；release 不打日志，无需改 | ✅ [C7] |
| 屏幕方向 | `AndroidManifest.xml` 的 `<activity android:screenOrientation="...">` | 建议游戏锁定方向（`portrait` 或 `sensorLandscape`，视设计）；模板 Activity 的 `configChanges` 已包含 `orientation\|screenSize\|...`，旋转不重建 Activity；动态锁定才需要 `@capacitor/screen-orientation` 插件 | ✅ 模板 [C24]；[C15] |
| edge-to-edge / 安全区 | `MainActivity` + `plugins.SystemBars` | Cap 9 默认 edge-to-edge；`SystemBars.insetsHandling` 默认 `'native'`（不再注入 `--safe-area-inset-*` CSS 变量）；页面用 `<meta name="viewport" content="...,viewport-fit=cover">` + CSS `env(safe-area-inset-*)`；如需隐藏系统栏可设 `plugins.SystemBars.hidden: true` | ✅ [C3][C7][C27] |
| `zoomEnabled` | 同上 | 默认 `false`（禁止双指缩放）；游戏保持 false；配合 viewport/user-scalable=no | ✅ [C7] |
| `captureInput` | 同上 | 默认 `false`；游戏文本输入若遇到输入法问题再评估，通常不需要 | ✅ [C7] |
| `initialFocus` | 同上 | 默认 `true`；一般不需要改 | ✅ [C7] |
| `cleartext` / `allowNavigation` | 同上 | 保持默认（禁止明文；外部 URL 交给系统浏览器） | ✅ [C7] |

### 5.3 关于 `INTERNET` 权限的结论（重要）

- ✅ **事实**：Capacitor 9 的 Android 模板 `AndroidManifest.xml` **默认包含** `INTERNET` 权限；模板不含存储、相机、定位等权限。[C24]
- ✅ **事实**：`INTERNET` 是普通权限（安装时自动授予，无运行时弹窗）；删除它不需要处理运行时请求。
- 🟡 **推断/待验证**：本项目所有资源都来自 APK 内的 `assets/public`，WebView 通过本地拦截加载，理论上无需 `INTERNET`；删除后离线启动、读取存档应正常，但**本次未在设备上验证**。删除前确保：无 `server.url`、无远程资源、无网络插件、无 Live Reload。若删除后出现白屏/加载失败，恢复该权限并排查，再考虑用 CSP/网络禁用等方式。
- **额外建议**：即使保留 `INTERNET`，也应在 WebView 侧加 CSP 限制远程资源；最佳做法是“删除权限 + CSP + 无远程资源”三重保证。CSP 配置见 [C16]。

### 5.4 备份与 WebView 数据（✅/🟡）

- 模板 `android:allowBackup="true"`；Android Auto Backup 是否备份 WebView 的 `localStorage`/IndexedDB 取决于系统与备份规则（未验证 🟡）。如果存档很重要，不要**只**依赖系统备份；做应用内导出/导入（见 §6.5）。
- 用户“清除应用数据”/卸载应用会删除 WebView 数据（存档丢失）；“清除缓存”通常不动 WebView 的本地存储（🟡 推断，取决于 ROM）。应用更新（同签名、覆盖安装）通常保留数据。
- 建议在游戏内提供“导出存档/导入存档”的入口；是否使用 Capacitor Filesystem/Share 插件需要新增依赖与权限评估（不属于本轮 Android 方向结论；首选 Web 侧导出 Blob + 文件分享或保存，若 WebView 内下载受限再评估插件）。

---

## 6. 兼容与性能注意事项

### 6.1 Android System WebView 版本碎片化（✅ 事实 + 🟡 影响判断）

- Capacitor 9 官方支持 **Android 8.0+**，要求 **Chrome WebView 60+**；Android 8–9 的 WebView 由 Chrome 提供，Android 10+ 使用 Android System WebView；模拟器的 WebView **不会自动更新**，可能出现白屏。[C5]
- 低版本/未更新 WebView 的设备：WebGL 可用性、性能、稳定性都会下降；`android.minWebViewVersion`（默认 60）可设阈值并在低于时跳到 `errorPath` 错误页。[C7]
- 华为/无 GMS 设备可能使用华为 WebView（`minHuaweiWebViewVersion`，默认 10），不能用 Google Play 更新 WebView；需要单独测试。[C7]
- **Phaser 4 的要求（跨方向接口）**：Phaser 4 的 Canvas 渲染器已弃用，官方明确建议使用 WebGL（大量新特性仅 WebGL 支持）。[P1] Capacitor 的 WebView 下限（Chrome 60）理论上支持 WebGL，但老旧 WebView/低端 GPU 可能缺少扩展或性能不足。**最终最低 WebView 版本应与 Phaser 方向及实机测试共同决定**，不要只看 Capacitor 的 60。
- 建议测试矩阵：Android 8（老 WebView）、Android 10/12/14/17 各一台；低端机（低 RAM/旧 GPU）至少一台；小米/Redmi（HyperOS）、OPPO/一加（ColorOS）、vivo（OriginOS）、华为（无 GMS）如有条件各测；用 `adb shell dumpsys webviewupdate` 或代码读取 UA 确认 WebView 版本。🟡
- 建议在游戏加载前检测 WebGL/WebGL2 能力，不支持时展示友好说明（可以放在 `server.errorPath` 页面或启动页），避免白屏。🟡

### 6.2 低端机性能

- 架构是“WebView + Phaser WebGL”，性能上限低于原生引擎；低端机可能出现掉帧、发热、耗电。
- 建议（🟡 经验/工程实践）：限制 `devicePixelRatio`（Phaser 的 resolution/zoom 或 CSS 像素尺寸）、减少每帧分配与大量粒子/填充率特效、压缩贴图/音频、按场景动态加载、避免大 DOM 覆盖层；对目标最低配机做 30/60 FPS 实测；关注 Android 省电模式下的降频。
- Release 的 R8 优化可能影响依赖反射的代码；本项目如不写原生插件，风险较低，但**必须测试 release 包**，不能只测 debug。[C3]
- 可使用 Chrome `chrome://inspect`（debug 构建）连接 WebView 分析；release 默认关闭调试。[C7]
- 不要依赖 `Canvas` 渲染器作为性能兜底（Phaser 4 中已弃用且新特性不可用）。[P1]

### 6.3 触摸输入与手势

- Phaser 的输入系统基于浏览器 Pointer/Touch 事件，WebView 中同样工作；关键是把浏览器手势关掉：`<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`；CSS 对游戏画布设 `touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;`；避免长按触发选择/上下文菜单；`zoomEnabled` 默认 false（已关闭双击缩放）。🟡（需实机验证具体手势表现）
- 刘海/挖孔/圆角：Cap 9 默认 edge-to-edge，使用 `env(safe-area-inset-*)` 给 HUD 留边；不要再用 `--safe-area-inset-*`（默认 native 模式不再注入）。[C3][C7]
- 系统手势返回：单页游戏默认返回键可能直接退出；如需“再按一次退出/返回菜单”，需要 `@capacitor/app` 的 `backButton` 事件（增加一个官方插件依赖）。是否值得引入由产品决定。🟡
- 键盘、输入法：仅当你做文本输入时需测试；`captureInput` 默认 false，通常够用。[C7]

### 6.4 屏幕方向、分辨率与安全区

- 锁定方向：`AndroidManifest.xml` 的 Activity 设置 `android:screenOrientation`（如 `portrait` 或 `sensorLandscape`）。模板 `configChanges` 已含 `orientation|screenSize|smallestScreenSize|screenLayout|density|...`，方向变化不重建 WebView Activity；但 Phaser 仍需监听 resize 调整画布。[C24][C15]
- 动态方向用 `@capacitor/screen-orientation`；本项目若固定竖屏/横屏就不必引入。
- 分辨率适配：WebView 使用 CSS 像素；Phaser Scale Manager 选 FIT/ENVELOP/EXPAND 并按安全区留边；覆盖 16:9、18:9、19.5:9、20:9、平板 4:3 等比例测试；不要假设固定宽高比。🟡
- 隐藏系统栏做沉浸式：配置 `plugins.SystemBars.hidden: true`（需验证游戏内如何呼出/适配），并处理安全区。🟡

### 6.5 本地存储：`localStorage` / IndexedDB 的持久性（✅ 官方说明 + 🟡 设计建议）

- Capacitor 官方 Storage 指南指出：**`localStorage` 应视为临时数据**——设备空间不足时 OS 可能回收 WebView 的本地存储；`localStorage` 可放少量临时数据。**IndexedDB** 在 Android 上可用 “persisted storage API” 标记持久化（iOS 上更易被清理，本项目只关心 Android）。[C12]
- 替代：`@capacitor/preferences`（原生键值存储，避免上述回收问题，但仅适合小数据；需要新增官方插件）；大数据/多存档需要更完整的方案（IndexedDB 或原生 Filesystem/SQLite 插件）。[C12]
- WebView 的 origin 是 `https://localhost`（默认）。**修改 `androidScheme`/`hostname` 会更换 origin，旧存档直接不可见**；所以发布后不要改这两项。[C19]
- 用户清除应用数据/卸载会清空 WebView 数据；系统备份能否恢复未验证。建议：用 IndexedDB 存主存档 + 请求持久化 + 应用内导出/导入备份（JSON），并把导出失败/清理数据写进用户须知。🟡（存档设计由存档方向最终决定）
- 存档大小：`localStorage` 容量有限（同源约数 MB 级，具体上限随 WebView 版本变化，🟡 未核验）；不要把大存档/大量关卡数据塞 `localStorage`。
- `allowBackup` 默认 true；若启用系统备份，换机/恢复可能带回旧存档（行为未验证），需与“重装后是否保留”的产品预期对齐。[C24]

---

## 7. 替代方案对比与推荐

| 方案 | 复用现有 Phaser+TS+Vite 代码 | 构建工具链 | 运行时 | 离线/本地存档 | 主要代价 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| **Capacitor 9** | ✅ 直接复用，几乎零改动 | Node 24 + Java 21 + Android Studio 2026.1.4 + Android SDK（+Gradle wrapper） | 系统 WebView（Android System WebView） | ✅ 资源打包进 APK；本地存储在 WebView | 安装 Android 工具链；WebView 性能/版本碎片化；2027 开发者验证风险 | **推荐** |
| Tauri 2（Android） | ✅ 前端复用 | **Rust + Android Studio + SDK + NDK + Rust Android targets + C++ Build Tools（Windows 桌面）**；`JAVA_HOME`/`ANDROID_HOME`/`NDK_HOME` [T1] | 同样系统 WebView（Android） | ✅ | 多一套 Rust/NDK 工具链；对纯 Web 游戏没有运行时优势，构建更重；Tauri 在 Windows 桌面上可替代 Electron，但本项目 Windows 已选 Electron（另一方向） | 不作为 Android 首选；若坚持“Tauri 全平台”再评估 |
| React Native | ❌ 需用 RN 重写 UI/逻辑（或套 WebView，等于更重的 Capacitor 壳） | Node + JDK + Android SDK + RN/Gradle | 原生视图 + JS 引擎 | 需自行实现 | 完全重写，成本最高；与“共用 Web 核心”冲突 | 不推荐 |
| Flutter | ❌ 需用 Dart 重写 | Flutter SDK + Android SDK + JDK | Skia/Impeller | 需自行实现 | 完全重写；丢弃 Phaser 代码 | 不推荐 |
| 纯 PWA | ✅ 复用 | 仅 Web 构建；无 APK | 手机浏览器 | 需 Service Worker 缓存；离线可用但受限 | **不产生 APK**；依赖浏览器/HTTPS/安装流程，不满足“交付 APK、文件分享”目标；iOS 限制更多 | 仅作开发预览/备选，不作为交付物 |

**推荐结论：Capacitor 9.2.1 仍是把现有 Web 游戏封装成 Android APK 的最低成本方案。**

理由：

1. **代码复用最高**：同一套 Phaser/TS/Vite 产物，零重写；官方有 Phaser+Capacitor 指引。[C13]
2. **工具链最少**：只需 Node（已有）+ JDK（已有 21/25）+ Android Studio/SDK（缺，补齐即可）；不需要 Rust、NDK、C++ 工具链或新语言。
3. **离线模型简单可靠**：APK 内置资源，无服务器；本地存储由 WebView 提供；不依赖 Play Services。
4. **可渐进发布**：现在 APK 文件分享，未来可切 AAB 上 Google Play，Web 代码不变。
5. **代价明确可接受**：性能上限、WebView 版本碎片化、需要安装 Android 工具链、2027 年开发者验证——这些是所有 WebView 封装方案（包括 Tauri Android）共同面对的，Capacitor 只是工具链最轻的一个。

**何时考虑替代**：如果未来游戏要求接近原生的性能/包体（超大量精灵、复杂物理、低端机 60FPS），WebView 方案会撞天花板，届时才值得考虑引擎迁移（如 Godot/Unity 或原生），但那意味着放弃现有 Phaser 代码，属于后期风险，不是 Stage 0 的选择。

**备选/回退**：若 v9 出现阻断性缺陷，可临时回退 **8.7.2**（维护期至 2027-05-30；需 Node 22+/AS 2025.2.1+/Android 7+；需重新生成工程或按 9→8 降级步骤回退，代价不小）——但截至 2026-12-26 没有理由主动选 v8。🟡

---

## 8. 风险清单与缓解

| # | 风险 | 证据/可能性 | 影响 | 缓解 |
| --- | --- | --- | --- | --- |
| R1 | 本机缺 Android Studio/SDK，现在无法出包 | ✅ 本机检查 | 阻断构建 | 由用户批准后安装 AS ≥2026.1.4 + Platform 37 + Build-Tools 36.0.0 + Platform-Tools；接受许可；本阶段不安装 |
| R2 | JDK 版本不匹配（本机有 8/17/21/25，PATH/JAVA_HOME 未设） | ✅ Capacitor 9 需 JDK 21+；本机 21/25 可用但未配置 | 构建失败（找不到 Java 或版本过低） | 用 Android Studio 自带 JBR；CLI 构建设 `JAVA_HOME=...\jdk-21...` 或 `jdk-25...`；不要用 8/17；文档记录固定版本 |
| R3 | 首次构建需联网下载 Gradle/AGP/AndroidX；国内网络可能慢/失败 | ✅ 依赖来源；本机 HEAD 现均 200；无代理 | 构建慢/失败 | 提前在良好网络预热 `~/.gradle` 缓存；必要时配置代理或可信镜像（🟡 镜像可用性需实测）；不要在生产构建时依赖临时网络 |
| R4 | v9 为新大版本（2026-11-30）可能有新缺陷；R8 在 release 默认开启 | ✅ 版本日期/R8 说明 | 构建或运行期异常 | 锁定 9.2.1；不装额外插件；debug 与 release 都做冒烟测试；必要时临时 `minifyEnabled false`（Play 以后可能要求优化，仅作临时回退） |
| R5 | 发布签名 keystore 丢失/泄露；keystore 被提交到仓库 | ✅ 模板 `.gitignore` 的 keystore 规则默认被注释 | 无法升级、被冒名签名 | 仓库外备份 + 密码管理器；`.gitignore` 加 `*.jks/*.keystore/keystore.properties`；若上 Play 用 Play App Signing 并保管上传 key |
| R6 | 用 `cap build` 默认 `jarsigner`（v1）签名，Android 11+ 可能拒装；默认产出 AAB 而非 APK | ✅ 源码：默认 AAB、默认 jarsigner（SHA1withRSA）；AOSP/Play 要求 targetSdk 30+ 至少 v2 | 朋友装不上/给错文件 | 用 Gradle `signingConfig` 或 `--signing-type apksigner`；明确 `--androidreleasetype APK`；测试安装到 Android 11+ 真机 |
| R7 | WebView 过旧/碎片化导致白屏或性能差 | ✅ 默认最低 Chrome 60；模拟器不更新；Phaser 4 倾向 WebGL | 部分用户无法玩 | 实机测试矩阵；适当提高 `minWebViewVersion`；配置 `server.errorPath` 说明页；启动时检测 WebGL |
| R8 | 2027 年 Android 开发者验证影响 APK 文件分享 | ✅ 官方公告：2026-09-30 四国、2027 全球；未注册应用需 ADB/高级流程 | 2027 年起朋友安装门槛提高、信任下降 | 跟踪官方时间表；提前注册开发者/应用（Full 或 Limited Distribution）或转 Google Play；提供安装说明；关注中国区/GMS 实际情况 |
| R9 | Play Protect 警告、未知来源权限、国产 ROM 安全拦截 | ✅ 未知来源按来源授予；Play Protect 会扫描；ROM 附加限制 🟡 | 朋友不会装/误以为病毒 | 提供图文安装说明；用 release 正式签名；建议通过可信渠道分享；说明“仍要安装”步骤 |
| R10 | Java 17 误用（本机最常见误配） | ✅ Capacitor 9 需 21+ | 构建失败或 warning 后步骤失败 | 环境文档明确 21；设置 JAVA_HOME 后 `java -version` 验证；Studio 用 JBR |
| R11 | 当前会话非管理员，安装 AS/写系统 PATH 可能被拒 | ✅ `net session` 失败 | 安装流程受阻 | 由用户自己在管理员会话完成安装/环境变量配置；本预研不修改系统 |
| R12 | 存档被清/回收/换机丢失 | ✅ 官方指南称 localStorage 视为临时；IndexedDB 可用持久化；清数据/卸载会清 | 玩家进度丢失 | 主存档用 IndexedDB + 持久化请求；应用内导出/导入；必要时评估官方 Preferences/Filesystem 插件；不要只靠 localStorage |
| R13 | 改 `applicationId`/`androidScheme`/`hostname` 导致新应用或存档消失 | ✅ 配置语义 | 无法覆盖升级/丢档 | 首次发布前定稿 appId；发布后不改 scheme/hostname；文档化 |
| R14 | 应用名/图标/启动屏默认占位 | ✅ 模板默认 "My App"、默认图标 | 体验差/不专业 | 发布前替换 `app_name`、图标、启动屏；确认 `@capacitor/assets` 版本（npm 12 需 4.0.0+，本机 npm 11 无此问题）[C14] |
| R15 | 构建工具链体积/磁盘与内存 | ✅ C 盘约 34 GB 可用、内存 16 GB | 安装/构建空间紧张 | 预留足够磁盘；SDK/AVD 可放到空间更大的 E 盘（如可行）；关闭不用的模拟器 |
| R16 | 国内应用商店合规成本 | 🟡 未核验 | 上架周期长/费用 | 本阶段不走上架；朋友间 APK 分享为主；将来再评估 |
| R17 | 网络插件/远程资源悄悄破坏离线 | ✅ 模板默认含 `INTERNET`；CDN 资源很常见 | 飞机模式下白屏/功能缺失 | 删除 INTERNET（验证后）；CSP；离线测试；CI 检查 dist 中无 http(s) 外链 |
| R18 | 缺少 Git 导致变更/密钥管理混乱 | ✅ 本机无 Git | 误提交密钥、不可追溯 | 后续安装 Git 或至少手工备份；keystore 不进仓库；`.gitignore` 生效 |

---

## 9. 仍待验证的清单（按优先级）

1. **实际构建与安装**：环境补装后，跑通 debug → release 构建、安装到 Android 11+ 真机、验证可用（本轮按边界未执行）。
2. **删除 `INTERNET` 后是否仍正常离线启动**（本轮未验证；推断可行）。
3. **Phaser 4 + 目标低端机/老 WebView 的实际帧率与 WebGL 兼容性**（需 Phaser 方向 + 真机测试共同确定 `minWebViewVersion`；本轮只确认 Capacitor 侧最低 60 与 Phaser 4 倾向 WebGL）。
4. **Android Studio 2026.1.4 实际自带 JBR 版本**（第三方信息 25.0.3）；安装后以 Help > About 确认。
5. **`npx cap build` 在 Windows 上能否正确定位 `gradlew.bat`**、默认 jarsigner 产物在 Android 11+ 的安装表现（建议直接用 `gradlew.bat` 与 `apksigner`/signingConfig）。
6. **2027 开发者验证在中国大陆/无 GMS 设备上的实际执行方式与时间**（官方为全球 2027 年推进；具体到国内机型 🟡）。
7. **`allowBackup=true` 时 WebView 数据是否被 Auto Backup 备份**（影响重装/换机存档行为）。
8. **国产 ROM（HyperOS/ColorOS/OriginOS/EMUI）安装未知应用的具体步骤与额外提示**（提供安装说明时验证）。
9. **AAB 校验/Play 上架流程**（若决定上 Google Play 再验证）。
10. **是否需要拦截 Android 返回键**（单页游戏退出行为；需要 `@capacitor/app` 时再评估插件）。

---

## 10. 官方来源链接（核查日期 2026-12-26）

**Capacitor 官方文档**

- [C1] Support Policy（版本状态/维护期；Node、Android Studio、Android 最低版本）— https://capacitorjs.com/docs/main/reference/support-policy
- [C2] Environment Setup（Node 24、Android Studio 2026.1.4、SDK、npm 12 注意事项）— https://capacitorjs.com/docs/getting-started/environment-setup
- [C3] Updating from Capacitor 8 to 9（AGP 9.4.1、Gradle 9.8.2、minSdk 26、compile/target 37、R8、edge-to-edge、Android 17 局域网权限）— https://capacitorjs.com/docs/updating/9-0
- [C4] Installing Capacitor（接入现有 Web 应用、`cap init`/`add`/`sync`）— https://capacitorjs.com/docs/getting-started
- [C5] Android 文档（Android 8+、WebView Chrome 60+、`cap add/open/run android`、模拟器注意）— https://capacitorjs.com/docs/android
- [C6] Configuring Android（applicationId、应用名、权限、本地网络权限）— https://capacitorjs.com/docs/android/configuration
- [C7] Capacitor Configuration（appId/webDir/server/androidScheme/minWebViewVersion/buildOptions/SystemBars 等）— https://capacitorjs.com/docs/config
- [C8] CLI `cap build`（AAB/APK、签名参数）— https://capacitorjs.com/docs/cli/commands/build
- [C9] CLI `cap init` — https://capacitorjs.com/docs/cli/commands/init
- [C10] Development Workflow（`cap sync`、`cap build`）— https://capacitorjs.com/docs/basics/workflow
- [C11] Live Reload（`server.url` 仅开发；Android 17 局域网权限）— https://capacitorjs.com/docs/guides/live-reload
- [C12] Data Storage（localStorage 临时性、IndexedDB persisted storage、Preferences）— https://capacitorjs.com/docs/guides/storage
- [C13] Games / Phaser + Capacitor — https://capacitorjs.com/docs/guides/games
- [C14] Splash Screens and Icons（`@capacitor/assets`）— https://capacitorjs.com/docs/guides/splash-screens-and-icons
- [C15] Screen Orientation — https://capacitorjs.com/docs/guides/screen-orientation
- [C16] Security Best Practices（CSP 等）— https://capacitorjs.com/docs/guides/security
- [C17] CLI Telemetry — https://capacitorjs.com/docs/cli/telemetry
- [C18] Deploying to Google Play — https://capacitorjs.com/docs/android/deploying-to-google-play

**Capacitor 官方源码（GitHub，main 分支 = 9.x）**

- [C19] `ARCHITECTURE.md`（本地服务器/`assets/public`、`server.url`、改 scheme 失效存储、sync 产物、Java 21 编译选项、CI JDK 21）— https://github.com/ionic-team/capacitor/blob/main/ARCHITECTURE.md
- [C20] `android-template/variables.gradle`（minSdk 26、compileSdk/targetSdk 37、AndroidX 版本）— https://github.com/ionic-team/capacitor/blob/main/android-template/variables.gradle
- [C21] `android-template/app/build.gradle`（versionCode 1/versionName 1.0、R8 `minifyEnabled true`）— https://github.com/ionic-team/capacitor/blob/main/android-template/app/build.gradle
- [C22] `android-template/build.gradle`（AGP 9.4.1、google()/mavenCentral()）— https://github.com/ionic-team/capacitor/blob/main/android-template/build.gradle
- [C23] `android-template/gradle/wrapper/gradle-wrapper.properties`（Gradle 9.8.2）— https://github.com/ionic-team/capacitor/blob/main/android-template/gradle/wrapper/gradle-wrapper.properties
- [C24] `android-template/app/src/main/AndroidManifest.xml`（默认 INTERNET、allowBackup=true、Activity 配置）— https://github.com/ionic-team/capacitor/blob/main/android-template/app/src/main/AndroidManifest.xml
- [C25] `android-template/.gitignore`（keystore 忽略规则默认注释、assets/public 忽略）— https://github.com/ionic-team/capacitor/blob/main/android-template/.gitignore
- [C26] `android-template/app/src/main/res/values/strings.xml`（默认 "My App"）— https://github.com/ionic-team/capacitor/blob/main/android-template/app/src/main/res/values/strings.xml
- [C27] `android-template/app/src/main/java/com/getcapacitor/myapp/MainActivity.java`（EdgeToEdge）— https://github.com/ionic-team/capacitor/blob/main/android-template/app/src/main/java/com/getcapacitor/myapp/MainActivity.java
- [C28] `cli/src/tasks/migrate.ts`（"Capacitor 9 requires JDK 21 or higher"）— https://github.com/ionic-team/capacitor/blob/main/cli/src/tasks/migrate.ts
- [C29] `cli/src/android/build.ts`（`cap build` 默认 AAB、`:app:bundleRelease`/`assembleRelease`、jarsigner/apksigner、输出命名）— https://github.com/ionic-team/capacitor/blob/main/cli/src/android/build.ts
- [C30] `cli/src/android/update.ts`（生成 `capacitor.build.gradle`、Java 21 compileOptions）— https://github.com/ionic-team/capacitor/blob/main/cli/src/android/update.ts
- [C31] `cli/src/android/common.ts`（`cap add` 写入 appId/appName/包路径）— https://github.com/ionic-team/capacitor/blob/main/cli/src/android/common.ts

**Android 官方文档**

- [A1] Android Gradle plugin 9.4 release notes（Gradle 最低 9.6.0、SDK Build Tools 36.0.0、JDK 最低/默认 17、最高 API 37）— https://developer.android.com/build/releases/agp-9-4-0-release-notes
- [A2] Gradle 9.8.2 Compatibility Matrix（JVM 17–27）— https://docs.gradle.org/9.8.2/userguide/compatibility.html
- [A3] Java versions in Android builds（JBR、Gradle JDK、JAVA_HOME）— https://developer.android.com/build/jdks
- [A4] Sign your app（keystore、signingConfig、密钥保管）— https://developer.android.com/studio/publish/app-signing
- [A5] About Android App Bundles（2021-08 起新应用需 AAB；AAB 不是直接安装格式）— https://developer.android.com/guide/app-bundle
- [A6] Meet Google Play's target API level requirement（2026-08-31 起新应用/更新 target API 36+）— https://developer.android.com/google/play/requirements/target-sdk
- [A7] Android developer verification 指南（2026-09-30 四国；2027 全球）— https://developer.android.com/developer-verification/guides
- [A8] Android developer verification FAQ（ADB/高级流程；Full/Limited Distribution；25 美元）— https://developer.android.com/developer-verification/guides/faq
- [A9] Resources for app distributors（2027-01 全球推行，七家参与商店）— https://developer.android.com/developer-verification/guides/distributor-resources
- [A10] Android Developers Blog: developer verification rolling out to all developers（2026-03）— https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html
- [A11] Android Developers Blog: Building a safer ecosystem together（2026-06，2027 全球、ADB/高级流程）— https://android-developers.googleblog.com/2026/06/android-developer-verification.html
- [A12] Android Studio Quail 4 | 2026.1.4 release notes — https://developer.android.com/studio/releases/past-releases/as-quail-4-release-notes
- [A13] WebViewAssetLoader API（用 http(s):// 加载本地静态资源）— https://developer.android.com/reference/androidx/webkit/WebViewAssetLoader
- [A14] Publish your app — User opt-in for unknown apps and sources（Android 8+ 按来源授权“安装未知应用”）— https://developer.android.com/studio/publish#user-opt-in-for-unknown-apps-and-sources
- [A15] Use Google Play Protect（非 Play 来源安装的实时检查/未知应用提示）— https://support.google.com/googleplay/answer/2812853
- [A16] Get started with Play Console（25 美元一次性注册费）— https://support.google.com/googleplay/android-developer/answer/6112435
- [A17] APK Signature Scheme（v1/v2/v3；targetSdk 30+ 至少 v2）— https://source.android.com/docs/security/features/apksigning
- [A18] `sdkmanager`（安装包、`sdkmanager --licenses` 接受许可）— https://developer.android.com/tools/sdkmanager

**跨方向参考**

- [P1] Phaser v4.0.0 changelog — Canvas Renderer Deprecated（建议以 WebGL 为主）— https://phaser.io/download/release/v4.0.0/changelog
- [T1] Tauri Prerequisites（Rust、Android Studio、SDK、NDK、Build-Tools、Command-line Tools、JAVA_HOME/ANDROID_HOME/NDK_HOME）— https://tauri.app/start/prerequisites/
- [T2] Tauri 2.0 Stable Release（2024-10-02，桌面 + 移动支持）— https://tauri.app/blog/tauri-20/

---

## 附录 A：本机只读检查记录（2026-12-26）

```text
node -v                      → v24.23.0
npm -v                       → 11.21.3
npm config get registry      → https://registry.npmjs.org/
npm view @capacitor/core version      → 9.2.1
npm view @capacitor/cli version       → 9.2.1
npm view @capacitor/android version   → 9.2.1
npm view @capacitor/cli engines       → { "node": ">=24.0.0" }
npm view @capacitor/android peerDependencies → { "@capacitor/core": "^9.2.0" }
npm view @capacitor/core dist-tags    → latest=9.2.1, latest-8=8.7.2, latest-7=7.6.11, latest-6=6.2.4
npm view @capacitor/core time (9.x)   → 9.0.0 2026-11-30; 9.1.0 2026-12-04; 9.2.0 2026-12-11;
                                         9.2.1 2026-12-22

JAVA_HOME                    → （未设置）
ANDROID_HOME                 → （未设置）
ANDROID_SDK_ROOT             → （未设置）
PATH 中 java/jdk/android/gradle/git → （无）
where java/gradle/git/adb/sdkmanager/keytool/studio64.exe → 均未找到

C:\Program Files\Eclipse Adoptium\
  jdk-8.0.512.9-hotspot       → 1.8.0_512
  jdk-17.0.21.10002-hotspot   → 17.0.21.1
  jdk-21.0.13.10002-hotspot   → 21.0.13.1
  jdk-25.0.5.10002-hotspot    → 25.0.5.1
C:\Program Files\Android                → 不存在（无 Android Studio）
C:\Program Files\Java                   → 不存在
C:\Android / C:\android-sdk             → 不存在
%LOCALAPPDATA%\Android\Sdk              → 不存在
C:\Program Files (x86)\i4Android        → 存在（第三方手机助手，非 Android SDK）
%USERPROFILE%\.gradle                   → 不存在
%USERPROFILE%\.android                  → 仅 adbkey、adbkey.pub（2026-12-06）
C:\Program Files\Git\cmd\git.exe        → 不存在（无 Git）

磁盘：C: 33.9 GB 可用；E: 252.3 GB 可用
内存：15.9 GB（空闲约 7.4 GB）
系统：Windows 11 专业工作站版 Insider Preview（10.0.26340）
当前会话管理员：否（net session 失败）
代理变量：HTTP(S)_PROXY 未设置

联网只读 HEAD（均 200）：
  services.gradle.org/distributions/gradle-9.8.2-all.zip
  dl.google.com/dl/android/maven2/com/android/tools/build/gradle/9.4.1/gradle-9.4.1.pom
  repo.maven.apache.org/maven2/
  developer.android.com/studio
```

> 说明：本次核查未执行任何会改变系统/项目的操作；未安装、未构建；`i4Android` 与 `.android/adbkey` 不代表已安装 Android SDK。

## 附录 B：补装环境后的验收命令（未来执行）

```bat
:: 1) 验证 JDK / Node
node -v
java -version                      :: 应为 21 或 25（或使用 Android Studio 的 JBR）
echo %JAVA_HOME%

:: 2) 验证 SDK 组件与许可（sdkmanager 位于 cmdline-tools\latest\bin）
sdkmanager --list_installed
:: 应看到 platform-tools、platforms;android-37、build-tools;36.0.0

:: 3) 验证 Android Studio 与 Gradle wrapper
:: Android Studio ≥ 2026.1.4（Help > About 查看）
cd android
gradlew.bat --version              :: 应显示 Gradle 9.8.2

:: 4) 项目接入后检查
npx cap doctor
npx cap sync android
gradlew.bat assembleDebug

:: 5) 安装到 Android 11+ 真机并离线启动测试（飞航模式）
```

---

**报告结束。** 本文件仅为 Android/Capacitor 方向研究；Phaser 核心、Windows/Electron、存档与离线总体方案以对应方向的报告和主 Agent 汇总为准。
