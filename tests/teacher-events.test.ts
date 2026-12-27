import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  createInitialState,
  getPendingEvent,
  resolveEventChoice,
} from '../src/core/engine';
import { classSessionFor } from '../src/content/classLife';
import type { GameState, Period } from '../src/core/types';

const S = GAME_CONTENT;

/** 构造“某天早晨到来前”的状态：从上一日放学后推进到目标日早晨。 */
function nightBefore(day: number, locationId = 'classroom'): GameState {
  const base = createInitialState(S);
  return {
    ...base,
    day: day - 1,
    period: 'afterSchool' as Period,
    locationId,
    actionPoints: S.config.actionPoints.afterSchool,
    currentEventId: null,
    actedThisPeriod: [],
    eventsSeen: [],
  };
}

describe('Stage 10 教师事件（3 项，可选参与，不参与不惩罚）', () => {
  it('数学课小帮手：周三上午、玩家在教室才触发；帮助 +2 学业并记录学习证据/教师反馈；不帮忙不扣分', () => {
    const mathMorning = advancePeriod(nightBefore(3, 'classroom'), S, { playerSeated: false });
    expect(mathMorning.error).toBeNull();
    expect(mathMorning.state.currentEventId).toBe('math-class-helper');
    expect(getPendingEvent(mathMorning.state, S)?.teacherEvent).toBe(true);

    const beforeKnowledge = mathMorning.state.player.knowledge;
    const beforeEvidence = mathMorning.state.semester.counts.learningActivities;
    const helped = resolveEventChoice(mathMorning.state, S, 'math-help');
    expect(helped.error).toBeNull();
    expect(helped.state.player.knowledge).toBe(beforeKnowledge + 2);
    expect(helped.state.semester.counts.learningActivities).toBe(beforeEvidence + 1);
    expect(helped.state.school.teacherNotes.some((note) => note.includes('陈老师'))).toBe(true);
    expect(helped.state.flags['teacher-events:week1']).toBe(1);
    expect(helped.state.eventsSeen).toContain('math-class-helper@once');

    // 不参与：事件仍结算为已见，但不给证据、不扣学业
    const declined = resolveEventChoice(mathMorning.state, S, 'math-listen');
    expect(declined.error).toBeNull();
    expect(declined.state.player.knowledge).toBe(beforeKnowledge);
    expect(declined.state.semester.counts.learningActivities).toBe(beforeEvidence);
    expect(declined.state.eventsSeen).toContain('math-class-helper@once');
    expect(declined.state.flags['teacher-events:week1']).toBe(1);
  });

  it('玩家不在教室时不触发教师事件；每周教师事件计数达到 2 后本周不再触发', () => {
    const corridor = advancePeriod(nightBefore(3, 'corridor'), S, { playerSeated: false });
    expect(corridor.state.currentEventId).not.toBe('math-class-helper');

    const capped = nightBefore(3, 'classroom');
    const limited = advancePeriod(
      { ...capped, flags: { ...capped.flags, 'teacher-events:week1': 2 } },
      S,
      { playerSeated: false },
    );
    expect(limited.state.currentEventId).not.toBe('math-class-helper');
  });

  it('语文表达练习：第二周周一、学业≥15 且玩家在教室触发；表达会增加体谅/学业并写教师反馈', () => {
    const base = nightBefore(6, 'classroom');
    // 目标日 = 第 6 天周一；前一晚为第 5 天（周五）放学后
    const withKnowledge = { ...base, player: { ...base.player, knowledge: 20 } };
    const monday = advancePeriod(withKnowledge, S, { playerSeated: false });
    expect(monday.state.currentEventId).toBe('chinese-expression');
    const before = monday.state;
    const shared = resolveEventChoice(before, S, 'chinese-share');
    expect(shared.error).toBeNull();
    expect(shared.state.reputation.empathy).toBe(Math.min(100, before.reputation.empathy + 1));
    expect(shared.state.player.knowledge).toBe(Math.min(100, before.player.knowledge + 1));
    expect(shared.state.school.teacherNotes.some((note) => note.includes('林老师'))).toBe(true);
    expect(shared.state.semester.counts.learningActivities).toBe(before.semester.counts.learningActivities + 1);

    // 学业不足 15：不触发（也不扣分）
    const low = { ...base, player: { ...base.player, knowledge: 10 } };
    const notReady = advancePeriod(low, S, { playerSeated: false });
    expect(notReady.state.currentEventId).not.toBe('chinese-expression');
  });

  it('英语单词挑战：第二周周二、教室触发；接受挑战计入 learningActivities，围观零惩罚', () => {
    const tuesday = advancePeriod(nightBefore(7, 'classroom'), S, { playerSeated: false });
    expect(tuesday.state.currentEventId).toBe('english-word-challenge');
    const before = tuesday.state;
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
