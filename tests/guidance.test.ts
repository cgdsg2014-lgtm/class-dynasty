import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { createInitialState } from '../src/core/engine';
import { getDailyGuidance } from '../src/core/guidance';
import { declareCandidacy, giveCampaignSpeech } from '../src/core/politics';
import type { GameState } from '../src/core/types';

function initial(): GameState {
  return createInitialState(GAME_CONTENT);
}

describe('今日指引', () => {
  it('新游戏会提示宣布参选，并列出每位同学所在地点', () => {
    const guide = getDailyGuidance(initial(), GAME_CONTENT);
    expect(guide.steps.some((step) => step.id === 'campaign-declare')).toBe(true);
    expect(guide.npcs.map((npc) => npc.id)).toEqual(['npc-a', 'npc-b', 'npc-c']);
    expect(guide.npcs.find((npc) => npc.id === 'npc-c')?.locationName).toBe('走廊');
  });

  it('上午未签到时会提示去教室签到', () => {
    const base = initial();
    const state: GameState = {
      ...base,
      locationId: 'corridor',
      school: { ...base.school, checkedInDay: null, startedInClassroomDay: null, lateDay: null },
    };
    const guide = getDailyGuidance(state, GAME_CONTENT);
    const checkIn = guide.steps.find((step) => step.id === 'check-in');
    expect(checkIn).toBeDefined();
    expect(checkIn?.action).toEqual({ type: 'move', locationId: 'classroom' });
  });

  it('AP 用完后提示时间会自动推进，不再提供手动推进动作', () => {
    const state = { ...initial(), actionPoints: 0 };
    const guide = getDailyGuidance(state, GAME_CONTENT);
    const advance = guide.steps.find((step) => step.id === 'advance');
    expect(advance?.action).toBeNull();
    expect(advance?.detail).toContain('时间会自动流逝');
  });

  it('宣布参选后提示回教室演讲或争取支持；演讲后提示减弱', () => {
    let state = initial();
    state = declareCandidacy(state, GAME_CONTENT, 'study').state;
    let guide = getDailyGuidance(state, GAME_CONTENT);
    expect(guide.steps.some((step) => step.id === 'campaign-speech')).toBe(true);
    expect(guide.steps.some((step) => step.id === 'campaign-pledges')).toBe(true);
    state = giveCampaignSpeech(state, GAME_CONTENT).state;
    guide = getDailyGuidance(state, GAME_CONTENT);
    // 当前时段已经演讲过，不应该还建议在教室演讲
    expect(guide.steps.some((step) => step.id === 'campaign-speech')).toBe(false);
  });

  it('待处理事件存在时只建议先处理事件', () => {
    const state: GameState = {
      ...initial(),
      currentEventId: 'weekly-quiz',
      actionPoints: 0,
    };
    const guide = getDailyGuidance(state, GAME_CONTENT);
    expect(guide.steps[0]?.id).toBe('event');
    expect(guide.steps.some((step) => step.id === 'advance')).toBe(false);
  });
});
