/**
 * 上下课与课堂状态（纯规则/纯表现辅助，不写入存档）：
 * - 上午/下午为上课时段，放学后为课后；
 * - 班主任在教室内上课时站在讲台；
 * - 时段推进时产生上课铃/课间铃/放学铃提示，供 UI 与记录使用。
 */
import { clampValue } from './defaults';
import { addChronicle } from './social';
import type { GameState, Period } from './types';

export type ClassBellKind = 'start' | 'break' | 'dismiss';

export interface ClassBellNotice {
  kind: ClassBellKind;
  title: string;
  text: string;
}

export function isLessonTime(period: Period): boolean {
  return period === 'morning' || period === 'afternoon';
}

export function classPhaseLabel(period: Period): string {
  return isLessonTime(period) ? '上课中' : '放学后';
}

/** 班主任此刻是否在教室讲台上：只有上课时段、玩家也在教室时可见。 */
export function teacherAtPodium(state: Pick<GameState, 'locationId' | 'period' | 'finished'>): boolean {
  return !state.finished && state.locationId === 'classroom' && isLessonTime(state.period);
}

/** 时段推进时的铃声/课堂提示；跨日与同日切换分别对应上课、课间、放学。 */
export function getClassBell(before: Pick<GameState, 'day' | 'period' | 'finished'>, after: Pick<GameState, 'day' | 'period' | 'finished'>): ClassBellNotice | null {
  if (after.finished) return null;
  if (after.day > before.day) {
    return {
      kind: 'start',
      title: '上课铃',
      text: '上课铃响了，班主任走进教室，站到讲台前。新一天的课开始了。',
    };
  }
  if (after.day === before.day && before.period === 'morning' && after.period === 'afternoon') {
    return {
      kind: 'break',
      title: '下课铃',
      text: '上午的课结束了。班主任在讲台上整理教案，课间休息后，下午的课马上开始。',
    };
  }
  if (after.day === before.day && before.period === 'afternoon' && after.period === 'afterSchool') {
    return {
      kind: 'dismiss',
      title: '放学铃',
      text: '下午的课结束了。班主任站在讲台上交代完值日安排，同学们陆续离开教室。',
    };
  }
  return null;
}


/**
 * 下课时仍未就座的课堂纪律提醒：
 * 只在上课时间（上午/下午）且玩家结束时仍在教室里触发。
 * 由 advancePeriod 的 options.playerSeated === false 时调用。
 */
export function applyClassroomStandingPenalty(
  state: GameState,
  period: Period,
): { state: GameState; note: string } | null {
  if (period === 'afterSchool') return null;
  const label = period === 'morning' ? '上午' : '下午';
  const note = `第 ${state.day} 天${label}：上课时没有坐在座位上，班主任提醒你下次课前回到座位。`;
  let next: GameState = {
    ...state,
    school: {
      ...state.school,
      discipline: clampValue(state.school.discipline - 1),
      teacherNotes: [...state.school.teacherNotes, note].slice(-14),
    },
    reputation: {
      ...state.reputation,
      leadership: clampValue(state.reputation.leadership - 1),
    },
  };
  next = addChronicle(next, 'player', note);
  return { state: next, note };
}
