import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { advancePeriod, applyEffects, createInitialState, getDialogue, moveToLocation, resolveDialogueChoice } from '../src/core/engine';
import { SOCIAL_CHRONICLE_LIMIT } from '../src/core/defaults';
import { addChronicle, computeNpcPlan, getTieWarmth, newChronicleEntries } from '../src/core/social';
import { getPowerSummary } from '../src/core/power';
import { recordSupportPledge } from '../src/core/politics';
import type { GameState } from '../src/core/types';

function fresh(): GameState {
  return createInitialState(GAME_CONTENT);
}

function npc(state: GameState, id: string) {
  return state.npcs.find((item) => item.id === id)!;
}

function fillChronicle(state: GameState, count: number): GameState {
  let next = state;
  for (let i = 0; i < count; i += 1) {
    next = addChronicle(next, 'interaction', `旧动态 ${i}`, next.day, next.period);
  }
  return next;
}

describe('Stage 9 核心修复：班级动态反馈 / 支持口径 / 请求支持', () => {
  it('班级动态达到上限后仍能识别新增条目（长度差为 0 时）', () => {
    const base = fillChronicle(fresh(), SOCIAL_CHRONICLE_LIMIT);
    const after = addChronicle(base, 'quest', '新结果：委托完成');
    expect(after.social.chronicle.length).toBe(SOCIAL_CHRONICLE_LIMIT);
    expect(after.social.chronicle.length - base.social.chronicle.length).toBe(0);
    const added = newChronicleEntries(base, after);
    expect(added).toHaveLength(1);
    expect(added[0]?.text).toBe('新结果：委托完成');
  });

  it('一次新增多条动态（达到上限）也能全部识别', () => {
    const base = fillChronicle(fresh(), SOCIAL_CHRONICLE_LIMIT);
    let after = addChronicle(base, 'interaction', '新动态一');
    after = addChronicle(after, 'quest', '新动态二');
    expect(newChronicleEntries(base, after).map((e) => e.text)).toEqual(['新动态一', '新动态二']);
  });

  it('B 永远不会被算作支持者；已承诺的 A/C 会被算作支持者', () => {
    let s = fresh();
    npc(s, 'npc-b').affinity = 100;
    npc(s, 'npc-b').trust = 100;
    npc(s, 'npc-a').affinity = 20;
    npc(s, 'npc-a').trust = 20;
    expect(getPowerSummary(s, GAME_CONTENT).supporters.map((n) => n.id)).not.toContain('npc-b');
    s = recordSupportPledge(s, 'npc-a', GAME_CONTENT);
    expect(getPowerSummary(s, GAME_CONTENT).supporters.map((n) => n.id)).toContain('npc-a');
    expect(getPowerSummary(s, GAME_CONTENT).supporterCount).toBe(1);
  });

  it('请求支持只在竞选期可用，B 会被明确拒绝，同一届不能重复刷', () => {
    let s = fresh();
    npc(s, 'npc-a').affinity = 60;
    npc(s, 'npc-a').trust = 60;
    npc(s, 'npc-b').affinity = 60;
    npc(s, 'npc-b').trust = 60;
    const bView = getDialogue(s, GAME_CONTENT, 'npc-b');
    const bChoice = bView.choices.find((c) => c.choice.id === 'ask-support');
    expect(bChoice?.available).toBe(false);
    expect(bChoice?.reason).toContain('竞选对手');
    expect(resolveDialogueChoice(s, GAME_CONTENT, 'npc-b', 'ask-support').error).toContain('竞选对手');

    const aView = getDialogue(s, GAME_CONTENT, 'npc-a');
    const aChoice = aView.choices.find((c) => c.choice.id === 'ask-support');
    expect(aChoice?.available).toBe(true);
    const pledged = recordSupportPledge(s, 'npc-a', GAME_CONTENT);
    const afterView = getDialogue(pledged, GAME_CONTENT, 'npc-a');
    const again = afterView.choices.find((c) => c.choice.id === 'ask-support');
    expect(again?.available).toBe(false);
    expect(again?.reason).toContain('已经答应支持你');

    const term = { ...s, politics: { ...s.politics, phase: 'term' as const, holder: 'npc-b' as const } };
    const termChoice = getDialogue(term, GAME_CONTENT, 'npc-a').choices.find((c) => c.choice.id === 'ask-support');
    expect(termChoice?.available).toBe(false);
    expect(termChoice?.reason).toContain('竞选期间');
  });
});


describe('Stage 9 内容升级：个性对话 / 新委托 / 新事件 / 自主计划可达', () => {
  it('问候语会随着委托状态和关系切换，而不是永远同一句', () => {
    let s = fresh();
    const baseText = getDialogue(s, GAME_CONTENT, 'npc-a').dialogue?.text;
    expect(getDialogue(s, GAME_CONTENT, 'npc-a').greeting).toBeNull();

    s = resolveDialogueChoice(s, GAME_CONTENT, 'npc-a', 'accept-notes').state;
    const greeting = getDialogue(s, GAME_CONTENT, 'npc-a').greeting;
    expect(greeting).not.toBeNull();
    expect(greeting).not.toBe(baseText);

    const lowReliability = { ...fresh(), reputation: { ...fresh().reputation, reliability: 30 } };
    npc(lowReliability, 'npc-a').affinity = 70;
    npc(lowReliability, 'npc-a').trust = 70;
    expect(getDialogue(lowReliability, GAME_CONTENT, 'npc-a').greeting).toContain('上次约好的事');
  });

  it('新效果：respect / reputation / mood 会真实写进状态并截断到 0..100', () => {
    const s = fresh();
    const next = applyEffects(s, [
      { type: 'respect', npcId: 'npc-a', delta: 7 },
      { type: 'reputation', key: 'empathy', delta: -60 },
      { type: 'mood', npcId: 'npc-c', delta: 9 },
    ]);
    expect(npc(next, 'npc-a').respect).toBe(62);
    expect(next.reputation.empathy).toBe(0);
    expect(next.social.moods['npc-c']).toBe(67);
  });

  it('新委托可由对应 NPC 接取并推进（B的「和C聊一次竞选」）', () => {
    let s = fresh();
    const view = getDialogue(s, GAME_CONTENT, 'npc-b');
    const accept = view.choices.find((item) => item.choice.id === 'accept-court');
    expect(accept?.available).toBe(true);
    s = resolveDialogueChoice(s, GAME_CONTENT, 'npc-b', 'accept-court').state;
    expect(s.quests.find((q) => q.id === 'quest-b-court')?.status).toBe('active');
    const beforeTie = getTieWarmth(s, 'npc-b', 'npc-c');
    s = moveToLocation(s, GAME_CONTENT, 'corridor').state; // C 上午在走廊
    s = resolveDialogueChoice(s, GAME_CONTENT, 'npc-c', 'c-listen').state;
    expect(s.quests.find((q) => q.id === 'quest-b-court')?.status).toBe('completed');
    expect(getTieWarmth(s, 'npc-b', 'npc-c')).toBe(beforeTie + 6);
  });

  it('B-C 关系达到新的放学后阈值后，C 会主动去找 B（不再死分支）', () => {
    let s = { ...fresh() };
    // 合法的内容增温路径：B的委托(+6) + C的委托(+4) + 小聚(+2) 可以把 B-C 从 44 提到 56；
    // 这里直接构造出该关系温度，验证计划分支本身可达。
    s = {
      ...s,
      social: {
        ...s.social,
        ties: s.social.ties.map((tie) =>
          tie.a === 'npc-b' && tie.b === 'npc-c' ? { ...tie, warmth: 56 } : tie,
        ),
      },
    };
    const plan = computeNpcPlan(s, GAME_CONTENT, GAME_CONTENT.npcs['npc-c']!, 1, 'afterSchool');
    expect(plan.locationId).toBe('corridor');
    expect(plan.reason).toContain('同学B');
  });

  it('新事件「值日表」与「黑板报」在满足条件时于指定时段触发', () => {
    // 周二上午：玩家守信≥55 且有一位支持者
    let tuesday = fresh();
    tuesday = { ...tuesday, day: 1, period: 'afterSchool', currentEventId: null, eventsSeen: [] };
    npc(tuesday, 'npc-a').affinity = 65;
    npc(tuesday, 'npc-a').trust = 60;
    tuesday = { ...tuesday, reputation: { ...tuesday.reputation, reliability: 55 } };
    tuesday = advancePeriod(tuesday, GAME_CONTENT).state;
    expect(tuesday.currentEventId).toBe('duty-roster');

    // 周三下午：体谅≥55 且有一位支持者；跳过周二事件与周三其他状态
    let wednesday = fresh();
    wednesday = {
      ...wednesday,
      day: 3,
      period: 'morning',
      currentEventId: null,
      eventsSeen: ['duty-roster@once', 'week-1'],
      locationId: 'classroom',
      actionPoints: 2,
      actedThisPeriod: [],
    };
    npc(wednesday, 'npc-a').affinity = 65;
    npc(wednesday, 'npc-a').trust = 60;
    wednesday = { ...wednesday, reputation: { ...wednesday.reputation, empathy: 55 } };
    wednesday = advancePeriod(wednesday, GAME_CONTENT).state;
    expect(wednesday.currentEventId).toBe('blackboard-wall');
  });
});
