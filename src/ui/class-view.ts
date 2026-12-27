/**
 * 抽屉「班级」面板：班长竞选、民调/投票明细、履职、班级服务/课堂发言入口、班级动态与同学近况。
 * 只读 core 状态与纯函数；所有操作通过 handlers 交回 App 执行并持久化。
 */
import { canStartDebate } from '../core/debate';
import {
  PLATFORMS,
  PLATFORM_ORDER,
  describePoliticsPhase,
  forecastVotes,
  getCampaignPromiseOptions,
  giveCampaignSpeech,
  mandateSummary,
  performClassService,
  platformLabel,
  spreadSmear,
} from '../core/politics';
import {
  activityLabel,
  describeMood,
  getMemoriesFor,
  getMood,
  getTieWarmth,
  planForNpc,
  tieLabel,
} from '../core/social';
import { PERIOD_LABELS, type GameContent, type GameState, type PlatformId } from '../core/types';
import { button, el } from './dom';

export interface ClassViewHandlers {
  onDeclare(platform: PlatformId): void;
  onPromise(npcId: string): void;
  onPromiseResponse(npcId: string): void;
  onSpeech(): void;
  onSmear(): void;
  onService(): void;
  onOpenDebate(): void;
}

function section(title: string, children: Array<Node | string>, className = ''): HTMLElement {
  return el('section', { className: `class-section ${className}`.trim() }, [
    el('h3', { className: 'sub-title', text: title }),
    ...children,
  ]);
}

/** 信息层级：次要但不紧急的区块用原生 details 折叠；键盘可聚焦 summary，内容仍在 DOM 中。 */
function foldSection(title: string, children: Array<Node | string>, open = false): HTMLElement {
  return el('details', {
    className: 'class-section class-fold',
    attrs: open ? { open: '' } : {},
  }, [
    el('summary', { className: 'sub-title fold-summary', text: title }),
    ...children,
  ]);
}

function renderForecast(state: GameState, content: GameContent): HTMLElement {
  const voters = forecastVotes(state, content);
  const wrap = el('div', { className: 'forecast-list' });
  for (const voter of voters) {
    const playerWins = voter.choice === 'player';
    wrap.append(
      el('div', { className: `forecast-card${playerWins ? ' leans-player' : ' leans-rival'}`, dataset: { voterId: voter.voterId } }, [
        el('div', { className: 'forecast-head' }, [
          el('strong', { className: 'forecast-name', text: voter.voterName }),
          el('span', { className: 'forecast-lean', text: playerWins ? '倾向你' : '倾向同学B' }),
          ...(voter.pledged ? [el('span', { className: 'pill pill-gold', text: '已承诺支持' })] : []),
        ]),
        el('div', { className: 'forecast-scores', text: `你的得分 ${voter.playerScore} · 对手得分 ${voter.rivalScore}` }),
        el('p', { className: 'forecast-reason', text: voter.reason }),
      ]),
    );
  }
  return el('div', {}, [
    el('p', { className: 'hint-line', text: '选前民调（与实际投票使用同一套规则；正式投票前还会受到临时事件/自主拉票影响）：' }),
    wrap,
  ]);
}

export function renderClassView(
  container: HTMLElement,
  state: GameState,
  content: GameContent,
  handlers: ClassViewHandlers,
): void {
  const politics = state.politics;
  const nodes: Array<Node | string> = [];
  nodes.push(el('h2', { className: 'pane-title', text: '班级政治' }));
  nodes.push(el('p', { className: 'class-phase', text: describePoliticsPhase(state) }));
  nodes.push(el('p', { className: 'hint-line', text: `你的班级评价：守信 ${state.reputation.reliability} · 担当 ${state.reputation.leadership} · 体谅 ${state.reputation.empathy}` }));

  // ---------------- 智斗 Step 2：竞选 / 谋略概览与承诺账本 ----------------
  if (politics.phase === 'campaign') {
    const voters = forecastVotes(state, content);
    const playerVotes = voters.filter((voter) => voter.choice === 'player').length;
    const rivalVotes = voters.filter((voter) => voter.choice === 'npc-b').length;
    const leadLabel = !politics.declared ? '尚未参选' : playerVotes > rivalVotes ? '领先' : playerVotes < rivalVotes ? '落后' : '胶着';
    const nonB = voters.filter((voter) => voter.voterId !== 'npc-b');
    const candidates = nonB.filter((voter) => politics.pledges[voter.voterId] !== politics.term);
    const breakthrough = (candidates.length > 0 ? candidates : nonB)
      .slice()
      .sort((a, b) => Math.abs(a.playerScore - a.rivalScore) - Math.abs(b.playerScore - b.rivalScore))[0];
    const breakthroughPromise = breakthrough === undefined
      ? undefined
      : (politics.campaignPromises ?? []).find((promise) => promise.term === politics.term && promise.npcId === breakthrough.voterId);
    const agenda = politics.opponentAgenda ?? null;
    const agendaTarget = agenda?.targetNpcId === null || agenda?.targetNpcId === undefined
      ? null
      : (state.npcs.find((npc) => npc.id === agenda.targetNpcId)?.name ?? agenda.targetNpcId);
    const riskText = agenda === null
      ? 'B暂时没有公开动作。'
      : agenda.type === 'court-swing'
        ? `B正在争取${agendaTarget ?? '摇摆同学'}，并会在每个竞选日下午继续行动。`
        : `B正在宣传「${agenda.platform === null ? '自己的纲领' : PLATFORMS[agenda.platform].name}」，巩固自己的支持。`;
    const promiseLines: Array<Node | string> = [
      el('p', {
        className: 'hint-line',
        text: `局势：${politics.declared ? `预计 ${playerVotes} : ${rivalVotes}（${leadLabel}）` : '尚未参选'} · 距投票 ${Math.max(0, politics.electionDay - state.day)} 天 · B 的下一步：${riskText}`,
      }),
      el('p', {
        className: 'hint-line',
        text: breakthrough === undefined
          ? '可突破对象：暂无'
          : `可突破对象：${breakthrough.voterName}（${breakthrough.playerScore >= breakthrough.rivalScore ? '你领先' : '你还差'} ${Math.abs(breakthrough.playerScore - breakthrough.rivalScore).toFixed(1)} 分${breakthroughPromise ? '；你与ta的承诺进行中' : ''}）`,
      }),
      el('p', {
        className: 'hint-line',
        text: politics.campaignIntel !== undefined && politics.campaignIntel !== null && politics.campaignIntel.day === state.day
          ? `今日情报（${politics.campaignIntel.source}）：${politics.campaignIntel.text}`
          : '今日情报：尚未打听。可去走廊使用「打听竞选动向」（1 AP，每天一次）。',
      }),
    ];
    const promises = (politics.campaignPromises ?? []).filter((promise) => promise.term === politics.term);
    const statusLabel: Record<string, string> = {
      pending: '未履行',
      fulfilled: '已履行',
      broken: '已失信',
      expired: '已过期',
      modified: '已修改',
    };
    if (promises.length === 0) {
      promiseLines.push(el('p', { className: 'hint-line', text: '承诺账本：还没有承诺。承诺不锁定选票，但兑现会提高支持倾向。' }));
    } else {
      promiseLines.push(el('div', { className: 'promise-list' }, promises.map((promise) => {
        const name = state.npcs.find((npc) => npc.id === promise.npcId)?.name ?? promise.npcId;
        const challenged = promise.status === 'pending' && promise.challenged === true;
        const row = el('div', { className: `promise-entry status-${promise.status}` }, [
          el('p', {
            className: `promise-row status-${promise.status}`,
            text: `承诺账本：你对${name}承诺「${promise.title}」· ${statusLabel[promise.status] ?? promise.status}（${promise.progress}/${promise.target}）· 第 ${promise.dueDay} 天投票前有效${challenged ? ' · B正在公开质疑' : ''}`,
          }),
        ]);
        if (challenged) {
          const respond = button('公开回应B的质疑（1 AP）', {
            className: 'choice-btn promise-respond',
            dataset: { promiseNpc: promise.npcId },
          });
          respond.disabled = state.actionPoints < 1 || state.currentEventId !== null || state.finished;
          respond.addEventListener('click', () => handlers.onPromiseResponse(promise.npcId));
          row.append(el('div', { className: 'button-row' }, [respond]));
          if (respond.disabled) {
            row.append(el('p', {
              className: 'reason',
              text: state.finished ? '学期已结束' : state.actionPoints < 1 ? '行动点不足' : '请先处理当前事件',
            }));
          }
        }
        return row;
      })));
    }
    promiseLines.push(el('p', {
      className: 'hint-line',
      text: '承诺不锁定选票：投票前未履行 +5 支持倾向，已兑现 +15；若投票前仍未兑现，会记为失信并损失信任/认可。',
    }));
    const options = getCampaignPromiseOptions(state, content);
    for (const option of options) {
      const btn = button(`向${option.npcName}承诺：${option.title}（${option.cost} AP）`, {
        className: 'choice-btn promise-btn',
        dataset: { promiseNpc: option.npcId },
      });
      btn.disabled = !option.available;
      btn.addEventListener('click', () => handlers.onPromise(option.npcId));
      promiseLines.push(el('div', { className: 'promise-option' }, [
        el('div', { className: 'button-row' }, [btn]),
        ...(option.reason !== null ? [el('p', { className: 'reason', text: option.reason })] : [el('p', { className: 'hint-line', text: option.detail })]),
      ]));
    }
    nodes.push(section('竞选 / 谋略', promiseLines));
  }

  // ---------------- 智斗 Step 1：对手动态 ----------------
  if (politics.phase === 'campaign' && politics.opponentAgenda !== undefined && politics.opponentAgenda !== null) {
    const agenda = politics.opponentAgenda;
    const targetName = agenda.targetNpcId === null
      ? null
      : (state.npcs.find((npc) => npc.id === agenda.targetNpcId)?.name ?? agenda.targetNpcId);
    const platformName = agenda.platform === null ? '尚未公布' : PLATFORMS[agenda.platform].name;
    const actedToday = agenda.lastActionDay === state.day;
    const actions = (politics.campaign.opponentActions ?? []).slice(-3).reverse();
    nodes.push(
      section('对手动态（同学B）', [
        el('p', {
          className: 'hint-line',
          text: `B的纲领：${platformName} · 当前议程：${agenda.type === 'court-swing' ? `争取${targetName ?? '摇摆同学'}` : '宣传自己的纲领'}`,
        }),
        el('p', { className: 'hint-line', text: `原因：${agenda.reason}` }),
        el('p', {
          className: 'hint-line',
          text: actedToday
            ? `B今天已经出招（${agenda.lastActionPeriod === 'afternoon' ? '下午' : '放学后'}）；明天下午还会再行动。`
            : 'B会在每个竞选日下午先出招一次；投票日在放学后。',
        }),
        el('p', {
          className: 'hint-line',
          text: '应对：争取目标同学、公开演讲展示履职/服务、请求支持，或争取公开支持；预测会随行动实时更新。',
        }),
        ...(actions.length > 0
          ? [
              el('ol', { className: 'chronological-list chronicle-list' }, actions.map((action) =>
                el('li', {
                  className: 'chronicle-item kind-politics',
                  text: `第 ${action.day} 天 · ${PERIOD_LABELS[action.period]}：${action.summary}`,
                }),
              )),
            ]
          : [el('p', { className: 'hint-line', text: 'B还没有出招。' })]),
      ]),
    );
  }

  // ---------------- 竞选 ----------------
  if (politics.phase === 'campaign') {
    if (!politics.declared) {
      nodes.push(
        el('p', {
          className: 'hint-line',
          text: '班长竞选正在进行。上课到教室可以公开演讲；走廊可以拉票或放风声。先选一份你最想兑现的纲领——同学A看重学风、同学C看重公平团结、同学B是你的对手。',
        }),
      );
      const cards = el('div', { className: 'platform-cards' });
      const declareBlock = state.finished
        ? '学期已结束，无法参选。'
        : state.currentEventId !== null
          ? '请先处理当前事件，再宣布参选。'
          : state.player.influence < 10
            ? '影响力不足 10，暂时无法正式参选。'
            : null;
      for (const id of PLATFORM_ORDER) {
        const info = PLATFORMS[id];
        const declareBtn = button(`宣布参选 · ${info.name}`, {
          className: 'choice-btn platform-declare',
          dataset: { platform: id },
        });
        declareBtn.disabled = declareBlock !== null;
        declareBtn.title = declareBlock ?? '公开你的竞选纲领，正式成为候选人';
        declareBtn.addEventListener('click', () => handlers.onDeclare(id));
        cards.append(
          el('div', { className: 'platform-card', dataset: { platform: id } }, [
            el('div', { className: 'platform-head' }, [
              el('strong', { text: info.name }),
              el('span', { className: 'platform-target', text: `履职目标 ${info.target} 次` }),
            ]),
            el('p', { className: 'platform-slogan', text: info.slogan }),
            el('p', { className: 'platform-desc', text: info.description }),
            declareBtn,
          ]),
        );
      }
      if (declareBlock !== null) {
        nodes.push(el('p', { className: 'reason', text: declareBlock }));
      }
      nodes.push(cards);
      const serviceReasonUndeclared = performClassService(state, content).error;
      const debateCheckUndeclared = canStartDebate(state);
      nodes.push(
        section('班级日常（不参选也可以做）', [
          el('div', { className: 'button-row' }, [
            (() => {
              const b = button('班级服务（教室/走廊 · 1 AP）', { className: 'choice-btn', dataset: { action: 'class-service' } });
              b.disabled = serviceReasonUndeclared !== null;
              b.title = serviceReasonUndeclared ?? '帮值日、整理讲台；守信/体谅提升';
              b.addEventListener('click', () => handlers.onService());
              return b;
            })(),
            (() => {
              const b = button('课堂发言挑战「三席说服」（教室 · 1 AP）', { className: 'choice-btn', dataset: { action: 'open-debate' } });
              b.disabled = !debateCheckUndeclared.ok;
              b.title = debateCheckUndeclared.error ?? '一轮结合牌面与听众关切的发言小游戏';
              b.addEventListener('click', () => handlers.onOpenDebate());
              return b;
            })(),
          ]),
          ...(serviceReasonUndeclared !== null ? [el('p', { className: 'reason', text: `班级服务：${serviceReasonUndeclared}` })] : []),
          ...(!debateCheckUndeclared.ok && debateCheckUndeclared.error !== null ? [el('p', { className: 'reason', text: `课堂发言：${debateCheckUndeclared.error}` })] : []),
        ]),
      );
    } else {
      const declaredInfo = politics.platform === null ? null : PLATFORMS[politics.platform];
      let speechReason: string | null = giveCampaignSpeech(state, content).error;
      let smearReason: string | null = spreadSmear(state, content).error;
      let serviceReason: string | null = performClassService(state, content).error;
      const debateCheck = canStartDebate(state);
      if (politics.platform === null) {
        speechReason = '尚未公布纲领';
        smearReason = '尚未公布纲领';
      }
      nodes.push(
        el('div', { className: 'campaign-status' }, [
          el('p', {}, [
            el('strong', { text: `你的纲领：${declaredInfo?.name ?? '—'}` }),
            el('span', { className: 'muted', text: `（${declaredInfo?.slogan ?? ''}）` }),
          ]),
          el('p', {
            className: 'hint-line',
            text: `公开演讲 ${politics.campaign.speeches} 次（说服加成 +${Math.min(3, politics.campaign.speeches) * 2}） · 对手自主拉票 ${politics.campaign.rivalActions} 次 · 已承诺支持者：${
              state.npcs
                .filter((npc) => npc.id !== 'npc-b' && politics.pledges[npc.id] === politics.term)
                .map((npc) => npc.name)
                .join('、') || '暂无'
            }`,
          }),
          ...(politics.campaign.smearBackfired
            ? [el('p', { className: 'reason', text: '你放出的风声被识破，正在反噬你的口碑。' })]
            : politics.campaign.smearSuccess > 0
              ? [el('p', { className: 'hint-line', text: '走廊里的风声正在影响同学B的选情（但你也付出了体谅/守信的代价）。' })]
              : []),
        ]),
      );
      nodes.push(
        section('竞选行动', [
          el('div', { className: 'button-row' }, [
            (() => {
              const b = button('发表竞选演讲（教室 · 1 AP）', { className: 'choice-btn campaign-btn', dataset: { action: 'campaign-speech' } });
              b.disabled = speechReason !== null;
              b.title = speechReason ?? '在教室公开发言，消耗 1 AP / 3 精力';
              b.addEventListener('click', () => handlers.onSpeech());
              return b;
            })(),
            (() => {
              const b = button('放出风声（走廊 · 1 AP · 冒险）', { className: 'choice-btn campaign-btn risk-btn', dataset: { action: 'campaign-smear' } });
              b.disabled = smearReason !== null;
              b.title = smearReason ?? '由同学C的信任(≥58)与心情(≥45)决定成败；成功削弱B的票，失败则信用受损';
              b.addEventListener('click', () => handlers.onSmear());
              return b;
            })(),
          ]),
          ...(speechReason !== null ? [el('p', { className: 'reason', text: `演讲：${speechReason}${state.actedThisPeriod.includes('campaign:speech') ? '' : ''}` })] : []),
          ...(smearReason !== null ? [el('p', { className: 'reason', text: `风声：${smearReason}` })] : []),
          el('p', { className: 'hint-line', text: '演讲的效力会递减（前 3 次每次 +2，最多算 3 次）；「放出风声」需要同学C信任≥58且心情≥45，成功后削弱B在A/C处的得分，失败则会反噬你。' }),
        ]),
      );
      nodes.push(
        section('班级日常（任何阶段都可用）', [
          el('div', { className: 'button-row' }, [
            (() => {
              const b = button('班级服务（教室/走廊 · 1 AP）', { className: 'choice-btn', dataset: { action: 'class-service' } });
              b.disabled = serviceReason !== null;
              b.title = serviceReason ?? '帮值日、整理讲台；守信/体谅提升，也是服务纲领的履职方式';
              b.addEventListener('click', () => handlers.onService());
              return b;
            })(),
            (() => {
              const b = button('课堂发言挑战「三席说服」（教室 · 1 AP）', { className: 'choice-btn', dataset: { action: 'open-debate' } });
              b.disabled = !debateCheck.ok;
              b.title = debateCheck.error ?? '一轮结合牌面与听众关切的发言小游戏';
              b.addEventListener('click', () => handlers.onOpenDebate());
              return b;
            })(),
          ]),
          ...(serviceReason !== null ? [el('p', { className: 'reason', text: `班级服务：${serviceReason}` })] : []),
          ...(!debateCheck.ok && debateCheck.error !== null ? [el('p', { className: 'reason', text: `课堂发言：${debateCheck.error}` })] : []),
        ]),
      );
    }
    const statements = state.social.chronicle
      .filter((entry) => entry.kind === 'politics' && entry.text.startsWith('竞选表态：'))
      .slice(-4)
      .reverse();
    if (statements.length > 0) {
      nodes.push(section('最新竞选表态', [
        el('ol', { className: 'chronicle-list' }, statements.map((entry) =>
          el('li', { className: 'chronicle-item kind-politics', text: `第 ${entry.day} 天 · ${PERIOD_LABELS[entry.period]}：${entry.text}` }),
        )),
      ]));
    }
    nodes.push(foldSection('选情与投票规则（完整民调）', [renderForecast(state, content)]));
  } else {
    // ---------------- 任期 ----------------
    const holderName = politics.holder === 'player' ? '你' : (state.npcs.find((npc) => npc.id === politics.holder)?.name ?? '无人');
    nodes.push(
      section('班长任期', [
        el('p', { className: 'hint-line', text: `现任班长：${holderName} · 履职评价 ${politics.approval}/100` }),
        el('p', { className: 'mandate-line', text: mandateSummary(state) }),
        el('p', {
          className: 'hint-line',
          text: `下一次竞选将在第 ${politics.electionDay - 2} 天开启，第 ${politics.electionDay} 天放学后投票。任内攒下的担当、体谅、守信和同学认可都会带进下一届选举。`,
        }),
      ]),
    );
    const serviceReason = performClassService(state, content).error;
    const debateCheck = canStartDebate(state);
    nodes.push(
      section('班级日常', [
        el('div', { className: 'button-row' }, [
          (() => {
            const b = button('班级服务（教室/走廊 · 1 AP）', { className: 'choice-btn', dataset: { action: 'class-service' } });
            b.disabled = serviceReason !== null;
            b.title = serviceReason ?? '帮值日、整理讲台；守信/体谅提升';
            b.addEventListener('click', () => handlers.onService());
            return b;
          })(),
          (() => {
            const b = button('课堂发言挑战「三席说服」（教室 · 1 AP）', { className: 'choice-btn', dataset: { action: 'open-debate' } });
            b.disabled = !debateCheck.ok;
            b.title = debateCheck.error ?? '一轮结合牌面与听众关切的发言小游戏';
            b.addEventListener('click', () => handlers.onOpenDebate());
            return b;
          })(),
        ]),
        ...(serviceReason !== null ? [el('p', { className: 'reason', text: `班级服务：${serviceReason}` })] : []),
        ...(!debateCheck.ok && debateCheck.error !== null ? [el('p', { className: 'reason', text: `课堂发言：${debateCheck.error}` })] : []),
      ]),
    );
    nodes.push(section('下次选举前瞻', [renderForecast(state, content)]));
  }

  // 上次选举结果
  if (politics.lastElection !== null) {
    const last = politics.lastElection;
    const resultList = el('div', { className: 'election-result-list' });
    for (const voter of last.voters) {
      resultList.append(
        el('p', {
          className: 'election-voter-line',
          text: `• ${voter.voterName} → ${voter.choice === 'player' ? '你' : '同学B'}（你 ${voter.playerScore} : B ${voter.rivalScore}）${voter.reason}`,
        }),
      );
    }
    nodes.push(
      foldSection('上次选举结果', [
        el('p', { className: 'election-summary', text: `第 ${last.term} 届（第 ${last.day} 天 · 第 ${last.week} 周）：${last.summary}` }),
        el('p', { className: 'hint-line', text: `参选：${last.declared ? '是' : '否'} · 纲领：${platformLabel(last.platform)} · 得票：你 ${last.playerVotes} : B ${last.rivalVotes}` }),
        resultList,
      ]),
    );
  }

  // 同学近况与关系
  const statusList = el('div', { className: 'npc-status-list' });
  for (const npc of state.npcs) {
    const plan = planForNpc(state, content, npc.id);
    const mood = getMood(state, npc.id);
    const memories = getMemoriesFor(state, npc.id).slice(-2);
    const locName = plan === null ? '未知' : (content.locations[plan.locationId]?.name ?? plan.locationId);
    statusList.append(
      el('div', { className: 'npc-status-card', dataset: { npcId: npc.id } }, [
        el('div', { className: 'npc-status-head' }, [
          el('strong', { text: npc.name }),
          el('span', { className: 'pill', text: `心情 ${mood} · ${describeMood(mood)}` }),
          el('span', { className: 'pill pill-gold', text: `认可 ${npc.respect}` }),
        ]),
        el('p', { className: 'hint-line', text: `此刻：${locName} · ${plan ? activityLabel(plan.activity) : '未知'}${plan ? `（${plan.reason}）` : ''}` }),
        el('p', { className: 'hint-line', text: memories.length === 0 ? '记忆：暂时还没有特别的事。' : `记忆：${memories.map((m) => m.summary).join('；')}` }),
      ]),
    );
  }
  const tieList = [];
  for (let i = 0; i < state.npcs.length; i += 1) {
    for (let j = i + 1; j < state.npcs.length; j += 1) {
      const a = state.npcs[i]!;
      const b = state.npcs[j]!;
      const warmth = getTieWarmth(state, a.id, b.id);
      tieList.push(el('span', { className: 'tie-chip', text: `${a.name}↔${b.name}：${warmth}（${tieLabel(warmth)}）` }));
    }
  }
  nodes.push(foldSection('同学的近况与彼此关系', [statusList, el('div', { className: 'tie-row' }, tieList)]));

  // 班级动态
  const dynamics = el('ol', { className: 'chronicle-list' });
  const entries = state.social.chronicle.slice(-8).reverse();
  if (entries.length === 0) {
    dynamics.append(el('li', { className: 'muted', text: '暂时还没有班级动态。时间推进或和同学互动后，这里会记录发生的事。' }));
  } else {
    for (const entry of entries) {
      dynamics.append(
        el('li', { className: `chronicle-item kind-${entry.kind}`, text: `第 ${entry.day} 天 · ${PERIOD_LABELS[entry.period]}：${entry.text}` }),
      );
    }
  }
  nodes.push(foldSection('班级动态', [dynamics]));

  container.replaceChildren(...nodes);
}
