import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { continueSemester, createInitialState } from '../src/core/engine';
import { buildFinalReport, FINAL_SEMESTER_INDEX } from '../src/core/ending';
import type { GameState, SemesterArchive, SemesterEvaluation } from '../src/core/types';

const S = GAME_CONTENT;

function evaluate(score: number, title: string, dims: Partial<SemesterEvaluation['dimensions']> = {}): SemesterEvaluation {
  return {
    score,
    grade: score >= 90 ? 'S' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : 'D',
    dimensions: {
      academic: score,
      influence: score,
      responsibility: score,
      reliability: score,
      empathy: score,
      discipline: score,
      ...dims,
    },
    titles: [title],
    evidence: [],
    evaluatedAtDay: 20,
  };
}

function finalState(monitorTerms: number): GameState {
  const base = createInitialState(S);
  const counts = {
    learningActivities: 4,
    dutiesCompleted: 3,
    classServices: 3,
    relationshipInteractions: 4,
    questsCompleted: 5,
    attendancePoints: 20,
    attendanceDays: 20,
    classSupportPoints: 60,
  };
  const first = evaluate(82, '学年成长之星');
  const second = evaluate(90, '全面成长之星');
  const archives: SemesterArchive[] = [
    { index: 1, startDay: 1, endDay: 20, evaluation: first, counts: { ...counts } },
    { index: 2, startDay: 21, endDay: 40, evaluation: second, counts: { ...counts } },
  ];
  return {
    ...base,
    day: 40,
    period: 'afterSchool',
    finished: true,
    clockMinutes: 1320,
    flags: { ...base.flags, 'career:monitorTerms': monitorTerms },
    politics: { ...base.politics, holder: monitorTerms > 0 ? 'player' : 'npc-b', lastElection: null },
    semester: {
      index: FINAL_SEMESTER_INDEX,
      status: 'completed',
      startDay: 21,
      endDay: 40,
      daysCompleted: 20,
      counts,
      evaluation: second,
      history: archives,
    },
  };
}

describe('1.0.2 学年结局与总评', () => {
  it('一学年的第 2 学期结束才产生结局；未完成/第 1 学期不产生', () => {
    const base = createInitialState(S);
    expect(buildFinalReport(base)).toBeNull();
    const onlyFirst = { ...base, finished: true, semester: { ...base.semester, status: 'completed' as const, evaluation: evaluate(80, '全面成长之星') } };
    expect(buildFinalReport(onlyFirst)).toBeNull();
  });

  it('当过班长 → 班长结局；总评平均两学期六维和分数，并汇总两学期证据', () => {
    const report = buildFinalReport(finalState(1));
    expect(report).not.toBeNull();
    expect(report?.endingId).toBe('monitor');
    expect(report?.endingTitle).toContain('班长');
    expect(report?.overallScore).toBe(86);
    expect(report?.overallGrade).toBe('A');
    expect(report?.dimensions.academic).toBe(86);
    expect(report?.semesters).toHaveLength(2);
    expect(report?.evidence.some((line) => line.includes('学习活动 8 次'))).toBe(true);
    expect(report?.evidence.some((line) => line.includes('班长经历'))).toBe(true);
    expect(report?.teacherComment).toContain('这一学年');
  });

  it('没当过班长 → 同学结局；两学期成绩不同会影响总评和称号', () => {
    const report = buildFinalReport(finalState(0));
    expect(report?.endingId).toBe('classmate');
    expect(report?.endingTitle).toContain('同学');
    expect(report?.monitorTerms).toBe(0);
    expect(report?.overallScore).toBe(86);
    expect(report?.overallTitle).toBe('学年优秀之星');
  });

  it('一学年结束后 continueSemester 被拒绝，不会无限进入第 3 学期', () => {
    const ended = finalState(1);
    const result = continueSemester(ended, S);
    expect(result.error).toContain('一学年');
    expect(result.state.semester.index).toBe(FINAL_SEMESTER_INDEX);
  });
});
