import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advanceClockMinutes,
  advancePeriod,
  createInitialState,
  getAvailableActions,
  getPresentNpcIds,
  moveToLocation,
  sleepToNextDay,
  resolveEventChoice,
} from '../src/core/engine';
import { getClockMinutes } from '../src/core/clock';
import { declareCandidacy } from '../src/core/politics';
import { skipTutorial } from '../src/core/tutorial';
import { classSessionAt } from '../src/content/classLife';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function clock(monutes: number, patch: Partial<GameState> = {}): GameState {
  const base = createInitialState(S);
  return { ...base, clockMinutes: monutes, ...patch };
}

describe('Stage 1.0.x：连续游戏时钟', () => {
  it('初始 07:30；现实分钟推进到 08:00 不改变 AP/精力，课程按六节表读取', () => {
    const base = createInitialState(S);
    expect(getClockMinutes(base)).toBe(450);
    const r = advanceClockMinutes(base, S, 30);
    expect(r.error).toBeNull();
    expect(getClockMinutes(r.state)).toBe(480);
    expect(r.state.period).toBe('morning');
    expect(r.state.actionPoints).toBe(base.actionPoints);
    expect(r.state.player.energy).toBe(base.player.energy);
    expect(classSessionAt(0, 480)?.subject).toBe('语文');
    expect(classSessionAt(0, 480)?.slot).toBe(1);
  });

  it('11:30 开始午餐基础 +5；12:30 未吃记 skipped；不刷新 AP/不额外扣精力', () => {
    let s = moveToLocation(createInitialState(S), S, 'corridor').state;
    s = moveToLocation(s, S, 'cafeteria').state;
    const baseEnergy = s.player.energy;
    const baseAp = s.actionPoints;
    const atLunch = advanceClockMinutes(s, S, 4 * 60);
    expect(atLunch.error).toBeNull();
    expect(getClockMinutes(atLunch.state)).toBe(690);
    expect(atLunch.state.period).toBe('morning');
    expect(atLunch.state.school.lunch?.status).toBe('available');
    expect(atLunch.state.player.energy).toBe(Math.min(100, baseEnergy + 5));
    expect(atLunch.state.actionPoints).toBe(baseAp);
    // 11:30–12:30 窗口内，食堂和同桌可用，C 在食堂
    expect(getAvailableActions(atLunch.state, S).find((item) => item.action.id === 'cafeteria-eat')?.available).toBe(true);
    expect(getAvailableActions(atLunch.state, S).find((item) => item.action.id === 'cafeteria-table')?.available).toBe(true);
    expect(getPresentNpcIds(atLunch.state, S)).toContain('npc-c');
    const afterLunch = advanceClockMinutes(atLunch.state, S, 60);
    expect(getClockMinutes(afterLunch.state)).toBe(750);
    expect(afterLunch.state.school.lunch?.status).toBe('skipped');
    expect(afterLunch.state.period).toBe('morning');
    expect(afterLunch.state.actionPoints).toBe(baseAp);
    expect(afterLunch.state.school.discipline).toBe(atLunch.state.school.discipline);
  });

  it('13:30 自动进入下午、16:00 自动进入课后；AP 只在规则阶段边界发放', () => {
    const morning = createInitialState(S);
    const afternoon = advanceClockMinutes(morning, S, 6 * 60); // 07:30→13:30
    expect(afternoon.error).toBeNull();
    expect(getClockMinutes(afternoon.state)).toBe(810);
    expect(afternoon.state.period).toBe('afternoon');
    expect(afternoon.state.actionPoints).toBe(2);
    expect(afternoon.state.school.lunch?.status).toBe('skipped');
    const afternoonReady = afternoon.state.currentEventId === 'math-class-helper'
      ? resolveEventChoice(afternoon.state, S, 'math-listen').state
      : afternoon.state;
    const evening = advanceClockMinutes(afternoonReady, S, 150); // 13:30→16:00
    expect(evening.error).toBeNull();
    expect(getClockMinutes(evening.state)).toBe(960);
    expect(evening.state.period).toBe('afterSchool');
    expect(evening.state.actionPoints).toBe(1);
  });

  it('22:00 自动睡觉：进入下一天 07:30，恢复日终精力并重置 AP；不补算离线时间', () => {
    const evening = clock(960, { period: 'afterSchool', actionPoints: 1, player: { ...createInitialState(S).player, energy: 40 } });
    const next = advanceClockMinutes(evening, S, 6 * 60); // 16:00→22:00
    expect(next.error).toBeNull();
    expect(next.state.day).toBe(2);
    expect(next.state.period).toBe('morning');
    expect(next.state.actionPoints).toBe(2);
    expect(getClockMinutes(next.state)).toBe(450);
    expect(next.state.player.energy).toBe(50);
  });

  it('18:00 后可主动睡觉；未到 18:00 或不在课后时段拒绝；手动 Next 仍设置时钟', () => {
    const early = clock(960, { period: 'afterSchool', actionPoints: 1 });
    expect(sleepToNextDay(early, S).error).toContain('18:00');
    const night = clock(1080, { period: 'afterSchool', actionPoints: 1 });
    const slept = sleepToNextDay(night, S);
    expect(slept.error).toBeNull();
    expect(slept.state.day).toBe(2);
    expect(getClockMinutes(slept.state)).toBe(450);
    const morning = clock(450);
    expect(sleepToNextDay(morning, S).error).toContain('还没到睡觉时间');

    const manual = advancePeriod(createInitialState(S), S);
    expect(getClockMinutes(manual.state)).toBe(810);
    expect(manual.state.period).toBe('afternoon');
  });

  it('第二周周一下午 13:30 自动进入下午时，数学课小帮手在教室触发；教师事件暂停时钟', () => {
    const base = createInitialState(S);
    let s: GameState = {
      ...base,
      day: 6,
      period: 'morning',
      clockMinutes: 809,
      locationId: 'classroom',
      actionPoints: 2,
      currentEventId: null,
      actedThisPeriod: [],
      eventsSeen: [],
    };
    const r = advanceClockMinutes(s, S, 1);
    expect(r.error).toBeNull();
    expect(getClockMinutes(r.state)).toBe(810);
    expect(r.state.period).toBe('afternoon');
    expect(r.state.currentEventId).toBe('math-class-helper');
    expect(r.state.flags['teacher-events:week2']).toBeUndefined();
  });

  it('竞选日 16:00 进入课后先不投票，18:00 正式放学时才自动结算第 3 天选举', () => {
    let s = skipTutorial(createInitialState(S));
    const declared = declareCandidacy(s, S, 'study');
    expect(declared.error).toBeNull();
    s = {
      ...declared.state,
      day: 3,
      period: 'afterSchool',
      clockMinutes: 960,
      actionPoints: 1,
      currentEventId: null,
      eventsSeen: [],
      actedThisPeriod: [],
    };
    const at17 = advanceClockMinutes(s, S, 60);
    expect(getClockMinutes(at17.state)).toBe(1020);
    expect(at17.state.politics.lastElection).toBeNull();
    const at18 = advanceClockMinutes(at17.state, S, 60);
    expect(getClockMinutes(at18.state)).toBe(1080);
    expect(at18.state.politics.lastElection?.term).toBe(1);
  });
});
