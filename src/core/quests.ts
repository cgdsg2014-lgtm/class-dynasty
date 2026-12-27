/**
 * 同学委托：接取 → 推进 → 完成/逾期失败 → 关系、记忆与班级评价变化。
 * 纯 TypeScript；engine 在对话/行动/小游戏/时段推进后调用相应钩子。
 */
import {
  addChronicle,
  addMemories,
  patchRelationships,
  patchTies,
} from './social';
import { recordSemesterEvidence } from './semester';
import type {
  DebateGrade,
  GameContent,
  GameState,
  Period,
  QuestDef,
  QuestOutcome,
  QuestRecord,
  StatKey,
} from './types';

export const QUEST_GRADE_RANK: Record<DebateGrade, number> = { C: 0, B: 1, A: 2, S: 3 };

function clamp100(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export type QuestTrigger =
  | { kind: 'action'; actionId: string }
  | { kind: 'talk-npc'; npcId: string }
  | { kind: 'debate-grade'; grade: DebateGrade }
  | { kind: 'shoot-grade'; grade: DebateGrade };

export interface QuestResult {
  state: GameState;
  error: string | null;
  notices: string[];
}

export function getQuestDef(content: GameContent, questId: string): QuestDef | null {
  return content.quests.find((quest) => quest.id === questId) ?? null;
}

export function getQuestRecord(state: GameState, questId: string): QuestRecord | null {
  return state.quests.find((record) => record.id === questId) ?? null;
}

export function canAcceptQuest(
  state: GameState,
  content: GameContent,
  questId: string,
): { ok: boolean; reason: string | null } {
  const def = getQuestDef(content, questId);
  if (def === null) return { ok: false, reason: '委托不存在' };
  if (getQuestRecord(state, questId) !== null) return { ok: false, reason: '这份委托已经接取过或已有结果' };
  if (state.finished) return { ok: false, reason: '本学期已结束' };
  if (state.currentEventId !== null) return { ok: false, reason: '请先处理当前事件' };
  if (!(def.giverNpcId in content.npcs)) return { ok: false, reason: '委托发起人不存在' };
  return { ok: true, reason: null };
}

export function isQuestObjectiveMet(objective: QuestDef['objective'], trigger: QuestTrigger): boolean {
  if (trigger.kind === 'action') return objective.kind === 'action' && objective.targetId === trigger.actionId;
  if (trigger.kind === 'talk-npc') return objective.kind === 'talk-npc' && objective.targetId === trigger.npcId;
  if (objective.kind === 'debate-grade' && trigger.kind === 'debate-grade') {
    const required = (objective.targetId ?? 'B') as DebateGrade;
    return QUEST_GRADE_RANK[trigger.grade] >= (QUEST_GRADE_RANK[required] ?? 1);
  }
  if (objective.kind === 'shoot-grade' && trigger.kind === 'shoot-grade') {
    const required = (objective.targetId ?? 'B') as DebateGrade;
    return QUEST_GRADE_RANK[trigger.grade] >= (QUEST_GRADE_RANK[required] ?? 1);
  }
  return false;
}

export function acceptQuest(state: GameState, content: GameContent, questId: string): QuestResult {
  const check = canAcceptQuest(state, content, questId);
  if (!check.ok) return { state, error: check.reason ?? '无法接取', notices: [] };
  const def = getQuestDef(content, questId)!;
  const record: QuestRecord = {
    id: questId,
    status: 'active',
    progress: 0,
    acceptedDay: state.day,
    dueDay: state.day + def.dueDays,
  };
  const giver = content.npcs[def.giverNpcId];
  let next: GameState = { ...state, quests: [...state.quests, record] };
  next = addChronicle(
    next,
    'quest',
    `你接下了${giver?.name ?? '同学'}的委托「${def.title}」：${def.objective.label}（需在第 ${record.dueDay} 天结束前完成）。`,
  );
  return {
    state: next,
    error: null,
    notices: [`接取委托「${def.title}」：${def.objective.label}，期限第 ${record.dueDay} 天。`],
  };
}

function applyOutcome(state: GameState, outcome: QuestOutcome): GameState {
  let next = state;
  if (outcome.stats !== undefined) {
    const player = { ...next.player };
    for (const [stat, delta] of Object.entries(outcome.stats)) {
      if (typeof delta === 'number') player[stat as StatKey] = clamp100(player[stat as StatKey] + delta);
    }
    next = { ...next, player };
  }
  if (outcome.reputation !== undefined) {
    const { reliability = 0, leadership = 0, empathy = 0 } = outcome.reputation;
    next = {
      ...next,
      reputation: {
        reliability: clamp100(next.reputation.reliability + reliability),
        leadership: clamp100(next.reputation.leadership + leadership),
        empathy: clamp100(next.reputation.empathy + empathy),
      },
    };
  }
  if (outcome.npc !== undefined) {
    next = patchRelationships(
      next,
      outcome.npc.map((item) => ({
        npcId: item.npcId,
        affinity: item.affinity ?? 0,
        trust: item.trust ?? 0,
        respect: item.respect ?? 0,
      })),
    );
  }
  if (outcome.ties !== undefined) next = patchTies(next, outcome.ties);
  if (outcome.memory !== undefined) next = addMemories(next, outcome.memory);
  return next;
}

function finishQuest(
  state: GameState,
  content: GameContent,
  record: QuestRecord,
  status: 'completed' | 'failed',
): GameState {
  const def = getQuestDef(content, record.id);
  if (def === null) return state;
  const outcome = status === 'completed' ? def.rewards : def.failure;
  const updated: QuestRecord = {
    ...record,
    status,
    completedDay: status === 'completed' ? state.day : undefined,
  };
  let next: GameState = {
    ...state,
    quests: state.quests.map((item) => (item.id === record.id ? updated : item)),
  };
  next = applyOutcome(next, outcome);
  next = addChronicle(
    next,
    'quest',
    `${status === 'completed' ? '完成' : '失约'}委托「${def.title}」：${outcome.resultText}`,
  );
  if (status === 'completed') {
    next = recordSemesterEvidence(next, 'quest', 1, record.id);
    if (def.giverNpcId === 'npc-a' && def.objective.kind === 'action' && def.objective.targetId === 'study-library') {
      next = recordSemesterEvidence(next, 'learning', 1, `quest:${record.id}`);
    }
  }
  return next;
}

/** 根据实际行为推进所有匹配的进行中委托（只增加一次进度）。 */
export function progressQuests(state: GameState, content: GameContent, trigger: QuestTrigger): GameState {
  let next = state;
  const active = state.quests.filter((record) => record.status === 'active');
  for (const record of state.quests.filter((item) => item.status === 'active')) {
    const def = getQuestDef(content, record.id);
    if (def === null) continue;
    if (!isQuestObjectiveMet(def.objective, trigger)) continue;
    const progress = Math.min(def.objective.count, record.progress + 1);
    const updated: QuestRecord = { ...record, progress };
    next = { ...next, quests: next.quests.map((item) => (item.id === record.id ? updated : item)) };
    if (progress >= def.objective.count) {
      next = finishQuest(next, content, updated, 'completed');
    }
  }
  return active.length === 0 ? state : next;
}

/** 跨日时检查逾期：dueDay 当天结束仍未完成 → 失败并结算后果。 */
export function expireOverdueQuests(state: GameState, content: GameContent): GameState {
  let next = state;
  for (const record of state.quests.filter((item) => item.status === 'active')) {
    if (next.day <= record.dueDay) continue;
    next = finishQuest(next, content, record, 'failed');
  }
  return next;
}

/** 进行中的委托是否已逾期当天（供 UI 展示紧迫度）。 */
export function questUrgency(record: QuestRecord, day: number): 'overdue' | 'due-today' | 'soon' | 'normal' {
  if (record.status !== 'active') return 'normal';
  if (day > record.dueDay) return 'overdue';
  if (day === record.dueDay) return 'due-today';
  if (record.dueDay - day === 1) return 'soon';
  return 'normal';
}

export function questStatusLabel(status: QuestRecord['status']): string {
  return { active: '进行中', completed: '已完成', failed: '已失约' }[status];
}

export function periodLabelShort(period: Period): string {
  return { morning: '上午', afternoon: '下午', afterSchool: '放学后' }[period];
}
