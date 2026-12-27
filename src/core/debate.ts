/**
 * 班会发言小游戏「三席说服」：课堂场景、纯逻辑可单测、无随机失败。
 * 3 轮发言：每一轮由一位同学提出关切（A 学风 / C 公平 / B 气氛），
 * 玩家从 4 张手牌中打出一张；牌面对三位听众的价值决定支持度，切中当轮关切还有加分。
 * 每局有一次「换掉最弱的一张牌」。结束后按总支持度评级，并真实影响学业、影响力、
 * 担当/体谅、三位同学的认可与竞选选情（通过 reputation/respect 进入投票模型）。
 */
import { addChronicle, addMemories, patchRelationships } from './social';
import { progressQuests, type QuestResult } from './quests';
import type { DebateGrade, GameState, GameContent } from './types';
import { recordSemesterEvidence } from './semester';

export type DebateAudience = 'a' | 'b' | 'c';

export interface DebateCard {
  id: string;
  title: string;
  text: string;
  /** 对 A（学风）/ B（气氛）/ C（公平）的说服价值 */
  values: Record<DebateAudience, number>;
}

export const DEBATE_CARDS: DebateCard[] = [
  { id: 'data', title: '拿出错题统计', text: '用数据说明大家卡在哪里，再给出能照着做的学习计划。', values: { a: 4, b: 0, c: 1 } },
  { id: 'mutual', title: '倡议学习互助小组', text: '让擅长的同学带一带，也让暂时落后的人敢开口提问。', values: { a: 3, b: 1, c: 2 } },
  { id: 'method', title: '分享具体方法', text: '少喊口号，多讲一套大家今晚就能试的复习方法。', values: { a: 3, b: 1, c: 1 } },
  { id: 'concrete', title: '列出三件要办的事', text: '把承诺写成可检查的清单：时间、负责人、结果都写清楚。', values: { a: 3, b: 1, c: 2 } },
  { id: 'transparent', title: '班费与值日全公开', text: '把班级事务摊开在阳光下，每个人都能查得到。', values: { a: 1, b: 0, c: 4 } },
  { id: 'listen', title: '先听完每个人', text: '发言不打断，做决定前先听听最安静的那位同学怎么想。', values: { a: 1, b: 1, c: 3 } },
  { id: 'rotation', title: '轮流负责制', text: '每个人轮流做一件小事，不让固定几个人包干。', values: { a: 2, b: 1, c: 2 } },
  { id: 'serve', title: '先从一件实事做起', text: '不急着许愿，先帮大家把眼前最麻烦的事解决。', values: { a: 2, b: 1, c: 3 } },
  { id: 'cheer', title: '办一次班级小活动', text: '一场小小的比赛或音乐会，让气氛先热起来。', values: { a: 0, b: 4, c: 1 } },
  { id: 'break', title: '课间十分钟放松', text: '一起到走廊透气聊聊天，再回来继续努力。', values: { a: 1, b: 3, c: 1 } },
  { id: 'show', title: '给你一个展示的舞台', text: '让有特长的同学在班会上亮相，气氛自然就活了。', values: { a: 1, b: 4, c: 0 } },
  { id: 'humor', title: '轻松幽默地开个玩笑', text: '把沉闷的气氛化开——但说得太多，会显得不够认真。', values: { a: 0, b: 3, c: 1 } },
  { id: 'press', title: '用激将法活跃气氛', text: '故意激一激大家的好胜心，很能带动气氛，但较真的同学可能不买账。', values: { a: 1, b: 4, c: -2 } },
];

export interface DebateRoundPrompt {
  audience: DebateAudience;
  speakerName: string;
  topic: string;
  prompt: string;
}

export const DEBATE_ROUNDS: DebateRoundPrompt[] = [
  {
    audience: 'a',
    speakerName: '同学A',
    topic: '学风',
    prompt: '同学A推了推眼镜：“竞选口号听得多了。你打算怎么让大家真的学得进去？”',
  },
  {
    audience: 'c',
    speakerName: '同学C',
    topic: '公平',
    prompt: '同学C抱着胳膊：“如果班费、值日这些事分配不公，你会怎么处理？”',
  },
  {
    audience: 'b',
    speakerName: '同学B',
    topic: '气氛',
    prompt: '同学B笑着靠在椅背上：“道理都懂，可班里气氛这么闷，你打算怎么带动大家？”',
  },
];

export const DEBATE_BASE_FAVOR = 2;
export const DEBATE_ROUND_COUNT = DEBATE_ROUNDS.length;
export const DEBATE_DECK_SIZE = 4;

export interface DebateSession {
  seed: number;
  /** 牌堆（尚未抽到的牌 id）与手牌（id 列表） */
  deck: string[];
  hand: string[];
  round: number;
  favor: Record<DebateAudience, number>;
  redrawUsed: boolean;
  played: Array<{ round: number; cardId: string; gain: Record<DebateAudience, number>; focusBonus: number }>;
  feedback: string[];
  finished: boolean;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function cardById(id: string): DebateCard {
  const card = DEBATE_CARDS.find((item) => item.id === id);
  if (card === undefined) throw new Error(`未知发言牌：${id}`);
  return card;
}

export function createDebateSession(seed: number): DebateSession {
  const rng = mulberry32(seed);
  const ids = DEBATE_CARDS.map((card) => card.id);
  const deck = shuffled(ids, rng);
  const hand = deck.splice(0, DEBATE_DECK_SIZE);
  return {
    seed: seed >>> 0,
    deck,
    hand,
    round: 0,
    favor: { a: DEBATE_BASE_FAVOR, b: DEBATE_BASE_FAVOR, c: DEBATE_BASE_FAVOR },
    redrawUsed: false,
    played: [],
    feedback: ['班会发言开始了。三位同学都在认真听——选择你要说出口的话。'],
    finished: false,
  };
}

export function currentDebateRound(session: DebateSession): DebateRoundPrompt | null {
  return DEBATE_ROUNDS[session.round] ?? null;
}

/** 一张牌在当轮的实际得分：切中当轮关切（价值 ≥3）额外 +1。 */
export function cardGainForRound(card: DebateCard, round: number): { gain: Record<DebateAudience, number>; focusBonus: number } {
  const prompt = DEBATE_ROUNDS[round];
  if (prompt === undefined) return { gain: { a: 0, b: 0, c: 0 }, focusBonus: 0 };
  const focusValue = card.values[prompt.audience];
  const focusBonus = focusValue >= 3 ? 1 : 0;
  const gain: Record<DebateAudience, number> = {
    a: card.values.a,
    b: card.values.b,
    c: card.values.c,
  };
  gain[prompt.audience] += focusBonus;
  return { gain, focusBonus };
}

function clampFavor(value: number): number {
  return Math.min(15, Math.max(0, value));
}

/** 打出一张手牌，推进一轮；返回新会话（不修改入参）。 */
export function playDebateCard(session: DebateSession, handIndex: number): DebateSession {
  if (session.finished) return session;
  const cardId = session.hand[handIndex];
  const prompt = currentDebateRound(session);
  if (cardId === undefined || prompt === null) return session;
  const card = cardById(cardId);
  const { gain, focusBonus } = cardGainForRound(card, session.round);
  const favor = {
    a: clampFavor(session.favor.a + gain.a),
    b: clampFavor(session.favor.b + gain.b),
    c: clampFavor(session.favor.c + gain.c),
  };
  const hand = session.hand.filter((_, index) => index !== handIndex);
  const focusGain = gain[prompt.audience];
  let reaction: string;
  if (focusGain >= 5) reaction = `${prompt.speakerName}眼睛一亮：“这话说到我心里了。”`;
  else if (focusGain >= 3) reaction = `${prompt.speakerName}点了点头，显然愿意继续听下去。`;
  else if (focusGain >= 1) reaction = `${prompt.speakerName}礼貌地听着，表情还没有太大变化。`;
  else if (card.values[prompt.audience] < 0) reaction = `${prompt.speakerName}皱起了眉：“这种说法我不太能接受。”`;
  else reaction = `${prompt.speakerName}没什么反应——这似乎没有回应到ta的关切。`;
  const round = session.round + 1;
  const played = [...session.played, { round: session.round, cardId, gain, focusBonus }];
  const finished = round >= DEBATE_ROUND_COUNT;
  const feedback = [...session.feedback, `【${prompt.topic}】你打出「${card.title}」：${card.text} ${reaction}${focusBonus > 0 ? '（切中关切 +1）' : ''}`];
  if (finished) feedback.push('三轮发言结束。看看三位听众最终的支持度。');
  return { ...session, hand, round: finished ? DEBATE_ROUND_COUNT : round, favor, played, feedback, finished };
}

/** 每局一次：把手牌里对当轮最没用的一张换成牌堆顶的牌（确定性）。 */
export function redrawWeakestCard(session: DebateSession): DebateSession {
  if (session.finished || session.redrawUsed) return session;
  const prompt = currentDebateRound(session);
  if (prompt === null || session.deck.length === 0 || session.hand.length === 0) return session;
  let weakest = 0;
  let weakestValue = Infinity;
  session.hand.forEach((id, index) => {
    const gain = cardGainForRound(cardById(id), session.round).gain;
    const total = gain.a + gain.b + gain.c + gain[prompt.audience];
    if (total < weakestValue) {
      weakestValue = total;
      weakest = index;
    }
  });
  const oldCard = cardById(session.hand[weakest]!);
  const newId = session.deck[0]!;
  const hand = [...session.hand];
  hand[weakest] = newId;
  const deck = session.deck.slice(1);
  return {
    ...session,
    hand,
    deck,
    redrawUsed: true,
    feedback: [...session.feedback, `你换掉了一张不太应景的「${oldCard.title}」，重新整理思路，换上了「${cardById(newId).title}」。`],
  };
}

export function debateTotal(session: DebateSession): number {
  return session.favor.a + session.favor.b + session.favor.c;
}

export function debateGrade(session: DebateSession): DebateGrade {
  const total = debateTotal(session);
  const min = Math.min(session.favor.a, session.favor.b, session.favor.c);
  if (total >= 24 && min >= 5) return 'S';
  if (total >= 19 && min >= 3) return 'A';
  if (total >= 13) return 'B';
  return 'C';
}

export interface DebateGradeInfo {
  grade: DebateGrade;
  title: string;
  comment: string;
  rewards: string;
}

export const DEBATE_GRADES: Record<DebateGrade, DebateGradeInfo> = {
  S: { grade: 'S', title: '满堂喝彩', comment: '你兼顾了学风、公平与气氛，三位同学都真心为你鼓掌。', rewards: '学业+4 · 影响力+4 · 担当+3 · 体谅+1 · 三位同学认可+3、好感+1' },
  A: { grade: 'A', title: '赢得掌声', comment: '你的发言很有内容，大多数同学被你说服了。', rewards: '学业+3 · 影响力+3 · 担当+2 · 三位同学认可+2、好感+1' },
  B: { grade: 'B', title: '中规中矩', comment: '发言还算得体，但还没有真正打动他们。', rewards: '学业+1 · 影响力+1 · 担当+1 · 三位同学认可+1' },
  C: { grade: 'C', title: '反响平平', comment: '这次发言没能说到点子上；下次先看清每位同学在意什么。', rewards: '没有属性奖励；消耗 1 AP 与 3 精力' },
};

export function gradeRank(grade: DebateGrade): number {
  return { C: 0, B: 1, A: 2, S: 3 }[grade];
}

// ---------------------------------------------------------------------------
// 与主游戏联动
// ---------------------------------------------------------------------------

export interface DebateStartResult {
  ok: boolean;
  error: string | null;
  session: DebateSession | null;
}

export function canStartDebate(state: GameState): { ok: boolean; error: string | null } {
  if (state.finished) return { ok: false, error: '本学期已结束' };
  if (state.currentEventId !== null) return { ok: false, error: '请先处理当前事件' };
  if (state.locationId !== 'classroom') return { ok: false, error: '课堂发言需要在教室里进行' };
  if (state.actionPoints < 1) return { ok: false, error: '行动点不足（需要 1 AP）' };
  if (state.player.energy < 5) return { ok: false, error: '精力不足（至少 5）' };
  if (state.actedThisPeriod.includes('minigame:debate')) return { ok: false, error: '这个时段已经参加过课堂发言了' };
  return { ok: true, error: null };
}

export function startDebate(state: GameState): DebateStartResult {
  const check = canStartDebate(state);
  if (!check.ok) return { ok: false, error: check.error, session: null };
  const periodIndex = state.period === 'morning' ? 0 : state.period === 'afternoon' ? 1 : 2;
  const seed = state.day * 1009 + periodIndex * 97 + state.minigames.debate.plays * 31 + state.player.knowledge * 3;
  return { ok: true, error: null, session: createDebateSession(seed) };
}

/**
 * 结束小游戏并结算：扣除 1 AP / 3 精力，更新评价、同学认可与记忆、小游戏记录；
 * 同时触发委托的 debate-grade 进度。会话未完成或状态已不满足时拒绝，不修改 state。
 */
export function finishDebate(state: GameState, content: GameContent, session: DebateSession): QuestResult {
  if (!session.finished) return { state, error: '发言还没有结束', notices: [] };
  const check = canStartDebate(state);
  if (!check.ok) return { state, error: check.error ?? '现在无法结算', notices: [] };
  const grade = debateGrade(session);
  const info = DEBATE_GRADES[grade];
  const total = debateTotal(session);
  const beforeRecord = state.minigames.debate;
  const better = total > beforeRecord.bestScore || (total === beforeRecord.bestScore && (beforeRecord.bestGrade === null || gradeRank(grade) > gradeRank(beforeRecord.bestGrade)));
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    player: {
      ...state.player,
      energy: Math.max(0, state.player.energy - 3),
      knowledge: Math.min(100, state.player.knowledge + (grade === 'S' ? 4 : grade === 'A' ? 3 : grade === 'B' ? 1 : 0)),
      influence: Math.min(100, state.player.influence + (grade === 'S' ? 4 : grade === 'A' ? 3 : grade === 'B' ? 1 : 0)),
    },
    reputation: {
      reliability: state.reputation.reliability,
      leadership: Math.min(100, state.reputation.leadership + (grade === 'S' ? 3 : grade === 'A' ? 2 : grade === 'B' ? 1 : 0)),
      empathy: Math.min(100, state.reputation.empathy + (grade === 'S' ? 1 : 0)),
    },
    actedThisPeriod: [...state.actedThisPeriod, 'minigame:debate'],
    minigames: {
      ...state.minigames,
      debate: {
        plays: beforeRecord.plays + 1,
        bestScore: better ? total : beforeRecord.bestScore,
        bestGrade: better ? grade : beforeRecord.bestGrade,
        lastGrade: grade,
        lastDay: state.day,
      },
    },
  };
  const respectUp = grade === 'S' ? 3 : grade === 'A' ? 2 : grade === 'B' ? 1 : 0;
  const affinityUp = grade === 'S' || grade === 'A' ? 1 : 0;
  if (respectUp > 0 || affinityUp > 0) {
    next = patchRelationships(
      next,
      state.npcs.map((npc) => ({ npcId: npc.id, respect: respectUp, affinity: affinityUp })),
    );
  }
  if (grade === 'S' || grade === 'A') {
    next = addMemories(
      next,
      state.npcs.map((npc) => ({
        npcId: npc.id,
        kind: 'impressed' as const,
        valence: grade === 'S' ? 2 as const : 1 as const,
        summary: grade === 'S' ? '班会上你的一段发言让全场鼓掌' : '班会发言里你讲得很有条理，ta对你印象不错',
      })),
    );
  }
  next = addChronicle(next, 'player', `班会发言「三席说服」结束：${info.grade} 级「${info.title}」，总支持度 ${total}（${info.rewards}）。`);
  next = recordSemesterEvidence(next, 'learning', 1, 'debate');
  next = progressQuests(next, content, { kind: 'debate-grade', grade });
  return {
    state: next,
    error: null,
    notices: [`课堂发言评级 ${grade}「${info.title}」：${info.rewards}。`],
  };
}
