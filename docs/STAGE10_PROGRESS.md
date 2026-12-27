# Stage 10 进行中（当前 0.4.2）

> 截至 2026-12-27。路线按 ChatGPT 的 [Stage 10 修改建议](GPT_STAGE10_REPLY_2026-12-27.md) 与 [实施前追问回答](GPT_STAGE10_IMPLEMENTATION_QA_2026-12-27.md) 执行；**本文件是进度记录，不是 Stage 10 最终报告**。

## 已完成

### 0. 第二批：学期状态机 + 最小评价（2026-12-27 工作区已实现，尚未打包）
- 存档 schema **v5**：`GameState.semester`（index/status/startDay/endDay/daysCompleted/counts/evaluation/history）；v4→v5 迁移从当前校日开始 20 校日、不推算历史、不把旧 finished 当已完成（幂等）。
- 第 20 校日放学推进先结算：`advancePeriod` 检测并返回 `semester-completed`，`finished=true`，不进入第 21 天；`evaluateSemester` 纯函数；评价与归档只生成一次；`history` 保留。
- `continueSemester(state, content)`：从全局第 21 天开始新学期；学期计数/评价/委托/日常重置，成长、关系、记忆、历史、已通过政策保留；新学期第 3 个校日（第 23 天）改选，持有者/上届结果保留；`openCampaignIfDue` 按现有机制开启新竞选。
- 七项计数器与证据挂钩：study-library/学习事件/debate/A 学习委托 → learning（每日去重）；对话 → relationship（每 NPC 每日最多 1、全班每日 3）；班委履职 → duty；班级服务 → service + support；委托完成 → quest；出勤 → attendance（present 1/late 0.5/absent 0）。
- 六维评价、S–D 评级、五称号（+ 稳步成长）、综合分、证据文本、班主任评语；班级支持有本学期竞选参选时用 vote share，否则用支持行动/中性 50；未参选不直接判失败。
- UI：新 `semester-summary-overlay`（modal、可关闭、关闭后 finished 保留）；「下一时段」在学期完成后变为「查看学期总结」；继续下一学期/重新开始（重新开始走现有确认条，在菜单中显示）；关闭后可重开；桌面/横屏均有样式。
- 测试：`tests/semester.test.ts` 9 项；总 **12 文件 153 tests**。当前 **尚未重建 APK/Windows**；已交付的 0.4.2 包只包含第一批+横屏。

### 0.5 第三批：NPC 主动邀约 + 竞选主动表态（2026-12-27 工作区已实现，尚未打包）
- 邀请数据新增 `social.invitations`（不是 ChatGPT 建议的 plans；原因：plans 每时段重建，详见 Q&A MD 的 DSH 实施补充）。放学后生成：好感≥65、信任≥50；每 NPC 每日 1 次、全班每日最多 2 次；非阻断显示在今日指引；接受/稍后/婉拒/到达触发/当日过期；婉拒不扣好感，只留 valence 0 的 `invitation-declined` 记忆；接受不耗 AP。
- 今日指引新增“同学的邀约”卡片；接受后显示前往（相邻地点）/查看出口；到达 NPC 计划地点后自动打开对话并标记 completed。
- 竞选表态：新增 `generateElectionStatements`；竞选开启只让明确支持/反对者先表态，玩家宣布参选后尚未表态者回应；每届每 NPC 一次（flags 去重）；写入 chronicle 并显示在班级面板“最新竞选表态”；只写文本，不发属性奖励、不改投票公式。公式为现有数据的近似（详见 Q&A MD 补充）。
- 测试：`tests/invitations.test.ts` 4 项、`tests/election-statements.test.ts` 3 项；总 **14 文件 160 tests**。E2E：`stage10-invitation-ui.mjs`、`stage10-statements-ui.mjs` 均 0 console error。

### 0.6 Stage 10.x：图书馆互动升级（Step 1，2026-12-27 工作区已实现）
- 现有 `study-library` 保留为「静读自习」（沿用原 +4 学业/-3 精力，避免破坏既有委托与平衡；ChatGPT 的 +2/-8 仅为初始建议）。
- 新增 4 个图书馆行动（复用现有 action/quest/relationship/memory/semester evidence）：`library-borrow`（借阅，0 AP，每日 1 次，记录当日阅读主题）、`library-research`（1 AP/精力 -6，每日 1 次，学业 +1，推进现有 study-library 学习委托；无委托时不凭空奖励）、`library-read-share`（1 AP/精力 -5，每日 1 次，需在场同学；按 A/C/B 产生不同回应与记忆、记录关系证据）、`library-study-group`（1 AP/精力 -8，需 A 在场且好感≥45，每日 1 次且每周最多 2 次；关系+学习证据）。
- ActionDef 新增通用字段：`oncePerDay`、`weeklyLimit`、`requiresPresentNpc`、`requiresNpcId`、`requiresNpcAffinity`；引擎统一在可用性与执行时校验，并用 flags 持久记录每日/每周次数。
- 阅读分享/学习小组角色差异：A 追问细节并交换笔记（关系+记忆 studied）、C 关注公平与帮助（记忆 helped）、B 提出不同看法（respect+1，记忆 impressed）；不新增属性、书籍库存、借阅期限或货币。
- 图书馆书架/阅读桌/地球仪仍是原场景物件（未改美术/未加图），点击会打开「行动」面板并给出对应提示。
- 验证：`tests/library.test.ts` 5 项；总 **15 文件 165 tests**；E2E `stage10-library-ui.mjs`（从教室走到图书馆、书架物件点击打开行动、借阅/研究/每日限制）与 `stage10-library-afternoon-ui.mjs`（下午 A 在场，阅读分享与学习小组真实执行）通过。

### 0.7 教程 Step 1（新手基础框架，2026-12-27 工作区已实现）
- 新增 `tutorial` 状态纳入 v5：`status/step/completedSteps/seenTopics/enabled/lastPromptDay`；新游戏 active，旧档 v4/v5 迁移为 completed（不重播），继续下一学期保留，新游戏重开 active。
- 新增 `src/core/tutorial.ts`：4 个基础步骤（看今日指引 → 移动与互动 → 做一次行动 → 推进时段）；`completeTutorialStep/skipTutorial/reopenTutorial/markTutorialTopicSeen`；全部完成后自动隐藏。
- 今日指引顶部显示「新手教程」卡片（完成数/当前步骤/仅当前步骤详情/跳过教程）；新增菜单「重看教程」：完成回顾 4/4、可收起；跳过状态可恢复 active，不清空已完成步骤；不锁探索、不发奖励。
- 行为挂钩：打开今日指引完成 open_guide（App）；成功移动完成 basic_move；成功行动完成 first_action；推进时段完成 first_advance（后两者/前面均由 core 纯函数）；教程变化时自动存档。
- 验证：`tests/tutorial.test.ts` 5 项；总 **16 文件 170 tests**；E2E 跳过/重看（刷新持久）与完整四步（移动→行动→推进→完成→刷新→菜单回顾→收起→新游戏重置）均通过，0 console error。

### 0.8 智斗反馈（2026-12-27，仅建议，未实施）
- 用户反馈“感觉有点看不到智斗的成分了”；已发 ChatGPT 并读完回答（约 9,036 字符），保存 `docs/GPT_FEEDBACK_STRATEGY_2026-12-27.md`。
- ChatGPT 同意智斗感变弱：B 缺少主动议程、支持/承诺/情报/提案没有形成“观察→判断→反制”循环；建议先让 B 有计划、玩家看得懂、能反制。
- **新优先顺序**：教程 Step 1（已完成）→ 智斗 Step 1：B 主动议程 → 智斗 Step 2：承诺账本/竞选面板 → 智斗 Step 3：情报/质询/提案谈判 → 食堂/午餐（暂时后移）。图书馆已完成不回滚。

### 0.9 智斗 Step 1：B 的主动议程（2026-12-27 工作区已实现）
- 新增 `politics.opponentAgenda`（term/type/platform/targetNpcId/reason/createdDay/lastActionDay/lastActionPeriod/actionCount）与 `campaign.opponentActions`（day/period/type/platform/targetNpcId/summary）；可选字段、旧档兼容、reconcile 补空；新游戏与每次竞选开启重新生成。
- B 议程：首版 `court-swing`（目标摇摆同学，按 B 纲领匹配 + 预测差距选择；每个竞选日下午主动争取，目标与 B 的 tie +2）与 `promote-platform`（B 明显领先时公开宣传纲领；发生后在预测中给 B 增加可解释的纲领修正 `STYLE_PLATFORM_BONUS[voter style][B platform] × 0.6`）。每天最多一次；读档错过下午则放学后补；不随机作弊；不改原投票公式主体、不重复增加 rivalActions。
- 班级面板新增“对手动态（同学B）”：B 的纲领、当前议程/目标/理由、今日是否已出招、下一步、应对建议、最近 3 条行动；预测理由对目标追加“B当前议程：重点争取…”。
- 测试：`tests/opponent-agenda.test.ts` 5 项；总 **17 文件 175 tests**；E2E `stage10-opponent-agenda-ui.mjs` 通过。
- **尚未做**：承诺账本/完整谋略面板/情报/质询/提案谈判（智斗 Step 2/3）；食堂暂后移。

### 0.10 智斗 Step 2 首版：承诺账本 + 竞选/谋略面板（2026-12-27 工作区已实现）
- 新增 `politics.campaignPromises`（可选，旧档兼容）：向 A 承诺“图书馆学习 1 次”、向 C 承诺“班级服务 1 次”；1 AP；需宣布参选、好感/信任≥45；每 NPC 每届最多 1 项、每届最多 2 项；与直接请求支持互斥（不设置 pledges，不锁定票）。
- 支持倾向：pending +5、fulfilled +15、broken 无加成；在 `evaluateVoter` 既有玩家分里生效，预测理由显示承诺状态；进度绑定现有行为（学习行动/班级服务）；兑现/失约分别写 promise-kept/promise-broken 记忆、信任/认可变化和班级动态；投票前未履行由 `settleCampaignPromisesBeforeVote` 统一记为失信。
- 班级面板“竞选 / 谋略”区块：预计票数/领先落后、倒计时、B下一步、可突破对象、承诺账本、承诺按钮与禁用原因；Step 1 对手动态保留。
- 验证：`tests/promises.test.ts` 4 项；总 **18 文件 179 tests**；E2E `stage10-promise-ui.mjs`（宣布参选→向A承诺→图书馆学习→账本“已履行”+预测理由）通过。
- 尚未做：B 的承诺/对 B 的约束；承诺与班委/提案/委托的更完整关联；独立完整竞选/谋略面板；Step 3 情报/公开质询/提案谈判；食堂后移。

### 0.11 智斗 Step 3 首版：B 公开质询 + 玩家公开回应（2026-12-27 工作区已实现）
- B 在自己当天下午议程行动后，若玩家有未履行且未被质疑的承诺，公开质疑最新一项；写班级动态；pending 支持倾向 +5→+2；不直接改变关系；同一承诺回应后不重复质疑。
- 玩家公开回应：1 AP，解除质疑并恢复 pending +5；承诺账本显示“B正在公开质疑”与回应按钮及禁用原因；兑现承诺则直接转 fulfilled(+15)，B 质疑失效；到投票仍未兑现仍记 broken。
- 测试：`tests/promise-challenge.test.ts` 3 项；总 **19 文件 182 tests**；E2E `stage10-promise-challenge-ui.mjs` 通过。
- 尚未做：Step 3 剩余的情报核实/更完整质询与提案谈判；食堂后移。

### 0.12 智斗 Step 3 续：走廊情报（2026-12-27 工作区已实现）
- 新增 `campaign-intel` 走廊行动（1 AP、精力 -2、每天一次、竞选期限定；ActionDef `requiresCampaignPhase`）；结果写 `politics.campaignIntel`（可选，旧档兼容）与班级动态，标明来源/已确认/有迹象/未确认。
- 有未履行承诺时预警 B 将公开质疑；否则报告 B 的议程/宣传纲领；不随机编造指控、不改变关系/支持/信用。班级面板“竞选 / 谋略”显示今日情报。
- 测试：`tests/campaign-intel.test.ts` 3 项；总 **20 文件 185 tests**；E2E `stage10-intel-ui.mjs` 通过。
- 尚未做：提案谈判/对提案的公开质询；B 自己的承诺；Step 2 班委/提案绑定；食堂后移。

### 0.13 智斗 Step 3 续：提案条款折中（2026-12-27 工作区已实现）
- 三个提案增加折中版（效果减弱换支持）；`proposalVote/previewProposal/proposePolicy` 支持 compromised 参数；`council.compromisedPolicies` 标记变体；原方案默认行为不变。
- 效果减弱：study-sprint 折中版每天只触发一次额外学业；fair-duty 折中版服务只加守信不再加体谅/好感；sports-festival 折中版通过时心情 +2、投篮无额外影响力。
- UI：提案卡 `<details>` 折中条款、双方案支持预览、按钮；已生效政策与结果摘要标注折中版。
- 测试：`tests/proposal-negotiation.test.ts` 3 项；总 **21 文件 188 tests**；E2E `stage10-proposal-ui.mjs` 通过。
- 尚未做：B 自己的承诺/失信记录、承诺与班委/提案的更完整绑定、B 最终策略调整阶段；食堂后移。

### 0.14 Stage 10.x：食堂第 8 场景 + 午餐子阶段（2026-12-27 工作区已实现）
- 新增第 8 场景食堂（原创程序像素 512×288 `cafeteria.png`，脚本 `scripts/art/generate_cafeteria_v1.py`；未改现有 7 场景）；走廊双向出口；`cafeteria-counter/menu/table/table-2` 可点击物件打开行动面板；场景/布局/徽标/指南/校验已接入。
- 午餐子阶段：上午→下午自动基础精力 +5；`school.lunch`（day/status/location/interactionDone/baseRecovered，可选、旧档兼容）；下午→放学后未吃记 skipped，不扣纪律/评价/关系；新一天重置。无新时段、无饥饿、无货币/饭卡/库存，不新增午餐学期计数。
- 行动：`cafeteria-eat`（0 AP、每天、下午、+15 精力、eaten）与 `cafeteria-table`（1 AP、每天、下午、C 在场；好感+2/信任+1、shared-meal 记忆、现有关系证据）。C 不改原日程，下午玩家在食堂时视为来食堂午饭（文档注明简化）。
- 测试：`tests/cafeteria.test.ts` 4 项；总 **22 文件 192 tests**；E2E `stage10-cafeteria-ui.mjs` 通过。
- 尚未做：其他场景互动（家中整理书包/回顾、办公室请教扩展、天台观察主题、走廊公告栏、操场轻松运动、教室整理课桌）；教程 Step 2/3；UI 信息层级；多标签存档锁；教师事件/内容质量检查；真机验收与统一打包。

### 0.15 Stage 10.x 其他场景互动（首版，2026-12-27 工作区已实现）
- 家中（放学后）：`home-pack-bag` 整理书包（0 AP/每日；为次日记录 bag-ready，次日早晨额外 +2 精力）、`home-recall` 回顾今天（0 AP/每日，恢复 2 精力并写轻量班级动态）。家中物件点击打开「行动」。
- 操场：`playground-light-exercise` 轻松运动（1 AP/每日，精力 -5、影响力 +1）；与现有投篮小游戏并存。
- 走廊公告栏物件：点击打开「班级」面板查看班级动态/竞选信息。
- 办公室：沿用既有 `consultTeacher`（办公室 + 班级面板「向班主任了解表现」，1 AP）与委员自荐；未新增重复按钮。
- 天台：沿用既有 `rooftop-reflect`，按日期追加不同校园观察文本（不新增行为/奖励）。
- 未做：教室整理课桌（P2）、办公室更多专属互动、食堂观察/清洁（后续可扩展）。
- 测试：`tests/scene-interactions.test.ts` 3 项；总 **23 文件 195 tests**。

### 0.16 教程 Step 2/3 首版：首次遇到系统的上下文小贴士（2026-12-27 工作区已实现）
- 新增 `TUTORIAL_TOPICS`（seat/quest/campaign/invitation/library/cafeteria/semester）与非阻断顶部小贴士（约 8.5s 自动消失；队列、高优先级 UI 延后、class-banner 重试；seenTopics 持久化；skipped 不弹，completed 旧档仍可收到新系统上下文教学）。
- 触发：坐下、首个进行中委托、首次打开班级面板（竞选）、推进后出现邀约、进入图书馆/食堂、打开学期总结（关闭后显示）。
- 顺带修复：`persistAuto` 串行化，修复连续教程/提示触发自动存档时的 IndexedDB 并发写失败（E2E 截图验证 toast 消失）。
- 未做：HUD coach marks（今日/下一时段/AP 高亮）、三席说服/投篮首开教学、指南入口高亮；教程 Step1 已完成。
- 测试：`tests/tutorial.test.ts` 5 项（含 topics）；总 **23 文件 195 tests**；E2E `stage10-tutorial-tips-ui.mjs` 通过。

### 0.17 多标签存档锁（2026-12-27 工作区已实现）
- 启动取得唯一存档锁：优先 Web Locks（`navigator.locks`，exclusive + ifAvailable，持有到页面关闭）；不支持时退回 `localStorage` 租约+心跳。
- 第二个标签页显示只读遮罩“另一个标签页正在使用存档”，阻断自动档/手动档/导入/新游戏写入；每 2.5s 心跳（fallback）可检测租约丢失；取得锁前不读写自动档。
- “重新检测”：另一个标签页关闭后取得锁并重新 `bootstrap` 读取最新自动档，不拿旧内存覆盖。第一个标签页移动后的走廊进度在第二页接管后被正确读出。
- E2E：`stage10-save-lock-ui.mjs`（同 profile 两标签页；B 只读遮罩→A 仍持锁时重试仍只读→关闭 A→B 重试→读取最新自动档“走廊”），A/B 均 0 console error；截图 S1。
- 测试仍 **23 文件 195 tests**；单标签自动档串行化沿用上一轮修复。

### 0.18 UI 信息层级与交互首版（2026-12-27 工作区已实现）
- 班级面板（class + council）次要区块改为原生 `<details>` 折叠：完整民调、上次选举结果、同学近况与彼此关系、班级动态、自荐委员、班长监督与罢免、日常出勤/纪律/教师反馈；核心的竞选/谋略、对手动态、竞选行动、班级日常、班委团队、提案治理保持展开。折叠标题固定显示“展开 ▸ / 收起 ▾”。
- 原生 summary 可键盘聚焦（tabIndex 0），沿用 `:focus-visible`；ARIA 沿用既有 dialog/按钮语义，未做完整屏幕阅读器逐项标注。
- 禁用原因：宣布参选的禁止原因（当前事件/学期结束/影响力不足）现在贴近按钮显示；承诺回应按钮补“学期已结束”；其余行动/提案/班委/咨询/投篮既有 `.reason` 保留。按钮本身继续标注 AP/成本。
- E2E：`stage10-ui-hierarchy-ui.mjs`（新游戏开班级→确认 3+3 个折叠→同学近况关闭时无记忆文本→点开 summary 后出现“记忆：”→summary tabIndex=0）；0 console error；截图 U1。
- 测试仍 **23 文件 195 tests**。

### 0.19 教师事件 3 项与内容质量检查（2026-12-27 工作区已实现）
- 新增 `teacherEvent` 事件元数据、触发条件 `locationId`（教师事件要求玩家在教室）；`teacher-events:weekN` flag 实现每周最多 2 个教师事件。
- 三个教师事件均为一次/学期、可选参与、不参与不扣属性，且与真实课表对应：
  - 数学课小帮手（陈老师，第 1 周周三上午）：帮助 +2 学业/精力-2/学习证据/教师反馈；不参与无奖惩；
  - 语文表达练习（林老师，第 2 周周一上午，学业≥15）：表达 +1 体谅 +1 学业 + 教师反馈/学习证据；倾听无奖惩；
  - 英语单词挑战（周老师，第 2 周周二上午）：接受挑战 +2 学业/学习证据/教师反馈；同桌互背 +1 学业/C 好感；围观无奖惩。
- 教师反馈写入 `school.teacherNotes`，在班级面板「日常出勤 · 纪律 · 教师反馈」折叠区显示；学习证据进入学期评价。
- 旧系统测试（systems/stage8/semester）加入测试专用教师事件中性结算辅助，避免可选事件阻塞既有路线；新 `tests/teacher-events.test.ts` 5 项（含内容质量：课表对应、教室触发、每学期一次、零惩罚选项）。总 **24 文件 200 tests**。
- E2E：`stage10-teacher-events-ui.mjs`（新游戏连推至第 3 天上午→数学课小帮手事件→帮助→教师反馈出现在班级面板）0 console error；截图 T1/T2。

### 0.20 1.0.0 正式版与 GitHub Pages 上线（2026-12-27）
- 版本统一为 1.0.0（package/package-lock/config/UI/Android versionName 1.0.0、versionCode 10000）。
- Windows Setup/Portable 1.0.0 构建成功，win-unpacked 启动/自动存档/重启读档冒烟通过；Android debug APK 1.0.0 构建成功（无真机/模拟器）。
- 发布前新增 `tests/full-loop.test.ts` 2 项（不参选/当选完整学期闭环+继续下一学期+再次竞选），总 **25 文件 202 tests**。
- GitHub Pages：公开仓库 `cgdsg2014-lgtm/class-dynasty`；Vite 在 Actions 自动 base `/class-dynasty/`；Actions Artifact 部署成功；线上地址 `https://cgdsg2014-lgtm.github.io/class-dynasty/`。
- iOS：新增菜单“添加到主屏幕”说明、竖屏旋转提示；manifest orientation landscape；线上 iPhone UA 检查通过（桌面 Chrome 模拟，非真机）。
- 960×540/1920×1080 布局检查通过；960×540 修复纵向溢出（横屏断点 520→600px）。
- 仍未做：真实 iPhone/iPad、Android 真机、Windows 安装向导实装、中国运营商网络实测；详见 `docs/STAGE10_FINAL_REPORT.md` 与 `RELEASE_NOTES_1.0.0.md`。

### 1. 三师配置与课表映射（第一批）
- 新增 `src/content/teachers.ts`：数学陈老师（班主任）、语文林老师、英语周老师；集中配置姓名、身份、科目，后续改一处即可。
- `src/content/classLife.ts`：10 节课表保留原科目分布，只增加 `teacherId`、`sessionKind`；科学→科学活动（陈老师组织）、班会（陈老师主持）。周一至周五：语文/数学、英语/科学活动、数学/语文、英语/班会、科学活动/班会。
- 讲台状态牌：显示 `课程 · 老师姓名/身份 · 状态`（如“林老师 / 语文 · 语文老师 · 请回座位”“陈老师 / 数学 · 班主任 · 讲课中”）；点击状态牌或讲台复用 dialogue-box 显示任课老师身份、课堂台词与就座提示。没有新增教师立绘，也没动办公室/其他场景。
- 行动面板、今日指引、新游戏横幅同步使用任课老师姓名/身份；`teacherAtPodium` 仍决定是否显示。
- 测试：`tests/teachers.test.ts`（3 项）覆盖三师唯一性、10 节映射、原课表分布不变；总数 **144 tests**（11 文件）。

### 2. 横屏屏占比（用户 14:34 手机截图反馈）
- 横屏时 HUD 改为**左侧状态栏 + 右侧导航栏**、中间 16:9 地图：左侧日期/地点/课堂/AP/精力/学业/影响力；右侧今日/人物/班级/任务/行动/记录/菜单 + 底部下一时段。顶部/底部 HUD 不再占用地图高度。
- 实测：844×390 下画布 **625×382**（旧为 540×304）；740×360 下画布 **547×352**；`docScroll` 仍等于视口高度，无整页滚动；抽屉仍在地图区域内、宽横屏为侧栏。点击地图/就座坐标均经 canvas rect 计算，E2E 通过。
- 仍待做（ChatGPT 建议）：侧栏放 `reliability/leadership/empathy` 精简值、今日指引/当前邀约/常用动作入口；验证 960×540 与 1920×1080；窄窗口自动回退现有 HUD。当前 0.4.2 先解决“地图只占中间、两侧空白”的主问题。

### 3. 本轮验证
- `npm run verify` 通过；`npm test` 11 文件 **144 tests**。
- `stage9-web`（390×844 竖屏回归+离线刷新）、`stage9-landscape-seat`（844×390 / 740×360）、`stage9-desktop-seat`（1440×900）、`stage10-teacher-card`（讲台状态牌点击/对话）均 0 console error。
- Electron 0.4.2：win-unpacked 启动→自动存档→重启读档→关闭，0 console error；asar 内 index/sw/JS/CSS 与 dist 哈希一致，package version 0.4.2。
- Android 0.4.2 APK：`release/ClassDynasty-Android-debug-0.4.2.apk`，7,547,434 B，versionCode 402 / versionName 0.4.2，`sensorLandscape`；APK 内 index/sw/JS/CSS 哈希与 dist 一致。**仍未在真机/模拟器安装实测。**
- Windows 0.4.2：Setup 123,953,075 B、Portable 112,969,741 B、blockmap 131,024 B；未签名，安装器未实装验收。
- 分享副本：`release/班级王朝-v0.4.2-安卓横屏测试版.apk` 与说明；0.4.0/0.4.1 已归档到 `release/archive/`。

## 尚未开始（按 ChatGPT 顺序的下一批）
1. **第三批**：NPC 主动邀约（非阻断提示于今日指引；接受/稍后/婉拒/过期；每日上限）+ 竞选周期主动表态（chronicle/竞选面板；不重复发奖励）。
2. **教程 Step 2/3**：基础框架与上下文小贴士已做；剩余 HUD coach marks（今日/下一时段/AP 高亮）、三席说服/投篮首开教学、指南入口高亮。
3. **智斗深化（Step 1/2 首版/Step 3 情报+质询+提案折中均已完成首版）**：剩余可选收尾——B 自己的承诺/失信记录、承诺与班委/提案的更深绑定、B 对提案的独立公开质询阶段、B 最终策略调整阶段；详见 `docs/GPT_FEEDBACK_STRATEGY_2026-12-27.md`。
4. **其他场景互动（已做首版）**：家中整理书包/回顾、操场轻松运动、公告栏打开班级、天台观察主题、办公室沿用既有请教；教室整理课桌等剩余项可选。
4. Stage 10 收尾：教师事件 3 项与内容质量检查已完成；剩余 960×540/1920×1080 验收、真机验收；最后统一打包 Stage 10 + 10.x + 教程（版本号将随包更新）。
3. 之后：教师事件 3 项、内容质量检查、UI 信息层级（禁用原因/焦点/面板）、多标签存档锁、960×540/1920×1080 验收、跨平台真机验收；教师立绘等图片额度恢复。

## 关键文件
- 智斗意见：`docs/GPT_FEEDBACK_STRATEGY_2026-12-27.md`
- 智斗 Step 1：`src/core/politics.ts`（opponentAgenda/runOpponentAgenda/ensureOpponentAgenda/evaluateVoter）、`src/core/engine.ts`、`src/ui/class-view.ts`、`tests/opponent-agenda.test.ts`；E2E `stage10-opponent-agenda-ui.mjs`
- 食堂/午餐：`src/content/locations.ts`、`src/content/actions.ts`、`src/core/lunch.ts`、`src/core/engine.ts`、`src/core/school.ts`、`src/game/sceneLayouts.ts`、`src/game/CampusScene.ts`、`src/ui/guide-view.ts`、`src/ui/app.ts`、`src/core/guidance.ts`、`public/assets/art/scenes/cafeteria.png`、`scripts/art/generate_cafeteria_v1.py`、`tests/cafeteria.test.ts`；E2E `stage10-cafeteria-ui.mjs`
- 教程 Step 2/3 首版：`src/core/tutorial.ts`、`src/ui/app.ts`、`index.html`、`src/style.css`、`tests/tutorial.test.ts`；E2E `stage10-tutorial-tips-ui.mjs`
- 智斗 Step 3 提案折中：`src/core/council.ts`（折中定义/vote/preview/propose/compromisedPolicies）、`src/ui/council-view.ts`、`src/ui/app.ts`、`src/core/engine.ts`、`src/core/politics.ts`、`src/core/shoot.ts`、`tests/proposal-negotiation.test.ts`；E2E `stage10-proposal-ui.mjs`
- 智斗 Step 3 情报：`src/core/politics.ts`（campaignIntel/recordCampaignIntel）、`src/content/actions.ts`（campaign-intel）、`src/core/engine.ts`、`src/ui/class-view.ts`、`tests/campaign-intel.test.ts`；E2E `stage10-intel-ui.mjs`
- 智斗 Step 3 首版：`src/core/politics.ts`（challenged/challengeResolved、maybeChallengePlayerPromise、respondToPromiseChallenge）、`src/ui/class-view.ts`、`src/ui/app.ts`、`tests/promise-challenge.test.ts`；E2E `stage10-promise-challenge-ui.mjs`
- 智斗 Step 2 首版：`src/core/politics.ts`（campaignPromises/makeCampaignPromise/progressCampaignPromises/settleCampaignPromisesBeforeVote/evaluateVoter）、`src/core/engine.ts`、`src/ui/class-view.ts`、`src/ui/app.ts`、`tests/promises.test.ts`；E2E `stage10-promise-ui.mjs`
- 教程意见：`docs/GPT_FEEDBACK_TUTORIAL_2026-12-27.md`
- 教程实现：`src/core/tutorial.ts`、`src/ui/guide-view.ts`、`src/ui/app.ts`、`tests/tutorial.test.ts`
- 图书馆互动：`src/core/library.ts`、`src/content/actions.ts`、`src/core/engine.ts`、`tests/library.test.ts`；E2E `stage10-library-ui.mjs`、`stage10-library-afternoon-ui.mjs`
- 新增场景/互动意见：`docs/GPT_FEEDBACK_LIBRARY_CAFETERIA_2026-12-27.md`
- 学期系统：`src/core/semester.ts`、`src/core/engine.ts`、`src/core/state.ts`、`src/core/save/envelope.ts`、`tests/semester.test.ts`；UI `src/ui/app.ts`、`index.html`、`src/style.css`
- 计划/问答：`docs/GPT_STAGE10_REPLY_2026-12-27.md`、`docs/GPT_STAGE10_IMPLEMENTATION_QA_2026-12-27.md`
- 三师：`src/content/teachers.ts`、`src/content/classLife.ts`、`src/ui/app.ts`、`src/ui/guide-view.ts`
- 横屏：`src/style.css`（Stage 9.2 左右侧栏）
- 状态牌：`index.html`、`src/ui/app.ts`、`src/style.css`
- 邀约/表态：`src/core/invitations.ts`、`src/core/politics.ts`（generateElectionStatements）、`src/core/guidance.ts`、`src/ui/guide-view.ts`、`src/ui/class-view.ts`；E2E 脚本 `stage10-invitation-ui.mjs`、`stage10-statements-ui.mjs`（fixture `scripts/e2e/fixtures/invitation-save.json`）
- E2E：`scripts/e2e/`（含 `stage10-teacher-card.mjs`）
