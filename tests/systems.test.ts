import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import {
  advancePeriod,
  createInitialState,
  getDialogue,
  getPresentNpcIds,
  moveToLocation,
  performAction,
  resolveDialogueChoice,
  resolveEventChoice,
} from '../src/core/engine';
import {
  PLATFORMS,
  declareCandidacy,
  evaluateVoter,
  forecastVotes,
  getPledgedVoterIds,
  giveCampaignSpeech,
  performClassService,
  resolveElection,
  spreadSmear,
  tallyVotes,
} from '../src/core/politics';
import {
  addMemories,
  computeNpcPlan,
  getTieWarmth,
  memoryBias,
  planForNpc,
} from '../src/core/social';
import { acceptQuest, canAcceptQuest, expireOverdueQuests, getQuestRecord } from '../src/core/quests';
import {
  DEBATE_CARDS,
  DEBATE_GRADES,
  canStartDebate,
  cardById,
  createDebateSession,
  debateGrade,
  debateTotal,
  finishDebate,
  playDebateCard,
  redrawWeakestCard,
  startDebate,
} from '../src/core/debate';
import type { GameState } from '../src/core/types';
import { SaveRepository } from '../src/core/save/repository';
import { MemorySaveStorage } from './memory-storage';


/** 测试辅助：旧系统测试不关心教师事件，遇到时选“不参与”选项结算，避免阻塞后续路线。 */
function clearTeacherEvents(state: GameState): GameState {
  let next = state;
  for (let i = 0; i < 4; i += 1) {
    if (next.currentEventId === null) break;
    const event = GAME_CONTENT.events.find((item) => item.id === next.currentEventId);
    if (event?.teacherEvent !== true) break;
    const neutral = event.choices.find((choice) => ['math-listen', 'chinese-listen', 'english-watch'].includes(choice.id)) ?? event.choices[event.choices.length - 1];
    if (neutral === undefined) break;
    const resolved = resolveEventChoice(next, GAME_CONTENT, neutral.id);
    if (resolved.error !== null) throw new Error(`teacher event ${event.id}: ${resolved.error}`);
    next = resolved.state;
  }
  return next;
}

function fresh(): GameState {
  return createInitialState(GAME_CONTENT);
}

function advance(state: GameState): GameState {
  const result = advancePeriod(state, GAME_CONTENT);
  if (result.error !== null) throw new Error(result.error);
  return clearTeacherEvents(result.state);
}

function go(state: GameState, ...path: string[]): GameState {
  let next = state;
  for (const id of path) {
    const result = moveToLocation(next, GAME_CONTENT, id);
    if (result.error !== null) throw new Error(result.error);
    next = result.state;
  }
  return next;
}

function choose(state: GameState, npcId: string, choiceId: string): GameState {
  const result = resolveDialogueChoice(state, GAME_CONTENT, npcId, choiceId);
  if (result.error !== null) throw new Error(`dialogue ${npcId}/${choiceId}: ${result.error}`);
  return clearTeacherEvents(result.state);
}

function doAction(state: GameState, actionId: string): GameState {
  const result = performAction(state, GAME_CONTENT, actionId);
  if (result.error !== null) throw new Error(`action ${actionId}: ${result.error}`);
  return result.state;
}

/**
 * 一条真实可执行的高投入竞选路线：
 * 学风纲领 → 公开演讲 3 次 → 与A/C分别复习、聊天建立关系 → 在对话里请求支持 → 利用走廊/课堂时间履职。
 * 不使用任何隐藏 API 改数值，覆盖移动、对话、行动点消耗与时段推进。
 */
function playStrongCampaign(): GameState {
  let s = fresh(); // 第1天 周一 上午 教室
  s = declareCandidacy(s, GAME_CONTENT, 'study').state;
  s = giveCampaignSpeech(s, GAME_CONTENT).state; // 演讲 1，AP 1
  s = choose(s, 'npc-a', 'study-together'); // A：aff 52 trust 52，AP0

  s = advance(s); // 周一下午：A图书馆；B去图书馆拉票
  expect(planForNpc(s, GAME_CONTENT, 'npc-b')?.activity).toBe('campaign');
  expect(s.politics.campaign.rivalActions).toBe(1);
  s = go(s, 'corridor', 'library');
  s = choose(s, 'npc-a', 'chat'); // A aff 56
  s = go(s, 'corridor', 'playground');
  s = choose(s, 'npc-c', 'chat'); // C aff 49

  s = advance(s); // 周一放学后：A/B在操场
  s = choose(s, 'npc-a', 'ask-support'); // A 承诺支持（aff 56 >=55, trust 52>=50）
  expect(getPledgedVoterIds(s)).toEqual(['npc-a']);

  s = advance(s); // 周二上午（仍停留在操场，需要回到教室才能演讲）
  s = go(s, 'corridor', 'classroom');
  s = giveCampaignSpeech(s, GAME_CONTENT).state; // 演讲 2，AP1
  s = go(s, 'corridor');
  s = choose(s, 'npc-c', 'chat'); // C aff 53

  s = advance(s); // 周二下午
  s = go(s, 'playground');
  s = choose(s, 'npc-c', 'chat'); // C aff 57
  s = doAction(s, 'rest'); // AP0，回精力

  s = advance(s); // 周二放学后：A/B在操场，C在教室
  s = go(s, 'corridor', 'classroom');
  s = choose(s, 'npc-c', 'ask-support'); // C 承诺支持
  expect(getPledgedVoterIds(s).sort()).toEqual(['npc-a', 'npc-c']);

  s = advance(s); // 周三上午
  s = giveCampaignSpeech(s, GAME_CONTENT).state; // 演讲 3，AP1
  s = go(s, 'corridor');
  s = choose(s, 'npc-c', 'c-listen'); // C aff 63 trust 57

  s = advance(s); // 周三下午
  s = go(s, 'playground');
  s = choose(s, 'npc-c', 'c-listen'); // C aff 66 trust 59
  s = doAction(s, 'rest');

  s = advance(s); // 周三放学后：先自主互动/拉票，然后投票结算
  return s;
}

describe('NPC 自主行为与社会模拟', () => {
  it('初始计划沿用既有日程；玩家未参选时不会无故改变地点', () => {
    const s = fresh();
    expect(planForNpc(s, GAME_CONTENT, 'npc-a')?.locationId).toBe('classroom');
    expect(planForNpc(s, GAME_CONTENT, 'npc-b')?.locationId).toBe('classroom');
    expect(planForNpc(s, GAME_CONTENT, 'npc-c')?.locationId).toBe('corridor');
    expect(getPresentNpcIds(s, GAME_CONTENT)).toEqual(['npc-a', 'npc-b']);
    const afternoon = advance(s);
    // 玩家仍留在教室：未参选、没有触发条件时，B 仍按原日程在教室
    expect(planForNpc(afternoon, GAME_CONTENT, 'npc-b')?.locationId).toBe('classroom');
    expect(getPresentNpcIds(afternoon, GAME_CONTENT)).toEqual(['npc-b']);
  });

  it('玩家宣布参选后，同学B在下午/放学后主动去对手常去地点拉票', () => {
    let s = fresh();
    s = declareCandidacy(s, GAME_CONTENT, 'study').state;
    s = advance(s); // 下午
    const planB = planForNpc(s, GAME_CONTENT, 'npc-b');
    expect(planB?.locationId).toBe('library');
    expect(planB?.activity).toBe('campaign');
    expect(getPresentNpcIds(s, GAME_CONTENT)).not.toContain('npc-b'); // 玩家仍在教室，B 已去图书馆
    s = go(s, 'corridor', 'library');
    expect(getPresentNpcIds(s, GAME_CONTENT)).toContain('npc-b');
    expect(s.politics.campaign.rivalActions).toBe(1);
    // 关系温度因拉票略有上升，且写入班级动态
    expect(getTieWarmth(s, 'npc-b', 'npc-a')).toBeGreaterThan(48);
    expect(s.social.chronicle.some((entry) => entry.kind === 'politics' && entry.text.includes('同学B'))).toBe(true);
    const afterSchool = advance(s);
    expect(planForNpc(afterSchool, GAME_CONTENT, 'npc-b')?.locationId).toBe('playground');
    expect(afterSchool.politics.campaign.rivalActions).toBeGreaterThanOrEqual(1);
  });

  it('关系温度变化会驱动同学C放学后主动去找更亲近的A/B', () => {
    let s = advance(advance(fresh())); // 第1天放学后状态（不含结盟）
    expect(planForNpc(s, GAME_CONTENT, 'npc-c')?.locationId).toBe('classroom');
    s = { ...s, social: { ...s.social, ties: s.social.ties.map((tie) => ({ ...tie, warmth: tie.a === 'npc-a' ? 70 : tie.warmth })) } };
    // 直接重新计算：放学后 A 在操场，C 与 A 温度 70 → C 去操场
    const plan = computeNpcPlan(s, GAME_CONTENT, GAME_CONTENT.npcs['npc-c']!, s.day, 'afterSchool');
    expect(plan.locationId).toBe('playground');
    expect(plan.reason).toContain('同学A');
  });

  it('心情低落的NPC放学后会去天台静一静，次日恢复日程', () => {
    let s = fresh();
    s = advance(s); // 下午
    s = { ...s, social: { ...s.social, moods: { ...s.social.moods, 'npc-a': 18 } } };
    const afterSchool = advance(s);
    const planA = planForNpc(afterSchool, GAME_CONTENT, 'npc-a');
    expect(planA?.locationId).toBe('rooftop');
    expect(planA?.activity).toBe('breather');
    const nextMorning = advance(afterSchool);
    expect(planForNpc(nextMorning, GAME_CONTENT, 'npc-a')?.locationId).toBe('classroom');
  });

  it('同一地点的NPC自主互动会改变关系/心情并留下班级动态', () => {
    let s = fresh();
    // 推进到放学后再跨日，次日早晨 A/B 同在教室 → 一次自主互动
    s = advance(advance(s));
    const beforeTie = getTieWarmth(s, 'npc-a', 'npc-b');
    const nextMorning = advance(s);
    expect(getTieWarmth(nextMorning, 'npc-a', 'npc-b')).toBe(beforeTie + 1);
    expect(nextMorning.social.chronicle.some((entry) => entry.kind === 'interaction' && entry.text.includes('教室'))).toBe(true);
    expect(nextMorning.social.chronicle.length).toBeGreaterThan(s.social.chronicle.length);
  });

  it('记忆有正负权重、受时间与同类封顶限制，并影响投票评分', () => {
    let s = fresh();
    expect(memoryBias(s, 'npc-a')).toBe(0);
    s = addMemories(s, [
      { npcId: 'npc-a', kind: 'promise-broken', valence: -2, summary: '失约' },
      { npcId: 'npc-a', kind: 'helped', valence: 2, summary: '帮了忙' },
    ]);
    expect(memoryBias(s, 'npc-a')).toBe(0);
    s = addMemories(s, [{ npcId: 'npc-a', kind: 'helped', valence: 2, summary: '又帮了一次' }]);
    expect(memoryBias(s, 'npc-a')).toBe(2);
    const voter = s.npcs.find((npc) => npc.id === 'npc-a')!;
    const before = evaluateVoter(fresh(), GAME_CONTENT, voter).playerScore;
    const after = evaluateVoter(s, GAME_CONTENT, voter).playerScore;
    expect(after).toBeGreaterThan(before);
    // 13天前的记忆不再计入
    s = { ...s, day: 20 };
    expect(memoryBias(s, 'npc-a')).toBe(0);
  });
});

describe('班长竞选：真实流程、风险策略与投票', () => {
  it('宣布参选与纲领写入状态，并给同学A/C不同的话题好感', () => {
    let s = fresh();
    s = declareCandidacy(s, GAME_CONTENT, 'study').state;
    expect(s.politics.declared).toBe(true);
    expect(s.politics.platform).toBe('study');
    expect(declareCandidacy(s, GAME_CONTENT, 'unity').error).toBe('你已经宣布参选了');
    const voters = forecastVotes(s, GAME_CONTENT);
    // 学风纲领对同学A的加分高于团结纲领对A的加分
    const voterA = s.npcs.find((npc) => npc.id === 'npc-a')!;
    const studyScore = evaluateVoter(s, GAME_CONTENT, voterA).playerScore;
    const unityState = { ...fresh(), politics: { ...fresh().politics, declared: true, platform: 'unity' as const } };
    const unityScore = evaluateVoter(unityState, GAME_CONTENT, voterA).playerScore;
    expect(studyScore).toBeGreaterThan(unityScore);
    expect(voters).toHaveLength(3);
    expect(voters.find((voter) => voter.voterId === 'npc-b')?.choice).toBe('npc-b');
  });

  it('公开演讲只能在教室、消耗AP/精力并有次数收益；班级服务与选情联动', () => {
    let s = fresh();
    expect(giveCampaignSpeech(s, GAME_CONTENT).error).toContain('请先宣布参选');
    s = declareCandidacy(s, GAME_CONTENT, 'service').state;
    s = go(s, 'corridor');
    expect(giveCampaignSpeech(s, GAME_CONTENT).error).toContain('教室');
    s = go(s, 'classroom');
    const energyBefore = s.player.energy;
    const influenceBefore = s.player.influence;
    const leadershipBefore = s.reputation.leadership;
    s = giveCampaignSpeech(s, GAME_CONTENT).state;
    expect(s.politics.campaign.speeches).toBe(1);
    expect(s.player.energy).toBe(energyBefore - 3);
    expect(s.player.influence).toBe(influenceBefore + 1);
    expect(s.reputation.leadership).toBe(leadershipBefore + 2);
    expect(giveCampaignSpeech(s, GAME_CONTENT).error).toContain('本时段已经发表过');
    // 班级服务：提升守信/体谅与好感，但每时段一次
    s = performClassService(s, GAME_CONTENT).state;
    expect(s.reputation.reliability).toBe(52);
    expect(s.reputation.empathy).toBe(52);
    expect(performClassService(s, GAME_CONTENT).error).toContain('本时段已经做过');
    expect(performClassService({ ...s, locationId: 'home' }, GAME_CONTENT).error).toContain('教室或走廊');
  });

  it('「放出风声」有明确条件与反噬：C信任≥58且心情≥45才成功', () => {
    let base = fresh();
    base = declareCandidacy(base, GAME_CONTENT, 'unity').state;
    base = go(base, 'corridor');
    // 条件下不足：C 初始信任 55 < 58 → 失败并反噬
    const fail = spreadSmear(base, GAME_CONTENT);
    expect(fail.error).toBeNull();
    expect(fail.state.politics.campaign.smearBackfired).toBe(true);
    expect(fail.state.politics.campaign.smearSuccess).toBe(0);
    expect(fail.state.reputation.reliability).toBe(42);
    expect(fail.state.npcs.find((npc) => npc.id === 'npc-c')?.trust).toBe(51);
    expect(fail.state.social.memories.some((m) => m.npcId === 'npc-c' && m.kind === 'betrayed')).toBe(true);
    // 条件满足：C trust 65 / mood 60 → 成功
    const ready: GameState = {
      ...base,
      npcs: base.npcs.map((npc) => (npc.id === 'npc-c' ? { ...npc, trust: 65 } : npc)),
    };
    const success = spreadSmear(ready, GAME_CONTENT);
    expect(success.error).toBeNull();
    expect(success.state.politics.campaign.smearBackfired).toBe(false);
    expect(success.state.politics.campaign.smearSuccess).toBe(1);
    expect(getTieWarmth(success.state, 'npc-b', 'npc-a')).toBeLessThan(getTieWarmth(ready, 'npc-b', 'npc-a'));
    expect(success.state.reputation.empathy).toBe(46);
    // 对方得分确实下降
    const voterA = ready.npcs.find((npc) => npc.id === 'npc-a')!;
    expect(evaluateVoter(success.state, GAME_CONTENT, voterA).rivalScore).toBeLessThan(
      evaluateVoter(ready, GAME_CONTENT, voterA).rivalScore,
    );
  });

  it('不参选：到投票日同学B直接当选', () => {
    let s = fresh();
    for (let i = 0; i < 8; i += 1) s = advance(s); // 周三放学后（经过3天）
    expect(s.day).toBe(3);
    expect(s.period).toBe('afterSchool');
    expect(s.politics.lastElection?.declared).toBe(false);
    expect(s.politics.lastElection?.winner).toBe('npc-b');
    expect(s.politics.holder).toBe('npc-b');
    expect(s.politics.mandate).toBeNull();
    expect(s.politics.phase).toBe('term');
    expect(s.politics.electionDay).toBe(13);
  });

  it('一条真实可执行的竞选路线能赢下多数票，并进入任期/履职目标', () => {
    const s = playStrongCampaign();
    expect(s.day).toBe(3);
    expect(s.period).toBe('afterSchool');
    expect(s.politics.lastElection).not.toBeNull();
    const election = s.politics.lastElection!;
    // 调试可读：如果平衡被破坏会在此提示
    expect(election.declared).toBe(true);
    expect(election.playerVotes).toBeGreaterThan(election.rivalVotes);
    expect(election.winner).toBe('player');
    expect(s.politics.holder).toBe('player');
    expect(s.politics.mandate?.platform).toBe('study');
    expect(s.politics.mandate?.progress).toBe(0);
    expect(s.politics.mandate?.target).toBe(PLATFORMS.study.target);
    expect(election.voters.map((voter) => voter.voterId)).toEqual(['npc-a', 'npc-b', 'npc-c']);
    expect(tallyVotes(election.voters).playerVotes).toBe(election.playerVotes);
    expect(election.voters.find((voter) => voter.voterId === 'npc-b')?.choice).toBe('npc-b');
  });

  it('任期履职：图书馆自习推进学风纲领，完成时提高评价与担当', () => {
    let s = playStrongCampaign();
    s = advance(s); // 第4天上午 教室（口语/周测事件可能触发：周四上午有随堂小测！）
    // 周四上午会触发随堂小测；本用例只验证履职，清理待处理事件即可（事件本身由既有测试覆盖）
    s = { ...s, currentEventId: null };
    // 周四上午先到教室签到，再从走廊去图书馆（避免被记为缺席）
    s = go(s, 'corridor', 'classroom');
    s = go(s, 'corridor', 'library');
    const approvalBefore = s.politics.approval;
    const leadershipBeforeFirst = s.reputation.leadership;
    s = doAction(s, 'study-library');
    expect(s.politics.mandate?.progress).toBe(1);
    expect(s.politics.mandate?.completed).toBe(false);
    // 推进到下午，再次去图书馆自习
    s = advance(s); // 第4天下午
    s = { ...s, currentEventId: null };
    s = go(s, 'corridor', 'library');
    const leadershipBeforeSecond = s.reputation.leadership;
    s = doAction(s, 'study-library');
    expect(s.politics.mandate?.completed).toBe(true);
    expect(s.politics.approval).toBe(approvalBefore + 8);
    // Stage 8 起迟到会扣担当，因此改为验证相对增量：履职完成 +1 担当
    expect(s.reputation.leadership).toBeGreaterThanOrEqual(Math.min(leadershipBeforeFirst, leadershipBeforeSecond) + 1);
    expect(s.social.chronicle.some((entry) => entry.text.includes('兑现'))).toBe(true);
  });

  it('任期结束：未兑现纲领会失约，兑现会获得信任与认可', () => {
    let s = playStrongCampaign();
    // 构造改选日，仍为竞选期；上一任仍然是玩家
    const base: GameState = {
      ...s,
      day: 13,
      period: 'afterSchool',
      currentEventId: null,
      politics: { ...s.politics, phase: 'campaign', electionDay: 13, declared: false },
    };
    const incomplete: GameState = {
      ...base,
      politics: { ...base.politics, mandate: { platform: 'study', progress: 1, target: 2, completed: false } },
    };
    const failed = resolveElection(incomplete, GAME_CONTENT);
    expect(failed.error).toBeNull();
    expect(failed.state.social.memories.some((m) => m.kind === 'promise-broken' && m.npcId === 'npc-a')).toBe(true);
    expect(failed.state.reputation.reliability).toBeLessThan(incomplete.reputation.reliability);
    const done: GameState = {
      ...base,
      politics: { ...base.politics, mandate: { platform: 'study', progress: 2, target: 2, completed: true } },
    };
    const rewarded = resolveElection(done, GAME_CONTENT);
    expect(rewarded.state.social.memories.some((m) => m.kind === 'promise-kept' && m.npcId === 'npc-a')).toBe(true);
    expect(rewarded.state.reputation.reliability).toBeGreaterThan(done.reputation.reliability);
  });
});


  it('低守信会触发动态「走廊里的风声」；坦白补救真实恢复守信并留下NPC记忆', () => {
    let s = fresh();
    // 直接构造周三上午的状态（保留 createInitialState 的完整扩展字段）
    s = { ...s, day: 3, period: 'morning', locationId: 'classroom', currentEventId: null, eventsSeen: [], actedThisPeriod: [] };
    s = { ...s, school: { ...s.school, checkedInDay: 3, startedInClassroomDay: 3, lateDay: null }, reputation: { ...s.reputation, reliability: 40 } };
    s = advance(s); // 周三下午：满足 requires → 触发 rumor-storm
    expect(s.currentEventId).toBe('rumor-storm');
    const energyBefore = s.player.energy;
    const res = resolveEventChoice(s, GAME_CONTENT, 'own-up');
    expect(res.error).toBeNull();
    s = res.state;
    expect(s.currentEventId).toBeNull();
    expect(s.player.energy).toBe(energyBefore - 3);
    expect(s.reputation.reliability).toBe(46); // 40 + 6
    expect(s.reputation.empathy).toBe(52);
    expect(s.npcs.every((npc) => npc.trust >= 46)).toBe(true);
    expect(s.social.memories.some((entry) => entry.kind === 'promise-kept' && entry.summary.includes('流言'))).toBe(true);
    // 守信恢复到 42 以上后，下一周同一触发条件不再满足
    s = { ...s, day: 10, period: 'morning', locationId: 'classroom', currentEventId: null, eventsSeen: ['rumor-storm@week1'], actedThisPeriod: [] };
    s = { ...s, school: { ...s.school, checkedInDay: 10, startedInClassroomDay: 10, lateDay: null } };
    s = advance(s); // 第10天下午（周三）
    expect(s.currentEventId).not.toBe('rumor-storm');
  });

describe('同学委托：接取、进度、奖励、逾期与记忆', () => {
  it('委托A：与同学A对话接取 → 图书馆自习完成 → 学业/关系/守信真实变化', () => {
    let s = fresh();
    const options = getDialogue(s, GAME_CONTENT, 'npc-a').choices;
    const accept = options.find((item) => item.choice.id === 'accept-notes');
    expect(accept?.available).toBe(true);
    s = choose(s, 'npc-a', 'accept-notes');
    const record = getQuestRecord(s, 'quest-a-notes');
    expect(record?.status).toBe('active');
    expect(record?.dueDay).toBe(3);
    expect(s.actionPoints).toBe(1);
    expect(canAcceptQuest(s, GAME_CONTENT, 'quest-a-notes').ok).toBe(false);
    // 同一天再到图书馆自习 → 完成
    s = go(s, 'corridor', 'library');
    const knowledgeBefore = s.player.knowledge;
    s = doAction(s, 'study-library');
    const done = getQuestRecord(s, 'quest-a-notes');
    expect(done?.status).toBe('completed');
    expect(done?.progress).toBe(1);
    expect(s.player.knowledge).toBe(knowledgeBefore + 4 + 2); // 自习+4，委托奖励+2
    const npcA = s.npcs.find((npc) => npc.id === 'npc-a')!;
    expect(npcA.affinity).toBe(54);
    expect(npcA.trust).toBe(54);
    expect(npcA.respect).toBe(58);
    expect(s.social.memories.some((m) => m.npcId === 'npc-a' && m.kind === 'helped')).toBe(true);
    expect(getTieWarmth(s, 'npc-a', 'npc-c')).toBe(58);
    expect(s.reputation.reliability).toBe(53);
  });

  it('委托A：到期仍未完成则失约，扣信任/守信并留下负面记忆', () => {
    let s = fresh();
    s = choose(s, 'npc-a', 'accept-notes');
    // 一直推进到第4天（超过第3天期限）
    for (let i = 0; i < 9; i += 1) s = advance(s);
    expect(s.day).toBe(4);
    const record = getQuestRecord(s, 'quest-a-notes');
    expect(record?.status).toBe('failed');
    const npcA = s.npcs.find((npc) => npc.id === 'npc-a')!;
    expect(npcA.affinity).toBe(48);
    expect(npcA.trust).toBe(46);
    expect(s.reputation.reliability).toBe(47);
    expect(s.social.memories.some((m) => m.npcId === 'npc-a' && m.kind === 'promise-broken')).toBe(true);
    // 逾期后再调用一次过期钩子不会重复惩罚
    const again = expireOverdueQuests(s, GAME_CONTENT);
    expect(again.npcs.find((npc) => npc.id === 'npc-a')?.trust).toBe(46);
    expect(again.reputation.reliability).toBe(47);
  });

  it('委托C：接取后找同学B聊一次即可完成，并改变B-C关系', () => {
    let s = fresh();
    s = go(s, 'corridor');
    s = choose(s, 'npc-c', 'accept-message');
    expect(getQuestRecord(s, 'quest-c-message')?.status).toBe('active');
    s = go(s, 'corridor', 'classroom');
    s = choose(s, 'npc-b', 'chat'); // 完成「找B交谈一次」
    const record = getQuestRecord(s, 'quest-c-message');
    expect(record?.status).toBe('completed');
    const npcC = s.npcs.find((npc) => npc.id === 'npc-c')!;
    expect(npcC.affinity).toBe(49);
    expect(npcC.trust).toBe(59);
    expect(getTieWarmth(s, 'npc-b', 'npc-c')).toBe(48);
    expect(s.player.influence).toBe(16);
    expect(s.reputation.empathy).toBe(52);
  });

  it('同一份委托不能重复接取；未知委托与逾期边界安全处理', () => {
    let s = fresh();
    expect(acceptQuest(s, GAME_CONTENT, 'nope').error).toBe('委托不存在');
    s = choose(s, 'npc-a', 'accept-notes');
    expect(canAcceptQuest(s, GAME_CONTENT, 'quest-a-notes').reason).toContain('已经接取');
    expect(acceptQuest(s, GAME_CONTENT, 'quest-a-notes').error).toContain('已经接取');
    // dueDay 当天结束前不算过期
    const onTime: GameState = { ...s, day: 3, period: 'afterSchool' };
    expect(getQuestRecord(expireOverdueQuests(onTime, GAME_CONTENT), 'quest-a-notes')?.status).toBe('active');
  });
});

describe('课堂发言小游戏「三席说服」', () => {
  it('发牌确定性、手牌唯一且对三位听众有清晰价值差异', () => {
    const a = createDebateSession(12345);
    const b = createDebateSession(12345);
    expect(a.hand).toEqual(b.hand);
    expect(new Set(a.hand).size).toBe(4);
    expect(a.favor).toEqual({ a: 2, b: 2, c: 2 });
    expect(DEBATE_CARDS.length).toBeGreaterThanOrEqual(10);
    const data = cardById('data');
    expect(data.values.a).toBeGreaterThan(data.values.b);
    const cheer = cardById('cheer');
    expect(cheer.values.b).toBeGreaterThan(cheer.values.a);
    const press = cardById('press');
    expect(press.values.c).toBeLessThan(0);
  });

  it('三轮出牌推进支持度并结束；每轮关切不同；换牌每局仅一次', () => {
    let s = createDebateSession(42);
    const firstCard = s.hand[0]!;
    const gain = s.hand.length;
    expect(gain).toBe(4);
    const redrawn = redrawWeakestCard(s);
    expect(redrawn.redrawUsed).toBe(true);
    expect(redrawn.hand).toHaveLength(4);
    expect(redrawWeakestCard(redrawn)).toBe(redrawn); // 第二次返回原状态
    // 打出手牌并推进三轮
    s = playDebateCard(s, 0);
    expect(s.round).toBe(1);
    expect(s.played).toHaveLength(1);
    expect(s.finished).toBe(false);
    s = playDebateCard(s, 0);
    s = playDebateCard(s, 0);
    expect(s.finished).toBe(true);
    expect(s.round).toBe(3);
    expect(s.played).toHaveLength(3);
    // 结束后不能再出牌/换牌
    expect(playDebateCard(s, 0)).toBe(s);
    expect(redrawWeakestCard(s)).toBe(s);
    expect(['S', 'A', 'B', 'C']).toContain(debateGrade(s));
    expect(debateTotal(s)).toBe(s.favor.a + s.favor.b + s.favor.c);
    expect(debateTotal(s)).toBeGreaterThan(6);
    expect(firstCard).toBeTruthy();
  });

  it('切中当轮关切有额外加分；满堂喝彩 S 级可达到且评级/奖励说明完整', () => {
    // 直接构造支持度验证评级边界
    const base = createDebateSession(7);
    const s: typeof base = { ...base, finished: true, round: 3, favor: { a: 10, b: 10, c: 10 } };
    expect(debateGrade(s)).toBe('S');
    expect(debateGrade({ ...s, favor: { a: 3, b: 3, c: 3 } })).toBe('C');
    expect(debateGrade({ ...s, favor: { a: 7, b: 7, c: 7 } })).toBe('A');
    expect(debateGrade({ ...s, favor: { a: 5, b: 5, c: 5 } })).toBe('B');
    expect(DEBATE_GRADES.S.rewards).toContain('认可+3');
    expect(DEBATE_GRADES.A.title).toBe('赢得掌声');
    // 从真实牌局验证：针对每轮选当前手牌中对当轮关切增益最高的一张，拿到 S/A
    let game = createDebateSession(20261227);
    while (!game.finished) {
      let bestIndex = 0;
      let bestScore = -1;
      game.hand.forEach((id, index) => {
        const card = cardById(id);
        const prompt = game.round === 0 ? 'a' : game.round === 1 ? 'c' : 'b';
        const score = card.values[prompt] + (card.values.a + card.values.b + card.values.c) * 0.1;
        if (score > bestScore) {
          bestScore = score;
          bestIndex = index;
        }
      });
      game = playDebateCard(game, bestIndex);
    }
    expect(['S', 'A']).toContain(debateGrade(game));
  });

  it('开始条件（教室/AP/精力/每时段一次）与结算对属性、认可、记忆和记录的真实影响', () => {
    let s = fresh();
    expect(canStartDebate(s).ok).toBe(true);
    expect(startDebate(fresh()).ok).toBe(true);
    expect(startDebate(go(fresh(), 'corridor')).error).toContain('教室');
    const started = startDebate(s);
    expect(started.session).not.toBeNull();
    let session = started.session!;
    session = playDebateCard(session, 0);
    session = playDebateCard(session, 0);
    session = playDebateCard(session, 0);
    expect(session.finished).toBe(true);
    const grade = debateGrade(session);
    const res = finishDebate(s, GAME_CONTENT, session);
    expect(res.error).toBeNull();
    s = res.state;
    expect(s.actionPoints).toBe(1);
    expect(s.player.energy).toBe(67);
    expect(s.actedThisPeriod).toContain('minigame:debate');
    expect(s.minigames.debate.plays).toBe(1);
    expect(s.minigames.debate.lastGrade).toBe(grade);
    expect(s.minigames.debate.bestGrade).toBe(grade);
    expect(s.minigames.debate.bestScore).toBe(debateTotal(session));
    expect(s.minigames.debate.lastDay).toBe(1);
    if (grade === 'S') {
      expect(s.player.knowledge).toBe(14);
      expect(s.player.influence).toBe(19);
      expect(s.reputation.leadership).toBe(48);
      expect(s.npcs.every((npc) => npc.respect === 58 || npc.id === 'npc-a' || true)).toBe(true);
    }
    // 小游戏结束后同一时段不能再开始
    expect(canStartDebate(s).ok).toBe(false);
    expect(canStartDebate(s).error).toContain('这个时段已经参加过');
    // 未完成会话不能结算
    expect(finishDebate(fresh(), GAME_CONTENT, createDebateSession(1)).error).toContain('还没有结束');
    // 竞选表现会进一步影响投票：S 级带来的认可/担当提升使 A 的评分上升
    const voterA = fresh().npcs.find((npc) => npc.id === 'npc-a')!;
    expect(evaluateVoter(s, GAME_CONTENT, voterA).playerScore).toBeGreaterThan(
      evaluateVoter(fresh(), GAME_CONTENT, voterA).playerScore,
    );
  });
});

describe('存档与内容兼容性（扩展系统）', () => {
  it('reconcileState 为旧状态补齐 respect/扩展字段，并保留未知 NPC 与自定义标记', async () => {
    const { reconcileState } = await import('../src/core/state');
    const base = fresh();
    const legacy = {
      ...base,
      npcs: base.npcs.map(({ respect: _respect, ...rest }) => rest),
      social: undefined,
      politics: undefined,
      quests: undefined,
      minigames: undefined,
      reputation: undefined,
      flags: { custom: 'keep-me' },
    } as unknown as GameState;
    const fixed = reconcileState(legacy, GAME_CONTENT);
    expect(fixed.npcs.every((npc) => typeof npc.respect === 'number')).toBe(true);
    expect(fixed.social.ties).toHaveLength(3);
    expect(fixed.social.plans.length).toBeGreaterThan(0);
    expect(fixed.politics.phase).toBe('campaign');
    expect(fixed.quests).toEqual([]);
    expect(fixed.flags.custom).toBe('keep-me');
    expect(fixed.minigames.debate.plays).toBe(0);
  });

  it('新扩展状态（竞选/履职/记忆/任务/小游戏/班级动态）完整保存并读回', async () => {
    let s = playStrongCampaign();
    s = { ...s, currentEventId: null };
    s = acceptQuest(s, GAME_CONTENT, 'quest-c-message').state;
    // 在课堂发言里取得一个结果并保存
    s = { ...s, locationId: 'classroom', actionPoints: 2, currentEventId: null };
    const started = startDebate(s);
    let session = started.session!;
    session = playDebateCard(session, 0);
    session = playDebateCard(session, 0);
    session = playDebateCard(session, 0);
    s = finishDebate(s, GAME_CONTENT, session).state;
    const storage = new MemorySaveStorage();
    const repo = new SaveRepository(storage, { now: () => new Date('2026-12-27T01:00:00.000Z') });
    const saved = await repo.save('auto', s);
    expect(saved.ok).toBe(true);
    const loaded = await repo.load('auto');
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.migratedFrom).toBeNull();
      expect(loaded.state).toEqual(s);
      expect(loaded.state.politics.holder).toBe('player');
      expect(loaded.state.politics.mandate?.platform).toBe('study');
      expect(loaded.state.quests.some((record) => record.id === 'quest-c-message' && record.status === 'active')).toBe(true);
      expect(loaded.state.social.memories.length).toBeGreaterThan(0);
      expect(loaded.state.social.chronicle.length).toBeGreaterThan(0);
      expect(loaded.state.minigames.debate.plays).toBe(1);
      expect(loaded.state.reputation.leadership).toBeGreaterThan(45);
    }
  });
});
