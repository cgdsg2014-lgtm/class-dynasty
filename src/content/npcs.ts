import type { NpcDef, Period, ScheduleEntry } from '../core/types';
import { GAME_CONFIG } from './config';

/** NPC 的日程模板：每个时段固定去一个地点，按 5 天循环。 */
interface ScheduleTemplate {
  morning: string;
  afternoon: string;
  afterSchool: string;
}

/** 为一周（daysPerWeek 天）× 3 个时段生成日程条目。 */
function buildSchedule(template: ScheduleTemplate): ScheduleEntry[] {
  const periods: readonly Period[] = ['morning', 'afternoon', 'afterSchool'];
  const schedule: ScheduleEntry[] = [];
  for (let weekday = 0; weekday < GAME_CONFIG.daysPerWeek; weekday += 1) {
    for (const period of periods) {
      schedule.push({ weekday, period, locationId: template[period] });
    }
  }
  return schedule;
}

/**
 * 班级里的三位同学（沿用项目既有的同学A/B/C与既定日程）。
 * style 只决定他们在班级事务里的关注点；respect 是同学对玩家能力/担当的初始认可。
 */
export const NPCS: Record<string, NpcDef> = {
  'npc-a': {
    id: 'npc-a',
    name: '同学A',
    role: '同班同学 · 学风派',
    description: '坐在你附近的同班同学。做事认真，重视学习氛围，也看重答应过的事。',
    initial: { affinity: 50, trust: 50, clout: 40, respect: 55 },
    style: 'scholar',
    schedule: buildSchedule({
      morning: 'classroom',
      afternoon: 'library',
      afterSchool: 'playground',
    }),
    dialogueId: 'dialogue-npc-a',
  },
  'npc-b': {
    id: 'npc-b',
    name: '同学B',
    role: '同班同学 · 竞选对手',
    description: '在班里挺有话题度的同班同学，好胜、善于带动气氛，这次要和你竞选班长。',
    initial: { affinity: 35, trust: 45, clout: 55, respect: 42 },
    style: 'politician',
    schedule: buildSchedule({
      morning: 'classroom',
      afternoon: 'classroom',
      afterSchool: 'corridor',
    }),
    dialogueId: 'dialogue-npc-b',
  },
  'npc-c': {
    id: 'npc-c',
    name: '同学C',
    role: '同班同学 · 公正派',
    description: '课间常在走廊活动的同班同学，安静、观察细致，最在意公平和坦诚。',
    initial: { affinity: 45, trust: 55, clout: 35, respect: 50 },
    style: 'mediator',
    schedule: buildSchedule({
      morning: 'corridor',
      afternoon: 'playground',
      afterSchool: 'classroom',
    }),
    dialogueId: 'dialogue-npc-c',
  },
};
