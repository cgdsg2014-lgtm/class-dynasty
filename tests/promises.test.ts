import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState, getDialogue, moveToLocation, performAction } from '../src/core/engine';
import {
  declareCandidacy,
  forecastVotes,
  getCampaignPromiseOptions,
  makeCampaignPromise,
  performClassService,
  progressCampaignPromises,
  resolveElection,
  settleCampaignPromisesBeforeVote,
} from '../src/core/politics';
import { getMemoriesFor } from '../src/core/social';
import { isValidGameState, reconcileState } from '../src/core/state';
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

describe('智斗 Step 2：竞选承诺账本', () => {
  it('未参选不能承诺；宣布参选后 A/C 各有具体承诺，成本 1 AP；承诺不直接锁定选票且阻止直接请求支持', () => {
    const fresh = createInitialState(S);
    expect(getCampaignPromiseOptions(fresh, S).every((option) => !option.available)).toBe(true);
    expect(getCampaignPromiseOptions(fresh, S)[0]?.reason).toContain('先宣布参选');

    const s = declared();
    const options = getCampaignPromiseOptions(s, S);
    expect(options.map((option) => option.npcId)).toEqual(['npc-a', 'npc-c']);
    expect(options.every((option) => option.available)).toBe(true);
    expect(options[0]?.title).toContain('图书馆');
    expect(options[1]?.title).toContain('班级服务');

    const beforeA = forecastVotes(s, S).find((voter) => voter.voterId === 'npc-a')!;
    const made = makeCampaignPromise(s, S, 'npc-a');
    expect(made.error).toBeNull();
    expect(made.state.actionPoints).toBe(s.actionPoints - 1);
    expect(made.state.politics.pledges['npc-a']).toBeUndefined();
    const promise = promiseFor(made.state, 'npc-a');
    expect(promise).toMatchObject({ npcId: 'npc-a', issue: 'study', status: 'pending', progress: 0, target: 1, dueDay: 3 });
    expect(promise?.public).toBe(true);
    // 未履行承诺给支持倾向 +5，但不是固定誓约票
    const afterA = forecastVotes(made.state, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(afterA.playerScore).toBe(beforeA.playerScore + 5);
    expect(afterA.reason).toContain('承诺');
    // 已经承诺的 NPC 不能再被直接请求支持（本届）
    const guard = { ...made.state, npcs: made.state.npcs.map((npc) => npc.id === 'npc-a' ? { ...npc, affinity: 60 } : npc) };
    const dialogue = getDialogue(guard, S, 'npc-a');
    const ask = dialogue.choices.find((item) => item.choice.id === 'ask-support');
    expect(ask?.available).toBe(false);
    expect(ask?.reason).toContain('竞选承诺');
    // 同一 NPC 不能重复承诺；选项禁用并给出原因
    expect(makeCampaignPromise(made.state, S, 'npc-a').error).toContain('已经');
    expect(getCampaignPromiseOptions(made.state, S).find((option) => option.npcId === 'npc-a')?.reason).toContain('作出过承诺');
  });

  it('向A承诺后去图书馆学习会兑现，支持从 +5 变成 +15，并写下兑现记忆；再次推进不重复发收益', () => {
    const s = declared();
    const made = makeCampaignPromise(s, S, 'npc-a');
    expect(made.error).toBeNull();
    let atLibrary = moveToLocation(made.state, S, 'corridor').state;
    atLibrary = moveToLocation(atLibrary, S, 'library').state;
    const beforeAction = forecastVotes(atLibrary, S).find((voter) => voter.voterId === 'npc-a')!;
    const action = performAction(atLibrary, S, 'study-library');
    expect(action.error).toBeNull();
    const promise = promiseFor(action.state, 'npc-a');
    expect(promise?.status).toBe('fulfilled');
    expect(promise?.progress).toBe(1);
    expect(getMemoriesFor(action.state, 'npc-a').some((memory) => memory.kind === 'promise-kept')).toBe(true);
    const afterAction = forecastVotes(action.state, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(afterAction.playerScore).toBeGreaterThan(beforeAction.playerScore + 10);
    // 已经兑现的承诺不会因为再一次学习而重复加记忆/收益
    const repeated = progressCampaignPromises(action.state, 'study');
    expect(repeated).toBe(action.state);
    expect(getMemoriesFor(repeated, 'npc-a').filter((memory) => memory.kind === 'promise-kept')).toHaveLength(1);
  });

  it('向C承诺后完成班级服务会兑现；未兑现的承诺在投票前记为失信并扣信任/认可/留下记忆', () => {
    const s = declared();
    const made = makeCampaignPromise(s, S, 'npc-c');
    expect(made.error).toBeNull();
    const served = performClassService(made.state, S);
    expect(served.error).toBeNull();
    const promise = promiseFor(served.state, 'npc-c');
    expect(promise?.status).toBe('fulfilled');
    expect(promise?.issue).toBe('service');
    expect(getMemoriesFor(served.state, 'npc-c').some((memory) => memory.kind === 'promise-kept')).toBe(true);

    const s2 = declared();
    const madeA = makeCampaignPromise(s2, S, 'npc-a');
    expect(madeA.error).toBeNull();
    const before = madeA.state.npcs.find((npc) => npc.id === 'npc-a')!;
    const settled = settleCampaignPromisesBeforeVote(madeA.state);
    const broken = promiseFor(settled, 'npc-a');
    expect(broken?.status).toBe('broken');
    const after = settled.npcs.find((npc) => npc.id === 'npc-a')!;
    expect(after.trust).toBe(before.trust - 4);
    expect(after.respect).toBe(before.respect - 2);
    expect(getMemoriesFor(settled, 'npc-a').some((memory) => memory.kind === 'promise-broken')).toBe(true);
    expect(settled.social.chronicle.some((entry) => entry.text.includes('没有在投票前兑现对同学A的承诺'))).toBe(true);
    // 实际投票结算也会先把未兑现承诺记为失信
    const election = resolveElection(madeA.state, S);
    expect(election.error).toBeNull();
    expect(promiseFor(election.state, 'npc-a')?.status).toBe('broken');
  });

  it('旧档缺失 campaignPromises 可读取；reconcile 补 []，新选举/新游戏从空账本开始', () => {
    const old = JSON.parse(JSON.stringify(declared())) as GameState;
    delete old.politics.campaignPromises;
    expect(isValidGameState(old)).toBe(true);
    const reconciled = reconcileState(old, S);
    expect(reconciled.politics.campaignPromises).toEqual([]);
    expect(getCampaignPromiseOptions(reconciled, S).every((option) => option.available)).toBe(true);
    const promise = makeCampaignPromise(reconciled, S, 'npc-a');
    expect(promise.error).toBeNull();
  });
});
