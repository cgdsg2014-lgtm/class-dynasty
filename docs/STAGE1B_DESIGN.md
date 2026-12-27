# Stage 1-B 设计：正式游戏框架（数据驱动）

> 状态：已实施（见 `docs/STAGE1B_REPORT.md`）。本文件是开发契约与设计记录。
> **重要前提**：工作区内没有已确认的正式游戏设计文档（无剧情/角色/地图/完整玩法文档）。
> 因此本阶段只冻结「系统框架」与「可替换的数据契约」；`src/content/` 中所有具体地点、NPC、对白、事件与数值均为**示例内容（待设计确认）**，不是正式设定。替换内容不需要改核心规则。

## 1. 本阶段目标

把 Stage 1-A 的单场景技术演示升级为可承载正式内容的框架：

1. 多地点校园场景（数据驱动的出口/主题）与移动；
2. 时间日程：第 N 天 / 星期 / 时段；行动点；NPC 按日程出现在不同地点；
3. 人物交互：与在场 NPC 的对话选项、条件与效果；
4. 关系系统：好感（affinity）、信任（trust）、话事权（clout）；
5. 班级智斗框架：班级影响力（influence）、支持者/观望者/反对者阵营、每周班级议事会事件；
6. 通用条件/效果引擎：`stat`、`affinity`、`trust`、`flag`、`supportersAtLeast` 等；
7. 存档 schema v1 → v2 迁移，旧存档可继续读取；
8. 示例内容与正式内容隔离（`src/content/` 全部标注待确认）。

## 2. 时间与日程

- 一天三个时段：`morning`（上午）、`afternoon`（下午）、`afterSchool`（放学后）。
- 一星期 **5 个上学日**（`daysPerWeek = 5`）：day 1 = 周一，day 5 = 周五，day 6 = 下一周周一。
  - `weekdayIndex = (day - 1) % 5`（0..4）
  - `weekNumber = floor((day - 1) / 5) + 1`
- 每时段行动点（AP）由 `config.actionPoints` 配置；示例：上午 2、下午 2、放学后 1。
- 移动不消耗 AP；与 NPC 对话一次、地点行动一次各默认消耗 1 AP。
- 每个地点行动默认每时段 1 次；每个 NPC 每时段只能对话 1 次（`actedThisPeriod` 记录）。
- 放学后推进到次日：精力恢复 `config.restEnergy`（示例 +10）；AP 重置；`actedThisPeriod` 清空。
- **示例事件触发**：按 `trigger`（weekday/period/day 范围）在进入该时段时判定；`repeat: 'weekly'` 的事件按「周」记录出现键（`eventId@weekN`），`repeat: 'once'` 按 `eventId@once`。出现键写入 `eventsSeen`（仅在该事件处理完成后）。
- 存在待处理事件时禁止推进时段（避免跳过事件）。

## 3. 数据模型（`src/core/types.ts`）

### 3.1 玩家与状态

```ts
type Period = 'morning' | 'afternoon' | 'afterSchool';
type StatKey = 'energy' | 'knowledge' | 'influence'; // 精力 / 学业 / 班级影响力

interface PlayerState { name: string; energy: number; knowledge: number; influence: number; }
interface NpcState { id: string; name: string; affinity: number; trust: number; clout: number; } // 各 0..100

interface GameState {
  schemaVersion: number;         // 2
  day: number;                   // >=1
  period: Period;
  locationId: string;
  actionPoints: number;
  player: PlayerState;
  npcs: NpcState[];
  currentEventId: string | null;
  eventsSeen: string[];          // 事件出现键
  flags: Record<string, boolean | number | string>;
  actedThisPeriod: string[];     // 形如 "action:<id>" / "dialogue:<npcId>"
  finished: boolean;
}
```

### 3.2 内容（全部数据，可由设计文档替换）

- `GameConfig`：标题、版本、`daysPerWeek`、各时段 AP、起始地点、起始日、`restEnergy`、阵营阈值（`power`）。
- `LocationDef`：`id/name/description/exits/theme`；出口必须双向存在；`theme` 供 Phaser 选择背景主题。
- `NpcDef`：`id/name/role/description/initial{affinity,trust,clout}/schedule[{weekday,period,locationId}]/dialogueId`。
- `DialogueDef`：`id/npcId/text/choices[]`；选择项包含 `label/requires/effects/resultText/cost`。
- `ActionDef`：`id/name/description/locationIds?/cost?/oncePerPeriod?/requirements?/effects/resultText`。
- `EventDef`：`id/title/text/trigger{weekday?,period?,minDay?,maxDay?}/repeat('once'|'weekly')/choices[]`。

### 3.3 条件与效果

条件（可递归组合 `all` / `any` / `not`）：

- `statAtLeast` / `statAtMost`（energy / knowledge / influence）
- `npcAffinityAtLeast` / `npcTrustAtLeast`（仅对话上下文，作用于当前目标 NPC）
- `flagEquals` / `flagAtLeast`
- `supportersAtLeast`（由阵营规则推导）
- `actionPointsAtLeast`

效果：

- `stat`（+/- 指定属性，截断在 0..100）
- `affinity` / `trust`（目标：`'target'`（对话中的 NPC）｜`'all'`｜具体 npcId；0..100 截断）
- `setFlag` / `addFlag`

### 3.4 阵营与支持者（`src/core/power.ts`）

- 支持者：`affinity >= power.supporterAffinity && trust >= power.supporterTrust`（示例 60 / 50）
- 反对者：`affinity <= power.opponentAffinity && trust <= power.opponentTrust`（示例 25 / 35）
- 其余为观望者。阵营是**派生结果**，不单独存储，避免与关系值不一致。
- 班级影响力 `player.influence` 是 `stat` 之一；议事会选项可用 `supportersAtLeast` 门槛与 `influence` 效果，构成「拉拢 → 支持者 → 影响力」的智斗闭环。

## 4. 规则接口（`src/core/engine.ts`）

```ts
createInitialState(content): GameState
advancePeriod(state, content): RuleResult
moveToLocation(state, content, locationId): RuleResult
performAction(state, content, actionId): RuleResult
getPresentNpcIds(state, content): string[]
getAvailableActions(state, content): { action, available, reason }[]
getDialogue(state, content, npcId): { dialogue, available, reason, choices: { choice, available, reason }[] }
resolveDialogueChoice(state, content, npcId, choiceId): RuleResult
getPendingEvent(state, content): EventDef | null
resolveEventChoice(state, content, choiceId): RuleResult
evaluateCondition(condition, state, content, ctx?): boolean
getPowerSummary(state, content): PowerSummary
reconcileState(state, content): GameState   // 兼容内容变更（补 NPC、清理失效地点/事件）
```

所有规则函数不修改入参；错误通过 `error: string | null` 返回。`RuleResult.events` 为 `period-advanced / day-ended / event-available / event-resolved / moved / action-performed / dialogue-choice`。

## 5. 存档 schema v2 与迁移

- `CURRENT_SCHEMA_VERSION = 2`；原有 v1 存档（Stage 1-A）通过 `MIGRATIONS[1]` 迁移：
  - `player.influence = 10`；`npc.affinity = 旧 relationship`；`trust = 50`；`clout = 40`；
  - `locationId = 'classroom'`（示例内容约定）、`actionPoints = 2`；
  - `currentEventId = null`（旧占位事件不再存在）；`eventsSeen` 保留旧值（无害）；
  - 新增 `flags = {}`、`actedThisPeriod = []`。
- v0 存档先迁移到 v1，再迁移到 v2。
- 应用读取存档后调用 `reconcileState(state, content)`：补齐内容新增 NPC、把失效地点重置为起始地点、清除已不存在的事件、按当前时段截断 AP。**不丢弃未知 NPC**（保留数据）。
- 其余存档机制（信封、CRC32、每槽 3 代、回退、导出/导入）沿用 Stage 1-A。

## 6. 示例内容（`src/content/`，全部待设计确认）

- 配置：5 天一周，AP 上午 2 / 下午 2 / 放学后 1，日终恢复 10 精力。
- 地点（通用校园地点名，不含剧情）：教室、走廊、操场、图书馆、天台；出口以走廊为枢纽。
- NPC（占位角色）：同学A（clout 40）、同学B（clout 55）、同学C（clout 35）；各有 5 天日程与通用示例对话。
- 对话选择：闲聊（好感 +4、精力 -1）、一起复习（需信任 ≥ 50；好感 +2、学业 +3、信任 +2）、请求支持（需好感 ≥ 55 且信任 ≥ 50；好感 +3、信任 +5、影响力 +2）。
- 地点行动：图书馆自习（学业 +4、精力 -3）、休息（精力 +8）、班级发言（教室；影响力 +4、学业 +1、精力 -3）、打听消息（走廊；影响力 +1、精力 -2）。
- 事件：
  - `weekly-council`（周五下午；每周）：展示学习成果（需学业 ≥ 20；影响力 +6、精力 -3）／为支持者发声（需支持者 ≥ 1；影响力 +5、全体信任 +2）／低调旁听（影响力 +1）。
  - `weekly-quiz`（周四上午；每周）：认真作答（学业 +4、精力 -3）／凭感觉作答（学业 +2、精力 -1）／趴下休息（精力 +5）。
- 所有文本明确带「示例」字样；不得当作正式剧情。

## 7. 代码目录

```
src/
  core/
    types.ts                # 数据契约
    state.ts                # 初始状态、结构校验、reconcile
    engine.ts               # 规则引擎（时间/移动/行动/对话/事件/条件/效果）
    power.ts                # 阵营与支持者
    content-validate.ts     # 内容完整性校验
    save/                   # 沿用并升级 schema（信封/CRC/仓库）
  content/                  # 示例内容（待设计确认）
    config.ts locations.ts npcs.ts dialogues.ts actions.ts events.ts index.ts
  game/                     # Phaser 多地点视图
  ui/                       # DOM 控制器
  platform/web/             # IndexedDB 适配器
```

## 8. 低风险默认决策（可调整，不需要用户逐项确认）

- 一星期 5 个上学日；一天 3 个时段；AP 与阈值都放在 `config`。
- 对话/行动每时段限一次，避免无意义刷数值；可在内容/规则中调整。
- 移动不耗 AP。
- 阵营为派生值，不单独存档。
- 示例 NPC 使用「同学A/B/C」与通用校园地点名，不引入正式人物/剧情。

## 9. 不在本阶段

- 正式剧情/角色/地图/完整玩法定稿；
- 音效、正式美术、过场动画；
- Electron / Capacitor 封装（留在后续封装阶段；Windows 封装可在下一阶段用项目本地依赖推进，Android 需 Android Studio/SDK 的系统级安装，需用户批准）；
- 移动端性能与真机测试。
