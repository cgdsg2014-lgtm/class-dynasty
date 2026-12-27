import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  createInitialState,
  getPendingEvent,
  resolveEventChoice,
} from '../src/core/engine';
import { classSessionFor } from '../src/content/classLife';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

/** 构造某天上午（07:30）的教室或指定地点状态；推进一次进入下午（13:30，第 4 节课）。 */
function morningOf(day: number, locationId = 'classroom', knowledge?: number): GameState {
  const base = createInitialState(S);
  return {
    ...base,
    day,
    period: 'morning',
    clockMinutes: 450,
    locationId,
    actionPoints: S.config.actionPoints.morning,
    currentEventId: null,
    actedThisPeriod: [],
    eventsSeen: [],
    player: knowledge === undefined ? base.player : { ...base.player, knowledge },
  };
}

function toAfternoon(state: GameState): GameState {
  const result = advancePeriod(state, S, { playerSeated: true });
  if (result.error !== null) throw new Error(result.error);
  return result.state;
}

describe('Stage 10 教师事件（3 项，可选参与，不参与不惩罚）', () => {
  it('数学课小帮手：第二周周一下午第一节（13:30）、玩家在教室才触发；帮助 +2 学业并记录学习证据/教师反馈；不帮忙不扣分', () => {
    const mathAfternoon = toAfternoon(morningOf(6, 'classroom'));
    expect(mathAfternoon.currentEventId).toBe('math-class-helper');
    expect(getPendingEvent(mathAfternoon, S)?.teacherEvent).toBe(true);

    const beforeKnowledge = mathAfternoon.player.knowledge;
    const beforeEvidence = mathAfternoon.semester.counts.learningActivities;
    const helped = resolveEventChoice(mathAfternoon, S, 'math-help');
    expect(helped.error).toBeNull();
    expect(helped.state.player.knowledge).toBe(beforeKnowledge + 2);
    expect(helped.state.semester.counts.learningActivities).toBe(beforeEvidence + 1);
    expect(helped.state.school.teacherNotes.some((note) => note.includes('陈老师'))).toBe(true);
    expect(helped.state.flags['teacher-events:week2']).toBe(1);
    expect(helped.state.eventsSeen).toContain('math-class-helper@once');

    // 不参与：事件仍结算为已见，但不给证据、不扣学业
    const declined = resolveEventChoice(mathAfternoon, S, 'math-listen');
    expect(declined.error).toBeNull();
    expect(declined.state.player.knowledge).toBe(beforeKnowledge);
    expect(declined.state.semester.counts.learningActivities).toBe(beforeEvidence);
    expect(declined.state.eventsSeen).toContain('math-class-helper@once');
    expect(declined.state.flags['teacher-events:week2']).toBe(1);
  });

  it('玩家不在教室时不触发教师事件；每周教师事件计数达到 2 后本周不再触发', () => {
    const corridor = toAfternoon(morningOf(6, 'corridor'));
    expect(corridor.currentEventId).not.toBe('math-class-helper');

    const capped = morningOf(6, 'classroom');
    const limited = toAfternoon({ ...capped, flags: { ...capped.flags, 'teacher-events:week2': 2 } });
    expect(limited.currentEventId).not.toBe('math-class-helper');
  });

  it('语文表达练习：第二周周三下午第一节、学业≥15 且玩家在教室触发；表达会增加体谅/学业并写教师反馈', () => {
    const monday = toAfternoon(morningOf(8, 'classroom', 20));
    expect(monday.currentEventId).toBe('chinese-expression');
    const before = monday;
    const shared = resolveEventChoice(before, S, 'chinese-share');
    expect(shared.error).toBeNull();
    expect(shared.state.reputation.empathy).toBe(Math.min(100, before.reputation.empathy + 1));
    expect(shared.state.player.knowledge).toBe(Math.min(100, before.player.knowledge + 1));
    expect(shared.state.school.teacherNotes.some((note) => note.includes('林老师'))).toBe(true);
    expect(shared.state.semester.counts.learningActivities).toBe(before.semester.counts.learningActivities + 1);

    // 学业不足 15：不触发（也不扣分）
    const notReady = toAfternoon(morningOf(8, 'classroom', 10));
    expect(notReady.currentEventId).not.toBe('chinese-expression');
  });

  it('英语单词挑战：第二周周二下午第一节、教室触发；接受挑战计入 learningActivities，围观零惩罚', () => {
    const tuesday = toAfternoon(morningOf(7, 'classroom'));
    expect(tuesday.currentEventId).toBe('english-word-challenge');
    const before = tuesday;
    const tried = resolveEventChoice(before, S, 'english-try');
    expect(tried.error).toBeNull();
    expect(tried.state.player.knowledge).toBe(before.player.knowledge + 2);
    expect(tried.state.semester.counts.learningActivities).toBe(before.semester.counts.learningActivities + 1);
    expect(tried.state.school.teacherNotes.some((note) => note.includes('周老师'))).toBe(true);
    expect(tried.state.flags['teacher-events:week2']).toBe(1);

    const watched = resolveEventChoice(before, S, 'english-watch');
    expect(watched.error).toBeNull();
    expect(watched.state.player.knowledge).toBe(before.player.knowledge);
    expect(watched.state.semester.counts.learningActivities).toBe(before.semester.counts.learningActivities);
    expect(watched.state.school.teacherNotes.some((note) => note.includes('周老师'))).toBe(false);
  });

  it('内容质量：3 个教师事件都对应真实课表、仅在教室触发、每学期一次，且都有不参与的零惩罚选项', () => {
    const teacherEvents = S.events.filter((event) => event.teacherEvent === true);
    expect(teacherEvents).toHaveLength(3);
    const expected: Record<string, string> = {
      'math-class-helper': '数学',
      'chinese-expression': '语文',
      'english-word-challenge': '英语',
    };
    for (const event of teacherEvents) {
      expect(event.teacherEvent).toBe(true);
      expect(event.repeat).toBe('once');
      expect(event.trigger.locationId).toBe('classroom');
      expect(event.trigger.weekday).toBeDefined();
      expect(event.trigger.period).toBeDefined();
      const session = classSessionFor(event.trigger.weekday ?? -1, event.trigger.period ?? 'morning');
      expect(session?.subject).toBe(expected[event.id]);
      expect(event.choices.length).toBeGreaterThanOrEqual(2);
      expect(event.choices.some((choice) => choice.effects.length === 0)).toBe(true);
    }
    // 教师事件每周最多 2 个的计数键使用 teacher-events:weekN
    expect(Object.keys(S.events.filter((event) => event.teacherEvent === true).reduce<Record<string, true>>((acc, event) => {
      acc[event.id] = true;
      return acc;
    }, {}))).toHaveLength(3);
  });
});
