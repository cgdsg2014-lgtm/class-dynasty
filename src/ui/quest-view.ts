/**
 * 抽屉「任务」面板：展示可接取的委托、进行中进度与期限、已完成/失约结果。
 * 接取入口在对应 NPC 的对话里（条件满足时显示【委托】选项）。
 */
import { getQuestDef, getQuestRecord, questStatusLabel, questUrgency } from '../core/quests';
import { planForNpc } from '../core/social';
import type { GameContent, GameState, QuestDef } from '../core/types';
import { el } from './dom';

const URGENCY_TEXT: Record<string, string> = {
  overdue: '已逾期（将在跨日时结算失约）',
  'due-today': '今天结束前必须完成',
  soon: '明天结束前到期',
  normal: '',
};

export function renderQuestView(container: HTMLElement, state: GameState, content: GameContent): void {
  const nodes: Array<Node | string> = [];
  nodes.push(el('h2', { className: 'pane-title', text: '同学委托' }));
  nodes.push(el('p', { className: 'hint-line', text: '委托需要你亲自找到对应同学、在对话里接下。活动、对话或小游戏会真实推进目标；到期限仍未完成会失约，影响同学的信任和后续记忆。' }));

  const active = state.quests.filter((record) => record.status === 'active');
  const finished = state.quests.filter((record) => record.status !== 'active');
  const available = content.quests.filter((def) => getQuestRecord(state, def.id) === null);

  if (active.length === 0) {
    nodes.push(el('p', { className: 'muted empty', text: '目前没有进行中的委托。' }));
  } else {
    nodes.push(el('h3', { className: 'sub-title', text: '进行中' }));
    const list = el('div', { className: 'quest-list' });
    for (const record of active) {
      const def = getQuestDef(content, record.id);
      if (def === null) continue;
      const giver = content.npcs[def.giverNpcId];
      const giverPlan = planForNpc(state, content, def.giverNpcId);
      const giverLoc = giverPlan === null ? '未知' : (content.locations[giverPlan.locationId]?.name ?? giverPlan.locationId);
      const urgency = questUrgency(record, state.day);
      list.append(
        el('div', { className: `quest-card quest-active${urgency === 'due-today' || urgency === 'overdue' ? ' is-urgent' : ''}`, dataset: { questId: def.id } }, [
          el('div', { className: 'quest-head' }, [
            el('strong', { className: 'quest-title', text: def.title }),
            el('span', { className: 'pill pill-gold', text: `进行中 · ${record.progress}/${def.objective.count}` }),
          ]),
          el('p', { className: 'quest-giver', text: `委托人：${giver?.name ?? def.giverNpcId}（此刻在${giverLoc}） · 期限：第 ${record.dueDay} 天结束前` }),
          el('p', { className: 'quest-desc', text: def.description }),
          el('p', { className: 'quest-objective', text: `目标：${def.objective.label}` }),
          el('p', { className: 'quest-reward', text: `完成奖励：${def.rewards.resultText}` }),
          ...(URGENCY_TEXT[urgency] ? [el('p', { className: 'reason', text: URGENCY_TEXT[urgency] })] : []),
        ]),
      );
    }
    nodes.push(list);
  }

  if (available.length > 0) {
    nodes.push(el('h3', { className: 'sub-title', text: '可接取的委托（在对话中接取）' }));
    const list = el('div', { className: 'quest-list' });
    for (const def of available) {
      const giver = content.npcs[def.giverNpcId];
      const giverPlan = planForNpc(state, content, def.giverNpcId);
      const location = giverPlan?.locationId;
      list.append(
        el('div', { className: 'quest-card quest-available', dataset: { questId: def.id } }, [
          el('div', { className: 'quest-head' }, [
            el('strong', { className: 'quest-title', text: def.title }),
            el('span', { className: 'pill', text: '待接取' }),
          ]),
          el('p', { className: 'quest-giver', text: `委托人：${giver?.name ?? def.giverNpcId}${location ? `（此刻在${content.locations[location]?.name ?? location}）` : ''}` }),
          el('p', { className: 'quest-desc', text: def.description }),
          el('p', { className: 'quest-objective', text: `接取后目标：${def.objective.label}（限 ${def.dueDays} 天）` }),
        ]),
      );
    }
    nodes.push(list);
  }

  if (finished.length > 0) {
    nodes.push(el('h3', { className: 'sub-title', text: '委托记录' }));
    const list = el('div', { className: 'quest-list' });
    for (const record of [...finished].reverse()) {
      const def: QuestDef | null = getQuestDef(content, record.id);
      if (def === null) continue;
      const outcome = record.status === 'completed' ? def.rewards : def.failure;
      list.append(
        el('div', { className: `quest-card quest-${record.status}`, dataset: { questId: def.id } }, [
          el('div', { className: 'quest-head' }, [
            el('strong', { className: 'quest-title', text: def.title }),
            el('span', { className: `pill${record.status === 'completed' ? ' pill-gold' : ' pill-red'}`, text: questStatusLabel(record.status) }),
          ]),
          el('p', { className: 'quest-giver', text: `委托人：${content.npcs[def.giverNpcId]?.name ?? def.giverNpcId} · ${record.status === 'completed' ? `完成于第 ${record.completedDay ?? state.day} 天` : `第 ${record.dueDay} 天到期失约`}` }),
          el('p', { className: 'quest-desc', text: outcome.resultText }),
        ]),
      );
    }
    nodes.push(list);
  }

  container.replaceChildren(...nodes);
}
