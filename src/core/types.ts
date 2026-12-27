/**
 * 班级王朝 — 正式框架的数据契约（纯 TypeScript）。
 *
 * 本文件只定义类型与常量，不包含内容数据；示例内容位于 src/content/（待设计确认）。
 * src/core 下的所有代码不得依赖 Phaser / DOM / Node / 平台 API。
 */

export const PERIODS: readonly Period[] = ['morning', 'afternoon', 'afterSchool'];

export type Period = 'morning' | 'afternoon' | 'afterSchool';

export const PERIOD_LABELS: Record<Period, string> = {
  morning: '上午',
  afternoon: '下午',
  afterSchool: '放学后',
};

export const WEEKDAY_LABELS: readonly string[] = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export type StatKey = 'energy' | 'knowledge' | 'influence';

export const STAT_LABELS: Record<StatKey, string> = {
  energy: '精力',
  knowledge: '学业',
  influence: '影响力',
};

export type FlagValue = boolean | number | string;

export interface PlayerState {
  name: string;
  /** 0..100 */
  energy: number;
  /** 0..100 学业 */
  knowledge: number;
  /** 0..100 班级影响力 */
  influence: number;
}

export interface NpcState {
  id: string;
  name: string;
  /** 0..100 对玩家的好感 */
  affinity: number;
  /** 0..100 对玩家的信任 */
  trust: number;
  /** 0..100 在班级里的话事权（用于支持者权重/展示） */
  clout: number;
  /** 0..100 对玩家能力与担当的认可（影响竞选、提案与高阶合作） */
  respect: number;
}

/** 存档 schema 版本：Stage 8（班委/治理/日常/投篮）起为 4；旧版由迁移链升级。 */
/** 存档 schema 版本：Stage 8 起为 4；Stage 10 学期状态起为 5。 */
export const SEMESTER_LENGTH_DAYS = 20;
export const CURRENT_SCHEMA_VERSION = 5;

// ---------------------------------------------------------------------------
// 班级社会模拟、竞选、委托与小游戏（Stage 7）
// ---------------------------------------------------------------------------

export type NpcStyle = 'scholar' | 'politician' | 'mediator';

export type PlatformId = 'study' | 'unity' | 'service';

export interface ReputationState {
  /** 守信：兑现承诺、完成任务会提高；失约、背刺会降低 */
  reliability: number;
  /** 担当：发言、组织活动、赢得竞选会提高 */
  leadership: number;
  /** 体谅：帮助同学、服务班级会提高 */
  empathy: number;
}

/** NPC 之间的关系温度（0..100，越高越亲近；按内容顺序 a < b 存储）。 */
export interface NpcTie {
  a: string;
  b: string;
  warmth: number;
}

export type MemoryKind =
  | 'helped'
  | 'studied'
  | 'supported'
  | 'promise-kept'
  | 'promise-broken'
  | 'helped-class'
  | 'impressed'
  | 'offended'
  | 'betrayed'
  | 'invitation-declined'
  | 'shared-meal';

/** NPC 对一次具体行为的记忆；会在对话、竞选投票与自主决策中被读取。 */
export interface NpcMemory {
  id: string;
  npcId: string;
  kind: MemoryKind;
  /** -2 强烈负面 … +2 强烈正面 */
  valence: -2 | -1 | 0 | 1 | 2;
  day: number;
  period: Period;
  summary: string;
}

export type NpcActivity = 'class' | 'study' | 'campaign' | 'social' | 'duty' | 'breather' | 'rest';

/** 当前时段的 NPC 计划：时段开始时确定，时段内不会因玩家操作瞬移。 */
export interface NpcPlan {
  npcId: string;
  day: number;
  period: Period;
  locationId: string;
  activity: NpcActivity;
  reason: string;
}

export interface SocialLogEntry {
  day: number;
  period: Period;
  kind: 'interaction' | 'player' | 'politics' | 'quest';
  text: string;
}

export type InvitationStatus = 'pending' | 'accepted' | 'snoozed' | 'declined' | 'completed' | 'expired';

/** Stage 10：NPC 主动邀约（放在 social 下，不放进每时段重建的 plans）。 */
export interface SocialInvitation {
  id: string;
  npcId: string;
  locationId: string;
  createdDay: number;
  expiresDay: number;
  status: InvitationStatus;
}

export interface SocialState {
  /** NPC 当前心情/干劲 0..100 */
  moods: Record<string, number>;
  ties: NpcTie[];
  memories: NpcMemory[];
  plans: NpcPlan[];
  /** 最近发生的班级动态，限制长度，UI「班级动态」展示 */
  chronicle: SocialLogEntry[];
  /** Stage 10：NPC 主动邀约（只保留近期记录；按 createdDay/status 判断）。 */
  invitations: SocialInvitation[];
}

export type OpponentAgendaType = 'court-swing' | 'promote-platform';

/** Stage 10 智斗 Step 1：同学B当前竞选议程（透明、可反制；每个竞选日下午行动一次）。 */
export interface OpponentAgenda {
  term: number;
  type: OpponentAgendaType;
  /** B 的竞选纲领（显示用；promote-platform 时影响己方支持）。 */
  platform: PlatformId | null;
  /** court-swing 时 B 想争取的同学。 */
  targetNpcId: string | null;
  reason: string;
  createdDay: number;
  lastActionDay: number | null;
  lastActionPeriod: Period | null;
  actionCount: number;
}

/** B 已执行的竞选主动行为（可追溯，满足“票数变化必须有行动记录”）。 */
export interface OpponentAction {
  day: number;
  period: Period;
  type: OpponentAgendaType;
  platform: PlatformId | null;
  targetNpcId: string | null;
  summary: string;
}

export type CampaignIntelCredibility = 'confirmed' | 'sign' | 'unconfirmed';
export type CampaignIntelTopic = 'challenge' | 'agenda';

/** 智斗 Step 3：一次可信度分级的竞选情报（当天有效；不直接扣信用/关系）。 */
export interface CampaignIntel {
  day: number;
  source: string;
  topic: CampaignIntelTopic;
  credibility: CampaignIntelCredibility;
  text: string;
}

export type CampaignPromiseIssue = 'study' | 'service';
export type CampaignPromiseStatus = 'pending' | 'fulfilled' | 'broken' | 'expired' | 'modified';

/** Stage 10 智斗 Step 2：竞选承诺账本（条件支持，不锁定选票）。 */
export interface CampaignPromise {
  id: string;
  term: number;
  npcId: string;
  issue: CampaignPromiseIssue;
  title: string;
  createdDay: number;
  dueDay: number;
  status: CampaignPromiseStatus;
  progress: number;
  target: number;
  public: boolean;
  /** 智斗 Step 3：B 是否当众质疑了这项尚未履行的承诺（可选，旧档兼容）。 */
  challenged?: boolean;
  /** 玩家是否已经公开回应过这次质疑（同一承诺不重复质疑）。 */
  challengeResolved?: boolean;
}

export interface CampaignState {
  /** 已发表的公开竞选演讲次数 */
  speeches: number;
  /** 对手（同学B）在竞选期自主拉票的次数 */
  rivalActions: number;
  /** 「放出风声」成功影响对方阵营的次数 */
  smearSuccess: number;
  /** 冒险策略「放出风声」是否已被识破 */
  smearBackfired: boolean;
  /** 智斗 Step 1：B 的行动历史（旧档可缺失；reconcile 补 []）。 */
  opponentActions?: OpponentAction[];
}

export interface VoterRecord {
  voterId: string;
  voterName: string;
  choice: 'player' | 'npc-b';
  playerScore: number;
  rivalScore: number;
  pledged: boolean;
  reason: string;
}

export interface ElectionRecord {
  term: number;
  day: number;
  week: number;
  declared: boolean;
  platform: PlatformId | null;
  playerVotes: number;
  rivalVotes: number;
  winner: 'player' | 'npc-b';
  voters: VoterRecord[];
  summary: string;
}

export interface MandateState {
  platform: PlatformId;
  progress: number;
  target: number;
  completed: boolean;
}

export interface PoliticsState {
  /** 任期届数，从 1 开始；首次投票在第 3 天放学后。 */
  term: number;
  phase: 'campaign' | 'term';
  /** 下一次（或当前）投票日 */
  electionDay: number;
  declared: boolean;
  platform: PlatformId | null;
  campaign: CampaignState;
  /** npcId → 承诺支持的届数；仅当等于当前 term 时有效 */
  pledges: Record<string, number>;
  lastElection: ElectionRecord | null;
  holder: 'player' | 'npc-b' | null;
  termStartDay: number | null;
  /** 同学们对班长（玩家）履职的评价 0..100；非玩家任职时不参与计算 */
  approval: number;
  mandate: MandateState | null;
  /** 智斗 Step 1：B 的当前竞选议程；旧档可缺失。 */
  opponentAgenda?: OpponentAgenda | null;
  /** 智斗 Step 2：玩家竞选承诺账本；旧档可缺失，reconcile 补 []。 */
  campaignPromises?: CampaignPromise[];
  /** 智斗 Step 3：今日最近一次竞选情报；旧档可缺失。 */
  campaignIntel?: CampaignIntel | null;
}

export type QuestStatus = 'active' | 'completed' | 'failed';

export interface QuestRecord {
  id: string;
  status: QuestStatus;
  progress: number;
  acceptedDay: number;
  dueDay: number;
  completedDay?: number;
}

export interface QuestObjective {
  kind: 'action' | 'talk-npc' | 'debate-grade' | 'shoot-grade';
  /** action：动作 id；talk-npc：NPC id；debate-grade：最低评级 S/A/B/C */
  targetId?: string;
  count: number;
  label: string;
}

export interface QuestOutcome {
  stats?: Partial<Record<StatKey, number>>;
  reputation?: Partial<ReputationState>;
  npc?: Array<{ npcId: string; affinity?: number; trust?: number; respect?: number }>;
  ties?: Array<{ a: string; b: string; delta: number }>;
  memory?: Array<{ npcId: string; kind: MemoryKind; valence: -2 | -1 | 0 | 1 | 2; summary: string }>;
  resultText: string;
}

export interface QuestDef {
  id: string;
  title: string;
  giverNpcId: string;
  description: string;
  objective: QuestObjective;
  /** 接取后到期的天数（接取当天算第 0 天） */
  dueDays: number;
  rewards: QuestOutcome;
  failure: QuestOutcome;
}

export type DebateGrade = 'S' | 'A' | 'B' | 'C';

export interface MinigameState {
  shoot: {
    plays: number;
    bestScore: number;
    bestGrade: DebateGrade | null;
    lastGrade: DebateGrade | null;
    lastDay: number | null;
  };
  debate: {
    plays: number;
    bestScore: number;
    bestGrade: DebateGrade | null;
    lastGrade: DebateGrade | null;
    lastDay: number | null;
  };
}

/** Stage 10：学期评价与归档（存档 schema v5）。 */
export type SemesterStatus = 'active' | 'evaluating' | 'completed';

export interface SemesterCounts {
  learningActivities: number;
  dutiesCompleted: number;
  classServices: number;
  relationshipInteractions: number;
  questsCompleted: number;
  attendancePoints: number;
  attendanceDays: number;
  classSupportPoints: number;
}

export interface SemesterEvaluation {
  score: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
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

export interface SemesterArchive {
  index: number;
  startDay: number;
  endDay: number;
  evaluation: SemesterEvaluation;
  counts: SemesterCounts;
}

export interface SemesterState {
  index: number;
  status: SemesterStatus;
  startDay: number;
  endDay: number;
  daysCompleted: number;
  counts: SemesterCounts;
  evaluation: SemesterEvaluation | null;
  history: SemesterArchive[];
}

export type TutorialStatus = 'not_started' | 'active' | 'completed' | 'skipped';

/** Stage 10：新手教程状态（v5，随存档持久化）。 */
export interface TutorialState {
  status: TutorialStatus;
  step: string | null;
  completedSteps: string[];
  seenTopics: string[];
  enabled: boolean;
  lastPromptDay: number | null;
}

export interface GameState {
  schemaVersion: number;
  /** 从 1 开始 */
  day: number;
  period: Period;
  /** Stage 1.0.x：游戏内时钟（分钟，07:30=450、22:00=1320）；旧档缺失时按 period 补齐。 */
  clockMinutes?: number;
  locationId: string;
  actionPoints: number;
  player: PlayerState;
  npcs: NpcState[];
  /** 待处理事件 id；null 表示无 */
  currentEventId: string | null;
  /** 已处理事件的「出现键」：`eventId@once` 或 `eventId@weekN` */
  eventsSeen: string[];
  flags: Record<string, FlagValue>;
  /** 本时段已使用的交互/行动键：`dialogue:<npcId>`、`action:<actionId>` */
  actedThisPeriod: string[];
  finished: boolean;
  /** 以下字段自 schema v3 起存在；v2 存档由迁移链补齐。 */
  reputation: ReputationState;
  social: SocialState;
  politics: PoliticsState;
  quests: QuestRecord[];
  minigames: MinigameState;
  /** 自 schema v4 起存在 */
  council: CouncilState;
  school: SchoolState;
  /** 自 schema v5 起存在；学期评价、证据计数与历史归档。 */
  semester: SemesterState;
  /** 自 schema v5 起存在；新手教程状态（Step 1）。 */
  tutorial: TutorialState;
}

export type CommitteeRole = 'study' | 'discipline' | 'labor';
export type CouncilRole = 'monitor' | CommitteeRole;
export type PolicyId = 'study-sprint' | 'fair-duty' | 'sports-festival';
export type ProposalId = 'study-sprint' | 'fair-duty' | 'sports-festival';

export interface ProposalVote {
  npcId: string;
  npcName: string;
  stance: 'support' | 'oppose' | 'neutral';
  score: number;
  reason: string;
}

export interface ProposalResult {
  term: number;
  day: number;
  proposalId: ProposalId;
  title: string;
  passed: boolean;
  votes: ProposalVote[];
  summary: string;
  /** 是否为调整条款后的折中版（智斗 Step 3）。 */
  compromised?: boolean;
}

export interface RecallVote {
  npcId: string;
  voterName: string;
  support: boolean;
  score: number;
  reason: string;
}

export interface RecallResult {
  term: number;
  day: number;
  target: 'player' | 'npc-b';
  passed: boolean;
  votes: RecallVote[];
  summary: string;
}

/** 班委团队、提案、政策与罢免。班长仍由 politics.holder 表示，委员由本模块管理。 */
export interface CouncilState {
  holders: Record<CommitteeRole, string | null>;
  playerRole: CommitteeRole | null;
  appointedDay: Partial<Record<CommitteeRole, number>>;
  dutyProgress: Partial<Record<CommitteeRole, number>>;
  dutyCompleted: Partial<Record<CommitteeRole, boolean>>;
  dutyTarget: number;
  lastProposal: ProposalResult | null;
  lastRecall: RecallResult | null;
  policies: PolicyId[];
  /** 智斗 Step 3：以折中条款通过的政策（效果减弱，换取支持）。旧档可缺失。 */
  compromisedPolicies?: PolicyId[];
  recallUsedTerm: number | null;
  autoRecallTerm: number | null;
}

export type AttendanceStatus = 'present' | 'late' | 'absent';

export interface AttendanceRecord {
  day: number;
  status: AttendanceStatus;
  note: string;
}

/** 日常上课与纪律：出勤、纪律评价、教师反馈。 */
export type LunchStatus = 'available' | 'eaten' | 'skipped' | 'packed_lunch';

/** Stage 10.x：午餐子阶段状态（上午→下午自动结算；不新增正式时段）。 */
export interface LunchState {
  day: number;
  status: LunchStatus;
  location: string | null;
  interactionDone: boolean;
  /** 今天的基础午餐恢复是否已经结算（+5）；旧档可缺失。 */
  baseRecovered?: boolean;
}

export interface SchoolState {
  attendance: AttendanceRecord[];
  discipline: number;
  teacherNotes: string[];
  checkedInDay: number | null;
  startedInClassroomDay: number | null;
  lateDay: number | null;
  /** Stage 10.x：午餐子阶段；旧档可缺失，reconcile 补默认。 */
  lunch?: LunchState;
}

// ---------------------------------------------------------------------------
// 条件与效果（数据驱动）
// ---------------------------------------------------------------------------

export type Condition =
  | { type: 'statAtLeast'; stat: StatKey; value: number }
  | { type: 'statAtMost'; stat: StatKey; value: number }
  | { type: 'npcAffinityAtLeast'; value: number }
  | { type: 'npcTrustAtLeast'; value: number }
  | { type: 'flagEquals'; key: string; value: FlagValue }
  | { type: 'flagAtLeast'; key: string; value: number }
  | { type: 'supportersAtLeast'; value: number }
  | { type: 'actionPointsAtLeast'; value: number }
  | { type: 'reputationAtLeast'; key: keyof ReputationState; value: number }
  | { type: 'reputationAtMost'; key: keyof ReputationState; value: number }
  | { type: 'questStatus'; questId: string; status: QuestStatus }
  | { type: 'all'; conditions: Condition[] }
  | { type: 'any'; conditions: Condition[] }
  | { type: 'not'; condition: Condition };

/** 对话选择可用 'target' 指向当前对话 NPC；行动/事件可用 'all' 或具体 npcId。 */
export type NpcEffectTarget = 'target' | 'all' | string;

export type Effect =
  | { type: 'stat'; stat: StatKey; delta: number }
  | { type: 'affinity'; npcId: NpcEffectTarget; delta: number }
  | { type: 'trust'; npcId: NpcEffectTarget; delta: number }
  /** 认可（对玩家能力/担当的评价）：会进入竞选、提案、班级事务与人物界面。 */
  | { type: 'respect'; npcId: NpcEffectTarget; delta: number }
  /** 班级评价（守信/担当/体谅）。 */
  | { type: 'reputation'; key: keyof ReputationState; delta: number }
  /** NPC 心情（0..100）。 */
  | { type: 'mood'; npcId: NpcEffectTarget; delta: number }
  | { type: 'setFlag'; key: string; value: FlagValue }
  | { type: 'addFlag'; key: string; delta: number };

// ---------------------------------------------------------------------------
// 内容定义
// ---------------------------------------------------------------------------

export interface PowerRules {
  /** 支持者门槛：affinity >= 该值 且 trust >= supporterTrust */
  supporterAffinity: number;
  supporterTrust: number;
  /** 反对者门槛：affinity <= 该值 且 trust <= opponentTrust */
  opponentAffinity: number;
  opponentTrust: number;
}

export interface GameConfig {
  title: string;
  /** 内容/框架版本标识（展示用） */
  version: string;
  /** 一星期几个上学日，默认 5（周一..周五） */
  daysPerWeek: number;
  actionPoints: Record<Period, number>;
  startLocationId: string;
  startDay: number;
  /** 日终恢复的精力 */
  restEnergy: number;
  power: PowerRules;
}

export interface LocationDef {
  id: string;
  name: string;
  description: string;
  /** 可前往的相邻地点 id（必须双向） */
  exits: string[];
  /** Phaser 背景主题：classroom / corridor / playground / library / rooftop 等 */
  theme: string;
}

export interface ScheduleEntry {
  /** 0..daysPerWeek-1（0 = 周一） */
  weekday: number;
  period: Period;
  locationId: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  description: string;
  initial: { affinity: number; trust: number; clout: number; respect?: number };
  /** 行为风格：决定在班级事务中的优先考虑，不改变既有角色设定 */
  style?: NpcStyle;
  schedule: ScheduleEntry[];
  dialogueId: string;
}

export interface ActionDef {
  id: string;
  name: string;
  description: string;
  /** 为空/未设置表示任意地点可用 */
  locationIds?: string[];
  /** 行动点消耗，默认 1 */
  cost?: number;
  /** 默认 true：每时段只能做一次 */
  oncePerPeriod?: boolean;
  /** 每校日只能做一次（使用持久 flag 记录；与 oncePerPeriod 可同时生效）。 */
  oncePerDay?: boolean;
  /** 每周最多做几次（自然周；与 oncePerDay 可同时生效）。 */
  weeklyLimit?: number;
  /** 只在班长竞选期间可用（如走廊打听竞选动向）。 */
  requiresCampaignPhase?: boolean;
  /** 需要当前地点至少有一位同学在场（如图书馆阅读分享）。 */
  requiresPresentNpc?: boolean;
  /** 需要指定同学当前在场（如和 A 的学习小组）。 */
  requiresNpcId?: string;
  /** 若 requiresNpcId 存在，还要求与该同学的好感至少达到该值。 */
  requiresNpcAffinity?: number;
  requirements?: Condition[];
  effects: Effect[];
  resultText: string;
}

export interface DialogueChoiceDef {
  id: string;
  label: string;
  /** 条件上下文会传入 npcId */
  requires?: Condition[];
  effects: Effect[];
  resultText: string;
  /** 行动点消耗，默认 1 */
  cost?: number;
  /** 若设置，则选择后接取对应委托（委托必须存在于 content.quests） */
  acceptQuestId?: string;
}

/** 同一段对话在不同关系/任务状态下的开场白；按顺序取第一条满足条件的。 */
export interface DialogueGreeting {
  text: string;
  requires?: Condition[];
}

export interface DialogueDef {
  id: string;
  npcId: string;
  text: string;
  /** 可选：根据关系/委托状态切换的问候语；全部不满足时使用 text。 */
  greetings?: DialogueGreeting[];
  choices: DialogueChoiceDef[];
}

export interface EventTrigger {
  /** 0..daysPerWeek-1；未设置表示任意星期 */
  weekday?: number;
  period?: Period;
  minDay?: number;
  maxDay?: number;
  /** 额外状态条件（如低守信触发「流言」事件） */
  requires?: Condition[];
  /** Stage 10：事件只在玩家位于指定地点时触发（教师事件要求“玩家在教室”） */
  locationId?: string;
}

export interface EventChoiceDef {
  id: string;
  label: string;
  requires?: Condition[];
  effects: Effect[];
  resultText: string;
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  trigger: EventTrigger;
  /** once：整个存档只出现一次；weekly：每个上学周出现一次 */
  repeat: 'once' | 'weekly';
  /** Stage 10：教师事件；每周最多触发 2 个（由 teacher-events:weekN flag 计数）。 */
  teacherEvent?: boolean;
  choices: EventChoiceDef[];
}

/** 全部内容（数据驱动，可整体替换；示例内容在 src/content/）。 */
export interface GameContent {
  config: GameConfig;
  locations: Record<string, LocationDef>;
  npcs: Record<string, NpcDef>;
  actions: ActionDef[];
  dialogues: Record<string, DialogueDef>;
  events: EventDef[];
  quests: QuestDef[];
}

// ---------------------------------------------------------------------------
// 规则输出
// ---------------------------------------------------------------------------

export type RuleEvent =
  | { type: 'period-advanced'; day: number; period: Period }
  | { type: 'day-ended'; day: number }
  | { type: 'event-available'; eventId: string }
  | { type: 'event-resolved'; eventId: string; choiceId: string }
  | { type: 'moved'; locationId: string }
  | { type: 'action-performed'; actionId: string }
  | { type: 'dialogue-choice'; npcId: string; choiceId: string }
  | { type: 'semester-completed'; index: number };

export interface RuleResult {
  state: GameState;
  events: RuleEvent[];
  error: string | null;
}

export interface PowerSummary {
  supporters: NpcState[];
  neutrals: NpcState[];
  opponents: NpcState[];
  supporterCount: number;
  neutralCount: number;
  opponentCount: number;
  /** 支持者的话事权合计（用于 UI 展示与后续扩展） */
  supporterClout: number;
}
