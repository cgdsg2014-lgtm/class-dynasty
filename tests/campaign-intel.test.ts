import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  createInitialState,
  getAvailableActions,
  moveToLocation,
  performAction,
} from '../src/core/engine';
import { declareCandidacy, forecastVotes, makeCampaignPromise } from '../src/core/politics';
import { isValidGameState, reconcileState } from '../src/core/state';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function atCorridor(state: GameState): GameState {
  const moved = moveToLocation(state, S, 'corridor');
  if (moved.error !== null) throw new Error(moved.error);
  return moved.state;
}

function declared(): GameState {
  const result = declareCandidacy(createInitialState(S), S, 'study');
  if (result.error !== null) throw new Error(result.error);
  return result.state;
}

describe('智斗 Step 3：走廊竞选情报', () => {
  it('竞选期间在走廊可打听B的动向：标明确认度/来源，不改变支持或关系；每天一次', () => {
    const base = atCorridor(createInitialState(S));
    const available = getAvailableActions(base, S).find((item) => item.action.id === 'campaign-intel');
    expect(available?.available).toBe(true);
    const beforeForecast = forecastVotes(base, S);
    const beforeNpcs = base.npcs;
    const before = base.actionPoints;
    const run = performAction(base, S, 'campaign-intel');
    expect(run.error).toBeNull();
    expect(run.state.actionPoints).toBe(before - 1);
    expect(run.state.player.energy).toBe(base.player.energy - 2);
    expect(run.state.npcs).toEqual(beforeNpcs);
    expect(forecastVotes(run.state, S)).toEqual(beforeForecast);
    const intel = run.state.politics.campaignIntel;
    expect(intel).toMatchObject({ day: 1, source: '走廊消息', topic: 'agenda', credibility: 'confirmed' });
    expect(intel?.text).toContain('同学C');
    expect(intel?.text).toContain('B接下来');
    expect(run.state.social.chronicle.some((entry) => entry.text.startsWith('竞选情报（走廊消息，已确认）'))).toBe(true);
    // 每日一次：同一天再执行失败
    expect(performAction(run.state, S, 'campaign-intel').error).toBe('今天已经做过这个行动了');
    // 非竞选期不可用
    const termState: GameState = { ...atCorridor(createInitialState(S)), politics: { ...base.politics, phase: 'term' } };
    const termAction = getAvailableActions(termState, S).find((item) => item.action.id === 'campaign-intel');
    expect(termAction?.available).toBe(false);
    expect(termAction?.reason).toContain('竞选期间');
  });

  it('有未履行承诺时，情报明确警告B将公开质疑；情报本身不改变承诺或支持分', () => {
    const made = makeCampaignPromise(declared(), S, 'npc-a');
    expect(made.error).toBeNull();
    const corridor = atCorridor(made.state);
    const beforeA = forecastVotes(corridor, S).find((voter) => voter.voterId === 'npc-a')!;
    const run = performAction(corridor, S, 'campaign-intel');
    expect(run.error).toBeNull();
    const intel = run.state.politics.campaignIntel;
    expect(intel).toMatchObject({ topic: 'challenge', credibility: 'confirmed', source: '走廊消息' });
    expect(intel?.text).toContain('同学A');
    expect(intel?.text).toContain('当众质疑');
    expect(intel?.text).toContain('图书馆学习 1 次');
    expect(run.state.politics.campaignPromises).toEqual(corridor.politics.campaignPromises);
    const afterA = forecastVotes(run.state, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(afterA.playerScore).toBe(beforeA.playerScore);
  });

  it('旧档缺失 campaignIntel 仍可读取；reconcile 补 null', () => {
    const old = JSON.parse(JSON.stringify(createInitialState(S))) as GameState;
    delete old.politics.campaignIntel;
    expect(isValidGameState(old)).toBe(true);
    expect(reconcileState(old, S).politics.campaignIntel).toBeNull();
  });
});
