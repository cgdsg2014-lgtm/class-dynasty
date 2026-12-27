/**
 * 「今日指引」：把当前状态翻译成玩家下一步可以真正执行的事。
 * 纯查询、无副作用；UI 负责按钮渲染与跳转。所有建议都来自现有规则与内容。
 */
import { describePoliticsPhase, daysUntilElection, PLATFORMS } from './politics';
import { councilOf, ROLE_INFO } from './council';
import { getPresentNpcIds, getPendingEvent, getWeekdayIndex, getWeekdayLabel, getWeekNumber } from './engine';
import { getMood, planForNpc, activityLabel, describeMood } from './social';
import { questUrgency } from './quests';
import { getClockMinutes, scheduleLabelAt } from './clock';
import { invitationNpcName, invitationText, visibleInvitations } from './invitations';
import { PERIOD_LABELS, type GameContent, type GameState } from './types';

export type GuidanceTab = 'guide' | 'people' | 'class' | 'quest' | 'actions' | 'log' | 'menu';

export type GuidanceAction =
  | { type: 'tab'; tab: GuidanceTab }
  | { type: 'move'; locationId: string }
  | { type: 'advance' };

export interface GuidanceStep {
  id: string;
  title: string;
  detail: string;
  urgency: 'now' | 'soon' | 'normal';
  action: GuidanceAction | null;
}

export interface GuidanceNpc {
  id: string;
  name: string;
  locationName: string;
  activity: string;
  mood: number;
  moodLabel: string;
  present: boolean;
}

export interface GuidanceInvitation {
  id: string;
  npcId: string;
  npcName: string;
  locationId: string;
  locationName: string;
  status: 'pending' | 'accepted';
  text: string;
  adjacent: boolean;
}

export interface DailyGuidance {
  steps: GuidanceStep[];
  highlights: string[];
  npcs: GuidanceNpc[];
  invitations: GuidanceInvitation[];
}

function canMoveDirectly(state: GameState, content: GameContent, targetLocationId: string): boolean {
  return content.locations[state.locationId]?.exits.includes(targetLocationId) ?? false;
}

function moveOrActions(state: GameState, content: GameContent, targetLocationId: string): GuidanceAction {
  return canMoveDirectly(state, content, targetLocationId)
    ? { type: 'move', locationId: targetLocationId }
    : { type: 'tab', tab: 'actions' };
}

export function getDailyGuidance(state: GameState, content: GameContent): DailyGuidance {
  const weekday = getWeekdayIndex(state, content);
  const locName = content.locations[state.locationId]?.name ?? state.locationId;
  const steps: GuidanceStep[] = [];
  const highlights: string[] = [
    `第 ${getWeekNumber(state, content)} 周 · ${getWeekdayLabel(weekday)} · ${PERIOD_LABELS[state.period]} · ${scheduleLabelAt(getClockMinutes(state))}`,
    `今天上午出勤：${state.school.checkedInDay === state.day ? '已到班' : state.period === 'morning' ? '尚未到班' : '未到班'}`,
    describePoliticsPhase(state),
  ];

  if (!state.finished) {
    const pending = getPendingEvent(state, content);
    if (pending !== null) {
      steps.push({
        id: 'event',
        title: `先处理事件：${pending.title}`,
        detail: '事件处理完之前时钟会暂停，也不能做其他行动。',
        urgency: 'now',
        action: null,
      });
    }

    if (state.period === 'morning' && state.school.checkedInDay !== state.day && pending === null) {
      steps.push({
        id: 'check-in',
        title: '到教室签到',
        detail: '现在是上午，还没有登记到班。上午结束前进入教室，否则会按迟到或缺席记入纪律。',
        urgency: 'now',
        action: state.locationId === 'classroom' ? null : moveOrActions(state, content, 'classroom'),
      });
    }

    const activeQuests = state.quests
      .filter((record) => record.status === 'active')
      .slice()
      .sort((a, b) => a.dueDay - b.dueDay);
    if (pending === null && activeQuests.length > 0) {
      const record = activeQuests[0]!;
      const def = content.quests.find((quest) => quest.id === record.id);
      if (def !== undefined) {
        const urgency = questUrgency(record, state.day);
        const giver = content.npcs[def.giverNpcId];
        const giverPlan = planForNpc(state, content, def.giverNpcId);
        const giverLoc = giverPlan === null ? '未知' : (content.locations[giverPlan.locationId]?.name ?? giverPlan.locationId);
        const extra = activeQuests.length > 1 ? `（还有 ${activeQuests.length - 1} 个委托）` : '';
        steps.push({
          id: 'quest',
          title: `委托：${def.title}（${record.progress}/${def.objective.count}）${extra}`,
          detail: `${def.objective.label}。委托人${giver?.name ?? def.giverNpcId}此刻在${giverLoc}，期限第 ${record.dueDay} 天。`,
          urgency: urgency === 'due-today' ? 'now' : urgency === 'soon' ? 'soon' : 'normal',
          action: { type: 'tab', tab: 'quest' },
        });
      }
    }

    const politics = state.politics;
    if (pending === null && state.politics.holder === 'player' && politics.mandate !== null && !politics.mandate.completed) {
      const mandate = politics.mandate;
      const info = PLATFORMS[mandate.platform];
      let detail = '';
      let action: GuidanceAction = { type: 'tab', tab: 'class' };
      if (mandate.platform === 'study') {
        detail = '到图书馆自习即可推进。';
        action = moveOrActions(state, content, 'library');
      } else if (mandate.platform === 'unity') {
        detail = '和同学交流（聊天、一起复习）可以推进；看看此刻谁在场。';
        action = { type: 'tab', tab: 'people' };
      } else {
        detail = '在教室或走廊完成一次班级服务（班级面板「班级日常」）。';
        action = { type: 'tab', tab: 'class' };
      }
      steps.push({
        id: 'mandate',
        title: `班长履职：${info.name} ${mandate.progress}/${mandate.target}`,
        detail: `${detail} 投票日：第 ${politics.electionDay} 天放学后。`,
        urgency: daysUntilElection(state) <= 2 ? 'soon' : 'normal',
        action,
      });
    }

    if (pending === null && politics.phase === 'campaign') {
      if (!politics.declared) {
        if (state.player.influence < 10) {
          steps.push({
            id: 'campaign-prepare',
            title: '把影响力提升到 10，再宣布参选',
            detail: `当前影响力 ${state.player.influence}/10。班级发言、与同学交流、班级服务都能带来影响力或支持。离投票还有 ${Math.max(0, daysUntilElection(state))} 天。`,
            urgency: daysUntilElection(state) <= 1 ? 'now' : 'soon',
            action: { type: 'tab', tab: 'actions' },
          });
        } else {
          steps.push({
            id: 'campaign-declare',
            title: '宣布参选班长并公布纲领',
            detail: `距离投票 ${Math.max(0, daysUntilElection(state))} 天（第 ${politics.electionDay} 天放学后）。到「班级」面板选择一份你最想兑现的纲领；同学A看重学风、同学C看重团结，同学B是你的对手。`,
            urgency: daysUntilElection(state) <= 2 ? 'now' : 'normal',
            action: { type: 'tab', tab: 'class' },
          });
        }
      } else {
        const speechAvailable = state.locationId === 'classroom' && state.actionPoints >= 1 && state.player.energy >= 8 && !state.actedThisPeriod.includes('campaign:speech');
        if (politics.campaign.speeches < 3 && pending === null && state.currentEventId === null) {
          if (speechAvailable) {
            steps.push({
              id: 'campaign-speech',
              title: '发表一次竞选演讲',
              detail: `教室 · 1 AP · 精力 -3。目前演讲 ${politics.campaign.speeches} 次（前 3 次计入说服加成）。`,
              urgency: 'soon',
              action: { type: 'tab', tab: 'class' },
            });
          } else if (state.locationId !== 'classroom') {
            steps.push({
              id: 'campaign-speech-location',
              title: '回教室发表竞选演讲',
              detail: `目前演讲 ${politics.campaign.speeches} 次；到教室才能公开演讲。离投票还有 ${Math.max(0, daysUntilElection(state))} 天。`,
              urgency: 'soon',
              action: moveOrActions(state, content, 'classroom'),
            });
          }
        }
        const unpledged = ['npc-a', 'npc-c'].filter((id) => politics.pledges[id] !== politics.term);
        if (unpledged.length > 0) {
          steps.push({
            id: 'campaign-pledges',
            title: '争取同学承诺支持',
            detail: '在对话中选「请求支持」：需要好感 ≥ 55、信任 ≥ 50，且只在竞选期有效。A/C 的承诺会直接带到投票。',
            urgency: daysUntilElection(state) <= 1 ? 'soon' : 'normal',
            action: { type: 'tab', tab: 'people' },
          });
        }
      }
    }

    if (pending === null) {
      const c = councilOf(state);
      if (c.playerRole !== null) {
        const info = ROLE_INFO[c.playerRole];
        const progress = c.dutyProgress[c.playerRole] ?? 0;
        if (progress < c.dutyTarget) {
          steps.push({
            id: 'committee-duty',
            title: `班委履职：${info.name} ${progress}/${c.dutyTarget}`,
            detail: `${info.dutyText}（在教室/走廊等相应地点，1 AP）`,
            urgency: state.day >= (c.appointedDay[c.playerRole] ?? state.day) + 2 && progress === 0 ? 'now' : 'normal',
            action: { type: 'tab', tab: 'class' },
          });
        }
      }
    }

    if (pending === null && state.actionPoints === 0) {
      steps.push({
        id: 'advance',
        title: '本时段行动点用完了',
        detail: '时间会自动流逝；上午、下午、课后三个规则阶段开始时 AP 会恢复。跨日会结算委托逾期、NPC 自主行动并自动存档。',
        urgency: 'now',
        action: null,
      });
    } else if (pending === null && steps.length < 3 && state.actionPoints > 0) {
      const present = getPresentNpcIds(state, content);
      const actions = content.actions
        .filter((action) =>
          (action.locationIds === undefined || action.locationIds.length === 0 || action.locationIds.includes(state.locationId)),
        )
        .map((action) => action.name);
      const names = present.map((id) => state.npcs.find((npc) => npc.id === id)?.name ?? id);
      steps.push({
        id: 'daily',
        title: `在${locName}做点什么`,
        detail: `还剩 ${state.actionPoints} AP。${names.length > 0 ? `此刻在场：${names.join('、')}。` : '这里暂时没有同学。'}${actions.length > 0 ? `可用行动：${actions.join('、')}。` : ''}去「行动」看详情。`,
        urgency: 'normal',
        action: { type: 'tab', tab: 'actions' },
      });
    }
  }

  const presentIds = new Set(getPresentNpcIds(state, content));
  const currentLocationName = content.locations[state.locationId]?.name ?? state.locationId;
  const npcs: GuidanceNpc[] = state.npcs.map((npc) => {
    const plan = planForNpc(state, content, npc.id);
    const mood = getMood(state, npc.id);
    const present = presentIds.has(npc.id);
    // 午饭时 C 会来食堂同桌（不改原日程）：在场时以玩家所在地为准展示。
    return {
      id: npc.id,
      name: npc.name,
      locationName: present ? currentLocationName : plan === null ? '未知' : (content.locations[plan.locationId]?.name ?? plan.locationId),
      activity: present && state.locationId === 'cafeteria' && state.period === 'afternoon'
        ? '午饭'
        : plan === null ? '未知' : activityLabel(plan.activity),
      mood,
      moodLabel: describeMood(mood),
      present,
    };
  });

  const invitations: GuidanceInvitation[] = visibleInvitations(state).map((invitation) => {
    const locationName = content.locations[invitation.locationId]?.name ?? invitation.locationId;
    return {
      id: invitation.id,
      npcId: invitation.npcId,
      npcName: invitationNpcName(state, invitation),
      locationId: invitation.locationId,
      locationName,
      status: invitation.status === 'accepted' ? 'accepted' : 'pending',
      text: invitationText(state, content, invitation),
      adjacent: canMoveDirectly(state, content, invitation.locationId),
    };
  });

  return { steps: steps.slice(0, 6), highlights, npcs, invitations };
}
