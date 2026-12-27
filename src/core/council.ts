/**
 * 班委团队（学习/纪律/劳动委员）、班级提案与政策、履职与职务更替、班长罢免。
 * 班长仍由 politics.holder 管理；玩家每届最多担任一个职务（班长或一个委员）。
 * 所有投票/评价均由可见状态确定性计算，无随机数。
 */
import { clampValue, defaultCouncil } from './defaults';
import {
  addChronicle,
  addMemories,
  getMood,
  getTieWarmth,
  memoryBias,
  patchMoods,
  patchRelationships,
} from './social';
import { recordSemesterEvidence } from './semester';
import type {
  CommitteeRole,
  CouncilState,
  GameContent,
  GameState,
  NpcState,
  NpcStyle,
  PolicyId,
  ProposalId,
  ProposalResult,
  ProposalVote,
  RecallResult,
  RecallVote,
} from './types';

export interface CouncilResult {
  state: GameState;
  error: string | null;
  notices: string[];
}

export interface RoleInfo {
  id: CommitteeRole;
  name: string;
  defaultHolder: string;
  requirement: string;
  dutyLabel: string;
  dutyText: string;
  locations: string[];
  effectText: string;
}

export const COMMITTEE_ROLES: CommitteeRole[] = ['study', 'discipline', 'labor'];

export const ROLE_INFO: Record<CommitteeRole, RoleInfo> = {
  study: {
    id: 'study',
    name: '学习委员',
    defaultHolder: 'npc-a',
    requirement: '学业 ≥ 32 且 守信 ≥ 50',
    dutyLabel: '组织学习互助',
    dutyText: '在教室或图书馆组织一次学习互助：学业+2、担当+1，同学A好感/认可提升。',
    locations: ['classroom', 'library'],
    effectText: '在任被动：图书馆自习额外获得学业 +1；履职满 3 次获得担当与认可奖励。',
  },
  discipline: {
    id: 'discipline',
    name: '纪律委员',
    defaultHolder: 'npc-c',
    requirement: '守信 ≥ 60 且 体谅 ≥ 55',
    dutyLabel: '巡视并维持纪律',
    dutyText: '在教室或走廊巡视维持秩序：守信/体谅+1、班级纪律+3，全体同学心情+1，同学C认可+1。',
    locations: ['classroom', 'corridor'],
    effectText: '在任被动：上午按时到班时班级纪律额外 +1、守信+1；迟到/缺席的纪律扣分减少 2 分。',
  },
  labor: {
    id: 'labor',
    name: '劳动委员',
    defaultHolder: 'npc-b',
    requirement: '体谅 ≥ 55 且 守信 ≥ 50',
    dutyLabel: '组织班级劳动',
    dutyText: '在教室或走廊安排值日与大扫除：体谅+2、守信+1，全体同学好感+1、心情+1。',
    locations: ['classroom', 'corridor'],
    effectText: '在任被动：执行「班级服务」时额外获得体谅 +1；履职满 3 次获得担当与认可奖励。',
  },
};

export interface ProposalInfo {
  id: ProposalId;
  title: string;
  description: string;
  effectText: string;
  bases: Record<NpcStyle, number>;
  /** 智斗 Step 3：调整条款后的折中版（效果减弱、换取部分同学支持）。 */
  compromiseTitle: string;
  compromiseDescription: string;
  compromiseEffectText: string;
  compromiseBases: Record<NpcStyle, number>;
}

export const PROPOSALS: Record<ProposalId, ProposalInfo> = {
  'study-sprint': {
    id: 'study-sprint',
    title: '设立每日自习互助时段',
    description: '每天留出一段安静自习的时间，学习委员带着大家一起整理错题。',
    effectText: '通过后：图书馆自习额外获得学业 +1（每次自习生效）。',
    bases: { scholar: 3, mediator: 1.2, politician: -0.3 },
    compromiseTitle: '设立自习互助时段（精简版）',
    compromiseDescription: '每周只安排三次自习互助，减少对课间和休息时间的占用。',
    compromiseEffectText: '通过后：图书馆自习仍额外获得学业 +1，但每人每天只触发一次（折中版）。',
    compromiseBases: { scholar: 2.2, mediator: 1.6, politician: 0.8 },
  },
  'fair-duty': {
    id: 'fair-duty',
    title: '班费与值日公开制度',
    description: '班费收支和值日安排公开贴在公告栏，让每个人都能查得到。',
    effectText: '通过后：班级服务额外获得守信 +1、体谅 +1、全体好感 +1；通过当场全体信任 +1。',
    bases: { scholar: 0.8, mediator: 3, politician: -1.2 },
    compromiseTitle: '班费与值日公开制度（简化版）',
    compromiseDescription: '只公开班费收支和值日安排，减少流程负担。',
    compromiseEffectText: '通过后：班级服务仍额外获得守信 +1，但不再附带体谅 +1 与全体好感 +1；通过当场全体信任 +1（折中版）。',
    compromiseBases: { scholar: 0.8, mediator: 2.0, politician: 0.2 },
  },
  'sports-festival': {
    id: 'sports-festival',
    title: '课间运动十分钟',
    description: '每天课间留十分钟到操场活动，让紧绷的班级气氛松一松。',
    effectText: '通过后：全体心情 +4；操场「定点投篮」结算时额外获得影响力 +1。',
    bases: { scholar: 0.2, mediator: 1.2, politician: 2.8 },
    compromiseTitle: '课间运动十分钟（缩短版）',
    compromiseDescription: '每天课间只留五分钟到操场活动，降低对作息的影响。',
    compromiseEffectText: '通过后：全体心情 +2（原为 +4），投篮不再获得额外影响力（折中版）。',
    compromiseBases: { scholar: 0.6, mediator: 1.4, politician: 2.6 },
  },
};

export const PROPOSAL_ORDER: ProposalId[] = ['study-sprint', 'fair-duty', 'sports-festival'];

function styleOf(content: GameContent, npcId: string): NpcStyle {
  return content.npcs[npcId]?.style ?? 'scholar';
}

export function councilOf(state: GameState): CouncilState {
  return state.council ?? defaultCouncil();
}

export function hasPolicy(state: GameState, policy: PolicyId): boolean {
  return councilOf(state).policies.includes(policy);
}

export function holderName(state: GameState, npcId: string | null): string {
  if (npcId === null) return '空缺';
  if (npcId === 'player') return '玩家';
  return state.npcs.find((npc) => npc.id === npcId)?.name ?? npcId;
}

export function roleNameOf(role: CommitteeRole): string {
  return ROLE_INFO[role].name;
}

export function servedDays(state: GameState): number {
  const start = state.politics.termStartDay;
  return start === null ? 0 : Math.max(0, state.day - start);
}

// ---------------------------------------------------------------------------
// 申请担任委员（教师办公室，1 AP/2 精力；每届最多一个委员职务）
// ---------------------------------------------------------------------------

export function committeeEligibility(state: GameState, role: CommitteeRole): { ok: boolean; reason: string | null } {
  const info = ROLE_INFO[role];
  const c = councilOf(state);
  if (state.politics.holder === 'player') return { ok: false, reason: '你正在担任班长，每届只能担任一个职务' };
  if (c.playerRole !== null) return { ok: false, reason: `你已经担任${roleNameOf(c.playerRole)}，每届最多担任一个委员职务` };
  if (role === 'study' && !(state.player.knowledge >= 32 && state.reputation.reliability >= 50)) return { ok: false, reason: `学业和守信还不够：需要${info.requirement}` };
  if (role === 'discipline' && !(state.reputation.reliability >= 60 && state.reputation.empathy >= 55)) return { ok: false, reason: `守信和体谅还不够：需要${info.requirement}` };
  if (role === 'labor' && !(state.reputation.empathy >= 55 && state.reputation.reliability >= 50)) return { ok: false, reason: `体谅和守信还不够：需要${info.requirement}` };
  return { ok: true, reason: null };
}

export function applyForCommittee(state: GameState, _content: GameContent, role: CommitteeRole): CouncilResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (state.locationId !== 'office') return { state, error: '请到教师办公室向班主任自荐', notices: [] };
  const check = committeeEligibility(state, role);
  if (!check.ok) return { state, error: check.reason ?? '目前不符合条件', notices: [] };
  if (state.actedThisPeriod.includes('council:apply')) return { state, error: '这个时段已经申请过委员岗位了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  if (state.player.energy < 5) return { state, error: '精力不足（至少 5）', notices: [] };
  const info = ROLE_INFO[role];
  const c = councilOf(state);
  const previous = c.holders[role];
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clampValue(state.player.energy - 2) },
    reputation: {
      ...state.reputation,
      leadership: clampValue(state.reputation.leadership + 1),
      empathy: clampValue(state.reputation.empathy + 1),
    },
    actedThisPeriod: [...state.actedThisPeriod, 'council:apply'],
    council: {
      ...c,
      holders: { ...c.holders, [role]: 'player' },
      playerRole: role,
      appointedDay: { ...c.appointedDay, [role]: state.day },
      dutyProgress: { ...c.dutyProgress, [role]: 0 },
      dutyCompleted: { ...c.dutyCompleted, [role]: false },
    },
  };
  next = patchRelationships(next, state.npcs.map((npc) => ({ npcId: npc.id, respect: 1 })));
  if (previous !== null && previous !== 'player') {
    next = patchMoods(next, { [previous]: -2 });
  }
  next = addChronicle(next, 'politics', `你到教师办公室自荐，班主任任命你为${info.name}${previous && previous !== 'player' ? `（原由${holderName(next, previous)}负责）` : ''}。${info.effectText}`);
  return { state: next, error: null, notices: [`受聘为${info.name}：每届最多担任一个职务，请完成至少 ${c.dutyTarget} 次履职。`] };
}

// ---------------------------------------------------------------------------
// 委员履职（课堂/走廊等，1 AP，每时段一次）
// ---------------------------------------------------------------------------

export function performCommitteeDuty(state: GameState, content: GameContent): CouncilResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  const c = councilOf(state);
  const role = c.playerRole;
  if (role === null) return { state, error: '你目前不是班委成员', notices: [] };
  const info = ROLE_INFO[role];
  if (!info.locations.includes(state.locationId)) return { state, error: `${info.name}履职需要在${info.locations.map((id) => content.locations[id]?.name ?? id).join('或')}进行`, notices: [] };
  if (state.actedThisPeriod.includes('council:duty')) return { state, error: '本时段已经履行过委员职责了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  const energyCost = role === 'discipline' ? 2 : 3;
  if (state.player.energy < energyCost) return { state, error: `精力不足（至少 ${energyCost}）`, notices: [] };
  const wasCompleted = c.dutyCompleted[role] === true;
  const progress = Math.min(c.dutyTarget, (c.dutyProgress[role] ?? 0) + 1);
  const completed = wasCompleted || progress >= c.dutyTarget;
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clampValue(state.player.energy - energyCost) },
    actedThisPeriod: [...state.actedThisPeriod, 'council:duty'],
    council: { ...c, dutyProgress: { ...c.dutyProgress, [role]: progress }, dutyCompleted: { ...c.dutyCompleted, [role]: completed } },
  };
  let notice = '';
  if (role === 'study') {
    next = {
      ...next,
      player: { ...next.player, knowledge: clampValue(next.player.knowledge + 2) },
      reputation: { ...next.reputation, leadership: clampValue(next.reputation.leadership + 1) },
    };
    next = patchRelationships(next, [{ npcId: 'npc-a', affinity: 2, respect: 1 }]);
    next = patchMoods(next, { 'npc-a': 2 });
    notice = '你作为学习委员组织了学习互助：学业 +2、担当 +1，同学A更认可你了。';
  } else if (role === 'discipline') {
    next = {
      ...next,
      reputation: {
        ...next.reputation,
        reliability: clampValue(next.reputation.reliability + 1),
        empathy: clampValue(next.reputation.empathy + 1),
      },
      school: { ...next.school, discipline: clampValue(next.school.discipline + 3) },
    };
    next = patchRelationships(next, [{ npcId: 'npc-c', respect: 1 }]);
    next = patchMoods(next, { 'npc-a': 1, 'npc-b': 1, 'npc-c': 1 });
    notice = '你巡视并维持了班级秩序：守信 +1、体谅 +1、班级纪律 +3，全体同学心情 +1。';
  } else {
    next = {
      ...next,
      reputation: {
        ...next.reputation,
        empathy: clampValue(next.reputation.empathy + 2),
        reliability: clampValue(next.reputation.reliability + 1),
      },
    };
    next = patchRelationships(next, state.npcs.map((npc) => ({ npcId: npc.id, affinity: 1 })));
    next = patchMoods(next, { 'npc-a': 1, 'npc-b': 1, 'npc-c': 1 });
    notice = '你作为劳动委员安排了值日和大扫除：体谅 +2、守信 +1，全体同学好感 +1、心情 +1。';
  }
  if (progress >= c.dutyTarget && c.dutyCompleted[role] !== true) {
    next = {
      ...next,
      reputation: { ...next.reputation, leadership: clampValue(next.reputation.leadership + 1) },
    };
    next = patchRelationships(next, state.npcs.map((npc) => ({ npcId: npc.id, respect: 1 })));
    next = addMemories(next, state.npcs.map((npc) => ({
      npcId: npc.id,
      kind: 'helped-class' as const,
      valence: 1 as const,
      summary: `看到你作为${info.name}认真履职，完成了本届职责`,
    })));
    next = addChronicle(next, 'politics', `你作为${info.name}完成了本届履职（${progress}/${c.dutyTarget}），班主任和同学们都看在眼里：担当 +1、全体认可 +1。`);
    notice += ` 履职达到 ${c.dutyTarget}/${c.dutyTarget}：担当 +1、全体认可 +1。`;
  } else {
    next = addChronicle(next, 'politics', `${info.name}履职（${progress}/${c.dutyTarget}）：${notice}`);
  }
  if (!wasCompleted) {
    next = recordSemesterEvidence(next, 'duty', 1, `duty:${role}:${progress}`);
  }
  return { state: next, error: null, notices: [notice] };
}

/** 被动：图书馆自习时，学习委员额外 +1 学业（由 engine 调用）。 */
export function onStudyActionPassive(state: GameState): GameState {
  if (councilOf(state).playerRole !== 'study') return state;
  return { ...state, player: { ...state.player, knowledge: clampValue(state.player.knowledge + 1) } };
}

/** 班委长期零履职：任命满 2 天后仍 0 进度，班主任改任默认人选。 */
export function maybeReplaceUnderperformingCommittee(state: GameState, _content: GameContent): GameState {
  let next = state;
  const c = councilOf(next);
  const role = c.playerRole;
  if (role === null) return next;
  const since = c.appointedDay[role] ?? next.day;
  const progress = c.dutyProgress[role] ?? 0;
  if (next.day - since < 2 || progress > 0 || c.dutyCompleted[role] === true) return next;
  const successor = ROLE_INFO[role].defaultHolder;
  const holders = { ...c.holders, [role]: successor };
  const info = ROLE_INFO[role];
  next = {
    ...next,
    reputation: { ...next.reputation, leadership: clampValue(next.reputation.leadership - 1) },
    council: { ...c, holders, playerRole: null },
    school: { ...next.school, teacherNotes: [...next.school.teacherNotes, `第 ${next.day} 天：因你担任${info.name}两天仍未履职，班主任改由${holderName(next, successor)}负责。`].slice(-14) },
  };
  next = addChronicle(next, 'politics', `班主任注意到你担任${info.name}已经两天却没有履职记录，决定改由${holderName(next, successor)}负责。你的担当下降。`);
  return next;
}

// ---------------------------------------------------------------------------
// 班级提案与政策（教室，1 AP/2 精力；每届任期只能提出一次）
// ---------------------------------------------------------------------------

export function proposalVote(state: GameState, content: GameContent, proposalId: ProposalId, voter: NpcState, compromised = false): ProposalVote {
  const proposal = PROPOSALS[proposalId];
  const style = styleOf(content, voter.id);
  const base = (compromised ? proposal.compromiseBases : proposal.bases)[style];
  const mood = getMood(state, voter.id);
  const bias = memoryBias(state, voter.id);
  const monitorBonus = state.politics.holder === 'player' ? 0.5 : 0;
  const score = Math.round((base + voter.affinity * 0.035 + voter.trust * 0.03 + voter.respect * 0.035 + bias * 0.5 + (mood - 50) * 0.02 + monitorBonus) * 10) / 10;
  const stance: ProposalVote['stance'] = score >= 5.4 ? 'support' : score <= 3.8 ? 'oppose' : 'neutral';
  const bits: string[] = [];
  if (compromised) bits.push('折中版：条款更温和');
  if (Math.abs(base) >= 1) bits.push(base > 0 ? `本题贴合${voter.name}的关切` : `${voter.name}对这类提议兴趣不大`);
  else if (style === 'politician') bits.push('同学B更看重实际收益与班级气氛');
  else if (style === 'scholar') bits.push('同学A重视学风与踏实');
  else bits.push('同学C重视公平与每个人的感受');
  bits.push(`好感 ${voter.affinity} / 信任 ${voter.trust} / 认可 ${voter.respect}`);
  if (bias > 0) bits.push('记得你做过的好事');
  if (bias < 0) bits.push('仍记得之前的不快');
  if (mood >= 65) bits.push('心情不错');
  if (mood <= 35) bits.push('心情欠佳');
  const label = stance === 'support' ? '支持' : stance === 'oppose' ? '反对' : '观望';
  return { npcId: voter.id, npcName: voter.name, stance, score, reason: `${label}（${score} 分）：${bits.join('，')}。` };
}

export function previewProposal(state: GameState, content: GameContent, proposalId: ProposalId, compromised = false): ProposalVote[] {
  return state.npcs.map((npc) => proposalVote(state, content, proposalId, npc, compromised));
}

export function proposalBlockReason(state: GameState, proposalId: ProposalId): string | null {
  if (state.finished) return '本学期已结束';
  if (state.currentEventId !== null) return '请先处理当前事件';
  const c = councilOf(state);
  if (c.lastProposal !== null && c.lastProposal.term === state.politics.term) return '本届任期已经提出过提案，下次改选后可再提出';
  if (c.policies.includes(proposalId)) return '这项班级政策已经生效';
  if (state.locationId !== 'classroom') return '需要回到教室在全班面前提出提案';
  if (state.actionPoints < 1) return '行动点不足';
  if (state.player.energy < 2) return '精力不足（至少 2）';
  return null;
}

export function proposePolicy(state: GameState, content: GameContent, proposalId: ProposalId, compromised = false): CouncilResult {
  const block = proposalBlockReason(state, proposalId);
  if (block !== null) return { state, error: block, notices: [] };
  const info = PROPOSALS[proposalId];
  const c = councilOf(state);
  const votes = previewProposal(state, content, proposalId, compromised);
  const supports = votes.filter((vote) => vote.stance === 'support').length;
  const opposes = votes.filter((vote) => vote.stance === 'oppose').length;
  const passed = supports >= 2;
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clampValue(state.player.energy - 2) },
    reputation: {
      ...state.reputation,
      leadership: clampValue(state.reputation.leadership + (passed ? 2 : -1)),
      empathy: clampValue(state.reputation.empathy + (passed ? 1 : 0)),
    },
  };
  const title = compromised ? info.compromiseTitle : info.title;
  const effectText = compromised ? info.compromiseEffectText : info.effectText;
  const result: ProposalResult = {
    term: state.politics.term,
    day: state.day,
    proposalId,
    title,
    passed,
    votes,
    compromised,
    summary: passed ? `提案「${title}」以 ${supports} 票支持、${opposes} 票反对获得通过！` : `提案「${title}」只获得 ${supports} 票支持、${opposes} 票反对，未能通过。`,
  };
  let nextCouncil: CouncilState = { ...c, lastProposal: result };
  if (passed) {
    nextCouncil = {
      ...nextCouncil,
      policies: c.policies.includes(proposalId) ? c.policies : [...c.policies, proposalId],
      compromisedPolicies: compromised
        ? [...new Set([...(c.compromisedPolicies ?? []), proposalId])]
        : (c.compromisedPolicies ?? []).filter((id) => id !== proposalId),
    };
    next = patchRelationships(next, votes.filter((v) => v.stance === 'support').map((v) => ({ npcId: v.npcId, respect: 1 })));
    if (proposalId === 'fair-duty') {
      next = patchRelationships(next, next.npcs.map((npc) => ({ npcId: npc.id, trust: 1 })));
    } else if (proposalId === 'sports-festival') {
      const moodDelta = compromised ? 2 : 4;
      next = patchMoods(next, { 'npc-a': moodDelta, 'npc-b': moodDelta, 'npc-c': moodDelta });
    }
  }
  next = { ...next, council: nextCouncil };
  next = addChronicle(next, 'politics', `${result.summary}${passed ? `政策效果已生效：${effectText}` : ' 提案失败消耗了你的担当与精力，但同学们记住了你的主张。'}`);
  return { state: next, error: null, notices: [`${result.summary}${passed ? ` ${effectText}` : ' 担当 -1、精力 -2。'}`] };
}

// ---------------------------------------------------------------------------
// 班长罢免：玩家可在教室对同学B提出不信任案；玩家任上班主任/同学也会在评价过低时自动发起
// ---------------------------------------------------------------------------

export function recallVote(state: GameState, content: GameContent, target: 'player' | 'npc-b', voter: NpcState): RecallVote {
  const politics = state.politics;
  if (voter.id === target) {
    return { npcId: voter.id, voterName: voter.name, support: false, score: 0, reason: '被罢免对象本人不参与对自己不利的表决，按反对计。' };
  }
  const style = styleOf(content, voter.id);
  const bias = memoryBias(state, voter.id);
  const mood = getMood(state, voter.id);
  if (target === 'player') {
    const score = Math.round(((60 - politics.approval) + (55 - voter.respect) * 0.4 + (50 - voter.trust) * 0.3 + bias * 1.5 + (style === 'politician' ? 3 : 0)) * 10) / 10;
    const support = score >= 18;
    return {
      npcId: voter.id,
      voterName: voter.name,
      support,
      score,
      reason: `${support ? '支持罢免' : '反对罢免'}（${score} 分）：履职评价 ${politics.approval}、认可 ${voter.respect}、信任 ${voter.trust}${bias < 0 ? '，且记得你曾失约' : ''}。`,
    };
  }
  if (voter.id === 'npc-b') {
    return { npcId: voter.id, voterName: voter.name, support: false, score: 0, reason: '同学B是被罢免对象，按反对计。' };
  }
  const tie = getTieWarmth(state, 'npc-b', voter.id);
  const alliance = ((voter.affinity + voter.trust + voter.respect) / 3 - 45) * 0.4;
  const score = Math.round(((50 - tie) * 0.6 + (50 - mood) * 0.2 + alliance + bias * 0.8 + (style === 'mediator' ? 1.5 : 0)) * 10) / 10;
  const support = score >= 14;
  return {
    npcId: voter.id,
    voterName: voter.name,
    support,
    score,
    reason: `${support ? '支持罢免' : '反对罢免'}（${score} 分）：与B关系温度 ${tie}、自身心情 ${mood}、对你的综合信任 ${Math.round(alliance * 10) / 10}。`,
  };
}

export function recallBlockReason(state: GameState): string | null {
  if (state.finished) return '本学期已结束';
  if (state.currentEventId !== null) return '请先处理当前事件';
  const p = state.politics;
  if (p.holder !== 'npc-b') return p.holder === 'player' ? '不能罢免自己；你的履职由同学和班主任监督' : '当前没有可被玩家罢免的班长';
  if (p.phase !== 'term') return '选举期间不能提出罢免';
  if (servedDays(state) < 2) return '新班长上任未满 2 天，暂不能提出不信任案';
  const c = councilOf(state);
  if (c.recallUsedTerm === p.term) return '本届任期已经提出过不信任案';
  if (state.locationId !== 'classroom') return '需要在教室里正式提出不信任案';
  if (state.actionPoints < 1) return '行动点不足';
  if (state.player.energy < 2) return '精力不足（至少 2）';
  return null;
}

function startByElection(state: GameState): GameState {
  return {
    ...state,
    politics: {
      ...state.politics,
      phase: 'campaign',
      electionDay: state.day + 2,
      declared: false,
      platform: null,
      campaign: { speeches: 0, rivalActions: 0, smearSuccess: 0, smearBackfired: false },
      pledges: {},
      holder: null,
      termStartDay: null,
      approval: 50,
      mandate: null,
    },
  };
}

/** 玩家发起对同学B的不信任案：教室、1 AP/2 精力、任满2天后、每届一次。 */
export function proposeRecall(state: GameState, content: GameContent): CouncilResult {
  const block = recallBlockReason(state);
  if (block !== null) return { state, error: block, notices: [] };
  const c = councilOf(state);
  const votes = state.npcs.map((npc) => recallVote(state, content, 'npc-b', npc));
  const supports = votes.filter((vote) => vote.support).length;
  const passed = supports >= 2;
  const result: RecallResult = {
    term: state.politics.term,
    day: state.day,
    target: 'npc-b',
    passed,
    votes,
    summary: passed ? `不信任案以 ${supports}/3 票获得通过：班长同学B被罢免，${state.day + 2} 天放学后进行补选。` : `不信任案只获得 ${supports}/3 票支持，未能通过；同学B留任。`,
  };
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clampValue(state.player.energy - 2) },
    reputation: { ...state.reputation, leadership: clampValue(state.reputation.leadership + (passed ? 1 : -1)) },
    council: { ...c, recallUsedTerm: state.politics.term, lastRecall: result },
  };
  if (passed) next = startByElection(next);
  next = addChronicle(next, 'politics', result.summary);
  return { state: next, error: null, notices: [result.summary] };
}

/** 评价过低时由同学自动发起的对班长的罢免（同一届只触发一次，结果公开）。 */
export function maybeAutoRecall(state: GameState, content: GameContent): GameState {
  const p = state.politics;
  if (p.holder !== 'player' || p.approval > 35 || servedDays(state) < 2) return state;
  const c = councilOf(state);
  if (c.autoRecallTerm === p.term) return state;
  const votes = state.npcs.map((npc) => recallVote(state, content, 'player', npc));
  const supports = votes.filter((v) => v.support).length;
  const passed = supports >= 2;
  const result: RecallResult = {
    term: p.term,
    day: state.day,
    target: 'player',
    passed,
    votes,
    summary: passed ? `同学们对你的履职评价过低（${p.approval}/100），以 ${supports}/3 票通过了不信任案：你被罢免，${state.day + 2} 天放学后进行补选。` : `有同学对你的履职表现不满（评价 ${p.approval}/100），但罢免案只获得 ${supports}/3 票支持，你继续留任，请尽快改善。`,
  };
  let next: GameState = { ...state, council: { ...c, autoRecallTerm: p.term, lastRecall: result } };
  if (passed) next = startByElection(next);
  next = addChronicle(next, 'politics', result.summary);
  return next;
}

/** 选举成立新任期后组建/调整班委团队。 */
export function syncCouncilAfterPolitics(prev: GameState | null, nextState: GameState, _content: GameContent): GameState {
  let next = nextState;
  const c = { ...councilOf(next) };
  const electionChanged = next.politics.lastElection !== null && (prev === null || prev.politics.lastElection !== next.politics.lastElection);
  if (electionChanged) {
    const previousRole = prev?.council.playerRole ?? null;
    const defaults: Record<CommitteeRole, string | null> = { study: 'npc-a', discipline: 'npc-c', labor: 'npc-b' };
    if (next.politics.holder === 'player') {
      next = {
        ...next,
        council: { ...c, holders: { ...defaults }, playerRole: null, dutyProgress: {}, dutyCompleted: {}, appointedDay: { ...c.appointedDay } },
      };
      if (previousRole !== null) next = addChronicle(next, 'politics', `你当选班长后不再兼任${roleNameOf(previousRole)}，班委职务已由其他同学接任。`);
      return next;
    }
    if (previousRole !== null) {
      // 玩家没有当选班长：允许保留原委员职务（若其未成功转任其他角色），新任期重新考核
      const holders = { ...defaults, [previousRole]: 'player' };
      next = {
        ...next,
        council: {
          ...c,
          holders,
          playerRole: previousRole,
          appointedDay: { ...c.appointedDay, [previousRole]: next.day },
          dutyProgress: { ...c.dutyProgress, [previousRole]: 0 },
          dutyCompleted: { ...c.dutyCompleted, [previousRole]: false },
        },
      };
      return next;
    }
    return {
      ...next,
      council: { ...c, holders: { ...defaults }, playerRole: null, dutyProgress: {}, dutyCompleted: {} },
    };
  }
  return next;
}

/** 供 UI 显示的班委团队列表。 */
export function councilRoster(state: GameState): Array<{ role: CommitteeRole; name: string; holder: string; isPlayer: boolean }> {
  const c = councilOf(state);
  return COMMITTEE_ROLES.map((role) => ({
    role,
    name: ROLE_INFO[role].name,
    holder: holderName(state, c.holders[role]),
    isPlayer: c.holders[role] === 'player',
  }));
}

