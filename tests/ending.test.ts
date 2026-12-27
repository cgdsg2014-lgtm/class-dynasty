import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { continueSemester, createInitialState } from '../src/core/engine';
import { buildFinalReport, buildYearReport, FINAL_SEMESTER_INDEX, FINAL_YEAR } from '../src/core/ending';
import type { GameState, SemesterArchive, SemesterEvaluation } from '../src/core/types';

const S = GAME_CONTENT;

function evaluate(score: number, title: string, day = 20): SemesterEvaluation {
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
    },
    titles: [title],
    evidence: [],
    evaluatedAtDay: day,
  };
}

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

function semesterState(index: number, monitorTerms: number): GameState {
  const base = createInitialState(S);
  const archives: SemesterArchive[] = [];
  for (let i = 1; i <= index; i += 1) {
    const score = i % 2 === 1 ? 82 : 90;
    archives.push({
      index: i,
      startDay: (i - 1) * 20 + 1,
      endDay: i * 20,
      evaluation: evaluate(score, score >= 90 ? '全面成长之星' : '学年成长之星', i * 20),
      counts: { ...counts },
    });
  }
  const last = archives[archives.length - 1]!;
  return {
    ...base,
    day: index * 20,
    period: 'afterSchool',
    finished: true,
    clockMinutes: 1320,
    flags: { ...base.flags, 'career:monitorTerms': monitorTerms },
    politics: { ...base.politics, holder: monitorTerms > 0 ? 'player' : 'npc-b', lastElection: null },
    semester: {
      index,
      status: 'completed',
      startDay: last.startDay,
      endDay: last.endDay,
      daysCompleted: 20,
      counts: { ...counts },
      evaluation: last.evaluation,
      history: archives,
    },
  };
}

const finalState = (monitorTerms: number): GameState => semesterState(FINAL_SEMESTER_INDEX, monitorTerms);

describe('1.0.3 每年小评 / 六年毕业大评', () => {
  it('第 2 学期结束只触发学年小评，不提前结局；六年级 12 学期结束才毕业', () => {
    const base = createInitialState(S);
    expect(buildFinalReport(base)).toBeNull();
    expect(buildYearReport(base)).toBeNull();
    const firstYear = semesterState(2, 0);
    expect(buildYearReport(firstYear)?.year).toBe(1);
    expect(buildFinalReport(firstYear)).toBeNull();
    expect(FINAL_SEMESTER_INDEX).toBe(12);
    expect(FINAL_YEAR).toBe(6);
    expect(finalState(0).semester.index).toBe(12);
  });

  it('第 1–5 学年每年小评后都能继续；第 5 学年（第10学期）仍不是毕业', () => {
    const year5 = semesterState(10, 1);
    expect(buildYearReport(year5)?.year).toBe(5);
    expect(buildFinalReport(year5)).toBeNull();
    const continued = continueSemester(year5, S);
    expect(continued.error).toBeNull();
    expect(continued.state.semester.index).toBe(11);
  });

  it('当选过班长 → 班长结局；总评平均 12 个学期并汇总六年证据与六个学年评级', () => {
    const report = buildFinalReport(finalState(1));
    expect(report).not.toBeNull();
    expect(report?.endingId).toBe('monitor');
    expect(report?.endingTitle).toContain('班长');
    expect(report?.overallScore).toBe(86);
    expect(report?.overallGrade).toBe('A');
    expect(report?.overallTitle).toBe('毕业优秀之星');
    expect(report?.semesters).toHaveLength(12);
    expect(report?.years).toHaveLength(6);
    expect(report?.evidence.some((line) => line.includes('学习活动 48 次'))).toBe(true);
    expect(report?.evidence.some((line) => line.includes('六个学年的综合评级'))).toBe(true);
    expect(report?.evidence.some((line) => line.includes('班长经历'))).toBe(true);
    expect(report?.teacherComment).toContain('这六年');
  });

  it('没当过班长 → 同学结局；学年小评显示第一学年两学期平均', () => {
    const report = buildFinalReport(finalState(0));
    expect(report?.endingId).toBe('classmate');
    expect(report?.endingTitle).toContain('同学');
    expect(report?.monitorTerms).toBe(0);

    const year = buildYearReport(semesterState(2, 0));
    expect(year).not.toBeNull();
    expect(year?.year).toBe(1);
    expect(year?.overallScore).toBe(86);
    expect(year?.overallTitle).toBe('学年优秀之星');
    expect(year?.semesters.map((item) => item.index)).toEqual([1, 2]);
  });

  it('六年级毕业后 continueSemester 被拒绝，不会进入第 13 学期', () => {
    const ended = finalState(1);
    const result = continueSemester(ended, S);
    expect(result.error).toContain('六年');
    expect(result.state.semester.index).toBe(FINAL_SEMESTER_INDEX);
  });
});
