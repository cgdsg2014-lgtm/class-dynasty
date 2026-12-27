import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState } from '../src/core/engine';
import {
  expireInvitations,
  maybeCreateInvitations,
  resolveInvitationArrival,
  respondToInvitation,
  visibleInvitations,
} from '../src/core/invitations';
import { getMemoriesFor } from '../src/core/social';
import type { GameState, NpcPlan } from '../src/core/types';

const S = GAME_CONTENT;

function planFor(npcId: string, day: number, locationId: string): NpcPlan {
  return { npcId, day, period: 'afterSchool', locationId, activity: 'social', reason: '测试计划' };
}

function afterSchoolState(): GameState {
  const base = createInitialState(S);
  return {
    ...base,
    period: 'afterSchool',
    locationId: 'classroom',
    actionPoints: 1,
    npcs: base.npcs.map((npc) => ({ ...npc, affinity: 75, trust: 70, respect: 65, clout: 50 })),
    social: {
      ...base.social,
      invitations: [],
      plans: [
        planFor('npc-a', base.day, 'library'),
        planFor('npc-b', base.day, 'corridor'),
        planFor('npc-c', base.day, 'playground'),
      ],
    },
  };
}

describe('Stage 10 NPC 主动邀约', () => {
  it('放学后按关系门槛生成，最多两条；每 NPC 每日一次；不满足门槛不邀请', () => {
    const s = afterSchoolState();
    const created = maybeCreateInvitations(s, S);
    expect(created.social.invitations).toHaveLength(2);
    expect(created.social.invitations.map((item) => item.npcId)).toEqual(['npc-a', 'npc-b']);
    expect(created.social.invitations.every((item) => item.status === 'pending')).toBe(true);
    expect(created.social.invitations[0]?.locationId).toBe('library');
    expect(created.social.invitations[0]?.expiresDay).toBe(s.day);
    // 再次调用不会重复生成
    const again = maybeCreateInvitations(created, S);
    expect(again.social.invitations).toHaveLength(2);
    expect(visibleInvitations(again)).toHaveLength(2);

    const low: GameState = {
      ...afterSchoolState(),
      npcs: afterSchoolState().npcs.map((npc) => (npc.id === 'npc-b' ? { ...npc, trust: 49 } : npc)),
    };
    const withLow = maybeCreateInvitations(low, S);
    expect(withLow.social.invitations.map((item) => item.npcId)).toEqual(['npc-a', 'npc-c']);
  });

  it('只在放学后生成；NPC 计划地点等于玩家所在地时不生成', () => {
    const morning = { ...afterSchoolState(), period: 'morning' as const };
    expect(maybeCreateInvitations(morning, S).social.invitations).toHaveLength(0);
    const atLibrary: GameState = {
      ...afterSchoolState(),
      locationId: 'library',
      social: { ...afterSchoolState().social, plans: afterSchoolState().social.plans.map((plan) => plan.npcId === 'npc-a' ? { ...plan, locationId: 'library' } : plan) },
      npcs: afterSchoolState().npcs.map((npc) => (npc.id === 'npc-b' || npc.id === 'npc-c' ? { ...npc, affinity: 50 } : npc)),
    };
    expect(maybeCreateInvitations(atLibrary, S).social.invitations).toHaveLength(0);
  });

  it('接受/稍后/婉拒不耗 AP、不扣好感；婉拒留下轻微记忆；过期自动标记', () => {
    const created = maybeCreateInvitations(afterSchoolState(), S);
    const [inviteA, inviteB] = created.social.invitations;
    expect(inviteA).toBeDefined();
    expect(inviteB).toBeDefined();
    const accept = respondToInvitation(created, S, inviteA!.id, 'accept');
    expect(accept.error).toBeNull();
    expect(accept.state.actionPoints).toBe(created.actionPoints);
    expect(accept.state.npcs).toEqual(created.npcs);
    expect(accept.state.social.invitations.find((item) => item.id === inviteA!.id)?.status).toBe('accepted');

    const decline = respondToInvitation(accept.state, S, inviteB!.id, 'decline');
    expect(decline.error).toBeNull();
    expect(decline.state.npcs).toEqual(created.npcs);
    expect(decline.state.social.invitations.find((item) => item.id === inviteB!.id)?.status).toBe('declined');
    expect(getMemoriesFor(decline.state, 'npc-b').some((memory) => memory.kind === 'invitation-declined')).toBe(true);

    const again = respondToInvitation(decline.state, S, inviteB!.id, 'accept');
    expect(again.error).not.toBeNull();

    const expired = expireInvitations({ ...accept.state, day: accept.state.day + 1 });
    expect(expired.social.invitations.find((item) => item.id === inviteA!.id)?.status).toBe('expired');
  });

  it('接受后到达计划地点触发见面并标记完成；不扣 AP', () => {
    const created = maybeCreateInvitations(afterSchoolState(), S);
    const inviteA = created.social.invitations[0]!;
    const accepted = respondToInvitation(created, S, inviteA.id, 'accept');
    expect(accepted.error).toBeNull();
    const arrived = resolveInvitationArrival({ ...accepted.state, locationId: 'library' }, S);
    expect(arrived.npcId).toBe('npc-a');
    expect(arrived.state.social.invitations.find((item) => item.id === inviteA.id)?.status).toBe('completed');
    expect(accepted.state.actionPoints).toBe(arrived.state.actionPoints);
    // 不在放学后/地点不符不触发
    expect(resolveInvitationArrival({ ...accepted.state, locationId: 'corridor' }, S).npcId).toBeNull();
    expect(resolveInvitationArrival({ ...accepted.state, locationId: 'library', period: 'morning' }, S).npcId).toBeNull();
  });
});
