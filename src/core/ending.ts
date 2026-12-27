/**
 * 学年结局与总评（1.0.2）。
 *
 * 一个学年 = 2 个学期（每个 20 校日）。第二学期结束后不再继续下一学期，
 * 而是根据“是否当过班长”进入双结局，并汇总两学期的六维表现给出学年总评。
 * 纯函数：不修改存档，不改学期评价本身。
 */
import type { GameState, SemesterCounts, SemesterEvaluation } from './types';

/** 2 个学期 = 一学年；到这一学期结束后进入结局。 */
export const FINAL_SEMESTER_INDEX = 2;

export type EndingId = 'monitor' | 'classmate';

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
  semesters: Array<{ index: number; score: number; grade: SemesterEvaluation['grade']; titles: string[] }>;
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

function overallHonor(grade: SemesterEvaluation['grade']): string {
  if (grade === 'S') return '学年卓越之星';
  if (grade === 'A') return '学年优秀之星';
  if (grade === 'B') return '学年成长之星';
  if (grade === 'C') return '学年进步之星';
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

/**
 * 仅在“一学年的第 2 个学期已结束”时返回结局；否则 null。
 * 兼容旧档：如果历史里缺少当前期末档案，就用当前学期 evaluation 补一份临时汇总。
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
  const archives = [...state.semester.history];
  if (!archives.some((item) => item.index === state.semester.index)) {
    archives.push({
      index: state.semester.index,
      startDay: state.semester.startDay,
      endDay: state.semester.endDay,
      evaluation: state.semester.evaluation,
      counts: { ...state.semester.counts },
    });
  }
  if (archives.length === 0) return null;

  const dimensions: SemesterEvaluation['dimensions'] = {
    academic: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.academic, 0) / archives.length),
    influence: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.influence, 0) / archives.length),
    responsibility: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.responsibility, 0) / archives.length),
    reliability: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.reliability, 0) / archives.length),
    empathy: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.empathy, 0) / archives.length),
    discipline: round(archives.reduce((sum, item) => sum + item.evaluation.dimensions.discipline, 0) / archives.length),
  };
  const overallScore = round(archives.reduce((sum, item) => sum + item.evaluation.score, 0) / archives.length);
  const overallGrade = gradeOf(overallScore);
  const monitorTerms = monitorTermsOf(state);
  const endingId: EndingId = monitorTerms > 0 ? 'monitor' : 'classmate';
  const counts = sumCounts(archives);
  const totalDays = archives.reduce((sum, item) => sum + Math.max(0, item.endDay - item.startDay + 1), 0);
  const sorted = [...DIMENSION_LABELS].sort((a, b) => dimensions[b[0]] - dimensions[a[0]]);
  const top = sorted[0] ?? (['academic', '学习'] as const);
  const low = sorted.filter(([key]) => dimensions[key] < 65);

  const endingTitle = endingId === 'monitor' ? '班长结局 · 领航' : '同学结局 · 同行';
  const endingSubtitle =
    endingId === 'monitor'
      ? '你站上过最高的位置，也学会把那句话变成每天的行动。'
      : '你没有站上最高的位置，却仍然用自己的方式留在了这个班里。';

  const endingParagraphs: string[] = [];
  if (endingId === 'monitor') {
    endingParagraphs.push(`这一学年，你当选过 ${monitorTerms} 届班长。`);
    if (overallGrade === 'S' || overallGrade === 'A') {
      endingParagraphs.push('你让“班长”不只是一个头衔：你把承诺、秩序和同学的情绪，都放进了每天的选择里。这个班因为你，变得更愿意一起往前走。');
    } else if (overallGrade === 'B' || overallGrade === 'C') {
      endingParagraphs.push('你赢下过掌声，也遇到过质疑；你慢慢明白，班长不是一个可以一直站着的位置，而是每天都要兑现的小事。');
    } else {
      endingParagraphs.push('你当过班长，这一年并不总是顺利；但每一次没做好的地方，都留下了下一次可以做得更好的线索。');
    }
  } else {
    endingParagraphs.push('这一学年，你没有当上班长。');
    if (overallGrade === 'S' || overallGrade === 'A') {
      endingParagraphs.push('但班级并没有因此少了你的位置：你的学习、你的关系、你在班级里的每一次出现，都在悄悄改变这个班。');
    } else if (overallGrade === 'B' || overallGrade === 'C') {
      endingParagraphs.push('你没有站在讲台中央，却在课堂、走廊和食堂里留下了自己的名字。一个班级不只需要领航的人，也需要愿意同行的人。');
    } else {
      endingParagraphs.push('这一年你走得有些慢，但你没有缺席。慢一点也没关系，重要的是你还在这个班里。');
    }
  }
  endingParagraphs.push(
    `学年总评中，你最突出的方面是「${top[1]}」（${dimensions[top[0]]} 分）；两学期平均 ${overallScore} 分。`,
  );

  const lowText =
    low.length > 0
      ? `如果还有下一段旅程，可以多试试：${low.map(([key]) => DIMENSION_TIPS[key]).join('；')}。`
      : '六项表现都保持在不错的水平，继续把这份稳定带到下一段旅程吧。';
  const teacherComment =
    `这一学年，你在「${top[1]}」上最突出（${dimensions[top[0]]} 分）。` +
    (endingId === 'monitor'
      ? '你当过班长，也尝过责任落在自己肩上的重量；老师看到了你的努力。'
      : '你也许没有站上讲台中央，但你的学习、善意和坚持，老师都看在眼里。') +
    lowText;

  const semesterScores = archives.map((item) => ({
    index: item.index,
    score: item.evaluation.score,
    grade: item.evaluation.grade,
    titles: [...item.evaluation.titles],
  }));
  const evidence: string[] = [
    `两学期的综合评级：${semesterScores.map((item) => `第 ${item.index} 学期 ${item.grade}（${item.score} 分）`).join('；')}；学年总评 ${overallGrade}（${overallScore} 分）。`,
    `两学期累计：学习活动 ${counts.learningActivities} 次 · 履职 ${counts.dutiesCompleted} 次 · 班级服务 ${counts.classServices} 次 · 关系互动 ${counts.relationshipInteractions} 次 · 完成委托 ${counts.questsCompleted} 次 · 出勤积分 ${counts.attendancePoints}/40。`,
    monitorTerms > 0 ? `班长经历：共当选 ${monitorTerms} 届，触发「班长结局」。` : '班长经历：一学年内没有当选过班长，触发「同学结局」。',
    `学年跨度：第 ${archives[0]?.startDay ?? state.semester.startDay}–${archives[archives.length - 1]?.endDay ?? state.semester.endDay} 校日，共 ${totalDays} 个校日。`,
  ];

  return {
    endingId,
    endingTitle,
    endingSubtitle,
    endingParagraphs,
    overallScore,
    overallGrade,
    overallTitle: overallHonor(overallGrade),
    dimensions,
    teacherComment,
    evidence,
    monitorTerms,
    semesters: semesterScores,
    totalDays,
  };
}
