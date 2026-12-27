# 1.0.1 — 星露谷式时间系统 P0 实施报告

日期：2026-12-27  
实现范围：连续游戏时钟 + 六节课表 + 自动时段边界 + 睡觉跨日 + 教师/竞选/午餐适配。  
设计依据：[GPT_STARDEW_TIME_SYSTEM_6_LESSONS_2026-12-27.md](GPT_STARDEW_TIME_SYSTEM_6_LESSONS_2026-12-27.md)

## 1. 实现结果

- 默认实时 1 秒 = 游戏 1 分钟，日 07:30–22:00；打开面板/对话/教师卡/事件/小游戏/学期总结/存档锁只读提示时暂停；切后台/锁屏暂停；不做离线补算。
- 自动模式下移除“下一时段”；18:00 后可主动“睡觉，进入下一天”，22:00 强制睡觉；睡觉/强制睡觉统一走原有日终与学期结算。
- 课表扩到 30 位（5 天 × 6 节），每节 40 分钟 + 10 分钟课间；原有三位老师、科学活动、班会复用，未新增老师/学科。
- 规则时段仍是上午/下午/课后；AP 仍是 2/2/1，只在 07:30、13:30、16:00 发放。课程/课间/午餐/午间休息/课后服务/放学不刷新 AP、不额外扣精力。
- 午餐：11:30 发放基础 +5；11:30–12:30 食堂“吃午餐/和同学同桌”可用（C 在食堂）；12:30 未吃记 skipped，不扣纪律/评价/关系。手动模式保留原“下午午餐”行为以兼容旧测试。
- 教师事件：数学课小帮手=第二周周一 13:30（第 4 节数学）；语文表达练习=第二周周三 13:30（第 4 节语文）；英语单词挑战=第二周周二 13:30（第 4 节英语）。仍只在教室、仍每周最多 2 次、每学期一次、零惩罚选项。
- 竞选：自动模式 16:00 只进入课后规则阶段；**18:00 正式放学才结算第 3/13/23 天选举**。手动模式进入课后时（时钟视为 18:00）结算，旧路线不变。
- 教师状态牌/课堂座席提示/讲台/“今日”指引按当前课节读取；课间/午餐/放学时牌隐藏。指导页文案改为自动时钟说明。
- 旧存档缺 `clockMinutes` 时按 `period` 补齐：上午 07:30、下午 13:30、课后 18:00；schema 仍 v5。
- 保留 `?manual=1` 给回归 E2E：显示旧“下一时段”，不启动自动时钟。普通 Web/桌面/安卓入口不使用该参数。

## 2. 关键文件

- `src/core/clock.ts`（新增）：时钟常量、六节课窗口、日程标签、检查点、午餐窗口、睡觉判断。
- `src/core/engine.ts`：`advanceClockMinutes`、`sleepToNextDay`、自动边界接入、午餐/AP/时钟兼容；`advancePeriod` 的 `preserveClock`。
- `src/core/politics.ts`：18:00 才结算自动竞选。
- `src/content/classLife.ts`：30 节六节课表与教师映射。
- `src/content/events.ts`：三个教师事件改到周一下午/周二下午/周三下午第 4 节。
- `src/ui/app.ts`：1 秒 ticker、暂停判定、睡眠按钮、HUD 时钟、自动模式/手动模式、当前课节教师牌。
- `src/ui/guide-view.ts`、`src/core/guidance.ts`、`src/core/tutorial.ts`：自动时钟文案与“让时间流逝”教程步骤。
- `index.html` / `src/style.css`：HUD 时钟、睡眠按钮、隐藏旧“下一时段”。
- `tests/clock.test.ts`（新增 7 项）：自动边界、午餐、AP、选举 18:00、22:00 强制睡觉、18:00 后主动睡觉、教师事件 13:30、手动推进时钟。
- 受影响的旧测试：`tests/class-life.test.ts`、`tests/teachers.test.ts`、`tests/teacher-events.test.ts`、`tests/guidance.test.ts`、`tests/cafeteria.test.ts`、`tests/engine.test.ts`（六节课/教师事件时间/AP 文案/自动时钟）。

## 3. 测试与 UI 证据

- 全量：`npm run verify` 通过；单元测试 26 文件、**209 项**。
- `scripts/e2e/stage10-auto-clock-ui.mjs`：自动时钟 07:30→07:33；无“下一时段”；导入 18:05 存档后“睡觉，进入下一天”可用；睡觉后第 2 天 07:30、AP 2/2、精力 70→80。
- `scripts/e2e/stage10-auto-lessons-ui.mjs`：08:05 显示“第 1 节课”并出现林老师教师牌；导入第二周周一 13:29 存档后 13:30 自动进入下午并弹出“数学课的课堂小帮手”。
- `scripts/e2e/stage10-teacher-events-ui.mjs`：13:30 自动触发、点击帮忙、教师反馈“陈老师”进入班级出勤/反馈折叠。
- 旧的手动 E2E 统一加 `?manual=1`；`stage10-teacher-card.mjs`、`stage10-cafeteria-ui.mjs`、`stage10-cross-platform-ui.mjs` 等旧流程可继续运行。
- 旧自动档导入测试：真实 Chrome 导入 18:05 存档、初始自动档、睡觉后状态均正常，console errors 0。

## 4. P0 之外 / 已知未做

- 每堂课/每次场景互动的固定分钟消耗（本版只有日程时钟自动流逝；行动仍按 AP/精力结算）→ GPT 方案中的 P1。
- 玩家上课期间的随机小测/独立课堂小游戏、教师逐分钟移动 AI、时间倍率设置。
- 10:30–11:30、12:30–13:30、16:00–17:00 三个空档仍按 GPT 的占位安排（自由活动/午间休息/课后活动）；真实学校作息若不同，只需改 `src/core/clock.ts` 边界与 `src/content/classLife.ts` 课表数据。
- GPT 的 1.0.x“7 入口压成 4 入口”的信息层级/降噪改造**尚未开始**，本轮只做时间系统；建议下一轮单独做并在真机/多分辨率上回归。
- Android/iPhone 真机仍未验收；Windows 包仍无代码签名。

## 5. 版本与产物

- 版本：1.0.1；Android versionCode 10001 / versionName 1.0.1；存档 schema v5。
- 构建产物：见 `release/` 与 `RELEASE_NOTES_1.0.1.md`。
  - `ClassDynasty-Setup-1.0.1.exe`：123,991,612 B；SHA-256 `1DE1FD7A79B0DE4D64AD33899BCF9E92678112EB078EF2509206B7CD6C86E31A`
  - `ClassDynasty-Portable-1.0.1.exe`：113,002,884 B；SHA-256 `C30EA72744C03916CD14A470813C22419416E8BCE2F90A5279D489B142564C77`
  - `ClassDynasty-Android-debug-1.0.1.apk` / `班级王朝-v1.0.1-安卓横屏版.apk`：7,597,369 B；SHA-256 `23455482605A79ABBC8D1E59EA93697C89254757BFC7914DC09BA2EDF5E4538B`
- 线上：GitHub Pages（class-dynasty）；Actions run `52103715745` 部署成功，线上版本 1.0.1 已用 Chrome 验证（自动时钟、无“下一时段”、SW 就绪）。真实 iPhone/iPad 与中国运营商网络仍未测。
