/**
 * 教室样板场景的纯数据布局与通行判定（不依赖 Phaser，可在 Node 中单测）。
 *
 * 坐标系为 512×288 像素（16px 瓦片网格），所有坐标是地图像素：
 * - 玩家/NPC 脚底坐标；
 * - 家具/墙体占位为 SolidRect。
 * 这些数据只用于视觉表现与碰撞，不影响游戏规则或存档。
 */

export interface SolidRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BoundsRect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Point2 {
  x: number;
  y: number;
}

export const CLASSROOM_BOUNDS: BoundsRect = { minX: 20, maxX: 491, minY: 52, maxY: 266 };
export const CLASSROOM_SPAWN: Point2 = { x: 256, y: 238 };

/** 8 套课桌椅：左右各两列 × 上下两排，中间留出主通道。 */
export const DESK_POSITIONS: Point2[] = [];
for (const x of [52, 116, 348, 412]) {
  for (const y of [112, 194]) DESK_POSITIONS.push({ x, y });
}

export const CLASSROOM_SOLIDS: SolidRect[] = [
  { x1: 228, y1: 52, x2: 284, y2: 80 }, // 讲台
  { x1: 22, y1: 52, x2: 52, y2: 74 }, // 矮柜
  { x1: 462, y1: 224, x2: 490, y2: 270 }, // 书架
  { x1: 24, y1: 244, x2: 44, y2: 266 }, // 盆栽
  { x1: 470, y1: 62, x2: 495, y2: 112 }, // 公告栏
];
for (const desk of DESK_POSITIONS) {
  CLASSROOM_SOLIDS.push({ x1: desk.x, y1: desk.y, x2: desk.x + 48, y2: desk.y + 22 });
  CLASSROOM_SOLIDS.push({
    x1: desk.x + 17,
    y1: desk.y + 23,
    x2: desk.x + 31,
    y2: desk.y + 38,
  });
}

/** NPC 站位（脚底）。npc-c 站在讲台右侧；其余站在中间通道两侧。 */
export const CLASSROOM_SPOTS: Record<string, Point2> = {
  'npc-a': { x: 166, y: 156 },
  'npc-b': { x: 334, y: 156 },
  'npc-c': { x: 300, y: 92 },
};

/** 未知 NPC id 的备用站位（同样位于可通行区域）。 */
export const CLASSROOM_FALLBACK_SPOTS: Point2[] = [
  { x: 190, y: 92 },
  { x: 256, y: 92 },
  { x: 310, y: 168 },
  { x: 190, y: 168 },
  { x: 256, y: 168 },
];

/** 教室座位：每张课桌对应一把椅子（位于桌后/下方）；讲台/黑板在教室上方，学生朝上坐。
 *  v3.1 角色：坐姿帧 16×22（头+躯干）。讲台/黑板在上方，学生朝上坐；
 *  y = desk.y + 31（人物略上移，让头/肩从椅背后露出），
 *  depth = desk.y + 37：高于课桌 depth（desk.y + 22）、低于椅子 depth（desk.y + 38）——
 *  人物在椅子下面/后面，椅子贴图盖在人物下半身；角色默认朝上（面向讲台/黑板），玩家靠近时才转向玩家。 */
export interface ClassroomSeat extends Point2 {
  id: string;
  npcId: string | null;
  deskIndex: number;
  /** 渲染深度；必须小于椅子 depth（desk.y + 38）且大于课桌 depth（desk.y + 22）。 */
  depth: number;
}

export const NPC_SEAT_BY_ID: Record<string, string> = {
  'npc-a': 'seat-2', // 课桌 (116,112)，左内侧
  'npc-b': 'seat-4', // 课桌 (348,112)，右内侧
  'npc-c': 'seat-3', // 课桌 (116,194)
};

export const CLASSROOM_SEATS: ClassroomSeat[] = DESK_POSITIONS.map((desk, index) => {
  const id = `seat-${index}`;
  return {
    id,
    npcId: Object.entries(NPC_SEAT_BY_ID).find(([, seatId]) => seatId === id)?.[0] ?? null,
    x: desk.x + 24,
    y: desk.y + 31,
    deskIndex: index,
    depth: desk.y + 37,
  };
});

/** 取某 NPC 在教室里的固定座位；找不到返回 undefined（场景会退回通道站位）。 */
export function getSeatForNpc(npcId: string): ClassroomSeat | undefined {
  const seatId = NPC_SEAT_BY_ID[npcId];
  if (seatId === undefined) return undefined;
  return CLASSROOM_SEATS.find((seat) => seat.id === seatId);
}

/** 可点击观察的物件区域（黑板、公告栏、讲台）。 */
export const CLASSROOM_OBJECTS: Array<{ objectId: string } & SolidRect> = [
  { objectId: 'blackboard', x1: 168, y1: 2, x2: 344, y2: 46 },
  { objectId: 'notice-board', x1: 470, y1: 62, x2: 495, y2: 112 },
  { objectId: 'podium', x1: 228, y1: 52, x2: 284, y2: 80 },
];

/** 教室的门（出口）触发区域。 */
export const CLASSROOM_DOOR_ZONE: SolidRect = { x1: 232, y1: 252, x2: 280, y2: 288 };

/** 统一通行判定：脚底点必须在边界内，且不与任何 solid 相交（带玩家半径容差）。 */
export function isWalkable(
  x: number,
  y: number,
  solids: readonly SolidRect[],
  bounds: BoundsRect,
): boolean {
  if (x < bounds.minX || x > bounds.maxX) return false;
  if (y < bounds.minY || y > bounds.maxY) return false;
  for (const solid of solids) {
    if (x > solid.x1 - 3 && x < solid.x2 + 3 && y > solid.y1 - 2 && y < solid.y2 + 2) {
      return false;
    }
  }
  return true;
}

export function isClassroomWalkable(x: number, y: number): boolean {
  return isWalkable(x, y, CLASSROOM_SOLIDS, CLASSROOM_BOUNDS);
}
