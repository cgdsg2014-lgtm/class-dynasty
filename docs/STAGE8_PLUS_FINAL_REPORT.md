# 《班级王朝》Stage 8+ 全面自主开发与跨平台交付最终报告

生成时间：2026-12-27 凌晨（Asia/Hong_Kong）
工作目录：`E:\班级王朝`
依据：`《班级王朝》超详细自主开发总执行指令.md`（Stage 7，已完整阅读）+ `《班级王朝》Stage 8+ 全面自主开发与跨平台交付总提示词(1).md`（1219 行，已完整阅读）+ Stage 7 实际代码/报告。

> 真实性声明：以下只记录本轮实际执行过的命令、真实生成的产物和真实测试结果；未运行/未验证/被阻塞的项目均显式标注。未执行任何 GitHub 上传、提交、推送、创建仓库、登录或访问邮箱操作。

## A. 项目当前状态（开发前）

- Stage 7 已交付：7 个既有场景（教室/走廊/操场/办公室/家/图书馆/天台，教室为美术基准）、3 位既有同学 A/B/C 的日程与关系、关系四维、NPC 自主计划/拉票/放学找朋友/天台静一静/同地点互动、班长竞选（纲领/演讲/请求支持/放风声/民调/投票/履职/改选）、2 条委托、「三席说服」课堂发言小游戏、低守信流言事件、存档 v3、班级/任务面板；当时 101 项测试通过、Chrome E2E 通过。
- 开发前缺口：无班委团队/多职位、无提案与政策、无罢免与更替、无出勤/纪律/教师反馈、仅 2 条委托且均较简单、仅 1 个小游戏、动态事件较少、无音频系统、无 PWA/iOS 离线、无 GitHub Pages 工作流、无 Capacitor Android 工程、Windows 正式安装包停留在 0.2.0 且上一次重打包失败。
- 本轮目标：在不重绘/不删除既有场景与角色、不改核心方向的前提下，补齐上述高优先级缺口，推进 Windows、Android、iOS PWA 与 GitHub Pages 准备，并作真实验证。

## B. 实际完成内容

### B.1 班级社会模拟 / 职务
- 在既有班长（竞选）之外新增 **3 个职责互不相同的班委职务 + 班委团队**：学习委员、纪律委员、劳动委员。初始/默认班委：A 学习委员、C 纪律委员、B 劳动委员；B 任班长时同时兼管劳动（可见状态如此显示）。
- 获取限制：**每届最多担任一个职务**，班长与委员互斥；委员需到教师办公室自荐（1 AP/2 精力、每时段一次）。条件各不相同：学习委员需学业≥32且守信≥50；纪律委员需守信≥60且体谅≥55；劳动委员需体谅≥55且守信≥50；受聘时会真实替换原负责人并影响其心情。
- 职责/权限并非同一数值加成：
  - 学习委员：教室/图书馆组织学习互助（学业+2、担当+1、A 好感/认可提升、A 心情+2）；在任被动图书馆自习额外 +1 学业。
  - 纪律委员：教室/走廊巡视（守信+1、体谅+1、班级纪律+3、C 认可+1、全体心情+1）；在任被动的每日出勤纪律奖惩与普通学生不同。
  - 劳动委员：教室/走廊组织劳动（体谅+2、守信+1、全体好感+1、全体心情+1）；在任班级服务额外体谅+1。
- 履职：每届目标 3 次，每时段一次、消耗 AP/精力；满 3 次完成后担当+1、全体认可+1、写入 `helped-class` 记忆并公告。任命满 2 天仍 0 进度 → 班主任改任默认人选、玩家失去职位、担当−1、写入教师记录。新任期成立时重新组建（玩家当选班长不兼委员；未当选时可保留原委员职务并重新考核）。

### B.2 班级提案与治理
- 3 项有真实持久效果的提案与政策：
  - 「设立每日自习互助时段」(study-sprint)：通过后图书馆自习永久额外 +1 学业；
  - 「班费与值日公开制度」(fair-duty)：通过当场全体信任+1；以后班级服务额外守信+1、体谅+1、全体好感+1；
  - 「课间运动十分钟」(sports-festival)：通过当场全体心情+4；操场定点投篮结算额外 +1 影响力。
- 流程：在教室提出（1 AP/2 精力；**每届任期只能提出一次**，UI 显示剩余原因）；三位同学各自按风格（A 学风/B 利益与气氛/C 公平）、好感/信任/认可、记忆、心情（以及玩家任班长时的 +0.5）独立计算并给出支持/反对/观望与分数理由；2 票及以上通过。
- 结果：通过 → 写入 `council.policies`、支持者认可+1、担当+2、体谅+1，政策真实生效；失败 → 不入政策、担当−1、消耗 AP/精力，写入“未能通过”动态，后续可选其他届再提。UI 实时显示每位同学的立场标签与最近一次提案逐人理由。

### B.3 罢免与职位更替
- **玩家对同学B的不信任案**：仅当 B 任班长、任满 2 天（`day - termStartDay >= 2`）、每届一次、在教室提出（1 AP/2 精力）。A/C 按与B的关系温度、自身心情、对玩家综合信任（好感/信任/认可）、记忆与风格独立计算支持与否；B 本人反对。≥2 票支持 → B 被罢免，`politics.holder=null`、进入补选（2 天后放学后，使用既有竞选/投票流程）、写入 `lastRecall` 与动态；失败 → B 留任、担当−1；每届仅一次。UI 展示逐人分数与理由。
- **玩家任班长的自动监督**：任满 2 天后若履职评价 `approval ≤ 35`，同学们自动发起不信任案（每届最多一次）；≥2 票支持则罢免玩家、 2 天后补选，失败则留任并公告；无随机。评价来自履职进度、失约/兑现、出勤等真实行为。
- 委员更替：长期零履职由班主任改任（见 B.1）；改选时同步班委团队。政策持久保留。补选与改选均复用既有 `resolveElection` 计票与任职逻辑。

### B.4 NPC 社交、关系与差异化
- 保留 Stage 7 的自主计划、拉票、放学找朋友、天台独处与同地点互动；本轮新增：同学在提案中按各自风格基础值与关系独立判断；对 B 的罢免中 A/C 的权重与风格修正不同；被委员替换的 NPC 心情下降；老师会注意到委员履职；教师反馈按纪律/出勤/职务给出不同评语；新增周五放学后支持者小聚事件。
- 既有四维关系、心情、记忆、行为评价全部继续参与新系统（提案、委员受聘/替换、罢免、教师反馈）。

### B.5 日常循环：上课/迟到/缺席/纪律/教师反馈
- 上午到班：在教室开始一天（或更早在教室）→ 准时；上午中途才进教室 → 迟到；上午结束仍未签到 → 缺席。结算发生在每天上午→下午的时段推进。
- 真实后果：准时纪律+1（纪律委员额外出勤被动）；迟到纪律−3（纪律委员−2）、担当−1、C信任−1；缺席纪律−6（纪律委员−4）、守信−2、担当−1、A/C信任−1、在任班长评价−2；写入 `school.attendance`（最近 30 条）、教师记录与班级动态。读存档后由 `reconcileState` 保留。
- 教师办公室：「向班主任了解表现」（1 AP、每时段一次）按纪律/出勤/当前职务/履职进度/班长身份生成具体评语与教师记录；纪律≥80 且近 5 次无缺席且守信≥55 时担当+1；纪律<45 或近 5 次缺席≥2 时守信−1；其余仅反馈不加数值，避免刷取。
- 日常循环：上午出勤/课堂 → 下午自习/社团式场景活动/竞选 → 放学后自主活动/小聚 → 次日重置；家庭休息仍用既有休息行动，无新增货币或强制机制。

### B.6 任务（委托）扩展
- 委托由 2 条增至 **4 条**，目标类型与后果不同：
  - 既有「一起整理笔记」(A，图书馆自习1次，期限2天)、「把话带到」(C，找B交谈，期限2天)；
  - 新增「考前互助」(A，图书馆自习 **2 次**、期限3天；奖励学业+3/守信+1/担当+1/A关系与学习记忆；失约扣守信/A信任与认可并记失约)；
  - 新增「给班级活动热场」(B，**操场定点投篮取得 B 级以上**、期限3天；奖励影响力+1/担当+2/B好感+4信任+3认可+3、A-B关系+2、B记忆；失约扣担当−1/B好感与信任、记失约)。
- 仍为对话接取（各耗 1 AP）、自动推进、跨日逾期结算、不重复接取/结算；UI 任务面板列可接取/进行中/历史。

### B.7 小游戏：新增「定点投篮」（操场）
- 在「三席说服」基础上新增第二类真实可玩小游戏「定点投篮 · 课间投篮」：操场、1 AP/精力≥5、每时段一次；退出不扣 AP，结算扣 1 AP/3 精力。
- 5 次出手，三种位置：罚球 1 分/命中半宽 15、中投 2 分/半宽 9、三分 3 分/半宽 6；每次目标中心由种子、出手次数、位置确定性生成（25..75）；实时 `requestAnimationFrame` 力度条来回移动，按「出手」时取当前力度值，|力度−中心|≤半宽即命中；难度随出手次数加快。每球显示目标区间与上次结果；五次后评级 S≥11、A≥8、B≥5、C<5。
- 奖励与联动：S 影响力+3、担当+1、全体心情+2、B 好感+3/认可+2、B `impressed(+2)` 记忆；A 影响力+2、担当+1、B 好感+2/认可+1、B `impressed(+1)`；B 影响力+1、B 好感+1；C 无属性奖励。政策 sports-festival 每次结算再 +1 影响力；写入 `minigames.shoot`（可存档）；触发委托 shoot-grade（用于「给班级活动热场」）；B 的认可/好感进入竞选投票。
- UI：全屏像素风弹窗、三条位置瞄准条、实时力度条、大号触屏按钮、逐球记录与评级页；移动端单列/自适应（390×844 实测）。

### B.8 事件系统
- 保留每周班级议事会（周五下午）/随堂小测（周四上午）与低守信流言事件（周三下午、守信≤42）。
- 新增「周五放学后的小聚」(class-gathering)：周五放学后且支持者≥2 触发（每个存档一次）；三选项：去操场小聚（全体好感+2、心情+4、两两关系温度+2、精力−2）、改成学习互助（知识+2、A 好感+1/认可+1、C 好感+1/认可+1、A 心情+2、B 心情−1）、先回家休息（精力+2、B/C 心情−1）——效果真实写入状态/记忆/动态。
- Stage 7 的流言、竞选、履职、委员替换、自动罢免等继续作为状态驱动事件运行，无随机刷事件。

### B.9 UI / 视觉与交互
- 抽屉新增「班委团队与履职」「自荐委员」「班级提案与治理」「班长监督与罢免」「日常出勤·纪律·教师反馈」区块；按钮附不可用原因、立场标签、分数理由；政策与班委状态一目了然。
- 新增弹窗「课间投篮」；音频设置区；离线缓存状态显示；HUD/页脚/菜单文案更新。
- CSS：沿用既有墨绿/暖木/金/奶油像素风；新增卡片、进度条、力度条、瞄准区、聚焦描边、按压反馈、按钮禁用过滤、过渡动画、`prefers-reduced-motion` 支持、iOS 安全区（env(safe-area-inset-*)）、全屏抽屉与小游戏 z-index 规范（120 高于移动抽屉 92）。
- 实测桌面 1440×1000 窗口与移动 390×844：无横向溢出；小游戏/抽屉全屏可滚动、按钮≥40–44px。未重绘任何场景或角色。

### B.10 音频
- 新增原创 WebAudio 合成音频系统（无任何外部音频素材/音乐文件）：各场景不同根音的低速五声音阶 BGM（稀疏旋律+贝斯，每 300ms 一步、隐藏页面暂停上下文）+ 12 种合成音效（button click、success、error、win、lose、scene、event、card、shoot、whistle 等）。已接入按钮委托点击、场景切换、行动/对话/事件成功、错误、竞选/履职结果、小游戏结算，以及小游戏/弹窗内部按钮点击音。
- 设置：菜单内「音乐：开/关」「音效：开/关」与主音量滑条（0–100）；设置保存 localStorage（仅本机）；音频默认开但只在首次 pointerdown/keydown/touchstart 后创建并恢复 AudioContext（适配 iOS 手势限制）；页面隐藏时 suspend、可见后 resume；所有节点异常捕获，不影响游戏。
- 实测：真实 Chrome 点击后设置切换、localStorage 写入成功、全套 E2E 0 console error；无头环境无法评估实际听感/音量舒适度，未做真机扬声器测试。

### B.11 iOS 网页版 / PWA
- 新增 `public/manifest.webmanifest`（standalone、图标、主题色、相对 start_url/scope）、原创 PWA 图标 4 个（192/512/maskable-512/apple-touch-180，由 `scripts/pwa/generate_icons.py` Pillow 绘制）；`index.html` 增加 manifest、theme-color、apple-mobile-web-app-capable/status-bar-style/title/apple-touch-icon、viewport-fit=cover 等。
- 生产构建后置脚本 `scripts/pwa/finalize-pwa.mjs` 扫描 `dist` 生成带内容指纹 `sw.js`，预缓存 38 个地址（入口、JS/CSS、字体、全部场景/角色/头像/UI PNG、manifest/icons/.nojekyll）；导航网络优先失败回退应用外壳；静态资源缓存优先；安装 skipWaiting/claim；激活清旧 `class-dynasty-*` 缓存；全部相对 scope URL，支持项目子路径。
- `src/platform/pwa/register-pwa.ts` 仅在生产 http/https 注册；Electron `app://`/开发模式跳过；失败仅提示；`#pwa-status` 显示状态；CSP 增加 `manifest-src 'self'`。Service Worker 不依赖持续服务器，首次联网加载后可离线。
- 验证（真实 Chrome 无头、生产构建）：
  - 桌面根路径：SW active、scope `http://127.0.0.1:4173/`、脚本 `sw.js`；断网 CDP 后 reload → `Phaser 场景已就绪`、`navigator.onLine=false`、canvas 存在、当前位置/美术徽标/班级面板正常 → 离线启动/运行验证通过。
  - GitHub Pages 风格子路径 `http://127.0.0.1:4188/class-dynasty/`：SW scope/脚本/ manifest 均为子路径；断网 reload 后 `online:false`、canvas true、位置“教室”、0 异常 → 子路径离线验证通过。
- **未做真实 iPhone/iPad/Safari 测试**（无设备/无 macOS）；未生成原生 IPA；iOS 真机兼容性、添加到主屏幕实际效果、长期存储被系统清理风险需你部署后实测。本地存档（IndexedDB）与 Web/Windows/Android 逻辑相同但不跨设备同步；建议导出自动档备份。

### B.12 GitHub Pages 部署准备
- `vite.config.ts`：`base: './'`；生产 CSP 增加 manifest-src；静态资源/Phaser/PWA 全部相对路径。
- `.github/workflows/deploy-pages.yml`：push main/master 或 workflow_dispatch → Node 22 `npm ci` → `npm run verify` → upload-pages-artifact dist → deploy-pages（permissions pages:write/id-token:write，concurrency，官方免费 actions）。未执行任何上传。
- `.nojekyll`、`.gitignore`（node_modules/dist/release/release-fix/.tmp/android build/.gradle/*.jks 等）、`docs/GITHUB_PAGES_DEPLOY.md` 完整手动上传/发布/iOS 使用/风险说明。
- 凭据扫描：对 src/docs/electron/scripts 常见 token/私钥/API key/password 模式扫描未见明显凭据；仍未对每一个历史文件做人工审计。公开仓库风险：docs 报告/开发日志、`docs/experiments/`、`handoff/` 历史资料会被公开（dist 构建不包含它们）；未发现 GitHub 登录信息/邮箱验证码/系统凭据。
- 本轮未创建 git 仓库、未 commit/push、未创建 GitHub 仓库、未打开登录页、未访问邮箱。

### B.13 Windows（Electron）
- Electron 45.8.2 / electron-builder 26.18.0 / NSIS + portable / x64 / appId com.classdynasty.game；版本升至 0.3.0。
- 清理依赖（Capacitor/Phaser/Electron 均移到 devDependencies，运行时 app.asar 仅约 3.16 MB）后：`electron-builder --win portable --x64 --publish never` **成功**生成精简 `ClassDynasty-Portable-0.3.0.exe`（111,886,567 字节，SHA-256 `064D9D98C393CBDEADC9A23A72E027BD2BEEA95CDAA08B97393EAEE262629D58`，2026-12-27 02:21）；`release/win-unpacked` 为清理后的最新解包目录。`ClassDynasty-Setup-0.3.0.exe`（141,654,073 字节，SHA-256 `46299F5244FCB6617881EB65F92AEB4083C8F1E870F6372EA227D3F1A1152E0F`，02:08）已生成，应用代码与最终 dist 相同（`index-DD2Mhu6a.js` / `index-DvvkAr5o.css`），但该次构建时 Capacitor 仍在生产依赖中，asar 多打包了 Capacitor CLI 模块，因此偏大；清理后的 NSIS 重打包曾遇到一次 `connect ETIMEDOUT`，未成功覆盖 Setup，当前 Setup 仍为 02:08 版本（功能一致、体积偏大）。旧 0.2.0 Setup/Portable 仍保留仅作历史，不能当最新。
- Electron 主进程/渲染进程/存档未改；本轮没有完整人工点击 Electron 窗口，只做了构建产物检查与启动冒烟（结果见 G）。

### B.14 Android（Capacitor）
- 安装 Capacitor 9.2.1（@capacitor/core、cli、android 均移入 devDependencies，不进入 Electron 生产包）；新增 `capacitor.config.ts`（appId com.classdynasty.game、appName 班级王朝、webDir dist、androidScheme https、背景色）；`npx cap add android` 生成原生工程；`npx cap sync` 已把当前 dist（含 PWA 文件）复制进 `android/app/src/main/assets/public`；AndroidManifest label 班级王朝、权限仅 INTERNET（Capacitor 默认）、configChanges 支持旋转/密度等；package `com.classdynasty.game`，versionName 0.3.0，versionCode 300；minSdk 26 / compileSdk 37 / targetSdk 37 / Gradle 9.8.2。
- 本机初始无 Android SDK/Gradle；本轮下载了 Android commandline-tools 并安装 platform-tools、platforms;android-37.0、build-tools;37.0.0、platforms;android-36、build-tools;36.0.0；官方 Gradle 分发端点超时，使用腾讯镜像下载 Gradle 9.8.2（`android/gradle/wrapper/gradle-wrapper.properties` 当前指向该镜像；如境外构建可改回 services.gradle.org）；在 `android/gradle.properties` 加 `android.overridePathCheck=true` 允许中文项目路径；设置 JDK21/ANDROID_HOME 后 `gradlew.bat assembleDebug --no-daemon` **成功**。
- 产物：`android/app/build/outputs/apk/debug/app-debug.apk`，已复制为 `release/ClassDynasty-Android-debug-0.3.0.apk`（6,299,534 字节，SHA-256 `CC6A06B75A4D113271C3251D4048CE799FC62441ADAA503C8175337AD88C070D`）。aapt2 验证 package/版本/minSdk/targetSdk 正确；APK 内 assets/public 含 index.html、sw.js、manifest、icons、最新 `index-DD2Mhu6a.js`/`index-DvvkAr5o.css`。
- 限制：仅 debug APK（使用调试签名，非上架 release/AAB；无生产 keystore）；**未连接任何 Android 真机/模拟器，也未在 WebView 中启动 APK 实测**；触摸/横竖屏/存档/主要场景在 Android WebView 的实际表现未验证（仅 Web 390×844 视口 + 代码/打包检查）。未产生费用。

## C. 文件修改清单（关键）

新增：
- `src/core/council.ts`（班委/自荐/履职/提案政策/罢免/补选/更替同步）
- `src/core/school.ts`（出勤/纪律/教师反馈）
- `src/core/shoot.ts`（定点投篮规则与结算）
- `src/ui/council-view.ts`、`src/ui/shoot-overlay.ts`
- `src/platform/audio/audio-manager.ts`
- `src/platform/pwa/register-pwa.ts`
- `public/manifest.webmanifest`、`public/.nojekyll`、`public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png`
- `scripts/pwa/generate_icons.py`、`finalize-pwa.mjs`、`check-pwa.mjs`
- `.github/workflows/deploy-pages.yml`
- `capacitor.config.ts`、`android/**`（Capacitor 9.2.1 模板 + gradle.properties 路径开关 + 版本 0.3.0 + 构建产物输出）
- `tests/stage8.test.ts`（20 项）
- `docs/GITHUB_PAGES_DEPLOY.md`、`docs/STAGE8_PLUS_FINAL_REPORT.md`
- `release/ClassDynasty-Android-debug-0.3.0.apk`、`release/*0.3.0*.exe`（真实产物见 G）

修改：
- `src/core/types.ts`：schema v4；新增 council/school/shoot 类型、`shoot-grade` 委托目标、MinigameState.shoot。
- `src/core/defaults.ts`：defaultCouncil/defaultSchool/defaultMinigames.shoot/clampValue、migratedExtensionState 扩展。
- `src/core/state.ts`：v4 校验（council/school/shoot）、reconcile 补全新字段。
- `src/core/save/envelope.ts`：v3→v4 迁移（补 council/school/shoot；保留既有状态）。
- `src/core/engine.ts`：出勤钩子（move/日初/上午末结算）、投票后 syncCouncil、委员更替、自动罢免、政策与学习委员被动、新事件 class-gathering 钩子。
- `src/core/politics.ts`：班级服务与劳动委员/fair-duty 政策联动；既有逻辑保留。
- `src/core/quests.ts`：新增 shoot-grade 目标类型。
- `src/core/content-validate.ts`：允许 shoot-grade 并校验。
- `src/content/quests.ts`（+2 委托）、`dialogues.ts`（A/B 接取选项）、`events.ts`（class-gathering）。
- `src/ui/app.ts`：接入 council/shoot/audio/PWA，按钮音/场景音/成功/失败音、新面板渲染、对话/事件等原逻辑保留。
- `index.html`：PWA meta/manifest/icons、council-panel、音频控件、pwa-status、脚注/提示。
- `src/style.css`：Stage 8 样式、音频控件、投篮界面、安全区、动效/禁用/focus-visible/reduced-motion。
- `src/main.ts`：registerPwa。
- `vite.config.ts`：manifest-src CSP。
- `package.json` / `package-lock.json`：版本 0.3.0；build 追加 finalize-pwa；verify 追加 check:pwa；Capacitor/Phaser/Electron 均 devDependencies；Android scripts。
- `public/icons/*`、`public/manifest.webmanifest` 为新增；没有修改 `public/assets/art/**`、`CampusScene.ts`、`classroomLayout.ts`、`sceneLayouts.ts`。
- `.gitignore`：追加本地/构建产物排除。
- 根目录新增 `capacitor.config.ts`、`.github/`、`android/`。README/DEVELOPMENT_LOG 已按最终状态同步（见仓库文件）。

## D. 测试报告

命令与真实结果：
- `npm run typecheck`：通过。
- `npm test` / `npx vitest run`：**7 个测试文件、121 项全部通过**（classroom-layout 6、scene-layouts 5、content 11、engine 36、save 19、systems 24、stage8 20）。
  - stage8 覆盖：出勤/缺席/迟到、教师反馈、委员自荐限制与学习/劳动履职、零履职更替、学习委员/政策被动、提案投票/通过/失败/政策真实效果、fair-duty 服务联动、罢免条件/成败/每届一次/补选、自动罢免、班委任期同步、投篮目标/命中/难度/评级/结算/政策加成、新委托 a-prep 与 b-showcase、class-gathering 触发/效果/不支持者不触发、v4 新状态存读往返。
  - 最终 `npm run verify` 全链路通过：typecheck、121 项测试、core 边界检查（修复 `src/core/shoot.ts` 局部变量名 window 触发边界误报后通过）、build + finalize-pwa（SW 版本 c3e7f7eb0d3c，38 个预缓存地址）、offline、PWA 检查。
  - 修复过程中真实遇到的问题：v4 新出勤惩罚使旧测试夹具被记迟到/缺席（已更新夹具/路线/期望，不降低产品规则）；提案理由缺失 politician 风格提示（已补）；自荐校验次序导致提示不准确（已调整）；Gradle 首次因非 ASCII 路径失败（`android.overridePathCheck=true` 解决）；Gradle 重编因 PowerShell BOM 失败（改写无 BOM 解决）；Windows 重打包网络/打包器超时（见 G）。
- `npm run check:boundary`：通过（core 为纯 TS，无 Phaser/DOM/Node 平台依赖）。
- `npm run build`：通过；最终前端构建产物 `dist/assets/index-DFiEEQop.js`（注：随后一次 clean build 输出 `index-DD2Mhu6a.js` 为当前 dist 实际，运行 `npm run verify` 会重新生成；以最终 `dist/index.html` 引用为准）、`index-DvvkAr5o.css`、`phaser-6s7KizXu.js`、`FusionPixel12-zh_hans-GgeyiBsk.woff2`；`finalize-pwa` 生成 SW 版本（以最终 dist/sw.js 为准）。
- `npm run check:offline`：通过（生产 CSP、无外链）。
- `npm run check:pwa`：通过（manifest/icons/sw/.nojekyll 齐全、预缓存覆盖 dist 全静态资源、sw 无外链）。
- Chrome 真实生产构建 Stage 8 E2E：**通过**
  - 在线：首屏 → SW active/controller 就绪、`#pwa-status` 显示离线缓存已就绪；音频开关/存储正常；新游戏 → 班级面板含班委团队/提案/日常出勤；点击提出学风提案 → 政策生效、AP 2→1、精力−2；去操场 → 打开定点投篮 → 真实点击 5 次出手 → 出现 C 级结果页 → 离开讲台 → AP 1→0、精力−2、记录正常；下一时段去办公室 → 「向班主任了解表现」成功 → AP 2→1、教师反馈写入面板；
  - 在线请求 57 个，全部本地 127.0.0.1:4173，外部 0，consoleErrors 0；
  - 离线：断网后 reload → Phaser 就绪、online=false、canvas/位置/美术徽标/班级政治面板正常、教师反馈等已保存状态仍在；恢复联网；捕获总请求含离线重载共 114（唯一 78，全部本地），无运行时错误；
  - 移动 390×844：抽屉全屏宽 390（left0/right390）、scrollWidth=390、council 宽 366；投篮 frame [4,4,386,611]、主按钮 336×42 可点；截图见 `docs/assets/stage8/`。
  - 未在浏览器中完整走查的分支：玩家胜选/履职/连任的整条 UI 路径、放风声按钮、流言事件 UI、委员自荐/履职 UI（这些逻辑由 121 项单测覆盖，但未声称已完成浏览器 UI 实测）。
- PWA 子路径专项 Chrome 测试（`/class-dynasty/`）：在线 SW scope/script/manifest 均正确；断网 reload 成功（online:false、canvas true、教室），errors 0、failedOnline 0 → 通过。
- Android Gradle：`gradlew.bat assembleDebug --no-daemon` 最终 **BUILD SUCCESSFUL**（首次成功 2m8s，版本调整后增量 31s）；APK 用 aapt2 dump badging 验证；**未在真机/模拟器运行**。
- Windows：Portable 0.3.0 clean 构建成功；Setup 0.3.0 已构建（含额外 CLI 模块的 02:08 版本）；未进行 Electron 桌面完整人工 UI 实测，详见 G。

## E. iOS PWA

- PWA 完成度：manifest、图标、Service Worker 预缓存/更新/离线回退、iOS meta、安全区、standalone、触摸/竖屏/横屏自适应、音频手势解锁、IndexedDB 本地存档均已实现并接入；桌面 Chrome 和 390×844 视口 + 离线模拟 + GitHub Pages 式子路径离线均实测通过。
- 添加到主屏幕：已配置（manifest + apple-touch-icon + apple-mobile-web-app-capable/title/status bar）；真实 iOS 添加流程**未测试**。
- 离线启动：Chrome 离线模拟已验证；真实 Safari/iOS 离线**未测试**。
- 本地存档：与 Web 相同 IndexedDB；离线读写可用（Chrome 实测保存/离线读取状态）；**不云同步**；iOS 存储清理风险需导出备份。
- 真实 iPhone：**未测试**；无原生 IPA，不能绕过 App Store。剩余兼容性风险：iOS 不同版本对 PWA/SW/IndexedDB 的清理策略、添加到主屏幕后音频恢复、安全区/横竖屏细节需真机确认；未接入 Apple 专属图标启动图。

## F. GitHub Pages

- 是否已准备好：**代码与配置已准备好**（base './'、PWA 相对路径、Actions 工作流、部署文档、.nojekyll、.gitignore）；子路径离线实测通过；**未上传、未线上部署**。
- 工作流：`.github/workflows/deploy-pages.yml` 完成；需 push main/master 或手动 Run workflow；仓库 Settings→Pages→Source 需你手动选 GitHub Actions。
- 手动上传：是，按你的要求全部由你本人完成；本轮未做任何 GitHub 账号操作。
- 预计发布：推送后 Actions 构建/测试/上传→Pages 输出 `https://<用户名>.github.io/<仓库名>/`；免费无需服务器/域名/公网 IPv6。
- 公开仓库风险：历史 docs/实验资料/日志会被公开；未发现凭据；不提交 node_modules/dist/release 等；私有仓库 Pages 可用性取决于套餐，公开仓库免费方案有限额。

## G. 交付状态（严格区分）

已完成（代码/配置/文档）：
- 班委团队/差异化职务/自荐限制/履职/更替；班级提案与政策；玩家发起与自动罢免/补选；出勤纪律教师反馈；2 条新委托；定点投篮小游戏；小聚动态事件；WebAudio 音频；PWA/manifest/SW/图标/离线；GitHub Pages 工作流与文档；Capacitor Android 工程；schema v4 与迁移；UI/样式/移动适配。

已验证（实际运行）：
- typecheck、121 项单测、core 边界、Vite 构建、offline 检查、PWA 产物检查。
- Chrome 生产构建 Stage 8 E2E（桌面 + 移动视口）：全流程在线交互 + 断网离线启动 + 0 consoleErrors；子路径离线专项测试。
- Android Gradle 构建成功，debug APK 包名/版本/assets 检查通过。
- Windows 安装包构建状态见下（以真实文件为准）。

部分完成/未验证：
- iOS 真机 Safari/PWA 未测试；无原生 IPA。
- Android 真机/模拟器运行、WebView 触摸/存档/旋转实测未做；仅 debug APK，未做 release 签名/AAB。
- Electron 桌面外壳的完整 UI/存档/玩法人工实测未进行；仅做构建与（如有）进程启动冒烟。
- 浏览器 UI 未逐项点击的分支：玩家胜选/履职/连任、放风声、流言事件、委员自荐/履职等（单测覆盖）。
- 音频听感/音量舒适度、iOS 音频恢复未实机验证。
- 小游戏/职务/提案/委托数量为合理范围（4 职务含班长、3 提案、2 小游戏、4 委托、5 类事件），未扩展到大量重复内容。

阻塞/外部限制：
- 真实 iPhone/iPad、Android 真机：本机 Windows 无设备/无 macOS/Xcode，无法实机测试。
- GitHub 上传、账号验证：按你的要求必须由你本人手动完成；本轮禁止自动操作。
- 网络偶发：官方 Gradle 分发超时→使用腾讯镜像完成本地构建；electron-builder 重试期间出现连接超时（见下方实际产物状态）。

实际产物状态（最终核对）：
- Windows：`release/ClassDynasty-Portable-0.3.0.exe` **已成功生成精简版**：111,886,567 字节，2026-12-27 02:21:14，SHA-256 `064D9D98C393CBDEADC9A23A72E027BD2BEEA95CDAA08B97393EAEE262629D58`；`release/win-unpacked` 为清理依赖后的最新解包（resources/app.asar 约 3.16 MB）。`release/ClassDynasty-Setup-0.3.0.exe` 已生成：141,654,073 字节，2026-12-27 02:08:13，SHA-256 `46299F5244FCB6617881EB65F92AEB4083C8F1E870F6372EA227D3F1A1152E0F`，包含同一套 Stage 8 应用代码（最终 dist 哈希一致），但当时 Capacitor 还在生产依赖中，asar 多打包了 CLI 模块（体积偏大）；清理依赖后的 NSIS 重打包因连接超时未成功覆盖它。未签名的 debug/portable 首次运行可能出现 SmartScreen 提示。旧 0.2.0 的 Setup/Portable 仍在 release/ 中仅作历史，不应视为新版。**Electron 桌面外壳的完整 UI/存档/玩法人工实测本轮未进行**（未启动桌面窗口进行逐项点击；仅完成 electron-builder 打包与产物存在性/体积/哈希检查，以及 Web 生产构建的等价 E2E）。
- Android：`release/ClassDynasty-Android-debug-0.3.0.apk` 已生成（6,299,534 字节，版本 0.3.0，package com.classdynasty.game，debug 签名），Gradle 构建成功、aapt2/assets 已验证；真机未测。
- Web/PWA：`dist/` 为最新构建，`dist/sw.js` 已生成；可直接静态托管/GitHub Pages。

下一阶段任务（按优先级）：
1. 你本人上传仓库并完成 GitHub Pages 设置与 iOS 真机 Safari/PWA 验收；发现问题按实际浏览器日志修复。
2. 在 Android 真机/模拟器安装调试 APK，验证触摸、横竖屏、IndexedDB 存档、WebAudio；之后配置签名生成 release/AAB。
3. 网络恢复后重跑清理依赖的 Windows 打包（生成精简 Setup+Portable 0.3.0）并做 Electron 桌面/CDP 实测；补完 UI 分支的浏览器自动化（玩家胜选/履职/流言/背刺/自荐与履职）。
4. 如需更多治理深度，可在既有 council/politics 模型上扩充职位或提案，但不得新增场景/角色或改变核心方向。

---

## 追加（2026-12-27 10:20）：角色美术 v8 重制

用户认为角色不好看，并提供两张 GPT 生成角色设定图仅作参考。已对参考图做美术审查、重新绘制四个角色的完整素材并替换进游戏：16×32 四方向 × 四帧行走帧 + 16×22 坐姿帧 + 96×96 对话头像；场景/UI/玩法/存档未改；参考图未直接使用或打包。详见 `docs/CHARACTER_ART_V8_REWORK.md`，预览与游戏内截图见 `docs/assets/characters-v8/`。

---

## 追加（2026-12-27 12:20）：角色美术 v9（GPT 四视图接入）

用户提供并确认 GPT 生成的四角色四视图；已处理为 32×64 行走帧、32×44 坐姿与 96×96 头像并接入游戏，同时将 Phaser 渲染升级为 1024×576 画布 + 相机 zoom 2（世界坐标、碰撞、座位不变）。验证见 `docs/CHARACTER_ART_V9_GPT.md`，截图见 `docs/assets/characters-v9/`。v9 角色/头像为 AI 生成来源、经用户同意后由本项目处理；场景/家具仍为原创程序像素。旧 v8 素材未进入当前构建。

---

## 追加（2026-12-27 12:40）：角色美术 v10（GPT 行走表 + 侧视修正 + 4× 渲染）

角色 sprites 升级为 96×128（4 方向 × 4 帧）、坐姿 96×88、头像 96×96（均由新行走表处理）；侧视迈步帧修正为每帧仅一只可见手（腿部仍摆动，侧视不摆臂）；画布 2048×1152 + 相机 zoom 4，世界坐标不变。详见 `docs/CHARACTER_ART_V10_WALK.md`，截图 `docs/assets/characters-v10/`。
