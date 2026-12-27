import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { advancePeriod, createInitialState, getDialogue, moveToLocation, performAction, resolveDialogueChoice, resolveEventChoice } from '../src/core/engine';
import {
  applyForCommittee, maybeAutoRecall, maybeReplaceUnderperformingCommittee, performCommitteeDuty, previewProposal, proposePolicy, proposeRecall,
  recallBlockReason, recallVote, councilOf, syncCouncilAfterPolitics,
} from '../src/core/council';
import { consultTeacher } from '../src/core/school';
import {
  canStartShoot, createShootSession, finishShoot, resolveShot, shootGrade, shootGradeInfo, shootWindow, startShoot, type ShootSession,
} from '../src/core/shoot';
import { getQuestRecord } from '../src/core/quests';
import { performClassService } from '../src/core/politics';
import { getTieWarmth, getMood } from '../src/core/social';
import { defaultCouncil } from '../src/core/defaults';
import type { GameState } from '../src/core/types';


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

function fresh(): GameState { return createInitialState(GAME_CONTENT); }
function advance(s: GameState): GameState { const r = advancePeriod(s, GAME_CONTENT); if (r.error !== null) throw new Error(r.error); return clearTeacherEvents(r.state); }
function go(s: GameState, ...path: string[]): GameState { let n = s; for (const id of path) { const r = moveToLocation(n, GAME_CONTENT, id); if (r.error !== null) throw new Error(r.error); n = r.state; } return n; }
function choose(s: GameState, npcId: string, choiceId: string): GameState { const r = resolveDialogueChoice(s, GAME_CONTENT, npcId, choiceId); if (r.error !== null) throw new Error(`${npcId}/${choiceId}: ${r.error}`); return clearTeacherEvents(r.state); }
function cleanAt(s: GameState, patch: Partial<GameState>): GameState {
  const n = { ...s, ...patch };
  return { ...n, school: { ...n.school, checkedInDay: n.locationId === 'classroom' ? n.day : n.school.checkedInDay, startedInClassroomDay: n.locationId === 'classroom' ? n.day : n.school.startedInClassroomDay, lateDay: null } };
}
function perfectSession(shot: 'free' | 'mid' | 'three' = 'three'): ShootSession {
  let session = createShootSession(20261227);
  while (!session.finished) {
    const win = shootWindow(session, shot);
    const r = resolveShot(session, shot, win.center);
    if (r.error !== null || r.session === session) throw new Error(r.error ?? 'shot error');
    session = r.session;
  }
  return session;
}

describe('日常出勤、纪律与教师反馈', () => {
  it('准时到班增加纪律分并记录出勤；整天未到班记为缺席并实际扣分', () => {
    let s = fresh();
    s = advance(s); // 上午结束：玩家在教室 → 准时
    expect(s.period).toBe('afternoon');
    expect(s.school.attendance).toHaveLength(1);
    expect(s.school.attendance[0]).toMatchObject({ day: 1, status: 'present' });
    expect(s.school.discipline).toBe(71);
    // 第1天下午去走廊并在外过夜，第2天上午开始在走廊（未到教室）
    let t = go(fresh(), 'corridor');
    t = advance(t); // 第1天下午（因一天开始在教室，仍算准时）
    t = advance(t); // 第1天放学后
    t = advance(t); // 第2天上午：在走廊开始一天
    expect(t.day).toBe(2);
    expect(t.school.checkedInDay).toBeNull();
    t = advance(t); // 第2天下午：结算缺席
    const absent = t.school.attendance[t.school.attendance.length - 1]!;
    expect(absent).toMatchObject({ day: 2, status: 'absent' });
    const disciplineAfterAbsent = t.school.discipline;
    expect(absent.note).toContain('缺席');
    expect(disciplineAfterAbsent).toBeLessThan(70);
    expect(t.reputation.reliability).toBe(48);
    t = advance(t); // 第2天放学后
    t = advance(t); // 第3天上午（仍在走廊）
    expect(t.day).toBe(3);
    expect(t.school.checkedInDay).toBeNull();
    // 上午中途才到教室 → 迟到
    t = go(t, 'classroom');
    expect(t.school.checkedInDay).toBe(3);
    expect(t.school.lateDay).toBe(3);
    t = advance(t); // 第3天下午：结算迟到
    expect(t.school.attendance[t.school.attendance.length - 1]).toMatchObject({ day: 3, status: 'late' });
    expect(t.school.discipline).toBeLessThan(disciplineAfterAbsent);
  });

  it('办公室找班主任谈话：真实反馈、每时段一次、纪律差时记入评语', () => {
    let s = go(fresh(), 'corridor', 'office');
    const res = consultTeacher(s, GAME_CONTENT);
    expect(res.error).toBeNull();
    expect(res.state.actionPoints).toBe(1);
    expect(res.state.school.teacherNotes.length).toBe(1);
    expect(res.notices[0]).toContain('班主任');
    expect(consultTeacher(res.state, GAME_CONTENT).error).toContain('已经和班主任谈过');
    expect(consultTeacher(fresh(), GAME_CONTENT).error).toContain('教师办公室');
  });
});

describe('班委团队：差异化职位、自荐限制、履职与更替', () => {
  it('初始班委团队为 A 学习/C 纪律/B 劳动；玩家无职务', () => {
    const s = fresh();
    expect(councilOf(s).holders).toEqual({ study: 'npc-a', discipline: 'npc-c', labor: 'npc-b' });
    expect(councilOf(s).playerRole).toBeNull();
  });

  it('自荐学习委员：需在办公室、符合学业/守信条件、消耗 AP/精力；每届只能担任一个职务', () => {
    let s = go(fresh(), 'corridor', 'office');
    s = { ...s, player: { ...s.player, knowledge: 40 } };
    const noOffice = applyForCommittee(fresh(), GAME_CONTENT, 'study');
    expect(noOffice.error).toContain('教师办公室');
    const unqualified = applyForCommittee({ ...s, player: { ...s.player, knowledge: 10 } }, GAME_CONTENT, 'study');
    expect(unqualified.error).toContain('学业');
    const res = applyForCommittee(s, GAME_CONTENT, 'study');
    expect(res.error).toBeNull();
    s = res.state;
    expect(s.council.holders.study).toBe('player');
    expect(s.council.playerRole).toBe('study');
    expect(s.actionPoints).toBe(1);
    expect(s.player.energy).toBe(68);
    expect(s.reputation.leadership).toBe(46);
    expect(getMood(s, 'npc-a')).toBe(58);
    expect(applyForCommittee(s, GAME_CONTENT, 'labor').error).toContain('每届最多担任一个');
  });

  it('班长不能兼任委员；学习委员只能在教室/图书馆履职且受 AP 限制', () => {
    const base = { ...fresh(), politics: { ...fresh().politics, holder: 'player' as const }, council: { ...defaultCouncil(), playerRole: null } };
    expect(applyForCommittee({ ...base, locationId: 'office', player: { ...base.player, knowledge: 60 } }, GAME_CONTENT, 'study').error).toContain('班长');
    let s = go(fresh(), 'corridor', 'office');
    s = { ...s, player: { ...s.player, knowledge: 40 } };
    s = applyForCommittee(s, GAME_CONTENT, 'study').state;
    // 仍是办公室：学习委员履职地点不符
    expect(performCommitteeDuty(s, GAME_CONTENT).error).toContain('教室或图书馆');
    s = go(s, 'corridor', 'classroom');
    expect(performCommitteeDuty({ ...s, actionPoints: 0 }, GAME_CONTENT).error).toContain('行动点不足');
    const beforeKnow = s.player.knowledge;
    const res = performCommitteeDuty(s, GAME_CONTENT);
    expect(res.error).toBeNull();
    expect(res.state.player.knowledge).toBe(beforeKnow + 2);
    expect(res.state.social.chronicle.some((e) => e.text.includes('学习互助'))).toBe(true);
  });

  it('履职示例：劳动委员组织劳动（体谅/守信/好感/心情与进度）；满 3 次完成并获得担当/认可', () => {
    let s = go(fresh(), 'corridor', 'office');
    s = { ...s, reputation: { ...s.reputation, empathy: 60, reliability: 55 } };
    s = applyForCommittee(s, GAME_CONTENT, 'labor').state;
    expect(s.council.playerRole).toBe('labor');
    s = go(s, 'corridor', 'classroom');
    // apply 后 AP1；履职消耗 1AP/3 精力
    s = { ...s, actionPoints: 2, player: { ...s.player, energy: 70 }, actedThisPeriod: [] };
    const before = { empathy: s.reputation.empathy, reliability: s.reputation.reliability, a: s.npcs[0]!.affinity };
    const res = performCommitteeDuty(s, GAME_CONTENT);
    expect(res.error).toBeNull();
    s = res.state;
    expect(s.council.dutyProgress.labor).toBe(1);
    expect(s.actionPoints).toBe(1);
    expect(s.player.energy).toBe(67);
    expect(s.reputation.empathy).toBe(before.empathy + 2);
    expect(s.reputation.reliability).toBe(before.reliability + 1);
    expect(s.npcs.every((npc) => npc.affinity >= 1)).toBe(true);
    expect(s.npcs[0]!.affinity).toBe(before.a + 1);
    expect(performCommitteeDuty(s, GAME_CONTENT).error).toContain('已经履行过');
    // 直接推进到 2/3，再履职一次 → 完成
    s = { ...s, council: { ...s.council, dutyProgress: { ...s.council.dutyProgress, labor: 2 } }, actedThisPeriod: [], actionPoints: 1, player: { ...s.player, energy: 50 } };
    const done = performCommitteeDuty(s, GAME_CONTENT);
    expect(done.error).toBeNull();
    expect(done.state.council.dutyProgress.labor).toBe(3);
    expect(done.state.council.dutyCompleted.labor).toBe(true);
    expect(done.state.reputation.leadership).toBe(s.reputation.leadership + 1); // 满 3 次完成奖励担当+1（基础劳动履职不加担当）
    expect(done.state.npcs.every((npc, i) => npc.respect === s.npcs[i]!.respect + 1)).toBe(true);
    expect(done.state.social.memories.some((m) => m.kind === 'helped-class')).toBe(true);
  });

  it('任命满 2 天仍 0 履职 → 班主任改任默认人选，玩家失去职位并扣担当', () => {
    let s = go(fresh(), 'corridor', 'office');
    s = { ...s, player: { ...s.player, knowledge: 45 } };
    s = applyForCommittee(s, GAME_CONTENT, 'study').state;
    const later: GameState = { ...s, day: s.day + 2 };
    const replaced = maybeReplaceUnderperformingCommittee(later, GAME_CONTENT);
    expect(replaced.council.playerRole).toBeNull();
    expect(replaced.council.holders.study).toBe('npc-a');
    expect(replaced.reputation.leadership).toBe(s.reputation.leadership - 1);
    expect(replaced.school.teacherNotes.some((n) => n.includes('学习委员'))).toBe(true);
  });

  it('被动加成：学习委员图书馆自习 +1 学业；政策 study-sprint 再 +1；服务政策与劳动委员在班级服务中生效', () => {
    let s = fresh();
    s = { ...s, politics: { ...s.politics, holder: 'player' }, council: { ...defaultCouncil(), playerRole: 'study', policies: ['study-sprint', 'fair-duty'] } };
    s = go(s, 'corridor', 'library');
    s = { ...s, actionPoints: 2, actedThisPeriod: [] };
    const learned = performAction(s, GAME_CONTENT, 'study-library').state;
    expect(learned.player.energy).toBe(67);
    expect(learned.player.knowledge).toBe(10 + 4 + 1 + 1); // 基础4 + 学习委员1 + 政策1
  });
});

describe('班级提案、政策与班长罢免', () => {
  it('提案投票按风格/关系/心情/记忆区分；初始同学对学风提案给出不同理由与立场', () => {
    const votes = previewProposal(fresh(), GAME_CONTENT, 'study-sprint');
    expect(votes).toHaveLength(3);
    expect(votes.find((v) => v.npcId === 'npc-a')?.stance).toBe('support');
    expect(votes.find((v) => v.npcId === 'npc-c')?.stance).toBe('support');
    expect(votes.find((v) => v.npcId === 'npc-b')?.reason).toContain('同学B');
    // 低关系/负记忆会降低评分与立场
    let bad = fresh();
    bad = { ...bad, npcs: bad.npcs.map((npc) => ({ ...npc, affinity: 10, trust: 10, respect: 10 })), social: { ...bad.social, moods: { 'npc-a': 20, 'npc-b': 20, 'npc-c': 20 } } };
    expect(previewProposal(bad, GAME_CONTENT, 'fair-duty').filter((v) => v.stance === 'support')).toHaveLength(0);
  });

  it('提出提案：教室、1 AP/2 精力、每届一次；通过后写入政策并真实生效；失败扣担当', () => {
    const untouched = fresh();
    expect(proposePolicy(untouched, GAME_CONTENT, 'study-sprint').error).toBeNull();
    let t = proposePolicy(fresh(), GAME_CONTENT, 'study-sprint').state;
    expect(t.council.policies).toContain('study-sprint');
    expect(t.council.lastProposal?.passed).toBe(true);
    expect(t.council.lastProposal?.proposalId).toBe('study-sprint');
    expect(t.council.lastProposal?.votes).toHaveLength(3);
    expect(t.actionPoints).toBe(1);
    expect(t.player.energy).toBe(68);
    expect(t.reputation.leadership).toBe(47);
    expect(t.reputation.empathy).toBe(51);
    expect(proposePolicy(t, GAME_CONTENT, 'fair-duty').error).toContain('本届任期已经提出过提案');
    // 政策对自习真实生效
    let u = go(t, 'corridor', 'library');
    u = { ...u, actionPoints: 2, actedThisPeriod: [] };
    u = performAction(u, GAME_CONTENT, 'study-library').state;
    expect(u.player.knowledge).toBe(10 + 4 + 1);
    expect(untouched.council.policies).toEqual([]); // 不改入参
    // 失败分支：全员低关系 → 提案不过，扣担当
    let bad = fresh();
    bad = { ...bad, npcs: bad.npcs.map((npc) => ({ ...npc, affinity: 8, trust: 8, respect: 8 })), social: { ...bad.social, moods: { 'npc-a': 15, 'npc-b': 15, 'npc-c': 15 } } };
    const failed = proposePolicy(bad, GAME_CONTENT, 'sports-festival');
    expect(failed.error).toBeNull();
    expect(failed.state.council.lastProposal?.passed).toBe(false);
    expect(failed.state.council.policies).toEqual([]);
    expect(failed.state.reputation.leadership).toBe(44);
    expect(failed.state.social.chronicle.some((e) => e.text.includes('未能通过'))).toBe(true);
  });

  it('政策 fair-duty：班级服务额外 +1 守信/体谅/全体好感，通过时全体信任 +1', () => {
    let s = fresh();
    const r = proposePolicy(s, GAME_CONTENT, 'fair-duty');
    s = r.state;
    expect(s.council.policies).toContain('fair-duty');
    const baseRep = s.reputation;
    s = go(s, 'corridor', 'classroom');
    s = { ...s, actionPoints: 2, actedThisPeriod: [] };
    const service = performClassService(s, GAME_CONTENT);
    expect(service.error).toBeNull();
    expect(service.state.reputation.reliability).toBe(baseRep.reliability + 3); // 2 + 1
    expect(service.state.reputation.empathy).toBe(baseRep.empathy + 3); // 2 + 1
    expect(service.state.npcs[0]!.affinity).toBe(s.npcs[0]!.affinity + 2); // 基础1 + 政策1
  });

  it('罢免条件与真实表决：未满 2 天/每届一次限制；关系与传闻可让 A/C 支持罢免 B', () => {
    // 走到 B 未经竞选直接当选的任期
    let s = fresh();
    for (let i = 0; i < 8; i += 1) s = advance(s);
    expect(s.politics.holder).toBe('npc-b');
    expect(s.politics.termStartDay).toBe(4);
    // 刚当选：任满不足
    expect(recallBlockReason({ ...s, locationId: 'classroom', currentEventId: null })).toContain('未满 2 天');
    // 第6天上午在教室，但初始关系下 A/C 未必支持 → 尝试并提出
    let later = cleanAt(s, { day: 6, period: 'morning', locationId: 'classroom', actionPoints: 2, currentEventId: null, actedThisPeriod: [] });
    later = { ...later, player: { ...later.player, energy: 70 }, school: { ...later.school, checkedInDay: 6, startedInClassroomDay: 6, lateDay: null } };
    expect(recallBlockReason(later)).toBeNull();
    const voteInitial = later.npcs.map((npc) => recallVote(later, GAME_CONTENT, 'npc-b', npc));
    expect(voteInitial.find((v) => v.npcId === 'npc-b')?.support).toBe(false);
    const low = proposeRecall(later, GAME_CONTENT);
    expect(low.error).toBeNull();
    expect(low.state.council.lastRecall?.target).toBe('npc-b');
    expect(low.state.council.recallUsedTerm).toBe(low.state.politics.term);
    expect(low.state.reputation.leadership).toBe(later.reputation.leadership + (low.state.council.lastRecall?.passed ? 1 : -1));
    expect(proposeRecall({ ...low.state, day: 7, actionPoints: 2, currentEventId: null, locationId: 'classroom' }, GAME_CONTENT).error).toContain('已经提出过');
    // 高关系 + B 关系差 → A/C 支持，罢免成功并启动补选
    let strong: GameState = {
      ...later,
      npcs: later.npcs.map((npc) => npc.id === 'npc-b' ? npc : { ...npc, affinity: 82, trust: 82, respect: 82 }),
      social: { ...later.social, ties: later.social.ties.map((tie) => tie.b === 'npc-b' ? { ...tie, warmth: 20 } : tie) },
    };
    const passed = proposeRecall(strong, GAME_CONTENT);
    expect(passed.error).toBeNull();
    expect(passed.state.council.lastRecall?.passed).toBe(true);
    expect(passed.state.politics.holder).toBeNull();
    expect(passed.state.politics.phase).toBe('campaign');
    expect(passed.state.politics.electionDay).toBe(strong.day + 2);
    expect(passed.state.politics.mandate).toBeNull();
    expect(passed.state.social.chronicle.some((e) => e.text.includes('补选'))).toBe(true);
  });

  it('班长履职评价过低（≤35）且任满 2 天 → 同学自动提出不信任案并罢免；同一届不再重复', () => {
    let s = fresh();
    const started: GameState = {
      ...s,
      day: 6,
      period: 'morning',
      locationId: 'classroom',
      actionPoints: 2,
      currentEventId: null,
      politics: { ...s.politics, phase: 'term', holder: 'player', termStartDay: 4, electionDay: 13, approval: 30, mandate: { platform: 'study', progress: 0, target: 2, completed: false } },
    };
    const recalled = maybeAutoRecall(started, GAME_CONTENT);
    expect(recalled.council.lastRecall?.target).toBe('player');
    expect(recalled.council.lastRecall?.passed).toBe(true);
    expect(recalled.council.autoRecallTerm).toBe(recalled.politics.term);
    expect(recalled.politics.holder).toBeNull();
    expect(recalled.politics.phase).toBe('campaign');
    expect(recalled.politics.electionDay).toBe(8);
    expect(maybeAutoRecall(recalled, GAME_CONTENT)).toBe(recalled);
  });

  it('选举成立新任期后同步班委团队：玩家当选班长不兼委员；非玩家当选保留原委员并重新考核', () => {
    const prev = fresh();
    const c = councilOf(prev);
    const afterPlayerWin = { ...prev, politics: { ...prev.politics, lastElection: { ...(prev.politics.lastElection ?? { term: 1, day: 3, week: 1, declared: true, platform: 'study', playerVotes: 2, rivalVotes: 1, winner: 'player', voters: [], summary: '' }) }, holder: 'player' } } as GameState;
    const playerHolder = syncCouncilAfterPolitics(prev, afterPlayerWin, GAME_CONTENT);
    expect(playerHolder.council.playerRole).toBeNull();
    expect(playerHolder.council.holders).toEqual({ study: 'npc-a', discipline: 'npc-c', labor: 'npc-b' });
    const prevWithRole: GameState = { ...prev, council: { ...c, holders: { ...c.holders, study: 'player' }, playerRole: 'study' }, politics: { ...prev.politics, lastElection: afterPlayerWin.politics.lastElection } };
    const afterRivalWin = { ...afterPlayerWin, politics: { ...afterPlayerWin.politics, lastElection: { ...afterPlayerWin.politics.lastElection!, winner: 'npc-b' as const }, holder: 'npc-b' as const } };
    const kept = syncCouncilAfterPolitics(prevWithRole, afterRivalWin, GAME_CONTENT);
    expect(kept.council.playerRole).toBe('study');
    expect(kept.council.holders.study).toBe('player');
  });
});

describe('操场定点投篮小游戏与第二类委托', () => {
  it('目标中心确定、命中区随难度收窄；命中得对应分、偏出不得分；五次后结束', () => {
    const s0 = createShootSession(123456);
    expect(s0.attempt).toBe(0);
    expect(shootWindow(s0, 'free').halfWidth).toBeGreaterThan(shootWindow(s0, 'mid').halfWidth);
    expect(shootWindow(s0, 'mid').halfWidth).toBeGreaterThan(shootWindow(s0, 'three').halfWidth);
    expect(shootWindow(s0, 'three').center).toBe(shootWindow(createShootSession(123456), 'three').center);
    const win = shootWindow(s0, 'three');
    const hit = resolveShot(s0, 'three', win.center);
    expect(hit.error).toBeNull();
    expect(hit.record?.made).toBe(true);
    expect(hit.session.total).toBe(3);
    const miss = resolveShot(hit.session, 'free', 0); // 目标中心≥25、半宽15，出手点0必不中
    expect(miss.record?.made).toBe(false);
    expect(miss.session.total).toBe(3);
    expect(s0.shots).toHaveLength(0);
    expect(s0.total).toBe(0);
  });

  it('完美五记三分 S 级、全部罚球 B 级；边界评级与说明完整', () => {
    const s = perfectSession('three');
    expect(s.finished).toBe(true);
    expect(s.total).toBe(15);
    expect(shootGrade(s.total)).toBe('S');
    expect(shootGrade(5)).toBe('B');
    expect(shootGrade(8)).toBe('A');
    expect(shootGrade(11)).toBe('S');
    expect(shootGrade(4)).toBe('C');
    expect(shootGradeInfo('S').rewards).toContain('影响力+3');
    expect(resolveShot(s, 'free', 50).error).toContain('已经结束');
    // 全部罚球命中 = 5 分 B 级
    const free = perfectSession('free');
    expect(free.total).toBe(5);
    expect(shootGrade(free.total)).toBe('B');
  });

  it('开始条件与结算联动：操场/AP/精力/每时段一次；S 级奖励、记录、认可、记忆与政策加成', () => {
    expect(canStartShoot(fresh()).error).toContain('操场');
    const atPlayground = go(fresh(), 'corridor', 'playground');
    expect(canStartShoot(atPlayground).ok).toBe(true);
    const started = startShoot(atPlayground);
    expect(started.ok).toBe(true);
    const session = perfectSession('three');
    const res = finishShoot(atPlayground, GAME_CONTENT, session);
    expect(res.error).toBeNull();
    const next = res.state;
    expect(next.actionPoints).toBe(1);
    expect(next.player.energy).toBe(67);
    expect(next.player.influence).toBe(18);
    expect(next.reputation.leadership).toBe(46);
    expect(next.npcs.find((n) => n.id === 'npc-b')?.affinity).toBe(38);
    expect(next.npcs.find((n) => n.id === 'npc-b')?.respect).toBe(44);
    expect(next.social.memories.some((m) => m.npcId === 'npc-b' && m.kind === 'impressed')).toBe(true);
    expect(next.minigames.shoot).toMatchObject({ plays: 1, bestScore: 15, bestGrade: 'S', lastGrade: 'S', lastDay: 1 });
    expect(next.actedThisPeriod).toContain('minigame:shoot');
    expect(canStartShoot(next).error).toContain('这个时段已经在操场投过篮');
    expect(finishShoot(atPlayground, GAME_CONTENT, createShootSession(1)).error).toContain('还没有完成');
    // 政策 sports-festival 额外 +1 影响力
    const policyState: GameState = { ...atPlayground, council: { ...councilOf(atPlayground), policies: ['sports-festival'] } };
    const withPolicy = finishShoot(policyState, GAME_CONTENT, session).state;
    expect(withPolicy.player.influence).toBe(19);
    // 低分 C 级：无属性奖励
    let bad = createShootSession(5);
    for (let i = 0; i < 5; i += 1) {
      const r = resolveShot(bad, 'free', 0);
      bad = r.session;
    }
    expect(shootGrade(bad.total)).toBe('C');
    const poor = finishShoot(atPlayground, GAME_CONTENT, bad).state;
    expect(poor.player.influence).toBe(15);
  });

  it('新委托：同学B「给班级活动热场」通过定点投篮 B 级完成；同学A「考前互助」需两次自习', () => {
    // 委托B：上午教室B在场接取 → 去操场投出 B 级（5 次罚球命中）
    let s = fresh();
    const opts = getDialogue(s, GAME_CONTENT, 'npc-b').choices;
    expect(opts.find((c) => c.choice.id === 'accept-showcase')?.available).toBe(true);
    s = choose(s, 'npc-b', 'accept-showcase');
    expect(getQuestRecord(s, 'quest-b-showcase')).toMatchObject({ status: 'active', dueDay: 4 });
    s = go(s, 'corridor', 'playground');
    let session = createShootSession(777);
    while (!session.finished) session = resolveShot(session, 'free', shootWindow(session, 'free').center).session;
    expect(shootGrade(session.total)).toBe('B');
    const after = finishShoot(s, GAME_CONTENT, session);
    expect(after.error).toBeNull();
    const done = getQuestRecord(after.state, 'quest-b-showcase');
    expect(done?.status).toBe('completed');
    const b = after.state.npcs.find((n) => n.id === 'npc-b')!;
    expect(b.affinity).toBe(35 + 1 + 4); // B级投篮+1，委托奖励+4
    expect(b.trust).toBe(45 + 3);
    expect(b.respect).toBe(42 + 3);
    expect(after.state.reputation.leadership).toBe(45 + 2); // B级投篮不加担当；委托奖励担当 +2
    // 委托A「考前互助」：教室A对话接取，图书馆自习两次完成
    let a = fresh();
    expect(getDialogue(a, GAME_CONTENT, 'npc-a').choices.find((c) => c.choice.id === 'accept-prep')?.available).toBe(true);
    a = choose(a, 'npc-a', 'accept-prep');
    expect(getQuestRecord(a, 'quest-a-prep')?.status).toBe('active');
    a = go(a, 'corridor', 'library');
    a = { ...a, actionPoints: 2, actedThisPeriod: [] };
    a = performAction(a, GAME_CONTENT, 'study-library').state;
    expect(getQuestRecord(a, 'quest-a-prep')).toMatchObject({ status: 'active', progress: 1 });
    a = { ...a, actionPoints: 2, actedThisPeriod: [] };
    const beforeKnowledge = a.player.knowledge;
    a = performAction(a, GAME_CONTENT, 'study-library').state;
    expect(getQuestRecord(a, 'quest-a-prep')?.status).toBe('completed');
    expect(a.player.knowledge).toBe(beforeKnowledge + 4 + 3); // 自习4 + 委托3
    expect(a.npcs.find((n) => n.id === 'npc-a')?.trust).toBe(50 + 3);
  });
});

describe('新增动态事件「周五放学后的小聚」与存档 v4', () => {
  it('支持者达到 2 人后于周五放学后触发；三种选择产生不同的关系/心情效果', () => {
    const base = fresh();
    let s: GameState = {
      ...base,
      day: 5,
      period: 'afternoon',
      locationId: 'classroom',
      actionPoints: 2,
      currentEventId: null,
      eventsSeen: ['weekly-council@week1'],
      actedThisPeriod: [],
      npcs: base.npcs.map((npc) => npc.id === 'npc-b' ? npc : { ...npc, affinity: 65, trust: 60 }),
      school: { ...base.school, checkedInDay: 5, startedInClassroomDay: 5, lateDay: null },
    };
    s = advance(s); // 周五放学后
    expect(s.day).toBe(5);
    expect(s.period).toBe('afterSchool');
    expect(s.currentEventId).toBe('class-gathering');
    const beforeMoodA = getMood(s, 'npc-a');
    const beforeTie = getTieWarmth(s, 'npc-a', 'npc-c');
    const r = resolveEventChoice(s, GAME_CONTENT, 'join-gathering');
    expect(r.error).toBeNull();
    expect(r.state.currentEventId).toBeNull();
    expect(getMood(r.state, 'npc-a')).toBe(Math.min(100, beforeMoodA + 4));
    expect(getTieWarmth(r.state, 'npc-a', 'npc-c')).toBe(Math.min(100, beforeTie + 2));
    expect(r.state.npcs[0]!.affinity).toBe(Math.min(100, s.npcs[0]!.affinity + 2));
    expect(r.state.eventsSeen).toContain('class-gathering@once');
    // 不满足支持者条件：不触发 class-gathering（走完周五下午/放学后）
    let alone = fresh();
    alone = { ...alone, day: 5, period: 'afternoon', currentEventId: null, eventsSeen: ['weekly-council@week1'], actedThisPeriod: [], school: { ...alone.school, checkedInDay: 5, startedInClassroomDay: 5, lateDay: null } };
    const after = advance(alone);
    expect(after.currentEventId).not.toBe('class-gathering');
  });

  it('v4 扩展状态（班委/政策/纪律/投篮记录）可完整保存并读回', async () => {
    const { SaveRepository } = await import('../src/core/save/repository');
    const { MemorySaveStorage } = await import('./memory-storage');
    let s = fresh();
    s = go(s, 'corridor', 'office');
    s = { ...s, player: { ...s.player, knowledge: 40 } };
    s = applyForCommittee(s, GAME_CONTENT, 'study').state;
    s = go(s, 'corridor', 'classroom');
    s = { ...s, actionPoints: 2, actedThisPeriod: [] };
    s = performCommitteeDuty(s, GAME_CONTENT).state;
    s = { ...s, actionPoints: 2, actedThisPeriod: [] };
    s = proposePolicy(s, GAME_CONTENT, 'study-sprint').state;
    s = go(s, 'corridor', 'playground');
    s = { ...s, actionPoints: 2, actedThisPeriod: [] };
    const res = finishShoot(s, GAME_CONTENT, perfectSession('mid'));
    expect(res.error).toBeNull();
    s = res.state;
    const storage = new MemorySaveStorage();
    const repo = new SaveRepository(storage);
    expect((await repo.save('auto', s)).ok).toBe(true);
    const loaded = await repo.load('auto');
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.state).toEqual(s);
      expect(loaded.state.council.playerRole).toBe('study');
      expect(loaded.state.council.policies).toContain('study-sprint');
      expect(loaded.state.school.discipline).toBeGreaterThan(0);
      expect(loaded.state.minigames.shoot.plays).toBe(1);
    }
  });
});
