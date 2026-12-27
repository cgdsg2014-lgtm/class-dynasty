import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState, moveToLocation, performAction } from '../src/core/engine';
import {
  declareCandidacy,
  forecastVotes,
  makeCampaignPromise,
  respondToPromiseChallenge,
  runOpponentAgenda,
} from '../src/core/politics';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

function declared(): GameState {
  const result = declareCandidacy(createInitialState(S), S, 'study');
  if (result.error !== null) throw new Error(result.error);
  return result.state;
}

function promiseFor(state: GameState, npcId: string) {
  return (state.politics.campaignPromises ?? []).find((promise) => promise.term === state.politics.term && promise.npcId === npcId);
}

function atAfternoon(state: GameState): GameState {
  return { ...state, period: 'afternoon', actionPoints: Math.max(1, state.actionPoints), actedThisPeriod: [] };
}

describe('智斗 Step 3：B 对真实承诺的公开质询', () => {
  it('B 在下午行动后公开质疑最新未履行承诺：该承诺支持倾向从 +5 降到 +2，但关系不直接变化', () => {
    const s = declared();
    const made = makeCampaignPromise(s, S, 'npc-a');
    expect(made.error).toBeNull();
    const afternoon = atAfternoon(made.state);
    const before = forecastVotes(afternoon, S).find((voter) => voter.voterId === 'npc-a')!;
    const beforeNpcs = afternoon.npcs;
    const run = runOpponentAgenda(afternoon, S);
    const promise = promiseFor(run, 'npc-a');
    expect(promise?.challenged).toBe(true);
    expect(promise?.status).toBe('pending');
    expect(run.npcs).toEqual(beforeNpcs);
    expect(run.social.chronicle.some((entry) => entry.text.startsWith('公开质询：同学B当众质疑你向同学A许下的承诺'))).toBe(true);
    const after = forecastVotes(run, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(after.playerScore).toBe(before.playerScore - 3);
    expect(after.reason).toContain('公开质疑');
  });

  it('公开回应花 1 AP 解除质疑，支持回到 +5；同一承诺不会被B反复质疑；没有质询时不能回应', () => {
    const made = makeCampaignPromise(declared(), S, 'npc-a');
    const challenged = runOpponentAgenda(atAfternoon(made.state), S);
    const before = forecastVotes(challenged, S).find((voter) => voter.voterId === 'npc-a')!;
    const responded = respondToPromiseChallenge(challenged, S, 'npc-a');
    expect(responded.error).toBeNull();
    expect(responded.state.actionPoints).toBe(challenged.actionPoints - 1);
    const promise = promiseFor(responded.state, 'npc-a');
    expect(promise?.challenged).toBe(false);
    expect(promise?.challengeResolved).toBe(true);
    const after = forecastVotes(responded.state, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(after.playerScore).toBe(before.playerScore + 3);
    // 下一天 B 会继续自己的议程，但不会再次质疑同一承诺
    const nextDay: GameState = { ...responded.state, day: responded.state.day + 1, period: 'afternoon', actionPoints: 2, actedThisPeriod: [] };
    const nextRun = runOpponentAgenda(nextDay, S);
    expect(promiseFor(nextRun, 'npc-a')?.challenged).toBe(false);
    expect(promiseFor(nextRun, 'npc-a')?.challengeResolved).toBe(true);
    expect(respondToPromiseChallenge(responded.state, S, 'npc-a').error).not.toBeNull();
    expect(respondToPromiseChallenge(declared(), S, 'npc-a').error).not.toBeNull();
  });

  it('被质疑后兑现承诺仍转为已兑现（+15），B 的质疑失去作用', () => {
    const made = makeCampaignPromise(declared(), S, 'npc-a');
    const challenged = runOpponentAgenda(atAfternoon(made.state), S);
    expect(promiseFor(challenged, 'npc-a')?.challenged).toBe(true);
    let atLibrary = moveToLocation(challenged, S, 'corridor').state;
    atLibrary = moveToLocation(atLibrary, S, 'library').state;
    const action = performAction(atLibrary, S, 'study-library');
    expect(action.error).toBeNull();
    const promise = promiseFor(action.state, 'npc-a');
    expect(promise?.status).toBe('fulfilled');
    expect(promise?.challenged).toBe(false);
    const after = forecastVotes(action.state, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(after.reason).toContain('已兑现');
  });
});
