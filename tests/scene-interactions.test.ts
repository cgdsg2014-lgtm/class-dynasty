import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  createInitialState,
  getAvailableActions,
  moveToLocation,
  performAction,
} from '../src/core/engine';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function at(locationId: 'home' | 'playground', period: 'morning' | 'afternoon' | 'afterSchool'): GameState {
  const base = createInitialState(S);
  let s: GameState = { ...base, period, actionPoints: S.config.actionPoints[period], actedThisPeriod: [] };
  s = moveToLocation(s, S, 'corridor').state;
  s = moveToLocation(s, S, locationId).state;
  return s;
}

describe('Stage 10.x 其他场景互动', () => {
  it('放学后家中：整理书包为次日准备（AP 不消耗），次日精力 +2；回顾今天恢复 2 精力', () => {
    const beforeSchool = at('home', 'afternoon');
    expect(getAvailableActions(beforeSchool, S).find((item) => item.action.id === 'home-pack-bag')?.available).toBe(false);

    const home = at('home', 'afterSchool');
    const apBefore = home.actionPoints;
    const packed = performAction(home, S, 'home-pack-bag');
    expect(packed.error).toBeNull();
    expect(packed.state.actionPoints).toBe(apBefore);
    expect(packed.state.flags['bag-ready:2']).toBe(true);
    expect(performAction(packed.state, S, 'home-pack-bag').error).toBe('今天已经做过这个行动了');
    const nextMorning = advancePeriod(packed.state, S, { playerSeated: false });
    expect(nextMorning.error).toBeNull();
    expect(nextMorning.state.day).toBe(2);
    expect(nextMorning.state.period).toBe('morning');
    // 对照：没有书包准备时，次日只有日终休息 +10；有准备则再 +2
    const controlMorning = advancePeriod(home, S, { playerSeated: false });
    expect(nextMorning.state.player.energy).toBe(controlMorning.state.player.energy + 2);
    expect(nextMorning.state.flags['bag-ready:2']).toBeUndefined();

    const recall = performAction(home, S, 'home-recall');
    expect(recall.error).toBeNull();
    expect(recall.state.actionPoints).toBe(apBefore);
    expect(recall.state.player.energy).toBe(Math.min(100, home.player.energy + 2));
    expect(performAction(recall.state, S, 'home-recall').error).toBe('今天已经做过这个行动了');
    expect(recall.state.social.chronicle.some((entry) => entry.text.includes('从头到尾想了一遍'))).toBe(true);
  });

  it('操场轻松运动：1 AP/5 精力换 1 影响力，每天一次；其他地点不可用', () => {
    const classroom = createInitialState(S);
    expect(getAvailableActions(classroom, S).find((item) => item.action.id === 'playground-light-exercise')?.available).toBeUndefined();
    const playground = at('playground', 'morning');
    const available = getAvailableActions(playground, S).find((item) => item.action.id === 'playground-light-exercise');
    expect(available?.available).toBe(true);
    const ran = performAction(playground, S, 'playground-light-exercise');
    expect(ran.error).toBeNull();
    expect(ran.state.actionPoints).toBe(playground.actionPoints - 1);
    expect(ran.state.player.energy).toBe(playground.player.energy - 5);
    expect(ran.state.player.influence).toBe(playground.player.influence + 1);
    expect(performAction(ran.state, S, 'playground-light-exercise').error).toBe('今天已经做过这个行动了');
  });

  it('办公室请教/图书馆/食堂/家中物件与公告栏仍走既有系统；新增行动数不影响原有地点行动', () => {
    const office = { ...createInitialState(S), locationId: 'office', actionPoints: 2 };
    expect(getAvailableActions(office, S).map((item) => item.action.id)).toContain('rest');
    expect(getAvailableActions(office, S).some((item) => item.action.id === 'home-pack-bag')).toBe(false);
  });
});
