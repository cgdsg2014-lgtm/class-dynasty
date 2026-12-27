/**
 * Stage 10.x：午餐子阶段（上午→下午自动结算）+ 食堂行动（吃午餐/和同学同桌）。
 *
 * 按 ChatGPT 建议的最小实现：
 * - 不新增正式时段；上午结束→下午开始时自动结算基础恢复（+5 精力）；
 * - 食堂实际吃饭额外恢复精力（+15）；不吃饭不扣纪律/评价/关系；
 * - 不新增饥饿值、饭卡、货币、菜品库存或“午餐次数”学期计数；
 * - 午餐期间是下午（作为午饭窗口）；放学后不开放正式午餐。
 */
import { defaultLunch } from './defaults';
import { recordSemesterEvidence } from './semester';
import { addChronicle, addMemories, patchRelationships } from './social';
import type { GameContent, GameState, LunchState } from './types';

export const LUNCH_BASE_RECOVERY = 5;

function lunchOf(state: GameState): LunchState {
  const raw = state.school.lunch;
  if (raw === undefined || raw.day !== state.day) return defaultLunch(state.day);
  return raw;
}

/** 上午→下午的午餐子阶段自动结算：只要今天还没结算过，就自动恢复基础精力 +5。 */
export function settleLunchAtNoon(state: GameState): GameState {
  const lunch = lunchOf(state);
  if (lunch.status !== 'available') {
    return lunch.day === state.school.lunch?.day && lunch !== state.school.lunch
      ? { ...state, school: { ...state.school, lunch } }
      : state;
  }
  if (lunch.baseRecovered === true) return state;
  return {
    ...state,
    player: { ...state.player, energy: Math.min(100, state.player.energy + LUNCH_BASE_RECOVERY) },
    school: {
      ...state.school,
      lunch: { ...lunch, baseRecovered: true },
    },
  };
}

/** 下午→放学后：仍未吃的午餐自动记为 skipped（不扣任何属性/关系）。 */
export function closeLunchAtEvening(state: GameState): GameState {
  const lunch = lunchOf(state);
  if (lunch.status !== 'available') return state;
  return {
    ...state,
    school: { ...state.school, lunch: { ...lunch, status: 'skipped' } },
  };
}

/** 食堂「吃午餐」后：标记 eaten 并记录地点；不新增中午计数。 */
export function markLunchEaten(state: GameState): GameState {
  const lunch = lunchOf(state);
  return {
    ...state,
    school: {
      ...state.school,
      lunch: { ...lunch, status: 'eaten', location: 'cafeteria', baseRecovered: true },
    },
  };
}

/** 食堂行动执行后的额外后果（基础 AP/精力效果由 engine 应用）。 */
export function applyCafeteriaActionFollowUp(state: GameState, content: GameContent, actionId: string): GameState {
  if (actionId === 'cafeteria-eat') {
    let next = markLunchEaten(state);
    next = addChronicle(next, 'player', '你在食堂排队取了餐，坐下来吃了午饭；今天的午餐基础恢复已经结算过了。');
    return next;
  }
  if (actionId === 'cafeteria-table') {
    // 午饭时同学C也会来食堂；复用现有关系/记忆/学期证据系统。
    const npcId = 'npc-c';
    const name = content.npcs[npcId]?.name ?? '同学C';
    let next = patchRelationships(state, [{ npcId, affinity: 2, trust: 1 }]);
    next = addMemories(next, [
      {
        npcId,
        kind: 'shared-meal' as const,
        valence: 2 as const,
        summary: `午饭时你和${name}同桌，一边吃饭一边聊了班里的新鲜事`,
      },
    ]);
    next = addChronicle(next, 'player', `午饭时你和${name}同桌吃饭，聊了聊班里的新鲜事：好感 +2、信任 +1。`);
    next = recordSemesterEvidence(next, 'relationship', 1, npcId);
    const lunch = lunchOf(next);
    next = {
      ...next,
      school: { ...next.school, lunch: { ...lunch, interactionDone: true } },
    };
    return next;
  }
  return state;
}
