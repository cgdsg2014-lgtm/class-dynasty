import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { advancePeriod, createInitialState, moveToLocation, performAction } from '../src/core/engine';
import { migratePayload } from '../src/core/save/envelope';
import { isValidGameState } from '../src/core/state';
import {
  TUTORIAL_CORE_STEPS,
  TUTORIAL_TOPICS,
  completeTutorialStep,
  markTutorialTopicSeen,
  reopenTutorial,
  skipTutorial,
  tutorialCompletedCount,
} from '../src/core/tutorial';
import type { GameState, Period } from '../src/core/types';

const S = GAME_CONTENT;

function fresh(): GameState {
  return createInitialState(S);
}

describe('Stage 10 新手教程 Step 1', () => {
  it('新游戏 tutorial=active，从看今日指引开始；旧档迁移为 completed，不重播', () => {
    const state = fresh();
    expect(state.tutorial.status).toBe('active');
    expect(state.tutorial.step).toBe('open_guide');
    expect(state.tutorial.enabled).toBe(true);
    expect(state.tutorial.completedSteps).toEqual([]);
    expect(state.tutorial.seenTopics).toEqual([]);
    expect(isValidGameState(state)).toBe(true);

    const current = fresh();
    const v4 = { ...current, schemaVersion: 4, day: 12 } as Record<string, unknown>;
    delete v4.semester;
    delete v4.tutorial;
    const migrated = migratePayload(v4, 4);
    expect(migrated.ok).toBe(true);
    if (migrated.ok) {
      const old = migrated.payload as GameState;
      expect(old.tutorial.status).toBe('completed');
      expect(old.tutorial.step).toBeNull();
      expect(old.tutorial.enabled).toBe(false);
      expect(old.tutorial.completedSteps).toEqual([...TUTORIAL_CORE_STEPS]);
    }
  });

  it('四个基础步骤顺序推进；全部完成后关闭提示；重复完成/完成后再标记不再变化', () => {
    let state = fresh();
    state = completeTutorialStep(state, 'open_guide');
    expect(state.tutorial.completedSteps).toEqual(['open_guide']);
    expect(state.tutorial.step).toBe('basic_move');
    state = completeTutorialStep(state, 'open_guide');
    expect(state.tutorial.completedSteps).toEqual(['open_guide']);
    state = completeTutorialStep(state, 'basic_move');
    state = completeTutorialStep(state, 'first_action');
    expect(state.tutorial.step).toBe('first_advance');
    expect(tutorialCompletedCount(state)).toBe(3);
    state = completeTutorialStep(state, 'first_advance');
    expect(state.tutorial.status).toBe('completed');
    expect(state.tutorial.step).toBeNull();
    expect(state.tutorial.enabled).toBe(false);
    expect(tutorialCompletedCount(state)).toBe(4);
    const after = completeTutorialStep(state, 'open_guide');
    expect(after).toBe(state);
  });

  it('跳过教程后不自动推进；菜单重看恢复 active 且不清空已完成步骤；completed 回顾可收起', () => {
    let state = fresh();
    state = completeTutorialStep(state, 'open_guide');
    state = skipTutorial(state);
    expect(state.tutorial.status).toBe('skipped');
    expect(state.tutorial.enabled).toBe(false);
    expect(state.tutorial.step).toBeNull();
    const skippedAgain = completeTutorialStep(state, 'basic_move');
    expect(skippedAgain).toBe(state);

    const resumed = reopenTutorial(state);
    expect(resumed.tutorial.status).toBe('active');
    expect(resumed.tutorial.enabled).toBe(true);
    expect(resumed.tutorial.step).toBe('basic_move');
    expect(resumed.tutorial.completedSteps).toEqual(['open_guide']);

    let done = fresh();
    for (const step of TUTORIAL_CORE_STEPS) done = completeTutorialStep(done, step);
    expect(done.tutorial.status).toBe('completed');
    const review = reopenTutorial(done);
    expect(review.tutorial.status).toBe('completed');
    expect(review.tutorial.enabled).toBe(true);
    const closed = skipTutorial(review);
    expect(closed.tutorial.status).toBe('completed');
    expect(closed.tutorial.enabled).toBe(false);
    expect(closed.tutorial.completedSteps).toEqual([...TUTORIAL_CORE_STEPS]);
  });

  it('真实行为会完成移动/行动/推进步骤；skip 后行为不推进', () => {
    let state = fresh();
    // open_guide 由 UI 在打开今日指引时完成；这里模拟。
    state = completeTutorialStep(state, 'open_guide');
    const moved = moveToLocation(state, S, 'corridor');
    expect(moved.error).toBeNull();
    expect(moved.state.tutorial.completedSteps).toContain('basic_move');
    expect(moved.state.tutorial.step).toBe('first_action');
    const toLibrary = moveToLocation(moved.state, S, 'library');
    const action = performAction(toLibrary.state, S, 'study-library');
    expect(action.error).toBeNull();
    expect(action.state.tutorial.completedSteps).toContain('first_action');
    expect(action.state.tutorial.step).toBe('first_advance');
    // 放学到新一天（正常推进）会标记 first_advance。
    const afterSchool: GameState = { ...action.state, period: 'afterSchool' as Period, actionPoints: 1 };
    const advanced = advancePeriod(afterSchool, S, { playerSeated: true });
    expect(advanced.error).toBeNull();
    expect(advanced.state.tutorial.status).toBe('completed');
    expect(advanced.state.tutorial.enabled).toBe(false);

    const skipped = skipTutorial(fresh());
    const skippedMove = moveToLocation(skipped, S, 'corridor');
    expect(skippedMove.state.tutorial.completedSteps).toEqual([]);
    expect(skippedMove.state.tutorial.status).toBe('skipped');
  });

  it('上下文教学主题 seenTopics 去重，不影响基础步骤', () => {
    let state = fresh();
    state = markTutorialTopicSeen(state, 'library');
    state = markTutorialTopicSeen(state, 'library');
    expect(state.tutorial.seenTopics).toEqual(['library']);
    expect(state.tutorial.completedSteps).toEqual([]);
    for (const topicId of ['seat', 'quest', 'campaign', 'invitation', 'library', 'cafeteria', 'semester']) {
      expect(TUTORIAL_TOPICS.some((topic) => topic.id === topicId)).toBe(true);
    }
  });
});
