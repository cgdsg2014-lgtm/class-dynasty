import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { declareCandidacy, generateElectionStatements } from '../src/core/politics';
import { createInitialState } from '../src/core/engine';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function cleanedBase(): GameState {
  const base = createInitialState(S);
  const flags: GameState['flags'] = {};
  for (const [key, value] of Object.entries(base.flags)) {
    if (!key.startsWith('election-statement:')) flags[key] = value;
  }
  return {
    ...base,
    flags,
    social: {
      ...base.social,
      chronicle: base.social.chronicle.filter((entry) => !entry.text.startsWith('竞选表态：')),
    },
  };
}

function highRelations(): GameState {
  const base = cleanedBase();
  return {
    ...base,
    npcs: base.npcs.map((npc) => ({ ...npc, affinity: 85, trust: 80, respect: 75, clout: 60 })),
    player: { ...base.player, influence: 40 },
  };
}

function statements(state: GameState): string[] {
  return state.social.chronicle.filter((entry) => entry.text.startsWith('竞选表态：')).map((entry) => entry.text);
}

describe('Stage 10 竞选主动表态', () => {
  it('竞选开启时只让态度鲜明者先表态；每届每 NPC 最多一次；不发属性奖励', () => {
    const high = highRelations();
    const before = {
      player: JSON.parse(JSON.stringify(high.player)),
      npcs: JSON.parse(JSON.stringify(high.npcs)),
      reputation: JSON.parse(JSON.stringify(high.reputation)),
      influence: JSON.parse(JSON.stringify(high.politics)),
    };
    const once = generateElectionStatements(high, S, 'open');
    expect(statements(once).length).toBeGreaterThan(0);
    expect(JSON.parse(JSON.stringify(once.player))).toEqual(before.player);
    expect(JSON.parse(JSON.stringify(once.npcs))).toEqual(before.npcs);
    expect(JSON.parse(JSON.stringify(once.reputation))).toEqual(before.reputation);
    // 高关系时至少 A/C 明确支持；B 视关系温度而定，可能在开放阶段保留，等宣布后再说。
    expect(statements(once).length).toBeGreaterThanOrEqual(2);
    expect(statements(once).length).toBeLessThanOrEqual(3);
    const twice = generateElectionStatements(once, S, 'open');
    expect(statements(twice)).toEqual(statements(once));
    expect(Object.keys(twice.flags).filter((key) => key.startsWith('election-statement:'))).toHaveLength(statements(once).length);
    const afterDeclare = declareCandidacy(once, S, 'study');
    expect(afterDeclare.error).toBeNull();
    expect(statements(afterDeclare.state)).toHaveLength(3);
  });

  it('关系普通时开放阶段不强行表态；玩家宣布参选后尚未表态者再回应', () => {
    const base = cleanedBase();
    const open = generateElectionStatements(base, S, 'open');
    // 普通关系下所有人都是“保留”，按设计先不开口。
    expect(statements(open)).toHaveLength(0);
    const declared = declareCandidacy(open, S, 'study');
    expect(declared.error).toBeNull();
    expect(statements(declared.state)).toHaveLength(3);
    for (const npc of declared.state.npcs) {
      expect(declared.state.flags[`election-statement:${declared.state.politics.term}:${npc.id}`]).toBe(true);
      expect(statements(declared.state).filter((text) => text.includes(npc.name))).toHaveLength(1);
    }
    // 表态只写动态，不额外扣/加好感、信任、认可、影响力。
    expect(declared.state.npcs).toEqual(open.npcs);
    expect(declared.state.player.influence).toBe(open.player.influence);
  });

  it('B 不是固定反对：高关系+合适纲领时会支持；低关系时才会反对/保留', () => {
    const high = highRelations();
    const r = declareCandidacy(high, S, 'study');
    expect(r.error).toBeNull();
    const bStatement = statements(r.state).find((text) => text.includes('同学B')) ?? '';
    expect(bStatement).toContain('支持');
    expect(bStatement).not.toContain('不赞成');

    const low: GameState = {
      ...cleanedBase(),
      npcs: cleanedBase().npcs.map((npc) => ({ ...npc, affinity: 10, trust: 10, respect: 10, clout: 60 })),
    };
    const lowResult = declareCandidacy(low, S, 'study');
    expect(lowResult.error).toBeNull();
    const lowB = statements(lowResult.state).find((text) => text.includes('同学B')) ?? '';
    expect(lowB).toMatch(/不赞成|暂持保留/);
  });
});
