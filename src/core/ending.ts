/**
 * 学年小评 + 六年毕业大评（1.0.3）。
 *
 * 小学六年 = 6 个学年 = 12 个学期（每学期 20 个校日，共 240 个校日）。
 * - 第 1–5 学年结束（第 2/4/6/8/10 学期）：学年小评，继续下一学年。
 * - 第 6 学年结束（第 12 学期）：毕业大评 + 双结局（当过班长 / 没当过班长）。
 * 纯函数：不修改存档；只读取 semester.history / 当前学期 evaluation 与 career flag。
 */
import type { GameState, SemesterCounts, SemesterEvaluation } from './types';

/** 一学年两个学期；六年级共 12 个学期。 */
export const SEMESTERS_PER_YEAR = 2;
export const FINAL_YEAR = 6;
export const FINAL_SEMESTER_INDEX = FINAL_YEAR * SEMESTERS_PER_YEAR;

export type EndingId = 'monitor' | 'classmate';

export interface SemesterScoreSummary {
  index: number;
  score: number;
  grade: SemesterEvaluation['grade'];
  titles: string[];
}

export interface YearScoreSummary {
  year: number;
  score: number;
  grade: SemesterEvaluation['grade'];
}

export interface YearReport {
  year: number;
  startSemester: number;
  endSemester: number;
  totalDays: number;
  overallScore: number;
  overallGrade: SemesterEvaluation['grade'];
  overallTitle: string;
  dimensions: SemesterEvaluation['dimensions'];
  teacherComment: string;
  evidence: string[];
  semesters: SemesterScoreSummary[];
}

export interface FinalReport {
  endingId: EndingId;
  endingTitle: string;
  endingSubtitle: string;
  endingParagraphs: string[];
  overallScore: number;
  overallGrade: SemesterEvaluation['grade'];
  overallTitle: string;
  dimensions: SemesterEvaluation['dimensions'];
  teacherComment: string;
  evidence: string[];
  monitorTerms: number;
  semesters: SemesterScoreSummary[];
  years: YearScoreSummary[];
  totalDays: number;
}

const DIMENSION_LABELS: Array<[keyof SemesterEvaluation['dimensions'], string]> = [
  ['academic', '学习'],
  ['influence', '班级影响'],
  ['responsibility', '担当'],
  ['reliability', '守信'],
  ['empathy', '友善互助'],
  ['discipline', '课堂纪律'],
];

const DIMENSION_TIPS: Record<keyof SemesterEvaluation['dimensions'], string> = {
  academic: '多参加图书馆自习和课堂发言',
  influence: '试着参与班级提案或竞选，让大家听见你的想法',
  responsibility: '主动做一次班委履职或班级服务',
  reliability: '答应同学的事记下来，按时完成',
  empathy: '多帮同学解决一件小事，听听他们的想法',
  discipline: '按时到班、上课记得先坐好',
};

function round(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

function gradeOf(score: number): SemesterEvaluation['grade'] {
  return score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : 'D';
}

function honorFor(grade: SemesterEvaluation['grade'], graduation: boolean): string {
  const prefix = graduation ? '毕业' : '学年';
  if (grade === 'S') return `${prefix}卓越之星`;
  if (grade === 'A') return `${prefix}优秀之星`;
  if (grade === 'B') return `${prefix}成长之星`;
  if (grade === 'C') return `${prefix}进步之星`;
  return '继续前行';
}

function sumCounts(items: Array<{ counts: SemesterCounts }>): SemesterCounts {
  const total: SemesterCounts = {
    learningActivities: 0,
    dutiesCompleted: 0,
    classServices: 0,
    relationshipInteractions: 0,
    questsCompleted: 0,
    attendancePoints: 0,
    attendanceDays: 0,
    classSupportPoints: 0,
  };
  for (const item of items) {
    for (const key of Object.keys(total) as Array<keyof SemesterCounts>) {
      total[key] += item.counts[key] ?? 0;
    }
  }
  return total;
}

function monitorTermsOf(state: GameState): number {
  const flag = state.flags['career:monitorTerms'];
  const fromFlag = typeof flag === 'number' && Number.isFinite(flag) ? Math.max(0, Math.floor(flag)) : 0;
  const recent = state.politics.holder === 'player' || state.politics.lastElection?.winner === 'player' ? 1 : 0;
  return Math.max(fromFlag, recent);
}

function archiveFor(state: GameState): SemesterArchiveLike[] {
  const archives: SemesterArchiveLike[] = [...state.semester.history].map((item) => ({
    index: item.index,
    startDay: item.startDay,
    endDay: item.endDay,
    evaluation: item.evaluation,
    counts: item.counts,
  }));
  if (state.semester.evaluation !== null && !archives.some((item) => item.index === state.semester.index)) {
    archives.push({
      index: state.semester.index,
      startDay: state.semester.startDay,
      endDay: state.semester.endDay,
      evaluation: state.semester.evaluation,
      counts: state.semester.counts,
    });
  }
  return archives.sort((a, b) => a.index - b.index);
}

interface SemesterArchiveLike {
  index: number;
  startDay: number;
  endDay: number;
  evaluation: SemesterEvaluation;
  counts: SemesterCounts;
}

function aggregate(archives: SemesterArchiveLike[]): {
  dimensions: SemesterEvaluation['dimensions'];
  score: number;
  grade: SemesterEvaluation['grade'];
} {
  const dimensions: SemesterEvaluation['dimensions'] = {
    academic: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.academic, 0) / archives.length),
    influence: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.influence, 0) / archives.length),
    responsibility: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.responsibility, 0) / archives.length),
    reliability: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.reliability, 0) / archives.length),
    empathy: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.empathy, 0) / archives.length),
    discipline: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.discipline, 0) / archives.length),
  };
  const score = round(archives.reduce((sum, item) => sum + item.evaluation.score, 0) / archives.length);
  return { dimensions, score, grade: gradeOf(score) };
}

function semesterSummaries(archives: SemesterArchiveLike[]): SemesterScoreSummary[] {
  return archives.map((item) => ({
    index: item.index,
    score: item.evaluation.score,
    grade: item.evaluation.grade,
    titles: [...item.evaluation.titles],
  }));
}

function topAndLow(dimensions: SemesterEvaluation['dimensions']) {
  const sorted = [...DIMENSION_LABELS].sort((a, b) => dimensions[b[0]] - dimensions[a[0]]);
  return {
    top: sorted[0] ?? (['academic', '学习'] as const),
    low: sorted.filter(([key]) => dimensions[key] < 65),
  };
}

function makeTeacherComment(
  scope: 'year' | 'graduation',
  dimensions: SemesterEvaluation['dimensions'],
  endingId: EndingId | null,
): string {
  const { top, low } = topAndLow(dimensions);
  const scopeText = scope === 'graduation' ? '这六年' : '这一学年';
  const endingText =
    endingId === 'monitor'
      ? '你当过班长，也尝过责任落在自己肩上的重量；老师看到了你的努力。'
      : endingId === 'classmate'
        ? '你也许没有站上讲台中央，但你的学习、善意和坚持，老师都看在眼里。'
        : '';
  const lowText =
    low.length > 0
      ? `如果还有下一段旅程，可以多试试：${low.map(([key]) => DIMENSION_TIPS[key]).join('；')}。`
      : '六项表现都保持在不错的水平，继续把这份稳定带到下一段旅程吧。';
  return `${scopeText}，你在「${top[1]}」上最突出（${dimensions[top[0]]} 分）。${endingText}${lowText}`;
}

function makeEvidenceBasis(
  archives: SemesterArchiveLike[],
  overall: { score: number; grade: SemesterEvaluation['grade'] },
  scope: 'year' | 'graduation',
  monitorTerms?: number,
): string[] {
  const counts = sumCounts(archives);
  const scores = semesterSummaries(archives);
  const totalDays = archives.reduce((sum, item) => sum + Math.max(0, item.endDay - item.startDay + 1), 0);
  if (scope === 'year') {
    return [
      `两个学期的综合评级：${scores.map((item) => `第 ${item.index} 学期 ${item.grade}（${item.score} 分）`).join('；')}；学年小评 ${overall.grade}（${overall.score} 分）。`,
      `本学年累计：学习活动 ${counts.learningActivities} 次 · 履职 ${counts.dutiesCompleted} 次 · 班级服务 ${counts.classServices} 次 · 关系互动 ${counts.relationshipInteractions} 次 · 完成委托 ${counts.questsCompleted} 次 · 出勤积分 ${counts.attendancePoints}/40。`,
      `学年跨度：第 ${archives[0]?.startDay ?? '?'}–${archives[archives.length - 1]?.endDay ?? '?'} 校日，共 ${totalDays} 个校日。`,
    ];
  }
  const years: YearScoreSummary[] = [];
  for (let start = 0; start < archives.length; start += SEMESTERS_PER_YEAR) {
    const pair = archives.slice(start, start + SEMESTERS_PER_YEAR);
    if (pair.length === 0) continue;
    const yearAggregate = aggregate(pair);
    years.push({ year: Math.ceil((pair[0]?.index ?? 1) / SEMESTERS_PER_YEAR), score: yearAggregate.score, grade: yearAggregate.grade });
  }
  return [
    `六个学年的综合评级：${years.map((item) => `第 ${item.year} 学年 ${item.grade}（${item.score} 分）`).join('；')}；毕业总评 ${overall.grade}（${overall.score} 分）。`,
    `六年累计：学习活动 ${counts.learningActivities} 次 · 履职 ${counts.dutiesCompleted} 次 · 班级服务 ${counts.classServices} 次 · 关系互动 ${counts.relationshipInteractions} 次 · 完成委托 ${counts.questsCompleted} 次 · 出勤积分 ${counts.attendancePoints}/240。`,
    monitorTerms !== undefined && monitorTerms > 0
      ? `班长经历：共当选 ${monitorTerms} 届，触发「班长结局」。`
      : '班长经历：六年内没有当选过班长，触发「同学结局」。',
    `小学跨度：第 ${archives[0]?.startDay ?? '?'}–${archives[archives.length - 1]?.endDay ?? '?'} 校日，共 ${totalDays} 个校日。`,
  ];
}

/**
 * 学年小评：第 2/4/6/8/10 学期结束（第 1–5 学年）时返回；第 6 学年结束走毕业大评。
 */
export function buildYearReport(state: GameState): YearReport | null {
  const index = state.semester.index;
  if (
    index < SEMESTERS_PER_YEAR ||
    index >= FINAL_SEMESTER_INDEX ||
    index % SEMESTERS_PER_YEAR !== 0 ||
    state.semester.status !== 'completed' ||
    state.semester.evaluation === null ||
    !state.finished
  ) {
    return null;
  }
  const archives = archiveFor(state).filter((item) => item.index <= index && item.index > index - SEMESTERS_PER_YEAR);
  if (archives.length === 0) return null;
  const overall = aggregate(archives);
  const year = Math.ceil(index / SEMESTERS_PER_YEAR);
  return {
    year,
    startSemester: index - SEMESTERS_PER_YEAR + 1,
    endSemester: index,
    totalDays: archives.reduce((sum, item) => sum + Math.max(0, item.endDay - item.startDay + 1), 0),
    overallScore: overall.score,
    overallGrade: overall.grade,
    overallTitle: honorFor(overall.grade, false),
    dimensions: overall.dimensions,
    teacherComment: makeTeacherComment('year', overall.dimensions, null),
    evidence: makeEvidenceBasis(archives, overall, 'year'),
    semesters: semesterSummaries(archives),
  };
}

/**
 * 六年毕业大评：仅在第 12 学期（第 6 学年）结束后返回；触发双结局。
 */
export function buildFinalReport(state: GameState): FinalReport | null {
  if (
    state.semester.index < FINAL_SEMESTER_INDEX ||
    state.semester.status !== 'completed' ||
    state.semester.evaluation === null ||
    !state.finished
  ) {
    return null;
  }
  const archives = archiveFor(state);
  if (archives.length === 0) return null;
  const overall = aggregate(archives);
  const monitorTerms = monitorTermsOf(state);
  const endingId: EndingId = monitorTerms > 0 ? 'monitor' : 'classmate';
  const endingTitle = endingId === 'monitor' ? '班长结局 · 领航' : '同学结局 · 同行';
  const endingSubtitle =
    endingId === 'monitor'
      ? '你站上过最高的位置，也学会把那句话变成每天的行动。'
      : '你没有站上最高的位置，却仍然用自己的方式留在了这个班里。';
  const endingParagraphs: string[] = [];
  if (endingId === 'monitor') {
    endingParagraphs.push(`这六年，你当选过 ${monitorTerms} 届班长。`);
    if (overall.grade === 'S' || overall.grade === 'A') {
      endingParagraphs.push('你让“班长”不只是一个头衔：你把承诺、秩序和同学的情绪，都放进了每天的选择里。这个班因为你，变得更愿意一起往前走。');
    } else if (overall.grade === 'B' || overall.grade === 'C') {
      endingParagraphs.push('你赢下过掌声，也遇到过质疑；你慢慢明白，班长不是一个可以一直站着的位置，而是每天都要兑现的小事。');
    } else {
      endingParagraphs.push('你当过班长，这六年并不总是顺利；但每一次没做好的地方，都留下了下一次可以做得更好的线索。');
    }
  } else {
    endingParagraphs.push('这六年，你没有当上班长。');
    if (overall.grade === 'S' || overall.grade === 'A') {
      endingParagraphs.push('但班级并没有因此少了你的位置：你的学习、你的关系、你在班级里的每一次出现，都在悄悄改变这个班。');
    } else if (overall.grade === 'B' || overall.grade === 'C') {
      endingParagraphs.push('你没有站在讲台中央，却在课堂、走廊和食堂里留下了自己的名字。一个班级不只需要领航的人，也需要愿意同行的人。');
    } else {
      endingParagraphs.push('这六年你走得有些慢，但你没有缺席。慢一点也没关系，重要的是你还在这个班里。');
    }
  }
  const { top } = topAndLow(overall.dimensions);
  endingParagraphs.push(`六年总评中，你最突出的方面是「${top[1]}」（${overall.dimensions[top[0]]} 分）；十二个学期平均 ${overall.score} 分。`);

  const years: YearScoreSummary[] = [];
  for (let start = 0; start < archives.length; start += SEMESTERS_PER_YEAR) {
    const pair = archives.slice(start, start + SEMESTERS_PER_YEAR);
    if (pair.length === 0) continue;
    const yearAggregate = aggregate(pair);
    years.push({ year: Math.ceil((pair[0]?.index ?? 1) / SEMESTERS_PER_YEAR), score: yearAggregate.score, grade: yearAggregate.grade });
  }

  return {
    endingId,
    endingTitle,
    endingSubtitle,
    endingParagraphs,
    overallScore: overall.score,
    overallGrade: overall.grade,
    overallTitle: honorFor(overall.grade, true),
    dimensions: overall.dimensions,
    teacherComment: makeTeacherComment('graduation', overall.dimensions, endingId),
    evidence: makeEvidenceBasis(archives, overall, 'graduation', monitorTerms),
    monitorTerms,
    semesters: semesterSummaries(archives),
    years,
    totalDays: archives.reduce((sum, item) => sum + Math.max(0, item.endDay - item.startDay + 1), 0),
  };
}
