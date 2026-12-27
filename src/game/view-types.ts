/**
 * Phaser 场景与 DOM 控制器之间的数据契约（松耦合）。
 *
 * App 通过 window 事件把当前状态快照成 CampusView 发给场景；
 * 场景通过 window 事件把「点击 NPC / 点击出口」的意图发回 App。
 * 两边都不直接调用对方的类，也不在场景里做任何规则判断。
 */

/** 场景与 DOM 共用的 window 事件名。 */
export const CAMPUS_EVENTS = {
  /** 场景 create() 结束、已准备好接收视图。 */
  ready: 'campus:ready',
  /** App → 场景：当前地点的视图数据（CampusView）。 */
  view: 'campus:view',
  /** 场景 ↔ App：玩家坐下/站起；detail = { seatId: string | null }。 */
  seat: 'campus:seat',
  /** 场景 → App：玩家点击/靠近并按 E 触发某个 NPC；detail = { npcId }。 */
  npc: 'campus:npc',
  /** 场景 → App：玩家点击某个出口标记；detail = { locationId }。 */
  exit: 'campus:exit',
  /** 场景 → App：玩家点击/靠近可互动物件（教室/走廊/各场景的家具、设备）；detail = { objectId }。 */
  object: 'campus:object',
  /** 场景 → App：玩家是否靠近床（用于“必须到床附近才能睡觉”）；detail = { objectId: 'home-bed' | null }。 */
  proximity: 'campus:proximity',
} as const;

export interface CampusNpcView {
  id: string;
  name: string;
}

export interface CampusExitView {
  id: string;
  name: string;
}

/**
 * 场景渲染一帧所需的全部数据（只读快照）。
 * 规则状态（好感/信任/行动点等）不进入场景，保持场景「纯表现」。
 */
export interface CampusView {
  locationId: string;
  /** 地点主题：classroom / corridor / playground / library / rooftop 等。 */
  theme: string;
  locationName: string;
  /** 当前在场 NPC（按内容顺序）。 */
  npcs: CampusNpcView[];
  /** 当前地点的相邻出口（按内容顺序）。 */
  exits: CampusExitView[];
  /** 玩家当前坐着的教室座位 id；null = 站立（不持久化到存档）。 */
  playerSeatId: string | null;
}

export interface CampusNpcEventDetail {
  npcId: string;
}

export interface CampusExitEventDetail {
  locationId: string;
}

export interface CampusObjectEventDetail {
  objectId: string;
}

export interface CampusProximityEventDetail {
  /** 当前靠近的可睡觉互动物件；null=不在床附近。 */
  objectId: 'home-bed' | null;
}
