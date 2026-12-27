/**
 * 抽屉「今日」面板：把状态翻译成今天可执行的下一步，并提供跳转按钮。
 * 只读 core 状态；操作通过 handlers 交回 App。
 */
import { getDailyGuidance, type GuidanceAction, type GuidanceStep, type GuidanceTab } from '../core/guidance';
import { getWeekdayIndex } from '../core/engine';
import { classSessionAt } from '../content/classLife';
import { getClockMinutes, isLunchWindow } from '../core/clock';
import { getTeacher } from '../content/teachers';
import { type GameContent, type GameState } from '../core/types';
import { button, el } from './dom';
import { TUTORIAL_STEP_DEFS, tutorialCompletedCount, tutorialVisible } from '../core/tutorial';

export interface GuideViewHandlers {
  onOpenTab(tab: GuidanceTab): void;
  onMove(locationId: string): void;
  onAdvance(): void;
  onInvitation(invitationId: string, action: 'accept' | 'snooze' | 'decline'): void;
  onTutorialSkip(): void;
}

const URGENCY_LABEL: Record<GuidanceStep['urgency'], string> = {
  now: '现在',
  soon: '尽快',
  normal: '按计划',
};

function actionLabel(action: GuidanceAction, content: GameContent): string {
  if (action.type === 'advance') return '进入下一时段 ▸';
  if (action.type === 'move') return `前往${content.locations[action.locationId]?.name ?? action.locationId}`;
  const map: Record<GuidanceTab, string> = {
    guide: '打开今日指引',
    people: '查看在场同学',
    class: '打开班级面板',
    quest: '查看委托',
    actions: '查看行动',
    log: '查看记录',
    menu: '打开菜单',
  };
  return map[action.tab];
}

function renderStep(step: GuidanceStep, state: GameState, content: GameContent, handlers: GuideViewHandlers): HTMLElement {
  const nodes: Array<Node | string> = [
    el('div', { className: 'quest-head' }, [
      el('strong', { className: 'quest-title', text: step.title }),
      el('span', { className: `pill${step.urgency === 'now' ? ' pill-red' : step.urgency === 'soon' ? ' pill-gold' : ''}`, text: URGENCY_LABEL[step.urgency] }),
    ]),
    el('p', { className: 'quest-desc', text: step.detail }),
  ];
  if (step.action !== null) {
    const action = step.action;
    const btn = button(actionLabel(action, content), { className: 'choice-btn guide-action' });
    btn.disabled = action.type === 'advance' && (state.currentEventId !== null || state.finished);
    btn.addEventListener('click', () => {
      if (action.type === 'advance') handlers.onAdvance();
      else if (action.type === 'move') handlers.onMove(action.locationId);
      else handlers.onOpenTab(action.tab);
    });
    nodes.push(el('div', { className: 'button-row' }, [btn]));
  }
  return el('div', { className: `quest-card guide-step${step.urgency === 'now' ? ' is-urgent' : ''}`, dataset: { guidanceId: step.id } }, nodes);
}

export function renderGuideView(
  container: HTMLElement,
  state: GameState,
  content: GameContent,
  handlers: GuideViewHandlers,
): void {
  const guide = getDailyGuidance(state, content);
  const weekday = getWeekdayIndex(state, content);
  const session = state.period === 'afterSchool' ? null : classSessionAt(weekday, getClockMinutes(state));
  const nodes: Array<Node | string> = [];

  nodes.push(el('h2', { className: 'pane-title', text: '今日指引' }));
  nodes.push(el('p', { className: 'class-phase', text: `${guide.highlights[0] ?? ''}` }));
  nodes.push(
    el('p', {
      className: 'hint-line',
      text: '时间会自动流逝；打开面板、对话或事件时会暂停。上午/下午/课后三个规则阶段各发一次 AP；18:00 后要走到家里的床边才能睡觉，22:00 前也必须到床边。',
    }),
  );

  if (tutorialVisible(state)) {
    const tutorial = state.tutorial;
    const completedCount = tutorialCompletedCount(state);
    const isReview = tutorial.status === 'completed';
    const card = el('div', { className: `tutorial-card${isReview ? ' is-review' : ''}`, dataset: { tutorial: tutorial.status } }, [
      el('div', { className: 'tutorial-head' }, [
        el('h3', { className: 'sub-title', text: isReview ? '新手教程 · 回顾' : '新手教程' }),
        el('span', { className: 'pill pill-gold', text: `${completedCount}/${TUTORIAL_STEP_DEFS.length}` }),
      ]),
      el('p', {
        className: 'hint-line',
        text: isReview
          ? '这是新手教程回顾。想直接开始玩，随时可以收起。'
          : '第一次玩不用记所有按钮：跟着这四步走一遍，其他系统遇到时再学。随时可以跳过。',
      }),
      el('ol', { className: 'tutorial-steps' }, TUTORIAL_STEP_DEFS.map((step) => {
        const done = tutorial.completedSteps.includes(step.id);
        const current = tutorial.step === step.id && !isReview;
        return el('li', { className: `tutorial-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}`, dataset: { tutorialStep: step.id } }, [
          el('span', { className: 'tutorial-check', text: done ? '✓' : '○' }),
          el('div', {}, [
            el('strong', { text: step.title }),
            ...(isReview || current ? [el('p', { className: 'tutorial-detail', text: step.detail })] : []),
          ]),
        ]);
      })),
      el('div', { className: 'button-row tutorial-actions' }, [
        (() => {
          const btn = button(isReview ? '收起回顾' : '跳过教程', { className: 'choice-btn tutorial-skip' });
          btn.addEventListener('click', () => handlers.onTutorialSkip());
          return btn;
        })(),
      ]),
    ]);
    nodes.push(card);
  }

  if (session !== null && state.locationId === 'classroom') {
    nodes.push(
      el('p', {
        className: 'guide-lesson',
        text: `课堂：${session.sessionKind === 'homeroom' ? '班会' : session.sessionKind === 'activity' ? '科学活动' : `${session.subject}课`} · ${getTeacher(session.teacherId).name}（${getTeacher(session.teacherId).roleLabel}）在讲台——“${session.teacherLine}”`,
      }),
    );
  } else if (state.period === 'afterSchool') {
    nodes.push(el('p', { className: 'guide-lesson', text: '放学了。可以经营关系、完成委托或早点结束这一天。' }));
  }

  // 今日时间与目标（HUD 已显示的资源不重复，这里只放推进/目标信息）
  const metaRows: Array<[string, string]> = [
    ['出勤', guide.highlights[1] ?? '—'],
    ['班级', guide.highlights[2] ?? '—'],
  ];
  nodes.push(
    el('div', { className: 'guide-meta' }, metaRows.map(([label, text]) =>
      el('p', { className: 'hint-line guide-meta-line' }, [
        el('strong', { text: `${label}：` }),
        el('span', { text }),
      ]),
    )),
  );
  if (state.politics.lastElection !== null) {
    nodes.push(el('p', { className: 'hint-line', text: `上次选举：第 ${state.politics.lastElection.term} 届 · ${state.politics.lastElection.summary}` }));
  }
  const lunch = state.school.lunch;
  if (lunch !== undefined && lunch.day === state.day) {
    const lunchClock = getClockMinutes(state);
    const lunchText =
      lunch.status === 'eaten'
        ? '午餐：今天已经在食堂吃过午饭。'
        : lunch.status === 'skipped'
          ? '午餐：今天没去食堂；不会扣纪律/评价/关系。'
          : isLunchWindow(lunchClock)
            ? '午餐：现在可以去食堂吃午饭（额外恢复精力 +15，不强制，不吃饭不扣分）。'
            : state.period !== 'morning'
              ? '午餐：下午可以去食堂吃午饭（额外恢复精力 +15）；不吃饭不会受罚。'
              : '午餐：11:30–12:30 可以去食堂吃午饭（额外恢复精力 +15，不强制，不吃饭不扣分）。';
    nodes.push(el('p', { className: 'hint-line guide-lunch', text: lunchText }));
  }

  if (guide.invitations.length > 0) {
    nodes.push(el('h3', { className: 'sub-title', text: '同学的邀约' }));
    for (const invitation of guide.invitations) {
      const card = el('div', {
        className: `quest-card guide-step guide-invitation${invitation.status === 'accepted' ? ' is-accepted' : ''}`,
        dataset: { invitationId: invitation.id },
      }, [
        el('div', { className: 'quest-head' }, [
          el('strong', { className: 'quest-title', text: invitation.status === 'accepted' ? `已接受：去找${invitation.npcName}` : `${invitation.npcName}的邀约` }),
          el('span', { className: 'pill pill-gold', text: invitation.status === 'accepted' ? '已接受' : '放学后' }),
        ]),
        el('p', { className: 'quest-desc', text: `${invitation.text}。放学后去${invitation.locationName}，到了就会见到ta。接受不消耗 AP，也不扣关系。` }),
      ]);
      const row = el('div', { className: 'button-row' });
      if (invitation.status === 'pending') {
        const accept = button('接受', { className: 'choice-btn guide-invitation-accept' });
        accept.addEventListener('click', () => handlers.onInvitation(invitation.id, 'accept'));
        const snooze = button('稍后', { className: 'choice-btn guide-invitation-snooze' });
        snooze.addEventListener('click', () => handlers.onInvitation(invitation.id, 'snooze'));
        const decline = button('婉拒', { className: 'choice-btn guide-invitation-decline' });
        decline.addEventListener('click', () => handlers.onInvitation(invitation.id, 'decline'));
        row.append(accept, snooze, decline);
      } else if (invitation.adjacent) {
        const go = button(`前往${invitation.locationName}`, { className: 'choice-btn guide-action' });
        go.addEventListener('click', () => handlers.onMove(invitation.locationId));
        row.append(go);
      } else {
        const exits = button('查看出口', { className: 'choice-btn guide-action' });
        exits.addEventListener('click', () => handlers.onOpenTab('actions'));
        row.append(exits);
      }
      card.append(row);
      nodes.push(card);
    }
  }

  nodes.push(el('h3', { className: 'sub-title', text: '接下来可以做什么' }));
  if (guide.steps.length === 0) {
    nodes.push(el('p', { className: 'muted empty', text: '当前没有必须处理的事。可以自由活动，或等时间自然流逝。' }));
  } else {
    const list = el('div', { className: 'quest-list guide-list' });
    for (const step of guide.steps) list.append(renderStep(step, state, content, handlers));
    nodes.push(list);
  }

  // 同学此刻
  nodes.push(el('h3', { className: 'sub-title', text: '同学此刻在哪里' }));
  const npcList = el('div', { className: 'guide-npc-list' });
  for (const npc of guide.npcs) {
    npcList.append(
      el('p', { className: 'guide-npc-line' }, [
        el('strong', { text: npc.name }),
        el('span', { text: ` · ${npc.locationName} · ${npc.activity} · ${npc.moodLabel}${npc.present ? ' · 就在你身边' : ''}` }),
      ]),
    );
  }
  nodes.push(npcList);

  // 新手/节律提示（折叠以免长期玩家被占屏）
  const details = el('details', { className: 'guide-tips' }, [
    el('summary', { text: '新手须知（点击展开）' }),
    el('ul', {}, [
      el('li', { text: 'WASD/方向键移动；点击地面、同学、门或场景物件；靠近后也可以按 E。' }),
      el('li', { text: '时间会自动流逝：每节课 40 分钟 + 10 分钟课间，上午三节、下午三节；打开面板/对话/事件时会暂停。AP 在上午/下午/课后三个规则阶段开始时恢复（2/2/1）。' }),
      el('li', { text: '上午记得在教室——上午结束前未到班会计迟到/缺席并影响纪律与评价。' }),
      el('li', { text: '上课时请坐到教室的空椅子上（点击椅子，或靠近后按 E）；点击椅子/方向键/点击地面起身。下课时仍在教室里却没就座，会记一次课堂纪律提醒（纪律 -1、担当 -1）。' }),
      el('li', { text: '和同学对话每次消耗 1 AP（同一时段每人一次）。在竞选期可以请求支持，A/C 的承诺会直接影响投票。' }),
      el('li', { text: '委托有期限，逾期会失约并影响同学信任与记忆；帮助同学、守信与担当都会被记住。' }),
      el('li', { text: '班长由第 3 天放学后的投票产生；班委、提案、政策与日常纪律在「班级」面板里；课堂发言和投篮在小游戏中。' }),
      el('li', { text: '存档：跨过上课/课间/午餐/放学等时间检查点以及重要事件后会自动存档；关闭/切到后台时也会尽量自动保存。重要进度仍建议在菜单手动存档或导出备份。' }),
    ]),
  ]);
  nodes.push(details);

  container.replaceChildren(...nodes);
}
