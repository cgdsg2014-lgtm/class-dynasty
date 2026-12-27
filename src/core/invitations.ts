/**
 * Stage 10：NPC 主动邀约（纯函数）。
 *
 * 与 ChatGPT 的实施前回答完全一致的部分：
 * - 好感 >= 65、信任 >= 50；每 NPC 每校日最多 1 次，全班每日最多 2 次；
 * - 非阻断：显示在今日指引里，接受/稍后/婉拒；不消耗 AP，不扣好感；
 * - 接受后到 NPC 的计划地点，抵达时触发对话；被拒绝只留轻微记忆；当日过期。
 *
 * 实现说明（ChatGPT 未掌握的实现细节，已写入 docs/GPT_STAGE10_IMPLEMENTATION_QA 的 DSH 备注）：
 * - 现有 social.plans 会被每个时段重建，不能安全地存放跨时段邀请；因此新增
 *   social.invitations，并在 v5 schema 中校验。
 * - 当前 NPC 每时段会换计划地点；为避免“稍后”后地点失效，首版只在放学后生成邀约
 *   （此时当日剩余计划不再变化）。其他时段邀约放到后续迭代。
 */
import { addChronicle, addMemories, planForNpc } from './social';
import type { GameContent, GameState, InvitationStatus, SocialInvitation } from './types';

export const INVITATION_MIN_AFFINITY = 65;
export const INVITATION_MIN_TRUST = 50;
export const INVITATION_MAX_PER_DAY = 2;
export const INVITATION_MAX_PER_NPC_PER_DAY = 1;
/** 保留最近若干条记录，避免存档无限增长；过期/已拒绝记录本身也保留作追踪。 */
const INVITATION_HISTORY_LIMIT = 30;

export type InvitationAction = 'accept' | 'snooze' | 'decline';

export interface InvitationResponseResult {
  state: GameState;
  error: string | null;
}

function todayInvitations(state: GameState): SocialInvitation[] {
  return state.social.invitations.filter((item) => item.createdDay === state.day);
}

function invitationLocationName(content: GameContent, invitation: SocialInvitation): string {
  return content.locations[invitation.locationId]?.name ?? invitation.locationId;
}

export function invitationNpcName(state: GameState, invitation: SocialInvitation): string {
  return state.npcs.find((npc) => npc.id === invitation.npcId)?.name ?? invitation.npcId;
}

export function invitationText(state: GameState, content: GameContent, invitation: SocialInvitation): string {
  return `${invitationNpcName(state, invitation)}想约你在${invitationLocationName(content, invitation)}聊聊`;
}

/** 今日还值得展示的邀约（pending / accepted；snoozed 视为“稍后再说”，暂时收起）。 */
export function visibleInvitations(state: GameState): SocialInvitation[] {
  return todayInvitations(state).filter(
    (item) => item.status === 'pending' || item.status === 'accepted',
  );
}

/**
 * 在放学后计划生成之后调用：为满足关系门槛的 NPC 生成至多两条邀约。
 * 若 NPC 的计划地点就是玩家所在地，则没有“邀约前往”的意义，跳过；玩家可以直接交谈。
 */
export function maybeCreateInvitations(state: GameState, content: GameContent): GameState {
  if (state.finished || state.semester.status !== 'active') return state;
  if (state.period !== 'afterSchool') return state;
  const existing = todayInvitations(state);
  if (existing.length >= INVITATION_MAX_PER_DAY) return state;
  const added: SocialInvitation[] = [];
  for (const def of Object.values(content.npcs)) {
    if (existing.length + added.length >= INVITATION_MAX_PER_DAY) break;
    const npc = state.npcs.find((item) => item.id === def.id);
    if (npc === undefined) continue;
    if (npc.affinity < INVITATION_MIN_AFFINITY || npc.trust < INVITATION_MIN_TRUST) continue;
    if (existing.some((item) => item.npcId === def.id)) continue;
    const plan = planForNpc(state, content, def.id);
    if (plan === null) continue;
    if (plan.locationId === state.locationId) continue;
    added.push({
      id: `invite:${state.day}:${def.id}`,
      npcId: def.id,
      locationId: plan.locationId,
      createdDay: state.day,
      expiresDay: state.day,
      status: 'pending',
    });
  }
  if (added.length === 0) return state;
  const invitations = [...state.social.invitations, ...added].slice(-INVITATION_HISTORY_LIMIT);
  let next: GameState = { ...state, social: { ...state.social, invitations } };
  next = addChronicle(next, 'politics', `放学后，${added.map((item) => `${invitationNpcName(next, item)}想在${invitationLocationName(content, item)}和你聊聊`).join('；')}。`);
  return next;
}

/** 回应一条今日邀约：接受 / 稍后 / 婉拒。UI 只通过这个纯函数修改状态。 */
export function respondToInvitation(
  state: GameState,
  content: GameContent,
  invitationId: string,
  action: InvitationAction,
): InvitationResponseResult {
  const invitation = state.social.invitations.find((item) => item.id === invitationId);
  if (invitation === undefined) return { state, error: '这条邀约已经不存在了' };
  if (invitation.createdDay !== state.day || invitation.expiresDay < state.day) {
    return { state, error: '这条邀约已经过期' };
  }
  if (invitation.status !== 'pending') return { state, error: '这条邀约已经回应过了' };
  const status: InvitationStatus = action === 'accept' ? 'accepted' : action === 'snooze' ? 'snoozed' : 'declined';
  let next: GameState = {
    ...state,
    social: {
      ...state.social,
      invitations: state.social.invitations.map((item) => (item.id === invitationId ? { ...item, status } : item)),
    },
  };
  if (action === 'decline') {
    const name = invitationNpcName(next, invitation);
    next = addMemories(next, [
      {
        npcId: invitation.npcId,
        kind: 'invitation-declined' as const,
        valence: 0 as const,
        summary: `你婉拒了${name}的邀约，${name}没有放在心上`,
      },
    ]);
    next = addChronicle(next, 'player', `你婉拒了${name}在${invitationLocationName(content, invitation)}的邀约；${name}表示没关系。`);
  } else if (action === 'accept') {
    next = addChronicle(next, 'player', `你答应了${invitationNpcName(next, invitation)}的邀约，准备在${invitationLocationName(content, invitation)}见面。`);
  }
  return { state: next, error: null };
}

/**
 * 玩家抵达某地点时调用：若这里有已接受的今日邀约且 NPC 当前计划就在此处，
 * 将邀约标记为完成并返回 NPC id，让 UI 打开对话。
 */
export function resolveInvitationArrival(
  state: GameState,
  content: GameContent,
): { state: GameState; npcId: string | null } {
  if (state.period !== 'afterSchool') return { state, npcId: null };
  const accepted = state.social.invitations.find(
    (item) =>
      item.status === 'accepted' &&
      item.createdDay === state.day &&
      item.expiresDay >= state.day &&
      item.locationId === state.locationId,
  );
  if (accepted === undefined) return { state, npcId: null };
  const plan = planForNpc(state, content, accepted.npcId);
  if (plan === null || plan.locationId !== state.locationId) return { state, npcId: null };
  const name = invitationNpcName(state, accepted);
  let next: GameState = {
    ...state,
    social: {
      ...state.social,
      invitations: state.social.invitations.map((item) =>
        item.id === accepted.id ? { ...item, status: 'completed' } : item,
      ),
    },
  };
  next = addChronicle(next, 'player', `你如约来到${invitationLocationName(content, accepted)}，见到了${name}。`);
  return { state: next, npcId: accepted.npcId };
}

/** 新的一天：把昨日未处理的邀约标为 expired（不扣关系）。 */
export function expireInvitations(state: GameState): GameState {
  let changed = false;
  const invitations = state.social.invitations.map((item) => {
    if (
      item.expiresDay < state.day &&
      (item.status === 'pending' || item.status === 'accepted' || item.status === 'snoozed')
    ) {
      changed = true;
      return { ...item, status: 'expired' as const };
    }
    return item;
  });
  if (!changed) return state;
  return { ...state, social: { ...state.social, invitations } };
}
