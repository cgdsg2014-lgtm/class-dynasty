import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState, getAvailableActions, performAction } from '../src/core/engine';
import { acceptQuest } from '../src/core/quests';
import { getMemoriesFor } from '../src/core/social';
import type { GameState, NpcPlan, Period } from '../src/core/types';

const S = GAME_CONTENT;

function npcLineups(_state: GameState, day: number, period: Period, target: string, npcIds: string[]): NpcPlan[] {
  return npcIds.map((npcId) => ({ npcId, day, period, locationId: target, activity: 'study', reason: '测试计划' }));
}

function atLibraryWith(day: number, period: Period, npcIds: string[], allIds: string[] = ['npc-a', 'npc-b', 'npc-c']): GameState {
  const base = createInitialState(S);
  const plans = allIds.flatMap((id) =>
    npcIds.includes(id)
      ? npcLineups(base, day, period, 'library', [id])
      : npcLineups(base, day, period, 'playground', [id]),
  );
  return {
    ...base,
    day,
    period,
    locationId: 'library',
    actionPoints: S.config.actionPoints[period],
    currentEventId: null,
    actedThisPeriod: [],
    social: { ...base.social, plans, invitations: [] },
    school: { ...base.school, checkedInDay: null, startedInClassroomDay: null, lateDay: null },
  };
}

function npc(state: GameState, id: string) {
  const found = state.npcs.find((item) => item.id === id);
  if (found === undefined) throw new Error(`missing npc ${id}`);
  return found;
}

describe('Stage 10.x 图书馆互动升级', () => {
  it('图书馆提供静读/查找资料/阅读分享/学习小组/借阅；阅读分享需要同学在场', () => {
    const withA = atLibraryWith(1, 'morning', ['npc-a']);
    const available = getAvailableActions(withA, S);
    const ids = available.map((item) => item.action.id);
    for (const id of ['study-library', 'library-research', 'library-read-share', 'library-study-group', 'library-borrow']) {
      expect(ids).toContain(id);
    }
    expect(available.find((item) => item.action.id === 'library-read-share')?.available).toBe(true);
    expect(available.find((item) => item.action.id === 'library-study-group')?.available).toBe(true);

    const alone = atLibraryWith(1, 'morning', []);
    const aloneShare = getAvailableActions(alone, S).find((item) => item.action.id === 'library-read-share');
    expect(aloneShare?.available).toBe(false);
    expect(aloneShare?.reason).toContain('同学');
  });

  it('借阅不耗 AP、每天一次，并给阅读分享提供当日主题', () => {
    const s = atLibraryWith(1, 'morning', ['npc-a']);
    const borrowed = performAction(s, S, 'library-borrow');
    expect(borrowed.error).toBeNull();
    expect(borrowed.state.actionPoints).toBe(s.actionPoints);
    expect(borrowed.state.player.energy).toBe(s.player.energy);
    expect(typeof borrowed.state.flags['library-topic:1']).toBe('string');
    expect(borrowed.state.semester.counts.learningActivities).toBe(0);
    const again = performAction(borrowed.state, S, 'library-borrow');
    expect(again.error).toBe('今天已经做过这个行动了');
    // 同一天下一时段也仍然不可重复；次日恢复。
    const afternoon = { ...borrowed.state, period: 'afternoon' as const, actionPoints: 2, actedThisPeriod: [] };
    expect(getAvailableActions(afternoon, S).find((item) => item.action.id === 'library-borrow')?.available).toBe(false);
    const nextDay = { ...atLibraryWith(2, 'morning', ['npc-a']), flags: borrowed.state.flags };
    expect(getAvailableActions(nextDay, S).find((item) => item.action.id === 'library-borrow')?.available).toBe(true);
  });

  it('查找资料：扣 AP/精力、每日一次、计入学习证据；可推进现有学习委托', () => {
    const s = atLibraryWith(1, 'morning', ['npc-a']);
    const accepted = acceptQuest(s, S, 'quest-a-notes');
    expect(accepted.error).toBeNull();
    const result = performAction(accepted.state, S, 'library-research');
    expect(result.error).toBeNull();
    expect(result.state.player.energy).toBe(s.player.energy - 6);
    expect(result.state.semester.counts.learningActivities).toBe(1);
    const quest = result.state.quests.find((record) => record.id === 'quest-a-notes');
    expect(quest?.progress).toBe(1);
    expect(result.state.social.chronicle.some((entry) => entry.text.includes('查到了需要的资料'))).toBe(true);
    expect(performAction(result.state, S, 'library-research').error).toBe('今天已经做过这个行动了');
  });

  it('阅读分享按在场同学产生角色差异化回应，并记关系证据；不扣好感', () => {
    const cases: Array<{ present: string[]; expectedKind: string; expectedText: string; npcId: string; respect: boolean }> = [
      { present: ['npc-a'], expectedKind: 'studied', expectedText: '追问了书里的一个细节', npcId: 'npc-a', respect: false },
      { present: ['npc-c'], expectedKind: 'helped', expectedText: '公平和帮助别人', npcId: 'npc-c', respect: false },
      { present: ['npc-b'], expectedKind: 'impressed', expectedText: '提出了一个不同的看法', npcId: 'npc-b', respect: true },
    ];
    for (const testCase of cases) {
      const s = atLibraryWith(1, 'morning', testCase.present);
      const before = npc(s, testCase.npcId);
      const result = performAction(s, S, 'library-read-share');
      expect(result.error).toBeNull();
      expect(result.state.player.energy).toBe(s.player.energy - 5);
      expect(result.state.semester.counts.relationshipInteractions).toBe(1);
      const after = npc(result.state, testCase.npcId);
      expect(after.affinity).toBeGreaterThanOrEqual(before.affinity);
      expect(after.trust).toBeGreaterThanOrEqual(before.trust);
      expect(getMemoriesFor(result.state, testCase.npcId).some((memory) => memory.kind === testCase.expectedKind)).toBe(true);
      const lastChronicle = result.state.social.chronicle[result.state.social.chronicle.length - 1];
      expect(lastChronicle?.text ?? '').toContain(testCase.expectedText);
      if (testCase.respect) expect(after.respect).toBeGreaterThan(before.respect);
    }
    const noNpc = atLibraryWith(1, 'morning', []);
    expect(performAction(noNpc, S, 'library-read-share').error).toContain('同学');
  });

  it('学习小组需要 A 在场且好感≥45；每日一次、每周两次；计入学习与关系证据', () => {
    const lowAffinityState = atLibraryWith(1, 'morning', ['npc-a']);
    const low = { ...lowAffinityState, npcs: lowAffinityState.npcs.map((item) => item.id === 'npc-a' ? { ...item, affinity: 44 } : item) };
    const lowAction = getAvailableActions(low, S).find((item) => item.action.id === 'library-study-group');
    expect(lowAction?.available).toBe(false);
    expect(lowAction?.reason).toContain('好感至少 45');

    let state = atLibraryWith(1, 'morning', ['npc-a']);
    let r = performAction(state, S, 'library-study-group');
    expect(r.error).toBeNull();
    expect(r.state.semester.counts.learningActivities).toBe(1);
    expect(r.state.semester.counts.relationshipInteractions).toBe(1);
    expect(npc(r.state, 'npc-a').affinity).toBe(npc(state, 'npc-a').affinity + 2);
    expect(getMemoriesFor(r.state, 'npc-a').some((memory) => memory.kind === 'studied')).toBe(true);
    expect(performAction(r.state, S, 'library-study-group').error).toBe('今天已经做过这个行动了');

    // 次日、第三日继续；一周内第 3 次应被每周上限挡住。
    state = r.state;
    const nextDay = { ...state, day: 2, period: 'morning' as const, locationId: 'library', actionPoints: 2, actedThisPeriod: [], social: { ...state.social, plans: [...state.social.plans.filter((plan) => plan.day !== 2), ...npcLineups(state, 2, 'morning', 'library', ['npc-a'])], invitations: [] }, school: { ...state.school, checkedInDay: null, startedInClassroomDay: null, lateDay: null } };
    r = performAction(nextDay, S, 'library-study-group');
    expect(r.error).toBeNull();
    const thirdDay = { ...r.state, day: 3, period: 'morning' as const, locationId: 'library', actionPoints: 2, actedThisPeriod: [], social: { ...r.state.social, plans: [...r.state.social.plans.filter((plan) => plan.day !== 3), ...npcLineups(r.state, 3, 'morning', 'library', ['npc-a'])], invitations: [] }, school: { ...r.state.school, checkedInDay: null, startedInClassroomDay: null, lateDay: null } };
    const third = getAvailableActions(thirdDay, S).find((item) => item.action.id === 'library-study-group');
    expect(third?.available).toBe(false);
    expect(third?.reason).toBe('本周次数已用完');
  });
});
