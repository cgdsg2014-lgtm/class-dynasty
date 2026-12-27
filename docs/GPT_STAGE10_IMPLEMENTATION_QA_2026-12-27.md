# Stage 10 实施前追问：ChatGPT 的实现决策

> 来源：ChatGPT 新对话 [「班级王朝游戏设计 (8)」](https://chatgpt.com/c/6b30b1ec-e7e8-83ec-b102-55a33981b3cd)，2026-12-27。原对话「班级王朝游戏设计 (7)」达到上下文上限后，按 ChatGPT 提示开新聊天重发实施前追问。  
> **ChatGPT 已完整回答（13,775 字符），DSH 已读完整个回复后才开始按此实施。**  
> 发送原文见 [GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md](GPT_STAGE10_DETAILED_PROMPT_2026-12-27.md)；上一轮总体方案见 [GPT_STAGE10_REPLY_2026-12-27.md](GPT_STAGE10_REPLY_2026-12-27.md)。  
> 本文件是 ChatGPT 回复的完整实现要点整理（表格/代码按回复原意）；执行设计以本文为准，尚未实施的部分以当前代码实际状态为准。

## 1）学期状态机与存档

### 1.1 新增 `semester`，不要塞入 flags；建议 schema v5

```ts
type SemesterStatus = "active" | "evaluating" | "completed";

interface SemesterState {
  index: number;              // 当前学期序号，从 1 开始
  status: SemesterStatus;
  startDay: number;           // 当前学期开始的全局校日
  endDay: number;             // startDay + 19
  daysCompleted: number;      // 0..20
  counts: SemesterCounts;
  evaluation: SemesterEvaluation | null;
  history: SemesterArchive[];
}

interface SemesterCounts {
  learningActivities: number;
  dutiesCompleted: number;
  classServices: number;
  relationshipInteractions: number;
  questsCompleted: number;
  attendancePoints: number;
  attendanceDays: number;
  classSupportPoints: number;
}

interface SemesterEvaluation {
  score: number;
  grade: "S" | "A" | "B" | "C" | "D";
  dimensions: {
    academic: number;
    influence: number;
    responsibility: number;
    reliability: number;
    empathy: number;
    discipline: number;
  };
  titles: string[];
  evidence: string[];
  evaluatedAtDay: number;
}

interface SemesterArchive {
  index: number;
  startDay: number;
  endDay: number;
  evaluation: SemesterEvaluation;
  counts: SemesterCounts;
}
```

`history` 只保存已完成学期快照；当前学期实时计数放 `counts`，不保存多套副本。

### 1.2 第 20 校日结算时机

推荐：**第 20 校日放学后推进时先结算学期，不进入第 21 校日早晨**。流程：

```
玩家处于第20校日最后时段
→ advancePeriod() 完成正常的放学/时段结算
→ 检测当前学期 daysCompleted === 20
→ semester.status = "evaluating"
→ 生成 evaluation
→ 归档当前学期
→ semester.status = "completed"
→ state.finished = true
→ 返回 semester_completed 事件 + evaluation
→ UI 展示学期总结
```

**责任分配**：`advancePeriod()` 只负责检测结束条件并返回结算事件；`evaluateSemester(state)` 是纯函数（只生成评价，不改存档）；`archiveSemester(state, evaluation)` 把快照加入历史；`continueSemester(state)` 只负责继续动作，不能由 UI 直接改字段；学期总结 UI 只展示，不能生成评价或归档。必须避免 `advancePeriod()` 每次调用都重复归档。

推荐伪代码：

```ts
if (state.semester.status === "active" && state.semester.daysCompleted >= 20) {
  const evaluation = evaluateSemester(state);
  state.semester.evaluation = evaluation;
  state.semester.history.push(createSemesterArchive(state.semester, evaluation));
  state.semester.status = "completed";
  state.finished = true;
  return { ok: true, event: "semester_completed", evaluation };
}
```

`finished` 用于阻止常规推进；学期总结时 `advancePeriod()` 不再继续推进；只有用户选择“继续下一学期”或“重新开始”才解除。

### 1.3 继续下一学期

- 第二学期从全局第 21 校日开始；第一学期结束于第 20 校日。学期内校日编号可以另行显示为第 1 天，但不建议改现有全局 `day` 逻辑。
- `politics.term`：继续现有任期机制，**不要与学期序号混用**。
- `politics.phase`：重置为新周期初始状态。
- `politics.electionDay`：新学期开始后的第 3 校日，即全局第 23 校日；第 21、22 校日允许正常校园活动，不开启正式投票；第 23 日进入投票阶段。
- `holder`：保留上一任班长直到新选举完成（标为“上一任班长/暂代班长”）；`termStartDay` 不强制改写；`lastElection` 保留。
- `pledges`、`campaign`、`platform` 清空；`approval`、`mandate` 重置新周期竞选数据。
- `council`：旧任期结束；班委暂时保留到新任期确认（或按既有逻辑重新确认），不能突然丢失履职记录。

**继承/重置清单：**

| 数据 | 下一学期处理 |
|---|---|
| 玩家 energy | 按现有日常恢复规则恢复，不强制满值 |
| knowledge / influence | 继承 |
| reliability / leadership / empathy | 继承 |
| NPC affinity / trust / clout / respect | 继承 |
| social.ties / memories / chronicle | 继承 |
| NPC plans / moods | 保留人物关系，但重新生成当日计划 |
| politics.lastElection | 继承 |
| politics.holder | 暂时继承 |
| politics.platform / pledges / campaign | 重置 |
| politics.phase / electionDay | 初始化新周期 |
| council.dutyProgress | 清零 |
| council.dutyCompleted | 按新任期规则清零 |
| council.policies | 继承已通过政策，但记录其来源任期 |
| school.attendance | 归档后清空当前学期记录 |
| school.checkedInDay | 重置为未签到 |
| school.startedInClassroomDay | 重置 |
| school.lateDay | 重置 |
| currentEventId | 清空 |
| actedThisPeriod | 清空 |
| eventsSeen | 保留跨学期去重信息；按周期的事件另设周期标识 |
| quests | 未完成的学期临时委托清理；跨学期长期委托保留 |
| minigames | 最佳成绩继承；次数计数按学期重置 |
| finished | 设为 false |
| semester.index | 加 1 |
| semester.status | active |
| semester.counts | 清零 |
| semester.evaluation | 清空 |

不要继续下一学期时重置玩家全部属性。

### 1.4 v4 旧档迁移

v4 存档读取时补齐：

```ts
semester = {
  index: 1,
  status: "active",
  startDay: currentDay,
  endDay: currentDay + 19,
  daysCompleted: 0,
  counts: {
    learningActivities: 0, dutiesCompleted: 0, classServices: 0,
    relationshipInteractions: 0, questsCompleted: 0,
    attendancePoints: 0, attendanceDays: 0, classSupportPoints: 0,
  },
  evaluation: null,
  history: [],
};
```

原则：不从旧记录推算历史计数；不覆盖旧属性/关系/选举/委托；`finished === true` 的旧档不要直接认定学期已完成（除非有可确认的旧结局记录）；迁移必须幂等（同一份 v4 反复读取不得重复初始化或损失数据）。

## 2）行为证据计数

放 `semester.counts`，由实际游戏动作更新；不从对话文本或 UI 显示反推。写一个公共方法 `recordSemesterEvidence(state, type, amount = 1, sourceId)`，由具体系统调用，不允许 UI 直接调用。

| Counter | 统计内容 | 目标上限 | 计数规则 |
|---|---|---|---|
| learningActivities | 有效学习活动 | 4 | 每校日最多 1 次 |
| dutiesCompleted | 实际完成班委职责 | 3 | 完成并结算才计数 |
| classServices | 班级服务 | 3 | 产生实际效果才计数 |
| relationshipInteractions | 有效关系互动 | 4 | 每 NPC 每校日最多 1 次 |
| questsCompleted | 本学期完成委托 | 5 | completed 状态结算时计数 |
| attendancePoints | 出勤积分 | 20 | 每校日最多 1 分 |
| classSupportPoints | 班级支持证据 | 100 | 竞选/班级支持结果按规则计入 |

目标只用于评价封顶，不用于实际计数封顶。实际数据可继续累积（例：学习活动做了 7 次，评分按 4 次目标封顶，但评语仍能说“完成了 7 次学习活动”）。

**学习活动计入**：study-library 完成有效行动；A 学习委托完成；课堂发言小游戏成功完成一次有效课堂活动；事件中学习选项选择并实际完成。不计：进图书馆未行动、重复点击同一动作、仅打开界面。每校日学习活动总计最多 1 次。

**履职**：只有班委实际完成职责才计入（学习/劳动/纪律委员）；竞选 mandate 不算履职，获得职位本身也不算；每个 duty 记唯一 dutyId，相同 duty 不可重复刷取。

**服务**：performClassService 成功完成；帮助同学事件实际解决问题；值日事件完成并产生班级收益。不计：只接受服务任务、只对话、只触发事件而未完成目标。

**关系互动**：有效条件为对话产生新的关系结果，或触发有效专属话题，或帮助同学并产生关系变化；普通重复问候、纯信息对话、重复专属话题、仅打开对话框都不计数。每 NPC 每校日最多 1 次；全班每校日最多 3 次；用 `day + npcId + interactionType` 去重；正面/负面都可记录为关系互动，但“温暖同伴”只读正向帮助证据。

**委托完成与失约**：`questsCompleted` 统计当前学期实际 completed 委托数；目标 5 是评价目标，不是系统必须生成 5 个；失约从已有 quests 的 failed 状态统计，若有原因区分“超时失约/主动放弃”；不要把委托失败与出勤缺席以过高权重重复扣分。

**出勤积分**：每校日记录一次，上午下午不分别加分；present=1、late=0.5、absent=0；20 校日满分 20；`attendanceDays` 统计正式出勤记录天数；无记录校日不能直接当 absent，应视为数据缺失。

**班级支持积分**：不要只用 supporters 数量或 clout。建议使用竞选结果：`classSupportPoints = clamp(100 * playerVotes / totalValidVotes, 0, 100)`。若未参选，不要以 0 分惩罚，而使用非竞选支持证据：`clamp(20 * effectiveClassSupportActions, 0, 100)`；支持动作必须实际产生班级效果。未参选且未做支持活动时，该维度按“未参与”计算中性分，而不是直接判失败。

## 3）NPC 主动邀约最小实现

推荐**非阻断式邀约提示**，不要每次时段开始都弹 modal（现有事件/对话/今日指引已多）。

- 触发：校日开始或时段开始时检查；好感 `npc.affinity >= 65`、信任 `npc.trust >= 50`；每 NPC 每校日最多生成一次；全班每天最多两次；邀约由 NPC 的计划地点触发，不要求玩家当前在该地点；计划地点不同时提示“某某想在图书馆见你”，玩家可导航或稍后处理。
- UI：今日指引新增一条“某某想在图书馆和你聊聊。” + [接受][稍后][婉拒]；不阻断地图操作；若当前已有 `currentEventId` 或对话 overlay，邀请暂存不展示。
- 操作结果：
  - 接受：创建预约，导航到 NPC 计划地点；抵达后触发邀约对话。
  - 稍后：保留到当日结束，不耗 AP、不扣关系。
  - 婉拒：关闭邀约，不扣好感；记录轻微关系记忆。
  - 当日过期：自动移除，不扣关系。
  - 接受后未到场：不扣关系，只记录“未完成邀约”。
  - 接受邀约本身不耗 AP、不设 `actedThisPeriod = true`；实际见面互动才消耗现有行动资源。
- 记录建议扩展 `social.plans`（若已有统一结构，扩展现有结构而非另建队列）：`{ id, npcId, type: "invitation", location, createdDay, expiresDay, status: "pending"|"accepted"|"declined"|"completed"|"expired" }`。
- 婉拒可记录轻微记忆（如 `invitation_declined`），不扣好感，避免一次婉拒改变整体关系态度。

## 4）竞选主动表态

- 写入 `social.chronicle`，并在竞选面板显示最新动态；不另做独立动态系统。
- 时机：竞选周期正式开启时生成一次 NPC 表态；玩家宣布参选后，尚未表态的 NPC 可生成一次回应；不要每天/每时段反复生成；每竞选周期每 NPC 最多一次，用 `term + npcId` 去重。
- 可新增轻量记录 `{ term, npcId, stance: "support"|"oppose"|"undecided", reason, day, source: "election_statement" }`，建议放 `politics.campaign` 或 `social.chronicle`，避免两边重复存储；若动态记录可回溯，只在 campaign 中存去重标记。
- **倾向公式**：先算 NPC 对玩家的关系支持度（属性归一化到 0–100）：
  `relationshipScore = 0.30*affinity + 0.25*trust + 0.20*respect + 0.10*clout + 0.15*relationshipTemperature`
  `relationshipTemperature` 从已有 `social.ties` 推导；若无明确值，由最近正负关系记忆汇总，不能新增独立好感。
  `platformMatch = matchingPledges / totalRelevantPledges * 100`；玩家未宣布参选或无纲领时取 50，不当作 0。
  `stanceScore = 0.70*relationshipScore + 0.20*platformMatch + 0.10*pollSupport`；无民调数据时 `pollSupport=50`。
  `>=65` 支持；`<=35` 反对；其余保留。
- 角色差异：A 学习型——纲领匹配权重更高，尤其学习承诺；C 公平型——尊重、信任、正向帮助记忆权重更高；B 竞选对手——保留或反对，不固定永远反对；若关系好、纲领契合，允许保留甚至有限支持。**B 的公开攻击 Stage 10 不做**（可显示不同意见，不羞辱/造谣）。
- 防刷：表态只生成文字记录；不直接增加 influence/affinity/trust/respect，不重复发放竞选奖励；只影响现有 election support/poll 数据；唯一 `term+npcId` key；若现有民调已由 NPC 支持倾向计算，表态只作展示，不能再加一遍支持票。

## 5）第二次竞选：支持他人 / 专注成长

**Stage 10 建议暂不做“支持某人”显式动作**。先实现“不参选”的正常路径：玩家不宣布参选，照常参加校园活动；NPC 候选人按现有规则竞选；玩家可完成学习、服务、关系互动；学期评价不因未参选而降低；NPC 支持倾向只根据已有关系、纲领和民调形成。

原因：显式支持他人需要新增候选人列表、支持动作、票数分配、选举结果 UI、防刷、相关记忆和称号，会扩大竞选系统范围。Stage 11 再考虑最小 `supportCandidate(candidateId)`（每周期一次、只影响一名 NPC 的支持度，不直接加玩家 influence），Stage 10 暂不纳入。

## 6）三师细节

### 6.1 默认名但集中配置

用陈老师、林老师、周老师作开发默认；用户改名时集中改配置，不散落在场景/事件/UI：

```ts
const TEACHERS = {
  mathHomeroom: { id: "teacher_math", displayName: "陈老师", subjects: ["math", "science_activity", "homeroom"], role: "班主任" },
  chinese: { id: "teacher_chinese", displayName: "林老师", subjects: ["chinese"], role: "语文老师" },
  english: { id: "teacher_english", displayName: "周老师", subjects: ["english"], role: "英语老师" },
};
```

### 6.2 讲台状态牌

- 最小呈现：当前课程 + 教师姓名 + 教师身份 + 状态（上课/课间/班会/科学活动）。
- 点击状态牌使用现有 **dialogue-box**，不新建 overlay；台词来自教师 dialogue 配置；无立绘时只显示名字、身份、简短台词。
- 教师办公室 Stage 10 暂不做完整当值教师系统；可沿用现有场景，只在需要时显示简短教师提示。

### 6.3 教师事件先做三项（轻量、复用现有事件系统）

| 事件 | 触发 | 后果 |
|---|---|---|
| 数学老师的课堂小帮手 | 数学课，玩家在教室且未触发过 | 可选协助；完成后 knowledge 小幅增加，记录学习证据 |
| 语文课的表达练习 | 语文课，关系/课堂状态满足条件 | 可选表达观点；影响 empathy 或 knowledge，生成课堂记忆 |
| 英语课的课间单词挑战 | 英语课或英语课间，每学期一次 | 完成小游戏增加 learningActivities；失败不扣属性 |

科学活动、班会统一由陈老师组织；不为科学活动新建教师。教师事件最好“可选参与”，不参与不惩罚。

## 7）学期评价 UI

- 推荐**新建轻量 `semester-summary-overlay`**，内部复用现有 UI 组件；不用 toast/dialogue-box 承载六维评价。是 modal，阻止继续地图操作；**可关闭，但关闭后不解除 finished**；关闭后显示“学期总结”入口允许重新打开；有明确“继续下一学期”按钮；有“重新开始”按钮但必须用现有确认条二次确认；不与其他事件 overlay 同时打开。
- 流程：学期结束 → summary overlay → 查看评价详情 / 关闭（保持 finished）/ 继续下一学期（确认后）/ 重新开始（现有确认条）。继续与重新开始互斥，不能让确认条叠在总结 overlay 上。
- 移动横屏 844×390：第一屏显示学期名称、校日范围、综合评级、主要称号、六维简图、2–3 条关键证据；详情 drawer 显示六维具体分数、评价依据、其他称号、学期事件摘要。
- 小学语境不要用“绩效/综合竞争力”等成人词。建议称谓：学习表现、班级影响、责任担当、诚实守信、友善互助、课堂纪律。称号示例：学习小明星、责任小能手、班级影响力之星、温暖同伴、全面成长之星、稳步成长。评语要具体、正向、有依据；低分项用“下学期可以尝试……”而非“你不合格”。

## 8）横屏地图屏占比

最终推荐：**左右侧栏 + 中央地图**。方向正确，但注意：**不要让左右侧栏各自变成密集功能菜单，中央地图仍然是视觉主角。**

布局示意：

```
┌────────────────────────────────────────────┐
│ 左侧状态栏       │  中央地图（场景原样）  │ 右侧操作栏 │
│ 玩家状态         │  地图交互区域          │ 今日指引   │
│ 能量/知识        │                        │ 导航       │
│ 影响力/关系      │                        │ 下一时段   │
│                  │                        │ 常用动作   │
└────────────────────────────────────────────┘
```

844×390 注意点：
- 中央地图目标约 641×361；先扣左右侧栏宽度，再按 16:9 计算地图。
- 地图高度不超过可用高度；尽量压缩上下留白；HUD 不再重复放地图上方和下方。
- 侧栏内容多时允许滚动，不缩小地图。
- 交互弹层覆盖在地图中央，但不要覆盖整套侧栏。
- 小屏幕/窄窗口自动切回现有 HUD 布局。

侧栏内容建议：
- 左侧：玩家头像/角色信息；energy、knowledge、influence；reliability / leadership / empathy 精简展示。
- 右侧：当前时段、今日指引、当前任务/邀约、下一时段、常用动作入口。
- 虚拟摇杆不建议 Stage 10 同步加入；先优化点击区域、侧栏和空间利用率。
- 只调整 UI 布局/容器；不重做场景、不改角色美术/地图逻辑。
- 验收至少测试 844×390、960×540、桌面 1920×1080，检查弹窗、人物移动、侧栏滚动和横竖屏切换。

## 9）Stage 10 第一批 vertical slice

### 第一批：三师映射与状态牌（P0，独立验收）
- 改什么：集中三师配置；保留原 10 节课表只调 `teacherId`；科学活动、班会关联数学兼班主任；讲台状态牌显示课程/老师/身份/状态；点击状态牌复用 dialogue-box；教师姓名全部从配置读取。
- 验收：10 节课程显示正确教师；科学活动和班会没有第四位老师；所有场景教师称谓统一；点击状态牌不重复触发课程结算；现有 141 tests 不回退。
- 不要做：教师立绘、教师办公室完整系统、第四位教师、重做场景/角色/课表。

### 第二批：学期状态机 + 最小评价（P0，独立验收）
- 改什么：schema v5 与 v4 迁移；新增 semester；20 校日结算；六维评价/评级/称号；证据计数器及去重；学期归档；继续下一学期；学期总结 overlay；finished 与 advancePeriod 流程衔接。
- 验收：第 20 校日结束后不会进入第 21 校日；评价只生成一次；归档只生成一次；关闭总结 UI 不解除 finished；继续后全局校日为 21；玩家成长与关系继承、学期计数清零；v4 存档迁移后正常加载；继续新学期不丢旧学期历史。
- 不要做：全新结局剧情、大量新增委托、重构选举系统、复杂成绩单动画、让评价必须依赖竞选胜利。

### 第三批：NPC 主动邀约 + 竞选主动表态（P1，独立验收）
- 改什么：NPC 主动邀约非阻断提示；接受/稍后/婉拒/过期状态；每日邀约去重；竞选周期 NPC 主动表态；倾向计算与动态展示；不直接发放玩家属性奖励。
- 验收：满足关系条件才触发邀约；每 NPC 每校日最多一次、全班每天最多两次；邀约不阻断地图操作；竞选周期每 NPC 最多公开表态一次；B 不固定永远反对；不参选玩家仍能正常完成学期评价；重复触发不会重复加属性或民调。
- 不要做：显式支持其他候选人、NPC 公开攻击玩家、每天重复竞选演讲、新增复杂动态社交界面、因婉拒邀约扣好感。

### 最终实施顺序
1. `teacher-config + timetable + podium`
2. `semester-v5 + migration + evaluation + summary`
3. `npc-invitation + election-statement`

横屏 UI 可以作为第二批之后的独立 UI 任务，避免和学期状态机同时大规模修改。图片额度恢复后再接教师美术，不要把图片作为 Stage 10 的阻塞条件。

**最关键的实现约束**：所有学期计数必须从实际游戏动作结算处写入；评价生成必须是纯函数；归档必须幂等；UI 不能直接改核心 state。这样后续 Stage 11 扩展学期、选举和 NPC 行为时，不需要推翻 Stage 10。

---

## DSH 核对与当前状态（不是 ChatGPT 原文）

- ChatGPT 回复完整结束，结尾为“最终实施建议……不需要推翻 Stage 10。”；上下文窗口已满的问题通过新聊天「班级王朝游戏设计 (8)」解决，已完整阅读 13,775 字符回复。
- 截至本文件写入时，**Stage 10 尚未实施**；当前代码仍为 v0.4.1（另有已构建但未打包的横屏侧栏 CSS 草稿）。实施顺序按上述三批执行。
- 用户反馈的横屏屏占比问题：0.4.2 已按“左右侧栏 + 中央地图”实现（左状态/右导航+下一时段），实测 844×390 与 740×360 无滚动；GPT 额外建议的左侧 reputation 精简值、右侧今日指引/当前邀约/常用动作、960×540 与 1920×1080 验收仍待做。


## DSH 实施补充（2026-12-27，实际实现与 ChatGPT 回答的差异说明）

- **邀约数据位置**：ChatGPT 建议“若 social.plans 已有统一结构，应扩展现有结构而非另建队列”。实际 `social.plans` 是每时段由 `buildPlansForPeriod` 重建的当前计划，跨时段保存会丢失；因此 v5 新增 `social.invitations` 数组（`SocialInvitation { id,npcId,locationId,createdDay,expiresDay,status }`）并在校验/迁移/reconcile 中处理。没有另建复杂队列系统。
- **邀约时段**：首版只在**放学后**生成邀约。原因：现有 NPC 每时段会改计划地点，若上午/下午生成后“稍后”到下一时段，地点可能已失效；放学后是当日最后一个时段，接受/稍后/到达/过期均自洽。其他时段邀约列后续迭代。
- **邀约触发**：好感≥65、信任≥50；每 NPC 每校日 1 次，全班每日最多 2 次；NPC 计划地点等于玩家所在地时跳过（可直接交谈）；到达已接受邀约地点且 NPC 计划仍在该处时，标记 completed 并由 App 打开 dialogue-box。
- **婉拒记忆**：新增 `MemoryKind='invitation-declined'`（valence 0、不扣好感）；记忆标签 `邀约未成`。
- **竞选表态**：`openCampaignIfDue(state, content)` 在竞选开启时只让“已明确支持/反对”的 NPC 先开口；玩家宣布参选（`declareCandidacy`）后，尚未表态者用纲领/民调再生成一次。每届每 NPC 一个 `election-statement:<term>:<npcId>` flag；只写 `social.chronicle`（前缀“竞选表态：”）并显示在班级面板“最新竞选表态”，**不发属性奖励**，不改变既有投票公式。
- **纲领匹配近似**：现有 `PLATFORMS` 没有“承诺条目”列表，ChatGPT 的 `matchingPledges/totalRelevantPledges` 无法直接计算；首版用已有 `STYLE_PLATFORM_BONUS` 映射为 0–100 的 platformMatch（`50 + (bonus-6)*6`），关系分用 affinity/trust/respect/clout + 与 NPC 相关的平均 tie 温度；学习型/公正型/B 使用 0.60/0.30/0.10、0.75/0.12/0.13、0.70/0.20/0.10 权重。后续如有“纲领承诺条目”可替换。**该公式是可运行的近似，不是与 ChatGPT 原文完全相同的 pledge 匹配。**
- **邀约 UI**：今日指引新增“同学的邀约”卡片；pending：接受/稍后/婉拒；accepted：相邻地点“前往X”，非相邻“查看出口”；snoozed 收起，当日结束过期。
- **E2E**：`stage10-invitation-ui.mjs`（844×390 真实导入含邀约存档→接受→前往操场→到达自动打开 A 对话）通过；`stage10-statements-ui.mjs`（新游戏→宣布参选→班级面板显示 3 条表态）通过。
