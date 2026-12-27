/**
 * 班级政治：班长竞选、纲领、公开演讲/私下拉票/冒险策略、真实投票与任期履职。
 * 所有结果由可见的状态计算，不使用随机数；UI 可以读取 forecast 解释每位同学的倾向。
 */
import {
  CAMPAIGN_WINDOW_DAYS,
  TERM_LENGTH_DAYS,
  defaultMoodForStyle,
} from './defaults';
import { getClockMinutes } from './clock';
import {
  addChronicle,
  addMemories,
  getMood,
  getTieWarmth,
  memoryBias,
  patchMoods,
  patchRelationships,
  patchTies,
  npcStyleOf,
} from './social';
import { recordSemesterEvidence } from './semester';
import type {
  CampaignIntel,
  CampaignPromise,
  CampaignPromiseIssue,
  CampaignState,
  ElectionRecord,
  GameContent,
  GameState,
  MandateState,
  NpcState,
  NpcStyle,
  OpponentAgendaType,
  PlatformId,
  VoterRecord,
} from './types';

export interface PoliticsResult {
  state: GameState;
  error: string | null;
  notices: string[];
}

export interface PlatformInfo {
  id: PlatformId;
  name: string;
  slogan: string;
  description: string;
  target: number;
  mandateLabel: string;
}

export const PLATFORMS: Record<PlatformId, PlatformInfo> = {
  study: {
    id: 'study',
    name: '学风纲领',
    slogan: '把学习这件事，做成全班一起往前走的事',
    description: '承诺推动学风：上任后要在图书馆自习至少 2 次，带动学习氛围。同学A最看重。',
    target: 2,
    mandateLabel: '在图书馆自习 2 次',
  },
  unity: {
    id: 'unity',
    name: '团结纲领',
    slogan: '让每个人都能把话说完，让班级少一点隔阂',
    description: '承诺倾听同学：上任后要与同学交流至少 3 次，促进彼此理解。同学C最看重。',
    target: 3,
    mandateLabel: '与同学交流 3 次',
  },
  service: {
    id: 'service',
    name: '服务纲领',
    slogan: '不喊空口号，带头把班级的实事做好',
    description: '承诺服务班级：上任后要完成至少 2 次班级服务（帮值日、整理讲台等）。两位同学都会看你的行动。',
    target: 2,
    mandateLabel: '完成班级服务 2 次',
  },
};

export const PLATFORM_ORDER: PlatformId[] = ['study', 'unity', 'service'];

/** Stage 10 智斗 Step 2：承诺绑定现有行动/数据，不新建任务系统。 */
export interface CampaignPromiseDef {
  npcId: string;
  issue: CampaignPromiseIssue;
  title: string;
  detail: string;
  target: number;
}

export const CAMPAIGN_PROMISE_DEFS: readonly CampaignPromiseDef[] = [
  {
    npcId: 'npc-a',
    issue: 'study',
    title: '图书馆学习 1 次',
    detail: '在投票前完成 1 次图书馆学习（静读自习、查找资料或学习小组都算）',
    target: 1,
  },
  {
    npcId: 'npc-c',
    issue: 'service',
    title: '班级服务 1 次',
    detail: '在投票前完成 1 次班级服务（整理讲台、值日等）',
    target: 1,
  },
];

export const PROMISE_MIN_AFFINITY = 45;
export const PROMISE_MIN_TRUST = 45;
export const PROMISE_MAX_PER_TERM = 2;

export interface CampaignPromiseOption {
  npcId: string;
  npcName: string;
  issue: CampaignPromiseIssue;
  title: string;
  detail: string;
  target: number;
  cost: number;
  available: boolean;
  reason: string | null;
}

function currentPromises(state: GameState): CampaignPromise[] {
  return (state.politics.campaignPromises ?? []).filter((promise) => promise.term === state.politics.term);
}

/** 给 UI 与核心共用的承诺可用性（禁用原因也在这里，保证 UI 不猜规则）。 */
export function getCampaignPromiseOptions(state: GameState, content: GameContent): CampaignPromiseOption[] {
  const politics = state.politics;
  const promises = currentPromises(state);
  return CAMPAIGN_PROMISE_DEFS.map((def) => {
    const npc = state.npcs.find((item) => item.id === def.npcId);
    const npcName = content.npcs[def.npcId]?.name ?? npc?.name ?? def.npcId;
    let reason: string | null = null;
    if (state.finished) reason = '本学期已结束';
    else if (politics.phase !== 'campaign') reason = '只有在班长竞选期间才能作出承诺';
    else if (state.currentEventId !== null) reason = '请先处理当前事件';
    else if (!politics.declared || politics.platform === null) reason = '先宣布参选，才能向同学作出承诺';
    else if (state.day > politics.electionDay) reason = '本届报名已经截止';
    else if (promises.some((promise) => promise.npcId === def.npcId)) reason = `本届已经向${npcName}作出过承诺`;
    else if (politics.pledges[def.npcId] === politics.term) reason = `${npcName}已经答应直接支持你（本届）`;
    else if (promises.filter((promise) => promise.status === 'pending' || promise.status === 'fulfilled').length >= PROMISE_MAX_PER_TERM) {
      reason = '本届有效承诺已经满 2 项';
    } else if (state.actionPoints < 1) reason = '行动点不足';
    else if (npc === undefined || npc.affinity < PROMISE_MIN_AFFINITY) reason = `和${npcName}还不够熟（好感至少 ${PROMISE_MIN_AFFINITY}）`;
    else if (npc.trust < PROMISE_MIN_TRUST) reason = `${npcName}还不够信任你（信任至少 ${PROMISE_MIN_TRUST}）`;
    return {
      npcId: def.npcId,
      npcName,
      issue: def.issue,
      title: def.title,
      detail: def.detail,
      target: def.target,
      cost: 1,
      available: reason === null,
      reason,
    };
  });
}

/** 作出一项竞选承诺：不立刻锁定选票；未履行/已履行会影响支持倾向，失约有信任后果。 */
export function makeCampaignPromise(state: GameState, content: GameContent, npcId: string): PoliticsResult {
  const option = getCampaignPromiseOptions(state, content).find((item) => item.npcId === npcId);
  if (option === undefined) return { state, error: '没有这位同学的竞选承诺选项', notices: [] };
  if (!option.available) return { state, error: option.reason ?? '现在不能作出这项承诺', notices: [] };
  const def = CAMPAIGN_PROMISE_DEFS.find((item) => item.npcId === npcId);
  if (def === undefined) return { state, error: '承诺内容不存在', notices: [] };
  const politics = state.politics;
  const promise: CampaignPromise = {
    id: `promise:${politics.term}:${npcId}`,
    term: politics.term,
    npcId,
    issue: def.issue,
    title: def.title,
    createdDay: state.day,
    dueDay: politics.electionDay,
    status: 'pending',
    progress: 0,
    target: def.target,
    public: true,
    challenged: false,
    challengeResolved: false,
  };
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    politics: { ...politics, campaignPromises: [...currentPromises(state), promise] },
  };
  next = addChronicle(
    next,
    'politics',
    `竞选承诺：你向${option.npcName}许下承诺——${def.title}（${def.detail}）。${option.npcName}愿意先看你的行动；第 ${politics.electionDay} 天放学后投票前有效。`,
  );
  return {
    state: next,
    error: null,
    notices: [`已向${option.npcName}作出承诺：${def.title}。承诺不锁定选票；投票前兑现会提高支持，失约会影响信用。`],
  };
}

/** 在承诺绑定的现有行为发生时推进进度；只对当届 pending 承诺生效。 */
export function progressCampaignPromises(state: GameState, trigger: CampaignPromiseIssue): GameState {
  if (state.politics.phase !== 'campaign') return state;
  const promises = currentPromises(state);
  if (promises.length === 0) return state;
  let changed = false;
  const fulfilled: CampaignPromise[] = [];
  const nextPromises = promises.map((promise) => {
    if (promise.issue !== trigger || promise.status !== 'pending') return promise;
    changed = true;
    const progress = Math.min(promise.target, promise.progress + 1);
    const updated: CampaignPromise = {
      ...promise,
      progress,
      status: progress >= promise.target ? 'fulfilled' : 'pending',
      challenged: progress >= promise.target ? false : promise.challenged,
      challengeResolved: progress >= promise.target ? true : promise.challengeResolved,
    };
    if (updated.status === 'fulfilled') fulfilled.push(updated);
    return updated;
  });
  if (!changed) return state;
  let next: GameState = {
    ...state,
    politics: { ...state.politics, campaignPromises: nextPromises },
  };
  for (const promise of fulfilled) {
    const name = next.npcs.find((npc) => npc.id === promise.npcId)?.name ?? promise.npcId;
    next = patchRelationships(next, [{ npcId: promise.npcId, affinity: 1, trust: 2, respect: 1 }]);
    next = addMemories(next, [
      {
        npcId: promise.npcId,
        kind: 'promise-kept' as const,
        valence: 2 as const,
        summary: `你兑现了竞选承诺：${promise.title}`,
      },
    ]);
    next = addChronicle(next, 'politics', `竞选承诺：你兑现了对${name}的承诺「${promise.title}」，${name}对你的信任和认可上升。`);
  }
  return next;
}

/** 投票结算前，尚未履行的承诺记为失信并产生可追溯后果（信任/认可/记忆/动态）。 */
export function settleCampaignPromisesBeforeVote(state: GameState): GameState {
  const promises = currentPromises(state);
  if (promises.length === 0) return state;
  let changed = false;
  const broken: CampaignPromise[] = [];
  const nextPromises = promises.map((promise) => {
    if (promise.status !== 'pending') return promise;
    changed = true;
    const updated: CampaignPromise = { ...promise, status: 'broken' };
    broken.push(updated);
    return updated;
  });
  if (!changed) return state;
  let next: GameState = {
    ...state,
    politics: { ...state.politics, campaignPromises: nextPromises },
  };
  for (const promise of broken) {
    const name = next.npcs.find((npc) => npc.id === promise.npcId)?.name ?? promise.npcId;
    next = patchRelationships(next, [{ npcId: promise.npcId, affinity: -1, trust: -4, respect: -2 }]);
    next = addMemories(next, [
      {
        npcId: promise.npcId,
        kind: 'promise-broken' as const,
        valence: -2 as const,
        summary: `你许下的竞选承诺「${promise.title}」没有在投票前兑现`,
      },
    ]);
    next = addChronicle(next, 'politics', `竞选承诺：你没有在投票前兑现对${name}的承诺「${promise.title}」，${name}有些失望。`);
  }
  return next;
}

/** B 在当天的主动行动后，若玩家有未履行的承诺且尚未被质疑，公开质疑最新一项；不直接改变关系。 */
function maybeChallengePlayerPromise(state: GameState): GameState {
  const politics = state.politics;
  if (politics.phase !== 'campaign') return state;
  const pending = currentPromises(state)
    .filter((promise) => promise.status === 'pending' && promise.challenged !== true && promise.challengeResolved !== true)
    .sort((a, b) => b.createdDay - a.createdDay);
  const target = pending[0];
  if (target === undefined) return state;
  const name = state.npcs.find((npc) => npc.id === target.npcId)?.name ?? target.npcId;
  let next: GameState = {
    ...state,
    politics: {
      ...politics,
      campaignPromises: (politics.campaignPromises ?? []).map((promise) =>
        promise.id === target.id ? { ...promise, challenged: true } : promise,
      ),
    },
  };
  next = addChronicle(
    next,
    'politics',
    `公开质询：同学B当众质疑你向${name}许下的承诺「${target.title}」还没有兑现——“说得好听，做得到吗？”你可以兑现承诺，或花 1 AP 公开回应。`,
  );
  return next;
}

/**
 * 智斗 Step 3：玩家公开回应 B 的质询（1 AP）。
 * 只解除该承诺的“质疑中”状态（支持倾向由 +2 回到 +5）；不改变关系，不消耗额外回合。
 */
export function respondToPromiseChallenge(state: GameState, _content: GameContent, npcId: string): PoliticsResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (state.politics.phase !== 'campaign') return { state, error: '只有在班长竞选期间才能回应竞选质询', notices: [] };
  const target = currentPromises(state).find(
    (promise) => promise.npcId === npcId && promise.status === 'pending' && promise.challenged === true,
  );
  if (target === undefined) return { state, error: '现在没有需要回应的竞选质询', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  const name = state.npcs.find((npc) => npc.id === npcId)?.name ?? npcId;
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    politics: {
      ...state.politics,
      campaignPromises: (state.politics.campaignPromises ?? []).map((promise) =>
        promise.id === target.id ? { ...promise, challenged: false, challengeResolved: true } : promise,
      ),
    },
  };
  next = addChronicle(
    next,
    'politics',
    `你在班里公开回应了B对「${target.title}」的质疑：“${name}，我会用行动证明，不是只说不做。”B的质疑暂时被你顶回去了。`,
  );
  return {
    state: next,
    error: null,
    notices: [`公开回应了B的质疑：你对${name}的承诺回到“待履行”状态（支持倾向 +5）。接下来最好用行动兑现。`],
  };
}

/**
 * 智斗 Step 3：走廊情报（由 campaign-intel 行动调用）。
 * 只读当前真实状态；标明来源、可信度（confirmed/sign/unconfirmed）与当天有效；
 * 不直接改变支持/关系/信用，不制造虚假指控。
 */
export function recordCampaignIntel(state: GameState, _content: GameContent): PoliticsResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.politics.phase !== 'campaign') return { state, error: '只有在班长竞选期间才能打听竞选动向', notices: [] };
  const politics = state.politics;
  const agenda = politics.opponentAgenda ?? null;
  const pending = currentPromises(state)
    .filter((promise) => promise.status === 'pending' && promise.challenged !== true && promise.challengeResolved !== true)
    .sort((a, b) => b.createdDay - a.createdDay)[0];
  const actedToday = agenda !== null && agenda.lastActionDay === state.day;
  const nextActionDay = state.period === 'morning' || (state.period === 'afternoon' && !actedToday) ? state.day : state.day + 1;
  let topic: CampaignIntel['topic'] = 'agenda';
  let credibility: CampaignIntel['credibility'] = 'unconfirmed';
  let text = '未确认：目前没有听到关于B下一步的可靠安排。';
  if (pending !== undefined) {
    const name = state.npcs.find((npc) => npc.id === pending.npcId)?.name ?? pending.npcId;
    topic = 'challenge';
    credibility = 'confirmed';
    text = nextActionDay <= politics.electionDay
      ? `已确认：如果你在B下一次竞选行动前仍未兑现对${name}的承诺「${pending.title}」，B会当众质疑它。最好提前兑现，或准备好花 1 AP 回应。`
      : `已确认：B在投票前已经没有下一次公开行动；但你对${name}的承诺仍未兑现，投票时会记为失信。`;
  } else if (agenda !== null) {
    if (agenda.type === 'court-swing' && agenda.targetNpcId !== null) {
      const targetName = state.npcs.find((npc) => npc.id === agenda.targetNpcId)?.name ?? agenda.targetNpcId;
      topic = 'agenda';
      credibility = 'confirmed';
      text = nextActionDay <= politics.electionDay
        ? `已确认：B接下来仍会争取${targetName}的支持；他会在下一个竞选日下午继续找${targetName}聊竞选。`
        : `已确认：B的竞选行动已经结束，投票前不会再公开出招；${targetName}目前仍可能被B的纲领吸引。`;
    } else if (agenda.type === 'promote-platform' && agenda.platform !== null) {
      topic = 'agenda';
      credibility = nextActionDay <= politics.electionDay ? 'sign' : 'confirmed';
      text = nextActionDay <= politics.electionDay
        ? `有迹象：B最近在宣传「${PLATFORMS[agenda.platform].name}」；按当前形势，他下一个竞选日下午大概率会继续宣传，认可这套纲领的同学会更倾向他。`
        : `已确认：B的竞选行动已经结束，投票前不会再公开出招；但他宣传过的「${PLATFORMS[agenda.platform].name}」仍影响着部分同学。`;
    }
  }
  const intel: CampaignIntel = { day: state.day, source: '走廊消息', topic, credibility, text };
  const label = credibility === 'confirmed' ? '已确认' : credibility === 'sign' ? '有迹象' : '未确认';
  let next: GameState = { ...state, politics: { ...politics, campaignIntel: intel } };
  next = addChronicle(next, 'politics', `竞选情报（${intel.source}，${label}）：${text}`);
  return {
    state: next,
    error: null,
    notices: [`${label}（走廊消息）：${text}`],
  };
}

function evaluatePromiseSupport(politics: GameState['politics'], voterId: string): { bonus: number; label: string | null } {
  if (politics.phase !== 'campaign') return { bonus: 0, label: null };
  const promise = (politics.campaignPromises ?? []).find((item) => item.term === politics.term && item.npcId === voterId);
  if (promise === undefined) return { bonus: 0, label: null };
  if (promise.status === 'fulfilled') return { bonus: 15, label: '已兑现对ta的竞选承诺' };
  if (promise.status === 'pending') {
    return promise.challenged === true
      ? { bonus: 2, label: '已向ta作出竞选承诺（待履行；B公开质疑中）' }
      : { bonus: 5, label: '已向ta作出竞选承诺（待履行）' };
  }
  return { bonus: 0, label: '未兑现对ta的竞选承诺' };
}


const STYLE_PLATFORM_BONUS: Record<NpcStyle, Record<PlatformId, number>> = {
  scholar: { study: 12, unity: 4, service: 6 },
  politician: { study: 2, unity: 4, service: 4 },
  mediator: { study: 3, unity: 12, service: 9 },
};

/** 初始同学B的投票基本盘与竞选风格。 */
const RIVAL_ID = 'npc-b';

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

export function platformLabel(platform: PlatformId | null): string {
  return platform === null ? '尚未公布纲领' : PLATFORMS[platform].name;
}

export function isCampaignOpen(state: GameState): boolean {
  return !state.finished && state.politics.phase === 'campaign';
}

export function daysUntilElection(state: GameState): number {
  return state.politics.electionDay - state.day;
}

/** 当前有效承诺支持的 NPC（仅在当前届 campaign/term 有效）。 */
export function getPledgedVoterIds(state: GameState): string[] {
  return state.npcs
    .filter((npc) => npc.id !== RIVAL_ID && state.politics.pledges[npc.id] === state.politics.term)
    .map((npc) => npc.id);
}

export function declareCandidacy(
  state: GameState,
  content: GameContent,
  platform: PlatformId,
): PoliticsResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  const politics = state.politics;
  if (politics.phase !== 'campaign') return { state, error: '当前不是竞选期', notices: [] };
  if (politics.declared) return { state, error: '你已经宣布参选了', notices: [] };
  if (state.day > politics.electionDay) return { state, error: '本届报名已经截止', notices: [] };
  if (!(platform in PLATFORMS)) return { state, error: '未知的竞选纲领', notices: [] };
  if (state.player.influence < 10) return { state, error: '影响力不足（至少 10）', notices: [] };
  const info = PLATFORMS[platform];
  let next: GameState = {
    ...state,
    politics: {
      ...politics,
      declared: true,
      platform,
      campaign: {
        ...politics.campaign,
        speeches: 0,
        smearSuccess: 0,
        smearBackfired: false,
        opponentActions: [...(politics.campaign.opponentActions ?? [])],
      },
    },
  };
  next = addChronicle(
    next,
    'politics',
    `你在班里宣布参选班长，并提出「${info.name}」：${info.slogan}。同学B也开始了自己的竞选活动。`,
  );
  next = generateElectionStatements(next, content, 'declared');
  return {
    state: next,
    error: null,
    notices: [`已宣布参选：${info.name}。同学的倾向会随你的行动改变。`],
  };
}

/** 公开演讲：教室、消耗 1 AP/3 精力、每时段一次；累积竞选声势并锻炼担当。 */
export function giveCampaignSpeech(state: GameState, _content: GameContent): PoliticsResult {
  const politics = state.politics;
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (politics.phase !== 'campaign' || !politics.declared || politics.platform === null) {
    return { state, error: '请先宣布参选并公布纲领', notices: [] };
  }
  if (state.locationId !== 'classroom') return { state, error: '只能在上课时的教室发表竞选演讲', notices: [] };
  if (state.actedThisPeriod.includes('campaign:speech')) return { state, error: '本时段已经发表过演讲了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  if (state.player.energy < 8) return { state, error: '精力不足（至少 8）', notices: [] };
  const info = PLATFORMS[politics.platform];
  const before = politics.campaign.speeches;
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clamp(state.player.energy - 3), influence: clamp(state.player.influence + 1) },
    reputation: { ...state.reputation, leadership: clamp(state.reputation.leadership + 2) },
    politics: {
      ...politics,
      campaign: { ...politics.campaign, speeches: Math.min(6, before + 1) },
    },
    actedThisPeriod: [...state.actedThisPeriod, 'campaign:speech'],
  };
  const diminishing = before >= 3;
  next = addChronicle(
    next,
    'politics',
    `你在教室里发表了「${info.name}」竞选演讲：${diminishing ? '观点已说过多次，同学们的反应不如之前热烈。' : '你把想法讲得很具体，不少人认真听完后点了点头。'}`,
  );
  return {
    state: next,
    error: null,
    notices: [
      diminishing
        ? `公开发言：担当 +2、影响力 +1、精力 -3。演讲稿重复过多，说服效果已经没有新的提升。`
        : `公开发言：担当 +2、影响力 +1、精力 -3。${info.name}的论调正在班里传开（演讲 ${before + 1}/6）。`,
    ],
  };
}

/**
 * 放出风声：走廊、1 AP/3 精力、每时段一次；成功与否由同学C的信任/心情决定（公开的确定性规则）。
 * 成功：削弱A/C对B的信任温度，使B更难拉到票，但你的体谅下降；
 * 失败：C看穿并传开，信用与信任受损，留下「被背刺」记忆。
 */
export function spreadSmear(state: GameState, _content: GameContent): PoliticsResult {
  const politics = state.politics;
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (politics.phase !== 'campaign' || !politics.declared) return { state, error: '只有宣布参选后才能展开竞选策略', notices: [] };
  if (state.locationId !== 'corridor') return { state, error: '只能在学校走廊放出风声', notices: [] };
  if (state.actedThisPeriod.includes('campaign:smear')) return { state, error: '本时段已经行动过了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  if (state.player.energy < 5) return { state, error: '精力不足（至少 5）', notices: [] };
  const trustC = state.npcs.find((npc) => npc.id === 'npc-c')?.trust ?? 0;
  const moodC = getMood(state, 'npc-c');
  const success = trustC >= 58 && moodC >= 45;
  const base: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clamp(state.player.energy - 3) },
    reputation: {
      ...state.reputation,
      empathy: clamp(state.reputation.empathy - 4),
    },
    actedThisPeriod: [...state.actedThisPeriod, 'campaign:smear'],
  };
  if (success) {
    let next: GameState = {
      ...base,
      reputation: { ...base.reputation, reliability: clamp(base.reputation.reliability - 2) },
      politics: {
        ...base.politics,
        campaign: { ...base.politics.campaign, smearSuccess: Math.min(2, base.politics.campaign.smearSuccess + 1) },
      },
    };
    next = patchTies(next, [{ a: 'npc-b', b: 'npc-a', delta: -6 }, { a: 'npc-b', b: 'npc-c', delta: -5 }]);
    next = addChronicle(
      next,
      'politics',
      '走廊里不知从哪里传出了关于同学B的风声。A有些将信将疑，C虽然没说什么，但对B的态度冷淡了一点。',
    );
    return {
      state: next,
      error: null,
      notices: ['风声传开了：A/C对B的印象变差（B的竞选分数下降），但你的体谅 -4、守信 -2。'],
    };
  }
  let next: GameState = {
    ...base,
    reputation: { ...base.reputation, reliability: clamp(base.reputation.reliability - 8) },
    politics: {
      ...base.politics,
      campaign: { ...base.politics.campaign, smearBackfired: true },
    },
  };
  next = patchRelationships(next, [
    { npcId: 'npc-a', trust: -3 },
    { npcId: 'npc-b', trust: -3 },
    { npcId: 'npc-c', trust: -4 },
  ]);
  next = patchMoods(next, { 'npc-c': -3, 'npc-a': -2 });
  next = addMemories(next, [
    { npcId: 'npc-c', kind: 'betrayed', valence: -2, summary: '发现你在背后散布同学B的风声' },
  ]);
  next = addChronicle(
    next,
    'politics',
    '你放出的风声被同学C识破了。C没有大声声张，但看你的眼神明显多了几分戒备；班里也有人开始议论这件事。',
  );
  return {
    state: next,
    error: null,
    notices: ['策略被识破：守信 -8、体谅 -4，三位同学的信任下降，同学C记下了这件事。'],
  };
}

/** 私下请求支持（由对话中的「请求支持」选项触发）。返回是否形成了公开承诺。 */
export function recordSupportPledge(state: GameState, npcId: string, content: GameContent): GameState {
  if (npcId === RIVAL_ID) return state; // 对手不会在投票中支持你
  const def = content.npcs[npcId];
  if (def === undefined) return state;
  let next: GameState = {
    ...state,
    politics: { ...state.politics, pledges: { ...state.politics.pledges, [npcId]: state.politics.term } },
  };
  next = addMemories(next, [
    { npcId, kind: 'supported', valence: 2, summary: '你当面请求支持，ta答应在竞选里站在你这边' },
  ]);
  next = patchMoods(next, { [npcId]: 1 });
  next = addChronicle(
    next,
    'politics',
    `${def.name}答应认真考虑支持你竞选班长——只要你不辜负这份信任。`,
  );
  return next;
}

/** 班级服务：任何时候（教室/走廊）都可做，1 AP/3 精力、每时段一次；服务纲领的履职途径。 */
export function performClassService(state: GameState, _content: GameContent): PoliticsResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (state.locationId !== 'classroom' && state.locationId !== 'corridor') {
    return { state, error: '班级服务需要在教室或走廊进行', notices: [] };
  }
  if (state.actedThisPeriod.includes('service:class')) return { state, error: '本时段已经做过班级服务了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  if (state.player.energy < 5) return { state, error: '精力不足（至少 5）', notices: [] };
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: { ...state.player, energy: clamp(state.player.energy - 3) },
    reputation: {
      ...state.reputation,
      reliability: clamp(state.reputation.reliability + 2),
      empathy: clamp(state.reputation.empathy + 2),
    },
    actedThisPeriod: [...state.actedThisPeriod, 'service:class'],
  };
  next = patchRelationships(next, state.npcs.map((npc) => ({ npcId: npc.id, affinity: 1 })));
  if (state.council?.playerRole === 'labor') {
    next = { ...next, reputation: { ...next.reputation, empathy: clamp(next.reputation.empathy + 1) } };
  }
  if (state.council?.policies?.includes('fair-duty')) {
    if (state.council.compromisedPolicies?.includes('fair-duty') === true) {
      next = {
        ...next,
        reputation: { ...next.reputation, reliability: clamp(next.reputation.reliability + 1) },
      };
    } else {
      next = {
        ...next,
        reputation: {
          ...next.reputation,
          reliability: clamp(next.reputation.reliability + 1),
          empathy: clamp(next.reputation.empathy + 1),
        },
      };
      next = patchRelationships(next, state.npcs.map((npc) => ({ npcId: npc.id, affinity: 1 })));
    }
  }
  next = addMemories(next, state.npcs.map((npc) => ({
    npcId: npc.id,
    kind: 'helped-class' as const,
    valence: 1 as const,
    summary: '看到你主动留下来帮班级做事',
  })));
  if (next.politics.holder === 'player' && next.politics.mandate?.platform === 'service') {
    next = advanceMandateProgress(next, 1, '服务班级');
  }
  next = addChronicle(next, 'player', `你主动留在教室里帮忙整理讲台、清点值日工具${state.council?.policies?.includes('fair-duty') ? '（公开制度下大家更认可你的付出）' : ''}。`);
  next = recordSemesterEvidence(next, 'service', 1, 'class-service');
  next = recordSemesterEvidence(next, 'support', 20, 'class-service');
  next = progressCampaignPromises(next, 'service');
  return { state: next, error: null, notices: ['完成了一次班级服务：担当/守信提升，同学们都看在眼里。'] };
}

function advanceMandateProgress(state: GameState, delta: number, reasonText: string): GameState {
  const politics = state.politics;
  const mandate = politics.mandate;
  if (politics.holder !== 'player' || mandate === null || mandate.completed) return state;
  const progress = Math.min(mandate.target, mandate.progress + delta);
  const completed = progress >= mandate.target;
  const nextMandate: MandateState = { ...mandate, progress, completed };
  let next: GameState = {
    ...state,
    politics: { ...politics, mandate: nextMandate, approval: completed ? clamp(politics.approval + 8) : politics.approval },
  };
  if (completed) {
    next = {
      ...next,
      reputation: { ...next.reputation, leadership: clamp(next.reputation.leadership + 1) },
    };
    next = addChronicle(
      next,
      'politics',
      `你兑现了「${PLATFORMS[mandate.platform].name}」的履职承诺（${reasonText}）。同学们对你的评价提高了。`,
    );
  }
  return next;
}

/** 行动完成后推进履职进度（由 engine 调用）。 */
export function onActionForMandate(state: GameState, actionId: string): GameState {
  if (state.politics.holder !== 'player') return state;
  const mandate = state.politics.mandate;
  if (mandate === null || mandate.platform !== 'study' || actionId !== 'study-library') return state;
  return advanceMandateProgress(state, 1, '图书馆自习');
}

/** 对话完成后推进团结纲领进度：任何一次与同学的对话都算交流。 */
export function onDialogueForMandate(state: GameState, _choiceId: string): GameState {
  if (state.politics.holder !== 'player') return state;
  const mandate = state.politics.mandate;
  if (mandate === null || mandate.platform !== 'unity') return state;
  return advanceMandateProgress(state, 1, '和同学交流');
}

/** 履职进度总览（UI 用）。 */
export function mandateSummary(state: GameState): string {
  const politics = state.politics;
  if (politics.holder !== 'player') {
    return politics.holder === RIVAL_ID ? '当前班长：同学B。下一次改选时你可以再次参选。' : '当前还没有班长。';
  }
  if (politics.mandate === null) return '你正在担任班长。';
  const info = PLATFORMS[politics.mandate.platform];
  return `${info.name}：${info.mandateLabel}（${politics.mandate.progress}/${politics.mandate.target}）${politics.mandate.completed ? ' · 已达成' : ''}`;
}

// ---------------------------------------------------------------------------
// 投票计算（公开、可解释、无随机）
// ---------------------------------------------------------------------------

export interface VoterScoreBreakdown {
  playerScore: number;
  rivalScore: number;
  components: string[];
}

/** 计算某位班内同学对两位候选人的打分（分越高越愿意投给谁）。 */
export function evaluateVoter(state: GameState, content: GameContent, voter: NpcState): VoterRecord {
  const politics = state.politics;
  const rival = state.npcs.find((npc) => npc.id === RIVAL_ID);
  const voterName = voter.name;
  const def = content.npcs[voter.id];
  const mood = state.social.moods[voter.id] ?? defaultMoodForStyle(def?.style ?? 'scholar');
  const declared = politics.declared && politics.platform !== null;
  const platform = politics.platform;
  const style = npcStyleOf(content, voter.id);

  if (voter.id === RIVAL_ID) {
    const selfPlayer = Math.round(25 + voter.affinity * 0.2);
    return {
      voterId: voter.id,
      voterName,
      choice: 'npc-b',
      playerScore: selfPlayer,
      rivalScore: 100,
      pledged: false,
      reason: '同学B自己参选，会把自己的票投给自己。',
    };
  }

  // ---- 玩家得分 ----
  let playerScore = 0;
  const playerParts: string[] = [];
  const aff = voter.affinity * 0.26;
  const tr = voter.trust * 0.22;
  const rs = voter.respect * 0.18;
  const rep = state.reputation.reliability * 0.08 + state.reputation.empathy * 0.08 + state.reputation.leadership * 0.08;
  playerScore += aff + tr + rs + rep;
  playerParts.push(`好感${voter.affinity}、信任${voter.trust}、认可${voter.respect}`, `班级评价（守信/体谅/担当）`);
  playerScore += (mood - 50) * 0.06;
  const bias = memoryBias(state, voter.id);
  playerScore += bias * 1.6;
  if (bias !== 0) playerParts.push(bias > 0 ? '记得你做过的好事' : '记得你曾让人失望');

  let platformBonus = 0;
  if (declared && platform !== null) {
    platformBonus = STYLE_PLATFORM_BONUS[style][platform];
    playerScore += platformBonus;
    playerParts.push(`「${PLATFORMS[platform].name}」${platformBonus >= 10 ? '正中关切' : platformBonus >= 5 ? '符合期待' : '不太对胃口'}`);
    const speechBonus = Math.min(3, politics.campaign.speeches) * 2;
    if (speechBonus > 0) {
      playerScore += speechBonus;
      playerParts.push(`公开演讲${politics.campaign.speeches}次`);
    }
  }
  const pledged = declared && politics.pledges[voter.id] === politics.term;
  if (pledged) {
    playerScore += 13;
    playerParts.push('已答应支持你');
  }
  const promiseSupport = evaluatePromiseSupport(politics, voter.id);
  if (promiseSupport.bonus > 0) {
    playerScore += promiseSupport.bonus;
    if (promiseSupport.label !== null) playerParts.push(promiseSupport.label);
  } else if (promiseSupport.label !== null) {
    playerParts.push(promiseSupport.label);
  }
  if (politics.campaign.smearBackfired) {
    playerScore -= 7;
    playerParts.push('背刺被识破的负面影响');
  }
  if (politics.holder === 'player') {
    const approvalBonus = (politics.approval - 50) * 0.12;
    playerScore += approvalBonus;
    if (Math.abs(approvalBonus) >= 0.6) playerParts.push(`履职评价${politics.approval}`);
  }

  // ---- 对手（同学B）得分 ----
  let rivalScore = 0;
  rivalScore += 42;
  if (rival !== undefined) rivalScore += rival.clout * 0.22;
  const tieWithB = getTieWarmth(state, voter.id, RIVAL_ID);
  rivalScore += tieWithB * 0.22;
  rivalScore += Math.min(4, politics.campaign.rivalActions) * 1.8;
  rivalScore -= Math.min(2, politics.campaign.smearSuccess) * 4;
  const opponentAgenda = politics.opponentAgenda ?? null;
  const opponentActions = politics.campaign.opponentActions ?? [];
  const opponentPlatformName =
    opponentAgenda !== null && opponentAgenda.platform !== null
      ? PLATFORMS[opponentAgenda.platform].name
      : null;
  let opponentPlatformBonus = 0;
  if (
    opponentAgenda !== null &&
    opponentAgenda.type === 'promote-platform' &&
    opponentAgenda.platform !== null &&
    opponentActions.some((action) => action.type === 'promote-platform')
  ) {
    opponentPlatformBonus = STYLE_PLATFORM_BONUS[npcStyleOf(content, voter.id)][opponentAgenda.platform] * 0.6;
    rivalScore += opponentPlatformBonus;
  }
  if (politics.holder === RIVAL_ID) rivalScore += 2;
  rivalScore += (mood - 50) * 0.03;

  const playerFinal = Math.round(playerScore * 10) / 10;
  const rivalFinal = Math.round(rivalScore * 10) / 10;
  const playerWins = declared && playerFinal >= rivalFinal;
  const diff = Math.abs(playerFinal - rivalFinal);
  let reason: string;
  if (!declared) {
    reason = '你没有参选，只能由同学B接任。';
  } else if (playerWins) {
    reason = `倾向你：${playerParts.slice(0, 3).join('、')}，比B多 ${diff.toFixed(1)} 分。`;
  } else {
    const bBits: string[] = ['B与自己关系' + (tieWithB >= 62 ? '亲近' : tieWithB <= 38 ? '紧张' : '一般')];
    if (politics.campaign.rivalActions > 0) bBits.push('B近期多次拉票');
    if (opponentPlatformBonus > 0 && opponentPlatformName !== null) bBits.push(`B宣传「${opponentPlatformName}」`);
    if (politics.campaign.smearSuccess > 0) bBits.push('受传闻影响');
    if (politics.campaign.smearBackfired) bBits.push('你背刺失手');
    reason = `倾向同学B：${bBits.join('、')}；你还差 ${diff.toFixed(1)} 分（可提升好感/信任/认可、兑现纲领或争取公开支持）。`;
  }
  if (opponentAgenda !== null && opponentAgenda.type === 'court-swing' && opponentAgenda.targetNpcId === voter.id) {
    reason += ` B当前议程：重点争取${voterName}的支持。`;
  }
  if (promiseSupport.label !== null) {
    reason += ` 竞选承诺：${promiseSupport.label}。`;
  }
  return {
    voterId: voter.id,
    voterName,
    choice: playerWins ? 'player' : RIVAL_ID,
    playerScore: playerFinal,
    rivalScore: rivalFinal,
    pledged,
    reason,
  };
}

/** 当前民调/实际投票都会使用同一套确定性评估。 */
export function forecastVotes(state: GameState, content: GameContent): VoterRecord[] {
  return state.npcs.map((voter) => evaluateVoter(state, content, voter));
}

export function tallyVotes(voters: VoterRecord[]): { playerVotes: number; rivalVotes: number } {
  return {
    playerVotes: voters.filter((voter) => voter.choice === 'player').length,
    rivalVotes: voters.filter((voter) => voter.choice === RIVAL_ID).length,
  };
}

function freshCampaign(): CampaignState {
  return { speeches: 0, rivalActions: 0, smearSuccess: 0, smearBackfired: false, opponentActions: [] };
}

/** 任期届满/改选前评估上一任班长的履职（仅当上一任是玩家）。 */
function settlePreviousMandate(state: GameState): { state: GameState; notes: string[] } {
  const politics = state.politics;
  const notes: string[] = [];
  if (politics.holder !== 'player' || politics.mandate === null) return { state, notes };
  const info = PLATFORMS[politics.mandate.platform];
  if (politics.mandate.completed) {
    let next = patchRelationships(
      state,
      state.npcs.map((npc) => ({ npcId: npc.id, trust: 2, respect: 2 })),
    );
    next = {
      ...next,
      reputation: {
        ...next.reputation,
        reliability: clamp(next.reputation.reliability + 3),
        leadership: clamp(next.reputation.leadership + 2),
      },
      politics: { ...next.politics, approval: clamp(next.politics.approval + 8) },
    };
    next = addMemories(next, state.npcs.map((npc) => ({
      npcId: npc.id,
      kind: 'promise-kept' as const,
      valence: 2 as const,
      summary: `你兑现了任内的「${info.name}」承诺`,
    })));
    notes.push(`任期评价：你兑现了「${info.name}」的承诺，同学们对你的信任与认可上升。`);
    return { state: next, notes };
  }
  let next = patchRelationships(
    state,
    state.npcs.map((npc) => ({ npcId: npc.id, trust: npc.id === RIVAL_ID ? -4 : -3, respect: -2 })),
  );
  next = {
    ...next,
    reputation: {
      ...next.reputation,
      reliability: clamp(next.reputation.reliability - 7),
      leadership: clamp(next.reputation.leadership - 2),
    },
    politics: { ...next.politics, approval: clamp(next.politics.approval - 20) },
  };
  next = addMemories(next, state.npcs.map((npc) => ({
    npcId: npc.id,
    kind: 'promise-broken' as const,
    valence: npc.id === RIVAL_ID ? -2 : -1,
    summary: `你上任时承诺的「${info.name}」没有兑现`,
  })));
  notes.push(`任期评价：你没能完成「${info.name}」的承诺，同学们觉得你失约了。`);
  return { state: next, notes };
}

/**
 * 投票日结算：先评估上一届履职，再按与 forecastVotes 完全相同的规则计票。
 * 未参选时对手直接当选。结果更新职位、任期、履职目标与下届日期。
 */
export function resolveElection(state: GameState, content: GameContent): PoliticsResult {
  if (state.politics.phase !== 'campaign') return { state, error: '当前没有进行中的选举', notices: [] };
  const settled = settlePreviousMandate(state);
  let working = settleCampaignPromisesBeforeVote(settled.state);
  const notices = [...settled.notes];
  const politics = working.politics;
  const voters = forecastVotes(working, content);
  const { playerVotes, rivalVotes } = tallyVotes(voters);
  const declared = politics.declared && politics.platform !== null;
  const winner: 'player' | 'npc-b' = declared && playerVotes > rivalVotes ? 'player' : RIVAL_ID;
  const term = politics.term;
  const summary = !declared
    ? `同学B在没有对手的情况下当选班长（${rivalVotes} 票）。`
    : winner === 'player'
      ? `你以 ${playerVotes} : ${rivalVotes} 当选班长！`
      : `同学B以 ${rivalVotes} : ${playerVotes} ${politics.holder === RIVAL_ID ? '连任' : '当选'}，你这次没能赢得多数。`;
  const record: ElectionRecord = {
    term,
    day: working.day,
    week: Math.floor((working.day - 1) / Math.max(1, content.config.daysPerWeek)) + 1,
    declared,
    platform: politics.platform,
    playerVotes,
    rivalVotes,
    winner,
    voters,
    summary,
  };
  const nextElectionDay = working.day + TERM_LENGTH_DAYS;
  let next: GameState = {
    ...working,
    politics: {
      ...politics,
      phase: 'term',
      electionDay: nextElectionDay,
      declared: false,
      platform: null,
      campaign: freshCampaign(),
      opponentAgenda: null,
      pledges: {},
      lastElection: record,
      holder: winner,
      termStartDay: working.day + 1,
      approval: winner === 'player' ? (politics.holder === 'player' ? clamp(politics.approval) : 50) : 50,
      mandate:
        winner === 'player' && politics.platform !== null
          ? { platform: politics.platform, progress: 0, target: PLATFORMS[politics.platform].target, completed: false }
          : null,
    },
  };
  if (winner === 'player') {
    // 总评结局用：记录玩家这一学年当上班长的届数（普通 flags，跨学期保留）。
    const previous = next.flags['career:monitorTerms'];
    next = {
      ...next,
      flags: {
        ...next.flags,
        'career:monitorTerms': (typeof previous === 'number' ? previous : 0) + 1,
      },
    };
  }
  next = addChronicle(next, 'politics', summary);
  notices.push(summary);
  return { state: next, error: null, notices };
}

/** 若任期已到改选前 3 天，自动开启下一届竞选期（届数+1，清空上一届竞选记录）。 */
export function openCampaignIfDue(state: GameState, content?: GameContent): GameState {
  const politics = state.politics;
  if (politics.phase !== 'term') return state;
  const campaignStartDay = politics.electionDay - CAMPAIGN_WINDOW_DAYS + 1;
  if (state.day < campaignStartDay) return state;
  const opened: GameState = {
    ...state,
    politics: {
      ...politics,
      term: politics.term + 1,
      phase: 'campaign',
      declared: false,
      platform: null,
      campaign: freshCampaign(),
      opponentAgenda: null,
      campaignPromises: [],
      campaignIntel: null,
      pledges: {},
    },
  };
  if (content === undefined) return opened;
  return ensureOpponentAgenda(generateElectionStatements(opened, content, 'open'), content);
}

/**
 * 智斗 Step 1：确定同学B的竞选议程。
 * 透明规则：B 查看当前民调，选择最摇摆的非 B 同学；若自己在最近目标处已有明显优势，
 * 则改为公开宣传自己的纲领。每届只确定一次，直到下一次竞选开启。
 */
export function ensureOpponentAgenda(state: GameState, content: GameContent): GameState {
  const politics = state.politics;
  if (state.finished || politics.phase !== 'campaign') return state;
  if (politics.opponentAgenda !== undefined && politics.opponentAgenda !== null && politics.opponentAgenda.term === politics.term) {
    return state;
  }
  const bPlatform = chooseOpponentPlatform(state);
  const voters = forecastVotes(state, content).filter((voter) => voter.voterId !== RIVAL_ID);
  // 目标选择：既看选情接近程度，也看谁更吃 B 的纲领（避免 B 只会无脑抢同一个人）。
  const targetScore = (voter: (typeof voters)[number]): number => {
    const alignment = STYLE_PLATFORM_BONUS[npcStyleOf(content, voter.voterId)][bPlatform];
    return alignment * 2 - Math.abs(voter.rivalScore - voter.playerScore) * 0.5;
  };
  const closest = voters.slice().sort((a, b) => targetScore(b) - targetScore(a))[0];
  const margin = closest === undefined ? 0 : closest.rivalScore - closest.playerScore;
  const targetName = closest === undefined ? '同学们' : (state.npcs.find((npc) => npc.id === closest.voterId)?.name ?? closest.voterId);
  const type: OpponentAgendaType = margin >= 22 ? 'promote-platform' : 'court-swing';
  const targetNpcId = type === 'court-swing' ? (closest?.voterId ?? null) : null;
  const platformName = PLATFORMS[bPlatform].name;
  const reason =
    type === 'court-swing'
      ? `${targetName}还在摇摆，而且「${platformName}」对${targetName}有吸引力：同学B想先争取${targetName}的支持。`
      : `同学B判断自己在${targetName}身上暂时领先，决定公开宣传「${platformName}」巩固优势。`;
  return {
    ...state,
    politics: {
      ...politics,
      opponentAgenda: {
        term: politics.term,
        type,
        platform: bPlatform,
        targetNpcId,
        reason,
        createdDay: state.day,
        lastActionDay: null,
        lastActionPeriod: null,
        actionCount: 0,
      },
    },
  };
}

/** B 的纲领倾向：避开玩家已公布的纲领，优先选 B（politician）更擅长的团结/服务。 */
function chooseOpponentPlatform(state: GameState): PlatformId {
  const declared = state.politics.declared ? state.politics.platform : null;
  const candidates = PLATFORM_ORDER.filter((platform) => platform !== declared);
  const sorted = [...candidates].sort((a, b) => {
    const diff = STYLE_PLATFORM_BONUS.politician[b] - STYLE_PLATFORM_BONUS.politician[a];
    return diff !== 0 ? diff : PLATFORM_ORDER.indexOf(a) - PLATFORM_ORDER.indexOf(b);
  });
  return sorted[0] ?? 'unity';
}

/**
 * 智斗 Step 1：B 在竞选日下午（读档错过则放学后补）执行一次可追溯的主动行为。
 * - court-swing：B 与目标同学关系温度 +2（进入 existing 投票公式的 tieWithB），并计入 rivalActions；
 * - promote-platform：B 的宣传使自己的纲领进入预测（在现有 rivalScore 上增加少量可解释的纲领修正）；
 * 每天最多一次；只在竞选期、投票日前生效；所有行为写入 opponentActions 与班级动态。
 */
export function runOpponentAgenda(state: GameState, content: GameContent): GameState {
  if (state.finished || state.politics.phase !== 'campaign') return state;
  if (state.period !== 'afternoon' && state.period !== 'afterSchool') return state;
  if (state.day > state.politics.electionDay) return state;
  let working = ensureOpponentAgenda(state, content);
  const politics = working.politics;
  const agenda = politics.opponentAgenda ?? null;
  if (agenda === null) return working;
  if (agenda.lastActionDay === working.day) return working;
  const targetNpcId = agenda.targetNpcId;
  const platform = agenda.platform;
  let summary: string;
  if (agenda.type === 'court-swing' && targetNpcId !== null) {
    const target = working.npcs.find((npc) => npc.id === targetNpcId);
    const name = target?.name ?? targetNpcId;
    let next = patchTies(working, [{ a: RIVAL_ID, b: targetNpcId, delta: 2 }]);
    summary = `同学B在下午的课间找${name}聊了很久，明显是在争取${name}的支持。`;
    next = {
      ...next,
      politics: {
        ...next.politics,
        opponentAgenda: {
          ...agenda,
          lastActionDay: working.day,
          lastActionPeriod: working.period,
          actionCount: agenda.actionCount + 1,
        },
        campaign: {
          ...next.politics.campaign,
          opponentActions: [
            ...(next.politics.campaign.opponentActions ?? []),
            { day: working.day, period: working.period, type: agenda.type, platform, targetNpcId, summary },
          ],
        },
      },
    };
    next = addChronicle(next, 'politics', `竞选动态：${summary}`);
    return maybeChallengePlayerPromise(next);
  }
  if (agenda.type === 'promote-platform' && platform !== null) {
    summary = `同学B在下午的课间向同学们宣传自己的「${PLATFORMS[platform].name}」，反复强调“${PLATFORMS[platform].slogan}”。`;
    let next: GameState = {
      ...working,
      politics: {
        ...working.politics,
        opponentAgenda: {
          ...agenda,
          lastActionDay: working.day,
          lastActionPeriod: working.period,
          actionCount: agenda.actionCount + 1,
        },
        campaign: {
          ...working.politics.campaign,
          opponentActions: [
            ...(working.politics.campaign.opponentActions ?? []),
            { day: working.day, period: working.period, type: agenda.type, platform, targetNpcId, summary },
          ],
        },
      },
    };
    next = addChronicle(next, 'politics', `竞选动态：${summary}`);
    return maybeChallengePlayerPromise(next);
  }
  return working;
}

/**
 * Stage 10：竞选主动表态。
 * 竞选开启时只生成“已明确支持/反对”的表态（保留意见者等待进一步信息）；
 * 玩家宣布参选后，尚未表态的 NPC 再用纲领与民调生成一次回应；每届每 NPC 最多一次。
 * 只写班级动态，不发放任何属性奖励，不影响既有投票得分。
 */
export function generateElectionStatements(
  state: GameState,
  content: GameContent,
  trigger: 'open' | 'declared',
): GameState {
  if (state.finished || state.politics.phase !== 'campaign') return state;
  const politics = state.politics;
  const declared = politics.declared && politics.platform !== null;
  let next = state;
  for (const npc of state.npcs) {
    const def = content.npcs[npc.id];
    if (def === undefined) continue;
    const key = `election-statement:${politics.term}:${npc.id}`;
    if (next.flags[key] === true) continue;
    const style = npcStyleOf(content, npc.id);
    const tieValues = state.social.ties
      .filter((tie) => tie.a === npc.id || tie.b === npc.id)
      .map((tie) => tie.warmth);
    const tieAvg =
      tieValues.length > 0
        ? tieValues.reduce((sum, value) => sum + value, 0) / tieValues.length
        : 50;
    const relationshipScore =
      0.3 * npc.affinity + 0.25 * npc.trust + 0.2 * npc.respect + 0.1 * npc.clout + 0.15 * tieAvg;
    let platformMatch = 50;
    if (declared && politics.platform !== null) {
      const bonus = STYLE_PLATFORM_BONUS[style][politics.platform];
      platformMatch = clamp(50 + (bonus - 6) * 6, 0, 100);
    }
    let pollSupport = 50;
    if (declared) {
      const voters = forecastVotes(state, content);
      const tally = tallyVotes(voters);
      const total = tally.playerVotes + tally.rivalVotes;
      if (total > 0) pollSupport = (100 * tally.playerVotes) / total;
    }
    // 学习型更看纲领，公正型更看关系，B 用中性权重（允许保留，也允许关系高时支持）。
    const stanceScore =
      style === 'scholar'
        ? 0.6 * relationshipScore + 0.3 * platformMatch + 0.1 * pollSupport
        : style === 'mediator'
          ? 0.75 * relationshipScore + 0.12 * platformMatch + 0.13 * pollSupport
          : 0.7 * relationshipScore + 0.2 * platformMatch + 0.1 * pollSupport;
    const stance = stanceScore >= 65 ? 'support' : stanceScore <= 35 ? 'oppose' : 'undecided';
    // 竞选开启时只让态度已鲜明的人先开口；其余等玩家宣布参选后再表态。
    if (trigger === 'open' && stance === 'undecided') continue;
    const stanceText =
      stance === 'support'
        ? '表示愿意支持你参选'
        : stance === 'oppose'
          ? '表示目前不赞成你参选'
          : '对是否支持你暂持保留';
    const text = `竞选表态：${npc.name}${stanceText}（关系支持 ${Math.round(relationshipScore)} · 纲领匹配 ${Math.round(platformMatch)} · 民调 ${Math.round(pollSupport)}）。`;
    next = {
      ...next,
      flags: { ...next.flags, [key]: true },
    };
    next = addChronicle(next, 'politics', text);
  }
  return next;
}

/** 在时段推进中调用：按期开选、到点投票。不抛出，不破坏其它状态。 */
export function runPoliticsTick(state: GameState, content: GameContent): GameState {
  let next = openCampaignIfDue(state, content);
  if (
    next.politics.phase === 'campaign' &&
    next.day === next.politics.electionDay &&
    next.period === 'afterSchool' &&
    getClockMinutes(next) >= 18 * 60
  ) {
    const result = resolveElection(next, content);
    if (result.error === null) next = result.state;
  }
  return next;
}

/** 当前选举状态的可读说明（UI 与日志共用）。 */
export function describePoliticsPhase(state: GameState): string {
  const p = state.politics;
  if (state.finished) return '本学期已结束';
  if (p.phase === 'campaign') {
    return `第 ${p.term} 届班长竞选 · 投票日：第 ${p.electionDay} 天放学后（${Math.max(0, daysUntilElection(state))} 天后）`;
  }
  const holder = p.holder === 'player' ? '你' : (state.npcs.find((npc) => npc.id === p.holder)?.name ?? '无人');
  return `现任班长：${holder} · 下次改选：第 ${p.electionDay} 天放学后`;
}
