/**
 * 操场小游戏「定点投篮」：5 次出手，选择罚球(1分)/中投(2分)/三分(3分)，
 * 在移动的力度条上停在目标区间内出手。规则完全在 core，UI 只负责动画与计时。
 * 与主系统联动：消耗 AP/精力、评级奖励影响力/担当/同学B好感与认可（影响竞选）、
 * 触发委托 shoot-grade、受班级政策 sports-festival 加成，并写入小游戏记录存档。
 */
import { clampValue } from './defaults';
import { addChronicle, addMemories, patchMoods, patchRelationships } from './social';
import { progressQuests, type QuestResult } from './quests';
import type { DebateGrade, GameContent, GameState } from './types';

export type ShootType = 'free' | 'mid' | 'three';

export interface ShootTypeInfo {
  id: ShootType;
  name: string;
  points: number;
  halfWidth: number;
  hint: string;
}

export const SHOOT_TYPES: Record<ShootType, ShootTypeInfo> = {
  free: { id: 'free', name: '罚球线', points: 1, halfWidth: 15, hint: '命中区最宽 · 稳拿 1 分' },
  mid: { id: 'mid', name: '中距离', points: 2, halfWidth: 9, hint: '命中区适中 · 2 分' },
  three: { id: 'three', name: '三分线', points: 3, halfWidth: 6, hint: '命中区最窄 · 高风险 3 分' },
};

export const SHOOT_ORDER: ShootType[] = ['free', 'mid', 'three'];
export const SHOOT_ATTEMPTS = 5;

export interface ShootRecord {
  attempt: number;
  shot: ShootType;
  marker: number;
  center: number;
  made: boolean;
  points: number;
}

export interface ShootSession {
  seed: number;
  attempt: number;
  total: number;
  shots: ShootRecord[];
  finished: boolean;
}

export function createShootSession(seed: number): ShootSession {
  return { seed: seed >>> 0, attempt: 0, total: 0, shots: [], finished: false };
}

/** 每次出手的目标中心（0..100）由种子、出手次数和投篮类型确定，便于公平练习与测试。 */
export function shootTargetCenter(session: ShootSession, shot: ShootType, attempt = session.attempt): number {
  const typeOffset = shot === 'free' ? 13 : shot === 'mid' ? 37 : 61;
  const mixed = (Math.imul(session.seed + 17, 1103515245) + Math.imul(attempt + 1, 2654435) + typeOffset * 7919) >>> 0;
  return 25 + (mixed % 51); // 25..75，保证两侧留出观察空间
}

/** 目标区间 [center-halfWidth, center+halfWidth]。 */
export function shootWindow(session: ShootSession, shot: ShootType, attempt = session.attempt): { center: number; halfWidth: number; min: number; max: number } {
  const center = shootTargetCenter(session, shot, attempt);
  const halfWidth = SHOOT_TYPES[shot].halfWidth;
  return { center, halfWidth, min: center - halfWidth, max: center + halfWidth };
}

export interface ShootResolution {
  session: ShootSession;
  record: ShootRecord | null;
  error: string | null;
}

/** 在力度条数值 marker（0..100）出手；|marker-center|≤halfWidth 即命中。 */
export function resolveShot(session: ShootSession, shot: ShootType, marker: number): ShootResolution {
  if (session.finished) return { session, record: null, error: '五次出手已经结束' };
  const range = shootWindow(session, shot);
  const value = Math.round(clampValue(marker, 0, 100));
  const made = Math.abs(value - range.center) <= range.halfWidth;
  const points = made ? SHOOT_TYPES[shot].points : 0;
  const record: ShootRecord = { attempt: session.attempt, shot, marker: value, center: range.center, made, points };
  const attempt = session.attempt + 1;
  const next: ShootSession = {
    ...session,
    attempt,
    total: session.total + points,
    shots: [...session.shots, record],
    finished: attempt >= SHOOT_ATTEMPTS,
  };
  return { session: next, record, error: null };
}

export function shootGrade(total: number): DebateGrade {
  if (total >= 11) return 'S';
  if (total >= 8) return 'A';
  if (total >= 5) return 'B';
  return 'C';
}

export function shootGradeInfo(grade: DebateGrade): { title: string; comment: string; rewards: string } {
  switch (grade) {
    case 'S':
      return { title: '神射手', comment: '五次出手几乎弹无虚发，围观的同学都为你鼓掌。', rewards: '影响力+3 · 担当+1 · 全体心情+2 · 同学B好感+3、认可+2' };
    case 'A':
      return { title: '手感火热', comment: '你的节奏很稳，大部分球都应声入网。', rewards: '影响力+2 · 担当+1 · 同学B好感+2、认可+1' };
    case 'B':
      return { title: '渐入佳境', comment: '有进有失，但手感正在回来。', rewards: '影响力+1 · 同学B好感+1' };
    default:
      return { title: '还需练习', comment: '这次出手太急了；先看清目标区，再选择稳妥的罚球或大胆三分。', rewards: '无属性奖励（仍消耗 1 AP 与 3 精力）' };
  }
}

export interface ShootStartResult {
  ok: boolean;
  error: string | null;
  session: ShootSession | null;
}

export function canStartShoot(state: GameState): { ok: boolean; error: string | null } {
  if (state.finished) return { ok: false, error: '本学期已结束' };
  if (state.currentEventId !== null) return { ok: false, error: '请先处理当前事件' };
  if (state.locationId !== 'playground') return { ok: false, error: '定点投篮需要在操场进行' };
  if (state.actionPoints < 1) return { ok: false, error: '行动点不足（需要 1 AP）' };
  if (state.player.energy < 5) return { ok: false, error: '精力不足（至少 5）' };
  if (state.actedThisPeriod.includes('minigame:shoot')) return { ok: false, error: '这个时段已经在操场投过篮了' };
  return { ok: true, error: null };
}

export function startShoot(state: GameState): ShootStartResult {
  const check = canStartShoot(state);
  if (!check.ok) return { ok: false, error: check.error, session: null };
  const periodIndex = state.period === 'morning' ? 0 : state.period === 'afternoon' ? 1 : 2;
  const seed = state.day * 131 + periodIndex * 29 + state.minigames.shoot.plays * 17 + state.player.energy;
  return { ok: true, error: null, session: createShootSession(seed) };
}

/** 结束并结算：扣 1 AP/3 精力，按评级给奖励/认可/记忆，受 sports-festival 政策增益。 */
export function finishShoot(state: GameState, content: GameContent, session: ShootSession): QuestResult {
  if (!session.finished) return { state, error: '还没有完成五次出手', notices: [] };
  const check = canStartShoot(state);
  if (!check.ok) return { state, error: check.error ?? '现在无法结算', notices: [] };
  const grade = shootGrade(session.total);
  const info = shootGradeInfo(grade);
  const before = state.minigames.shoot;
  const rank = { C: 0, B: 1, A: 2, S: 3 } as const;
  const better = session.total > before.bestScore || (session.total === before.bestScore && (before.bestGrade === null || rank[grade] > rank[before.bestGrade]));
  const policy = state.council.policies.includes('sports-festival') && state.council.compromisedPolicies?.includes('sports-festival') !== true;
  const infGain = (grade === 'S' ? 3 : grade === 'A' ? 2 : grade === 'B' ? 1 : 0) + (policy ? 1 : 0);
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: Math.max(0, state.player.energy - 3), influence: clampValue(state.player.influence + infGain) },
    reputation: { ...state.reputation, leadership: clampValue(state.reputation.leadership + (grade === 'S' || grade === 'A' ? 1 : 0)) },
    actedThisPeriod: [...state.actedThisPeriod, 'minigame:shoot'],
    minigames: {
      ...state.minigames,
      shoot: {
        plays: before.plays + 1,
        bestScore: better ? session.total : before.bestScore,
        bestGrade: better ? grade : before.bestGrade,
        lastGrade: grade,
        lastDay: state.day,
      },
    },
  };
  if (grade === 'S') {
    next = patchRelationships(next, [{ npcId: 'npc-b', affinity: 3, respect: 2 }]);
    next = patchMoods(next, { 'npc-a': 2, 'npc-b': 2, 'npc-c': 2 });
  } else if (grade === 'A') {
    next = patchRelationships(next, [{ npcId: 'npc-b', affinity: 2, respect: 1 }]);
  } else if (grade === 'B') {
    next = patchRelationships(next, [{ npcId: 'npc-b', affinity: 1 }]);
  }
  if (grade === 'S' || grade === 'A') {
    next = addMemories(next, [{ npcId: 'npc-b', kind: 'impressed', valence: grade === 'S' ? 2 : 1, summary: `操场上你五投${session.total}分，让同学B对你刮目相看` }]);
  }
  next = addChronicle(next, 'player', `操场定点投篮结束：${grade} 级「${info.title}」（${session.total}/15 分）${policy ? '，课间运动政策额外 +1 影响力' : ''}。${info.rewards}。`);
  next = progressQuests(next, content, { kind: 'shoot-grade', grade });
  return { state: next, error: null, notices: [`定点投篮 ${grade} 级「${info.title}」：${session.total}/15 分。${info.rewards}${policy ? '（课间运动政策 +1 影响力）' : ''}。`] };
}
