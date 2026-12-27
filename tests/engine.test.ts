import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  applyEffects,
  createInitialState,
  evaluateCondition,
  getAvailableActions,
  getDialogue,
  getPendingEvent,
  getPresentNpcIds,
  getWeekdayIndex,
  getWeekNumber,
  moveToLocation,
  performAction,
  resolveDialogueChoice,
  resolveEventChoice,
} from '../src/core/engine';
import { getPowerSummary } from '../src/core/power';
import { isValidGameState, reconcileState } from '../src/core/state';
import type { GameState, Period } from '../src/core/types';

function fresh(): GameState {
  return createInitialState(GAME_CONTENT);
}

/** 直接构造指定日期/时段的状态（不触发该时段事件；仅用于规则单元测试）。 */
function stateAt(day: number, period: Period, locationId = 'classroom'): GameState {
  const base = fresh();
  return {
    ...base,
    day,
    period,
    locationId,
    actionPoints: GAME_CONTENT.config.actionPoints[period],
    currentEventId: null,
    eventsSeen: [],
    actedThisPeriod: [],
    // Stage 8 测试夹具：按目标时段/地点模拟已到班状态，避免人为构造的跳日状态被记为缺席/迟到
    school: {
      ...base.school,
      checkedInDay: locationId === 'classroom' ? day : null,
      startedInClassroomDay: locationId === 'classroom' ? day : null,
      lateDay: null,
    },
  };
}

function findNpc(state: GameState, id: string) {
  const npc = state.npcs.find((item) => item.id === id);
  if (npc === undefined) throw new Error(`missing npc ${id}`);
  return npc;
}

describe('初始状态与日历', () => {
  it('新游戏：第 1 天周一上午、教室、AP 2、初始属性与 3 个示例 NPC', () => {
    const state = fresh();
    expect(isValidGameState(state)).toBe(true);
    expect(state.day).toBe(1);
    expect(state.period).toBe('morning');
    expect(state.locationId).toBe('classroom');
    expect(state.actionPoints).toBe(2);
    expect(state.player).toEqual({ name: '玩家', energy: 70, knowledge: 10, influence: 15 });
    expect(state.npcs.map((npc) => npc.id)).toEqual(['npc-a', 'npc-b', 'npc-c']);
    expect(state.currentEventId).toBeNull();
    expect(getWeekdayIndex(state, GAME_CONTENT)).toBe(0);
    expect(getWeekNumber(state, GAME_CONTENT)).toBe(1);
  });

  it('5 天一周：day 5 周五、day 6 进入第 2 周周一', () => {
    expect(getWeekdayIndex(stateAt(5, 'morning'), GAME_CONTENT)).toBe(4);
    expect(getWeekNumber(stateAt(5, 'morning'), GAME_CONTENT)).toBe(1);
    expect(getWeekdayIndex(stateAt(6, 'morning'), GAME_CONTENT)).toBe(0);
    expect(getWeekNumber(stateAt(6, 'morning'), GAME_CONTENT)).toBe(2);
  });
});

describe('NPC 日程与在场', () => {
  it('星期一上午：同学A、同学B 在教室；同学C 在走廊', () => {
    const morningClass = stateAt(1, 'morning', 'classroom');
    expect(getPresentNpcIds(morningClass, GAME_CONTENT)).toEqual(['npc-a', 'npc-b']);
    const morningCorridor = stateAt(1, 'morning', 'corridor');
    expect(getPresentNpcIds(morningCorridor, GAME_CONTENT)).toEqual(['npc-c']);
  });

  it('星期一下午与放学后：按日程出现在不同地点', () => {
    expect(getPresentNpcIds(stateAt(1, 'afternoon', 'classroom'), GAME_CONTENT)).toEqual(['npc-b']);
    expect(getPresentNpcIds(stateAt(1, 'afternoon', 'library'), GAME_CONTENT)).toEqual(['npc-a']);
    expect(getPresentNpcIds(stateAt(1, 'afternoon', 'playground'), GAME_CONTENT)).toEqual(['npc-c']);

    expect(getPresentNpcIds(stateAt(1, 'afterSchool', 'classroom'), GAME_CONTENT)).toEqual(['npc-c']);
    expect(getPresentNpcIds(stateAt(1, 'afterSchool', 'playground'), GAME_CONTENT)).toEqual(['npc-a']);
    expect(getPresentNpcIds(stateAt(1, 'afterSchool', 'corridor'), GAME_CONTENT)).toEqual(['npc-b']);
  });
});

describe('时段推进', () => {
  it('上午 → 下午 → 放学后 → 次日：AP 重置、日终恢复精力、actedThisPeriod 清空', () => {
    let state = fresh();
    state.actedThisPeriod = ['action:class-speech'];
    state.actionPoints = 1;

    const afternoon = advancePeriod(state, GAME_CONTENT);
    expect(afternoon.error).toBeNull();
    expect(afternoon.state.period).toBe('afternoon');
    // 第 1 天周一下午会触发数学课小帮手教师事件；中性结算后再继续推进。
    const afternoonReady = afternoon.state.currentEventId === 'math-class-helper'
      ? resolveEventChoice(afternoon.state, GAME_CONTENT, 'math-listen').state
      : afternoon.state;
    expect(afternoon.state.actionPoints).toBe(2);
    expect(afternoon.state.actedThisPeriod).toEqual([]);
    expect(afternoon.events).toContainEqual({ type: 'period-advanced', day: 1, period: 'afternoon' });
    expect(state.period).toBe('morning');

    const afterSchool = advancePeriod(afternoonReady, GAME_CONTENT);
    expect(afterSchool.error).toBeNull();
    expect(afterSchool.state.period).toBe('afterSchool');
    expect(afterSchool.state.actionPoints).toBe(1);

    const nextDay = advancePeriod(afterSchool.state, GAME_CONTENT);
    expect(nextDay.error).toBeNull();
    expect(nextDay.state.day).toBe(2);
    expect(nextDay.state.period).toBe('morning');
    // 午饭子阶段自动恢复 +5，日终休息再 +10：70 + 5 + 10 = 85
    expect(nextDay.state.player.energy).toBe(85);
    expect(nextDay.state.actionPoints).toBe(2);
    expect(nextDay.events).toContainEqual({ type: 'day-ended', day: 1 });
  });

  it('有未处理事件时拒绝推进', () => {
    const state = stateAt(5, 'morning');
    const afternoon = advancePeriod(state, GAME_CONTENT);
    expect(afternoon.state.currentEventId).toBe('weekly-council');

    const blocked = advancePeriod(afternoon.state, GAME_CONTENT);
    expect(blocked.error).toBe('请先处理当前事件');
    expect(blocked.state).toBe(afternoon.state);
  });

  it('周五下午自动触发每周班级议事会', () => {
    const result = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT);
    expect(result.state.period).toBe('afternoon');
    expect(result.state.currentEventId).toBe('weekly-council');
    expect(result.events).toContainEqual({ type: 'event-available', eventId: 'weekly-council' });
    expect(getPendingEvent(result.state, GAME_CONTENT)?.id).toBe('weekly-council');
  });

  it('周四上午自动触发随堂小测（从周三放学后跨日）', () => {
    const result = advancePeriod(stateAt(3, 'afterSchool'), GAME_CONTENT);
    expect(result.state.day).toBe(4);
    expect(result.state.period).toBe('morning');
    expect(result.state.currentEventId).toBe('weekly-quiz');
    expect(result.events).toContainEqual({ type: 'event-available', eventId: 'weekly-quiz' });
  });

  it('周一、周二、周三不触发议事会', () => {
    for (const day of [1, 2, 3]) {
      const result = advancePeriod(stateAt(day, 'morning'), GAME_CONTENT);
      expect(result.state.currentEventId).not.toBe('weekly-council');
    }
  });
});

describe('事件结算', () => {
  it('结算成功写入出现键、应用效果并清除待处理事件', () => {
    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    expect(pending.currentEventId).toBe('weekly-council');

    const resolved = resolveEventChoice(pending, GAME_CONTENT, 'observe');
    expect(resolved.error).toBeNull();
    expect(resolved.state.currentEventId).toBeNull();
    expect(resolved.state.player.influence).toBe(16);
    expect(resolved.state.eventsSeen).toContain('weekly-council@week1');
    expect(resolved.events).toEqual([
      { type: 'event-resolved', eventId: 'weekly-council', choiceId: 'observe' },
    ]);
    expect(pending.currentEventId).toBe('weekly-council');
  });

  it('不满足条件的选项被拒绝且状态不变', () => {
    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    // 初始学业 10 < 20
    const rejected = resolveEventChoice(pending, GAME_CONTENT, 'show-academic');
    expect(rejected.error).toBe('条件未满足');
    expect(rejected.state).toBe(pending);

    const noSupporters = resolveEventChoice(pending, GAME_CONTENT, 'rally-supporters');
    expect(noSupporters.error).toBe('条件未满足');
  });

  it('满足学业条件后「展示学习成果」生效', () => {
    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    pending.player.knowledge = 25;

    const resolved = resolveEventChoice(pending, GAME_CONTENT, 'show-academic');
    expect(resolved.error).toBeNull();
    expect(resolved.state.player.influence).toBe(21);
    // 上午→下午的午饭基础恢复 +5 已结算：67 + 5 = 72
    expect(resolved.state.player.energy).toBe(72);
    expect(resolved.state.eventsSeen).toContain('weekly-council@week1');
  });

  it('有支持者时「为支持者发声」生效：影响力 +5，全体信任 +2', () => {
    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    findNpc(pending, 'npc-a').affinity = 60;
    findNpc(pending, 'npc-a').trust = 50;
    // npc-b 初始 trust 45 → +2 = 47；npc-c 55 → 57
    const resolved = resolveEventChoice(pending, GAME_CONTENT, 'rally-supporters');
    expect(resolved.error).toBeNull();
    expect(resolved.state.player.influence).toBe(20);
    expect(findNpc(resolved.state, 'npc-a').trust).toBe(52);
    expect(findNpc(resolved.state, 'npc-b').trust).toBe(47);
    expect(findNpc(resolved.state, 'npc-c').trust).toBe(57);
  });

  it('每周事件在下一周可再次触发（出现键按周区分）', () => {
    const week1 = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    const resolved1 = resolveEventChoice(week1, GAME_CONTENT, 'observe');
    expect(resolved1.state.eventsSeen).toContain('weekly-council@week1');

    // day 10 = 第 2 周周五
    const week2Morning = { ...stateAt(10, 'morning'), eventsSeen: resolved1.state.eventsSeen };
    const week2Afternoon = advancePeriod(week2Morning, GAME_CONTENT);
    expect(week2Afternoon.state.currentEventId).toBe('weekly-council');

    const resolved2 = resolveEventChoice(week2Afternoon.state, GAME_CONTENT, 'observe');
    expect(resolved2.state.eventsSeen).toContain('weekly-council@week2');
  });

  it('随堂小测按选项结算', () => {
    const pending = advancePeriod(stateAt(3, 'afterSchool'), GAME_CONTENT).state;
    expect(pending.currentEventId).toBe('weekly-quiz');
    const resolved = resolveEventChoice(pending, GAME_CONTENT, 'guess');
    expect(resolved.error).toBeNull();
    expect(resolved.state.player.knowledge).toBe(12);
    // 从第 3 天放学后跨到第 4 天上午：先恢复 10 点精力（70 → 80），再 -1
    expect(resolved.state.player.energy).toBe(79);
    expect(resolved.state.eventsSeen).toContain('weekly-quiz@week1');
  });

  it('无待处理事件或非法选项时拒绝', () => {
    const state = fresh();
    expect(resolveEventChoice(state, GAME_CONTENT, 'observe').error).toBe('当前没有待处理事件');

    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    const bad = resolveEventChoice(pending, GAME_CONTENT, 'nope');
    expect(bad.error).toBe('事件选项不存在');
    expect(bad.state).toBe(pending);
  });
});

describe('地点移动', () => {
  it('沿出口移动成功且不消耗行动点', () => {
    const state = fresh();
    const toCorridor = moveToLocation(state, GAME_CONTENT, 'corridor');
    expect(toCorridor.error).toBeNull();
    expect(toCorridor.state.locationId).toBe('corridor');
    expect(toCorridor.state.actionPoints).toBe(state.actionPoints);
    expect(toCorridor.events).toEqual([{ type: 'moved', locationId: 'corridor' }]);

    const toLibrary = moveToLocation(toCorridor.state, GAME_CONTENT, 'library');
    expect(toLibrary.error).toBeNull();
    expect(toLibrary.state.locationId).toBe('library');
    expect(state.locationId).toBe('classroom');
  });

  it('非相邻地点、未知地点会被拒绝；原地移动为空操作', () => {
    const state = fresh();
    const denied = moveToLocation(state, GAME_CONTENT, 'library');
    expect(denied.error).toContain('无法从');
    expect(denied.state).toBe(state);

    expect(moveToLocation(state, GAME_CONTENT, 'nowhere').error).toContain('地点不存在');
    const same = moveToLocation(state, GAME_CONTENT, 'classroom');
    expect(same.error).toBeNull();
    expect(same.events).toEqual([]);
  });
});

describe('地点行动', () => {
  it('教室上午可用行动：休息片刻、班级发言；图书馆专属行动不可见', () => {
    const actions = getAvailableActions(fresh(), GAME_CONTENT);
    expect(actions.map((item) => item.action.id).sort()).toEqual(['class-speech', 'rest']);
    expect(actions.every((item) => item.available)).toBe(true);
  });

  it('班级发言消耗 AP 并应用效果；同一时段不能重复', () => {
    const state = fresh();
    const result = performAction(state, GAME_CONTENT, 'class-speech');
    expect(result.error).toBeNull();
    expect(result.state.player.influence).toBe(19);
    expect(result.state.player.knowledge).toBe(11);
    expect(result.state.player.energy).toBe(67);
    expect(result.state.actionPoints).toBe(1);
    expect(result.state.actedThisPeriod).toEqual(['action:class-speech']);
    expect(result.events).toEqual([{ type: 'action-performed', actionId: 'class-speech' }]);
    expect(state.actionPoints).toBe(2);

    const again = performAction(result.state, GAME_CONTENT, 'class-speech');
    expect(again.error).toBe('本时段已执行过');
    expect(again.state).toBe(result.state);
  });

  it('图书馆自习：只在该地点可见，并检查精力门槛', () => {
    const library = stateAt(1, 'morning', 'library');
    const actions = getAvailableActions(library, GAME_CONTENT);
    expect(actions.map((item) => item.action.id).sort()).toEqual([
    'library-borrow',
    'library-read-share',
    'library-research',
    'library-study-group',
    'rest',
    'study-library',
  ]);
    expect(actions.find((item) => item.action.id === 'study-library')?.available).toBe(true);

    const result = performAction(library, GAME_CONTENT, 'study-library');
    expect(result.error).toBeNull();
    expect(result.state.player.knowledge).toBe(14);
    expect(result.state.player.energy).toBe(67);
    expect(result.state.actionPoints).toBe(1);

    const tired = { ...library, player: { ...library.player, energy: 5 } };
    const availability = getAvailableActions(tired, GAME_CONTENT).find(
      (item) => item.action.id === 'study-library',
    );
    expect(availability?.available).toBe(false);
    expect(availability?.reason).toBe('条件未满足');
    expect(performAction(tired, GAME_CONTENT, 'study-library').error).toBe('条件未满足');
  });

  it('行动点不足时不可用', () => {
    const state = { ...fresh(), actionPoints: 0 };
    const availability = getAvailableActions(state, GAME_CONTENT).find(
      (item) => item.action.id === 'class-speech',
    );
    expect(availability?.available).toBe(false);
    expect(availability?.reason).toBe('行动点不足');
    expect(performAction(state, GAME_CONTENT, 'class-speech').error).toBe('行动点不足');
  });

  it('休息片刻在任意地点可用；精力截断到 100', () => {
    const rooftop = stateAt(1, 'morning', 'rooftop');
    expect(getAvailableActions(rooftop, GAME_CONTENT).map((item) => item.action.id).sort()).toEqual([
      'rest',
      'rooftop-reflect',
    ]);

    const nearlyFull = { ...rooftop, player: { ...rooftop.player, energy: 98 } };
    const result = performAction(nearlyFull, GAME_CONTENT, 'rest');
    expect(result.error).toBeNull();
    expect(result.state.player.energy).toBe(100);
    expect(result.state.actionPoints).toBe(1);
  });

  it('未知行动、地点不符、事件待处理时拒绝', () => {
    const state = fresh();
    expect(performAction(state, GAME_CONTENT, 'nope').error).toBe('行动不存在');
    expect(performAction(state, GAME_CONTENT, 'study-library').error).toBe('不在可用地点');

    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    expect(performAction(pending, GAME_CONTENT, 'rest').error).toBe('请先处理当前事件');
  });
});

describe('NPC 对话', () => {
  it('对话选项按条件显示可用性', () => {
    const view = getDialogue(fresh(), GAME_CONTENT, 'npc-a');
    expect(view.available).toBe(true);
    expect(view.dialogue?.id).toBe('dialogue-npc-a');

    const chat = view.choices.find((item) => item.choice.id === 'chat');
    const study = view.choices.find((item) => item.choice.id === 'study-together');
    const support = view.choices.find((item) => item.choice.id === 'ask-support');
    expect(chat?.available).toBe(true);
    expect(study?.available).toBe(true); // trust 50 >= 50
    expect(support?.available).toBe(false); // affinity 50 < 55
    expect(support?.reason).toBe('条件未满足');
  });

  it('闲聊应用目标效果、扣 AP 并限制每时段一次', () => {
    const state = fresh();
    const result = resolveDialogueChoice(state, GAME_CONTENT, 'npc-a', 'chat');
    expect(result.error).toBeNull();
    expect(findNpc(result.state, 'npc-a').affinity).toBe(54);
    expect(findNpc(result.state, 'npc-b').affinity).toBe(35);
    expect(result.state.player.energy).toBe(69);
    expect(result.state.actionPoints).toBe(1);
    expect(result.state.actedThisPeriod).toEqual(['dialogue:npc-a']);
    expect(result.events).toEqual([
      { type: 'dialogue-choice', npcId: 'npc-a', choiceId: 'chat' },
    ]);
    expect(state.actionPoints).toBe(2);

    const again = resolveDialogueChoice(result.state, GAME_CONTENT, 'npc-a', 'chat');
    expect(again.error).toBe('本时段已与该同学交流过');
    expect(again.state).toBe(result.state);
  });

  it('不在场的 NPC 不能对话', () => {
    const view = getDialogue(fresh(), GAME_CONTENT, 'npc-c');
    expect(view.available).toBe(false);
    expect(view.reason).toContain('不在当前地点');
    expect(resolveDialogueChoice(fresh(), GAME_CONTENT, 'npc-c', 'chat').error).toContain(
      '不在当前地点',
    );
  });

  it('请求支持满足条件后生效；目标只影响当前 NPC', () => {
    const state = fresh();
    findNpc(state, 'npc-a').affinity = 55;
    findNpc(state, 'npc-a').trust = 50;

    const result = resolveDialogueChoice(state, GAME_CONTENT, 'npc-a', 'ask-support');
    expect(result.error).toBeNull();
    expect(findNpc(result.state, 'npc-a').affinity).toBe(58);
    expect(findNpc(result.state, 'npc-a').trust).toBe(55);
    expect(findNpc(result.state, 'npc-b').trust).toBe(45);
    expect(findNpc(result.state, 'npc-c').trust).toBe(55);
    expect(result.state.player.influence).toBe(17);
  });

  it('行动点不足时对话选项不可用', () => {
    const state = { ...fresh(), actionPoints: 0 };
    const view = getDialogue(state, GAME_CONTENT, 'npc-a');
    expect(view.available).toBe(true);
    expect(view.choices.every((item) => !item.available)).toBe(true);
    expect(view.choices[0]?.reason).toBe('行动点不足');
    expect(resolveDialogueChoice(state, GAME_CONTENT, 'npc-a', 'chat').error).toBe('行动点不足');
  });

  it('事件待处理时不能对话', () => {
    const pending = advancePeriod(stateAt(5, 'morning'), GAME_CONTENT).state;
    const view = getDialogue(pending, GAME_CONTENT, 'npc-a');
    expect(view.available).toBe(false);
    expect(view.reason).toBe('请先处理当前事件');
  });

  it('未知 NPC 给出可读原因', () => {
    const view = getDialogue(fresh(), GAME_CONTENT, 'npc-x');
    expect(view.available).toBe(false);
    expect(view.reason).toBe('该角色没有可用的对话内容');
  });
});

describe('条件、效果与阵营', () => {
  it('条件组合（all/any/not）、flag 与 supportersAtLeast', () => {
    const state = fresh();
    state.flags = { met: true, favors: 2 };
    state.actionPoints = 1;

    expect(evaluateCondition({ type: 'statAtLeast', stat: 'energy', value: 70 }, state, GAME_CONTENT)).toBe(true);
    expect(evaluateCondition({ type: 'statAtMost', stat: 'knowledge', value: 5 }, state, GAME_CONTENT)).toBe(false);
    expect(evaluateCondition({ type: 'flagEquals', key: 'met', value: true }, state, GAME_CONTENT)).toBe(true);
    expect(evaluateCondition({ type: 'flagAtLeast', key: 'favors', value: 2 }, state, GAME_CONTENT)).toBe(true);
    expect(evaluateCondition({ type: 'actionPointsAtLeast', value: 1 }, state, GAME_CONTENT)).toBe(true);
    expect(evaluateCondition({ type: 'supportersAtLeast', value: 1 }, state, GAME_CONTENT)).toBe(false);
    expect(
      evaluateCondition(
        {
          type: 'all',
          conditions: [
            { type: 'statAtLeast', stat: 'energy', value: 50 },
            { type: 'not', condition: { type: 'flagEquals', key: 'met', value: false } },
          ],
        },
        state,
        GAME_CONTENT,
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { type: 'any', conditions: [{ type: 'statAtLeast', stat: 'influence', value: 99 }, { type: 'flagAtLeast', key: 'favors', value: 1 }] },
        state,
        GAME_CONTENT,
      ),
    ).toBe(true);
  });

  it('npcAffinityAtLeast / npcTrustAtLeast 依赖对话目标上下文', () => {
    const state = fresh();
    const condition = { type: 'npcTrustAtLeast' as const, value: 50 };
    expect(evaluateCondition(condition, state, GAME_CONTENT, { npcId: 'npc-a' })).toBe(true);
    expect(evaluateCondition(condition, state, GAME_CONTENT, { npcId: 'npc-b' })).toBe(false);
    expect(evaluateCondition(condition, state, GAME_CONTENT)).toBe(false);
  });

  it('applyEffects：数值截断、all 目标、flag 累加、未知目标忽略', () => {
    const state = fresh();
    state.player.energy = 99;
    state.player.knowledge = 1;

    const next = applyEffects(state, [
      { type: 'stat', stat: 'energy', delta: 10 },
      { type: 'stat', stat: 'knowledge', delta: -5 },
      { type: 'trust', npcId: 'all', delta: 3 },
      { type: 'affinity', npcId: 'npc-missing', delta: 10 },
      { type: 'setFlag', key: 'met', value: true },
      { type: 'addFlag', key: 'favors', delta: 2 },
      { type: 'addFlag', key: 'favors', delta: 3 },
      { type: 'stat', stat: 'influence', delta: 4 },
    ]);

    expect(next.player.energy).toBe(100);
    expect(next.player.knowledge).toBe(0);
    expect(next.player.influence).toBe(19);
    expect(next.npcs.every((npc) => npc.trust === (npc.id === 'npc-a' ? 53 : npc.id === 'npc-b' ? 48 : 58))).toBe(true);
    expect(next.flags).toEqual({ met: true, favors: 5 });
    expect(state.player.energy).toBe(99);
    expect(state.flags).toEqual({});
  });

  it('阵营派生：支持者 / 观望者 / 反对者与话事权合计', () => {
    const state = fresh();
    findNpc(state, 'npc-a').affinity = 60;
    findNpc(state, 'npc-a').trust = 50; // supporter
    findNpc(state, 'npc-b').affinity = 25;
    findNpc(state, 'npc-b').trust = 35; // opponent
    findNpc(state, 'npc-c').affinity = 59;
    findNpc(state, 'npc-c').trust = 50; // neutral

    const summary = getPowerSummary(state, GAME_CONTENT);
    expect(summary.supporterCount).toBe(1);
    expect(summary.opponentCount).toBe(1);
    expect(summary.neutralCount).toBe(1);
    expect(summary.supporters.map((npc) => npc.id)).toEqual(['npc-a']);
    expect(summary.opponents.map((npc) => npc.id)).toEqual(['npc-b']);
    expect(summary.neutrals.map((npc) => npc.id)).toEqual(['npc-c']);
    expect(summary.supporterClout).toBe(40);
  });
});

describe('内容变更兼容 reconcileState', () => {
  it('补缺失 NPC、重置失效地点、清除失效事件、按当前时段截断 AP，并保留未知 NPC', () => {
    const state = fresh();
    state.locationId = 'old-place';
    state.currentEventId = 'old-event';
    state.actionPoints = 99;
    state.npcs = [
      { id: 'npc-a', name: '同学A', affinity: 70, trust: 60, clout: 40, respect: 50 },
      { id: 'npc-old', name: '旧同学', affinity: 30, trust: 30, clout: 10, respect: 50 },
    ];

    const reconciled = reconcileState(state, GAME_CONTENT);
    expect(reconciled.locationId).toBe('classroom');
    expect(reconciled.currentEventId).toBeNull();
    expect(reconciled.actionPoints).toBe(2);
    expect(reconciled.npcs.map((npc) => npc.id)).toEqual(['npc-a', 'npc-old', 'npc-b', 'npc-c']);
    expect(findNpc(reconciled, 'npc-old').name).toBe('旧同学');
    expect(findNpc(reconciled, 'npc-a').affinity).toBe(70);
    expect(isValidGameState(reconciled)).toBe(true);
  });
});
