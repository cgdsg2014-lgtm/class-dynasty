/**
 * 抽屉「班级」面板下半部分：班委团队、委员自荐与履职、班级提案/政策、班长罢免、出勤纪律与教师反馈、投篮入口。
 */
import {
  COMMITTEE_ROLES,
  PROPOSAL_ORDER,
  PROPOSALS,
  ROLE_INFO,
  applyForCommittee,
  councilOf,
  previewProposal,
  proposalBlockReason,
  recallBlockReason,
  recallVote,
  servedDays,
  type CouncilResult,
  type RoleInfo,
} from '../core/council';
import { consultTeacher, attendanceSummary } from '../core/school';
import { canStartShoot } from '../core/shoot';
import type { CommitteeRole, GameContent, GameState, ProposalId } from '../core/types';
import { button, el } from './dom';

export interface CouncilViewHandlers {
  onApplyRole(role: CommitteeRole): void;
  onDuty(): void;
  onProposal(id: ProposalId, compromised?: boolean): void;
  onRecall(): void;
  onConsultTeacher(): void;
  onOpenShoot(): void;
}

function section(title: string, children: Array<Node | string>, className = ''): HTMLElement {
  return el('section', { className: `class-section ${className}`.trim() }, [el('h3', { className: 'sub-title', text: title }), ...children]);
}

/** 次要/低频区块折叠，减少班级面板的视觉长度；summary 可键盘聚焦。 */
function foldSection(title: string, children: Array<Node | string>, open = false): HTMLElement {
  return el('details', {
    className: 'class-section class-fold',
    attrs: open ? { open: '' } : {},
  }, [
    el('summary', { className: 'sub-title fold-summary', text: title }),
    ...children,
  ]);
}

function roleName(state: GameState, id: string | null): string {
  if (id === null) return '空缺';
  if (id === 'player') return '玩家（你）';
  return state.npcs.find((npc) => npc.id === id)?.name ?? id;
}

export function renderCouncilView(
  container: HTMLElement,
  state: GameState,
  content: GameContent,
  handlers: CouncilViewHandlers,
): void {
  const c = councilOf(state);
  const nodes: Array<Node | string> = [];

  // ---------------- 班委团队 ----------------
  const roster = el('div', { className: 'roster-grid' });
  const monitorName = state.politics.holder === 'player' ? '玩家（你）' : roleName(state, state.politics.holder);
  roster.append(
    el('div', { className: `roster-card${state.politics.holder === 'player' ? ' is-player' : ''}` }, [
      el('strong', { text: '班长（竞选产生）' }),
      el('span', { className: 'pill pill-gold', text: monitorName }),
    ]),
  );
  for (const role of COMMITTEE_ROLES) {
    const info = ROLE_INFO[role];
    roster.append(
      el('div', { className: `roster-card${c.holders[role] === 'player' ? ' is-player' : ''}`, dataset: { role } }, [
        el('strong', { text: info.name }),
        el('span', { className: 'pill pill-gold', text: roleName(state, c.holders[role]) }),
      ]),
    );
  }
  const dutyTarget = c.dutyTarget;
  const roleTexts: Array<Node | string> = [roster];
  if (c.playerRole !== null) {
    const info = ROLE_INFO[c.playerRole];
    const progress = c.dutyProgress[c.playerRole] ?? 0;
    const progressNode = el('p', { className: 'hint-line', text: `你正在担任${info.name} · 履职进度 ${progress}/${dutyTarget}${c.dutyCompleted[c.playerRole] ? ' · 已完成本届职责' : ''}` });
    const dutyBtn = button(`履行职责：${info.dutyLabel}（${info.locations.map((id) => content.locations[id]?.name ?? id).join('/')} · 1 AP）`, { className: 'choice-btn', dataset: { action: 'committee-duty' } });
    dutyBtn.addEventListener('click', () => handlers.onDuty());
    roleTexts.push(progressNode, el('p', { className: 'hint-line', text: info.dutyText }), el('div', { className: 'button-row' }, [dutyBtn]));
  } else if (state.politics.holder === 'player') {
    roleTexts.push(el('p', { className: 'hint-line', text: '你正在担任班长：每届只能担任一个职务，不兼任委员。请专心上好课并完成班长履职。' }));
  } else {
    roleTexts.push(el('p', { className: 'hint-line', text: '你目前没有班委职务。每届最多担任一个委员职务；到教师办公室向班主任自荐，符合条件即可受聘。' }));
  }
  roleTexts.push(el('p', { className: 'hint-line', text: '委员职责（每届 3 次）：学习委员在教室/图书馆组织学习互助；纪律委员在教室/走廊巡视维持纪律；劳动委员在教室/走廊安排值日劳动。任命满 2 天仍 0 履职会被班主任改任。' }));
  nodes.push(section('班委团队与履职', roleTexts));

  // ---------------- 自荐委员 ----------------
  if (c.playerRole === null && state.politics.holder !== 'player') {
    const cards = el('div', { className: 'roster-grid' });
    for (const role of COMMITTEE_ROLES) {
      const info: RoleInfo = ROLE_INFO[role];
      const dry: CouncilResult = applyForCommittee(state, content, role);
      const applyBtn = button(`自荐 · ${info.name}`, { className: 'choice-btn', dataset: { role } });
      applyBtn.disabled = dry.error !== null;
      applyBtn.title = dry.error ?? '消耗 1 AP / 2 精力；每届只能担任一个委员职务';
      applyBtn.addEventListener('click', () => handlers.onApplyRole(role));
      cards.append(
        el('div', { className: 'platform-card' }, [
          el('div', { className: 'platform-head' }, [el('strong', { text: info.name }), el('span', { className: 'platform-target', text: info.requirement })]),
          el('p', { className: 'platform-desc', text: info.effectText }),
          applyBtn,
          ...(dry.error !== null ? [el('p', { className: 'reason', text: dry.error })] : []),
        ]),
      );
    }
    nodes.push(foldSection('自荐委员（教师办公室）', [cards]));
  }

  // ---------------- 班级提案与政策 ----------------
  const proposalNodes: Array<Node | string> = [];
  if (c.policies.length > 0) {
    proposalNodes.push(el('p', { className: 'hint-line pill-line' }, [
      el('strong', { text: '已生效政策：' }),
      ...c.policies.map((id) => el('span', { className: 'pill pill-gold', text: `${PROPOSALS[id].title}${c.compromisedPolicies?.includes(id) ? '（折中版）' : ''}` })),
    ]));
  }
  const proposalCards = el('div', { className: 'platform-cards' });
  for (const id of PROPOSAL_ORDER) {
    const info = PROPOSALS[id];
    const votes = previewProposal(state, content, id);
    const support = votes.filter((v) => v.stance === 'support').map((v) => v.npcName);
    const oppose = votes.filter((v) => v.stance === 'oppose').map((v) => v.npcName);
    const neutral = votes.filter((v) => v.stance === 'neutral').map((v) => v.npcName);
    const reason = proposalBlockReason(state, id);
    const compromiseVotes = previewProposal(state, content, id, true);
    const cSupport = compromiseVotes.filter((v) => v.stance === 'support').map((v) => v.npcName);
    const cOppose = compromiseVotes.filter((v) => v.stance === 'oppose').map((v) => v.npcName);
    const cNeutral = compromiseVotes.filter((v) => v.stance === 'neutral').map((v) => v.npcName);
    const btn = button(`提出原方案：${info.title}（教室 · 1 AP）`, { className: 'choice-btn', dataset: { proposalId: id, proposalMode: 'original' } });
    btn.disabled = reason !== null;
    btn.title = reason ?? '向全班提出原方案，由三位同学投票；2 票及以上通过';
    btn.addEventListener('click', () => handlers.onProposal(id, false));
    const voteTags = el('div', { className: 'tie-row' }, [
      el('span', { className: 'pill', text: `支持：${support.join('、') || '无'}` }),
      el('span', { className: 'pill', text: `反对：${oppose.join('、') || '无'}` }),
      el('span', { className: 'pill', text: `观望：${neutral.join('、') || '无'}` }),
    ]);
    proposalCards.append(
      el('div', { className: 'platform-card', dataset: { proposalId: id } }, [
        el('div', { className: 'platform-head' }, [el('strong', { text: info.title }), el('span', { className: 'platform-target', text: '需 2/3 支持' })]),
        el('p', { className: 'platform-slogan', text: info.description }),
        el('p', { className: 'platform-desc', text: info.effectText }),
        voteTags,
        btn,
        ...(reason !== null && !c.policies.includes(id) ? [el('p', { className: 'reason', text: reason })] : []),
        el('details', { className: 'proposal-compromise' }, [
          el('summary', { text: '调整条款 / 折中版（效果减弱，换取支持）' }),
          el('p', { className: 'platform-slogan', text: info.compromiseDescription }),
          el('p', { className: 'platform-desc', text: info.compromiseEffectText }),
          el('div', { className: 'tie-row' }, [
            el('span', { className: 'pill', text: `折中支持：${cSupport.join('、') || '无'}` }),
            el('span', { className: 'pill', text: `折中反对：${cOppose.join('、') || '无'}` }),
            el('span', { className: 'pill', text: `折中观望：${cNeutral.join('、') || '无'}` }),
          ]),
          (() => {
            const compromiseBtn = button(`提出折中版：${info.compromiseTitle}（教室 · 1 AP）`, { className: 'choice-btn', dataset: { proposalId: id, proposalMode: 'compromise' } });
            compromiseBtn.disabled = reason !== null;
            compromiseBtn.title = reason ?? '调整条款后提出；效果减弱，但更容易争取支持';
            compromiseBtn.addEventListener('click', () => handlers.onProposal(id, true));
            return compromiseBtn;
          })(),
          ...(reason !== null && !c.policies.includes(id) ? [el('p', { className: 'reason', text: reason })] : []),
        ]),
      ]),
    );
  }
  proposalNodes.push(proposalCards, el('p', { className: 'hint-line', text: '规则：每届任期只能提出一次提案；2 位及以上同学支持即通过，通过后生效；原方案效果完整，折中版效果减弱但更容易争取到支持；失败会消耗担当与精力。同学按各自风格、与你的关系、记忆和心情独立判断。' }));
  if (c.lastProposal !== null) {
    proposalNodes.push(el('div', { className: 'campaign-status' }, [
      el('p', { className: 'election-summary', text: c.lastProposal.summary }),
      ...c.lastProposal.votes.map((v) => el('p', { className: 'election-voter-line', text: `• ${v.reason}` })),
    ]));
  }
  nodes.push(section('班级提案与治理', proposalNodes));

  // ---------------- 班长罢免 ----------------
  const recallNodes: Array<Node | string> = [];
  if (state.politics.holder === 'npc-b') {
    const votes = state.npcs.map((npc) => recallVote(state, content, 'npc-b', npc));
    const block = recallBlockReason(state);
    const btn = button('提出不信任案（教室 · 1 AP · 每届一次）', { className: 'choice-btn risk-btn', dataset: { action: 'propose-recall' } });
    btn.disabled = block !== null;
    btn.title = block ?? '任满 2 天后可提出；至少 2 位同学支持才能罢免班长B，通过后 2 天内补选';
    btn.addEventListener('click', () => handlers.onRecall());
    recallNodes.push(
      el('p', { className: 'hint-line', text: `现任班长：同学B（已任职 ${servedDays(state)} 天）。只有任满 2 天后才能提出不信任案；若通过，B 被罢免并在 ${state.day + 2} 天后补选。` }),
      el('div', { className: 'button-row' }, [btn]),
      ...(block !== null ? [el('p', { className: 'reason', text: block })] : []),
      ...votes.map((v) => el('p', { className: 'election-voter-line', text: `• ${v.voterName}：${v.reason}` })),
    );
  } else if (state.politics.holder === 'player') {
    recallNodes.push(el('p', { className: 'hint-line', text: `你是现任班长（已任职 ${servedDays(state)} 天，履职评价 ${state.politics.approval}/100）。任满 2 天后若评价 ≤ 35，同学们会自发提出不信任案（每届最多一次）；请按时出勤、兑现纲领、维护关系。` }));
  } else {
    recallNodes.push(el('p', { className: 'hint-line', text: '当前没有班长；补选或改选期间不能提出不信任案。' }));
  }
  if (c.lastRecall !== null) {
    recallNodes.push(el('div', { className: 'campaign-status' }, [
      el('p', { className: 'election-summary', text: c.lastRecall.summary }),
      ...c.lastRecall.votes.map((v) => el('p', { className: 'election-voter-line', text: `• ${v.voterName}：${v.reason}` })),
    ]));
  }
  nodes.push(foldSection('班长监督与罢免', recallNodes));

  // ---------------- 出勤纪律 / 教师反馈 / 操场投篮 ----------------
  const school = state.school;
  const checked = school.checkedInDay === state.day;
  const teacherDry = consultTeacher(state, content);
  const shootCheck = canStartShoot(state);
  const consultBtn = button('向班主任了解表现（教师办公室 · 1 AP）', { className: 'choice-btn', dataset: { action: 'consult-teacher' } });
  consultBtn.disabled = teacherDry.error !== null;
  consultBtn.title = teacherDry.error ?? '获得针对出勤、纪律、履职的具体反馈';
  consultBtn.addEventListener('click', () => handlers.onConsultTeacher());
  const shootBtn = button('操场定点投篮挑战（操场 · 1 AP）', { className: 'choice-btn', dataset: { action: 'open-shoot' } });
  shootBtn.disabled = !shootCheck.ok;
  shootBtn.title = shootCheck.error ?? '五次出手：选罚球/中投/三分，在力度条命中区出手';
  shootBtn.addEventListener('click', () => handlers.onOpenShoot());
  nodes.push(
    foldSection('日常出勤 · 纪律 · 教师反馈', [
      el('p', { className: 'hint-line', text: `纪律分 ${school.discipline}/100 · 今日上午：${checked ? '已到班' : '尚未到班（去教室即可签到；第一节课开始后在上午才到会记为迟到）'}` }),
      el('p', { className: 'hint-line', text: `最近出勤：${attendanceSummary(state)}` }),
      el('div', { className: 'button-row' }, [consultBtn, shootBtn]),
      ...(teacherDry.error !== null ? [el('p', { className: 'reason', text: `班主任谈话：${teacherDry.error}` })] : []),
      ...(!shootCheck.ok && shootCheck.error !== null ? [el('p', { className: 'reason', text: `定点投篮：${shootCheck.error}` })] : []),
      ...school.teacherNotes.slice(-3).reverse().map((note) => el('p', { className: 'hint-line', text: `教师反馈：${note}` })),
    ]),
  );

  container.replaceChildren(...nodes);
}
