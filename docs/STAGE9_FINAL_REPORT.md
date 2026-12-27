# 《班级王朝》Stage 9 最终报告

日期：2026-12-27 ｜ 当前版本：**0.4.1（Stage 9 + 9.1 补丁）** ｜ 工作目录：`E:\班级王朝`

> Stage 9 的目标是把“系统已搭建完成”推进到“玩家能自然、持续地玩下去”，并完成真实 UI/平台验证。本报告只记录实际执行过的改动与测试；未做的设备验证明确写入“未验证”。

> **后续更新：Stage 10 已开始，当前 0.4.2（三师映射+横屏侧栏）；阶段进度见 [STAGE10_PROGRESS.md](STAGE10_PROGRESS.md)。本报告的 0.4.1 数据是 Stage 9 的最终交付记录。**
>
> **0.4.1 增补（Stage 9.1，2026-12-27）**：安卓强制横屏（`sensorLandscape`）+ 专用横屏布局；主角可以坐教室空椅子；课堂就座纪律（上课时在教室、下课仍站着：纪律 -1、担当 -1；就座不扣，离开教室探索不追加惩罚）；规则在 Web / Windows / Android 共用。  
> **最新验证**：10 个测试文件 **141 tests**；桌面 1440×900、横屏 844×390 / 740×360、竖屏 390×844 就座/回归 E2E 均 0 console error，离线刷新通过；打包 Electron 0.4.1 启动/自动存档/重启读档 0 console error。  
> **最新产物**：Android debug APK 7,554,872 B（0.4.1 / versionCode 401，`screenOrientation=6` 即 sensorLandscape，资源哈希与 dist 一致）；Windows Setup 0.4.1 123,951,657 B、Portable 112,967,406 B；0.4.0 产物归档在 `release/archive/stage9-0.4.0/`。  
> **当前交付以本增补、第 1.8 节和第 8.1 节为准**；0.4.0 的构建/分享文件已归档，不再作为当前交付。ChatGPT 对 v0.4.1 的整体意见已保存到 [GPT_FEEDBACK_2026-12-27.md](GPT_FEEDBACK_2026-12-27.md)（Stage 10 方向建议，尚未开发）。


## 1. 实际完成的功能与内容

### 1.1 上班/下课与课堂生活（回应用户「老师说在上下课」）
- 新增每日课程表：每周 5 天 × 上午/下午共 10 节课，含科目与班主任课堂台词（`src/content/classLife.ts`）。
- 新增课堂节律：上午/下午为上课中，放学后为课后；跨日=上课铃，上午→下午=下课铃，下午→放学后=放学铃（`src/core/classLife.ts`）。
- HUD 新增「课堂」状态（上课中/放学后）；时段切换时显示上课铃/下课铃/放学铃横幅（z-index 高于抽屉和浮层）并写入记录；点击讲台会根据当前课程显示班主任台词。
- 讲台上方新增「班主任 · 当前课程 · 讲课中」状态牌；玩家在教室上课时持续可见，课后/离开教室隐藏。
- **未加入真实教师人物立绘**：项目当前没有教师/班主任美术素材；用户此前明确“生成其他人物时先叫我”，本轮没有擅自绘制或生成新角色。状态牌是过渡方案，详见第 8 节。

### 1.2 今日指引（新玩家/下一步）
- 新增 HUD「今日」与抽屉「今日指引」面板（`src/core/guidance.ts`、`src/ui/guide-view.ts`）：按当前状态给出可执行的下一步。
- 覆盖：待处理事件、上午未签到、委托期限与委托人当前位置、班长履职进度、班委履职、竞选倒计时/未宣布参选、回教室演讲、争取承诺支持、AP 用完进入下一时段、日常行动建议。
- 每条建议带「现在/尽快/按计划」优先级和可点击动作（打开对应面板、前往某地点、进入下一时段）。
- 首次进入（无自动档）和新游戏后自动打开；桌面/移动端均可操作。
- 「新手须知」折叠区说明 WASD/方向键、E、AP、签到、对话/承诺、委托期限和自动存档时机。

### 1.3 正式内容升级
- 三位 NPC 增加**状态相关问候语**：委托进行中、低守信、高信任、高好感时显示不同开场白；不再永远同一句。
- 每位 NPC 增加一个专属对话选项：
  - A「帮A把笔记按章节理一理」→ 好感/信任/认可；
  - B「和B商量班级活动点子」→ 认可/心情/影响力；
  - C「请C说说班里不公平的事」→ 信任/认可/体谅。
- 新增两位 NPC 的委托（共 6 个委托）：
  - B「和C聊一次竞选」：找 C 交谈；完成提升 B-C 关系温度 +6，失败则失约。
  - C「把值日表问清楚」：在走廊打听消息；完成提升 C 信任/认可与 A-C/B-C 关系、体谅/守信；失败有对应后果。
- 新增两个一次性事件（共 6 个）：
  - 「早读前的值日表」：守信≥55 且至少 1 位支持者时，周二上午触发；可选择与 C 一起反映、替人干活或无视。
  - 「放学前的黑板报」：体谅≥55 且至少 1 位支持者时，周三下午触发；可在复习专题、运动会、先听大家意见之间选择。
- 扩展数据驱动效果：`respect`（认可）、`reputation`（守信/担当/体谅）、`mood`（NPC 心情）；校验器同步支持。对话、事件与委托结果能真实写入这些状态。

### 1.4 核心规则修复（审计发现的真实问题）
- **班级动态反馈丢失**：新增 `newChronicleEntries(after,before)`，用前后重叠而不是长度差识别新增动态，达到 36 条上限后仍能正确弹出/记录结果（原先长度差为 0，日终后所有提示消失）。
- **支持者口径统一**：已承诺支持（pledge）的 A/C 也算支持者；B 是竞选对手，永远不计入支持者（即使好感/信任很高）。与事件门槛、投票和 UI 一致。
- **请求支持防刷**：只在竞选期可用；B 会明确显示“竞选对手不会答应支持你”；同一届已承诺后不可重复刷取。
- **团结纲领**：任何与同学的对话都计入“交流”进度（此前只有 chat/study-together 计入，C 的专属对话不计）。
- **C 放学后找朋友的死分支**：B-C 阈值从 62 调到 55（A-C 仍为 62）；配合新委托的 B-C +6、C 委托等增温路径，B 分支可实际达到；并补充了测试验证计划分支本身。
- B 竞选期放学后计划的原因文案改为“到操场和同学们聊聊，争取更多支持”，不再声称去找 C。
- 内容测试同步更新为 6 个事件 / 6 个委托。

### 1.5 存档、耐久与危险操作
- **每个时段推进后自动存档**（此前只在日终）；页面隐藏/离开（`visibilitychange`、`pagehide`）时如状态有变化再尝试保存。
- 新增存档状态显示（菜单内 `#save-status`）：自动/手动档代数、保存时间、读取失败警告、尚无自动档提示。
- 启动时区分“该槽位没有存档”和真正的读取失败（存储不可用/全部损坏）；后者会显示错误和警告状态，不再静默开新局。
- 写入改为**仅新增**：IndexedDB 用 `add()`、Electron 写前检查目标代、测试存储也强制同一代不可覆盖；防止多标签/多实例静默覆盖同一代。
- 新游戏、读档、导入前新增确认条（可取消）；取消不会改变当前进度。
- 导出改为先保存当前状态再导出，文件名/日志显示代数；新增「复制存档文本」（Android WebView/iOS PWA 无下载文件通道时的备份手段）；手动保存/读取/导出/导入现在都有 toast + 状态提示。
- Electron 的 `cd:save:list` 对 `ENOENT` 返回空数组、其它错误向上抛出；开发运行与安装版分开 userData（`ClassDynasty-Dev` vs `ClassDynasty`）。

### 1.6 UI / 操作 / 移动端
- 事件/对话弹层在 ≤640px 改为**固定底部抽屉**，内部可滚动、标题固定，关闭按钮不再被 16:9 地图裁切；实测 390×844 下关闭按钮可见（`closeVisible: true`）。
- Toast 提升为 fixed + z-index 150，不再被桌面抽屉/移动抽屉遮住。
- 抽屉关闭时设置 `inert`/`aria-hidden`；打开时移除并聚焦当前页签；页签补 `aria-selected`/`tabindex`，面板补 `role=tabpanel`/`aria-hidden`；事件/对话/小游戏容器补 `role=dialog`/`aria-modal`；打开对话时聚焦关闭按钮。
- Esc/Android 返回键统一按层关闭：小游戏 → 确认条 → 对话 → 抽屉 → 回到主画面。
- 委托面板复用 `planForNpc` 显示委托人**此刻**所在地点（不再是写死的周一上午地点）；不显示空的到期提示行。
- 讲台观察文本随当前课程与班主任台词切换。
- 未改动任何现有场景/家具/角色美术；没有重绘、替换或删除素材，也没有切换 v10 的侧面行走版本（仍为用户选定的合成版）。

### 1.7 平台与交付
- **PWA**：预缓存排除 `.nojekyll` 与内部 `_preview.png`；`addAll` 失败后逐项尽量缓存；导航超时 3.5 秒回退缓存；Capacitor 原生壳跳过 Service Worker 注册；尝试请求持久化存储；iOS 提示改为“需真机验证”的诚实表述。
- **Android**：硬件返回键通过 JS `window.__cdHandleBack` 先关闭一层 UI，若已在主画面则 `moveTaskToBack`（保留 WebView 内存，触发保存）而不是直接结束 Activity；关闭 `allowMixedContent`；版本升到 0.4.0/versionCode 400；重新构建 debug APK。
- **Electron**：启动加载失败（`did-fail-load`）时弹错误框并写日志；开发/安装版本分开 userData；单实例锁失败补充退出；写入代前检查存在性。
- **版本**：package/package-lock/UI/config/Android 统一为 0.4.0；旧 0.2.0/0.3.0 安装包与旧 APK 已移到 `release/archive/`，避免误交付。

### 1.8 Stage 9.1 补丁（0.4.1）：安卓横屏 + 课堂就座
- **安卓强制横屏**：`AndroidManifest.xml` 的 Activity 增加 `android:screenOrientation="sensorLandscape"`（aapt 读到值 6），允许正/反两个横向方向；竖屏方向被锁掉。
- **横屏专用布局**：新增 `@media (orientation: landscape) and (max-height: 520px)` CSS——压紧 HUD、隐藏脚注、地图容器按剩余高度让 16:9 画布等比居中、整页禁止滚动；事件/对话固定为底部弹层；宽度 >640px 的横屏抽屉改为侧栏（≤640px 沿用全屏抽屉）。844×390 与 740×360 实测 `docScroll === innerHeight` 且画布为 540×304 / 487×274。
- **主角就座**：`CampusScene` 增加教室空座位检测/可点击区域（点击椅子、靠近按 E）；主角用 v10 坐姿帧（`sit-player`、`char-player-sit-idle-up`）坐在椅子的座位坐标与深度，由椅子贴图遮住下半身；方向键、E、点击椅子/地面起身；点击其他空椅子可换座；若坐了某 NPC 的固定椅子，该 NPC 回到教室时会自动请起并把 App 状态清空。
- **课堂就座纪律**：新增 `applyClassroomStandingPenalty` 与 `advancePeriod(..., { playerSeated })`（可选参数，未传保持旧行为）。当上午/下午结束、玩家结束地点仍在教室且未就座时：纪律 -1、担当 -1，写入教师备注与班级动态；就座不扣，放学后不罚，不在教室时本规则不罚。App 通过 `campus:seat` 与 `CampusView.playerSeatId` 同步座位；`advancePeriod` 在 App 的时段推进中始终传入实际座位状态，桌面 / Electron / Android 共用。
- **提示与可发现性**：讲台状态牌未就座时显示「班主任 · 科目 · 请回座位」，就座后显示「讲课中」；行动面板、今日指引新手须知与新游戏横幅都说明了就座规则与处罚；下课时触发课堂提醒 toast + 动态记录。
- **修复**：`CampusView` 增加 `playerSeatId`；`ApplyView` 在重新渲染（时段推进/行动后）后保持坐姿并同步非法座位；座位状态不是存档字段，0.4.1 仍用 v4 存档（读档/新游戏/换地点回到站立）。
- **同步交付**：Android 0.4.1 与 Windows 0.4.1 重新构建；本轮规则不只 Android，电脑端（Web + Windows）也必须生效。项目版本统一 0.4.1；0.4.0 旧包归档。

## 2. 实际修改的文件

### 新增
- `src/core/classLife.ts`、`src/content/classLife.ts`
- `src/core/guidance.ts`、`src/ui/guide-view.ts`
- `tests/class-life.test.ts`、`tests/guidance.test.ts`、`tests/stage9.test.ts`
- `scripts/e2e/stage9-web.mjs`、`scripts/e2e/stage9-electron.mjs`、`scripts/e2e/stage9-landscape-seat.mjs`、`scripts/e2e/stage9-desktop-seat.mjs`、`scripts/e2e/README.md`
- `docs/STAGE9_FINAL_REPORT.md`
- `docs/assets/stage9/`（上下课、移动端修复、E2E 截图）

### 修改
- 核心/内容：`src/core/types.ts`、`engine.ts`、`social.ts`、`power.ts`、`politics.ts`、`content-validate.ts`；`src/content/config.ts`、`dialogues.ts`、`quests.ts`、`events.ts`
- 界面：`src/ui/app.ts`、`src/ui/quest-view.ts`、`src/style.css`、`index.html`
- 平台：`scripts/pwa/finalize-pwa.mjs`、`scripts/pwa/check-pwa.mjs`、`src/platform/pwa/register-pwa.ts`、`src/platform/web/indexed-db-storage.ts`、`electron/main.cjs`、`android/app/src/main/java/com/classdynasty/game/MainActivity.java`、`android/app/build.gradle`、`capacitor.config.ts`
- 测试：`tests/content.test.ts`、`tests/memory-storage.ts`、`tests/class-life.test.ts`（含 0.4.1 就座罚则用例）
- Stage 9.1：`src/game/CampusScene.ts`、`src/game/view-types.ts`、`src/core/classLife.ts`、`src/core/engine.ts`、`src/ui/app.ts`、`src/ui/guide-view.ts`、`src/style.css`、`android/app/src/main/AndroidManifest.xml`、`android/app/build.gradle`、`package.json`、`package-lock.json`
- 版本/文档：`package.json`、`package-lock.json`、`README.md`、`docs/DEVELOPMENT_LOG.md`、`docs/GITHUB_PAGES_DEPLOY.md` 等

**未修改**：`public/assets/art/**` 全部美术资源、`src/game/**` 场景/渲染/角色加载代码、`src/content/npcs.ts` 日程与身份设定。角色仍是 v10 96×128 / 96×88 / 96×96，侧面仍为 active-composite（合成版）。

## 3. 重要设计决策
1. **不新增存档字段**：本轮功能全部用现有 v4 存档结构承载；避免迁移风险。班级动态反馈修复用前后重叠算法，而不是新增 revision 字段。
2. **支持者定义统一为**：非 B 且“当前届已承诺 OR 达到好感/信任门槛”。这让事件条件与竞选实际投票/请求支持相互一致。
3. **内容正式化用数据驱动效果扩展**，不针对每个事件写特判：`respect/reputation/mood` 进入 core，由校验器与引擎统一处理。
4. **不生成教师角色美术**：遵守用户的“生成其他人物先叫我”约束；用课程表 + 讲台状态牌 + 上下课流程先让课堂“活”起来。教师形象留作用户提供/授权后再接。
5. **自动存档是尽力而为**：每个时段推进一定保存；后台/关闭时仅状态变化才保存（不刷代数）；不承诺进程被强杀时零数据丢失；仍建议手动/导出。
6. **Android 返回键不直接退出**：主画面返回移到后台；有浮层时先关浮层。避免误触退出丢失进度，也弥补未引入 Capacitor App 插件的缺口。
7. **发布产物以当前 dist 为准**：所有 exe/APK 都在 code freeze 后重建，并用内容哈希比对 asar/APK 与 dist。

## 4. 测试命令与真实结果

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `npm run typecheck` | 通过（0 错误） |
| 单元测试 | `npm test` | **10 个测试文件、141 项全部通过**（无跳过） |
| 全链路 | `npm run verify` | 通过：typecheck + 141 tests + core boundary + build + offline CSP + PWA check |
| 生产构建 | 包含在 verify | `index-BiPYlStG.js`、`index-Dzwl1_TX.css`、`phaser-6s7KizXu.js`；SW 缓存版本 `65f4d5d34606`，预缓存 36 项 |
| Web E2E | `node scripts/e2e/stage9-web.mjs`（preview 在 4173，Chrome headless/CDP） | 通过：首次打开自动打开今日指引；新游戏确认条；课堂状态牌（语文→数学课）；390×844 对话关闭按钮可见；上午→下午出现下课铃且 `自动存档成功（第 1 代）`；读取确认条可取消/确认；指引→班级面板；刷新后自动读回下午、无引导重复弹出；SW controller 已接管；离线刷新仍 `Phaser 场景已就绪`；**console errors 0** |
| PWA 离线 | 同上（CDP `Network.emulateNetworkConditions offline:true` + reload） | 通过（桌面 Chrome 离线模拟，不是 iOS/真机） |
| Electron 打包冒烟 | `node scripts/e2e/stage9-electron.mjs`（`release/win-unpacked/ClassDynasty.exe`，需清除 DSH 注入的 `ELECTRON_RUN_AS_NODE`） | 通过：打包程序启动，`app://bundle/index.html`、标题“班级王朝 · 校园社会模拟”、版本 0.4.1；新游戏→推进到下午→自动存档写入 `auto.4.json`；关闭→重新启动→自动读档到“下午”；**console errors 0**（注意：这是 win-unpacked，不是运行安装器） |
| Android 构建 | `npx cap sync android` + `gradlew.bat assembleDebug --no-daemon` | BUILD SUCCESSFUL；APK 7,554,872 字节；包名 `com.classdynasty.game`；versionName 0.4.1 / versionCode 401；`aapt` 读到 `screenOrientation=6`（sensorLandscape）；APK 内 index/sw/JS 哈希与 dist 一致；角色 PNG 仍为 384×512 |
| Windows 构建 | `npm run dist:win` | 成功；Setup 123,951,657 字节；Portable 112,967,406 字节；blockmap 131,031 字节；asar 内 index.html/sw/JS/CSS 哈希与 dist 一致；package version 0.4.1 |
| Android 真机/模拟器 | `adb devices`（`C:\Android\sdk\platform-tools\adb.exe`） | 无设备；SDK 目录下无 emulator 可执行文件；**未做真机/模拟器安装运行测试** |
| iOS 真机 | 无设备/无 macOS；仅静态 PWA 检查 | **未验证** |

补充：E2E 脚本在本机使用 Chrome/ Electron 的 headless/CDP，不引入额外 npm 依赖；脚本路径/环境假设见 `scripts/e2e/README.md`。`ELECTRON_RUN_AS_NODE=1` 是 DSH 工具环境注入值，会令 Electron 以 Node 模式退出；清除后打包应用正常启动，这属于测试环境而非产品缺陷。

## 5. Web/PWA、Android、Windows 实际状态

### Web / PWA
- 生产构建、PWA manifest/icons/SW、离线启动已在本机桌面 Chrome 通过；首次运行引导、教师状态、移动端对话、自动存档、读档确认与离线刷新都有 E2E 证据。
- GitHub Pages：`deploy-pages.yml`、子路径相对资源、SW scope 与 `.nojekyll` 仍保留；**没有执行任何 git/GitHub 上传、登录、推仓或发布**。GitHub Pages 线上路径（HTTPS/MIME/.nojekyll 行为）未实际验证。iOS Safari/主屏幕的存储分区与离线行为未真机验证。

### Android
- 最新 debug APK：`release/ClassDynasty-Android-debug-0.4.1.apk`（7,554,872 字节），包名/版本/资源/强制横屏（sensorLandscape）已验证；分享副本见 `release/`。
- 未连接真机/模拟器；返回键逻辑已编译进 APK，但**未在设备上实际按键验证**；纯 debug 签名，无 release keystore/AAB。
- 启动图标/启动页仍为 Capacitor 默认资源（与 PWA 原创图标不一致），本轮因未获得图标处理指令/时间未替换。`webContentsDebuggingEnabled:false` 因此真机调试需临时开启。安全区/刘海/预测性返回未真机验证。

### Windows
- `release/ClassDynasty-Setup-0.4.1.exe` / `release/ClassDynasty-Portable-0.4.1.exe` / `release/win-unpacked/` 已重建，免签名；**安装器本身没有执行安装验收**；win-unpacked 打包程序（0.4.1）通过了启动、窗口标题、保存、关闭、重启读档冒烟。
- 自动存档路径 `%APPDATA%\ClassDynasty\saves`；开发运行已改为 `ClassDynasty-Dev` 独立目录。Portable 仍使用 `%APPDATA%`，不随 exe 搬迁存档（需在说明中知悉）。
- 旧版本产物已归档到 `release/archive/stage8-0.3.0/` 与 `release/archive/0.2.0/`；根目录的 `release-fix/` 仍为历史残留。

## 6. 已解决的问题（对应审计/用户反馈）
- 之前只有出勤/教师反馈，没有上下课、老师讲台表现：已补上下课铃/课程表/课堂状态/讲台班主任状态牌与台词；同时明确没有教师立绘。
- 移动端对话/事件被地图裁切、关闭键不可达：已改为固定底部弹层并实测关闭键可见。
- 抽屉内操作结果被 toast 遮挡：toast 已提到顶层。
- 自动存档只在日终：已改每时段自动保存 + 离页/后台保存 + 状态提示。
- 新建/读档/导入无确认：已加确认条。
- 启动读取存档失败静默开新局：已显示错误/警告状态。
- 班级动态达上限后结果提示消失：已用重叠算法修复并测试。
- 请求支持可刷数值、对手 B 也被算作支持者、支持者口径冲突：已修复并测试。
- 团结纲领不统计 C 专属对话：已改为任何对话计数。
- C 放学后找朋友分支不可达：已调阈值并新增 B-C/A-C 关系来源和测试。
- 高版本/旧安装包混淆、Windows 包过期、Android APK 过期：已归档旧包并重建 0.4.0。
- PWA 预缓存包含 `.nojekyll`/预览图、Capacitor 也注册 SW、弱网导航无超时：已修复。
- Electron 开发与安装版本共用存档目录、列表错误被吞、启动失败不可见：已修复。
- Android 返回键直接结束 Activity、混合内容开启、旧版本信息：已处理返回键/配置/版本。
- 版本信息漂移（0.2.0/0.3.0-dev）：统一为 0.4.0。

## 7. 尚未解决 / 已知限制
1. **教师立绘缺失 + 三师/课程表未对齐**：讲台只有“班主任状态牌”。用户与 ChatGPT 已定三师方向（数学兼班主任、语文、英语），而当前课程表有语文/数学/英语/科学/班会；科学保留为活动/选修、不虚构第四位老师，班会由数学兼班主任主持——这是 Stage 10 需要收敛的设定（见 GPT 反馈 MD）。另：用户说明背景为小学，现有系统命名/内容尚未统一按小学口径校准。
2. **Android/iOS 真机验证未做**：没有设备/模拟器/macOS；iOS 主屏幕存储分区、离线、布局；Android 返回键/安全区/旋转/后台保存/导出到文件均需真机验证。
3. **Android 备份导出**：新增了“复制存档文本”，但 Android WebView 剪贴板权限/是否可用未在设备验证；没有集成 Filesystem/Share 插件，无法保证导出文件落盘。
4. **自动存档边界**：页面隐藏/关闭保存是尽力而为；进程被强杀最多丢失当前时段的操作；无 `navigator.locks`/跨标签页锁；写入代冲突时后写者会失败而不是自动重试（不会静默覆盖）。
5. **游戏没有强制学期结束**：`finished` 与“本学期已结束”分支仍无触发路径；回访长期目标是竞选/连任/履职/评优，没有固定结局；`discipline` 低分只有教师评语/任职门槛，没有自动班级事件后果。
6. **课堂和事件的地点一致性**：`weekly-quiz`、新事件仍按时间触发，不强制地点/出勤；缺席时可能出现“仍参加小测”的叙事不严谨。
7. **UI 残余**：班级面板仍很长（政治/班委/治理/出勤/同学近况/动态一页）；部分按钮的精力成本仍只在 title/描述中；引导/ARIA/焦点管理没有完整 focus trap；行动按钮全量重渲染后焦点仍可能丢失；全局数字/话事权等术语仍偏硬核。
8. **PWA/平台**：未做真实 GitHub Pages 在线部署；未验证 `.nojekyll` 的线上行为、HTTPS、跨浏览器；iOS 主屏幕与 Safari 是否共享存储未验证；`navigator.storage.persist()` 是否授予由浏览器决定。
9. **发布品质**：Windows 安装器未实际运行、未签名（SmartScreen 风险）；Android 仅 debug 签名、默认启动图标；无自动更新/崩溃上报（既有设计）；未创建 release AAB/keystore 流程。
10. **旧文档**：历史报告（Stage 8 等）仍保留当时的旧版本号/产物信息；本文与 README/部署说明已更新到 0.4.1，其余历史报告按历史文档保留。

## 8. 当前版本与构建产物
- 版本 **0.4.1**；存档 schema 仍为 v4（无破坏性变更）。
- 生产构建：`dist/`；入口 `assets/index-BiPYlStG.js`、`assets/index-Dzwl1_TX.css`。
- Windows：`release/ClassDynasty-Setup-0.4.1.exe`（123,951,657 B）、`release/ClassDynasty-Portable-0.4.1.exe`（112,967,406 B）、`release/win-unpacked/`。
- Android：`release/ClassDynasty-Android-debug-0.4.1.apk`（7,554,872 B）。
- 旧包：`release/archive/stage8-0.3.0/`、`release/archive/0.2.0/`。
- 角色/头像/场景美术：沿用 v10 既有素材，未替换；角色仍为 96×128 sprite / 96×88 坐姿 / 96×96 头像。

## 8.1 0.4.1 当前产物与验证（2026-12-27 最新）
- Web：`dist/assets/index-BiPYlStG.js`、`dist/assets/index-Dzwl1_TX.css`、`dist/assets/phaser-6s7KizXu.js`；SW 缓存版本 `65f4d5d34606`，预缓存 36 项。
- Android：`release/ClassDynasty-Android-debug-0.4.1.apk`（7,554,872 B，SHA-256 `a18c4466…2d131c`）；`aapt` 读到 versionCode 401 / versionName 0.4.1 / `screenOrientation=6`（sensorLandscape）；APK 内 index.html / sw.js / JS 哈希与 dist 一致；package `com.classdynasty.game`。分享副本：`release/班级王朝-v0.4.1-安卓横屏测试版.apk` 与说明 txt。
- Windows：`release/ClassDynasty-Setup-0.4.1.exe`（123,951,657 B）、`release/ClassDynasty-Portable-0.4.1.exe`（112,967,406 B）、`release/ClassDynasty-Setup-0.4.1.exe.blockmap`（131,031 B）；asar 内 index.html / sw.js / JS / CSS 哈希与 dist 一致，package version 0.4.1。安装器仍未实装验收、未签名。
- 0.4.0 旧包与旧分享副本：`release/archive/stage9-0.4.0/`。
- 验证：`npm test` 141 passed；`npm run verify` 通过；`stage9-desktop-seat.mjs`（1440×900）0 error；`stage9-landscape-seat.mjs`（844×390 / 740×360）0 error；`stage9-web.mjs`（390×844 回归，含离线刷新）0 error；Electron 0.4.1 smoke（win-unpacked）0 console error。
- ChatGPT 整体意见（v0.4.1）：[GPT_FEEDBACK_2026-12-27.md](GPT_FEEDBACK_2026-12-27.md)。用户要求将 Stage 10 建议写入 MD 长期保存。

## 9. 下一阶段真正需要处理的剩余事项
1. 三师（数学兼班主任、语文、英语）接入：先做教师数据/课程映射（科学保留为活动/选修、班会由班主任主持），升级讲台状态牌显示任课老师/身份/状态；等生图额度恢复或用户提供图后接入三位教师四视图/讲课动作。
2. Android 真机/模拟器验收：安装 APK、返回键/安全区/旋转/后台保存/复制或导出备份/音频；替换启动图标与 splash；准备 release 签名。
3. iOS 真机 Safari + 主屏幕 PWA 验收；确认/处理存储分区与离线首启。
4. 真实 GitHub Pages 子路径部署验收（用户自行发布）；检查 `.nojekyll`、MIME、SW 更新与旧页面资源。
5. 学期收束/长期目标：设计正式的学期目标或结局（可使用现有竞选/履职/政策/评价数据），处理 `finished` 与评分页；给纪律分增加自动后果；让缺席与小测/事件一致。
6. 中后期可重复内容：委托一次性、事件重复后新意有限；设计周期轮换或更高阶委托，但避免堆砌。
7. UI 收尾：班级面板分段/折叠与信息层级；成本与禁用原因全部显式；焦点保持与完整 focus trap；移动端 7 个 HUD 按钮的排布与触控尺寸复核。
8. 存档并发：跨标签页锁/冲突重试；所有损坏代的恢复导出入口；v3→v4 直接迁移用例与降级保护。
9. Windows：实际运行 Setup 安装器验收；说明 Portable 仍使用 `%APPDATA%`，清理/归档 `release-fix`。
10. 其他历史文档中旧版本信息清理（或明确标注历史）。

## 10. 证据索引
- 测试脚本：`scripts/e2e/stage9-web.mjs`、`scripts/e2e/stage9-electron.mjs`、`scripts/e2e/README.md`
- 截图：`docs/assets/stage9/`（教师状态牌/下课铃/移动端对话）、`docs/assets/stage9/e2e/`（首开指引、新游戏确认、手机对话、下课铃、存档状态、指引→班级、离线重载）
- 核心实现：`src/core/guidance.ts`、`src/core/classLife.ts`、`src/core/social.ts`、`src/core/engine.ts`
- 0.4.1 E2E：`scripts/e2e/stage9-landscape-seat.mjs`、`scripts/e2e/stage9-desktop-seat.mjs`；截图：`docs/assets/stage9/e2e-landscape/`、`docs/assets/stage9/e2e-desktop/`
- ChatGPT 意见：`docs/GPT_FEEDBACK_2026-12-27.md`
- 本次命令：`npm run verify`、`npm test`、`node scripts/e2e/stage9-web.mjs`、`node scripts/e2e/stage9-electron.mjs`、`npx cap sync android` + `gradlew.bat assembleDebug --no-daemon`、`npm run dist:win`

## 11. 开源候选与 ChatGPT 反馈（2026-12-27）
- 本轮通过搜索找到的开源候选（仅查看 README/简介，未审许可证、未复制代码或美术）：[wufeng-school-simulator](https://github.com/feng930812/wufeng-school-simulator)、[life-simulator](https://github.com/hamonk/life-simulator)、[another-life-2d](https://github.com/huhu-xun/another-life-2d)、[fable-survivors](https://github.com/MNewson21/fable-survivors)、[school-class](https://github.com/luisdandolini/school-class)。
- ChatGPT 另建议考察：[My Weird Magic Academy Life](https://github.com/Q-QHello/My-Weird-Magic-Academy-Life)、[Infinite School](https://github.com/jaking-studios/infinite-school)、[Campus Life Simulator](https://github.com/Satqri/CampusLifeSimulator)、[Whispers of Knowledge](https://github.com/Mrhoope/WhispersOfKnowledge)。
- ChatGPT 给 v0.4.1 的整体意见（Stage 10 以“教师与课堂体验 + 学期长期目标”为主线；先做三师数据/课程映射与状态牌逻辑，不等图片额度；保留 7 场景/现有学生美术/竞选/班委/提案/两小游戏；不要惩罚离开教室探索）已完整保存：[GPT_FEEDBACK_2026-12-27.md](GPT_FEEDBACK_2026-12-27.md)。**该意见尚未开发，待用户确认后进入 Stage 10。** 用户随后要求“详细发给 GPT 让它给建议和修改”：发送原文见 [GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md](GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md)，第二次详细回复见 [GPT_STAGE10_REPLY_2026-12-27.md](GPT_STAGE10_REPLY_2026-12-27.md)（三师默认姓名与课表归属、学期评价公式/称号、NPC 四类行为、8 项修改清单、Stage 10 四阶段；仍待确认，未实施）。

