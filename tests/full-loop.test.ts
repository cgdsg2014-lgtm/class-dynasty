import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  continueSemester,
  createInitialState,
  getPendingEvent,
  resolveEventChoice,
} from '../src/core/engine';
import { declareCandidacy } from '../src/core/politics';
import { skipTutorial } from '../src/core/tutorial';
import type { GameState } from '../src/core/types';

const S = GAME_CONTENT;

/** 1.0 发布验收：自动结算所有事件（优先选无需条件、不阻塞的选项）。 */
function settlePendingEvents(state: GameState): GameState {
  let next = state;
  let guard = 0;
  while (next.currentEventId !== null && guard < 20) {
    const event = getPendingEvent(next, S);
    if (event === null) throw new Error('待处理事件不在内容中');
    const choice = event.choices.find((item) => (item.requires ?? []).length === 0) ?? event.choices[0];
    if (choice === undefined) throw new Error(`事件没有选项：${event.id}`);
    const resolved = resolveEventChoice(next, S, choice.id);
    if (resolved.error !== null) throw new Error(`事件结算失败 ${event.id}/${choice.id}: ${resolved.error}`);
    next = resolved.state;
    guard += 1;
  }
  if (guard >= 20) throw new Error('事件结算死循环');
  return next;
}

function advanceOne(state: GameState): GameState {
  const ready = settlePendingEvents(state);
  const advanced = advancePeriod(ready, S, { playerSeated: false });
  if (advanced.error !== null) throw new Error(`推进失败（第 ${ready.day} 天 ${ready.period}）: ${advanced.error}`);
  return settlePendingEvents(advanced.state);
}

function runUntil(state: GameState, done: (s: GameState) => boolean, maxSteps: number): GameState {
  let next = settlePendingEvents(state);
  let guard = 0;
  while (!done(next) && guard < maxSteps) {
    next = advanceOne(next);
    guard += 1;
  }
  if (guard >= maxSteps) throw new Error(`流程未在 ${maxSteps} 步内完成（第 ${next.day} 天 ${next.period}，finished=${String(next.finished)}）`);
  return next;
}

describe('1.0 发布验收：完整流程闭环', () => {
  it('不参选完整跑通一个学期 → 第 20 天结束不重复结算 → 继续下一学期 → 再次竞选正常发生', () => {
    let s = skipTutorial(createInitialState(S));
    s = runUntil(s, (state) => state.finished, 300);
    expect(s.finished).toBe(true);
    expect(s.day).toBe(20);
    expect(s.period).toBe('afterSchool');
    expect(s.politics.holder).toBe('npc-b');
    expect(s.semester.evaluation).not.toBeNull();
    expect(s.semester.history).toHaveLength(1);

    // 已结束的学期不能再次推进 / 重复归档
    const again = advancePeriod(s, S);
    expect(again.error).not.toBeNull();
    expect(again.state.semester.history).toHaveLength(1);

    const continued = continueSemester(s, S);
    expect(continued.error).toBeNull();
    const next = settlePendingEvents(continued.state);
    expect(next.finished).toBe(false);
    expect(next.day).toBe(21);
    expect(next.period).toBe('morning');
    expect(next.semester.index).toBe(2);
    expect(next.semester.history).toHaveLength(1);
    expect(next.politics.holder).not.toBe('player');

    // 第 20 天结束前已发生第 1 届（第 3 天）与第 2 届（第 13 天）选举；继续到第 23 天放学后应产生第 3 届结果
    const nextElection = runUntil(
      next,
      (state) => state.politics.lastElection !== null && state.politics.lastElection.term >= 3,
      100,
    );
    expect(nextElection.politics.lastElection?.term).toBe(3);
    expect(nextElection.politics.lastElection?.day).toBe(23);
    expect(nextElection.semester.history).toHaveLength(1);
    expect(nextElection.finished).toBe(false);
  }, 30000);

  it('参选并当选路线：赢下第 1 届后继续治理、完整结束学期，不发生死锁', () => {
    let s = skipTutorial(createInitialState(S));
    s = {
      ...s,
      npcs: s.npcs.map((npc) => npc.id === 'npc-b' ? npc : { ...npc, affinity: 95, trust: 95, respect: 95 }),
      social: { ...s.social, moods: { 'npc-a': 72, 'npc-b': 60, 'npc-c': 72 } },
      player: { ...s.player, influence: 20 },
    };
    const declared = declareCandidacy(s, S, 'study');
    expect(declared.error).toBeNull();
    s = runUntil(declared.state, (state) => state.politics.lastElection !== null, 60);
    expect(s.politics.lastElection?.term).toBe(1);
    expect(s.politics.holder).toBe('player');
    expect(s.flags['career:monitorTerms']).toBeGreaterThanOrEqual(1);

    s = runUntil(s, (state) => state.finished, 300);
    expect(s.finished).toBe(true);
    expect(s.day).toBe(20);
    expect(s.semester.evaluation).not.toBeNull();
    expect(s.semester.history).toHaveLength(1);
    const continued = continueSemester(s, S);
    expect(continued.error).toBeNull();
    expect(settlePendingEvents(continued.state).finished).toBe(false);
  }, 30000);
});
