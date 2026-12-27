/**
 * Stage 1.0.x：星露谷式连续游戏时钟（纯规则辅助，不依赖 DOM/内容）。
 *
 * - 现实时间/游戏分钟由 App 的前台 ticker 驱动（1.0.2 默认 2 秒 = 1 分钟，可在菜单调 1/2/3 秒）；本模块只做分钟换算与日程判断。
 * - 一天 07:30 到 22:00；睡觉必须在家里的床边；22:00 宵禁、时钟停在快到点处等待玩家回床。
 * - 上午/下午/课后仍是原来的三个规则时段；上课/课间/午餐/课后服务是时段内日程状态。
 * - 每节课 40 分钟 + 10 分钟课间；上午三节、下午三节。
 */
import type { GameState, Period } from './types';

export const DAY_START_CLOCK = 450; // 07:30
export const DAY_END_CLOCK = 1320; // 22:00
export const LUNCH_START_CLOCK = 690; // 11:30
export const LUNCH_END_CLOCK = 750; // 12:30
export const AFTERNOON_START_CLOCK = 810; // 13:30
export const AFTER_SCHOOL_START_CLOCK = 960; // 16:00
export const SERVICE_START_CLOCK = 1020; // 17:00
export const SCHOOL_END_CLOCK = 1080; // 18:00
export const NIGHT_START_CLOCK = 1260; // 21:00
export const SLEEP_START_CLOCK = SCHOOL_END_CLOCK;

export interface ClassSlotWindow {
  slot: 1 | 2 | 3 | 4 | 5 | 6;
  start: number;
  end: number;
}

/** 六节正式课的时间窗口（游戏分钟）。课间就是两个窗口之间的 10 分钟。 */
export const CLASS_SLOT_WINDOWS: readonly ClassSlotWindow[] = [
  { slot: 1, start: 480, end: 520 }, // 08:00–08:40
  { slot: 2, start: 530, end: 570 }, // 08:50–09:30
  { slot: 3, start: 580, end: 620 }, // 09:40–10:20
  { slot: 4, start: 810, end: 850 }, // 13:30–14:10
  { slot: 5, start: 860, end: 900 }, // 14:20–15:00
  { slot: 6, start: 910, end: 950 }, // 15:10–15:50
];

/** 日程/考试检查点：时钟跨过这些分钟时值得保存一次（不是新的 AP 结算点）。 */
export const SCHEDULE_CHECKPOINTS: readonly number[] = [
  DAY_START_CLOCK,
  480, 520, 530, 570, 580, 620, 630,
  LUNCH_START_CLOCK, LUNCH_END_CLOCK,
  AFTERNOON_START_CLOCK,
  850, 860, 900, 910, 950, 960,
  SERVICE_START_CLOCK, SCHOOL_END_CLOCK,
  NIGHT_START_CLOCK, DAY_END_CLOCK,
];

export function defaultClockForPeriod(period: Period): number {
  if (period === 'morning') return DAY_START_CLOCK;
  if (period === 'afternoon') return AFTERNOON_START_CLOCK;
  return SCHOOL_END_CLOCK;
}

export function getClockMinutes(state: Pick<GameState, 'period' | 'clockMinutes'>): number {
  const raw = state.clockMinutes;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(DAY_END_CLOCK, Math.max(0, Math.round(raw)));
  }
  return defaultClockForPeriod(state.period);
}

export function clockLabel(minutes: number): string {
  const safe = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function classSlotAt(minutes: number): ClassSlotWindow | null {
  return CLASS_SLOT_WINDOWS.find((item) => minutes >= item.start && minutes < item.end) ?? null;
}

export function isLunchWindow(minutes: number): boolean {
  return minutes >= LUNCH_START_CLOCK && minutes < LUNCH_END_CLOCK;
}

/** HUD 的“课堂”状态：显示当前日程状态；规则时段仍由 state.period 管理。 */
export function scheduleLabelAt(minutes: number): string {
  const slot = classSlotAt(minutes);
  if (slot !== null) return `第 ${slot.slot} 节课`;
  if (minutes < 480) return '到校 / 晨间';
  if (minutes >= 480 && minutes < 630) return '上午课间';
  if (minutes >= 630 && minutes < LUNCH_START_CLOCK) return '上午自由活动';
  if (minutes >= LUNCH_START_CLOCK && minutes < LUNCH_END_CLOCK) return '午餐';
  if (minutes >= LUNCH_END_CLOCK && minutes < AFTERNOON_START_CLOCK) return '午间休息';
  if (minutes >= AFTERNOON_START_CLOCK && minutes < AFTER_SCHOOL_START_CLOCK) return '下午课间';
  if (minutes >= AFTER_SCHOOL_START_CLOCK && minutes < SERVICE_START_CLOCK) return '课后活动';
  if (minutes >= SERVICE_START_CLOCK && minutes < SCHOOL_END_CLOCK) return '课后服务';
  if (minutes >= SCHOOL_END_CLOCK && minutes < NIGHT_START_CLOCK) return '已放学';
  return '夜间';
}

export function crossedScheduleCheckpoint(before: number, after: number): boolean {
  if (after <= before) return false;
  return SCHEDULE_CHECKPOINTS.some((point) => point > before && point <= after);
}

/** 晚间可主动睡觉（18:00 后）；22:00 强制。 */
export function canChooseSleep(minutes: number): boolean {
  return minutes >= SLEEP_START_CLOCK && minutes < DAY_END_CLOCK;
}
