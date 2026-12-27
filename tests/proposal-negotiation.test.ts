import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState, performAction } from '../src/core/engine';
import { previewProposal, proposePolicy } from '../src/core/council';
import { performClassService as performServiceInPolitics } from '../src/core/politics';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function classroomState(): GameState {
  const base = createInitialState(S);
  return {
    ...base,
    locationId: 'classroom',
    actionPoints: 2,
    player: { ...base.player, energy: 80 },
    npcs: base.npcs.map((npc) => ({ ...npc, affinity: 90, trust: 90, respect: 90 })),
    politics: { ...base.politics, holder: 'player', phase: 'term' },
    currentEventId: null,
    actedThisPeriod: [],
  };
}

describe('智斗 Step 3：提案条款折中', () => {
  it('同一提案有原方案/折中版；折中版会改变逐人倾向并显示在预览里', () => {
    const state = classroomState();
    for (const id of ['study-sprint', 'fair-duty', 'sports-festival'] as const) {
      const original = previewProposal(state, S, id);
      const compromise = previewProposal(state, S, id, true);
      expect(original).toHaveLength(3);
      expect(compromise).toHaveLength(3);
      expect(compromise.some((vote, index) => vote.score !== original[index]?.score)).toBe(true);
      if (id !== 'sports-festival') {
        const bOriginal = original.find((vote) => vote.npcId === 'npc-b')!;
        const bCompromise = compromise.find((vote) => vote.npcId === 'npc-b')!;
        expect(bCompromise.score).toBeGreaterThan(bOriginal.score);
      }
      expect(compromise.every((vote) => vote.reason.includes('折中版'))).toBe(true);
    }
  });

  it('折中版通过后记入 compromisedPolicies，效果变弱：运动政策只加 2 心情，fair-duty 只加守信', () => {
    const s = classroomState();
    const originalMoods = { ...s.social.moods };
    const proposed = proposePolicy(s, S, 'sports-festival', true);
    expect(proposed.error).toBeNull();
    const passed = proposed.state;
    expect(passed.council.policies).toContain('sports-festival');
    expect(passed.council.compromisedPolicies).toContain('sports-festival');
    expect(passed.council.lastProposal?.compromised).toBe(true);
    expect(passed.council.lastProposal?.summary).toContain('缩短版');
    // 折中版通过时给的即时心情是 +2（原方案在同类高关系状态下为 +4）
    for (const id of ['npc-a', 'npc-b', 'npc-c']) {
      expect(passed.social.moods[id]).toBe((originalMoods[id] ?? 0) + 2);
    }
    const originalResult = proposePolicy(classroomState(), S, 'sports-festival', false);
    for (const id of ['npc-a', 'npc-b', 'npc-c']) {
      expect(originalResult.state.social.moods[id]).toBe((originalMoods[id] ?? 0) + 4);
    }

    // fair-duty 折中版：服务只获得守信额外 +1，不再额外给体谅/好感
    const serviceState: GameState = {
      ...classroomState(),
      council: { ...classroomState().council, policies: ['fair-duty'], compromisedPolicies: ['fair-duty'] },
    };
    const served = performServiceInPolitics(serviceState, S);
    expect(served.error).toBeNull();
    // 基础服务：守信+2、体谅+2、全体好感+1；折中版只多守信+1
    expect(served.state.reputation.reliability).toBe(serviceState.reputation.reliability + 3);
    expect(served.state.reputation.empathy).toBe(serviceState.reputation.empathy + 2);
    expect(served.state.npcs[0]?.affinity).toBe((serviceState.npcs[0]?.affinity ?? 0) + 1);
  });

  it('原方案保持完整效果；学习政策折中版每天只触发一次额外学业', () => {
    const s = classroomState();
    const original = proposePolicy(s, S, 'fair-duty', false);
    expect(original.error).toBeNull();
    expect(original.state.council.compromisedPolicies).not.toContain('fair-duty');
    expect(original.state.council.lastProposal?.compromised).toBe(false);
    // 直接构造已生效政策的课堂状态，验证原方案 vs 折中版的 fair-duty 差异
    const fullServiceState: GameState = {
      ...classroomState(),
      council: { ...classroomState().council, policies: ['fair-duty'], compromisedPolicies: [] },
    };
    const fullServed = performServiceInPolitics(fullServiceState, S);
    expect(fullServed.state.reputation.empathy).toBe(fullServiceState.reputation.empathy + 3);
    expect(fullServed.state.npcs[0]?.affinity).toBe((fullServiceState.npcs[0]?.affinity ?? 0) + 2);

    // study-sprint 折中版：同一天两次静读，只多一次学业 +1（原版每次 +1）
    const studyBase = (compromised: boolean): GameState => {
      const base = classroomState();
      return {
        ...base,
        locationId: 'library',
        council: { ...base.council, policies: ['study-sprint'], compromisedPolicies: compromised ? ['study-sprint'] : [] },
      };
    };
    const compromisedStudy = studyBase(true);
    const first = performAction(compromisedStudy, S, 'study-library');
    expect(first.error).toBeNull();
    const afternoon: GameState = { ...first.state, period: 'afternoon', actionPoints: 2, actedThisPeriod: [] };
    const second = performAction(afternoon, S, 'study-library');
    expect(second.error).toBeNull();
    // 折中版：第一次 +4基础 +1政策，第二次只 +4基础
    expect(second.state.player.knowledge).toBe(compromisedStudy.player.knowledge + 4 + 1 + 4);
    const fullStudy = studyBase(false);
    const fullFirst = performAction(fullStudy, S, 'study-library');
    const fullAfternoon: GameState = { ...fullFirst.state, period: 'afternoon', actionPoints: 2, actedThisPeriod: [] };
    const fullSecond = performAction(fullAfternoon, S, 'study-library');
    expect(fullSecond.state.player.knowledge).toBe(fullStudy.player.knowledge + 4 + 1 + 4 + 1);
  });
});
