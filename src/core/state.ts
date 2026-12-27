/**
 * 游戏状态的结构校验与内容兼容处理（纯 TypeScript）。
 * 规则在 engine.ts / social.ts / politics.ts / quests.ts / debate.ts。
 */
import {
  SOCIAL_CHRONICLE_LIMIT,
  defaultCouncil,
  defaultMinigames,
  defaultMoodForStyle,
  defaultMoods,
  defaultPolitics,
  defaultReputation,
  defaultSchool,
  defaultSemester,
  defaultTieWarmth,
  defaultTies,
} from './defaults';
import { buildPlansForPeriod, tieKey } from './social';
import { completedTutorial } from './tutorial';
import {
  CURRENT_SCHEMA_VERSION,
  type FlagValue,
  type GameContent,
  type GameState,
  type CouncilState,
  type MandateState,
  type NpcPlan,
  type NpcState,
  type Period,
  type PoliticsState,
  type QuestRecord,
  type SchoolState,
  type SemesterState,
  type LunchState,
  type SocialState,
  type TutorialState,
} from './types';
import { PERIODS, SEMESTER_LENGTH_DAYS } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isStatValue(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 100;
}

function isIntAtLeast(value: unknown, min: number): value is number {
  return isFiniteNumber(value) && Number.isInteger(value) && value >= min;
}

function isPeriodValue(value: unknown): value is Period {
  return typeof value === 'string' && (PERIODS as readonly string[]).includes(value);
}

function isFlagValue(value: unknown): value is FlagValue {
  return (
    typeof value === 'boolean' ||
    typeof value === 'string' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function isNpcState(value: unknown): value is NpcState {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    isStatValue(value.affinity) &&
    isStatValue(value.trust) &&
    isStatValue(value.clout) &&
    isStatValue(value.respect)
  );
}

const MEMORY_KINDS = ['helped', 'studied', 'supported', 'promise-kept', 'promise-broken', 'helped-class', 'impressed', 'offended', 'betrayed', 'invitation-declined', 'shared-meal'];
const ACTIVITIES = ['class', 'study', 'campaign', 'social', 'duty', 'breather', 'rest'];
const CHRONICLE_KINDS = ['interaction', 'player', 'politics', 'quest'];

function isSocialState(value: unknown): value is SocialState {
  if (!isRecord(value)) return false;
  if (!isRecord(value.moods) || !Object.values(value.moods).every(isStatValue)) return false;
  if (!Array.isArray(value.ties)) return false;
  for (const tie of value.ties) {
    if (!isRecord(tie) || typeof tie.a !== 'string' || typeof tie.b !== 'string' || !isStatValue(tie.warmth)) return false;
  }
  if (!Array.isArray(value.memories)) return false;
  for (const memory of value.memories) {
    if (
      !isRecord(memory) ||
      typeof memory.id !== 'string' ||
      typeof memory.npcId !== 'string' ||
      typeof memory.kind !== 'string' ||
      !MEMORY_KINDS.includes(memory.kind) ||
      !isFiniteNumber(memory.valence) ||
      memory.valence < -2 ||
      memory.valence > 2 ||
      !isIntAtLeast(memory.day, 1) ||
      !isPeriodValue(memory.period) ||
      typeof memory.summary !== 'string'
    ) {
      return false;
    }
  }
  if (!Array.isArray(value.plans)) return false;
  for (const plan of value.plans) {
    if (
      !isRecord(plan) ||
      typeof plan.npcId !== 'string' ||
      !isIntAtLeast(plan.day, 1) ||
      !isPeriodValue(plan.period) ||
      typeof plan.locationId !== 'string' ||
      typeof plan.activity !== 'string' ||
      !ACTIVITIES.includes(plan.activity) ||
      typeof plan.reason !== 'string'
    ) {
      return false;
    }
  }
  if (!Array.isArray(value.invitations)) return false;
  for (const invitation of value.invitations) {
    if (
      !isRecord(invitation) ||
      typeof invitation.id !== 'string' ||
      typeof invitation.npcId !== 'string' ||
      typeof invitation.locationId !== 'string' ||
      !isIntAtLeast(invitation.createdDay, 1) ||
      !isIntAtLeast(invitation.expiresDay, 1) ||
      !['pending', 'accepted', 'snoozed', 'declined', 'completed', 'expired'].includes(String(invitation.status))
    ) {
      return false;
    }
  }
  if (!Array.isArray(value.chronicle)) return false;
  for (const entry of value.chronicle) {
    if (
      !isRecord(entry) ||
      !isIntAtLeast(entry.day, 1) ||
      !isPeriodValue(entry.period) ||
      typeof entry.kind !== 'string' ||
      !CHRONICLE_KINDS.includes(entry.kind) ||
      typeof entry.text !== 'string'
    ) {
      return false;
    }
  }
  return true;
}

function isMandate(value: unknown): value is MandateState {
  return (
    isRecord(value) &&
    (value.platform === 'study' || value.platform === 'unity' || value.platform === 'service') &&
    isIntAtLeast(value.progress, 0) &&
    isIntAtLeast(value.target, 1) &&
    typeof value.completed === 'boolean'
  );
}

function isPoliticsState(value: unknown): value is PoliticsState {
  if (!isRecord(value)) return false;
  if (!isIntAtLeast(value.term, 1) || (value.phase !== 'campaign' && value.phase !== 'term')) return false;
  if (!isIntAtLeast(value.electionDay, 1) || typeof value.declared !== 'boolean') return false;
  if (value.platform !== null && value.platform !== 'study' && value.platform !== 'unity' && value.platform !== 'service') return false;
  if (!isRecord(value.campaign)) return false;
  if (!isIntAtLeast(value.campaign.speeches, 0) || !isIntAtLeast(value.campaign.rivalActions, 0)) return false;
  if (!isIntAtLeast(value.campaign.smearSuccess, 0) || typeof value.campaign.smearBackfired !== 'boolean') return false;
  if (value.campaign.opponentActions !== undefined && !Array.isArray(value.campaign.opponentActions)) return false;
  if (value.campaignPromises !== undefined && !Array.isArray(value.campaignPromises)) return false;
  if (!isRecord(value.pledges) || !Object.values(value.pledges).every((item) => isIntAtLeast(item, 1))) return false;
  if (value.lastElection !== null && !isRecord(value.lastElection)) return false;
  if (value.holder !== null && value.holder !== 'player' && value.holder !== 'npc-b') return false;
  if (value.termStartDay !== null && !isIntAtLeast(value.termStartDay, 1)) return false;
  if (!isStatValue(value.approval)) return false;
  if (value.mandate !== null && !isMandate(value.mandate)) return false;
  return true;
}

function isQuestRecord(value: unknown): value is QuestRecord {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    (value.status === 'active' || value.status === 'completed' || value.status === 'failed') &&
    isIntAtLeast(value.progress, 0) &&
    isIntAtLeast(value.acceptedDay, 1) &&
    isIntAtLeast(value.dueDay, 1) &&
    (value.completedDay === undefined || isIntAtLeast(value.completedDay, 1))
  );
}

function isDebateRecord(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const grades = ['S', 'A', 'B', 'C'];
  return (
    isIntAtLeast(value.plays, 0) &&
    isIntAtLeast(value.bestScore, 0) &&
    (value.bestGrade === null || (typeof value.bestGrade === 'string' && grades.includes(value.bestGrade))) &&
    (value.lastGrade === null || (typeof value.lastGrade === 'string' && grades.includes(value.lastGrade))) &&
    (value.lastDay === null || isIntAtLeast(value.lastDay, 1))
  );
}

function isMinigames(value: unknown): boolean {
  return isRecord(value) && isDebateRecord(value.debate) && isDebateRecord(value.shoot);
}

function isCouncilState(value: unknown): value is CouncilState {
  if (!isRecord(value)) return false;
  const roles = ['study', 'discipline', 'labor'];
  const holders = value.holders;
  if (!isRecord(holders) || !roles.every((role) => holders[role] === null || typeof holders[role] === 'string')) return false;
  if (value.playerRole !== null && value.playerRole !== 'study' && value.playerRole !== 'discipline' && value.playerRole !== 'labor') return false;
  if (!isRecord(value.appointedDay) || !isRecord(value.dutyProgress) || !isRecord(value.dutyCompleted)) return false;
  if (!Object.values(value.appointedDay).every((v) => isIntAtLeast(v, 1))) return false;
  if (!Object.values(value.dutyProgress).every((v) => isIntAtLeast(v, 0))) return false;
  if (!Object.values(value.dutyCompleted).every((v) => typeof v === 'boolean')) return false;
  if (!isIntAtLeast(value.dutyTarget, 1)) return false;
  if (value.lastProposal !== null && !isRecord(value.lastProposal)) return false;
  if (value.lastRecall !== null && !isRecord(value.lastRecall)) return false;
  if (!Array.isArray(value.policies) || !value.policies.every((p) => p === 'study-sprint' || p === 'fair-duty' || p === 'sports-festival')) return false;
  if (value.compromisedPolicies !== undefined && (!Array.isArray(value.compromisedPolicies) || !value.compromisedPolicies.every((p: unknown) => p === 'study-sprint' || p === 'fair-duty' || p === 'sports-festival'))) return false;
  if (value.recallUsedTerm !== null && !isIntAtLeast(value.recallUsedTerm, 1)) return false;
  if (value.autoRecallTerm !== null && !isIntAtLeast(value.autoRecallTerm, 1)) return false;
  return true;
}

function isSchoolState(value: unknown): value is SchoolState {
  if (!isRecord(value) || !Array.isArray(value.attendance) || !Array.isArray(value.teacherNotes)) return false;
  for (const rec of value.attendance) {
    if (!isRecord(rec) || !isIntAtLeast(rec.day, 1) || !['present', 'late', 'absent'].includes(String(rec.status)) || typeof rec.note !== 'string') return false;
  }
  return (
    isStatValue(value.discipline) &&
    value.teacherNotes.every((note) => typeof note === 'string') &&
    (value.checkedInDay === null || isIntAtLeast(value.checkedInDay, 1)) &&
    (value.startedInClassroomDay === null || isIntAtLeast(value.startedInClassroomDay, 1)) &&
    (value.lateDay === null || isIntAtLeast(value.lateDay, 1)) &&
    (value.lunch === undefined || (isRecord(value.lunch) && isIntAtLeast(value.lunch.day, 1) && ['available', 'eaten', 'skipped', 'packed_lunch'].includes(String(value.lunch.status)) && (value.lunch.location === null || typeof value.lunch.location === 'string') && typeof value.lunch.interactionDone === 'boolean' && (value.lunch.baseRecovered === undefined || typeof value.lunch.baseRecovered === 'boolean')))
  );
}

function isReputation(value: unknown): boolean {
  return (
    isRecord(value) &&
    isStatValue(value.reliability) &&
    isStatValue(value.leadership) &&
    isStatValue(value.empathy)
  );
}

function isNonNegativeNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0;
}

function isSemesterCounts(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const keys = [
    'learningActivities',
    'dutiesCompleted',
    'classServices',
    'relationshipInteractions',
    'questsCompleted',
    'attendancePoints',
    'attendanceDays',
    'classSupportPoints',
  ];
  return keys.every((key) => isNonNegativeNumber(value[key]));
}

const SEMESTER_GRADES = ['S', 'A', 'B', 'C', 'D'];
const SEMESTER_DIMENSIONS = ['academic', 'influence', 'responsibility', 'reliability', 'empathy', 'discipline'];

function isSemesterEvaluation(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!isNonNegativeNumber(value.score) || value.score > 100) return false;
  if (typeof value.grade !== 'string' || !SEMESTER_GRADES.includes(value.grade)) return false;
  if (!isRecord(value.dimensions)) return false;
  const dims = value.dimensions;
  if (!SEMESTER_DIMENSIONS.every((key) => {
    const score = dims[key];
    return isNonNegativeNumber(score) && score <= 100;
  })) return false;
  if (!Array.isArray(value.titles) || !value.titles.every((item) => typeof item === 'string')) return false;
  if (!Array.isArray(value.evidence) || !value.evidence.every((item) => typeof item === 'string')) return false;
  if (!isIntAtLeast(value.evaluatedAtDay, 1)) return false;
  return true;
}

function isSemesterArchive(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isIntAtLeast(value.index, 1) &&
    isIntAtLeast(value.startDay, 1) &&
    isIntAtLeast(value.endDay, 1) &&
    isIntAtLeast(value.startDay, 1) &&
    (value.endDay as number) >= (value.startDay as number) &&
    isSemesterCounts(value.counts) &&
    isSemesterEvaluation(value.evaluation)
  );
}

function isSemesterState(value: unknown): value is SemesterState {
  if (!isRecord(value)) return false;
  if (!isIntAtLeast(value.index, 1) || !isIntAtLeast(value.startDay, 1) || !isIntAtLeast(value.endDay, 1)) return false;
  if (value.endDay < value.startDay) return false;
  if (value.status !== 'active' && value.status !== 'evaluating' && value.status !== 'completed') return false;
  if (!Number.isInteger(value.daysCompleted) || (value.daysCompleted as number) < 0 || (value.daysCompleted as number) > SEMESTER_LENGTH_DAYS) return false;
  if (!isSemesterCounts(value.counts)) return false;
  if (value.evaluation !== null && !isSemesterEvaluation(value.evaluation)) return false;
  if (!Array.isArray(value.history) || !value.history.every(isSemesterArchive)) return false;
  return true;
}

function isTutorialState(value: unknown): value is TutorialState {
  if (!isRecord(value)) return false;
  if (!['not_started', 'active', 'completed', 'skipped'].includes(String(value.status))) return false;
  if (value.step !== null && typeof value.step !== 'string') return false;
  if (!Array.isArray(value.completedSteps) || !value.completedSteps.every((item) => typeof item === 'string')) return false;
  if (!Array.isArray(value.seenTopics) || !value.seenTopics.every((item) => typeof item === 'string')) return false;
  if (typeof value.enabled !== 'boolean') return false;
  if (value.lastPromptDay !== null && !isIntAtLeast(value.lastPromptDay, 1)) return false;
  return true;
}

/** 运行期结构校验：磁盘/导入数据在进入游戏前必须通过此检查。 */
export function isValidGameState(value: unknown): value is GameState {
  if (!isRecord(value)) return false;

  if (value.schemaVersion !== CURRENT_SCHEMA_VERSION) return false;
  if (!isFiniteNumber(value.day) || !Number.isInteger(value.day) || value.day < 1) return false;
  if (!isPeriodValue(value.period)) return false;
  if (value.clockMinutes !== undefined && (!isFiniteNumber(value.clockMinutes) || !Number.isInteger(value.clockMinutes) || value.clockMinutes < 0 || value.clockMinutes > 1400)) return false;
  if (typeof value.locationId !== 'string' || value.locationId.length === 0) return false;
  if (!isFiniteNumber(value.actionPoints) || !Number.isInteger(value.actionPoints) || value.actionPoints < 0) {
    return false;
  }
  if (typeof value.finished !== 'boolean') return false;

  if (!isRecord(value.player)) return false;
  const player = value.player;
  if (typeof player.name !== 'string') return false;
  if (!isStatValue(player.energy) || !isStatValue(player.knowledge) || !isStatValue(player.influence)) {
    return false;
  }

  if (!Array.isArray(value.npcs) || value.npcs.length === 0) return false;
  if (!value.npcs.every(isNpcState)) return false;
  const npcIds = value.npcs.map((npc) => npc.id);
  if (new Set(npcIds).size !== npcIds.length) return false;

  if (value.currentEventId !== null) {
    if (typeof value.currentEventId !== 'string' || value.currentEventId.length === 0) return false;
  }

  if (!Array.isArray(value.eventsSeen) || !value.eventsSeen.every((item) => typeof item === 'string')) {
    return false;
  }
  if (!Array.isArray(value.actedThisPeriod) || !value.actedThisPeriod.every((item) => typeof item === 'string')) {
    return false;
  }

  if (!isRecord(value.flags)) return false;
  if (!Object.values(value.flags).every(isFlagValue)) return false;

  if (!isReputation(value.reputation)) return false;
  if (!isSocialState(value.social)) return false;
  if (!isPoliticsState(value.politics)) return false;
  if (!Array.isArray(value.quests) || !value.quests.every(isQuestRecord)) return false;
  if (!isMinigames(value.minigames)) return false;
  if (!isCouncilState(value.council)) return false;
  if (!isSchoolState(value.school)) return false;
  if (!isSemesterState(value.semester)) return false;
  if (!isTutorialState(value.tutorial)) return false;

  return true;
}

function normalizePolitics(raw: Partial<PoliticsState> | undefined): PoliticsState {
  const base = defaultPolitics();
  if (raw === undefined) return base;
  const campaign = raw.campaign ?? base.campaign;
  return {
    ...base,
    ...raw,
    campaign: { ...base.campaign, ...campaign },
    opponentAgenda: raw.opponentAgenda ?? null,
    pledges: { ...(raw.pledges ?? {}) },
    lastElection: raw.lastElection ?? null,
    mandate: raw.mandate ?? null,
  };
}

/**
 * 内容版本兼容：补齐新增 NPC/扩展字段、规范化社会/政治数据、重建当前时段计划。
 * 不删除未知 NPC；未知委托 id 的记录过滤掉。
 */
export function reconcileState(state: GameState, content: GameContent): GameState {
  const npcs: NpcState[] = state.npcs.map((npc) => ({ ...npc, respect: isStatValue(npc.respect) ? npc.respect : 50 }));
  for (const def of Object.values(content.npcs)) {
    if (!npcs.some((npc) => npc.id === def.id)) {
      npcs.push({
        id: def.id,
        name: def.name,
        affinity: def.initial.affinity,
        trust: def.initial.trust,
        clout: def.initial.clout,
        respect: def.initial.respect ?? 50,
      });
    }
  }
  const knownIds = new Set(Object.keys(content.npcs));
  const npcIds = npcs.filter((npc) => knownIds.has(npc.id)).map((npc) => npc.id);

  const locationId = state.locationId in content.locations ? state.locationId : content.config.startLocationId;
  const currentEventId =
    state.currentEventId !== null && content.events.some((event) => event.id === state.currentEventId)
      ? state.currentEventId
      : null;
  const maxActionPoints = content.config.actionPoints[state.period] ?? 0;

  // --- reputation ---
  const rawRep = (state as Partial<GameState>).reputation;
  const reputation = {
    ...defaultReputation(),
    ...(isRecord(rawRep) ? rawRep : {}),
  };
  for (const key of ['reliability', 'leadership', 'empathy'] as const) {
    if (!isStatValue(reputation[key])) reputation[key] = defaultReputation()[key];
  }

  // --- social ---
  const rawSocial = (state as Partial<GameState>).social;
  const moods: Record<string, number> = {};
  for (const id of npcIds) {
    const raw = rawSocial?.moods?.[id];
    const style = content.npcs[id]?.style ?? 'scholar';
    moods[id] = isStatValue(raw) ? raw : defaultMoodForStyle(style);
  }
  const ties = defaultTies(npcIds);
  for (const rawTie of rawSocial?.ties ?? []) {
    if (!isRecord(rawTie) || typeof rawTie.a !== 'string' || typeof rawTie.b !== 'string' || !isStatValue(rawTie.warmth)) continue;
    if (!npcIds.includes(rawTie.a) || !npcIds.includes(rawTie.b) || rawTie.a === rawTie.b) continue;
    const key = tieKey(rawTie.a, rawTie.b);
    const hit = ties.find((tie) => `${tie.a}|${tie.b}` === key);
    if (hit !== undefined) hit.warmth = rawTie.warmth;
  }
  const memories = (rawSocial?.memories ?? []).filter(
    (memory) => isRecord(memory) && typeof memory.npcId === 'string' && npcIds.includes(memory.npcId),
  );
  const chronicle = (rawSocial?.chronicle ?? []).slice(-SOCIAL_CHRONICLE_LIMIT);
  const invitations = (rawSocial?.invitations ?? []).filter((invitation) =>
    isRecord(invitation) &&
    typeof invitation.npcId === 'string' &&
    npcIds.includes(invitation.npcId) &&
    typeof invitation.id === 'string' &&
    typeof invitation.locationId === 'string' &&
    isIntAtLeast(invitation.createdDay, 1) &&
    isIntAtLeast(invitation.expiresDay, 1),
  );
  let social: SocialState = { moods, ties, memories, plans: [], chronicle, invitations };
  const base: GameState = {
    ...state,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    clockMinutes: (() => {
      const raw = (state as Partial<GameState>).clockMinutes;
      if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 1439) return Math.round(raw);
      if (state.period === 'morning') return 450;
      if (state.period === 'afternoon') return 810;
      return 1080;
    })(),
    locationId,
    actionPoints: Math.min(Math.max(0, state.actionPoints), maxActionPoints),
    npcs,
    currentEventId,
    eventsSeen: [...state.eventsSeen],
    actedThisPeriod: [...state.actedThisPeriod],
    flags: { ...state.flags },
    reputation,
    social,
    politics: normalizePolitics((state as Partial<GameState>).politics),
    quests: ((state as Partial<GameState>).quests ?? []).filter(
      (record): record is QuestRecord => isQuestRecord(record) && content.quests.some((quest) => quest.id === record.id),
    ),
    minigames: (() => {
      const raw = (state as Partial<GameState>).minigames;
      const defaults = defaultMinigames();
      if (!isRecord(raw)) return defaults;
      return {
        debate: isRecord(raw.debate) ? { ...defaults.debate, ...raw.debate } : defaults.debate,
        shoot: isRecord(raw.shoot) ? { ...defaults.shoot, ...raw.shoot } : defaults.shoot,
      };
    })(),
    council: (() => {
      const raw = (state as Partial<GameState>).council;
      const baseC = defaultCouncil();
      if (!isRecord(raw)) return baseC;
      return {
        ...baseC,
        ...raw,
        holders: { ...baseC.holders, ...(isRecord(raw.holders) ? raw.holders : {}) },
        appointedDay: isRecord(raw.appointedDay) ? raw.appointedDay : {},
        dutyProgress: isRecord(raw.dutyProgress) ? raw.dutyProgress : {},
        dutyCompleted: isRecord(raw.dutyCompleted) ? raw.dutyCompleted : {},
        policies: Array.isArray(raw.policies) ? raw.policies.filter((p): p is CouncilState['policies'][number] => p === 'study-sprint' || p === 'fair-duty' || p === 'sports-festival') : [],
        compromisedPolicies: Array.isArray(raw.compromisedPolicies) ? raw.compromisedPolicies.filter((p): p is CouncilState['policies'][number] => p === 'study-sprint' || p === 'fair-duty' || p === 'sports-festival') : [],
        lastProposal: raw.lastProposal ?? null,
        lastRecall: raw.lastRecall ?? null,
      } as CouncilState;
    })(),
    semester: (() => {
      const raw = (state as Partial<GameState>).semester;
      if (raw !== undefined && isSemesterState(raw)) {
        return {
          ...raw,
          counts: { ...raw.counts },
          history: raw.history.map((item) => ({
            ...item,
            counts: { ...item.counts },
            evaluation: { ...item.evaluation, dimensions: { ...item.evaluation.dimensions }, titles: [...item.evaluation.titles], evidence: [...item.evaluation.evidence] },
          })),
        };
      }
      return defaultSemester(state.day);
    })(),
    tutorial: (() => {
      const raw = (state as Partial<GameState>).tutorial;
      if (raw !== undefined && isTutorialState(raw)) {
        return {
          ...raw,
          completedSteps: [...raw.completedSteps],
          seenTopics: [...raw.seenTopics],
        };
      }
      return completedTutorial();
    })(),
    school: (() => {
      const raw = (state as Partial<GameState>).school;
      const baseS = defaultSchool(state.day, state.locationId === 'classroom');
      if (!isRecord(raw)) return baseS;
      const lunch = isRecord(raw.lunch)
    ? { ...baseS.lunch!, ...raw.lunch, day: isIntAtLeast(raw.lunch.day, 1) ? raw.lunch.day : state.day, status: (['available', 'eaten', 'skipped', 'packed_lunch'].includes(String(raw.lunch.status)) ? raw.lunch.status : 'available') as LunchState['status'], location: typeof raw.lunch.location === 'string' ? raw.lunch.location : null, interactionDone: raw.lunch.interactionDone === true, baseRecovered: raw.lunch.baseRecovered === true } as SchoolState['lunch']
    : baseS.lunch;
  return { ...baseS, ...raw, attendance: Array.isArray(raw.attendance) ? raw.attendance : [], teacherNotes: Array.isArray(raw.teacherNotes) ? raw.teacherNotes : [], lunch } as SchoolState;
    })(),
  };
  const plans: NpcPlan[] = buildPlansForPeriod(base, content, base.day, base.period);
  social = { ...social, plans };
  return { ...base, social };
}

export function defaultNpcPlans(state: GameState, content: GameContent): NpcPlan[] {
  return buildPlansForPeriod(state, content, state.day, state.period);
}

/** 供 UI 做“不同 NPC 的初始关系温度”展示。 */
export function defaultWarmthFor(a: string, b: string): number {
  return defaultTieWarmth(a, b);
}

export function defaultMoodsFor(npcIds: string[]): Record<string, number> {
  return defaultMoods(npcIds);
}
