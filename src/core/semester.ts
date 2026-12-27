/**
 * Stage 10：学期评价与行为证据（纯函数）。
 *
 * ChatGPT 的实施前回答（docs/GPT_STAGE10_IMPLEMENTATION_QA_2026-12-27.md）：
 * - 目标只用于评价封顶，不用于实际计数封顶；
 * - 学习/关系互动有每日去重；履职/服务/委托从实际结算处写入；
 * - 班级支持优先用本学期竞选得票率，未参选时才用班级支持证据；
 * - 学期评价是行为总结，不是单纯属性排行榜。
 */
import { clampValue } from './defaults';
import { SEMESTER_LENGTH_DAYS, type GameState, type SemesterCounts, type SemesterEvaluation, type SemesterArchive, type Period } from './types';

export type SemesterEvidenceType = 'learning' | 'duty' | 'service' | 'relationship' | 'quest' | 'support';

export const SEMESTER_COUNT_TARGETS: Readonly<Record<keyof SemesterCounts, number>> = {
  learningActivities: 4,
  dutiesCompleted: 3,
  classServices: 3,
  relationshipInteractions: 4,
  questsCompleted: 5,
  attendancePoints: 20,
  attendanceDays: 20,
  classSupportPoints: 100,
};

export const SEMESTER_DAYS = SEMESTER_LENGTH_DAYS;

/** 学期证据的每日去重标记；继续下一学期时会清掉 `sem:` 前缀，避免旧学期标记影响新学期。 */
export const SEMESTER_FLAG_PREFIX = 'sem:';

function roundScore(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

function countNorm(value: number, target: number): number {
  if (target <= 0) return 0;
  return clampValue((value / target) * 100, 0, 100);
}

/** 本学期包含的竞选（用于班级支持分与“班级影响力之星”证据）。 */
function electionInSemester(state: GameState): { declared: boolean; playerVotes: number; rivalVotes: number } | null {
  const election = state.politics.lastElection;
  if (election === null) return null;
  if (election.day < state.semester.startDay || election.day > state.semester.endDay) return null;
  return { declared: election.declared, playerVotes: election.playerVotes, rivalVotes: election.rivalVotes };
}

/**
 * 班级支持分：有本学期竞选且玩家参选时用得票率；否则用班级支持行动证据；
 * 都没有时按“未参与”给中性 50，而不是直接判失败（ChatGPT 的明确要求）。
 */
export function effectiveClassSupportPoints(state: GameState): number {
  const election = electionInSemester(state);
  if (election !== null && election.declared) {
    const total = election.playerVotes + election.rivalVotes;
    if (total > 0) return roundScore((100 * election.playerVotes) / total);
  }
  if (state.semester.counts.classSupportPoints > 0) {
    return roundScore(state.semester.counts.classSupportPoints);
  }
  return 50;
}

function hasCivicParticipation(state: GameState): boolean {
  const election = electionInSemester(state);
  if (election !== null && election.declared) return true;
  if (state.politics.declared || state.politics.campaign.speeches > 0) return true;
  if (state.politics.holder === 'player') return true;
  if (state.council.lastProposal !== null) return true;
  return false;
}

function titleCandidates(
  state: GameState,
  dimensions: SemesterEvaluation['dimensions'],
): Array<{ title: string; dimension: number; order: number }> {
  const counts = state.semester.counts;
  const candidates: Array<{ title: string; dimension: number; order: number }> = [];
  if (dimensions.academic >= 85 && counts.learningActivities >= 4) {
    candidates.push({ title: '勤学成长之星', dimension: dimensions.academic, order: 1 });
  }
  if (dimensions.influence >= 85 && hasCivicParticipation(state)) {
    candidates.push({ title: '班级影响力之星', dimension: dimensions.influence, order: 2 });
  }
  if (dimensions.responsibility >= 85 && counts.dutiesCompleted + counts.classServices >= 3) {
    candidates.push({ title: '责任担当之星', dimension: dimensions.responsibility, order: 3 });
  }
  const helpingEvidence = counts.classServices + counts.questsCompleted;
  if (dimensions.empathy >= 85 && helpingEvidence >= 3) {
    candidates.push({ title: '温暖同伴之星', dimension: dimensions.empathy, order: 4 });
  }
  // 主称号：全面成长优先；否则按最高维度，用固定 order 打破平局。
  candidates.sort((a, b) => b.dimension - a.dimension || a.order - b.order);
  return candidates;
}

/**
 * 纯函数：根据当前 state 生成学期评价，不修改存档，也不归档。
 */
export function evaluateSemester(state: GameState): SemesterEvaluation {
  const counts = state.semester.counts;
  const supportPoints = effectiveClassSupportPoints(state);

  const academic = roundScore(0.7 * clampValue(state.player.knowledge, 0, 100) + 0.3 * countNorm(counts.learningActivities, 4));
  const influence = roundScore(0.6 * clampValue(state.player.influence, 0, 100) + 0.4 * clampValue(supportPoints, 0, 100));
  const responsibility = roundScore(
    0.5 * clampValue(state.reputation.leadership, 0, 100) +
      0.3 * countNorm(counts.dutiesCompleted, 3) +
      0.2 * countNorm(counts.classServices, 3),
  );
  const reliability = roundScore(
    0.65 * clampValue(state.reputation.reliability, 0, 100) + 0.35 * countNorm(counts.questsCompleted, 5),
  );
  const empathy = roundScore(
    0.6 * clampValue(state.reputation.empathy, 0, 100) + 0.4 * countNorm(counts.relationshipInteractions, 4),
  );
  const discipline = roundScore(
    0.7 * clampValue(state.school.discipline, 0, 100) + 0.3 * countNorm(counts.attendancePoints, 20),
  );

  const dimensions: SemesterEvaluation['dimensions'] = {
    academic,
    influence,
    responsibility,
    reliability,
    empathy,
    discipline,
  };
  const score = roundScore(
    0.15 * academic +
      0.2 * influence +
      0.2 * responsibility +
      0.15 * reliability +
      0.15 * empathy +
      0.15 * discipline,
  );
  const grade: SemesterEvaluation['grade'] =
    score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : 'D';

  const candidates = titleCandidates(state, dimensions);
  const allGrowth = score >= 80 && Object.values(dimensions).every((value) => value >= 70);
  let titles: string[] = [];
  if (allGrowth) {
    titles = ['全面成长之星', ...candidates.filter((c) => c.title !== '全面成长之星').slice(0, 2).map((c) => c.title)];
  } else if (candidates.length > 0) {
    titles = candidates.slice(0, 3).map((c) => c.title);
  } else {
    titles = ['稳步成长'];
  }

  const election = electionInSemester(state);
  const supportLabel =
    election !== null && election.declared
      ? '竞选得票'
      : counts.classSupportPoints > 0
        ? '班级支持行动'
        : '未参与（按中性计）';
  const failed = state.quests.filter((quest) => quest.status === 'failed').length;
  const evidence = [
    `学业：学业值 ${state.player.knowledge} · 学习活动 ${counts.learningActivities} 次（目标 4）`,
    `影响力：影响力 ${state.player.influence} · 班级支持 ${supportPoints}（${supportLabel}）`,
    `责任担当：担当 ${state.reputation.leadership} · 履职 ${counts.dutiesCompleted} 次（目标 3） · 班级服务 ${counts.classServices} 次（目标 3）`,
    `诚实守信：守信 ${state.reputation.reliability} · 完成委托 ${counts.questsCompleted} 次（目标 5） · 失约 ${failed} 次`,
    `友善互助：体谅 ${state.reputation.empathy} · 有效关系互动 ${counts.relationshipInteractions} 次（目标 4）`,
    `课堂纪律：纪律 ${state.school.discipline} · 出勤积分 ${Number.isInteger(counts.attendancePoints) ? counts.attendancePoints : counts.attendancePoints.toFixed(1)}/20 · 记录 ${counts.attendanceDays} 天`,
  ];

  return {
    score,
    grade,
    dimensions,
    titles,
    evidence,
    evaluatedAtDay: state.day,
  };
}

/** 由评价生成一句正向、具体的班主任评语（不修改存档）。 */
export function semesterComment(evaluation: SemesterEvaluation): string {
  const labels: Array<[keyof SemesterEvaluation['dimensions'], string]> = [
    ['academic', '学习'],
    ['influence', '班级影响'],
    ['responsibility', '担当'],
    ['reliability', '守信'],
    ['empathy', '友善互助'],
    ['discipline', '课堂纪律'],
  ];
  const sorted = [...labels].sort((a, b) => evaluation.dimensions[b[0]] - evaluation.dimensions[a[0]]);
  const top = sorted[0]!;
  const low = sorted.filter(([key]) => evaluation.dimensions[key] < 60);
  const parts: string[] = [
    `这学期你在「${top[1]}」方面表现最突出（${evaluation.dimensions[top[0]]} 分），老师都看在眼里。`,
  ];
  if (evaluation.titles.length > 0 && evaluation.titles[0] !== '稳步成长') {
    parts.push(`你获得了「${evaluation.titles[0]}」的学期称号。`);
  }
  if (low.length > 0) {
    const tips: Record<keyof SemesterEvaluation['dimensions'], string> = {
      academic: '多参加图书馆自习和课堂发言',
      influence: '试着参与班级提案或竞选，让大家听见你的想法',
      responsibility: '主动做一次班委履职或班级服务',
      reliability: '答应同学的事记下来，按时完成',
      empathy: '多帮同学解决一件小事，听听他们的想法',
      discipline: '按时到班、上课记得先坐好',
    };
    parts.push(`下学期可以试试：${low.slice(0, 2).map(([key]) => tips[key]).join('；')}。`);
  } else {
    parts.push('各项表现都在稳步成长，下学期继续保持这份认真。');
  }
  return parts.join('');
}

/** 把当前学期快照归档；评价必须是已生成的；归档本身是纯函数。 */
export function createSemesterArchive(
  state: GameState,
  evaluation: SemesterEvaluation,
  counts: SemesterCounts = state.semester.counts,
): SemesterArchive {
  return {
    index: state.semester.index,
    startDay: state.semester.startDay,
    endDay: state.semester.endDay,
    evaluation,
    counts: { ...counts },
  };
}

/** 供迁移/校验使用：当前是否到达学期结算日。 */
export function shouldEvaluateSemester(state: GameState): boolean {
  return (
    state.semester.status === 'active' &&
    state.period === 'afterSchool' &&
    state.day >= state.semester.endDay
  );
}

/**
 * 由实际游戏动作结算处调用：记录一条学期行为证据。
 * 学习活动每校日最多 1 次；关系互动每 NPC 每校日最多 1 次、全班每校日最多 3 次；
 * 其他计数由各自的结算函数控制。UI 不应直接调用这个函数。
 */
export function recordSemesterEvidence(
  state: GameState,
  type: SemesterEvidenceType,
  amount = 1,
  sourceId?: string,
): GameState {
  if (state.semester.status !== 'active') return state;
  const flags = { ...state.flags };
  const prefix = `${SEMESTER_FLAG_PREFIX}ev:${state.semester.index}:${state.day}`;
  let dedup = false;
  if (type === 'learning') {
    const key = `${prefix}:learning`;
    if (flags[key] === true) return state;
    flags[key] = true;
    dedup = true;
  } else if (type === 'relationship') {
    const key = `${prefix}:rel:${sourceId ?? 'general'}`;
    if (flags[key] === true) return state;
    const totalKey = `${prefix}:reltotal`;
    const total = typeof flags[totalKey] === 'number' ? flags[totalKey] : 0;
    if (total >= 3) return state;
    flags[key] = true;
    flags[totalKey] = total + 1;
    dedup = true;
  } else if ((type === 'quest' || type === 'duty') && sourceId !== undefined) {
    const key = `${prefix}:${type}:${sourceId}`;
    if (flags[key] === true) return state;
    flags[key] = true;
    dedup = true;
  }
  if (!dedup && amount === 0) return state;
  const counts: SemesterCounts = { ...state.semester.counts };
  switch (type) {
    case 'learning':
      counts.learningActivities += amount;
      break;
    case 'duty':
      counts.dutiesCompleted += amount;
      break;
    case 'service':
      counts.classServices += amount;
      break;
    case 'relationship':
      counts.relationshipInteractions += amount;
      break;
    case 'quest':
      counts.questsCompleted += amount;
      break;
    case 'support':
      counts.classSupportPoints += amount;
      break;
  }
  return {
    ...state,
    flags,
    semester: { ...state.semester, counts },
  };
}

/** 出勤证据：每校日最多一次，上午结算时写入；present=1、late=0.5、absent=0。 */
export function recordSemesterAttendance(state: GameState, status: 'present' | 'late' | 'absent'): GameState {
  if (state.semester.status !== 'active') return state;
  const key = `${SEMESTER_FLAG_PREFIX}att:${state.semester.index}:${state.day}`;
  if (state.flags[key] === true) return state;
  const points = status === 'present' ? 1 : status === 'late' ? 0.5 : 0;
  return {
    ...state,
    flags: { ...state.flags, [key]: true },
    semester: {
      ...state.semester,
      counts: {
        ...state.semester.counts,
        attendancePoints: state.semester.counts.attendancePoints + points,
        attendanceDays: state.semester.counts.attendanceDays + 1,
      },
    },
  };
}

/** 供测试/UI：学期内已记录的失败委托数量。 */
export function semesterFailedQuestCount(state: GameState): number {
  return state.quests.filter((quest) => quest.status === 'failed').length;
}

/** 显示用：某个时段的短标签（避免引入 UI 依赖）。 */
export function periodShortLabel(period: Period): string {
  return period === 'morning' ? '上午' : period === 'afternoon' ? '下午' : '放学后';
}
