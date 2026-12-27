# 《班级王朝》Stage 0 技术预研报告

| 项目 | 内容 |
|---|---|
| 阶段 | **Stage 0：技术预研与可行性验证**（未进入开发） |
| 核查日期 | **2026-12-26**（Asia/Hong_Kong，所有「最新版本」结论以此为基准） |
| 工作区 | `E:\班级王朝` |
| 研究方法 | 4 名子 Agent 分方向研究（核心 / Windows / Android / 离线存档与风险）；主 Agent 负责只读环境检查、关键结论复核、整合成稿 |
| 本轮边界 | 未安装软件或依赖、未初始化工程、未创建源码、未运行构建、未修改系统配置；仅新增本报告与 `docs/research/` 下 4 份研究底稿 |
| 证据标注 | ✅ **已验证**：有官方文档、本机只读检查或可复现命令支撑；🟡 **推断**：有依据但未实测；🔴 **未验证**：需后续实测，不能当作结论使用 |

> **关于项目文档**：截至 2026-12-26，工作区根目录**只有** `班级王朝_DSH技术预研任务.md` 一个文件；`AGENTS.md`、`README.md`、`docs/`、`tasks/` **均不存在**。因此本报告不引用、不编造任何已确认的游戏设计；涉及玩法的内容一律标注为「MVP 验证用假设」，须以未来确认的设计文档为准。

---

## 1. 执行摘要与推荐结论

### 1.1 推荐结论（Go / 有条件）

**推荐方案：一套 Web 核心 + 两个原生外壳。**

```
Phaser 4.3.0 + TypeScript 6.0.x + Vite 6.x  →  dist/ 静态产物
        ├─ Windows：Electron 45.8.2 + electron-builder 26.18.0 → NSIS 安装包 + portable EXE
        └─ Android：Capacitor 9.2.1（@capacitor/android + @capacitor/filesystem）→ 签名 release APK
```

**推荐理由（一句话）**：候选技术栈成立且组合成本最低；对一款「重文本、重数值、轻动作」的 2D 校园模拟/策略游戏，Phaser 足够承担「地图/角色/动画/输入/音频」表现层，规则、对话、存档用纯 TypeScript 自研反而更好测试、更少被引擎绑定；Electron 与 Capacitor 都能把同一份 `dist/` 封成独立应用，完全离线可行，但**必须显式关闭若干联网默认项与 Android 云备份**。

**Go 的条件（未满足前不进入正式开发）**：
1. 用户确认本报告推荐的技术栈与版本基线；
2. 用户批准 Stage 1 所需的依赖安装（`npm install` 属「安装软件/依赖」，本阶段未执行）；
3. 用户知晓并接受 Android 的两个外部约束：**2027 年 Android 开发者验证**会影响「直接发 APK 给朋友」的安装方式（§10 R1）；最低支持 Android 8.0（API 26）；
4. 用户接受 Windows 端在不做代码签名时会有 SmartScreen 首次运行警告（§10 R7）。

### 1.2 关键结论清单

- **版本基线（✅，2026-12-26 实查）**：Phaser **4.3.0**（MIT）；TypeScript 最新 7.1.2，建议 **6.0.3**；Vite 最新 8.4.6，建议先锁 **6.x（官方模板基线，最新 6.4.6）**；Electron **45.8.2**（Chromium 156、Node 24.24）；electron-builder **26.18.0**；Capacitor **9.2.1**；`@capacitor/filesystem` **9.0.0**；本机 Node **24.23.0**、npm **11.21.3**。所有版本号均由 `npm view` 与官方发布页核对（§13、§14）。
- **Phaser 适配性（✅/🟡）**：适合，但只能当「2D 表现层引擎」。对话/UI、规则、存档、寻路、日程调度**均无内置**，必须纯 TS 自研；建议「Phaser 画世界 + DOM 叠加层做重文本 UI + 纯 TS 核心规则」。
- **Windows（✅/🟡）**：Electron 合适。用户机器**无需预装运行时**；仅支持 **Windows 10+ x64/arm64**（Win7/8、32 位不可用）。主推 **NSIS 单文件安装包**，副推 **portable 单文件 EXE**；无需管理员权限（默认 per-user）。未签名会有 SmartScreen 提示；是否买证书由用户决定。官方 Electron win32-x64 zip 为 **151.3 MB**（45.8.2），NSIS/portable 预计 90–120 MB 起（未实测，不含游戏素材）。
- **Android（✅/🟡）**：Capacitor 可行，仍是现有 Web 项目封装 APK 的最低成本方案。要求 **Capacitor 9：Node ≥ 24、JDK 21+、Android Studio ≥ 2026.1.4、Android 8.0+（API 26）、compileSdk/targetSdk 37、AGP 9.4.1、Gradle 9.8.2（wrapper 自带）**。本机已有 Node 24 与 JDK 21/25，但**缺 Android Studio、Android SDK、Gradle、Git**，`JAVA_HOME` 未设。构建期需联网下载 Gradle/依赖；**运行期不需要网络**。
- **离线（✅/🟡）**：可做到「启动后完全离线」，但需显式处置：Electron 拼写检查词典默认从 Google CDN 下载、DoH 默认 `automatic`、Chromium 后台网络开关；Capacitor 生产包禁 `server.url`、模板默认带 `INTERNET` 权限与 `android:allowBackup="true"`（用户开启系统备份时，Auto Backup 会把应用数据上传到其 Google Drive，与「存档只在本机」冲突）；Phaser 官方模板 `log.js` 在开发/构建期向 `gryzor.co` 发遥测。离线验收需断网 + 抓包/`netlog`，不能只看代码。
- **存档（🟡，基于官方 Cap 存储说明）**：**不用 localStorage 存整份进度**（Capacitor 官方明确其「必须视为临时数据」）。推荐共享 `SaveRepository` + 两端 `StorageAdapter`：Windows 由主进程 `fs` 写 `userData/saves`（preload + IPC）；Android 用 `@capacitor/filesystem` 写 `Directory.Data`。JSON 信封 + CRC32 + 代数文件名（`slot.<seq>.json`）+ 先写 `.tmp` 再 rename + 每槽保留 3 代 + 1 自动槽 3 手动槽 + 迁移函数链；支持导出/导入 JSON；单机不以防篡改为目标。
- **环境（✅）**：见 §9。结论：**Node/npm/JDK/磁盘/网络满足后续方向**；Android 构建环境与 Git 缺失，需用户批准后在 Stage 2 前安装；本会话**非管理员**。
- **头号风险**：**Android 开发者验证**（2026-09-30 四国生效、2027 年全球推行；未注册开发者的应用安装可能需 ADB 或「高级流程」）——直接关系「APK 文件分享给朋友」这一交付要求（§10 R1）。其次为 Phaser 4 维护可持续性、Android WebView 性能碎片化、存档损坏、离线泄漏。
- **下一步**：单个最小任务 = **Stage 1-A「最小垂直切片 + 可移植存档内核」**（§12）。**本轮未开始任何开发工作。**

### 1.3 任务文档 10 个问题的答案索引

| # | 问题 | 一句话答案 | 详见 |
|---|---|---|---|
| 1 | 推荐整体架构 | Web 核心（Phaser 表现 + 纯 TS 规则）+ Electron + Capacitor 双外壳；平台差异收敛到 `platform/` 适配层 | §3 |
| 2 | Phaser/TS/Vite 是否合适 | 合适；Phaser 4.3 + TS 6 + Vite 6（官方模板基线）；不必换引擎，Godot 4.8 是最强备选但迁移成本最高 | §4.1 |
| 3 | Electron 是否合适、能产出什么 | 合适；NSIS `.exe` 安装包、portable 单文件 `.exe`、zip；MSI 面向企业；不用 nsis-web（安装时联网） | §4.2 / §6 |
| 4 | Capacitor 是否可行、需要什么 | 可行；需 Android Studio ≥2026.1.4、SDK 37、JDK 21+、Node 24；`gradlew.bat assembleRelease` 出签名 APK | §3.3 / §4.3 / §7 |
| 5 | 如何共用核心与资源 | 规则/状态/内容/存档 schema 放 `core/`（不 import Phaser/DOM/Node）；两端只实现存储/设备适配；`dist/` 与 `content/`、`public/assets/` 只维护一份 | §3 |
| 6 | 如何确保离线 | 资源全本地 + 禁止遥测/CDN/更新/登录；Electron 关拼写词典下载、DoH、后台网络；Android 禁 live reload、删 INTERNET（待测）、关 Auto Backup；断网 + 抓包验收 | §8 |
| 7 | 本地存档机制 | SaveRepository + 平台适配（fs / Capacitor Filesystem）；JSON 信封、校验、代数轮转、原子写、迁移链、自动+手动槽、导出/导入 | §8.4 |
| 8 | 目录结构 | `src/core`、`src/game`、`src/ui`、`src/platform`、`content`、`public/assets`、`electron`、`android`、`tests`、`docs`（见 §5 草案） | §5 |
| 9 | 环境已具备/缺少 | 有 Node 24、npm 11、JDK 8/17/21/25、Python、Chrome、252 GB 空闲；缺 Android Studio/SDK/Gradle/Git；JAVA_HOME 未设；非管理员 | §9 |
| 10 | 风险与 MVP | 风险见 §10；Stage 1 最小 Web 切片与存档内核 → Stage 2 双端封装与离线取证 → Stage 3 内容规模化与发布固化 | §11 |

---

## 2. 项目现状与缺失文档

- **已读取**：`班级王朝_DSH技术预研任务.md`（81 行，Stage 0 任务与边界）。
- **不存在**：`AGENTS.md`、`README.md`、`docs/`（本轮新建）、`tasks/`、任何项目源码、`package.json`、游戏设计文档。
- **处理**：按任务文档「若工作区缺少必要的项目文档，先报告缺失并继续可做的技术预研；不要编造项目设定」执行。本轮报告中的玩法示例（如「一天三时段」「一次二选一事件」）仅为**验证技术链路用的占位场景**，不是对游戏设计的提案或修改。
- **本轮新增文件**：
  - `docs/TECHNICAL_RESEARCH.md`（本报告）
  - `docs/research/01-core-phaser.md`（游戏核心方向底稿）
  - `docs/research/02-windows-electron.md`（Windows 封装方向底稿）
  - `docs/research/03-android-capacitor.md`（Android 封装方向底稿）
  - `docs/research/04-offline-save-risks.md`（离线、存档与风险方向底稿）
- 未创建任何源码、空目录占位或依赖目录。

---

## 3. 推荐架构

### 3.1 分层与依赖方向（强制）

```
┌──────────────────────────────────────────────────────────────────────────┐
│                       同一份 Web 产物 dist/（Vite 构建）                    │
│                                                                          │
│  ┌────────────────┐   ┌──────────────────────┐   ┌───────────────────┐   │
│  │  game/ (Phaser)│   │  ui/ (DOM 叠加层)     │   │  main.ts 引导      │   │
│  │ 场景/地图/角色  │   │ 对话/菜单/课表/成绩    │   │ 组装依赖、启动     │   │
│  │ 动画/输入/音频  │   │ 文本密集、可访问性     │   │                   │   │
│  └───────┬────────┘   └──────────┬───────────┘   └────────┬──────────┘   │
│          │  只读状态 / 发送意图   │                        │              │
│          ▼                       ▼                        ▼              │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │              core/（纯 TypeScript，禁止 import phaser / DOM）        │  │
│  │  状态模型 · 规则与回合 · 时间/日程 · 事件与条件/效果 · 内容校验       │  │
│  │  存档 schema/迁移/校验（纯函数）                                   │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│          ▲                                               ▲               │
│          │ 读写存档/设备能力（接口）                        │               │
│  ┌───────┴───────────────────────────────────────────────┴────────────┐  │
│  │                platform/（StorageAdapter / DeviceAdapter）           │  │
│  │   web（开发/测试）  │  electron（IPC → 主进程 fs）  │  capacitor（Filesystem）│
│  └────────────────────┴──────────────────────────────┴────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
        │                                                        │
        ▼                                                        ▼
┌───────────────────────┐                              ┌────────────────────────┐
│ Electron 主进程        │                              │ Android 壳（Capacitor） │
│ 窗口/协议/IPC/存档/安全 │                              │ MainActivity + WebView │
└───────────────────────┘                              └────────────────────────┘
```

**依赖规则**：
1. `core/` 不得 import `phaser`、DOM、Node/Electron/Capacitor API，只含纯数据与纯函数；可在 Node 中直接单测。
2. `game/`、`ui/` 只读 `core` 状态、向 `core` 发送意图（如 `{type:'CHOOSE_OPTION', optionId}`）；不在渲染循环里写规则。
3. `platform/` 只实现接口，不反向依赖 `game/`；平台差异全部收敛在这里。
4. `content/`（事件、台词、课表、数值表）为数据驱动，构建/测试期做 schema 校验；不把文案硬编码进场景。
5. 两端共用同一份 `dist/`；**不允许**出现只在某一端存在的业务规则分支。

### 3.2 关键设计决策

| 决策 | 选择 | 理由 / 代价 |
|---|---|---|
| 引擎定位 | Phaser 4 只做「世界表现」 | 规则层可测试、可替换；代价是自研对话/UI/寻路/存档（本就是核心工作量） |
| 重文本 UI | HTML/CSS 叠加层（独立 DOM 层）而非全部用 Phaser Text | 中文排版、滚动、可访问性、输入更稳；代价是需处理与画布的坐标/缩放对齐（🔴 需实测） |
| 存档 | 纯 JSON 信封 + 平台文件适配器 | 不依赖 WebView 的易失存储；与单机、可导出、可迁移的目标一致 |
| 状态管理 | 单一 `GameState` + 纯函数 reducer/命令 | 便于单测、回放、迁移；避免散落在场景中的可变状态 |
| 事件/对话 | 自研数据驱动（条件、效果、选项、回退） | 无内置方案；先做最小可用集 |
| 随机性 | 可注入 seed 的伪随机 | 存档可复现、测试稳定 |
| 渲染策略 | WebGL 为主，Canvas 仅兜底；首版不用 GPU 层/滤镜/光照 | Android WebView 兼容与性能风险最高的部分延后 |
| 平台外壳 | Electron（Win）+ Capacitor（Android） | 无重写；Windows 无需运行时；Android 复用 WebView |
| 构建 | 渲染层 Vite；主进程/preload 用 tsc 或 electron-vite；Android 用 Gradle wrapper | 工具链常规；具体脚手架在 Stage 1/2 验证 |

### 3.3 版本基线（建议在 Stage 1 锁定并写进 lockfile）

| 组件 | 建议版本 | 依据 / 备注 |
|---|---|---|
| Node.js | **24.23.0（本机现有）** | 满足 Capacitor 9 的 Node ≥ 24；Vite 6/8 均可运行 |
| `phaser` | **4.3.0（精确锁定）** | 最新稳定（2026-12-10，MIT）；Phaser 3.90 很可能是 3.x 终版，不作新项目基线 |
| `typescript` | **6.0.3** | 与 Phaser 4.3.0 自身构建（`^6.0.2`）对齐；备选 5.9.3 / 模板 5.7.2；**暂不用 TS 7.1.x**（新编译器，未验证 🟡） |
| `vite` | **6.4.6（6.x 最新）** | 官方模板基线为 Vite 6.3.1；先不跨大版本，Stage 2 再评估升级 8.x 并显式设 `build.target` |
| `electron` | **45.8.2** | 最新稳定（2026-12-18）；45 线 EOL 约 2027-04-27（暂定） |
| `electron-builder` | **26.18.0** | 当前 stable（27 仍是 alpha，注意官网默认展示 v27 文档，需看 v26 文档） |
| `@capacitor/core` / `cli` / `android` | **9.2.1（三者同版本）** | v9 为 Active（2026-11-30 发布）；`cli` 的 `engines.node >=24` |
| `@capacitor/filesystem` | **9.0.0** | 唯一必需的存档插件；避免引入网络类插件 |
| `@capacitor/preferences` | 9.0.3（**不使用**） | 官方定位小数据、非数据库；不用于整份存档 |

> 版本均为 2026-12-26 的 npm `latest`/官方发布页实查。**官方 Phaser 模板仍钉 `phaser 4.0.0`、Vite 6.3.1、TS 5.7.2**，且带开发/构建期遥测 `log.js`；若使用模板，必须显式升级 phaser 至 4.3.0 并改用 `dev-nolog`/`build-nolog`（或删除 `log.js`）。

---

## 4. 候选方案比较

### 4.1 游戏核心

| 方案 | 双端复用 | 包体/性能 | 离线 | 学习与维护成本 | 导出 Win+Android | 结论 |
|---|---|---|---|---|---|---|
| **Phaser 4.3 + TS + Vite** | 一套 TS 与资源，`dist/` 直供两端（✅） | 框架约 401 KB gzip（官方数据）；2D 性能够用；外壳有额外开销（🟡） | 运行时天然离线；需清模板遥测与外链（✅） | 中低：Web 技术栈、官方模板；但 v4 新、AI 语料偏 v3（✅） | `vite build` → Electron / Capacitor | **推荐** |
| **Godot 4.8** | 一套 Godot 工程、GDScript/C# | 原生性能好、包体中等（🟡 未测） | 原生离线最稳 | 高：换语言/编辑器/资源管线；代码驱动与 AI 协作友好度待验证（🟡） | 官方导出模板直接出 EXE/APK（需 JDK/SDK） | 最强备选；当前迁移成本最高 |
| **PixiJS 8.24 + 自研** | 仅渲染层可共享 | 渲染快、体积小（🟡）；无场景/物理/音频/瓦片/动画管理 | 可做到 | 中高：场景、输入、音频、瓦片、存档全自建 | Web 壳 | 不推荐作首选 |
| **Cocos Creator 3.8.8 / COCOS 4** | 一套 TS 工程 | 原生性能较好 | 可以 | 中高：编辑器重度，版本处于过渡期（🟡） | 编辑器构建 | 不推荐 |
| **Unity 6.7 LTS** | 一套 C# 工程 | 强但重；2D 文本模拟用不上 | 可以 | 高：C#、大编辑器、许可与构建链 | 原生导出 | 过度设计 |
| **纯 Canvas/DOM** | 一套 Web 代码 | 文本/排版强；绘制与资源全自建 | 最易 | 起步低、长期高 | Web 壳 | 不作整栈；**可作 UI 叠加层** |

**结论**：坚持 **Phaser 4.3 + TS + Vite**。风险对冲方式是把规则/存档/内容与引擎解耦——即便未来需要换 Godot 或升级 Phaser，重写的也只是表现层与 UI 管线。

### 4.2 Windows 封装

| 方案 | 优点 | 缺点 / 成本 | 结论 |
|---|---|---|---|
| **Electron 45 + electron-builder 26** | 无需用户预装运行时；NSIS/portable 一等公民；生态成熟；`contextBridge` + IPC 安全模型清晰；本机无 Git 也能本地打包 | 包体大（约 150 MB 级 Electron zip，安装包约 90–120 MB 起，未实测）；内存占用高；不签名有 SmartScreen；Win7/8、32 位不可用 | **推荐** |
| Electron Forge 8.1.2 | Electron 官方工具链，有 Vite+TS 模板 | 官方要求 **Git**（本机缺）；无 NSIS/portable；Squirrel 体验不同；MSI 需预装 WiX | 备选（需先装 Git） |
| Tauri 2 | 包体小、内存低、可用系统 WebView2 | 需 Rust 工具链；依赖 WebView2 运行时（Win10/11 通常有但不保证）；Android 端另有一套要求；项目复杂度上升 | 以后可评估；不作为首版 |
| NW.js | 同样是 Chromium+Node | 生态与打包体验不如 Electron | 不推荐 |
| Godot 原生导出 | 无 WebView 外壳，性能最稳 | 需换引擎/语言，与已选核心冲突 | 仅作引擎整体替换方案 |

**Windows 分发格式对比（electron-builder）**：

| 格式 | 分享便利 | 安装体验 | 离线 | 结论 |
|---|---|---|---|---|
| NSIS 安装包（`..Setup..exe`） | 一个文件 | 默认 one-click、per-user，通常不弹 UAC；有快捷方式/卸载 | ✅（不用 nsis-web） | **主推** |
| portable 单文件 EXE | 一个文件，免安装 | 启动时解压到 TEMP，首次较慢；杀软可能更敏感 | ✅ | **副推** |
| zip | 需解压 | 双击 exe | ✅ | 备用/测试 |
| MSI / MSIX / AppX | 面向企业或商店 | 需管理员或受信任证书 | ✅ | 不采用（除非企业/商店分发） |
| nsis-web | 小引导器 | **安装时需联网下载** | ❌ | 禁用 |

### 4.3 Android 封装

| 方案 | 优点 | 缺点 / 成本 | 结论 |
|---|---|---|---|
| **Capacitor 9.2.1** | 零重写复用 `dist/`；唯一真正需要的插件是 Filesystem；本地资源内嵌 APK，无需服务器；Android Studio 流程成熟 | 需装 Android Studio ≥2026.1.4 + SDK 37；WebView 版本碎片化；JDK 21+；构建期联网；无 GMS 的中国机型受影响较小但需实测（🟡） | **推荐** |
| Tauri 2 Android | 包体小、Rust 后端 | 仍需 Android SDK；Rust + WebView 调试链更复杂；与现有 Web 核心集成成本高于 Capacitor | 不选 |
| React Native / Flutter | 原生渲染与生态 | 需重写 UI 与游戏渲染层，无法直接复用 Phaser；不满足「共用一套逻辑与资源」的成本最低原则 | 不选 |
| Cordova | 与 Capacitor 类似 | 维护与工具链老旧，Capacitor 是其官方继任方向 | 不选 |
| PWA | 无需安装包 | 不是独立 APK，不满足交付要求；安装体验因浏览器而异 | 不选（仅可作开发预览） |

**结论**：**Capacitor 9.2.1**，只加 `@capacitor/filesystem`；不使用 Live Reload、不使用任何远程/推送/地图插件。

### 4.4 构建工具与工程组织

| 方面 | 选择 | 说明 |
|---|---|---|
| 渲染层 | Vite（6.x） | 官方 Phaser Vite+TS 模板可用；注意模板锁定旧版本与 `log.js` 遥测 |
| Electron 主进程/preload 构建 | `electron-vite`（推荐）或 `tsc`/esbuild | 二选一在 Stage 2 定；不混用两套脚手架 |
| 打包 | electron-builder 26.18.0 | 读 v26 文档，不用官网默认的 v27（未发布）文档 |
| Android | `npx cap add android` 生成 Gradle 工程，`gradlew.bat` 构建 | wrapper 自带 Gradle 9.8.2；首次需联网下载分发版与依赖 |
| 测试 | Vitest（core 单测）+ 手工/自动化快速验证 | Stage 1 起引入；本轮未安装 |
| 版本管理 | Git（**本机缺**，建议 Stage 2 前安装） | 不装也不阻断首次构建，但没有版本管理不利于迭代与密钥管理 |

---

## 5. 项目目录结构草案

> 仅为约定草案，**本轮未创建这些目录**；Stage 1 只创建最小必需项，不批量建空目录。

```
班级王朝/
├─ docs/
│  ├─ TECHNICAL_RESEARCH.md          # 本报告
│  └─ research/                      # 4 份方向底稿（已存在）
├─ src/
│  ├─ main.ts                        # 引导：初始化平台适配、启动 Phaser 与 UI
│  ├─ core/                          # 纯 TS，禁止 phaser/DOM/Node
│  │  ├─ state/                      # GameState、派生量、关系/派系/声望
│  │  ├─ rules/                      # 命令/reducer、时间推进、事件效果
│  │  ├─ events/                     # 事件、条件、效果、随机（可注入 seed）
│  │  ├─ save/                       # SaveData 类型、schema、迁移、校验
│  │  └─ content/                    # 内容类型与校验器
│  ├─ game/                          # Phaser 表现层
│  │  ├─ main.ts                     # GameConfig
│  │  ├─ scenes/                     # Boot/Preload/MainMenu/World/...
│  │  ├─ entities/                   # 显示对象封装
│  │  └─ systems/                    # 输入、相机、动画、音频
│  ├─ ui/                            # DOM 叠加层：对话、菜单、课表等
│  └─ platform/
│     ├─ contracts.ts                # StorageAdapter / DeviceAdapter 接口
│     ├─ web/                        # 开发用（IndexedDB，仅开发/测试）
│     ├─ electron/                   # 通过 preload 暴露的桥接
│     └─ capacitor/                  # Filesystem 实现
├─ content/                          # 事件/台词/课表/数值表（数据驱动）
├─ public/assets/                    # 运行时静态资源（地图/图集/音频/字体）
├─ electron/
│  ├─ main.ts                        # 窗口、协议、IPC、安全配置
│  └─ preload.ts                     # contextBridge 白名单 API
├─ android/                          # `npx cap add android` 生成（纳入版本管理）
├─ tests/                            # core 单测、存档夹具、迁移测试
├─ electron-builder.yml
├─ capacitor.config.ts
├─ vite.config.ts
├─ tsconfig.json
├─ package.json / package-lock.json
└─ README.md                         # 命令、版本、已知限制（Stage 1 创建）
```

**约定**：
- `core/` 代码不得出现在 `game/` 依赖图之外的反向引用；CI/测试里可加一条 grep 规则检查。
- 资源只能用相对路径或 Vite `import`；禁止 `/xxx` 根路径与任何 `http(s)://` 运行时资源。
- 存档只存纯数据（不序列化 Phaser 对象、DOM、类实例、函数）；`Date` 用 ISO 字符串，`Map/Set` 用数组，随机数存 seed。
- 内容与文案集中在 `content/`，便于校验、迁移与本地化。

---

## 6. Windows 构建流程概览（命令级；**本轮未执行**）

### 6.1 环境前置

- Node.js 24 + npm 11（本机已有）。
- 纯 JS/TS 工程**不需要** Visual Studio Build Tools；electron-builder 本地打包**不依赖 Git**（Forge 才要求 Git）。
- 首次构建需联网下载 Electron 二进制（本机缓存已有 v43.3.0、v45.0.0，v45.8.2 未缓存）与 electron-builder 工具集（winCodeSign、NSIS 等）；运行期不需要网络。

### 6.2 流程

```bat
:: 1) 安装依赖（Stage 1 由用户批准后执行）
npm ci

:: 2) 构建渲染层（Vite）与主进程/preload（electron-vite 或 tsc）
npm run build

:: 3) 打包 Windows 两格式（以 electron-builder.yml 为准）
npm run dist:win
::   等价于：electron-builder --win nsis portable --x64

:: 4) 产物（路径按配置，典型如下）
::   release/ClassDynasty-Setup-<version>.exe     ← NSIS 单文件安装包
::   release/ClassDynasty-Portable-<version>.exe  ← portable 单文件 EXE
::   release/win-unpacked/                        ← 调试用解包目录
::   不应出现 latest.yml / app-update.yml（离线）
```

### 6.3 打包与安全要点

- `electron-builder.yml` 关键项：`appId`（发布后不要改，否则影响卸载/升级 GUID）、`productName`、`artifactName`、`files`（只含 `dist` 与必要的 `out`）、`asar: true`、`win.target: [nsis, portable]`、`win.icon`、`nsis.oneClick`（默认 true；需要选安装目录时可改 false，代价是体验更复杂）、`nsis.perMachine`（默认 false，即 per-user 免管理员）、`directories.buildResources`。
- **不配置 `publish`**，不装 `electron-updater`，不调用 `autoUpdater` / `crashReporter.start()`；`webPreferences.spellcheck: false`；`app.configureHostResolver({ secureDnsMode: 'off' })`；`session.setProxy({ mode: 'direct' })`；启动前追加 `--disable-background-networking`、`--disable-component-update`、`--disable-domain-reliability`、`--no-pings` 等开关（🟡 实际效果需 `netlog` 验证）。
- 渲染进程安全基线：`contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`（如 preload 仅用 `contextBridge` + IPC 即可满足）、禁止新窗口/外部导航、`setWindowOpenHandler` 拒绝、权限请求拒绝、仅加载包内内容。
- 加载方式：建议用 `app://` 自定义标准协议提供 `dist/`（Electron 官方安全教程不建议生产用 `file://`；Phaser 的 XHR 资源加载在 `file://` 下可能受 CORS 影响 🔴 需实测）。若坚持 `file://`，必须单独验证 Phaser 资源加载与 CSP `'self'` 语义。
- 应用 ID 示例（**待用户确认**）：`appId: "com.classdynasty.game"`，产品名 `班级王朝`。应用名含中文时，可执行文件名/路径仍建议 ASCII（如 `ClassDynasty`）。
- 存档位置：`app.getPath('userData')/saves`（Windows 典型为 `%APPDATA%\<productName>\saves`）。主进程写文件；渲染层只通过 preload 暴露的 `saveList/read/write/remove/export/import` 调用。
- 代码签名：可选。不签名 → 首次运行 SmartScreen「Windows 已保护你的电脑」；Win11 Smart App Control 可能直接拦截。OV 证书约 $150–300/年（新文件仍先警告，靠发布者信誉累积）；EV 自 2024 年起不再免 SmartScreen 警告；Azure Artifact Signing 约 $9.99/月但个人适用地区有限。**是否签名由用户决定**。

---

## 7. Android 构建流程概览（命令级；**本轮未执行**）

### 7.1 环境前置（本机缺失，需用户批准后安装）

| 组件 | 要求 | 本机现状 |
|---|---|---|
| Node.js | ≥ 24 | ✅ v24.23.0 |
| JDK | **21+**（Capacitor 9 明确要求；模板编译目标 Java 21） | 🟡 已装 17.0.21、21.0.13、25.0.5、8.0.512；`JAVA_HOME` 未设、`java` 不在 PATH |
| Android Studio | ≥ **2026.1.4** | ❌ 未安装 |
| Android SDK | `platforms;android-37`、`build-tools;36.0.0`、`platform-tools`；接受许可证 | ❌ 未安装（无 `ANDROID_HOME`、无 `sdkmanager`） |
| Gradle | 9.8.2（wrapper 随模板自带） | ❌ 系统无 Gradle；项目生成后由 wrapper 首次联网下载 |
| Git | 非构建必需，建议安装 | ❌ 未安装 |
| 磁盘 | 安装 + 构建缓存 | ✅ C: 约 34 GB 可用、E: 约 252 GB 可用（空间足够，安装体积未核验） |
| 权限 | 安装 Android Studio 通常需管理员 | ⚠️ 当前会话**非管理员**（`net session` 失败），安装需用户自行以管理员完成 |

> 用 Android Studio 构建时可直接使用其自带 JBR，不依赖 `JAVA_HOME`；命令行构建必须把 `JAVA_HOME` 指向 JDK 21 或 25（**不要用 17/8**）。`npx cap sync android` 会生成 `android/app/capacitor.build.gradle`，其中 `sourceCompatibility/targetCompatibility` 为 Java 21。

### 7.2 流程

```bat
:: 1) 一次性接入（Stage 2，用户批准后执行；包版本需精确锁定）
npm i @capacitor/core@9.2.1
npm i -D @capacitor/cli@9.2.1
npm i @capacitor/android@9.2.1 @capacitor/filesystem@9.0.0
npm run build
npx cap init "班级王朝" "com.classdynasty.game" --web-dir dist
npx cap add android
npx cap sync android

:: 2) 构建环境（Android Studio 或命令行 SDK）
::    sdkmanager "platform-tools" "platforms;android-37" "build-tools;36.0.0"
::    sdkmanager --licenses
::    set JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot
::    set ANDROID_HOME=<Android SDK 路径>

:: 3) 调试 APK（自测用）
cd android
gradlew.bat assembleDebug
:: 产物：android/app/build/outputs/apk/debug/app-debug.apk

:: 4) 发布 APK（对外分享用；需先配置签名）
gradlew.bat assembleRelease
:: 产物：android/app/build/outputs/apk/release/app-release.apk
```

### 7.3 配置与发布要点

- `capacitor.config.ts`：`appId`、`appName`、`webDir: 'dist'`；**绝不设置 `server.url`**；`server.allowNavigation: []`；`android.allowMixedContent: false`；保持 `webContentsDebuggingEnabled` 关闭；`loggingBehavior: 'none'`（发布）。
- Manifest：评估**移除 `android.permission.INTERNET`**（模板默认声明；移除后是否影响 Capacitor 桥与本地资源需实测）并设 `android:allowBackup="false"` + `android:dataExtractionRules`（Android 12+ 的云备份与设备迁移排除）。这是满足「存档只在本设备」的关键改动，Stage 2 必须验证。
- 应用配置：`applicationId` 与签名 keystore 在**第一版发布前定稿**；之后改 `applicationId` 会被视为新应用（无法覆盖升级），改 `androidScheme`/`hostname` 会导致存档读写位置变化。
- Release 签名：用 Gradle `signingConfig`（推荐）或 `apksigner`；**不要用 `cap build` 默认的 jarsigner（v1）**——Android 11+ 可能拒装；`npx cap build android` 默认产出 **AAB**，要 APK 需 `--androidreleasetype APK` 或用 Gradle。AAB 只用于 Google Play 上架，不能直接发给朋友安装。
- keystore 保管：放在仓库外并备份（丢失后无法升级，只能让朋友卸载重装，存档会丢）；`.gitignore` 加入 `*.jks`、`*.keystore`、`keystore.properties`。
- 分享安装注意：设备需 Android 8.0+；Android 8+ 按来源授予「安装未知应用」；Play Protect 可能提示「仍要安装」；国产 ROM 有额外安全确认/纯净模式（需准备图文安装说明）。部分聊天/网盘渠道可能拦截或改写 `.apk`（需备用传输方式）。
- **2027 年 Android 开发者验证（重要，详见 §10 R1）**：未注册开发者的应用在认证设备上可能需 ADB 或「高级流程」才能安装。需在进入发布阶段前决定：注册开发者/应用（Full 或 Limited Distribution）、走参与计划的应用商店，或接受高级流程安装体验。中国大陆首批不在 2026-09-30 生效地区内，但 2027 年全球推行；对无 GMS/未认证机型的影响需持续跟踪（🟡）。
- 构建期联网：首次构建需下载 Gradle 9.8.2、AGP 9.4.1、AndroidX 等；本机已验证 npm/GitHub/Gradle/Maven 地址当前可达（§9）。运行期不需要网络。

---

## 8. 离线设计与本地存档建议

### 8.1 离线目标与声明边界

- **目标**：安装后的游戏在飞行模式/断网环境下完整运行（启动、游玩、读档、存档、导出）；不依赖服务器、账号、云服务、运行时 AI API、CDN、热更新。
- **边界**：构建期下载依赖需要网络，不属于运行时依赖；操作系统自身（Windows Update/SmartScreen、Google Play 服务/WebView 更新、Android 系统备份开关）的网络行为不在应用可控范围，需在产品说明中写清。
- 验收方法必须是**产物 + 运行期取证**（断网启动、DevTools Network、Electron `netlog`、Android 抓包/无 INTERNET 权限运行），不能只看源代码。

### 8.2 离线检查清单

| 层 | 要求 | 证据/级别 |
|---|---|---|
| 构建产物 | 仅本地资源；无 CDN 脚本、远程字体、在线图片/音频；`base: './'` 或自定义协议；无 Service Worker | ✅ 设计约束；需扫描 `dist/`（库内注释/许可证 URL 属白名单） |
| 依赖 | 白名单最小化；不接分析/遥测/广告/远程配置/热更新/推送/地图/登录 SDK | ✅ |
| 代码 | 不写运行时 `fetch`/XHR/WebSocket 到远程；不使用 `new URL('http…')` 资源；不调用在线模型 | ✅ |
| Phaser 模板 | 用 `dev-nolog`/`build-nolog` 或删除 `log.js`（否则开发/构建期向 `gryzor.co` 发送模板名/环境/Phaser 版本） | ✅ 官方模板 README |
| Electron | `webPreferences.spellcheck: false`（否则可能从 Google CDN 下载 Hunspell 词典）；`app.configureHostResolver({ secureDnsMode:'off' })`；`session.setProxy({ mode:'direct' })`；追加后台网络禁用开关；不调用 `crashReporter.start()`、`autoUpdater`；不配置 `publish`；不使用 `file://`（优先 `app://`）；CSP；`webRequest.onBeforeRequest` 拦截 http(s)/ws；拒绝外部导航与新窗口 | ✅ API 行为；🟡 实际触发需 netlog |
| Capacitor/Android | 生产配置无 `server.url`；评估删除 `INTERNET`；`allowBackup=false` + `dataExtractionRules`；不接 Appflow/Capgo 热更新；只用 Filesystem 插件；发布构建关闭 WebView 调试与日志 | ✅ 模板/官方文档；🔴 删权限后的运行需实测 |
| WebView/系统 | System WebView 自身可联网、可更新，属系统行为；应用层以断网运行验证 | 🔴 平台行为 |
| CSP | 建议：`default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; child-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`（`connect-src 'self'` 是因为 Phaser Loader 用 XHR 读本地资源；Electron 用响应头可加 `frame-ancestors 'none'`） | 🟡 需实测资源加载不被阻断 |

### 8.3 存储机制对比

| 机制 | 容量/性能 | 持久性 | 双端 | 结论 |
|---|---|---|---|---|
| localStorage | 小（约 5 MB），同步 | Capacitor 官方明确「必须视为临时数据」，系统可能回收；清应用数据即丢 | 双端可用但不可靠 | **不用于整份存档**（可用于 UI 偏好等可丢数据） |
| IndexedDB | 较大、异步 | 比 localStorage 稳，但 Android 上可用持久化 API 标记；清数据仍丢 | 双端可用 | 可作 **Web 开发/测试** 适配器，不作最终主存 |
| Capacitor Preferences | 小数据、键值 | 原生存储，避免 Web 回收；官方称「仅适合小量数据」 | 仅 Android | 不作整份存档；可用于设置 |
| **Capacitor Filesystem** | 文件、适合 JSON 存档 | 应用私有目录，不随 WebView 回收 | 仅 Android | **Android 推荐**（`Directory.Data`） |
| **Electron 主进程 fs** | 文件、无配额问题 | 应用数据目录，用户可见可控 | 仅 Windows | **Windows 推荐**（`userData/saves`） |

### 8.4 存档可靠性设计（推荐）

- **信封**：`{ magic, formatVersion, schemaVersion, seq, savedAt, gameVersion, checksum, payload }`；`payload` 为纯 JSON 数据。
- **写入**：写 `slot.<seq>.json.tmp` → flush/close → rename 为 `slot.<seq>.json`；**永不覆盖已有代**；成功后清理超过保留数的旧代（每槽保留最近 3 代）。
- **读取**：按 `seq` 降序尝试；校验 `magic`、JSON 可解析、CRC32 匹配、`schemaVersion` 可识别；失败则回退上一代；全部失败给出可读错误与「导出损坏文件/从备份恢复」选项。
- **迁移**：`migrations: Record<number, (data)=>data>`，从存档版本逐级升到当前版本，**不得跳级**；每次 schema 升级补迁移测试与夹具。
- **槽位**：1 个自动槽（按游戏日/关键事件落盘）+ 3 个手动槽；自动存档采用「写临时 + 原子替换」。
- **时机**：关键事件后（上课/放学/考试/剧情节点/派系操作）、场景切换前、应用失焦/切后台时；Android 后台被杀场景需专门测试。
- **导出/导入**：导出即信封 JSON 文件；导入时校验版本并迁移；这是 Windows 与 Android 之间唯一的存档桥接（两端口径不要求互通，但格式可兼容）。
- **大小**：预估 MVP 单槽 20–100 KB，内容规模化后 < 2 MB（🟡 估算，取决于内容量）。
- **防篡改**：非目标。CRC 只防意外损坏，不防修改。
- **接口草图**（示意，Stage 1 才实现）：

```ts
export interface SaveStorage {
  list(slot: string): Promise<number[]>;          // 可用代数 seq
  read(slot: string, seq: number): Promise<string>;
  writeAtomic(slot: string, seq: number, text: string): Promise<void>;
  remove(slot: string, seq: number): Promise<void>;
}

export interface SaveRepository {
  load(slot: string): Promise<LoadResult>;        // 含回退与错误信息
  save(slot: string, state: GameState): Promise<void>;
  listSlots(): Promise<SlotInfo[]>;
  export(slot: string): Promise<string>;          // JSON 文本
  import(text: string, slot: string): Promise<void>;
}
```

- **平台实现**：
  - Electron：主进程 `fs/promises` 写 `app.getPath('userData')/saves`；preload 用 `contextBridge` 只暴露 `save:*` 白名单 IPC；渲染层不直接接触 Node。
  - Android：`@capacitor/filesystem` 写 `Directory.Data` 下 `saves/`；`rename` 原子性以 Filesystem 能力与实测为准（**🔴 需实测**；若 rename 语义不足，用「代数文件 + 校验回退」保证不丢最后一份好档）。
  - Web 开发：IndexedDB 适配器（仅开发/测试），或用内存实现跑单测。
- **Android 云备份**：模板默认 `allowBackup="true"`，Android Auto Backup 可能把存档上传到用户 Google Drive（每应用 25 MB 上限），与「存档只在本设备本地」冲突；应设 `allowBackup="false"` 并按 Android 12+ 要求配置 `dataExtractionRules`（`<cloud-backup>` 与 `<device-transfer>` 排除），代价是失去系统云备份，改由游戏内导出文件备份。Stage 2 用 `bmgr`/Manifest 验证（🔴）。

### 8.5 离线/存档的产品限制（须让用户知晓）

- 无云同步、无跨设备互通、无排行榜、无在线更新、无在线 AI；AI 角色只能本地规则/状态机（本地大模型会显著增加包体与性能风险，本阶段不推荐，需另行评估）。
- 卸载应用/清除应用数据会删除存档；换机需手动导出/导入。
- 没有系统云备份后，玩家需自行导出备份。

---

## 9. 环境检查结果（只读检查；2026-12-26 18:45–18:57）

### 9.1 已具备（✅ 本机实测）

| 项 | 结果 | 说明 |
|---|---|---|
| 操作系统 | **Windows 11 专业工作站版 Insider Preview，10.0.26340，x64** | `ver` 与 PowerShell CIM 查询 |
| CPU / 内存 / GPU | AMD Ryzen 5 5600X（6 核 12 线程）；16 GB 内存（检查时空闲约 6.5 GB）；NVIDIA RTX 5050 | 另有 GameViewer/Parsec/Oray 虚拟显示适配器 |
| 磁盘 | **E: 252.3 GB 可用**（总 800 GB）；**C: 34.0 GB 可用**（总 152.2 GB） | `fsutil volume diskfree` |
| Node.js | **v24.23.0** | 满足 Capacitor 9 的 Node ≥ 24 |
| npm | **11.21.3** | npm registry ping 成功（约 947 ms） |
| Python | 3.14.10 | 辅助用途 |
| JDK | Eclipse Adoptium（Temurin）**17.0.21、21.0.13、25.0.5、8.0.512**，位于 `C:\Program Files\Eclipse Adoptium\` | ✅ 其中 21/25 满足 Capacitor 9；但 **`JAVA_HOME` 未设、`java` 不在 PATH** |
| 网络 | `registry.npmjs.org` 200、`github.com` 200、`services.gradle.org` 200、`maven.google.com` 301、`dl.google.com` 可达（根路径 404 属正常） | 仅代表检查时可达；构建期大文件下载速度未测 |
| 其他工具 | Visual Studio Code、Google Chrome、Python | 非构建必需 |
| 缓存 | `%LOCALAPPDATA%\electron\Cache` 已有 **electron-v43.3.0**（138 MB）与 **electron-v45.0.0**（151 MB）win32-x64 zip；npm 缓存存在 | 45.8.2 未缓存；Electron 官方 45.8.2 zip 为 151.3 MB（官方下载页） |
| 工作区 | `E:\班级王朝`，仅任务 md；`docs/`、`docs/research/` 为本轮新建 | 非 ASCII 路径（风险见 R9） |

### 9.2 缺少 / 未配置（❌）

| 项 | 状态 | 影响 |
|---|---|---|
| Git | **未安装**（`where git` 失败；Program Files 下无 Git） | 不阻断 electron-builder 本地打包；阻断 Electron Forge；不利于版本管理与 keystore 保护 |
| Android Studio | **未安装**（`C:\Program Files\Android` 不存在） | 阻断 APK 构建（Capacitor 9 要求 ≥ 2026.1.4） |
| Android SDK | **未安装**（无 `ANDROID_HOME`、`ANDROID_SDK_ROOT`；无 `%LOCALAPPDATA%\Android\Sdk`；无 `adb`/`sdkmanager`） | 阻断 APK 构建；需 Platform 37、Build-Tools 36.0.0、Platform-Tools 并接受许可 |
| Gradle | **未安装**（无 `gradle`、无 `~/.gradle`） | 项目生成后由 wrapper 首次联网下载 9.8.2，不算阻断，但需网络 |
| 环境变量 | `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT` 均未设置；`java`/`adb`/`gradle` 不在 PATH | 命令行构建前必须配置 |
| 管理员权限 | **当前会话非管理员**（`net session` 失败） | 安装 Android Studio/写系统环境变量需用户以管理员完成 |
| Visual Studio Build Tools | 常见路径未发现（`C:\Program Files\Microsoft Visual Studio*` 不存在） | 纯 JS/TS 工程与 Electron 不需要；仅当引入原生 Node 模块才需要；未做注册表/安装器级核验 |
| electron-builder 缓存 | `%LOCALAPPDATA%\electron-builder\Cache` 不存在 | 首次打包需下载 winCodeSign/NSIS 工具集 |
| pnpm / yarn | 未安装 | 本项目用 npm 即可 |

### 9.3 尚未验证（🔴，本轮按边界未执行）

- `npm install` 与依赖解析是否成功（尤其 TS 6.0.3 × Vite 6.4.6 × Phaser 4.3.0 组合）。
- `tsc --noEmit`、`vite build`、electron-vite 构建是否通过。
- Electron 实际启动、`app://` 协议与 Phaser 资源加载、CSP 是否阻断。
- electron-builder 在 `E:\班级王朝`（中文路径）下能否打包；NSIS/portable 实际体积与启动时间。
- Android Studio/SDK 安装后的 `gradlew.bat` 构建；APK 在真机（Android 8/10/13+）安装与运行；移除 INTERNET / allowBackup=false 后是否正常。
- 双端运行性能数据：首屏时间、帧率、内存、切后台恢复、WebGL 上下文丢失；**零真机/浏览器实测数据**（Stage 0 只做研究）。
- 断网抓包（Electron netlog / Android PCAP）是否真的零外联。
- 代码签名、SmartScreen、杀软误报的实际表现。
- Android 开发者验证在 2027 年对中国大陆及无 GMS 设备的实际执行方式（🟡）。

---

## 10. 风险清单及缓解方案

| # | 风险 | 可能性/影响 | 依据 | 缓解措施 | 验证节点 |
|---|---|---|---|---|---|
| R1 | **Android 开发者验证影响 APK 分享**：未注册开发者的应用在认证设备上安装可能需 ADB/高级流程；2026-09-30 四国先行，2027 年全球推行 | 高 / 高 | ✅ 官方公告与 FAQ | 持续跟踪官方时间表；提前完成开发者/应用注册（Full 或 Limited Distribution）或选择参与商店；准备图文安装说明；Windows 端可先交付；评估「注册账号成本/身份验证」与「高级流程体验」取舍 | 发布前（Stage 2/3 决策） |
| R2 | **Phaser 4 维护可持续性**：官方称团队只剩一人，Phaser 4 可能是无赞助下最后一个大版本 | 中 / 高 | ✅ phaser.io/oss/history | 锁 4.3.0 + lockfile；core 与引擎解耦；只用 MIT 开源版；保留自行打补丁/换引擎（Godot）的可能 | 每次版本复核 |
| R3 | **AI/示例产出 Phaser 3 代码**，在 4.x 跑不通或行为错 | 高 / 中 | ✅ 官方承认 LLM 语料偏 v3 | 只用官方 4.x 文档/类型；官方 Phaser 4 skills（开发期）；建立 v3 禁用 API 检查清单；`tsc` 门禁 | Stage 1 起每次提交 |
| R4 | **Android WebView 兼容/性能**：WebGL 可用性、旧 WebView、低端机帧率、音频手势解锁、上下文丢失 | 中 / 高 | ✅ WebGL1 可用；🔴 无真机数据 | 首版只用标准 TilemapLayer/Sprite/Text；限制 DPR；显式 `build.target`；真机矩阵（至少 1 台低端机）；Canvas 兜底；性能验收 | Stage 1/2 真机测试 |
| R5 | **存档损坏/强杀丢失** | 中 / 高 | Capacitor 官方称 localStorage 可被回收 | JSON 信封 + 校验 + 代数文件 + 原子写 + 每槽 3 代 + 迁移测试 + 导出导入；不用 localStorage 存整份档 | Stage 1 存档内核单测；Stage 2 真机杀进程测试 |
| R6 | **离线被破坏**：拼写词典下载、DoH、后台网络、模板 `log.js`、CDN/字体外链、遗留 `server.url`、Android Auto Backup | 中 / 中 | ✅ Electron 官方文档/模板 README；✅ Android Auto Backup | 按 §8.2 清单逐项关闭；`dist` 扫描；断网 + netlog/抓包验收；CSP；请求拦截 | Stage 1 离线测试；Stage 2 双端取证 |
| R7 | **Windows 未签名**：SmartScreen/杀软误报、Smart App Control 拦截 | 高 / 中 | ✅ Microsoft 文档 | 接受首次提示并写安装说明；或购买 OV 证书（约 $150–300/年，需用户决定）；后续用固定发布者积累信誉；不伪装签名 | 发布前 |
| R8 | **构建环境缺失/构建期联网失败**：Android Studio/SDK 未装；Gradle/Google Maven 下载慢或失败 | 高 / 中 | ✅ 本机检查；✅ 当前网络可达 | 用户批准后安装 AS ≥2026.1.4 + SDK 37；提前预热 Gradle 缓存；必要时配置可信镜像/代理；固定 JDK 21 | Stage 2 前 |
| R9 | **非 ASCII 路径** `E:\班级王朝` 导致 Gradle/electron-builder/NSIS 失败 | 中 / 中 | 🔴 未实测（同类工具历史上出现过问题） | Stage 1/2 首先实测；失败则改用 ASCII 构建目录或设置 `--projectDir`/输出目录；不擅自移动项目 | Stage 1 |
| R10 | **包体大**（Electron 100 MB+）、启动慢、内存高 | 中 / 中 | ✅ Electron zip 151.3 MB | 接受（桌面应用常规）；可用 portable 或 NSIS；做好素材压缩/图集化；不引入冗余依赖；Stage 2 记录真实体积 | Stage 2 |
| R11 | **Keystore 丢失/泄露** | 低 / 高 | 官方签名文档 | 首版前定稿 `applicationId` 与 keystore；仓库外备份 + 密码管理；`.gitignore` 排除；考虑 Play App Signing（若上架） | 发布前 |
| R12 | **重文本 UI/中文字体工作量大**，Phaser Text 性能一般 | 高 / 中 | Phaser 无 UI 框架 | DOM 叠加层；自托管 OFL 字体 + 子集；组件化；先做最小对话系统 | Stage 1 UI 骨架 |
| R13 | **版本漂移**：模板钉 4.0.0/Vite 6.3.1/TS 5.7.2，最新 4.3.0/Vite 8.4.6/TS 7.1.2 | 中 / 中 | ✅ 实查 | 锁定精确版本并在 README 记录；升级走「先测试后升级」；暂不跨 Vite 大版本/TS 7 | Stage 1 环境锁定 |
| R14 | **旧系统不支持**：Win7/8、Windows 32 位；Android 7 及以下 | 中 / 中 | ✅ Electron 平台限制；✅ Capacitor minSdk 26 | 明确最低系统要求（Win10+ x64/arm64；Android 8+）；必要时做适配评估 | 发布说明 |
| R15 | **许可/合规**：字体/图片/音频素材许可；误用 Phaser AE（PolyForm Shield） | 低 / 中 | ✅ MIT vs PolyForm Shield | 依赖白名单只含 npm `phaser`（MIT）；素材逐一记录来源与许可；随游戏附 MIT 声明；不使用 Phaser AE/Game Agent 产物 | Stage 1 许可清单 |
| R16 | **缺少游戏设计文档**：玩法范围、数值与内容未确认，易范围蔓延 | 中 / 中 | ✅ 工作区现状 | 报告中的玩法仅为验证占位；Stage 1 前由用户确认最小玩法范围；不做未经确认的设计扩展 | Stage 1 启动前 |
| R17 | **UI/游戏内功能无意要求联网**（如"在线排行榜"、AI 对话） | 低 / 中 | 任务硬约束 | 任何联网功能一律不做；AI 角色只用本地规则/状态机；新需求先过离线评审 | 每阶段 |

---

## 11. MVP 阶段划分与验收标准

> 范围完全聚焦「验证技术链路」，不添加联网功能、不修改游戏设计。Stage 1 的玩法内容为占位示例，以用户确认的设计文档为准。

### Stage 0 — 技术预研（本阶段，已完成）
- **交付**：本报告 + 4 份方向底稿；环境只读检查；推荐栈与风险。
- **验收**：报告覆盖任务文档要求的全部条目；版本与链接有核查日期；未安装/未构建；等待用户确认。
- **状态**：✅ 完成（除用户确认）。

### Stage 1 — Web 最小垂直切片 + 存档内核（建议的下一个阶段）
**范围（Web 端，不做 Windows/Android 封装）**：
1. 以官方 Phaser Vite+TS 模板为起点（升级 `phaser` 到 4.3.0，删除/绕过 `log.js` 遥测），锁定报告 §3.3 版本。
2. 最小场景：1 张瓦片地图、1 个玩家角色（可移动）、2 个 NPC 占位、1 个可进入的交互点。
3. 最小循环（占位）：1 个游戏日 3 个时段推进；1 个二选一事件；影响 1 个数值与 1 个关系值。
4. `core/` 纯 TS 规则/状态/事件/存档 schema；与 Phaser 解耦。
5. 存档：实现 §8.4 的 `SaveRepository` + Web（IndexedDB）开发适配器 + 内存实现；自动槽 + 1 个手动槽（完整设计为 3 个手动槽，Stage 2 扩展）；损坏回退；导出/导入 JSON。
6. 资源全部本地（含中文字体子集）；`vite build` 产物可离线运行。
7. 单测（Vitest）：规则、事件效果、存档序列化/迁移/回退/轮转。

**验收标准（全部满足才算通过）**：
- [ ] 干净环境 `npm ci` 成功；`npm run build` 退出码 0；`tsc --noEmit` 0 错误。
- [ ] 浏览器打开生产构建：主菜单 → 开始 → 1 天循环 → 事件抉择 → 日终 → 存档 → 刷新 → 读档恢复；无未捕获错误。
- [ ] 断网下完成上述全流程（DevTools Network 无外部请求）；`dist/` 无 `http(s)://` 运行时资源引用。
- [ ] 单测通过且覆盖：状态推进、事件条件/效果、存档读写、版本迁移、损坏回退、代数轮转、导入导出。
- [ ] 存储适配层可替换：core 中无 `phaser`/DOM/Node import（grep 检查通过）。
- [ ] 存档信封与迁移规则写入文档；README 记录运行命令、版本与已知限制。
- [ ] 未引入任何联网/遥测/分析依赖；依赖清单最小化。

### Stage 2 — 双端封装与离线取证
**范围**：接入 Electron 45.8.2 + electron-builder 26.18.0；接入 Capacitor 9.2.1 + Filesystem；真实存档（Windows `userData/saves`、Android `Directory.Data`）；导出/导入；删除/关闭 Android 多余权限与备份；release 签名；离线取证。
**验收标准**：
- [ ] Windows：`electron-builder --win nsis portable` 产出安装包与便携版；在本机与另一台 Win10/11 上安装、启动、游玩、存档、重启读档成功；断网可完整运行；`netlog`/抓包无外部请求；体积记录在文档；SmartScreen 表现记录。
- [ ] Android：`gradlew.bat assembleDebug` 与 `assembleRelease` 成功；release APK 安装到至少 2 台真机（Android 8–10 与 Android 13+，或至少 1 真机 + 1 模拟器）；飞行模式完整运行；重启后存档保留；清除应用数据会丢档（符合预期）；`allowBackup=false` 生效（`bmgr`/Manifest 验证）；`INTERNET` 权限删除后仍可运行（若验证失败则恢复并记录原因）；未知来源安装流程按说明可完成。
- [ ] 双端游戏核心代码与资源零差异；仅 `platform/` 适配器不同。
- [ ] keystore 与 `applicationId` 定稿并安全备份（仓库外）；`.gitignore` 生效。
- [ ] 离线验收记录（命令、截图/日志、设备与 WebView 版本）归档到 `docs/`。
- [ ] 性能基线：记录首屏时间、场景切换、FPS、内存峰值（目标值由用户确认）。

### Stage 3 — 内容规模化与发布固化
**范围**：按确认的游戏设计扩充事件/对话/课表/角色与数值；打开内容管线与校验；固化迁移测试与性能标准；发布流程。
**验收标准**：
- [ ] 内容表 schema 校验通过；新增内容无需改引擎代码。
- [ ] 每个 schema 版本均有迁移测试与夹具；跨 3 个历史版本的升级路径验证。
- [ ] 在目标低端 Android 机上达到约定的性能目标（建议：720p 下 ≥ 30 FPS、首屏 < 5 s，**待用户确认**）。
- [ ] 发布清单：版本号、签名、SmartScreen/杀软说明、安装与存档备份说明、Android 开发者验证状态、许可清单齐全。
- [ ] 断网验收再次通过（回归）。

---

## 12. 下一步建议的单个最小任务

**Stage 1-A：建立 Web 核心最小工程并跑通「1 天循环 + 1 次抉择 + 存档/读档/损坏回退」垂直切片**（不含 Windows/Android 封装）。

- **为什么是它**：用最小成本同时验证三件最大的未知——① Phaser 4.3.0 + TS 6.0.3 + Vite 6.x 的版本组合是否真的可构建；② 「Phaser 表现层 + 纯 TS 规则层」的边界是否清晰；③ 存档契约（信封/校验/代数轮转/迁移/回退）能否成立。不依赖 Android Studio/SDK，可先获得一个可运行、可测试的成果。
- **启动前提**：用户确认推荐技术栈；批准 `npm install`（依赖安装）。
- **输入**：本报告 §3.3 版本表、§3 架构约定、§8.4 存档设计。
- **完成标准**：见 §11 Stage 1 验收清单（全部勾选）；或至少满足其中的构建、可玩回路、离线和存档单测四项硬指标。
- **风险控制**：若 `E:\班级王朝` 中文路径导致构建工具异常，先在 ASCII 临时目录验证，再决定目录策略（不擅自移动项目）。

---

## 13. 团队分工与主 Agent 核验记录

| 角色 | 方向 | 产出文件 | 结论摘要 |
|---|---|---|---|
| `core` 子 Agent | Phaser 4/TS/Vite 引擎选型、替代方案、工程约定 | `docs/research/01-core-phaser.md` | 推荐 Phaser 4.3.0；强调引擎只做表现层；官方模板陈旧且带遥测；Phaser 3 已终版 |
| `windows` 子 Agent | Electron 版本、打包工具、分发格式、签名、安全与离线 | `docs/research/02-windows-electron.md` | Electron 45.8.2 + electron-builder 26.18.0；NSIS 主推、portable 副推；Forge 需 Git；不签名有 SmartScreen |
| `android` 子 Agent | Capacitor 版本、构建环境、签名、APK 分享与开发者验证 | `docs/research/03-android-capacitor.md` | Capacitor 9.2.1；需 Android Studio 2026.1.4+、SDK 37、JDK 21+；2027 开发者验证是关键分发风险 |
| `offline-save` 子 Agent | 离线清单、存储机制、存档可靠性、MVP 与风险 | `docs/research/04-offline-save-risks.md` | 共享 SaveRepository + 平台适配；不用 localStorage 存整份档；Android Auto Backup 与 INTERNET 需处理 |
| `lead`（主 Agent） | 环境只读检查、关键结论复核、整合与成稿 | 本报告 | 见下方核验记录 |

**主 Agent 独立复核过的事实（避免只依赖子 Agent 结论）**：
1. `npm view` 版本：phaser 4.3.0、vite 8.4.6（6.x 最新 6.4.6）、typescript 7.1.2（6.0.3/5.9.3 存在）、electron 45.8.2、electron-builder 26.18.0、@electron-forge/cli 8.1.2、@capacitor/core|android|cli 9.2.1、@capacitor/filesystem 9.0.0、@capacitor/preferences 9.0.3。
2. Electron Releases 页面：stable 45.8.2 / 44.13.3 / 43.10.1；45.8.2 对应 Chromium 156.0.8078.159、Node 24.24.0；46 为 beta。
3. Phaser 4 下载页：4.3.0（2026-12-10）、4.2.1、4.2.0、4.1.0、4.0.0。
4. Phaser 历史页：「Phaser 3.90 very likely the last version」「it's just me left」「Phaser 4 will be the last major release done in this way」。
5. Phaser Vite-TS 模板 `package.json`：phaser 4.0.0、vite ^6.3.1、typescript ~5.7.2；模板 README 明确 `log.js` 向 `gryzor.co` 发模板名/dev-prod/Phaser 版本。
6. Capacitor 支持策略：v9 Active（2026-11-30 发布）、Node ≥ 24、Android Studio ≥ 2026.1.4、Android 8.0（API 26）；v8 维护期至 2027-05-30。
7. Capacitor 环境设置与 Android 文档：需 Android Studio + Android SDK；Android 8+；WebView 需 Chrome 60+；JDK 由 Studio 自带。
8. Capacitor 存储指南：localStorage「必须视为临时数据」、可能被回收；Preferences 适合小量数据。
9. Capacitor 模板 `variables.gradle`：minSdk 26、compileSdk 37、targetSdk 37。
10. electron-builder 目标文档：Windows targets 含 `nsis`、`nsis-web`、`portable`、`msix`、`msi` 等；NSIS `oneClick` 默认 true（文档）。
11. Electron Spellchecker 文档与 API 摘要：Hunspell 词典默认从 Google CDN 下载；DoH `secureDnsMode` 支持 `off/automatic/secure`。
12. Android 开发者验证官方公告/FAQ 摘要：2026-09-30 四国生效、2027 年全球推行；未注册应用可能需 ADB/高级流程。
13. 本机只读检查：Windows 11 Insider 26340 x64；Ryzen 5 5600X；16 GB；E: 252.3 GB 可用、C: 34.0 GB 可用；Node v24.23.0、npm 11.21.3；JDK 8/17/21/25 已装但未进 PATH；无 git/adb/gradle；非管理员；网络可达；Electron 缓存 v43.3.0/v45.0.0。

**未由主 Agent 逐页复核、采信子 Agent 调查的事项（已在各底稿中标明来源）**：electron-builder 各格式的具体细节、Forge 的 Git 前置、SmartScreen/证书价格、Capacitor release 签名细节、Electron `netlog` 触发时机、`app://` 与 Phaser 的兼容性（🔴）等。它们均不改变本报告的推荐结论；进入 Stage 1/2 时按验收项逐项实测。

---

## 14. 官方来源链接（核查日期均为 2026-12-26）

**Phaser / Web 核心**
- Phaser 4 下载与版本：https://phaser.io/download/phaser4 ；4.3.0：https://phaser.io/download/release/v4.3.0
- Phaser 历史与维护状态：https://phaser.io/oss/history
- v4 迁移指南：https://phaser.io/download/release/v4.0.0/changelog/migration-guide
- 官方 Vite+TS 模板：https://github.com/phaserjs/template-vite-ts
- Vite 构建文档：https://vite.dev/guide/build.html
- npm registry（版本查询）：https://registry.npmjs.org/phaser 、https://registry.npmjs.org/electron 、https://registry.npmjs.org/@capacitor%2Fcore

**Electron / Windows**
- Electron 发布页：https://releases.electronjs.org/
- Electron 发布计划：https://releases.electronjs.org/schedule
- Electron 45 博客：https://www.electronjs.org/blog/electron-45-0
- Electron 安全教程：https://www.electronjs.org/docs/latest/tutorial/security
- Electron `session`（拼写词典默认 CDN）：https://www.electronjs.org/docs/latest/api/session
- Electron `app`（DoH `secureDnsMode`）：https://www.electronjs.org/docs/latest/api/app
- Electron 拼写检查说明：https://www.electronjs.org/docs/latest/tutorial/spellchecker
- electron-builder 目标：https://www.electron.build/docs/targets/
- electron-builder NSIS：https://www.electron.build/docs/nsis
- Electron Forge 入门（Git 前置）：https://forge.electronjs.org/getting-started/
- Microsoft 代码签名选项：https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options

**Capacitor / Android**
- Capacitor 支持策略：https://capacitorjs.com/docs/main/reference/support-policy
- Capacitor 环境设置：https://capacitorjs.com/docs/getting-started/environment-setup
- Capacitor Android 文档：https://capacitorjs.com/docs/android
- Capacitor 存储指南：https://capacitorjs.com/docs/guides/storage
- Capacitor 安全指南：https://capacitorjs.com/docs/guides/security
- Capacitor Android 模板 variables.gradle：https://github.com/ionic-team/capacitor/blob/main/android-template/variables.gradle
- Android 开发者验证（2026 年 3 月公告）：https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html
- Android 开发者验证（2027 年扩展）：https://developer.android.google.cn/blog/posts/android-developer-verification-2027
- Android 开发者验证 FAQ：https://developer.android.google.cn/developer-verification/guides/faq
- Android Auto Backup：https://developer.android.com/guide/topics/data/autobackup
- Android 应用签名：https://developer.android.com/studio/publish/app-signing

> 注：官方文档页面会随版本更新；本报告所有链接与结论均以 **2026-12-26** 访问时的内容为准，进入 Stage 1 后应重新核对版本号与支持期。

---

## 15. 仍需用户决定的关键事项（建议最多 1 个问题）

| # | 待决定事项 | 建议 | 影响阶段 |
|---|---|---|---|
| D1 | 确认技术栈与版本基线（Phaser 4.3 + TS 6 + Vite 6；Electron 45 + electron-builder 26；Capacitor 9 + Filesystem） | 按报告推荐 | Stage 1 前 |
| D2 | 是否批准 Stage 1 安装 npm 依赖（以及后续 Stage 2 安装 Android Studio + SDK） | Stage 1 只装 npm 依赖；Android SDK 到 Stage 2 再装 | Stage 1 / 2 |
| D3 | Android 分发策略（2027 开发者验证）：注册开发者/应用、走参与商店、或接受 ADB/高级流程 | 发布前再定；先记录为风险 | Stage 3 |
| D4 | Windows 是否购买代码签名证书 | 先不买，接受首次 SmartScreen 提示 | 发布前 |
| D5 | MVP 最小玩法范围（本报告的「一天循环 + 一次抉择」只是技术占位，不是设计定稿） | 由用户提供或确认设计文档 | Stage 1 前 |
| D6 | Android `applicationId` 与发布 keystore 归属/保管方式 | 首版前定稿；keystore 存仓库外 | Stage 2 前 |

**本轮唯一建议向用户确认的问题**：

> 是否批准按本报告推荐的技术栈，进入 **Stage 1-A（Web 最小垂直切片 + 存档内核）**，并允许我安装该阶段所需的 npm 依赖（不安装 Android Studio/SDK、不进入正式游戏内容开发）？

---

*报告结束。本报告只做技术预研与可行性验证；未开始任何正式开发。等待用户确认后再进入下一阶段。*
