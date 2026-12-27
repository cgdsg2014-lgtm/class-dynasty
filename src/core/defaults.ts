/**
 * Stage 7 扩展状态的默认值。纯函数、无内容依赖，方便存档迁移与 reconcile 共用。
 */
import type {
  CouncilState,
  GameState,
  LunchState,
  MinigameState,
  NpcPlan,
  NpcTie,
  Period,
  PoliticsState,
  ReputationState,
  SchoolState,
  SocialState,
  NpcStyle,
  SemesterCounts,
  SemesterState,
} from './types';
import { SEMESTER_LENGTH_DAYS } from './types';

export const SOCIAL_CHRONICLE_LIMIT = 36;

export function clampValue(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function emptySemesterCounts(): SemesterCounts {
  return {
    learningActivities: 0,
    dutiesCompleted: 0,
    classServices: 0,
    relationshipInteractions: 0,
    questsCompleted: 0,
    attendancePoints: 0,
    attendanceDays: 0,
    classSupportPoints: 0,
  };
}

export function defaultSemester(startDay = 1): SemesterState {
  return {
    index: 1,
    status: 'active',
    startDay,
    endDay: startDay + SEMESTER_LENGTH_DAYS - 1,
    daysCompleted: 0,
    counts: emptySemesterCounts(),
    evaluation: null,
    history: [],
  };
}

export function defaultReputation(): ReputationState {
  return { reliability: 50, leadership: 45, empathy: 50 };
}

export function defaultMinigames(): MinigameState {
  return {
    debate: { plays: 0, bestScore: 0, bestGrade: null, lastGrade: null, lastDay: null },
    shoot: { plays: 0, bestScore: 0, bestGrade: null, lastGrade: null, lastDay: null },
  };
}

export function defaultCouncil(): CouncilState {
  return {
    holders: { study: 'npc-a', discipline: 'npc-c', labor: 'npc-b' },
    playerRole: null,
    appointedDay: {},
    dutyProgress: {},
    dutyCompleted: {},
    dutyTarget: 3,
    lastProposal: null,
    lastRecall: null,
    policies: [],
    compromisedPolicies: [],
    recallUsedTerm: null,
    autoRecallTerm: null,
  };
}

export function defaultLunch(day = 1): LunchState {
  return { day, status: 'available', location: null, interactionDone: false, baseRecovered: false };
}

export function defaultSchool(day = 1, startInClassroom = true): SchoolState {
  return {
    attendance: [],
    discipline: 70,
    teacherNotes: [],
    checkedInDay: startInClassroom ? day : null,
    startedInClassroomDay: startInClassroom ? day : null,
    lateDay: null,
    lunch: defaultLunch(day),
  };
}

/** 首次投票日：第 3 天（周三）放学后；之后每 10 天改选一次。 */
export const FIRST_ELECTION_DAY = 3;
export const TERM_LENGTH_DAYS = 10;
export const CAMPAIGN_WINDOW_DAYS = 3;

export function defaultPolitics(): PoliticsState {
  return {
    term: 1,
    phase: 'campaign',
    electionDay: FIRST_ELECTION_DAY,
    declared: false,
    platform: null,
    campaign: { speeches: 0, rivalActions: 0, smearSuccess: 0, smearBackfired: false, opponentActions: [] },
    pledges: {},
    lastElection: null,
    holder: null,
    termStartDay: null,
    approval: 50,
    mandate: null,
    opponentAgenda: null,
    campaignPromises: [],
    campaignIntel: null,
  };
}

export function defaultMoods(npcIds: string[]): Record<string, number> {
  const moods: Record<string, number> = {};
  for (const id of npcIds) moods[id] = 60;
  return moods;
}

export function defaultMoodForStyle(style: NpcStyle): number {
  if (style === 'politician') return 62;
  if (style === 'mediator') return 58;
  return 60;
}

/** 初始关系温度：A-C 较亲近，A-B 尚可，B-C 较淡（由既定描述的最小推导）。 */
export function defaultTieWarmth(a: string, b: string): number {
  const key = [a, b].sort().join('|');
  if (key === 'npc-a|npc-c') return 56;
  if (key === 'npc-a|npc-b') return 48;
  if (key === 'npc-b|npc-c') return 44;
  return 50;
}

export function defaultTies(npcIds: string[]): NpcTie[] {
  const ties: NpcTie[] = [];
  for (let i = 0; i < npcIds.length; i += 1) {
    for (let j = i + 1; j < npcIds.length; j += 1) {
      const a = npcIds[i]!;
      const b = npcIds[j]!;
      ties.push({ a: a < b ? a : b, b: a < b ? b : a, warmth: defaultTieWarmth(a, b) });
    }
  }
  return ties;
}

export function emptySocialState(npcIds: string[]): SocialState {
  return {
    moods: defaultMoods(npcIds),
    ties: defaultTies(npcIds),
    memories: [],
    plans: [],
    chronicle: [],
    invitations: [],
  };
}

/** 旧存档迁移用：仅有 NPC id 列表时的最小扩展状态。 */
export function migratedExtensionState(npcIds: string[]): Pick<
  GameState,
  'reputation' | 'social' | 'politics' | 'quests' | 'minigames' | 'council' | 'school' | 'semester'
> {
  return {
    reputation: defaultReputation(),
    social: {
      moods: defaultMoods(npcIds),
      ties: defaultTies(npcIds),
      memories: [],
      plans: [],
      chronicle: [],
      invitations: [],
    },
    politics: defaultPolitics(),
    quests: [],
    minigames: defaultMinigames(),
    council: defaultCouncil(),
    school: defaultSchool(1, true),
    semester: defaultSemester(1),
  };
}

export function planKey(npcId: string, day: number, period: Period): string {
  return `${npcId}@${day}:${period}`;
}

export function planMatches(plan: NpcPlan, npcId: string, day: number, period: Period): boolean {
  return plan.npcId === npcId && plan.day === day && plan.period === period;
}
