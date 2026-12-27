# 开发记录（Development Log）

> 按阶段记录关键决策、交付物与验证结果；正式设计文档缺失时，明确区分「框架默认/示例内容」与「正式设定」。

## 1.0.0 正式版与 GitHub Pages 上线（2026-12-27）

- 版本统一 1.0.0；Windows Setup/Portable、win-unpacked 冒烟通过（自动存档/重启读档）；Android debug APK 1.0.0（versionCode 10000）构建成功；无真机/模拟器。
- 新增 full-loop 2 项（不参选/当选完整学期→继续→再次竞选）；总 25 文件 202 tests；960×540/1920×1080 检查通过；横屏断点 520→600 修复 960×540 溢出。
- 创建公开仓库 cgdsg2014-lgtm/class-dynasty，GitHub Actions Artifact 部署成功：https://cgdsg2014-lgtm.github.io/class-dynasty/ 。
- Vite Actions 自动 base `/class-dynasty/`；iOS 菜单安装提示、竖屏旋转提示、manifest landscape；线上 iPhone UA 模拟检查通过（非真机）。
- 未验证：真实 iPhone/iPad、Android 真机、Windows 安装向导、中国运营商网络；README/Release Notes 已写明。
## Stage 10 教师事件 3 项与内容质量检查（2026-12-27，工作区已实现；未打包）

- 新 EventDef.teacherEvent、EventTrigger.locationId；weekly flag 计数 teacher-events:weekN，最多 2 个/周。
- 数学课小帮手/语文表达练习/英语单词挑战，均一次/学期、教室触发、可选参与、零惩罚选项；参与才给学习证据/教师反馈/成长，反馈写 school.teacherNotes。
- 旧测试加入教师事件中性结算辅助；新增 tests/teacher-events.test.ts 5 项（含课表/难度/内容质量）。总 24 文件 200 tests。
- E2E stage10-teacher-events-ui.mjs 通过（0 console error，T1/T2）。
- 当前包仍 0.4.2；下一步 960×540/1920×1080、真机、统一打包和最终报告。

## Stage 10 UI 信息层级首版（2026-12-27，工作区已实现；未打包）

- 班级面板次要区块改原生 details 折叠（完整民调/上次选举/同学近况/班级动态/自荐委员/班长监督与罢免/出勤纪律教师反馈），核心竞选与提案保持展开；summary 可键盘聚焦；展开/收起提示。
- 禁用原因贴近按钮：宣布参选区分学期结束/当前事件/影响力不足；承诺回应补学期结束；原有 .reason 保留。
- E2E stage10-ui-hierarchy-ui.mjs 通过（折叠内容、点击展开、tabIndex=0），0 console error；截图 U1。
- 测试 23 文件 195 tests；当前包仍 0.4.2；下一步教师事件 3 项/内容质量、960×540/1920×1080、真机、统一打包。

## Stage 10 多标签存档锁（2026-12-27，工作区已实现；未打包）

- 启动取得唯一存档锁：Web Locks（exclusive + ifAvailable，持有到关闭）优先，回退 localStorage 租约+心跳。
- 第二标签页只读遮罩；阻断自动/手动/导入/新游戏写入；重新检测在取得锁后重新 bootstrap 读取最新自动档，避免旧内存覆盖。
- E2E stage10-save-lock-ui.mjs：两标签页同 profile，B 遮罩→A 持锁时重试仍遮罩→关闭 A→B 接管并读到 A 最后的“走廊”进度；0 console error；截图 S1。
- 测试 23 文件 195 tests。当前包仍 0.4.2；下一步 UI 信息层级、教师事件/内容质量、跨平台验收、统一打包。

## Stage 10 教程 Step 2/3 首版：上下文小贴士 + 自动存档串行化（2026-12-27，工作区已实现；未打包）

- TUTORIAL_TOPICS：seat/quest/campaign/invitation/library/cafeteria/semester；顶部非阻断小贴士队列（8.5s 自动消失，高优先级 UI 延后，class-banner 重试；seenTopics 持久化；skipped 不弹，completed 仍可收到新系统提示）。
- 触发：坐下、进行中委托、首次开班级面板（竞选）、邀约出现、进图书馆/食堂、学期总结打开（关闭后显示）。
- 修复：persistAuto 串行化，解决教程/提示连续触发的 IndexedDB 同代 seq 并发写失败（E2E 截图确认失败 toast 消失）。
- 未做：HUD coach marks、三席说服/投篮首开教学、指南入口高亮。
- 验证：tests/tutorial.test.ts 5 项；总 23 文件 195 tests；E2E stage10-tutorial-tips-ui.mjs 通过（0 console error）。
- 当前包仍 0.4.2；下一步 UI 信息层级/多标签存档锁/教师事件/跨平台/统一打包。

## Stage 10.x 其他场景互动首版（2026-12-27，工作区已实现；未打包）

- 家中（放学后）：home-pack-bag（0 AP/每日，bag-ready 次日 +2 精力）、home-recall（0 AP/每日，+2 精力/轻量动态）；家中物件点击打开行动。
- 操场：playground-light-exercise（1 AP/每日，精力-5、影响力+1）；走廊公告栏点击打开班级；办公室沿用既有 consultTeacher；天台 rooftop-reflect 追加不同观察文本。
- 未做：教室整理课桌等可选扩展。
- 测试：tests/scene-interactions.test.ts 3 项；总 23 文件 195 tests。当前包仍 0.4.2。
- 下一步：教程 Step 2/3、UI 信息层级、多标签存档锁、教师事件/内容质量、960×540/1920×1080/真机、统一打包与报告。

## Stage 10.x 食堂第 8 场景 + 午餐子阶段（2026-12-27，工作区已实现；未打包）

- 新增原创程序像素 cafeteria.png（512×288，脚本 generate_cafeteria_v1.py；无 AI/外部素材；不改现有 7 场景）；走廊双向出口、SCENE_LAYOUTS.cafeteria、主题/徽标/4 个可点击物件、行动面板接入。
- 午餐：上午→下午自动基础精力 +5；school.lunch（day/status/location/interactionDone/baseRecovered，可选、旧档兼容）；下午→放学后未吃 skipped，不扣纪律/评价/关系；新一天重置；无新时段、无饥饿/货币/库存、无午餐学期计数。
- 行动：cafeteria-eat（0 AP/每日/下午/+15/eaten）与 cafeteria-table（1 AP/每日/下午、C 在场、好感+2 信任+1、shared-meal 记忆、关系证据）。C 不改原日程，仅在下午玩家于食堂时视为来食堂午饭（文档注明简化）。
- 验证：tests/cafeteria.test.ts 4 项；总 22 文件 192 tests；E2E stage10-cafeteria-ui.mjs 通过（0 console error）；截图 K1/K2。
- 未完成：其他场景互动、教程 Step 2/3、UI 信息层级、多标签存档锁、教师事件/内容质量检查、960×540/1920×1080 与真机、统一打包。当前包仍 0.4.2。

## Stage 10 智斗 Step 3 续：提案条款折中（2026-12-27，工作区已实现；未打包）

- 三个提案增加折中版；proposalVote/previewProposal/proposePolicy 支持 compromised；council.compromisedPolicies 可选字段（旧档兼容）；原方案默认行为不变。
- 折中效果：study-sprint 每天只一次额外学业；fair-duty 只额外守信；sports-festival 通过时心情 +2、投篮无额外影响力。
- 提案卡 details 折中条款、双方案预览、按钮与禁用原因；已生效政策与结果标注折中版。
- 验证：tests/proposal-negotiation.test.ts 3 项；总 21 文件 188 tests；E2E stage10-proposal-ui.mjs 通过（0 console error）。
- 未完成：B 自己承诺/失信、承诺与班委/提案更深绑定、B 最终策略调整；食堂后移；教程 Step2/3；UI 信息层级/多标签存档锁/真机/最终打包。当前包仍 0.4.2。

## Stage 10 智斗 Step 3 续：走廊情报（2026-12-27，工作区已实现；未打包）

- 新增 campaign-intel 走廊行动（1 AP、精力 -2、每天一次、竞选期限定；ActionDef requiresCampaignPhase）；行动写 politics.campaignIntel（可选字段）与班级动态，来源“走廊消息”，credibility confirmed/sign/unconfirmed。
- 情报基于真实状态：有未履行承诺时警告 B 下一次行动会公开质疑；否则报告 B 议程目标/宣传纲领；不随机编造、不改变关系/支持/信用；班级面板显示今日情报。
- 验证：tests/campaign-intel.test.ts 3 项；总 20 文件 185 tests；E2E stage10-intel-ui.mjs 通过（0 console error）。
- 未完成：提案谈判/公开质询、B 自己的承诺、Step 2 班委/提案绑定；食堂后移；教程 Step2/3；UI 信息层级/多标签存档锁/真机/最终打包。当前包仍 0.4.2。

## Stage 10 智斗 Step 3 首版：B 公开质询 + 玩家公开回应（2026-12-27，工作区已实现；未打包）

- campaignPromises 增加 challenged / challengeResolved（可选）；B 在当天下午议程行动后公开质疑最新未履行承诺（写班级动态、pending 支持 +5→+2、不直接改变关系）；同一承诺回应后不重复质疑。
- 玩家公开回应 respondToPromiseChallenge：1 AP，解除质疑恢复 +5；计划内兑现（图书馆学习/班级服务）转 fulfilled(+15)，到投票未兑现仍 broken。
- 面板承诺账本增加“B正在公开质疑”和回应按钮/禁用原因；预测理由显示质疑。
- 验证：tests/promise-challenge.test.ts 3 项；总 19 文件 182 tests；E2E stage10-promise-challenge-ui.mjs 通过（0 console error）。
- 未完成：Step 3 情报核实/更完整质询/提案谈判；Step 2 关联（B承诺/班委提案）；食堂后移；教程 Step2/3；UI 信息层级/多标签存档锁/真机/最终打包。当前包仍 0.4.2。

## Stage 10 智斗 Step 2 首版：承诺账本 + 竞选/谋略（2026-12-27，工作区已实现；未打包）

- 新增 `campaignPromises`（可选字段，旧档兼容）：A 图书馆学习 1 次、C 班级服务 1 次；1 AP；先宣布参选；好感/信任≥45；每 NPC 每届 1 项、每届最多 2 项；与直接请求支持互斥。承诺不锁定选票。
- 支持：pending +5、fulfilled +15、broken 无加成；在 evaluateVoter 既有玩家分里生效，预测理由显示；学习类行动/performClassService 推进；兑现写 study 记忆/关系；投票前 settle 未履行→broken（信任-4、认可-2、好感-1、promise-broken 记忆/动态）。
- 班级面板“竞选 / 谋略”区块：票数局势/倒计时/B下一步/可突破对象/承诺账本/承诺按钮与禁用原因；对手动态保留。
- 验证：tests/promises.test.ts 4 项；总 18 文件 179 tests；E2E stage10-promise-ui.mjs 通过（0 console error）。当前包仍 0.4.2。
- 未完成：B 承诺与对 B 的约束；承诺与班委/提案/委托的更多关联；独立完整竞选面板；Step 3 情报/公开质询/提案谈判；食堂后移；教程 Step2/3；UI 信息层级/多标签存档锁/真机/最终打包。

## Stage 10 智斗 Step 1：B 的主动议程（2026-12-27，工作区已实现；未打包）

- 新增 `politics.opponentAgenda` + `campaign.opponentActions`（可选，旧档兼容/reconcile 补空）；新游戏和每次竞选开启生成 B 的议程；B 每个竞选日下午最多一次主动行动（错过下午则放学后补），有行动记录与班级动态。
- 两种议程：`court-swing`（按 B 纲领匹配+预测差距选摇摆目标，目标 tie +2）与 `promote-platform`（B 领先≥22 时宣传纲领；行动后在预测中按投票者风格增加可解释的 B 纲领修正，最高 7.2，按 0.6 系数）；不改原投票公式主体，不重复增加 rivalActions。
- 班级面板顶部“对手动态（同学B）”：纲领/议程/目标/理由/是否已出招/下一步/应对/最近 3 条行动；预测理由追加 B 当前议程。
- 验证：`tests/opponent-agenda.test.ts` 5 项；总 **17 文件 175 tests**；E2E `stage10-opponent-agenda-ui.mjs` 经新游戏→下午推进验证 0 console error；截图 A1/A2 已存 docs/assets/stage10。
- 尚未做：Step 2 承诺账本/完整竞选谋略面板；Step 3 情报/质询/提案谈判；食堂后移；最终打包/真机。当前交付包仍为 0.4.2。

## Stage 10 教程 Step 1 + 智斗反馈（2026-12-27，工作区已实现教程 Step 1；智斗未实施）

- 教程 Step 1 已实现：`tutorial` 状态并入 v5（status/step/completedSteps/seenTopics/enabled/lastPromptDay）；新游戏 active、旧档 completed；`src/core/tutorial.ts` 提供完成/跳过/重看/主题 seen；今日指引顶部「新手教程」卡片（4 步、仅展开当前详情、跳过教程）；菜单“重看教程”（completed 可回顾/收起，skipped 可恢复 active，不清空进度）；open_guide/basic_move/first_action/first_advance 在真实行为中自动完成，教程变化触发自动存档；不锁探索、不发奖励。未做 independent 首日弹窗/coach marks/上下文教学（Step 2/3）。
- 测试：`tests/tutorial.test.ts` 5 项，总 **16 文件 170 tests**；E2E 跳过/重看（刷新持久）与完整四步（移动→行动→推进→完成→刷新→菜单回顾→收起→新游戏重置）通过。Fixture 已按 tutorial 字段重生成。
- 用户新反馈“感觉有点看不到智斗的成分了”；已发 ChatGPT、完整读完约 9,036 字符并存 `docs/GPT_FEEDBACK_STRATEGY_2026-12-27.md`：同意智斗感变弱；优先让 B 有主动议程（P0）、承诺账本（P0），再做情报/澄清、公开质询/提案谈判；建议智斗 Step 1 优先于食堂；不做新政治货币/谋略属性/复杂 AI/随机黑锅/成人权谋。目标已更新，**智斗尚未实施**。
- 当前交付包仍为 0.4.2；第二/三批、图书馆、教程均未打包。

## Stage 10.x 图书馆互动升级 + 教程意见（2026-12-27，工作区已实现；未打包）

- 用户新要求“得加教程，问问 GPT 意见”；已发 ChatGPT 并完整读完约 6,373 字符回答，存 `docs/GPT_FEEDBACK_TUTORIAL_2026-12-27.md`。建议：混合式教程（首次轻引导 + 今日指引新手任务 + 首次遇到上下文教学），新增 `tutorial` 状态（v5 内），旧档迁移 completed，Step 1 优先；目标已更新。**教程尚未实施。**
- 图书馆 Step 1 已实现：新增 `src/core/library.ts`；`ActionDef` 增加 `oncePerDay/weeklyLimit/requiresPresentNpc/requiresNpcId/requiresNpcAffinity`；`src/content/actions.ts` 增加借阅/查找资料/阅读分享/学习小组 4 行动（保留 study-library 为静读自习）。阅读分享与学习小组按 A/C/B 差异化记忆/关系；借阅记录当天阅读主题；查找资料推进现有 study-library 委托；不新增库存/货币/新属性。
- 图书馆书架/阅读桌/地球仪点击打开行动面板；未改场景美术。
- 测试：新增 `tests/library.test.ts` 5 项，总 **15 文件 165 tests** 通过；E2E 图书馆上午/下午两脚本通过（借阅 AP 不变、每日限制、物件点击、下午阅读分享/学习小组真实执行）。
- 当前交付包仍为 0.4.2；Stage 10 第二/三批、图书馆均未打包。下一步按 ChatGPT 顺序做教程 Step 1（基础框架 + 今日指引新手任务），再做食堂；之后收尾/统一打包。

## Stage 10 第三批（2026-12-27，工作区已实现，未打包）

- 新增 `src/core/invitations.ts`：放学后 NPC 主动邀约（好感≥65、信任≥50；每 NPC 每日 1 次、全班每日最多 2 次；地点=计划地点且不等于玩家当前位置）；接受/稍后/婉拒/到达/过期；接受不耗 AP；婉拒只留 valence 0 的 `invitation-declined` 记忆；到达后标记 completed 并由 App 打开 dialogue-box。为跨时段保存，邀约放 `social.invitations`（不是每时段重建的 plans；ChatGPT 的 Q&A 已写入实施差异说明）。
- 今日指引新增“同学的邀约”卡片（接受/稍后/婉拒；已接受时可前往相邻地点或查看出口）；App onMove 到达检查；引擎放学后生成邀约，次日过期，新学期清空。
- 新增竞选主动表态：`generateElectionStatements`；竞选开启只让明确支持/反对者先开口，玩家宣布参选后未表态者再回应；每届每 NPC 一次 flag；只写 chronicle 并在班级面板“最新竞选表态”显示，不发属性奖励、不改投票。公式使用现有 affinity/trust/respect/clout/tie 温度 + STYLE_PLATFORM_BONUS 近似平台匹配（文档已注明）。
- 测试：`tests/invitations.test.ts` 4 项、`tests/election-statements.test.ts` 3 项；总 **14 文件 160 tests**。E2E：邀约 844×390 真实导入 fixture→接受→前往操场→到达打开 A 对话；新游戏→宣布参选→班级面板显示 3 条表态；均 0 console error。`npm run verify` 通过。
- 当前交付包仍为 0.4.2；第二批/第三批尚未打包。下一步：图书馆互动升级 + 食堂/午餐子阶段（Stage 10.x），再做 UI/存档锁/真机与统一打包。

## Stage 10 第二批（2026-12-27，工作区已实现，未打包）

- 档案 schema 升 **v5**：新增 `semester`（学期序号/状态/起止日/已完成校日/七项计数/评价/历史）；v4→v5 迁移用当前校日初始化 20 校日学期（幂等、不推算旧记录、不把旧 finished 当已完成）。`state.ts` 校验/reconcile、信封迁移同步。
- 新增 `src/core/semester.ts`：`evaluateSemester` 纯函数（六维、S–D、五称号+稳步成长、综合分、证据、评语 helper）；`effectiveClassSupportPoints`（有本学期参选竞选用 vote share，未参选用支持行动/中性 50）；`recordSemesterEvidence`（学习每日去重、关系每 NPC 每日 1 次/全班 3 次、履职/服务/委托/出勤）；`recordSemesterAttendance`；`createSemesterArchive`。
- `advancePeriod`：第 20 校日放学推进先结算（不进入第 21 天、finished=true、history 只归档一次、`semester-completed` 事件）；正常放学→次日累计 daysCompleted。新增 `continueSemester`：从第 21 天开始新学期，保留成长/关系/记忆/历史/政策，清学期计数、临时委托与日常状态，重置 duty 进度，政治保留 holder/lastElection、下一届第 23 天投票、竞选状态按现有机制开启。
- 证据挂钩：学习（study-library、课堂发言、学习事件、A 学习委托）、关系（对话 choice；每日防刷）、履职（班委 duty）、班级服务（service + support 20）、委托完成、出勤（上午结算 present 1/late 0.5/absent 0）。
- UI：学期总结 modal overlay（`index.html` + `app.ts` + `style.css`），显示评级/称号/班主任评语/六维条/证据/继续下一学期/重新开始；关闭后 finished 保留，下一时段按钮变“查看学期总结”；继续走 `continueSemester` 并自动存档；重新开始通过现有确认条。桌面/竖屏/横屏样式；E2E 用 v5 合成存档通过真实导入流程验证。
- 验证：`npm test` **12 文件 153 tests** 通过；`stage10-semester-ui.mjs`（844×390，真实导入 semester-end 存档）通过：总结评分 D/5 标题、6 维、6 证据、关闭保持、重开、继续到第 21 天，0 console error。尚未重建 APK/Windows；当前交付包仍为 0.4.2（仅第一批+横屏）。
- 用户新增想法“图书馆等场景互动 + 食堂/吃饭”已发给 ChatGPT 并完整读完（约 8,483 字符），建议存 `docs/GPT_FEEDBACK_LIBRARY_CAFETERIA_2026-12-27.md`（图书馆先升级、食堂第8场景+午餐子阶段、无饥饿/货币、Stage 10.x 独立 slice）；尚未实施。
- 未完成：第三批 NPC 邀约/竞选表态；Stage 10.x 图书馆/食堂/场景互动；教师事件 3 项；UI 信息层级/多标签存档锁；960×540/1920×1080 与真机验收；教师/食堂正式美术。

## Stage 10 第一批（2026-12-27，版本 0.4.2，进行中）

- 与 ChatGPT 续聊时原对话达到上下文上限；按提示开新对话「班级王朝游戏设计 (8)」，重新发送实施前追问。**GPT 完整回答（13,775 字符）已读完**并保存到 `docs/GPT_STAGE10_IMPLEMENTATION_QA_2026-12-27.md`（发送原文在 `docs/GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md`，首发提问的详情见 `GPT_STAGE10_REPLY_2026-12-27.md`）。按回复实施：schema v5+semester、七计数器、邀约/竞选表态规则、三师状态牌、学期总结 overlay、横屏左右侧栏、三批 vertical slice。
- 实现第一批：`src/content/teachers.ts`（陈/林/周默认名，集中配置）；`classLife.ts` 10 节课表只改归属，增加 teacherId/sessionKind，科学活动+班会由班主任；讲台状态牌显示课程·老师·身份·状态，点击复用 dialogue-box；行动面板/今日指引/新游戏横幅统一老师称谓；新增 `tests/teachers.test.ts`。无教师立绘，未改场景/学生美术。
- 横屏屏占比：HUD 改为左右侧栏+中央地图（左状态、右导航+下一时段）；844×390 画布 625×382、740×360 画布 547×352，docScroll 无溢出；抽屉仍在地图区域。
- 验证：`npm run verify` 通过，**11 文件 144 tests**；`stage9-web`、`stage9-landscape-seat`、`stage9-desktop-seat`、`stage10-teacher-card` 均 0 console error；Electron 0.4.2 启动/存档/重启读档 0 console error；Android 0.4.2 APK 7,547,434 B（versionCode 402，0.4.2），Windows Setup 123,953,075 B / Portable 112,969,741 B；asar 与 APK 资源哈希均与 dist 一致；0.4.1 归档 `release/archive/stage9-0.4.1/`。
- 待做：第二批 semester-v5+迁移+评价+总结+继续；第三批 NPC 邀约/竞选表态；教师事件 3 项；内容质量检查；UI 信息层级（禁用原因/焦点/班级面板）；多标签存档锁；960×540/1920×1080 与真机验收；教师立绘等图片额度。详见 `docs/STAGE10_PROGRESS.md`。

## Stage 9.1（2026-12-27，版本 0.4.1）— 安卓横屏、课堂就座与 ChatGPT 评估

- 安卓：`AndroidManifest.xml` 改为 `sensorLandscape`；新增横屏专用 CSS（压缩 HUD、隐藏脚注、16:9 画布按剩余高度居中、整页不滚动、底部弹层、宽横屏侧栏抽屉）；844×390 / 740×360 E2E 验证无页面滚动。
- 课堂：`CampusScene` 支持玩家点击空椅子/靠近按 E 就座（v10 坐姿帧、椅子遮挡、座位占位冲突），方向键/E/点击起身；新增 `applyClassroomStandingPenalty` 与 `advancePeriod(..., { playerSeated })`：上午/下午结束仍在教室且未就座时纪律 -1、担当 -1，写入教师备注与动态；就座不扣、放学后不扣、离开教室探索不追加惩罚。讲台状态牌未就座时提示“请回座位”；行动面板、今日指引、新游戏横幅告知规则。规则 Web/Windows/Android 共用。
- 版本/产物：统一 0.4.1（Android versionCode 401）；重建 Android APK / Windows Setup+Portable / 分享 APK 与说明；0.4.0 归档到 `release/archive/stage9-0.4.0/`。
- 验证：`npm run verify` 通过（10 文件 141 tests）；桌面 1440×900 就座/罚则 E2E、横屏 844×390 / 740×360 E2E、竖屏 390×844 回归、离线刷新、打包 Electron 0.4.1 启动/存档/重启读档均通过且 0 console error。新增 E2E 脚本：`scripts/e2e/stage9-landscape-seat.mjs`、`stage9-desktop-seat.mjs`。
- 设计沟通：按用户要求，通过 Chrome 向 ChatGPT 对话「班级王朝游戏设计 (7)」发送 v0.4.1 进度、141 tests、产物、三师（数学兼班主任/语文/英语）与科学/班会课程表冲突、课堂规则边界、额度与开源候选；ChatGPT 已回复整体意见。完整意见与执行清单保存在 `docs/GPT_FEEDBACK_2026-12-27.md`：Stage 10 以“教师与课堂体验 + 学期长期目标”为主线；先做三师数据/课程映射与状态牌逻辑、不等图片额度；保留 7 场景/现有学生美术/竞选/班委/提案/两小游戏；不惩罚离开教室探索；开源先审许可证。该清单尚未开发，待用户确认。
- 后续：用户要求“详细发给 GPT 让它给建议和修改”，已向同一 ChatGPT 对话发送 v0.4.1 详细现状与 Stage 10 草案；第二次回复（三师=陈/林/周老师，原 10 节课表只改归属，科学活动由班主任；20 校日学期评价公式与 5 称号；NPC 四类主动行为；Stage 10 八项修改清单与四阶段；先做数据/学期评价不等图片额度）存于 `docs/GPT_STAGE10_REPLY_2026-12-27.md`，发送原文存于 `docs/GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md`。**尚未实施，待用户确认。**
- 未验证：Android 真机（横屏/返回键/安全区）、iOS 真机、Windows 安装器实装、GitHub Pages 线上部署。

## Stage 9（2026-12-27，版本 0.4.0）— 可玩性、内容、UI 与交付加固

- 用户指定 Stage 9 持续自主开发；执行三路只读审计（core/ui/platform），再直接修复与扩展。全部明细、证据与未验证项见 `docs/STAGE9_FINAL_REPORT.md`（本日志只记摘要）。
- 核心/内容：新增上下课节律与每周 10 节课程、讲台班主任状态牌与课堂台词（教师人物立绘仍缺，未擅自生成）；新增今日指引（`guidance` + guide-view）；新增 NPC 状态问候、专属话题、B/C 两个委托、两个事件、respect/reputation/mood 数据效果；修复班级动态上限后反馈丢失、支持者口径、请求支持刷取/B、团结纲领计数、C 放学后找朋友死分支。
- 交互/存档：移动端事件/对话改固定底部弹层；toast 置顶；新游戏/读档/导入确认条；每个时段自动存档 + pagehide/visibility 保存；启动读取错误可见；存档代只增不改；导出前保存、复制存档文本；抽屉 inert/aria/焦点基础管理；委托面板显示当前所在地。
- 平台：PWA 预缓存排除隐藏/预览文件、安装容错、导航超时、Capacitor 跳过 SW、请求持久化存储；Electron 启动失败提示、开发/安装数据目录分离、列表错误不再吞、写前防覆盖；Android 硬件返回键逐层关闭/主画面后台化、关闭混合内容、版本 0.4.0；版本统一 0.4.0 并归档旧产物。
- 验证：`npm run verify` 通过（139 tests）；Web/PWA CDP E2E 通过（离线重载、移动端对话关闭键可见、每时段自动存档、读档确认等，0 console error）；打包 Electron win-unpacked 冒烟通过（启动→新游戏→推进→自动存档→关闭→重启读档，0 console error）；Android debug APK 0.4.0 构建成功（无设备/模拟器，未安装验证）；Windows Setup/Portable 0.4.0 构建成功并与 dist 哈希一致；旧 0.2.0/0.3.0 归档到 `release/archive/`。
- 未完成/限制：教师立绘、Android/iOS 真机验证、GitHub Pages 实际部署、学期结束/结局、部分 UI 焦点与信息层级、跨标签页保存锁等，详见最终报告第 7/9 节。


## 角色美术 v10：GPT 行走精灵表 + 侧视单臂修正 + 4× 渲染（2026-12-27 12:40）

- 用户新开 ChatGPT 免费账号；按「继续搞搞精细一点」生成四张 4 行 × 4 列行走精灵表（玩家/A/B/C）；随后用户指出侧面迈步帧「一边有两只手」要求返工。新开对话重画受额度限制（提示 2026-12-28 12:23 后恢复），先做合成修正（上半身待机+下半身行走，接缝 y=105/128）被用户指出大腿根部/髋部衔接异常后弃用；最终只在原始侧面迈步帧上局部清理多余手（+袖口/灰块）并用周围服装色修补，保留原始髋/裙/腿与前摆手，正/背面不动。用户建议的「返工开新对话」已记录。
- 素材处理：1254×1254 表 4×4 切分、泛洪去白底、统一缩放；最终帧 96×128，脚底 y127，内容高 120；坐姿 96×88（顶部 88px）；头像改为 v10 行走表正面待机帧裁剪（与新 sprites 风格、C 帽型一致）。预览与手部修正记录在 docs/review/characters-v10-walk/、docs/assets/characters-v10/。
- 渲染再升级：CAMPUS_RENDER_ZOOM 2→4、画布 2048×1152、相机 zoom 4、CHARACTER_TEXTURE_SCALE 0.5→0.25；世界坐标/阴影/座位/碰撞/UI 不变。
- 验证：npm run verify 全链路通过（121 测试等）；Chrome E2E 画布 2048×1152、CSS 1240×697.5、点击移动/行走/对话（头像 96×96）/教室→走廊/移动端正常，0 错误。Android debug APK 重新构建；Windows 安装包未重打包。旧 v9 素材/代码备份 .tmp/backup-v9-walk/。

- **版本决定（2026-12-27 12:54）**：用户认为大腿切缝在走路时看不出来，决定先用合成版（侧视上半身待机+下半身行走，`active-composite/`）；局部去手候选版（`fixed/`）保留备用。游戏素材切回合成版，重建坐姿并重新验证/E2E/APK。

## 角色美术 v9：GPT 四视图接入与 2× 渲染升级（2026-12-27 12:20）

- 用户确认使用 ChatGPT 免费版生成的四张角色四视图（玩家/A/B/C）。按用户要求先展示处理后的抠图、32×64 四方向×四帧、96×96 头像与预览；用户回复“支持”“还得是GPT”“一切按你的来”后正式接入。
- 处理：白底泛洪抠图（阈值 232）→ 列投影切四视图 → 32×64 sheet（内容高 60、脚底 y63；帧 0/2 待机，帧 1/3 下半身左右 1px 合成步态）→ 32×44 坐姿（顶部 44px）→ 96×96 头像（正面顶部 58% 方形裁剪）。处理产物与预览在 docs/review/character-extract/。
- 渲染升级：CampusScene 站立帧 32×64、坐姿 32×44；角色 sprite 按 0.5 世界缩放绘制（CHARACTER_TEXTURE_SCALE），阴影/碰撞/座位/提示逻辑不变；create-game 画布 1024×576 + 相机 zoom 2 + 世界 512×288（CAMPUS_RENDER_ZOOM）。其余场景/玩法/存档/UI 未改。
- 验证：typecheck/build 通过；121 项测试通过；Chrome 生产构建 E2E：画布 1024×576、CSS 尺寸与旧版一致；点击地面移动、按 D 行走截图正常；点击同学A对话，头像 natural 96×96、显示约 90×90、0 console error；教室→走廊切换正常；390×844 移动截图正常。截图在 docs/assets/characters-v9/。
- 说明：步态为简化程序合成，非 GPT 真走路帧；用户表示 ChatGPT 额度用完可再开账号，后续可替换真步态帧。Zhipu CogView-3-Flash 测试图质量不足，不采用；相关 key 仅存本机 ~/.dsh/。v8 手绘素材备份在 .tmp/backup-v8-integration/。

## 角色美术：外部生图受阻与提示词包（2026-12-27 10:52）

- 用户不满 v8 手绘角色，要求先接触外部生图工具并把图给他，之后再加进游戏。尝试内置 Agnes 图像生成：服务方返回 HTTP 403「账号存在异常活动，访问权限暂时受限」，多次重试失败；Pollinations 仅返回低质泛化像素小人；AI Horde 匿名队列约 1000 位/预计 27 分钟以上，放弃。
- 已准备 `docs/review/characters-v8-prompts/PROMPTS.md` 与 4 张单角色干净正面裁剪参考图，供用户用 GPT 等可用工具生成四方向 turnaround；图返回后再做去背景、裁帧、像素清理与四方向一致性检查后再接入。未将任何新图直接塞进游戏。

## 角色美术 v8 重制（2026-12-27 10:20）

- 用户指出角色不好看，并提供两张 GPT 生成角色设定图作为参考（明确要求不要直接搬用，仅作参考）。已审查两张参考图的行列/朝向/眼镜/蝴蝶结/帽子/服装帧间一致性问题，并重新绘制四个角色完整素材：`chars/*.png` 16×32 四方向×四帧、`sit-*.png` 16×22、`portraits/*.png` 96×96（48 逻辑 ×2）。
- 身份按第二张参考图校正：仅玩家与 B 戴眼镜（玩家细灰蓝框、B 深色粗圆框），A/C 不戴眼镜；C 为青绿平顶帽+金帽带+帽檐+百褶裙+青白袜；A 粉色大蝴蝶结固定在角色左侧；B 棕黄开衫+白衬衫+锈红领带；玩家绿色校服+金领带/胸针。左右侧面独立绘制（非整图翻转），光照统一左上；动画帧只改腿/臂/眨眼。
- 生成脚本：`scripts/art/generate_characters_v8.py`、`scripts/art/generate_portraits_v8.py`；坐姿由 v8 sheet 裁切。参考图未复制、未打包；审查与验证见 `docs/CHARACTER_ART_V8_REWORK.md`，预览/游戏内截图在 `docs/assets/characters-v8/`。
- 游戏内已验证：Chrome 生产构建中教室 sprites 使用新图；点击同学A打开对话，新头像 natural 96×96、显示 90px（96 wrap），0 console error。文档：README、`07_视觉样式规范.md`、`ASSET_LICENSES.md`、Stage 5 报告追加均已更新。

## Stage 0 — 技术预研（2026-12-26）

- 4 名子 Agent 分方向研究（Phaser 核心 / Electron / Capacitor / 离线与存档），主 Agent 核验官方版本与环境。
- 结论：Phaser 4.3.0 + TypeScript 6.0.3 + Vite 6.4.6；Windows 用 Electron 45.8.2 + electron-builder 26.18.0；Android 用 Capacitor 9.2.1 + Filesystem；完全离线可行但需关闭多处联网默认项。
- 环境检查：Node 24.23.0、npm 11.21.3、JDK 8/17/21/25 已装；缺 Git、Android Studio、Android SDK、Gradle；非管理员。
- 交付：`docs/TECHNICAL_RESEARCH.md`、`docs/research/01-04*.md`。未安装、未构建。

## Stage 1-A — Web 最小垂直切片 + 存档内核（2026-12-26）

- 新增项目本地依赖：phaser 4.3.0、typescript 6.0.3、vite 6.4.6、vitest 5.1.2。
- 交付：纯 TS 存档内核（信封 + CRC32 + 每槽 3 代 + 损坏回退 + v0→v1 迁移 + 导出/导入）、占位规则/事件、Phaser 单场景、DOM 面板、IndexedDB 适配器。
- 验证：29 项单测通过；`npm run verify` 通过；Chrome headless 端到端（开始→1 天→事件→存档→刷新读档→导出/导入→公告栏交互）通过；18 个请求全部本地、0 外部请求。
- 已知未做：独立主菜单、自托管字体、OS 级断网测试、移动端/真机、Electron/Capacitor。
- 交付报告：`docs/STAGE1A_REPORT.md`。

## Stage 1-B — 正式游戏框架（2026-12-26）

### 背景与前提

- 工作区**没有**正式游戏设计文档（剧情/角色/地图/完整玩法）；为避免编造，本阶段只做「系统框架 + 数据契约」，`src/content/` 全部为**示例内容（待设计确认）**，替换内容不改核心代码。
- 设计契约与默认决策见 `docs/STAGE1B_DESIGN.md`。

### 关键决策（低风险、可逆，已记录）

1. 时间：一天 3 时段（上午/下午/放学后）；5 天为一周；AP 配置为 上午 2 / 下午 2 / 放学后 1；日终恢复 10 精力。
2. 属性：精力、学业、影响力；NPC 关系：好感（affinity）、信任（trust）、话事权（clout）。
3. 阵营派生：支持者（好感 ≥ 60 且信任 ≥ 50）、反对者（好感 ≤ 25 且信任 ≤ 35）、其余观望；不单独存档。
4. 每时段：每个地点行动 1 次、每个 NPC 对话 1 次；移动不耗 AP。
5. 事件：按 weekday/period/day 触发；`weekly` 按周记录出现键；待处理事件阻断时间推进。
6. 存档 schema v2：v1 → v2 迁移（关系 → 好感，补信任/话事权/影响力/地点/AP/flags），旧待处理占位事件清空；读档后 `reconcileState` 兼容内容变更。
7. 示例内容：5 个通用校园地点、3 个占位 NPC（同学A/B/C）、5 个地点行动、2 个每周事件（班级议事会 / 随堂小测）。

### 交付物（本阶段）

- 核心：`src/core/types.ts`、`state.ts`、`engine.ts`、`power.ts`、`content-validate.ts`；`save/envelope.ts` 升级迁移链。
- 示例内容：`src/content/*`（config/locations/npcs/dialogues/actions/events/index）。
- UI/场景：`src/ui/app.ts`、`src/game/*`、`index.html`、`src/style.css`、`src/main.ts`（Stage 1-B 改写）。
- 测试：`tests/engine.test.ts`、`tests/content.test.ts`、`tests/save.test.ts`（迁移更新）；旧 `rules.test.ts` 已被替换。
- 文档：`docs/STAGE1B_DESIGN.md`、本记录、`docs/STAGE1B_REPORT.md`。

### 验证结果

见 `docs/STAGE1B_REPORT.md`（真实执行的命令与浏览器验证；不在此重复）。

## Stage 2-Windows — Electron 桌面封装（2026-12-26）

### 交付

- 新增项目本地开发依赖：electron 45.8.2、electron-builder 26.18.0（共 280 个包，含传递依赖；无全局/系统安装）。
- `electron/main.cjs`：`app://bundle/` 自定义安全协议加载 `dist/`；IPC 存档写 `%APPDATA%\ClassDynasty\saves`（tmp + rename 原子写）；离线/安全加固（拒绝外部导航/新窗口/权限、禁用拼写词典下载/DoH/后台网络、拦截 http(s)/ws、无自动更新/崩溃上报）。
- `electron/preload.cjs`：sandbox preload + `contextBridge` 白名单 API。
- `src/platform/electron/ipc-storage.ts` + `src/main.ts`：Electron 下优先用主进程 fs 存档，Web 回退 IndexedDB。
- `build/icon.ico`、`build/icon.png`：自绘占位图标（墨绿 + 金冠 + “王”）。
- `package.json`：`main`、`electron:start`、`dist:win`、`build`（appId / NSIS / portable / icon / files）。

### 构建与验证

- `npm run verify`：63 项单测、类型检查、边界/离线检查全部通过。
- `npm run dist:win`：成功产出 **ClassDynasty-Setup-0.2.0.exe**（约 129.9 MiB）与 **ClassDynasty-Portable-0.2.0.exe**（约 114.6 MiB）；未签名（`NotSigned`）。
- Electron 开发运行、`win-unpacked` 打包版、portable 版分别做 CDP 冒烟：`app://` 加载、preload 桥、日终自动存档落盘、刷新恢复、18 个请求全部 app:// / 外部 0、控制台 0 错误，全部通过。
- 未执行 NSIS 安装器（避免系统副作用）；安装/卸载/快捷方式/SmartScreen/Electron 内导出导入未实测。
- 测试产生的 `%APPDATA%\ClassDynasty\saves` 已清理。
- 交付报告：`docs/STAGE2_REPORT.md`。

## Stage 3 — 视觉升级：教室样板（2026-12-26）

### 依据与前提

- 用户指定 `docs/06_美术与UI.md` 为美术/UI 依据；实际文件最初在项目根目录 `06_美术与UI.md`，已原样复制到 `docs/06_美术与UI.md`。
- 只改视觉/场景/UI 层，**未改** `src/core/**`、`src/content/**` 与存档 schema（仍 v2）；旧 63 项测试全部保持通过。

### 关键决策（低风险、可逆）

1. 逻辑画布 512×288（16:9）、16px 瓦片、角色帧 16×24、sheet 64×96（4 方向 × 4 帧）；Phaser `pixelArt` + `roundPixels`，CSS 像素化放大。
2. 教室：俯视角样板场景（黑板/窗/挂钟/值日表/公告栏/讲台/课桌×8/椅/矮柜/书架/盆栽/地垫）；`classroomLayout.ts` 纯逻辑管理边界与碰撞；家具/角色按脚底 y 排序遮挡。
3. 角色：玩家 + 同学A/B/C 四套原创像素 sprite + 48×48 头像；四方向行走/待机眨眼；靠近 NPC 时转向玩家；关系数值不上头顶。
4. UI：上下 HUD 不遮地图；信息进右侧抽屉（人物/行动/记录/菜单）；事件/对话为地图底部浮层；Galgame 式对话框带头像；像素按钮/硬边框。
5. 字体：Fusion Pixel 12px Proportion（OFL-1.1，本地 woff2）；标题/HUD/按钮用像素字体 12/24px，长正文用系统中文无衬线 12–14px。
6. 资源：原创像素图由 `scripts/art/generate_classroom_art.py` 程序化生成；无第三方图片；许可记录 `docs/ASSET_LICENSES.md`、规范 `docs/07_视觉样式规范.md`。
7. 其他地点暂不重做，保留统一色板占位并明确标注「场景美术待重做」；后续按规范逐个重做。

### 交付

- 新增：`scripts/art/generate_classroom_art.py`、`public/assets/art/**`、`src/assets/fonts/**`、`src/game/classroomLayout.ts`、`tests/classroom-layout.test.ts`、`docs/{06_美术与UI,07_视觉样式规范,ASSET_LICENSES,STAGE3_ART_REPORT}.md`、`docs/assets/classroom-*.png`。
- 修改：`src/game/CampusScene.ts`、`create-game.ts`、`view-types.ts`、`index.html`、`src/style.css`、`src/ui/app.ts`、`electron/main.cjs`（窗口高度 900→940）、README。
- 事件契约新增 `campus:object`（黑板/公告栏/讲台观察文本）。

### 验证

- `npm run verify`：**68 项单测**通过（新增 5 项教室布局/碰撞）；类型检查、core 边界、构建、离线检查通过。
- Chrome headless 端到端（生产构建）：初始 HUD/字体/canvas、人物抽屉、同学A对话与头像、闲聊、画布黑板提示、画布点击同学B、点击门→走廊→回教室、键盘移动截图变化、日终自动存档+刷新恢复、周四小测事件浮层；70 个请求全本地、外部 0、控制台 0 错误。
- Electron 实际窗口：`app://bundle` 加载、512×288 canvas、像素字体、黑板提示与同学B对话/头像；35 个请求全 app://、外部 0、控制台 0 错误。
- 真实截图：`docs/assets/classroom-sample.png`、`classroom-dialogue.png`、`classroom-event.png`、`classroom-window.png`。
- Windows 产物已用新视觉重新构建（`npm run dist:win`，同名 0.2.0，未签名）。
- 详细报告：`docs/STAGE3_ART_REPORT.md`。

## Stage 3 追加 — 教室样板 v2（AI 生成背景，试用，已回退）

### 触发

用户反馈 v1 程序化像素场景"还是太难看了"，要求用其 Chrome 找免费 AI 生图，先生成一个教室套进去看看。

### 做法与决策

- 在用户 Chrome 打开 Perchance AI Image Generator（免费、无需登录），Art Style=None / Shape=Landscape / 4 张；prompt 要求"top-down empty retro JRPG classroom, 16-bit pixel art, 16:9, rows of desks left/right, central aisle, green chalkboard, large windows, no people/text/UI"。
- 选用 768×512 的明亮结果，裁掉上下各 40px 得 768×432（16:9，不拉伸）保存为 `public/assets/art/classroom/room-classroom-ai.png`；原图 `docs/assets/ai-classroom-original.jpg`。
- Perchance 官方 ToS FAQ（2026-07-18）允许商用、无需署名、不主张版权；已记入 `docs/ASSET_LICENSES.md`。
- 场景适配：教室加载 AI 背景，不再叠 v1 程序化道具；AI 背景为近景，角色改为 2× 显示（32×48），速度 104；`classroomLayout.ts` 改为中央主通道（x 204..308 / y 98..282），左右课桌区与讲桌为实体；NPC 站位移到通道内；黑板/讲桌点击；底部加原创地垫作为出口（AI 图无门）。
- 未改 core/content/存档；旧 v1 素材与脚本保留为回退。

### 验证

- `npm test`：**69 项**通过（`tests/classroom-layout.test.ts` 6 项）；`npm run typecheck` 0 错误。
- Chrome headless E2E（生产构建）：徽标 AI v2、canvas/字体；点击同学A→对话+头像；黑板/讲桌 toast；地垫→走廊→回教室；↑移动截图变化；靠近同学B 按 E→对话；26 请求全本地/外部 0/控制台 0。
- 未做：Windows 安装包未重建（release 仍为 v1 视觉）、Electron 实际窗口未重测、完整事件/存读档回归未重跑（待 AI 方向确认）。
- 截图：`docs/assets/ai-classroom.png`、`ai-dialogue.png`；报告：`docs/STAGE3_AI_ART_REPORT.md`。

## Stage 3 追加 — 教室桌椅碰撞 + NPC 入座（AI 背景版，已回退）

### 触发

用户认可 AI 画风，要求人物也放上去，并识别桌椅位置，让同学能坐在桌椅上、桌椅能挡住行动，而不是一张静态贴图；或者改成空教室+单独桌椅贴图。本轮选择「保留 AI 教室背景 + 按画面识别家具 → 数据化碰撞/座位」，不动成功的美术方向。

### 实现

- 家具识别/标注（src/game/classroom-furniture.json）：8 排长课桌（左4/右4，每桌2椅，共16座），每排含碰撞/包围范围；讲桌、黑板/讲桌点击区、可通行边界、出生点、出口地垫、NPC 座位映射、备用站位。因 AI 图桌椅与地板颜色接近，纯颜色阈值无法稳定分割，采用按画面量取+调试图核对（scripts/art/visualize_classroom_furniture.py → docs/assets/ai-classroom-furniture-map.png），文档中明确为数据化识别/标注而非通用 CV。
- 碰撞：classroomLayout.ts 读取 JSON；每排课桌椅与讲桌都是实体；可通行区域从单条主通道扩展为教室内部地面（x24..488,y96..284），主通道、前排/侧边/底排下过道均可走；撞桌/椅/讲桌会被挡。
- 入座：scripts/art/make_sit_sprites.py 从原站立 sheet 裁出顶部 16px 生成 chars/sit-*.png（16×16 单帧）；教室中同学A/B/C 分别坐 L2-inner/R2-inner/L3-inner，2× 显示、下缘对齐桌沿；靠近转向、点击/按 E 对话；未分配座位/其他场景仍用站立 sheet。
- 家具数据通过 
esolveJsonModule 引入；游戏规则/内容/存档未改。

### 验证

- 
pm test：**71 项**通过（	ests/classroom-layout.test.ts 8 项：8排/16座识别、通道可达、每排桌椅阻挡、讲桌/边界、NPC 座位、备用点、物件区）。
- 
pm run typecheck、
pm run build 通过。
- Chrome headless E2E（生产构建）：初始坐姿画面；点击坐着的同学A→对话+头像；黑板/讲桌 toast；地垫→走廊→回教室；左移 2s 被第 4 排课桌挡住（截图）；回通道走到右侧桌边按 E→坐着的同学B对话；34 个请求全本地/外部0/控制台0。
- 截图：docs/assets/ai-classroom.png（入座）、i-classroom-collision.png（撞桌）、i-classroom-seated-talk.png（桌边按 E 对话）、i-classroom-furniture-map.png（家具调试图）。
- 未做：Windows 安装包未重建（仍 v1 程序化视觉）、Electron 实际窗口未重测、完整事件/存读档回归未重跑。

## 最终决定 — 回退 AI 生图，使用原创像素 v1（2026-12-26 晚，当前状态）

- 用户先后要求尝试 AI 生图教室、分体桌椅、再完善；随后明确表示「美术没需求了」「不要用生图的那一版，用你不生图的那一版」。
- 因此**全部回退 AI 视觉试验**：教室恢复为 Stage 3 v1 的原创程序化像素场景（`public/assets/art/classroom/room-classroom.png`、`props/*`、`scripts/art/generate_classroom_art.py`）；`CampusScene.ts` / `classroomLayout.ts` / `tests/classroom-layout.test.ts` 恢复为 8 套课桌椅 + 碰撞 + 四方向角色的 v1 实现。
- AI 相关的空教室/课桌/椅子原图、生成结果、坐姿 sheet、家具 JSON、处理脚本与报告全部移动到 `docs/experiments/ai-classroom/`，**不参与构建、不随游戏分发**；`public/` 中不再包含 AI 素材；`tsconfig` 去掉 `resolveJsonModule`。
- 当前测试：**68 项通过**（classroom-layout 5、content 9、engine 36、save 18）；`npm run typecheck` 通过。
- 已重新运行 `npm run dist:win` 重建 Windows 产物（最新为「午后 · 墨绿书院」教室 + 角色/头像 v3 + 六场景扩展 v4）：`ClassDynasty-Setup-0.2.0.exe` 137,105,582 字节、`ClassDynasty-Portable-0.2.0.exe` 121,036,301 字节；未签名。此前 v1/入座/眼睛修复版见历史记录。
- 规范/许可文档已同步回 v1；`docs/07_视觉样式规范.md` 保留 AI 试验归档说明。
- 下一步：不再做 AI 生图；按用户后续的功能需求完善游戏（如玩法、交互、稳定性、打包），每次改动跑 `npm run verify`。

## 继续精细 — 非生图 v1 正确入座（2026-12-26 夜）

- 用户澄清之前「角色坐在椅子后面」是看串了版本，并说「继续精细」。在**不改用 AI 图**的前提下，把之前用户要过的「同学坐在桌椅上」加到当前 v1 原创像素教室。
- 复用非 AI 的坐姿派生 sheet：`sit-*.png` 由 `scripts/art/make_sit_sprites.py` 从原站立 sheet 裁出头+躯干（16×16 单帧）；从归档复制回 `public/assets/art/chars/` 与 `scripts/art/`，不涉及生图。
- 座位：`classroomLayout.ts` 新增 `CLASSROOM_SEATS`/`NPC_SEAT_BY_ID`/`getSeatForNpc`；8 张课桌各有一把椅子，同学A→seat-2（课桌 116,112）、同学B→seat-4（348,112）、同学C→seat-3（116,194）。
- **修掉「坐在椅子后面」**：v1 椅子 `depth = desk.y + 38`；座位落点取 `desk.y + 33`（椅面附近），角色单独用 `seat.depth = desk.y + 39`（严格大于椅子 depth），因此角色绘制在椅子之上（坐在椅子上），而非被椅子盖住；同时角色下方露出椅子底座/椅腿，不会「悬空」或完全盖住椅子。
- 自检打磨：放大截图对比 `desk.y+31/33/35/37/39` 后选 `+33`（+39 会把椅子完全盖住，+33 可见椅面/椅腿且角色仍坐在椅子上）；补 6 项布局测试中的座位/depth 断言。
- `CampusScene`：教室里的 NPC 用坐姿 sheet（16×16、1× 显示）、小阴影；靠近转向；点击/按 E 对话；E 提示与点击框按坐姿高度调整；未分配座位/其他场景仍用站立 sheet。
- 验证：`npm test` **69 项通过**（classroom-layout 6 项：原 5 项 + 座位/depth 关系测试）；`npm run typecheck` 通过；Chrome headless E2E：点击坐着的同学A → 对话；从主通道向上→向左走到座位边按 E → 同学A 对话；**43 个请求全本地、外部 0、控制台 0**；截图 `docs/assets/classroom-sample.png`（已更新为入座后的画面）。
- 本轮 Android、正式内容、其他场景均未动；Windows 产物将随本轮重新构建。

## 继续精细 2 — 自检穿模/对位（2026-12-26 深夜）

- 按用户要求自己检查穿模/不对位，并放大对比坐姿落点 `desk.y+31/33/35/37/39`：
  - `+39` 时角色 16×16 会把 14×14 椅子完全盖住，看起来像悬空/无椅子；
  - 最终取 `seat.y = desk.y + 33`（椅面附近），并**单独**用 `seat.depth = desk.y + 39`（高于椅子 depth `desk.y + 38`）：角色画在椅子上面，同时椅子底座/椅腿在角色下方仍可见；角色顶部只压住桌面底边约 5px，是坐在桌前的正常遮挡。
- 逐时段核对：上午同学A（seat-2）、同学B（seat-4）；下午同学B；放学后同学C（seat-3）。三人都能点击对话；同学A 在座位旁按 E 也正常。截图见 `docs/assets/classroom-sample.png`（上午 A/B 入座）。
- 补站立 NPC 的身体阻挡（走廊/操场等占位场景中玩家不再与 NPC 穿模）；若因场景刷新导致玩家已在 NPC 内，允许先走出，避免卡死。教室坐着的 NPC 仍由桌椅碰撞覆盖。
- 回归：`npm test` 69 项通过；`npm run typecheck` / `npm run build` 通过；Chrome 实测上午/下午/放学后三个座位场景（44 请求全本地、外部 0、控制台 0）+ 座位旁按 E（43 请求、外部 0、控制台 0）。
- `docs/07_视觉样式规范.md` 已更新座位/depth 规则与 NPC 阻挡说明。

## 继续精细 3 — 修复地图角色"纯白眼睛"（2026-12-26 深夜）

- 用户指出角色眼睛纯白、没有黑色。检查原图脚本发现：16×24 地图帧的向下/侧面非眨眼帧，每只眼是"上一行深色 EYE + 下一行纯白"1×2px，1× 显示时白色占主导，读起来就是白眼。
- 修复 `scripts/art/generate_classroom_art.py`：向下帧眼睛两行都用 `EYE`（深色）；侧面帧同样两行深色；眨眼帧保持单行深色闭眼。重新生成全部站立 sheet + 头像 + 房间；再用 `scripts/art/make_sit_sprites.py` 重生成坐姿 sheet。NPC A/B/C 与 player 的地图/坐姿眼睛现在都是深色（头像仍保留小块高光，但主体是深色）。
- 验证：`npm test` 69 项通过；`npm run typecheck` / `npm run build` 通过；Chrome 重新截图 `docs/assets/classroom-sample.png` 与 `docs/assets/classroom-seating-detail.png`（A/B 放大图可见深色眼睛）。
- Windows 产物将随本轮重新重建。

## 美术重制 — 「午后 · 墨绿书院」（2026-12-26 夜，当前状态）

- 用户最新美术指令：「算了 美术你重构一下 自由发挥吧 先弄个教室」；随后明确「我感觉还是你自己画的好看 不要用ai生图了好吗」。据此**不再使用 AI 生图**，改为完全由项目自己的 Pillow 代码重绘教室；此前内置生图工具连续失败/被取消，没有产生或使用任何 AI 图片。
- 新美术方向：**午后 · 墨绿书院**——墨绿护墙板 + 蜂蜜橡木地板 + 暖金斜阳；重绘背景（灰泥墙/木线脚、双木框窗带云/远山/树/远处教学楼/奶油窗帘/金束带、墨绿粉笔黑板与涂鸦/粉笔槽/板擦、木框挂钟、值日表、公告板、墨绿门厅金边地垫、光影与木纹）和 6 个道具（课桌/椅子/讲台/矮柜/书架/盆栽）。全部为原创程序像素绘制，无 AI 成分。
- 新增 `scripts/art/generate_classroom_art_v2.py` 生成 `public/assets/art/classroom/room-classroom.png` 与 `props/*.png`；尺寸、摆放锚点、碰撞、座位坐标（seat.y=desk.y+33、seat.depth=desk.y+39）、角色/坐姿/头像全部沿用，所以玩法与 69 项测试不受影响。旧 `generate_classroom_art.py` 已改为仅生成角色/头像/UI 小图标/预览，不再覆盖新背景与道具；旧 v1 背景/道具备份在 `docs/experiments/procedural-v1/`。
- 角色仍沿用上一轮修好深色眼睛的原创像素 sprite（16×24 站立、16×16 坐姿）；本轮只重做教室，其他场景待按新方向重做。
- 文档同步：新增 `docs/STAGE4_CLASSROOM_REWORK.md`；更新 `docs/07_视觉样式规范.md`（v2.0 + §0 新方向）、`docs/ASSET_LICENSES.md`、README、`index.html` 徽标改为「教室重制 · 墨绿书院」与脚注；截图 `docs/assets/classroom-sample.png`、`docs/assets/classroom-seating-detail.png` 更新为新教室真实运行画面。
- 验证：`npm run verify` 通过（69 项测试、typecheck、boundary、build、offline）；真实 Chrome 截图确认新背景/道具/角色/坐姿全部正常加载、无控制台/外部请求问题。

## 角色美术重制 v3 — 「有虹膜的大眼睛」+ 16×32 行走 / 48×48 头像（2026-12-26 深夜，当前状态）

- 用户反馈：「主要是人物 你的眼睛要不是全黑 要不是全白」；随后提示「我Steam库里面有《星露谷》 实在不行你参考一下吧」。据此把重点从教室转到**角色/头像**；只参考像素表现原则，不复制游戏素材。
- 参考：查看本机 `E:/steam/steamapps/common/Stardew Valley` 下已安装 MOD（如 `[CP] Seasonal Cute Characters`、`[美化] 动漫肖像美化`）的截图/PNG；学到两点：① 地图小人的眼睛是「深色睫毛/轮廓 + 眼白 + 彩色虹膜」而不是单色；② 头像大眼要有白巩膜、彩色虹膜、深瞳孔、白色高光、上睫毛与眉毛。所有新图仍由本项目 Pillow 代码原创绘制，**未复制或分发 Stardew 素材**。
- 新增 `scripts/art/generate_characters_v3.py`：16×32 行走 sheet（64×128，4 方向 × 4 帧）与 48×48 原生像素头像。四角色虹膜色：玩家绿、A 紫、B 琥珀、C 青绿；每只地图眼 2×3px = 深色上睫毛 + 外侧眼白 + 内侧亮/暗虹膜；眨眼帧收成深色线；B 的眼镜改为 1px 暖棕细框，不再遮住眼睛。头像大眼含白巩膜、彩色虹膜（亮/暗）、深瞳孔、白色高光、上睫毛、眉毛；服饰/发型与地图 sprite 统一（玩家墨绿背心、A 紫长发粉发带、B 棕发眼镜琥珀背心、C 青发金发箍青绿背心）。
- 更新 `scripts/art/make_sit_sprites.py`：从 v3 站立 sheet 顶部裁 22px → 16×22 坐姿帧（64×88 sheet）。`classroomLayout` 座位落点 `desk.y+34`（原 +33），`depth=desk.y+39` 保持高于椅子（+38）。`CampusScene`：站立帧 16×32、坐姿帧 16×22；阴影、交互提示偏移、点击框按新高度更新（站立提示 -36、坐姿 -26；点击顶 站立 -30 / 坐姿 -22）。旧 `generate_classroom_art.py` 已退役，运行不写文件，避免覆盖新角色/教室。
- 验证：`npm run typecheck`、`npm test` 69 项通过；Chrome E2E：点击坐姿 A → 对话、键盘走到 A 旁按 E → 对话、下午点击 B、放学后点击 C 全部通过；新 16×32 行走帧移动无报错；45 个请求全本地、外部 0、控制台错误 0。截图：`docs/assets/classroom-sample.png`、`docs/assets/character-dialogue-v3.png`、`docs/assets/character-portraits-v3.png`、`docs/assets/characters-v3-sheet.png`、`docs/assets/classroom-seating-detail.png`。
- 说明：教室背景/道具仍为 v2「午后·墨绿书院」；旧 v1 全套美术（含旧角色/头像/UI）备份在 `docs/experiments/procedural-v1/`。Windows 产物将随本轮重建。

## 入座层级修正 v3.1 — 讲台在上方，人物在椅子下面（2026-12-26 深夜，当前状态）

- 用户确认题目：「讲台是在上方还是在下方？如果在上方的话，就把人物与椅子改一下，改成人物在椅子下面，椅子贴图在人物上面。」答：**讲台在上方**——`podium` 位于 (228,52)，在教室顶部中央、黑板下方；黑板 (168,2)-(344,46) 也在顶部。
- 按此调整 `classroomLayout.ts`：`seat.y = desk.y + 31`（v3 的 +34 上移 3px，让头/肩从椅背后露出）；`seat.depth = desk.y + 37`。椅子 depth 保持 `desk.y + 38`，课桌 depth 保持 `desk.y + 22` → 深度顺序 **课桌(22) < 人物(37) < 椅子(38)**，人物在椅子下面，椅子贴图盖在人物下半身上面。
- `CampusScene`：坐着的同学默认面向 `up`（讲台/黑板方向，先看到后脑/发饰）；玩家进入 34px 内时转向玩家（down/left/right/up），玩家离开后转回 `up`；初始动画 `sit-idle-up`。点击框（顶 y-22、底 y+4、宽 ±10）、E 提示（y-26）与交互距离不变。
- 验证：`npm run typecheck`、`npm test` 69 项通过（classroom-layout 座位测试更新为「课桌 22 < 人物 37 < 椅子 38、人物在椅子下面」）；Chrome E2E 点击 A / 走到 A 旁按 E / 下午 B / 放学后 C 对话全部通过，行走无报错；45 个请求全本地、外部 0、控制台错误 0。截图 `docs/assets/classroom-sample.png` 与 `docs/assets/classroom-seating-detail.png` 更新为人物背对镜头、椅背在前的新层级。
- README / docs/07 / STAGE5 / STAGE4 / index 脚注已同步。Windows 产物随本轮重建。

## 黑板标语重绘 — 「好好学习 天天向上」完整清晰（2026-12-26 深夜，当前状态）

- 用户反馈：「黑板上面的好好学习天天向上重绘一下 都不完整了」。放大检查发现：新教室生成器用 simhei 11px + 1-bit 阈值化，汉字细横画在小字号丢失（“天天向”等字残缺），且下方小皇冠/太阳涂鸦压到字。
- 修复 `scripts/art/generate_classroom_art_v2.py`：粉笔标语改用微软雅黑粗体（`msyhbd.ttc`）16px 渲染再阈值化（`pixel_text` 阈值 140），实测 137×22、八个字笔画完整；居中放置黑板内 `(x=256-w/2, y=9)`。删掉会压字的皇冠/太阳涂鸦；保留两侧小粉笔星、文字下方的手绘粉笔下划线与零星粉笔灰。重跑脚本重新生成 `public/assets/art/classroom/room-classroom.png`（道具不变）。
- 验证：`npm run typecheck`、`npm test` 69 项通过；`npm run build` 通过；Chrome 重新截图确认游戏内标语完整可读。截图：`docs/assets/classroom-board.png`（黑板特写）与 `docs/assets/classroom-sample.png` 已更新。Windows 产物随本轮重建。

## Stage 6 — 六场景美术扩展（2026-12-27 凌晨，当前状态）

- 用户要求：以已验收的教室「午后·墨绿书院」为基准，完全用自写程序绘制（不调用任何 AI 生图/浏览器生图）完成六个场景：学校走廊、操场、教师办公室、玩家家中、图书馆、天台；先走廊、后其余五个；每场景独立背景/独立保存/接入 Phaser，保留移动、NPC、碰撞、交互、对话、UI、存档，可用门切换并在实际游戏中测试。
- 新增 `scripts/art/scene_kit.py`：与教室 v2 同源的色板/像素原语（木地板、瓷砖、护墙板、砖墙、天空渐变、云、树、盆栽、暖光、字牌、书架）；新增 `scripts/art/generate_scenes_v4.py`：六个独立绘制函数，各输出 512×288 `public/assets/art/scenes/<theme>.png`，支持单场景生成；全部自绘、无 AI/无外部素材。
- 六个场景成稿：①走廊（三扇主题木门 + 三处底部出口、光荣榜/公告栏/校徽/窗/绿金地毯）；②操场（天空、红砖教学楼+钟楼、环形跑道、足球门、篮球场/篮架、旗杆校旗、树/长椅/绿化）；③教师办公室（百叶窗、软木公告板、办公桌+显示器/台灯/茶杯/作业本、椅子、饮水机、文件柜、书架、地毯）；④玩家家中（落日晚霞窗、木床/被子/兔子玩偶、床头柜/暖灯、电脑桌/显示器/键盘、衣柜、书架、圆地毯、绿植）；⑤图书馆（三拱窗、通顶书墙/木梯、矮书柜、地球仪/目录柜、两张阅读桌/绿罩台灯/书、酒红墨绿地毯）；⑥天台（晚霞天空/校园远景、金属网围栏/灯串/小旗、水塔、通风机组、天线、长椅、积水/裂缝/苔藓、楼梯间门）。
- 接入：新增 `src/game/sceneLayouts.ts`（六场景 bounds/spawn/solids/spots/fallbackSpots/exits/objects）；`CampusScene` 预加载并按 theme 走 `buildScene()`（新场景用独立背景+数据碰撞+出口+物件+NPC 站位），未知主题仍保留旧占位兜底；`locations.ts` 新增 office/home、走廊出口扩展为 six 门（classroom/office/library/playground/rooftop/home）；`app.ts` 增加七场景徽标映射与 19 个可观察物件的 toast 文案（含教室 3 个）；`index.html` 更新操作提示/脚注；未改核心规则、存档格式、教室/角色/头像/坐姿及既有 NPC 日程。
- 测试：新增 `tests/scene-layouts.test.ts` 5 项（场景齐全/独立 key、出生点+NPC 站位+备用点可通行、每个出口可达、每个物件可接近、NPC 点位不压出生点）；`tests/content.test.ts` 更新为 7 地点/走廊六出口；全套 **74 项通过**。`npm run typecheck` / `npm run build` 通过。
- 真实 Chrome E2E（生产构建，`.tmp/e2e-scenes.mjs`）：教室点击门→走廊；走廊 C 按 E/点击对话；走廊公告栏/光荣榜点击 toast；六门逐一轮流进入并返回（办公室/图书馆/教室/操场/家中/天台）；各场景代表物件点击 toast（办公桌/阅读桌/篮球架/电脑/水塔）；下午图书馆 A 对话；放学后走廊 B、操场 A 对话；WASD 移动；**57 个请求全本地、外部 0、控制台错误 0**。每个场景均保存实际运行截图到 `docs/assets/scenes/`。
- 文档：新增 `docs/STAGE6_SCENES_EXPANSION.md`；同步 README、docs/07 视觉规范（v4.0 + §0.1 六场景规范）、docs/ASSET_LICENSES。
- Windows 产物随本轮重新打包（大小见下方最新记录）。

## 操场修正（按原图）— 体育设施结构与阴影（2026-12-27 凌晨，当前状态）

- 用户要求仅基于原操场图修正，不重做场景：保留构图/教学楼/绿地/树木/整体色彩/顶部 UI/底部操作栏。针对 10 项问题重写 `scripts/art/generate_scenes_v4.py` 的 `make_playground()`（其余五场景与教室不动）。
- 跑道：旧椭圆环 + 被步道截断 → **完整闭合规则田径场**（上下平行直道 + 对称半圆弯道；四道 6px 等宽，半径 71/65/59/53/47；分道线闭合连续；底直道加黑白格起终点线）；步道改为跑道右侧与球场左侧之间的砖石路，不再穿过跑道。
- 足球场：旧只有内场椭圆/小门 → **完整矩形球场**（78..214×164..238，割草条纹、边线、中线、中圈/开球点、双端罚球/球门区、罚球点/弧、角球弧、两座带门柱/横梁/球网的球门），满足两端禁区/小禁区与球门要求。
- 篮球场：旧纵向/篮架立柱穿场 → **横向 176×98 标准比例**（边线、中线、中圈、两端 keys/罚球线/罚球弧、左右镜像三分线）；两座篮架完整：矩形篮板+红色瞄准框、橙筐、下垂篮网、钢柱、底座、顶部悬臂，**支撑全在底线外侧**；取消旧式穿场立柱。
- 长椅/垃圾桶移出道路与入口，放到广场右侧草坪；加入体育器材筐与锥桶（数量克制）；底部旧「教学楼」门楼牌改为木制方向指示牌 `← 走廊`，仍为出口；`sceneLayouts.playground` 同步新 solids/spawn(280,242)/NPC 点位/出口区域(258..356×260..287, 含指示牌)/双篮架命中框。
- 比例：`SceneLayout.characterScale=0.68`（新增字段）；`CampusScene` 设置玩家/玩家阴影/NPC sprite 的缩放，阴影椭圆、点击框（±10*s、站立顶 -30*s）、E 提示（-36*s）、NPC 阻挡半径（12*s）同步缩放；操场人物约 22px 高，相对球场/跑道/建筑不再过大；其他场景默认 1。
- 阴影：太阳右上→所有投影落向左下，使用 RGBA overlay 合成：建筑投影、3 棵树冠影、旗杆长影、两座球门影、篮架底座/悬臂影、长椅/垃圾桶/器材筐接触影；玩家/NPC 脚下阴影由引擎随缩放绘制。其余场景原有接触阴影/暖光保留。
- 验证：`npm run typecheck`、`npm test` **74 项通过**（scene-layouts 继续验证新出口/物件可达）；`npm run verify` 通过；Chrome 生产构建实测：操场墨绿/建筑/绿化保持，点击左篮架→toast（篮球架…）、点击「← 走廊」牌→回走廊、下午进球场点击缩放后的同学C→打开对话、WASD 移动，控制台错误 0。最终截图覆盖 `docs/assets/scenes/playground.png`。

## Stage 7 — 整夜自主开发：班级社会模拟/班长竞选/同学委托/课堂发言小游戏（2026-12-27 凌晨，当前状态）

- 依据工作区《班级王朝》超详细自主开发总执行指令.md（完整 2188 行）开展整夜自主开发。先审查现有 7 地点/3 NPC/静态示例内容/36+18+... 测试，保护全部既有场景与教室美术；按「核心系统→内容→UI→测试」增量实现，不新增场景/人物/世界观。
- 数据与存档：bump schema v3；新增 respect、reputation（守信/担当/体谅）、social（moods/ties/memories/plans/chronicle）、politics（term/phase/electionDay/declared/platform/campaign/pledges/lastElection/holder/approval/mandate）、quests、minigames.debate；新增 defaults.ts、social.ts、politics.ts、quests.ts、debate.ts。envelope 增 v2→v3 迁移（v0/v1 沿链升级）；state.ts 严格校验+reconcile 补全；旧档数值/flags/actedThisPeriod 保留。
- NPC 自主行为：时段开始生成确定性计划（原日程为默认；低心情≤24 放学到天台；玩家参选后 B 下午图书馆/放学操场拉票；C 放学按关系≥62 去找A/B）；advancePeriod 内 runSocialTick 按同地点成对结算关系/心情/动态，campaign 拉力累积（最多计 4 次）；记忆 12 天时效/同类封顶，进入投票 bias。
- 竞选：第 3 天放学后首投、每 10 天改选；三纲领（study/unity/service）真实履职目标；declareCandidacy、giveCampaignSpeech（教室/AP/精力/递减）、spreadSmear（走廊，C信任≥58且心情≥45才成功，失败反噬+记忆）、performClassService（守信/体谅/好感/记忆）；ask-support 写入承诺；forecastVotes/evaluateVoter 与正式投票同一公式、无随机、每选民分数+原因；resolveElection 先评估上一届履职（完成奖励信任/认可/守信，失约扣信任/守信并写 promise-broken 记忆），再计票、更新 holder/approval/mandate/next electionDay；openCampaignIfDue 开下届。平衡调整：B 的拉票关系增量 +1、rivalActions 计入上限 4×1.8、关系权重 0.22、smear −4；用真实可执行路线单测验证可胜选。
- 委托：content/quests.ts 两条，acceptQuestId 对话接取，progressQuests 由行动/对话/小游戏/事件钩子推进，finishQuest 发奖励/失约后果并写记忆/关系/关系温度；expireOverdueQuests 跨日逾期；重复接取/重复逾期防护。
- 小游戏「三席说服」：core/debate.ts 13 张牌、4 张手牌、3 轮 A/C/B 关切、确定性洗牌、切中+1、每局一次换牌、S/A/B/C 评级（S≥24且min≥5、A≥19且min≥3、B≥13）；finishDebate 扣 1AP/3精力、记录 minigames.debate，S/A/B 提升知识/影响力/担当/体谅/认可与 impressed 记忆；UI debate-overlay 全屏弹窗+大按钮+移动单列。
- 内容正式化：npcs 增 style/respect 并重写 role/description；locations/actions/dialogues/events 去掉示例占位，保留原 id/数值/日程；A/C 对话新增委托接取、B/C 新增专属选项；events 新增 rumor-storm（weekday2 afternoon + reputationAtMost reliability 42；own-up 触发守信+6/体谅+2/信任+1/记忆）；content-validate 扩展校验；content tests 更新并新增委托/动态/非法配置断言。
- UI：index 新增 班级/任务 tabs 与面板、minigame-box、HUD/脚注文案；app.ts 接入 ClassView/QuestView/DebateOverlay，onDeclare/onSpeech/onSmear/onService/onOpenDebate/onDebateFinished；announceChanges 把新增班级动态写日志/toast，选举后自动打开班级面板；对话显示态度/认可/心情/当前活动/最近记忆；地点在场同学显示认可/心情/计划；OBJECT_FLAVOR 清掉示例占位；config.version 0.3.0-dev。CSS 追加 Stage 7 样式；修复 toast 遮挡抽屉（z38）、移动端抽屉全屏固定（z92、100dvh、按钮≥40px）、小游戏弹窗固定全屏置顶（z120、窄屏单列）。
- 测试：npm run verify 全过；vitest 6 文件 **101 tests**（classroom-layout 6、scene-layouts 5、content 11、engine 36、save 19、systems 24）；core 边界 14 文件通过；offline 扫描 37 源文件+3 dist 自资源通过；build index-Brt0brHf.css / index-DFiEEQop.js（最终构建）。
- 真实 Chrome 生产构建 E2E（.tmp/e2e-overnight.mjs，headless=new）：加载教室→班级面板宣学风→演讲 AP2→1→走廊与C对话接「把话带到」→下午 B 真实在图书馆拉票、与B对话委托完成→回教室课堂发言 UI 三轮实点到 S 级（25/45）→推进到周三放学后自动投票，面板自动打开显示结果（本次仅1次演讲无承诺，B 3:0 当选，真实）→周四小测事件正常弹出并选择→390×844 移动视口全屏抽屉/宣布/小游戏单列点击；consoleErrors 0、总请求 56 唯一 56 全本地 127.0.0.1:4173、外部 0。截图见 docs/assets/stage7/。
- 场景保护：本轮未运行任何美术生成器、未修改 public/assets/art/**、classroomLayout.ts、sceneLayouts.ts、CampusScene.ts；教室/七场景原样保留；上一轮未确认的操场拆分预览仍在 scripts/docs/review，不应用。
- 未完成/未测试：Windows 安装包未重建（先前 electron-builder 卡在解包；本轮未声称出新 EXE）、Electron 外壳未重测、Android 原生/真机/APK 未做（仅 390×844 Chrome 视口）、玩家胜选后的完整 UI 走查/流言事件 UI/放风声 UI 未在浏览器逐一点击（核心单测已覆盖）；仅 1 个职位/1 个小游戏/2 条委托；详见 docs/STAGE7_SOCIAL_SIMULATION.md。

## Stage 8+ — 班委治理/提案/罢免、出勤纪律、新委托/小游戏、PWA 与跨平台（2026-12-27 02:22，当前状态）

- 在 Stage 7 基础上新增：班委团队（学习/纪律/劳动委员 + 班长；办公室自荐、单职务限制、差异化职责与被动、零履职更替、任期同步）；班级提案 3 项（study-sprint/fair-duty/sports-festival）真实投票与持久政策；玩家对 B 的不信任案（任满2天/每届一次/≥2票/2天后补选）与玩家低评价自动罢免；每日出勤（准时/迟到/缺席）、纪律分、教师办公室反馈与谈话；2 条新委托（A 考前互助2次自习、B 给班级活动热场投篮B级）；第二小游戏「操场定点投篮」（5次出手/3种位置/实时力度条/评级/政策加成/记忆与认可联动）；动态事件「周五放学后的小聚」；WebAudio 原创合成 BGM+12 音效与控制；schema v4 与 v3→v4 迁移；UI 新面板/弹窗/安全区/禁用与反馈样式；PWA manifest/icons/Service Worker 预缓存/离线/更新/GitHub Pages workflow+文档；Capacitor 9.2.1 Android 工程、Gradle debug APK 0.3.0；Windows Portable 0.3.0 clean 成功、Setup 0.3.0 已生成（含额外模块版本）。
- 测试：npm run verify 全绿；7 文件 **121 tests**；Chrome 生产构建 Stage 8 E2E（在线+断网离线+移动视口）通过，consoleErrors 0、外部 0；子路径 /class-dynasty/ 在线/离线测试通过；Android Gradle BUILD SUCCESSFUL + aapt2/assets 检查；未做 iOS/Android 真机；Electron 桌面完整人工 UI 实测未做。
- 场景保护：未重绘/修改任何 public/assets/art 场景与角色；未改 CampusScene/classroomLayout/sceneLayouts。文档：docs/STAGE8_PLUS_FINAL_REPORT.md、docs/GITHUB_PAGES_DEPLOY.md。未执行任何 GitHub 上传/登录/邮件。

## 后续计划（未开始，等待相应条件）

- 视觉：当前为原创像素 v1 教室；AI 生图方向已回退。后续按用户明确要求再做（其他场景可继续用程序化像素或按 `07_视觉样式规范.md` 重做；不再自动做 AI 生图）。
- Stage 1-C：按正式设计文档替换示例内容、扩展日程/事件/对话；玩家男女选择；音效。
- Stage 2-Android：Capacitor 9.2.1 + Filesystem；需安装 Android Studio ≥2026.1.4 + Android SDK（Platform 37 / Build-Tools 36.0.0 / Platform-Tools）——系统级安装，需用户明确批准。
- 发布打磨：NSIS 安装器实测、代码签名、正式应用名/图标、性能测试、Electron 导出/导入实测。

## 1.0.1 — 星露谷式时间系统 P0（2026-12-27，当前状态）

- 按用户补充的“上午三节、下午三节、每节40分钟+10分钟课间、课后服务1小时、18:00放学”要求，采用 GPT 最终六节课方案；默认自动时钟（现实1秒=游戏1分钟），07:30–22:00，删除普通入口的“下一时段”，18:00后可主动睡觉、22:00强制睡觉。
- 六节课表 30 位（三师/科学活动/班会复用）；教师状态牌/讲台/座席/今日指引读当前课节；午餐11:30–12:30并保留旧手动午餐；教师事件改到第二周周一下午、周二下午、周三下午第4节；自动竞选18:00结算；AP仍2/2/1、仅三规则阶段发放。
- 存档仍v5；clockMinutes缺失时按period补齐；旧档兼容。URL `?manual=1` 仅用于回归 E2E。
- 验证：`npm run verify` 通过；自动时钟、六节课/教师牌、13:30教师事件/18:05睡觉 E2E通过（见 docs/RELEASE_1.0.1_TIME_SYSTEM.md）。Windows 1.0.1 构建、Android 1.0.1 构建、Pages 部署记录见 release/ 与 Actions。
- 未做：行动固定分钟消耗、每节课独立小游戏、教师逐分钟AI、倍率、GPT“7入口→4入口”降噪；三个空档仍是占位作息。

## 1.0.2 — 时间倍率放慢 + 必须到床边睡觉（2026-12-27，当前状态）

- 用户反馈 1.0.1 的 1 秒/游戏分钟太快；ChatGPT 旧会话、新会话、直接打开均 ERR_TIMED_OUT，按同一口径算表后把默认改为 2 秒/游戏分钟（在校约21分、整日约29分），菜单新增 1/2/3 秒三档（localStorage 保存，不写存档）。只改 tick 间隔，clockMinutes/日程/AP/旧档不变。
- 睡觉改为必须到家中床边（床矩形 14 游戏像素内）：HUD 睡眠按钮远床禁用显示“到床边才能睡觉”；走到床边后可直接点击床或点睡觉按钮；18:00 前不可睡；21:59 不在床边则时钟停在 21:59 并提示，走到床边后才在 22:00 强制睡觉。CampusScene 新增 campus:proximity 事件；App 跟踪 nearbyObjectId、isAtBed、tick 宵禁守卫、onSleep 校验、床边点击床睡眠。
- 验证：209 tests、npm run verify 通过；auto-clock E2E 在远离床时点击睡觉无效、走到床边后睡到第2天；late-night-bed E2E 在 21:59 远离床等 4.2 秒仍停第1天，走到床边后 22:00 自动进入第2天；六节课/教师事件 E2E 继续通过。
- 用户选择结局方案 3 + 总评：一学年（2学期）结束后进入双结局（当选过班长→班长结局·领航；未当选→同学结局·同行）+ 学年总评（两学期平均六维/总评、累计证据、班主任总评、两学期评级），结局后不能再继续第3学期（continueSemester 拒绝）；resolveElection 记录 career:monitorTerms。新增 ending.ts、ending.test.ts（4项）与 final-ending E2E；全量 27 文件/213 tests。
- 版本 1.0.2；Android versionCode 10002；Windows/Android 1.0.2 产物重建；Pages 部署见 Actions。
- 仍未做：行动固定分钟消耗、课上小游戏/教师逐分钟AI、7→4 降噪、真机验收；GPT 连上后可再复核 2s 默认值。

## 1.0.3 — 每年小评 + 六年毕业大评（2026-12-27，当前状态）

- 用户要求“每年一小评 六年毕业一大评”，把 1.0.2 的一学年结局扩展为小学 6 学年=12 学期=240 校日：第 2/4/6/8/10 学期结束触发学年小评（可继续下一年）；第 12 学期结束触发六年毕业大评+双结局（班长/同学）；`FINAL_SEMESTER_INDEX` 改为 12；`continueSemester` 到第 12 学期后才拒绝。
- 新增 `buildYearReport`（两学期平均、六维、累计证据、班主任小评）与 App `renderYearReport`；毕业总评按 12 学期平均，显示六个学年评级、六年累计证据、毕业评级/称号、班主任毕业总评；按钮文案改为“查看学年小评/查看毕业总评”。
- 存档仍 v5；1.0.2 一学年结局存档现在进入第 1 学年小评并可继续；`career:monitorTerms` 跨年累计当选班长届数。
- 测试：27 文件/214 项；新增 year-review E2E（第1学年小评→第41天）；final-ending E2E 改为 12 学期/240 校日；自动时钟、床边睡觉、21:59 宵禁 E2E 继续通过。
- 版本 1.0.3；Windows/Android 1.0.3 产物重建；Pages run 见 Actions。
- 未做：行动分钟消耗、课堂小游戏/教师逐分钟AI、7→4降噪、真机。

## 1.0.4 — 走廊食堂入口（2026-12-27，当前状态）

- 用户指出食堂有场景/按钮但没有入口门：走廊底部操场与家之间新增原创像素「食堂」门（取餐窗口+餐盘+牌匾+地垫），由 generate_scenes_v4.py 重新生成 corridor.png；sceneLayouts corridor 增加 cafeteria 出口区 (146,222)-(206,287)；食堂场景原有“走廊”门保留。
- 新增 scene-layouts 测试断言走廊食堂门位置与食堂返回出口；新增 corridor-cafeteria-door E2E：走廊点击新门→食堂，console errors 0；截图 .tmp/landscape-shots/C1-corridor-cafeteria-door.png。
- 全量 27 文件/215 tests；版本 1.0.4；存档 v5 不变。
