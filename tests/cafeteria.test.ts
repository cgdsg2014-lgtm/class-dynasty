import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  createInitialState,
  getAvailableActions,
  getPresentNpcIds,
  moveToLocation,
  performAction,
} from '../src/core/engine';
import { getMemoriesFor } from '../src/core/social';
import { isValidGameState, reconcileState } from '../src/core/state';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function atCafeteriaMorning(): GameState {
  let s = createInitialState(S);
  s = moveToLocation(s, S, 'corridor').state;
  s = moveToLocation(s, S, 'cafeteria').state;
  return s;
}

describe('Stage 10.x 食堂 + 午餐子阶段', () => {
  it('食堂是第 8 场景，走廊可到达；午饭时C会在食堂（不改原日程）', () => {
    expect(S.locations.cafeteria?.name).toBe('食堂');
    expect(S.locations.corridor?.exits).toContain('cafeteria');
    expect(S.locations.cafeteria?.exits).toEqual(['corridor']);
    const morning = atCafeteriaMorning();
    expect(getPresentNpcIds(morning, S)).not.toContain('npc-c');
    const afternoon = advancePeriod(morning, S, { playerSeated: false }).state;
    expect(afternoon.period).toBe('afternoon');
    expect(getPresentNpcIds(afternoon, S)).toEqual(['npc-c']);
    // 早上还没到午饭时间，不能在食堂吃午餐
    const eatAm = getAvailableActions(morning, S).find((item) => item.action.id === 'cafeteria-eat');
    expect(eatAm?.available).toBe(false);
    expect(eatAm?.reason).toContain('午饭时间在下午');
  });

  it('上午→下午自动恢复基础精力 +5；吃午餐额外 +15、不耗 AP；不吃饭不扣纪律/评价/关系', () => {
    const morning = atCafeteriaMorning();
    const beforeEnergy = morning.player.energy;
    const noon = advancePeriod(morning, S, { playerSeated: false }).state;
    expect(noon.player.energy).toBe(Math.min(100, beforeEnergy + 5));
    expect(noon.school.lunch).toMatchObject({ day: 1, status: 'available', baseRecovered: true, interactionDone: false });

    const actions = getAvailableActions(noon, S);
    expect(actions.find((item) => item.action.id === 'cafeteria-eat')?.available).toBe(true);
    expect(actions.find((item) => item.action.id === 'cafeteria-table')?.available).toBe(true);

    const ate = performAction(noon, S, 'cafeteria-eat');
    expect(ate.error).toBeNull();
    expect(ate.state.actionPoints).toBe(noon.actionPoints); // 0 AP
    expect(ate.state.player.energy).toBe(Math.min(100, noon.player.energy + 15));
    expect(ate.state.school.lunch?.status).toBe('eaten');
    expect(ate.state.school.lunch?.location).toBe('cafeteria');
    expect(performAction(ate.state, S, 'cafeteria-eat').error).toBe('今天已经吃过午餐了');
    // 午餐不计入学期评价计数
    expect(Object.keys(ate.state.semester.counts)).not.toContain('lunch');
    expect(ate.state.semester.counts.learningActivities).toBe(noon.semester.counts.learningActivities);

    // 不吃也不会受罚
    const skipped = advancePeriod(noon, S, { playerSeated: false }).state;
    expect(skipped.school.lunch?.status).toBe('skipped');
    expect(skipped.school.discipline).toBe(noon.school.discipline);
    expect(skipped.reputation).toEqual(noon.reputation);
    expect(skipped.player.energy).toBe(noon.player.energy);
  });

  it('和同学C同桌：花 1 AP，增加关系、写“同桌吃饭”记忆并计入关系证据；每天一次', () => {
    const noon = advancePeriod(atCafeteriaMorning(), S, { playerSeated: false }).state;
    const beforeC = noon.npcs.find((npc) => npc.id === 'npc-c')!;
    const beforeRelationship = noon.semester.counts.relationshipInteractions;
    const ran = performAction(noon, S, 'cafeteria-table');
    expect(ran.error).toBeNull();
    expect(ran.state.actionPoints).toBe(noon.actionPoints - 1);
    const afterC = ran.state.npcs.find((npc) => npc.id === 'npc-c')!;
    expect(afterC.affinity).toBe(beforeC.affinity + 2);
    expect(afterC.trust).toBe(beforeC.trust + 1);
    expect(getMemoriesFor(ran.state, 'npc-c').some((memory) => memory.kind === 'shared-meal')).toBe(true);
    expect(ran.state.semester.counts.relationshipInteractions).toBe(beforeRelationship + 1);
    expect(ran.state.school.lunch?.interactionDone).toBe(true);
    expect(performAction(ran.state, S, 'cafeteria-table').error).not.toBeNull();
  });

  it('新的一天重置午餐状态；旧档缺失 lunch 时可读取并补默认', () => {
    const noon = advancePeriod(atCafeteriaMorning(), S, { playerSeated: false }).state;
    const afterSchool = advancePeriod(noon, S, { playerSeated: false }).state;
    const nextMorning = advancePeriod(afterSchool, S, { playerSeated: false }).state;
    expect(nextMorning.day).toBe(2);
    expect(nextMorning.school.lunch).toMatchObject({ day: 2, status: 'available', baseRecovered: false, interactionDone: false });

    const old = JSON.parse(JSON.stringify(noon)) as GameState;
    delete (old.school as Partial<GameState['school']>).lunch;
    expect(isValidGameState(old)).toBe(true);
    const reconciled = reconcileState(old, S);
    expect(reconciled.school.lunch?.day).toBe(noon.day);
    expect(reconciled.school.lunch?.status).toBe('available');
  });
});
