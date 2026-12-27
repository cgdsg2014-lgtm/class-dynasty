import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { advancePeriod, createInitialState } from '../src/core/engine';
import {
  declareCandidacy,
  ensureOpponentAgenda,
  forecastVotes,
  runOpponentAgenda,
} from '../src/core/politics';
import { getTieWarmth } from '../src/core/social';
import { isValidGameState, reconcileState } from '../src/core/state';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;
const RIVAL = 'npc-b';

function fresh(): GameState {
  return createInitialState(S);
}

function atAfternoon(state: GameState): GameState {
  return { ...state, period: 'afternoon', actionPoints: 2, actedThisPeriod: [] };
}

describe('智斗 Step 1：同学B的主动议程', () => {
  it('新游戏就有透明议程：B 选平台、锁定最有吸引力的摇摆目标，并写明理由', () => {
    const s = fresh();
    const agenda = s.politics.opponentAgenda;
    expect(agenda).not.toBeNull();
    expect(agenda?.term).toBe(s.politics.term);
    expect(agenda?.type).toBe('court-swing');
    expect(agenda?.platform).toBe('unity');
    expect(agenda?.targetNpcId).toBe('npc-c');
    expect(agenda?.reason).toContain('团结纲领');
    expect(agenda?.reason).toContain('同学C');
    expect(agenda?.actionCount).toBe(0);
    expect(agenda?.lastActionDay).toBeNull();
    expect(s.politics.campaign.opponentActions).toEqual([]);
    // 已有议程不会被重选覆盖
    expect(ensureOpponentAgenda(s, S)).toBe(s);
  });

  it('每个竞选日下午主动行动一次并留下记录；上午/放学后不重复；次日再行动', () => {
    const base = fresh();
    const agenda = base.politics.opponentAgenda!;
    expect(runOpponentAgenda(base, S)).toBe(base); // 上午不出手
    const afternoon = atAfternoon(base);
    const tieBefore = getTieWarmth(afternoon, RIVAL, agenda.targetNpcId!);
    const once = runOpponentAgenda(afternoon, S);
    expect(getTieWarmth(once, RIVAL, agenda.targetNpcId!)).toBe(tieBefore + 2);
    expect(once.politics.campaign.opponentActions).toHaveLength(1);
    expect(once.politics.campaign.opponentActions?.[0]).toMatchObject({
      day: base.day,
      period: 'afternoon',
      type: 'court-swing',
      targetNpcId: agenda.targetNpcId,
    });
    expect(once.politics.opponentAgenda?.lastActionDay).toBe(base.day);
    expect(once.politics.opponentAgenda?.actionCount).toBe(1);
    expect(once.social.chronicle.some((entry) => entry.text.startsWith('竞选动态：') && entry.text.includes('同学B'))).toBe(true);
    // 同一天再次调用（包括放学后）不会重复
    expect(runOpponentAgenda(once, S)).toBe(once);
    expect(runOpponentAgenda({ ...once, period: 'afterSchool' }, S).politics.campaign.opponentActions).toHaveLength(1);
    // 下一天下午再行动一次
    const nextDay = { ...once, day: once.day + 1, period: 'afternoon' as const, actionPoints: 2, actedThisPeriod: [] };
    const second = runOpponentAgenda(nextDay, S);
    expect(second.politics.campaign.opponentActions).toHaveLength(2);
    expect(second.politics.opponentAgenda?.actionCount).toBe(2);
    // 非竞选期不再行动
    expect(runOpponentAgenda({ ...afternoon, politics: { ...afternoon.politics, phase: 'term' } }, S).politics.campaign.opponentActions).toEqual([]);
  });

  it('真实推进到下午会触发 B 的行动，预测中显示 B 的目标；玩家给 NPC 支持会让倾向变化', () => {
    const base = fresh();
    const afternoon = advancePeriod(base, S, { playerSeated: true });
    expect(afternoon.error).toBeNull();
    expect(afternoon.state.politics.opponentAgenda?.actionCount).toBe(1);
    expect(afternoon.state.politics.campaign.opponentActions).toHaveLength(1);
    const votes = forecastVotes(afternoon.state, S);
    const targetVote = votes.find((voter) => voter.voterId === afternoon.state.politics.opponentAgenda?.targetNpcId);
    expect(targetVote?.reason).toContain('B当前议程');
    expect(targetVote?.reason).toContain('重点争取');
  });

  it('B 宣传纲领后，支持他的纲领的 NPC 在预测中获得可解释的修正；行动前没有这项修正', () => {
    const base = fresh();
    const promoted: GameState = {
      ...atAfternoon(base),
      politics: {
        ...base.politics,
        opponentAgenda: {
          ...base.politics.opponentAgenda!,
          type: 'promote-platform',
          platform: 'unity',
          targetNpcId: null,
          reason: '测试：B宣传团结纲领',
          lastActionDay: null,
          lastActionPeriod: null,
          actionCount: 0,
        },
        campaign: { ...base.politics.campaign, opponentActions: [] },
      },
    };
    const declared = declareCandidacy(promoted, S, 'study');
    expect(declared.error).toBeNull();
    const cBefore = forecastVotes(declared.state, S).find((voter) => voter.voterId === 'npc-c')!;
    const ran = runOpponentAgenda(declared.state, S);
    expect(ran.politics.opponentAgenda?.actionCount).toBe(1);
    expect(ran.politics.campaign.opponentActions?.[0]).toMatchObject({
      type: 'promote-platform',
      platform: 'unity',
      targetNpcId: null,
    });
    const cAfter = forecastVotes(ran, S).find((voter) => voter.voterId === 'npc-c')!;
    expect(cAfter.rivalScore).toBeGreaterThan(cBefore.rivalScore);
    expect(cAfter.reason).toContain('团结纲领');
    // A 也认可团结，但 C（mediator）更吃团结纲领：C 的增幅应更大
    const aBefore = forecastVotes(declared.state, S).find((voter) => voter.voterId === 'npc-a')!;
    const aAfter = forecastVotes(ran, S).find((voter) => voter.voterId === 'npc-a')!;
    expect(cAfter.rivalScore - cBefore.rivalScore).toBeGreaterThan(aAfter.rivalScore - aBefore.rivalScore);
  });

  it('旧档缺失 agenda/actions 仍可校验与读取；reconcile 补空，之后推进能补出 B 的议程', () => {
    const old = JSON.parse(JSON.stringify(fresh())) as GameState;
    delete old.politics.opponentAgenda;
    delete old.politics.campaign.opponentActions;
    expect(isValidGameState(old)).toBe(true);
    const reconciled = reconcileState(old, S);
    expect(reconciled.politics.opponentAgenda).toBeNull();
    expect(reconciled.politics.campaign.opponentActions).toEqual([]);
    const afternoon = advancePeriod({ ...reconciled, period: 'morning', actionPoints: 2 }, S, { playerSeated: true });
    expect(afternoon.error).toBeNull();
    expect(afternoon.state.politics.opponentAgenda).not.toBeNull();
    expect(afternoon.state.politics.campaign.opponentActions?.length ?? 0).toBeGreaterThan(0);
  });
});
