/**
 * 班级王朝 — 纯 TypeScript 规则引擎。
 *
 * 时间推进、地点移动、地点行动、NPC 对话、事件触发/结算、条件与效果。
 * 所有函数不修改入参，错误通过 RuleResult.error 返回。
 */

import {
  CURRENT_SCHEMA_VERSION,
  PERIOD_LABELS,
  WEEKDAY_LABELS,
  type ActionDef,
  type Condition,
  type DialogueChoiceDef,
  type DialogueDef,
  type Effect,
  type EventDef,
  type GameContent,
  type GameState,
  type NpcDef,
  type NpcEffectTarget,
  type NpcState,
  type Period,
  type RuleEvent,
  type RuleResult,
  type StatKey,
  type FlagValue,
} from './types';
import { SEMESTER_LENGTH_DAYS } from './types';
import { getPowerSummary } from './power';
import {
  defaultCouncil,
  defaultMinigames,
  defaultSemester,
  emptySemesterCounts,
  defaultMoodForStyle,
  defaultPolitics,
  defaultReputation,
  defaultSchool,
  defaultTies,
  emptySocialState,
} from './defaults';
import {
  addChronicle,
  addMemories,
  buildPlansForPeriod,
  patchMoods,
  patchRelationships,
  patchTies,
  planForNpc,
  runSocialTick,
} from './social';
import {
  ensureOpponentAgenda,
  generateElectionStatements,
  onActionForMandate,
  onDialogueForMandate,
  openCampaignIfDue,
  progressCampaignPromises,
  recordCampaignIntel,
  runOpponentAgenda,
  recordSupportPledge,
  runPoliticsTick,
} from './politics';
import { applyClassroomStandingPenalty } from './classLife';
import { FINAL_SEMESTER_INDEX } from './ending';
import {
  AFTERNOON_START_CLOCK,
  AFTER_SCHOOL_START_CLOCK,
  DAY_END_CLOCK,
  LUNCH_END_CLOCK,
  LUNCH_START_CLOCK,
  SCHOOL_END_CLOCK,
  getClockMinutes,
  isLunchWindow,
} from './clock';
import { applyLibraryActionFollowUp } from './library';
import { completeTutorialStep, defaultTutorial } from './tutorial';
import { applyCafeteriaActionFollowUp, closeLunchAtEvening, settleLunchAtNoon } from './lunch';
import { expireInvitations, maybeCreateInvitations } from './invitations';
import {
  createSemesterArchive,
  effectiveClassSupportPoints,
  evaluateSemester,
  recordSemesterEvidence,
  shouldEvaluateSemester,
  SEMESTER_FLAG_PREFIX,
} from './semester';
import {
  councilOf,
  maybeAutoRecall,
  maybeReplaceUnderperformingCommittee,
  syncCouncilAfterPolitics,
} from './council';
import {
  beginSchoolDay,
  onMoveForSchool,
  settleMorningAttendance,
} from './school';
import {
  acceptQuest,
  canAcceptQuest,
  expireOverdueQuests,
  getQuestRecord,
  progressQuests,
} from './quests';

const NEXT_PERIOD: Record<Period, Period> = {
  morning: 'afternoon',
  afternoon: 'afterSchool',
  afterSchool: 'morning',
};

export interface ConditionContext {
  npcId?: string;
}

export interface ActionAvailability {
  action: ActionDef;
  available: boolean;
  reason: string | null;
  cost: number;
}

export interface DialogueChoiceAvailability {
  choice: DialogueChoiceDef;
  available: boolean;
  reason: string | null;
  cost: number;
}

export interface DialogueAvailability {
  npcId: string;
  npc: NpcState | null;
  def: NpcDef | null;
  dialogue: DialogueDef | null;
  /** 当前关系/委托条件下选中的开场白；null 时用 dialogue.text。 */
  greeting: string | null;
  available: boolean;
  reason: string | null;
  choices: DialogueChoiceAvailability[];
}

function clampStat(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function fail(state: GameState, error: string): RuleResult {
  return { state, events: [], error };
}

// ---------------------------------------------------------------------------
// 日历与初始状态
// ---------------------------------------------------------------------------

export function getWeekdayIndex(state: GameState, content: GameContent): number {
  const days = Math.max(1, content.config.daysPerWeek);
  return (((state.day - 1) % days) + days) % days;
}

export function getWeekNumber(state: GameState, content: GameContent): number {
  const days = Math.max(1, content.config.daysPerWeek);
  return Math.floor((state.day - 1) / days) + 1;
}

export function getWeekdayLabel(weekdayIndex: number): string {
  return WEEKDAY_LABELS[weekdayIndex] ?? `周${weekdayIndex + 1}`;
}

export function getPeriodLabel(period: Period): string {
  return PERIOD_LABELS[period];
}

/** 新游戏的初始状态；若起始时段恰好触发事件，会一并进入待处理事件。 */
export function createInitialState(content: GameContent): GameState {
  const period: Period = 'morning';
  const npcDefs = Object.values(content.npcs);
  const npcIds = npcDefs.map((def) => def.id);
  const moods: Record<string, number> = {};
  for (const def of npcDefs) moods[def.id] = defaultMoodForStyle(def.style ?? 'scholar');
  const baseDay = content.config.startDay;
  const baseLocation = content.config.startLocationId;
  const base: GameState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    day: baseDay,
    period,
    clockMinutes: 450,
    locationId: content.config.startLocationId,
    actionPoints: content.config.actionPoints[period],
    player: { name: '玩家', energy: 70, knowledge: 10, influence: 15 },
    npcs: npcDefs.map((def) => ({
      id: def.id,
      name: def.name,
      affinity: def.initial.affinity,
      trust: def.initial.trust,
      clout: def.initial.clout,
      respect: def.initial.respect ?? 50,
    })),
    currentEventId: null,
    eventsSeen: [],
    flags: {},
    actedThisPeriod: [],
    finished: false,
    reputation: defaultReputation(),
    social: {
      ...emptySocialState(npcIds),
      moods,
      ties: defaultTies(npcIds),
    },
    politics: defaultPolitics(),
    quests: [],
    minigames: defaultMinigames(),
    council: defaultCouncil(),
    school: defaultSchool(baseDay, baseLocation === 'classroom'),
    semester: defaultSemester(baseDay),
    tutorial: defaultTutorial(),
  };

  const withPlans: GameState = {
    ...base,
    social: { ...base.social, plans: buildPlansForPeriod(base, content, base.day, base.period) },
  };
  const withStatements = generateElectionStatements(withPlans, content, 'open');
  const withAgenda = ensureOpponentAgenda(withStatements, content);
  return triggerDueEvent(withAgenda, content).state;
}

// ---------------------------------------------------------------------------
// 事件触发
// ---------------------------------------------------------------------------

function eventOccurrenceKey(event: EventDef, state: GameState, content: GameContent): string {
  return event.repeat === 'once'
    ? `${event.id}@once`
    : `${event.id}@week${getWeekNumber(state, content)}`;
}

function matchesEventTrigger(event: EventDef, state: GameState, content: GameContent): boolean {
  const { weekday, period, minDay, maxDay, requires } = event.trigger;
  if (weekday !== undefined && weekday !== getWeekdayIndex(state, content)) return false;
  if (period !== undefined && period !== state.period) return false;
  if (event.trigger.locationId !== undefined && state.locationId !== event.trigger.locationId) return false;
  if (minDay !== undefined && state.day < minDay) return false;
  if (maxDay !== undefined && state.day > maxDay) return false;
  if (requires !== undefined && !requires.every((condition) => evaluateCondition(condition, state, content))) return false;
  return true;
}

/** 若当前没有待处理事件，按内容顺序取出第一个到期事件并设为待处理。 */
function triggerDueEvent(
  state: GameState,
  content: GameContent,
): { state: GameState; event: EventDef | null } {
  if (state.currentEventId !== null || state.finished) return { state, event: null };

  const teacherWeekKey = `teacher-events:week${getWeekNumber(state, content)}`;
  const teacherWeekRaw = state.flags[teacherWeekKey];
  const teacherWeekCount = typeof teacherWeekRaw === 'number' ? teacherWeekRaw : Number(teacherWeekRaw ?? 0);
  for (const event of content.events) {
    if (!matchesEventTrigger(event, state, content)) continue;
    if (event.teacherEvent === true && teacherWeekCount >= 2) continue;
    const occurrenceKey = eventOccurrenceKey(event, state, content);
    if (state.eventsSeen.includes(occurrenceKey)) continue;
    return {
      state: { ...state, currentEventId: event.id },
      event,
    };
  }
  return { state, event: null };
}

// ---------------------------------------------------------------------------
// 时间推进 / 地点移动
// ---------------------------------------------------------------------------

export interface AdvancePeriodOptions {
  /**
   * 玩家在结束本时段时是否坐在教室座位上。
   * 不传表示不做课堂就座结算（旧测试/纯规则调用）；UI 会传入实际座位状态。
   */
  playerSeated?: boolean;
  /** 自动时钟在同一分钟边界调用时保留当前分钟，不要把时钟重置为时段起点。 */
  preserveClock?: boolean;
}

export function advancePeriod(
  state: GameState,
  content: GameContent,
  options: AdvancePeriodOptions = {},
): RuleResult {
  if (state.finished) return fail(state, '本学期已结束');
  if (state.currentEventId !== null) return fail(state, '请先处理当前事件');

  const events: RuleEvent[] = [];
  let next: GameState = {
    ...state,
    eventsSeen: [...state.eventsSeen],
    flags: { ...state.flags },
    actedThisPeriod: [],
  };

  // 课堂就座：只有玩家明确处于“上课教室未就座”时才结算；
  // 缺省（undefined）不惩罚，兼容既有纯规则测试与脚本。
  if (
    options.playerSeated === false &&
    state.locationId === 'classroom' &&
    state.period !== 'afterSchool'
  ) {
    const standing = applyClassroomStandingPenalty(next, state.period);
    if (standing !== null) next = standing.state;
  }

  // Stage 10：第 20 校日放学后推进时先结算学期，不进入第 21 校日。
  if (shouldEvaluateSemester(next)) {
    const daysCompleted = Math.min(SEMESTER_LENGTH_DAYS, next.semester.daysCompleted + 1);
    let frozen: GameState = { ...next, semester: { ...next.semester, daysCompleted } };
    // 班级支持分在结算时落定：有本学期竞选且参选时用得票率，否则用支持行动证据/中性分。
    frozen = {
      ...frozen,
      semester: {
        ...frozen.semester,
        counts: { ...frozen.semester.counts, classSupportPoints: effectiveClassSupportPoints(frozen) },
      },
    };
    const evaluation = evaluateSemester(frozen);
    const archive = createSemesterArchive(frozen, evaluation, frozen.semester.counts);
    frozen = {
      ...frozen,
      finished: true,
      semester: {
        ...frozen.semester,
        status: 'completed',
        evaluation,
        history: [...frozen.semester.history, archive],
      },
    };
    events.push({ type: 'day-ended', day: state.day });
    events.push({ type: 'semester-completed', index: frozen.semester.index });
    return { state: frozen, events, error: null };
  }

  if (state.period === 'afterSchool') {
    next = {
      ...next,
      day: state.day + 1,
      period: 'morning',
      player: { ...state.player, energy: clampStat(state.player.energy + content.config.restEnergy) },
      semester: {
        ...next.semester,
        daysCompleted: Math.min(SEMESTER_LENGTH_DAYS, state.semester.daysCompleted + 1),
      },
    };
    events.push({ type: 'day-ended', day: state.day });
  } else {
    next = { ...next, period: NEXT_PERIOD[state.period] };
  }

  next = {
    ...next,
    actionPoints: content.config.actionPoints[next.period],
    clockMinutes: options.preserveClock === true
      ? getClockMinutes(next)
      : next.period === 'morning'
        ? 450
        : next.period === 'afternoon'
          ? AFTERNOON_START_CLOCK
          : SCHOOL_END_CLOCK,
  };

  // ---- Stage 8：出勤/纪律、班委治理与既有社会政治模拟 ----
  if (state.period === 'morning' && next.period === 'afternoon') {
    next = settleMorningAttendance(next);
    next = settleLunchAtNoon(next);
  }
  if (state.period === 'afternoon' && next.period === 'afterSchool') {
    next = closeLunchAtEvening(next);
  }
  if (state.period === 'afterSchool' && next.day !== state.day) {
    next = beginSchoolDay(next, next.day, next.locationId);
    next = expireInvitations(next);
  }
  next = openCampaignIfDue(next, content);
  next = {
    ...next,
    social: {
      ...next.social,
      plans: buildPlansForPeriod(next, content, next.day, next.period),
    },
  };
  next = runSocialTick(next, content);
  next = runPoliticsTick(next, content);
  next = syncCouncilAfterPolitics(state, next, content);
  next = maybeReplaceUnderperformingCommittee(next, content);
  next = maybeAutoRecall(next, content);
  next = expireOverdueQuests(next, content);
  // Stage 10：放学后的 NPC 主动邀约（每 NPC 每日一次、全班每日最多两次；非阻断）。
  next = maybeCreateInvitations(next, content);
  next = runOpponentAgenda(next, content);

  const triggered = triggerDueEvent(next, content);
  next = triggered.state;
  if (triggered.event !== null) {
    events.push({ type: 'event-available', eventId: triggered.event.id });
  }
  events.push({ type: 'period-advanced', day: next.day, period: next.period });
  next = completeTutorialStep(next, 'first_advance');

  return { state: next, events, error: null };
}


/**
 * Stage 10：继续下一学期。只有已完成学期（finished && semester.status === 'completed'）可调用。
 * 全局校日从上一学期结束日 +1 开始；学期计数清零，关系/成长/历史保留。
 * 政治：保留上一任 holder/lastElection，新学期的第 3 个校日投票（全局日 +2），
 * 其余竞选状态在继续时重置，随后按既有规则在竞选窗口开启新一届。
 */
export function continueSemester(state: GameState, content: GameContent): RuleResult {
  if (state.semester.status !== 'completed' || !state.finished) {
    return fail(state, '当前没有已结束的学期');
  }
  if (state.semester.index >= FINAL_SEMESTER_INDEX) {
    return fail(state, '小学六年（12 个学期）已经毕业，请查看毕业结局与总评');
  }
  const nextDay = state.semester.endDay + 1;
  const preservedFlags: Record<string, FlagValue> = {};
  for (const [key, value] of Object.entries(state.flags)) {
    if (!key.startsWith(SEMESTER_FLAG_PREFIX)) preservedFlags[key] = value;
  }
  let next: GameState = {
    ...state,
    day: nextDay,
    period: 'morning',
    actionPoints: content.config.actionPoints.morning,
    currentEventId: null,
    finished: false,
    actedThisPeriod: [],
    eventsSeen: [...state.eventsSeen],
    flags: preservedFlags,
    player: {
      ...state.player,
      energy: clampStat(state.player.energy + content.config.restEnergy),
    },
    school: {
      ...state.school,
      attendance: [],
      checkedInDay: null,
      startedInClassroomDay: null,
      lateDay: null,
    },
    council: {
      ...state.council,
      dutyProgress: {},
      dutyCompleted: {},
      recallUsedTerm: null,
      autoRecallTerm: null,
    },
    social: { ...state.social, invitations: [] },
    // 现有委托都是学期临时委托；新学期从干净记录开始（跨学期长期委托以后再做）。
    quests: [],
    minigames: {
      debate: { ...state.minigames.debate, plays: 0, lastGrade: null, lastDay: null },
      shoot: { ...state.minigames.shoot, plays: 0, lastGrade: null, lastDay: null },
    },
    politics: {
      ...state.politics,
      phase: 'term',
      electionDay: nextDay + 2,
      declared: false,
      platform: null,
      campaign: { speeches: 0, rivalActions: 0, smearSuccess: 0, smearBackfired: false },
      pledges: {},
      approval: 50,
      mandate: null,
    },
    semester: {
      index: state.semester.index + 1,
      status: 'active',
      startDay: nextDay,
      endDay: nextDay + SEMESTER_LENGTH_DAYS - 1,
      daysCompleted: 0,
      counts: emptySemesterCounts(),
      evaluation: null,
      history: state.semester.history,
    },
  };
  next = beginSchoolDay(next, next.day, next.locationId);
  next = {
    ...next,
    social: {
      ...next.social,
      plans: buildPlansForPeriod(next, content, next.day, next.period),
    },
  };
  next = openCampaignIfDue(next, content);
  next = runSocialTick(next, content);
  next = runPoliticsTick(next, content);
  const events: RuleEvent[] = [{ type: 'period-advanced', day: next.day, period: next.period }];
  const triggered = triggerDueEvent(next, content);
  next = triggered.state;
  if (triggered.event !== null) {
    events.push({ type: 'event-available', eventId: triggered.event.id });
  }
  return { state: next, events, error: null };
}

export function moveToLocation(
  state: GameState,
  content: GameContent,
  locationId: string,
): RuleResult {
  if (state.finished) return fail(state, '本学期已结束');
  const current = content.locations[state.locationId];
  if (current === undefined) return fail(state, '当前地点不存在');
  const target = content.locations[locationId];
  if (target === undefined) return fail(state, `地点不存在：${locationId}`);
  if (locationId === state.locationId) {
    return { state, events: [], error: null };
  }
  if (!current.exits.includes(locationId)) {
    return fail(state, `无法从「${current.name}」直接前往「${target.name}」`);
  }
  const moved: GameState = completeTutorialStep(onMoveForSchool({ ...state, locationId }, locationId), 'basic_move');
  return {
    state: moved,
    events: [{ type: 'moved', locationId }],
    error: null,
  };
}

// ---------------------------------------------------------------------------
// NPC 在场与对话
// ---------------------------------------------------------------------------

export function getPresentNpcIds(state: GameState, content: GameContent): string[] {
  const ids: string[] = [];
  for (const def of Object.values(content.npcs)) {
    if (!state.npcs.some((npc) => npc.id === def.id)) continue;
    const plan = planForNpc(state, content, def.id);
    if (plan !== null && plan.locationId === state.locationId) ids.push(def.id);
  }
  // Stage 10.x：午饭时同学C会来食堂（不改其原有日程，避免破坏既有竞选/委托路线）。
  if (state.locationId === 'cafeteria' && (state.period === 'afternoon' || isLunchWindow(getClockMinutes(state))) && state.npcs.some((npc) => npc.id === 'npc-c') && !ids.includes('npc-c')) {
    ids.push('npc-c');
  }
  return ids;
}

function dialogueForNpc(content: GameContent, npcId: string): DialogueDef | null {
  const def = content.npcs[npcId];
  if (def === undefined) return null;
  return content.dialogues[def.dialogueId] ?? null;
}

/** 打开某个在场 NPC 的对话视图（纯查询，不改变状态）。 */
export function getDialogue(state: GameState, content: GameContent, npcId: string): DialogueAvailability {
  const def = content.npcs[npcId] ?? null;
  const dialogue = dialogueForNpc(content, npcId);
  const npc = state.npcs.find((item) => item.id === npcId) ?? null;

  const base: DialogueAvailability = {
    npcId,
    npc,
    def,
    dialogue,
    greeting: null,
    available: false,
    reason: null,
    choices: [],
  };

  if (def === null || dialogue === null || npc === null) {
    return { ...base, reason: '该角色没有可用的对话内容' };
  }

  let reason: string | null = null;
  if (state.finished) reason = '本学期已结束';
  else if (state.currentEventId !== null) reason = '请先处理当前事件';
  else if (!getPresentNpcIds(state, content).includes(npcId)) reason = `${def.name} 不在当前地点`;
  else if (state.actedThisPeriod.includes(`dialogue:${npcId}`)) reason = '本时段已与该同学交流过';

  const choices: DialogueChoiceAvailability[] = dialogue.choices.map((choice) => {
    const cost = choice.cost ?? 1;
    let choiceReason = reason;
    if (choiceReason === null && state.actionPoints < cost) choiceReason = '行动点不足';
    if (
      choiceReason === null &&
      !(choice.requires ?? []).every((condition) =>
        evaluateCondition(condition, state, content, { npcId }),
      )
    ) {
      choiceReason = '条件未满足';
    }
    if (choiceReason === null && choice.acceptQuestId !== undefined) {
      const questCheck = canAcceptQuest(state, content, choice.acceptQuestId);
      if (!questCheck.ok) choiceReason = questCheck.reason ?? '该委托暂时无法接取';
    }
    // 「请求支持」只属于竞选期，且对手B不会答应；承诺每届只记录一次。
    if (choiceReason === null && choice.id === 'ask-support') {
      if (npcId === 'npc-b') choiceReason = '同学B是你的竞选对手，不会答应支持你';
      else if (state.politics.phase !== 'campaign') choiceReason = '只有在班长竞选期间才能请求支持';
      else if (state.politics.pledges[npcId] === state.politics.term) choiceReason = '对方已经答应支持你（本届竞选有效）';
      else if ((state.politics.campaignPromises ?? []).some((promise) => promise.term === state.politics.term && promise.npcId === npcId)) choiceReason = '你已经向ta作出了竞选承诺（本届），先看承诺是否兑现';
    }
    return { choice, available: choiceReason === null, reason: choiceReason, cost };
  });

  // 关系/委托状态驱动的开场白：按内容顺序取第一条全部条件满足的。
  const greeting =
    dialogue.greetings?.find((item) =>
      (item.requires ?? []).every((condition) =>
        evaluateCondition(condition, state, content, { npcId }),
      ),
    )?.text ?? null;

  return { ...base, greeting, available: reason === null, reason, choices };
}

export function resolveDialogueChoice(
  state: GameState,
  content: GameContent,
  npcId: string,
  choiceId: string,
): RuleResult {
  const view = getDialogue(state, content, npcId);
  if (view.dialogue === null || view.def === null || view.npc === null) {
    return fail(state, '该角色没有可用的对话内容');
  }
  if (view.reason !== null) return fail(state, view.reason);

  const choice = view.dialogue.choices.find((item) => item.id === choiceId);
  if (choice === undefined) return fail(state, '对话选项不存在');
  const choiceView = view.choices.find((item) => item.choice.id === choiceId);
  if (choiceView !== undefined && !choiceView.available) return fail(state, choiceView.reason ?? '条件未满足');

  const cost = choice.cost ?? 1;
  if (state.actionPoints < cost) return fail(state, '行动点不足');
  if (
    !(choice.requires ?? []).every((condition) =>
      evaluateCondition(condition, state, content, { npcId }),
    )
  ) {
    return fail(state, '条件未满足');
  }
  if (choice.acceptQuestId !== undefined) {
    const questCheck = canAcceptQuest(state, content, choice.acceptQuestId);
    if (!questCheck.ok) return fail(state, questCheck.reason ?? '该委托暂时无法接取');
  }

  let next = applyEffects(state, choice.effects, { npcId });
  next = {
    ...next,
    actionPoints: next.actionPoints - cost,
    actedThisPeriod: [...next.actedThisPeriod, `dialogue:${npcId}`],
  };

  // ---- Stage 7：对话选择的真实后续（记忆、承诺、委托与履职） ----
  if (choice.acceptQuestId !== undefined) {
    const accepted = acceptQuest(next, content, choice.acceptQuestId);
    if (accepted.error === null) next = accepted.state;
  }
  if (choiceId === 'study-together') {
    next = addMemories(next, [
      { npcId, kind: 'studied', valence: 1, summary: '你花时间陪ta一起复习，两个人都觉得有收获' },
    ]);
  }
  if (choiceId === 'ask-support') {
    next = recordSupportPledge(next, npcId, content);
  }
  next = progressQuests(next, content, { kind: 'talk-npc', npcId });
  next = onDialogueForMandate(next, choiceId);
  next = recordSemesterEvidence(next, 'relationship', 1, npcId);

  return {
    state: next,
    events: [{ type: 'dialogue-choice', npcId, choiceId }],
    error: null,
  };
}

// ---------------------------------------------------------------------------
// 地点行动
// ---------------------------------------------------------------------------

function actionDayFlagKey(actionId: string, day: number): string {
  return `action-day:${actionId}:${day}`;
}

function actionWeekFlagKey(actionId: string, week: number): string {
  return `action-week:${actionId}:${week}`;
}

/** 行动附加限制（每日/每周次数、需要同学在场、与指定同学关系）。只读。 */
function extraActionReason(state: GameState, content: GameContent, action: ActionDef): string | null {
  if (action.requiresCampaignPhase === true && state.politics.phase !== 'campaign') {
    return '只有在班长竞选期间才能这么做';
  }
  if (action.id === 'cafeteria-eat' || action.id === 'cafeteria-table') {
    const clock = getClockMinutes(state);
    const todaysLunch = state.school.lunch?.day === state.day ? state.school.lunch : undefined;
    const manualAfternoonLunch = state.period === 'afternoon' && todaysLunch?.status === 'available';
    if (todaysLunch?.status === 'eaten') return '今天已经吃过午餐了';
    const insideLunch = isLunchWindow(clock) || manualAfternoonLunch;
    if (!insideLunch) {
      return action.id === 'cafeteria-eat'
        ? '午饭时间在下午（11:30–12:30）'
        : '午饭时间（11:30–12:30）才能和同学同桌';
    }
    if (action.id === 'cafeteria-table' && todaysLunch?.interactionDone === true) return '今天已经和同学同桌聊过了';
  }
  if (action.id === 'home-pack-bag' || action.id === 'home-recall') {
    if (state.period !== 'afterSchool') return '这件事适合放学回家后做';
  }
  if (action.oncePerDay === true && state.flags[actionDayFlagKey(action.id, state.day)] === true) {
    return '今天已经做过这个行动了';
  }
  if (action.weeklyLimit !== undefined) {
    const week = getWeekNumber(state, content);
    const count = state.flags[actionWeekFlagKey(action.id, week)];
    if (typeof count === 'number' && count >= action.weeklyLimit) return '本周次数已用完';
  }
  if (action.requiresPresentNpc === true && getPresentNpcIds(state, content).length === 0) {
    return '这里现在没有可以互动的同学';
  }
  if (action.requiresNpcId !== undefined) {
    const present = getPresentNpcIds(state, content);
    if (!present.includes(action.requiresNpcId)) {
      const name = content.npcs[action.requiresNpcId]?.name ?? action.requiresNpcId;
      return `${name}现在不在这里`;
    }
    if (action.requiresNpcAffinity !== undefined) {
      const npc = state.npcs.find((item) => item.id === action.requiresNpcId);
      const name = content.npcs[action.requiresNpcId]?.name ?? action.requiresNpcId;
      if (npc === undefined || npc.affinity < action.requiresNpcAffinity) {
        return `和${name}还不够熟（好感至少 ${action.requiresNpcAffinity}）`;
      }
    }
  }
  return null;
}

export function getAvailableActions(state: GameState, content: GameContent): ActionAvailability[] {
  const result: ActionAvailability[] = [];
  for (const action of content.actions) {
    if (
      action.locationIds !== undefined &&
      action.locationIds.length > 0 &&
      !action.locationIds.includes(state.locationId)
    ) {
      continue;
    }

    const cost = action.cost ?? 1;
    const once = action.oncePerPeriod ?? true;
    let reason: string | null = null;

    if (state.finished) reason = '本学期已结束';
    else if (state.currentEventId !== null) reason = '请先处理当前事件';
    else if (once && state.actedThisPeriod.includes(`action:${action.id}`)) reason = '本时段已执行过';
    else if (extraActionReason(state, content, action) !== null) reason = extraActionReason(state, content, action);
    else if (state.actionPoints < cost) reason = '行动点不足';
    else if (
      !(action.requirements ?? []).every((condition) =>
        evaluateCondition(condition, state, content, {}),
      )
    ) {
      reason = '条件未满足';
    }

    result.push({ action, available: reason === null, reason, cost });
  }
  return result;
}

export function performAction(
  state: GameState,
  content: GameContent,
  actionId: string,
): RuleResult {
  const action = content.actions.find((item) => item.id === actionId);
  if (action === undefined) return fail(state, '行动不存在');
  if (state.finished) return fail(state, '本学期已结束');
  if (state.currentEventId !== null) return fail(state, '请先处理当前事件');
  if (
    action.locationIds !== undefined &&
    action.locationIds.length > 0 &&
    !action.locationIds.includes(state.locationId)
  ) {
    return fail(state, '不在可用地点');
  }

  const once = action.oncePerPeriod ?? true;
  if (once && state.actedThisPeriod.includes(`action:${action.id}`)) {
    return fail(state, '本时段已执行过');
  }
  const cost = action.cost ?? 1;
  if (state.actionPoints < cost) return fail(state, '行动点不足');
  if (
    !(action.requirements ?? []).every((condition) =>
      evaluateCondition(condition, state, content, {}),
    )
  ) {
    return fail(state, '条件未满足');
  }
  const extraReason = extraActionReason(state, content, action);
  if (extraReason !== null) return fail(state, extraReason);

  let next = applyEffects(state, action.effects, {});
  next = {
    ...next,
    actionPoints: next.actionPoints - cost,
    actedThisPeriod: once ? [...next.actedThisPeriod, `action:${action.id}`] : next.actedThisPeriod,
  };
  next = onActionForMandate(next, actionId);
  next = progressQuests(next, content, { kind: 'action', actionId });
  if (actionId === 'study-library') {
    next = recordSemesterEvidence(next, 'learning', 1, 'study-library');
    let bonus = 0;
    if (next.council.policies.includes('study-sprint')) {
      if (next.council.compromisedPolicies?.includes('study-sprint') === true) {
        const key = `study-sprint-compromise:${next.day}`;
        if (next.flags[key] !== true) {
          bonus += 1;
          next = { ...next, flags: { ...next.flags, [key]: true } };
        }
      } else {
        bonus += 1;
      }
    }
    if (councilOf(next).playerRole === 'study') bonus += 1;
    if (bonus > 0) {
      next = { ...next, player: { ...next.player, knowledge: Math.min(100, next.player.knowledge + bonus) } };
    }
  }
  if (actionId === 'class-speech') {
    next = {
      ...next,
      reputation: { ...next.reputation, leadership: Math.min(100, next.reputation.leadership + 1) },
    };
    next = addChronicle(next, 'player', '你在班里就班级事务发了言，把自己的想法讲给了大家听。');
  }
  next = applyLibraryActionFollowUp(next, content, actionId);
  if (actionId === 'study-library' || actionId === 'library-research' || actionId === 'library-study-group') {
    next = progressCampaignPromises(next, 'study');
  }
  if (actionId === 'campaign-intel') {
    next = recordCampaignIntel(next, content).state;
  }
  next = applyCafeteriaActionFollowUp(next, content, actionId);
  if (actionId === 'home-pack-bag') {
    next = { ...next, flags: { ...next.flags, [`bag-ready:${next.day + 1}`]: true } };
    next = addChronicle(next, 'player', '你在家里把明天的课本、作业本和文具整理进了书包，明天出门会更从容。');
  } else if (actionId === 'home-recall') {
    next = addChronicle(next, 'player', '你坐在家里，把今天在班里的经历从头到尾想了一遍，记住了一些值得改进的小事。');
  } else if (actionId === 'rooftop-reflect') {
    const observations = [
      '你站在天台上看了看校园：操场上有人在跑，教学楼的红砖被夕阳照得发亮，远处的旗杆轻轻晃着。',
      '你趴在栏杆上望着校园：走廊里还有同学在慢慢收拾书包，图书馆的灯已经亮起来了，风里带着一点食堂的饭菜香。',
      '你在天台上看了一会儿云：云影从操场上慢慢移过去，教学楼的窗户一格一格亮起来，楼下传来同学说笑的声音。',
    ];
    next = addChronicle(next, 'player', observations[next.day % observations.length] ?? observations[0]!);
  }
  if (action.oncePerDay === true || action.weeklyLimit !== undefined) {
    const flags = { ...next.flags };
    if (action.oncePerDay === true) flags[actionDayFlagKey(actionId, next.day)] = true;
    if (action.weeklyLimit !== undefined) {
      const key = actionWeekFlagKey(actionId, getWeekNumber(next, content));
      const prior = flags[key];
      flags[key] = (typeof prior === 'number' ? prior : 0) + 1;
    }
    next = { ...next, flags };
  }
  next = completeTutorialStep(next, 'first_action');

  return {
    state: next,
    events: [{ type: 'action-performed', actionId }],
    error: null,
  };
}

// ---------------------------------------------------------------------------
// 事件结算
// ---------------------------------------------------------------------------

export function getPendingEvent(state: GameState, content: GameContent): EventDef | null {
  if (state.currentEventId === null) return null;
  return content.events.find((event) => event.id === state.currentEventId) ?? null;
}

export function resolveEventChoice(
  state: GameState,
  content: GameContent,
  choiceId: string,
): RuleResult {
  if (state.currentEventId === null) return fail(state, '当前没有待处理事件');
  const event = content.events.find((item) => item.id === state.currentEventId);
  if (event === undefined) return fail(state, '事件不存在');

  const choice = event.choices.find((item) => item.id === choiceId);
  if (choice === undefined) return fail(state, '事件选项不存在');

  if (
    !(choice.requires ?? []).every((condition) =>
      evaluateCondition(condition, state, content, {}),
    )
  ) {
    return fail(state, '条件未满足');
  }

  const events: RuleEvent[] = [{ type: 'event-resolved', eventId: event.id, choiceId }];

  let next = applyEffects(state, choice.effects, {});
  const occurrenceKey = eventOccurrenceKey(event, state, content);
  next = {
    ...next,
    currentEventId: null,
    eventsSeen: next.eventsSeen.includes(occurrenceKey)
      ? next.eventsSeen
      : [...next.eventsSeen, occurrenceKey],
  };

  if (event.teacherEvent === true) {
    const weekKey = `teacher-events:week${getWeekNumber(next, content)}`;
    const prior = typeof next.flags[weekKey] === 'number' ? next.flags[weekKey] as number : Number(next.flags[weekKey] ?? 0);
    next = { ...next, flags: { ...next.flags, [weekKey]: prior + 1 } };
  }

  // ---- 事件选择留下的真实社会后果（与内容文本一致，可在存档中读取） ----
  if (event.id === 'weekly-council') {
    if (choiceId === 'show-academic') {
      next = {
        ...next,
        reputation: { ...next.reputation, leadership: Math.min(100, next.reputation.leadership + 1) },
      };
      next = addMemories(next, [
        { npcId: 'npc-a', kind: 'impressed', valence: 1, summary: '你在班级议事会上展示了认真的学习成果' },
      ]);
    } else if (choiceId === 'rally-supporters') {
      next = {
        ...next,
        reputation: { ...next.reputation, empathy: Math.min(100, next.reputation.empathy + 1) },
      };
    }
  }
  if (event.id === 'class-gathering') {
    if (choiceId === 'join-gathering') {
      next = patchMoods(next, { 'npc-a': 4, 'npc-b': 4, 'npc-c': 4 });
      next = patchTies(next, [{ a: 'npc-a', b: 'npc-b', delta: 2 }, { a: 'npc-a', b: 'npc-c', delta: 2 }, { a: 'npc-b', b: 'npc-c', delta: 2 }]);
      next = addChronicle(next, 'player', '周五放学后你带大家去操场小聚，篮球和笑声让彼此的关系更近了。');
    } else if (choiceId === 'study-group') {
      next = patchRelationships(next, [{ npcId: 'npc-a', affinity: 1, respect: 1 }, { npcId: 'npc-c', affinity: 1, respect: 1 }]);
      next = patchMoods(next, { 'npc-a': 2, 'npc-b': -1 });
      next = addChronicle(next, 'player', '你把周五的小聚变成了学习互助：A和C很认可，B有些扫兴。');
    } else if (choiceId === 'skip-gathering') {
      next = patchMoods(next, { 'npc-b': -1, 'npc-c': -1 });
      next = addChronicle(next, 'player', '你婉拒了周五的小聚，先回家休息。');
    }
  }
  if (event.id === 'rumor-storm') {
    if (choiceId === 'own-up') {
      next = {
        ...next,
        reputation: {
          ...next.reputation,
          reliability: Math.min(100, next.reputation.reliability + 6),
          empathy: Math.min(100, next.reputation.empathy + 2),
        },
      };
      next = patchRelationships(next, next.npcs.map((npc) => ({ npcId: npc.id, trust: 1 })));
      next = addMemories(
        next,
        next.npcs.map((npc) => ({
          npcId: npc.id,
          kind: 'promise-kept' as const,
          valence: 1 as const,
          summary: '你在流言里没有逃避，坦白承认了失约并愿意补上',
        })),
      );
      next = addChronicle(next, 'player', '你在流言面前坦白承认了失约，并开始想办法补救。守信 +6、体谅 +2。');
    } else if (choiceId === 'explain') {
      next = {
        ...next,
        reputation: { ...next.reputation, reliability: Math.min(100, next.reputation.reliability + 1) },
      };
    } else if (choiceId === 'ignore') {
      next = {
        ...next,
        reputation: { ...next.reputation, reliability: Math.max(0, next.reputation.reliability - 2) },
      };
      next = patchMoods(next, { 'npc-c': -2 });
      next = addChronicle(next, 'player', '你没有理会走廊里的议论，议论没有立刻停下。');
    }
  }

  // ---- Stage 10：教师事件的可选参与后果（不参与不扣分；参与才记录） ----
  const addTeacherNote = (note: string): void => {
    const full = `第 ${next.day} 天：${note}`;
    next = { ...next, school: { ...next.school, teacherNotes: [...next.school.teacherNotes, full] } };
  };
  if (event.id === 'math-class-helper' && choiceId === 'math-help') {
    addTeacherNote('数学课：你主动帮陈老师分发练习册，也没有落下课堂内容。');
    next = addChronicle(next, 'player', '数学课上你主动帮陈老师分发练习册，陈老师点头记下了你的帮忙。');
  }
  if (event.id === 'chinese-expression' && choiceId === 'chinese-share') {
    addTeacherNote('语文课：你举手分享了对课文的理解，林老师表扬你敢表达、也肯倾听。');
    next = addChronicle(next, 'player', '语文表达练习里你举手分享了自己的理解，林老师肯定了你。');
  }
  if (event.id === 'english-word-challenge' && choiceId === 'english-try') {
    addTeacherNote('英语课：你接受了周老师的单词挑战，完成了今天的挑战。');
    next = addChronicle(next, 'player', '英语课的单词挑战里，你举手接受并完成了挑战。');
  }

  if (
    (event.id === 'weekly-quiz' && choiceId === 'take-seriously') ||
    (event.id === 'weekly-council' && choiceId === 'show-academic') ||
    (event.id === 'class-gathering' && choiceId === 'study-group') ||
    (event.id === 'math-class-helper' && choiceId === 'math-help') ||
    (event.id === 'chinese-expression' && choiceId === 'chinese-share') ||
    (event.id === 'english-word-challenge' && choiceId === 'english-try')
  ) {
    next = recordSemesterEvidence(next, 'learning', 1, `event:${event.id}:${choiceId}`);
  }
  const triggered = triggerDueEvent(next, content);
  next = triggered.state;
  if (triggered.event !== null) {
    events.push({ type: 'event-available', eventId: triggered.event.id });
  }

  return { state: next, events, error: null };
}

// ---------------------------------------------------------------------------
// Stage 1.0.x：连续游戏时钟
// ---------------------------------------------------------------------------

export interface AdvanceClockOptions {
  /** true 时把当前时间当作“手动模式”，仅用于旧 E2E 兼容；默认按真实时钟边界处理。 */
  preserveClock?: boolean;
}

/**
 * 按分钟推进游戏内时钟；跨过午餐/下午/课后/22:00 时自动调用现有规则边界。
 * 注意：这里不改变 AP 的发放节点；AP 仍由 advancePeriod 在上午/下午/课后开始时发放。
 */
export function advanceClockMinutes(
  state: GameState,
  content: GameContent,
  minutes = 1,
  options: AdvanceClockOptions = {},
): RuleResult {
  if (state.finished) return fail(state, '本学期已结束');
  if (state.currentEventId !== null) return fail(state, '请先处理当前事件');
  let next = state;
  let remaining = Math.max(0, Math.floor(minutes));
  const events: RuleEvent[] = [];
  if (options.preserveClock === true) return { state: next, events, error: null };

  let guard = 0;
  while (remaining > 0 && guard < 30) {
    guard += 1;
    if (next.finished || next.currentEventId !== null) break;
    const clock = getClockMinutes(next);
    if (clock >= DAY_END_CLOCK) {
      // 已到 22:00：强制睡觉（若还没睡）；睡觉后当天结束，不再继续消耗剩余分钟。
      if (next.period === 'afterSchool') {
        const slept = sleepToNextDay(next, content);
        if (slept.error === null) {
          next = slept.state;
          events.push(...slept.events);
        }
      }
      break;
    }
    const boundaries = [LUNCH_START_CLOCK, LUNCH_END_CLOCK, AFTERNOON_START_CLOCK, AFTER_SCHOOL_START_CLOCK, SCHOOL_END_CLOCK, DAY_END_CLOCK]
      .filter((point) => point > clock)
      .sort((a, b) => a - b);
    const boundary = boundaries[0] ?? DAY_END_CLOCK;
    const target = Math.min(clock + remaining, boundary);
    next = { ...next, clockMinutes: target };
    remaining -= target - clock;
    if (target !== boundary) continue;

    if (boundary === LUNCH_START_CLOCK) {
      next = settleLunchAtNoon(next);
    } else if (boundary === LUNCH_END_CLOCK) {
      next = closeLunchAtEvening(next);
    } else if (boundary === AFTERNOON_START_CLOCK) {
      const moved = advancePeriod(next, content, { preserveClock: true });
      if (moved.error !== null) break;
      next = moved.state;
      events.push(...moved.events);
    } else if (boundary === AFTER_SCHOOL_START_CLOCK) {
      const moved = advancePeriod(next, content, { preserveClock: true });
      if (moved.error !== null) break;
      next = moved.state;
      events.push(...moved.events);
    } else if (boundary === SCHOOL_END_CLOCK) {
      // 18:00 正式放学：此时才结算第 3/13/23 天竞选（16:00 只进入课后规则阶段，不提前投票）。
      if (next.period === 'afterSchool') next = runPoliticsTick(next, content);
    } else if (boundary === DAY_END_CLOCK) {
      const slept = sleepToNextDay(next, content);
      if (slept.error !== null) break;
      next = slept.state;
      events.push(...slept.events);
      break;
    }
  }
  next = completeTutorialStep(next, 'first_advance');
  return { state: next, events, error: null };
}

/** 主动睡觉：必须已到课后规则时段且 18:00 后；22:00 由时钟强制调用。 */
export function sleepToNextDay(state: GameState, content: GameContent): RuleResult {
  if (state.finished) return fail(state, '本学期已结束');
  if (state.currentEventId !== null) return fail(state, '请先处理当前事件');
  if (state.period !== 'afterSchool') return fail(state, '现在还没到睡觉时间');
  if (getClockMinutes(state) < SCHOOL_END_CLOCK) return fail(state, '18:00 放学后才可以睡觉');
  return advancePeriod(state, content, { playerSeated: true });
}

// ---------------------------------------------------------------------------
// 条件与效果
// ---------------------------------------------------------------------------

export function evaluateCondition(
  condition: Condition,
  state: GameState,
  content: GameContent,
  ctx: ConditionContext = {},
): boolean {
  switch (condition.type) {
    case 'statAtLeast':
      return state.player[condition.stat] >= condition.value;
    case 'statAtMost':
      return state.player[condition.stat] <= condition.value;
    case 'npcAffinityAtLeast': {
      const npc = ctx.npcId === undefined ? undefined : state.npcs.find((item) => item.id === ctx.npcId);
      return npc !== undefined && npc.affinity >= condition.value;
    }
    case 'npcTrustAtLeast': {
      const npc = ctx.npcId === undefined ? undefined : state.npcs.find((item) => item.id === ctx.npcId);
      return npc !== undefined && npc.trust >= condition.value;
    }
    case 'flagEquals':
      return state.flags[condition.key] === condition.value;
    case 'flagAtLeast': {
      const value = state.flags[condition.key];
      return typeof value === 'number' && value >= condition.value;
    }
    case 'supportersAtLeast':
      return getPowerSummary(state, content).supporterCount >= condition.value;
    case 'actionPointsAtLeast':
      return state.actionPoints >= condition.value;
    case 'reputationAtLeast':
      return state.reputation[condition.key] >= condition.value;
    case 'reputationAtMost':
      return state.reputation[condition.key] <= condition.value;
    case 'questStatus': {
      const record = getQuestRecord(state, condition.questId);
      return record?.status === condition.status;
    }
    case 'all':
      return condition.conditions.every((item) => evaluateCondition(item, state, content, ctx));
    case 'any':
      return condition.conditions.some((item) => evaluateCondition(item, state, content, ctx));
    case 'not':
      return !evaluateCondition(condition.condition, state, content, ctx);
  }
}

function resolveEffectTargets(
  target: NpcEffectTarget,
  state: GameState,
  ctx: ConditionContext,
): string[] {
  if (target === 'target') return ctx.npcId === undefined ? [] : [ctx.npcId];
  if (target === 'all') return state.npcs.map((npc) => npc.id);
  return [target];
}

/** 应用一组效果（不修改入参）。target 仅在对话上下文有效。 */
export function applyEffects(
  state: GameState,
  effects: Effect[],
  ctx: ConditionContext = {},
): GameState {
  const player = { ...state.player };
  const npcs = state.npcs.map((npc) => ({ ...npc }));
  const flags = { ...state.flags };
  const reputation = { ...state.reputation };
  const moods = { ...state.social.moods };

  for (const effect of effects) {
    switch (effect.type) {
      case 'stat': {
        player[effect.stat] = clampStat(player[effect.stat] + effect.delta);
        break;
      }
      case 'affinity':
      case 'trust':
      case 'respect': {
        for (const id of resolveEffectTargets(effect.npcId, state, ctx)) {
          const npc = npcs.find((item) => item.id === id);
          if (npc === undefined) continue;
          if (effect.type === 'affinity') npc.affinity = clampStat(npc.affinity + effect.delta);
          else if (effect.type === 'trust') npc.trust = clampStat(npc.trust + effect.delta);
          else npc.respect = clampStat(npc.respect + effect.delta);
        }
        break;
      }
      case 'reputation': {
        reputation[effect.key] = clampStat(reputation[effect.key] + effect.delta);
        break;
      }
      case 'mood': {
        for (const id of resolveEffectTargets(effect.npcId, state, ctx)) {
          if (!state.npcs.some((npc) => npc.id === id)) continue;
          moods[id] = clampStat((moods[id] ?? 60) + effect.delta);
        }
        break;
      }
      case 'setFlag': {
        flags[effect.key] = effect.value;
        break;
      }
      case 'addFlag': {
        const current = flags[effect.key];
        flags[effect.key] = (typeof current === 'number' ? current : 0) + effect.delta;
        break;
      }
    }
  }

  return {
    ...state,
    player,
    npcs,
    flags,
    reputation,
    social: { ...state.social, moods },
  };
}

/** 供 UI/报告使用的当前属性标签。 */
export function statLabel(stat: StatKey): string {
  return { energy: '精力', knowledge: '学业', influence: '影响力' }[stat];
}
