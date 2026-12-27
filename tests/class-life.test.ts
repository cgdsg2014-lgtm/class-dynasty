import { describe, expect, it } from 'vitest';
import { advancePeriod, createInitialState, resolveEventChoice } from '../src/core/engine';
import { newChronicleEntries } from '../src/core/social';
import { classPhaseLabel, getClassBell, isLessonTime, teacherAtPodium } from '../src/core/classLife';
import { classSessionFor, CLASS_SESSIONS } from '../src/content/classLife';
import { GAME_CONTENT } from '../src/content';

describe('上下课与讲台教师状态', () => {
  it('上午/下午是上课时段，放学后是课后', () => {
    expect(isLessonTime('morning')).toBe(true);
    expect(isLessonTime('afternoon')).toBe(true);
    expect(isLessonTime('afterSchool')).toBe(false);
    expect(classPhaseLabel('morning')).toBe('上课中');
    expect(classPhaseLabel('afterSchool')).toBe('放学后');
  });

  it('上课时段班主任在教室讲台上；放学后或不在教室时不在讲台', () => {
    const base = createInitialState(GAME_CONTENT);
    expect(teacherAtPodium(base)).toBe(true); // 第 1 天上午，玩家在教室
    expect(teacherAtPodium({ ...base, period: 'afternoon' })).toBe(true);
    expect(teacherAtPodium({ ...base, period: 'afterSchool' })).toBe(false);
    expect(teacherAtPodium({ ...base, locationId: 'corridor' })).toBe(false);
    expect(teacherAtPodium({ ...base, finished: true })).toBe(false);
  });

  it('跨日=上课铃，上午→下午=下课铃，下午→放学后=放学铃', () => {
    const s = createInitialState(GAME_CONTENT);
    expect(getClassBell(s, { ...s, day: s.day + 1, period: 'morning' })).toMatchObject({ kind: 'start', title: '上课铃' });
    expect(getClassBell(s, { ...s, period: 'afternoon' })).toMatchObject({ kind: 'break', title: '下课铃' });
    expect(getClassBell({ ...s, period: 'afternoon' }, { ...s, period: 'afterSchool' })).toMatchObject({ kind: 'dismiss', title: '放学铃' });
    expect(getClassBell(s, s)).toBeNull();
    expect(getClassBell(s, { ...s, finished: true })).toBeNull();
  });

  it('每周 5 天 × 上午三节/下午三节，放学后没有课；每节课都有科目和老师台词', () => {
    expect(CLASS_SESSIONS).toHaveLength(30);
    for (let weekday = 0; weekday < 5; weekday += 1) {
      for (const period of ['morning', 'afternoon'] as const) {
        const session = classSessionFor(weekday, period);
        expect(session).not.toBeNull();
        expect(session?.subject.length).toBeGreaterThan(0);
        expect(session?.teacherLine.length).toBeGreaterThan(0);
      }
    }
    for (let weekday = 0; weekday < 5; weekday += 1) {
      expect(CLASS_SESSIONS.filter((item) => item.weekday === weekday).map((item) => item.slot)).toEqual([1, 2, 3, 4, 5, 6]);
    }
    expect(classSessionFor(0, 'afterSchool')).toBeNull();
    expect(classSessionFor(5, 'morning')).toBeNull();
  });
});


describe('课堂就座规则', () => {
  it('上课结束仍在教室且未就座：纪律 -1、担当 -1，写入教师备注与班级动态', () => {
    const base = createInitialState(GAME_CONTENT);
    const control = advancePeriod(base, GAME_CONTENT, { playerSeated: true });
    const standing = advancePeriod(base, GAME_CONTENT, { playerSeated: false });
    expect(control.error).toBeNull();
    expect(standing.error).toBeNull();
    expect(standing.state.period).toBe('afternoon');
    expect(standing.state.school.discipline).toBe(control.state.school.discipline - 1);
    expect(standing.state.reputation.leadership).toBe(control.state.reputation.leadership - 1);
    const notes = standing.state.school.teacherNotes;
    expect(notes[notes.length - 1]).toContain('上课时没有坐在座位上');
    expect(newChronicleEntries(base, standing.state).some((entry) => entry.text.includes('上课时没有坐在座位上'))).toBe(true);
    expect(newChronicleEntries(base, control.state).some((entry) => entry.text.includes('上课时没有坐在座位上'))).toBe(false);
  });

  it('就座时不罚；不在教室时不罚；放学后不罚；不传选项保持旧行为', () => {
    const base = createInitialState(GAME_CONTENT);
    const seated = advancePeriod(base, GAME_CONTENT, { playerSeated: true });
    const unspecified = advancePeriod(base, GAME_CONTENT);
    expect(seated.state.school.discipline).toBe(unspecified.state.school.discipline);
    expect(seated.state.reputation.leadership).toBe(unspecified.state.reputation.leadership);

    const corridor = { ...base, locationId: 'corridor' };
    const corridorStanding = advancePeriod(corridor, GAME_CONTENT, { playerSeated: false });
    const corridorControl = advancePeriod(corridor, GAME_CONTENT, { playerSeated: true });
    expect(corridorStanding.error).toBeNull();
    expect(corridorStanding.state.school.discipline).toBe(corridorControl.state.school.discipline);

    // 下午→放学仍是上课结束，应结算；放学后→次日早晨才是真正的课后，不罚。
    const afternoonRaw = advancePeriod(base, GAME_CONTENT, { playerSeated: true }).state;
    const afternoon = afternoonRaw.currentEventId === 'math-class-helper'
      ? resolveEventChoice(afternoonRaw, GAME_CONTENT, 'math-listen').state
      : afternoonRaw;
    const afterSchool = advancePeriod(afternoon, GAME_CONTENT, { playerSeated: true }).state;
    const afterSchoolStanding = advancePeriod(afterSchool, GAME_CONTENT, { playerSeated: false });
    const afterSchoolControl = advancePeriod(afterSchool, GAME_CONTENT, { playerSeated: true });
    expect(afterSchoolStanding.error).toBeNull();
    expect(afterSchoolStanding.state.school.discipline).toBe(afterSchoolControl.state.school.discipline);
    expect(afterSchoolStanding.state.school.teacherNotes).not.toContain('上课时没有坐在座位上，班主任提醒你下次课前回到座位。');
  });
});
