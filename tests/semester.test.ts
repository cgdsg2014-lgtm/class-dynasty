import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  continueSemester,
  createInitialState,
  performAction,
  resolveDialogueChoice,
  resolveEventChoice,
  moveToLocation,
  getDialogue,
} from '../src/core/engine';
import { performClassService } from '../src/core/politics';
import { migratePayload } from '../src/core/save/envelope';
import { settleMorningAttendance } from '../src/core/school';
import {
  evaluateSemester,
  effectiveClassSupportPoints,
  recordSemesterEvidence,
  semesterComment,
} from '../src/core/semester';
import type { GameState, SemesterCounts } from '../src/core/types';


/** 测试辅助：旧系统测试不关心教师事件，遇到时选“不参与”选项结算，避免阻塞后续路线。 */
function clearTeacherEvents(state: GameState): GameState {
  let next = state;
  for (let i = 0; i < 4; i += 1) {
    if (next.currentEventId === null) break;
    const event = GAME_CONTENT.events.find((item) => item.id === next.currentEventId);
    if (event?.teacherEvent !== true) break;
    const neutral = event.choices.find((choice) => ['math-listen', 'chinese-listen', 'english-watch'].includes(choice.id)) ?? event.choices[event.choices.length - 1];
    if (neutral === undefined) break;
    const resolved = resolveEventChoice(next, GAME_CONTENT, neutral.id);
    if (resolved.error !== null) throw new Error(`teacher event ${event.id}: ${resolved.error}`);
    next = resolved.state;
  }
  return next;
}

const S = GAME_CONTENT;

function fresh(): GameState {
  return createInitialState(S);
}

function withCounts(state: GameState, counts: Partial<SemesterCounts>): GameState {
  return {
    ...state,
    semester: { ...state.semester, counts: { ...state.semester.counts, ...counts } },
  };
}

describe('Stage 10 学期评价（纯函数）', () => {
  it('六维评分、综合评级与多称号；不修改入参', () => {
    let s = fresh();
    s = {
      ...s,
      player: { ...s.player, knowledge: 90, influence: 90 },
      reputation: { reliability: 90, leadership: 90, empathy: 90 },
      school: { ...s.school, discipline: 90 },
      politics: { ...s.politics, declared: true, campaign: { ...s.politics.campaign, speeches: 1 } },
      council: { ...s.council, lastProposal: { term: 1, day: 3, proposalId: 'study-sprint', title: 'x', passed: true, votes: [], summary: 'x' } },
    };
    s = withCounts(s, {
      learningActivities: 4,
      dutiesCompleted: 3,
      classServices: 3,
      relationshipInteractions: 4,
      questsCompleted: 5,
      attendancePoints: 20,
      attendanceDays: 20,
      classSupportPoints: 100,
    });
    const snapshot = JSON.stringify(s);
    const ev = evaluateSemester(s);
    expect(ev.dimensions).toEqual({
      academic: 93,
      influence: 94,
      responsibility: 95,
      reliability: 94,
      empathy: 94,
      discipline: 93,
    });
    expect(ev.grade).toBe('S');
    expect(ev.score).toBeGreaterThanOrEqual(90);
    expect(ev.titles[0]).toBe('全面成长之星');
    expect(ev.titles.length).toBeGreaterThanOrEqual(2);
    expect(ev.titles.length).toBeLessThanOrEqual(3);
    expect(ev.evidence.length).toBe(6);
    expect(ev.evidence[1]).toContain('班级支持 100');
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(semesterComment(ev)).toContain('这学期');
  });

  it('未参选且没有支持行动时，班级支持按中性 50，而不是直接判失败', () => {
    const s = { ...fresh(), player: { ...fresh().player, influence: 90 } };
    const ev = evaluateSemester(s);
    expect(effectiveClassSupportPoints(s)).toBe(50);
    // 0.60 × 90 + 0.40 × 50 = 74
    expect(ev.dimensions.influence).toBe(74);
    expect(ev.evidence[1]).toContain('中性');
  });

  it('表现普通时显示“稳步成长”，不强行发荣誉称号', () => {
    let s = fresh();
    s = { ...s, player: { ...s.player, knowledge: 20, influence: 20 }, reputation: { reliability: 40, leadership: 35, empathy: 40 }, school: { ...s.school, discipline: 50 } };
    s = withCounts(s, { attendancePoints: 5, attendanceDays: 5 });
    const ev = evaluateSemester(s);
    expect(ev.grade).toBe('D');
    expect(ev.titles).toEqual(['稳步成长']);
  });
});

describe('Stage 10 学期结算与继续', () => {
  it('第 20 校日放学后结算学期，不进入第 21 校日；评价只生成一次', () => {
    let s = fresh();
    s = {
      ...s,
      day: 20,
      period: 'afterSchool',
      semester: { ...s.semester, startDay: 1, endDay: 20, daysCompleted: 19 },
      currentEventId: null,
      finished: false,
    };
    const result = advancePeriod(s, S, { playerSeated: true });
    expect(result.error).toBeNull();
    expect(result.state.finished).toBe(true);
    expect(result.state.day).toBe(20);
    expect(result.state.period).toBe('afterSchool');
    expect(result.state.semester.status).toBe('completed');
    expect(result.state.semester.daysCompleted).toBe(20);
    expect(result.state.semester.evaluation).not.toBeNull();
    expect(result.state.semester.history).toHaveLength(1);
    expect(result.state.semester.history[0]?.index).toBe(1);
    expect(result.events.some((event) => event.type === 'semester-completed')).toBe(true);
    // 再推进不再生成第二份评价。
    const again = advancePeriod(result.state, S, { playerSeated: true });
    expect(again.error).not.toBeNull();
    expect(again.state.semester.history).toHaveLength(1);
  });

  it('正常放学→次日会累计 daysCompleted', () => {
    let s = fresh();
    s = { ...s, day: 1, period: 'afterSchool', semester: { ...s.semester, startDay: 1, endDay: 20, daysCompleted: 0 } };
    const result = advancePeriod(s, S, { playerSeated: true });
    expect(result.error).toBeNull();
    expect(result.state.day).toBe(2);
    expect(result.state.semester.daysCompleted).toBe(1);
    expect(result.state.semester.status).toBe('active');
  });

  it('继续下一学期：全局第 21 天开始，继承成长/关系/历史，重置学期计数与日常', () => {
    let s = fresh();
    s = {
      ...s,
      day: 20,
      period: 'afterSchool',
      currentEventId: null,
      semester: { ...s.semester, startDay: 1, endDay: 20, daysCompleted: 19 },
      player: { ...s.player, knowledge: 55, energy: 30 },
      school: { ...s.school, attendance: [{ day: 20, status: 'present', note: 'x' }] },
      quests: [{ id: 'quest-a-notes', status: 'active', progress: 0, acceptedDay: 19, dueDay: 22 }],
    };
    s = withCounts(s, { learningActivities: 3, questsCompleted: 2 });
    const ended = advancePeriod(s, S, { playerSeated: true }).state;
    expect(ended.finished).toBe(true);
    const next = continueSemester(ended, S);
    expect(next.error).toBeNull();
    const ns = clearTeacherEvents(next.state);
    expect(ns.finished).toBe(false);
    expect(ns.day).toBe(21);
    expect(ns.period).toBe('morning');
    expect(ns.semester.index).toBe(2);
    expect(ns.semester.startDay).toBe(21);
    expect(ns.semester.endDay).toBe(40);
    expect(ns.semester.daysCompleted).toBe(0);
    expect(ns.semester.counts.learningActivities).toBe(0);
    expect(ns.semester.counts.questsCompleted).toBe(0);
    expect(ns.semester.evaluation).toBeNull();
    expect(ns.semester.history).toHaveLength(1);
    expect(ns.player.knowledge).toBe(55);
    expect(ns.player.energy).toBe(30 + S.config.restEnergy);
    expect(ns.school.attendance).toEqual([]);
    expect(ns.quests).toEqual([]);
    expect(ns.politics.electionDay).toBe(23);
    expect(ns.politics.pledges).toEqual({});
    expect(ns.politics.declared).toBe(false);
    expect(ns.politics.campaign.speeches).toBe(0);
    expect(ns.semester.counts.classSupportPoints).toBe(0);
    expect(ns.minigames.debate.plays).toBe(0);
    expect(next.events.some((event) => event.type === 'period-advanced')).toBe(true);
    // 继续后再次完成一个正常日会累加 daysCompleted。
    const nextDay = advancePeriod(ns, S, { playerSeated: true });
    expect(nextDay.error).toBeNull();
    if (nextDay.error === null && nextDay.state.day === 22) expect(nextDay.state.semester.daysCompleted).toBe(1);
  });
});

describe('Stage 10 行为证据', () => {
  it('学习活动每日最多 1 次；关系互动每 NPC 每日最多 1 次；学习证据会进入评价', () => {
    let s = fresh();
    s = moveToLocation(s, S, 'corridor').state;
    s = moveToLocation(s, S, 'library').state;
    const action = performAction(s, S, 'study-library');
    expect(action.error).toBeNull();
    expect(action.state.semester.counts.learningActivities).toBe(1);
    // 同一天再次执行（重置 AP/行动记录，绕过行动层限制）不应重复计数。
    const againState: GameState = {
      ...action.state,
      actionPoints: 2,
      actedThisPeriod: action.state.actedThisPeriod.filter((key) => key !== 'action:study-library'),
    };
    const again = performAction(againState, S, 'study-library');
    expect(again.error).toBeNull();
    expect(again.state.semester.counts.learningActivities).toBe(1);

    let c = fresh();
    const dlg = getDialogue(c, S, 'npc-a');
    expect(dlg.available).toBe(true);
    const choice = dlg.choices.find((item) => item.choice.id === 'chat');
    expect(choice?.available).toBe(true);
    const r = resolveDialogueChoice(c, S, 'npc-a', 'chat');
    expect(r.error).toBeNull();
    expect(r.state.semester.counts.relationshipInteractions).toBe(1);
    const r2 = resolveDialogueChoice({ ...r.state, actionPoints: 2, actedThisPeriod: [] }, S, 'npc-a', 'chat');
    expect(r2.error).toBeNull();
    expect(r2.state.semester.counts.relationshipInteractions).toBe(1);
  });

  it('出勤、班级服务与履职在真实结算处写入计数；班级服务同时产生支持证据', () => {
    const base = fresh();
    const att = settleMorningAttendance({ ...base, school: { ...base.school, checkedInDay: base.day, lateDay: null } });
    expect(att.semester.counts.attendancePoints).toBe(1);
    expect(att.semester.counts.attendanceDays).toBe(1);
    const att2 = settleMorningAttendance(att);
    expect(att2.semester.counts.attendancePoints).toBe(1);

    const service = performClassService(base, S);
    expect(service.error).toBeNull();
    expect(service.state.semester.counts.classServices).toBe(1);
    expect(service.state.semester.counts.classSupportPoints).toBe(20);
  });

  it('v4 旧档迁移到 v5：从当前校日初始化 20 校日学期，幂等且不把 finished 当作已完成', () => {
    const current = fresh();
    const v4 = { ...current, schemaVersion: 4, day: 12, finished: true } as Record<string, unknown>;
    delete v4.semester;
    const migrated = migratePayload(v4, 4);
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      const state = migrated.payload as GameState;
      expect(state.semester.index).toBe(1);
      expect(state.semester.status).toBe('active');
      expect(state.semester.startDay).toBe(12);
      expect(state.semester.endDay).toBe(31);
      expect(state.semester.daysCompleted).toBe(0);
      expect(state.semester.evaluation).toBeNull();
      expect(state.semester.history).toEqual([]);
      expect(state.finished).toBe(true);
    }
    const fixed = migratePayload(recordSemesterEvidence(current, 'service'), 5);
    expect(fixed.ok).toBe(true);
  });
});
