/**
 * 六场景美术与玩法布局（走廊 / 操场 / 教师办公室 / 玩家家中 / 图书馆 / 天台）。
 * 纯数据、不依赖 Phaser；每个场景独立：背景图、可通行边界、出生点、碰撞体、
 * NPC 站位、出口区域（按目的地 locationId 映射）、可点击观察物件。
 * 与 classroomLayout.ts 的 SolidRect / 坐标体系一致：512×288、脚底锚点、容差 3px/2px。
 */
import type { BoundsRect, SolidRect } from './classroomLayout';

export interface ScenePoint {
  x: number;
  y: number;
}

export interface SceneExitZone extends SolidRect {
  locationId: string;
}

export interface SceneObjectHit extends SolidRect {
  objectId: string;
}

export interface SceneLayout {
  theme: string;
  label: string;
  backgroundKey: string;
  bounds: BoundsRect;
  spawn: ScenePoint;
  solids: SolidRect[];
  spots: Record<string, ScenePoint>;
  fallbackSpots: ScenePoint[];
  exits: SceneExitZone[];
  objects: SceneObjectHit[];
  /** 该场景角色 sprite 的缩放（默认 1）；操场用 0.68 让运动场地/建筑/人物的比例更合理。 */
  characterScale?: number;
}

export const SCENE_LAYOUTS: Record<string, SceneLayout> = {
  corridor: {
    theme: 'corridor',
    label: '学校走廊',
    backgroundKey: 'scene-corridor',
    bounds: { minX: 26, maxX: 486, minY: 92, maxY: 232 },
    spawn: { x: 256, y: 206 },
    solids: [
      { x1: 25, y1: 208, x2: 50, y2: 234 }, // 左盆栽
      { x1: 463, y1: 211, x2: 490, y2: 234 }, // 右盆栽
    ],
    spots: {
      'npc-a': { x: 170, y: 150 },
      'npc-b': { x: 344, y: 158 },
      'npc-c': { x: 256, y: 178 },
    },
    fallbackSpots: [
      { x: 200, y: 206 },
      { x: 314, y: 204 },
      { x: 256, y: 138 },
      { x: 154, y: 120 },
      { x: 360, y: 120 },
      { x: 256, y: 214 },
    ],
    exits: [
      { locationId: 'classroom', x1: 60, y1: 24, x2: 124, y2: 100 },
      { locationId: 'office', x1: 212, y1: 24, x2: 276, y2: 100 },
      { locationId: 'library', x1: 376, y1: 24, x2: 440, y2: 100 },
      { locationId: 'playground', x1: 58, y1: 222, x2: 134, y2: 287 },
      // Stage 1.0.4：走廊新增食堂入口（底部，操场与家之间），不再是“只有按钮没有门”。
      { locationId: 'cafeteria', x1: 146, y1: 222, x2: 206, y2: 287 },
      { locationId: 'home', x1: 214, y1: 222, x2: 278, y2: 287 },
      { locationId: 'rooftop', x1: 372, y1: 221, x2: 440, y2: 287 },
    ],
    objects: [
      { objectId: 'corridor-trophy', x1: 130, y1: 23, x2: 206, y2: 92 },
      { objectId: 'corridor-notice', x1: 284, y1: 23, x2: 368, y2: 92 },
    ],
  },

  playground: {
    theme: 'playground',
    label: '操场',
    backgroundKey: 'scene-playground',
    // 角色缩放 0.68：人物约 22px 高，避免相对跑道/篮球场/建筑显得过大。
    characterScale: 0.68,
    bounds: { minX: 26, maxX: 490, minY: 108, maxY: 260 },
    spawn: { x: 280, y: 242 },
    solids: [
      { x1: 140, y1: 116, x2: 156, y2: 130 }, // 旗杆基座（草坪，位置在跑道上方）
      { x1: 22, y1: 140, x2: 38, y2: 152 }, // 左侧大树干
      { x1: 76, y1: 108, x2: 92, y2: 120 }, // 左侧小树干
      { x1: 470, y1: 116, x2: 488, y2: 128 }, // 右侧树干
      { x1: 70, y1: 192, x2: 80, y2: 210 }, // 左足球门（球门在端线外侧）
      { x1: 212, y1: 192, x2: 222, y2: 210 }, // 右足球门
      { x1: 370, y1: 108, x2: 420, y2: 129 }, // 长椅（已移到道路旁草坪）
      { x1: 426, y1: 112, x2: 440, y2: 130 }, // 垃圾桶
      { x1: 446, y1: 112, x2: 472, y2: 132 }, // 体育器材筐
      { x1: 295, y1: 186, x2: 309, y2: 210 }, // 左篮架底座（底线外侧）
      { x1: 488, y1: 186, x2: 502, y2: 210 }, // 右篮架底座（底线外侧）
    ],
    spots: {
      'npc-a': { x: 132, y: 182 }, // 足球场内场边
      'npc-b': { x: 372, y: 180 }, // 篮球场左半场
      'npc-c': { x: 426, y: 218 }, // 篮球场右半场
    },
    fallbackSpots: [
      { x: 280, y: 182 },
      { x: 240, y: 170 },
      { x: 280, y: 214 },
      { x: 200, y: 232 },
      { x: 400, y: 174 },
      { x: 352, y: 232 },
    ],
    exits: [
      { locationId: 'corridor', x1: 258, y1: 260, x2: 356, y2: 287 },
    ],
    objects: [
      { objectId: 'playground-hoop', x1: 294, y1: 184, x2: 324, y2: 212 },
      { objectId: 'playground-hoop', x1: 472, y1: 184, x2: 502, y2: 212 },
      { objectId: 'playground-flag', x1: 136, y1: 16, x2: 200, y2: 130 },
      { objectId: 'playground-building', x1: 184, y1: 40, x2: 500, y2: 112 },
    ],
  },

  office: {
    theme: 'office',
    label: '教师办公室',
    backgroundKey: 'scene-office',
    bounds: { minX: 28, maxX: 484, minY: 72, maxY: 260 },
    spawn: { x: 256, y: 230 },
    solids: [
      { x1: 40, y1: 76, x2: 180, y2: 158 }, // 左办公桌 + 座椅
      { x1: 332, y1: 72, x2: 472, y2: 154 }, // 右办公桌 + 座椅
      { x1: 24, y1: 166, x2: 76, y2: 250 }, // 文件柜
      { x1: 30, y1: 110, x2: 58, y2: 162 }, // 饮水机
      { x1: 454, y1: 150, x2: 492, y2: 250 }, // 办公室书架
      { x1: 190, y1: 236, x2: 204, y2: 268 }, // 门口伞桶
    ],
    spots: {
      'npc-a': { x: 170, y: 190 },
      'npc-b': { x: 356, y: 190 },
      'npc-c': { x: 256, y: 134 },
    },
    fallbackSpots: [
      { x: 256, y: 202 },
      { x: 148, y: 218 },
      { x: 360, y: 218 },
      { x: 220, y: 114 },
      { x: 292, y: 114 },
      { x: 256, y: 170 },
    ],
    exits: [
      { locationId: 'corridor', x1: 230, y1: 248, x2: 282, y2: 287 },
    ],
    objects: [
      { objectId: 'office-desk', x1: 42, y1: 102, x2: 178, y2: 158 },
      { objectId: 'office-files', x1: 24, y1: 166, x2: 76, y2: 250 },
      { objectId: 'office-bookshelf', x1: 454, y1: 150, x2: 492, y2: 250 },
    ],
  },

  home: {
    theme: 'home',
    label: '玩家家中',
    backgroundKey: 'scene-home',
    bounds: { minX: 26, maxX: 486, minY: 72, maxY: 260 },
    spawn: { x: 256, y: 230 },
    solids: [
      { x1: 30, y1: 92, x2: 154, y2: 198 }, // 床
      { x1: 158, y1: 114, x2: 198, y2: 156 }, // 床头柜
      { x1: 328, y1: 102, x2: 472, y2: 174 }, // 书桌 + 电脑 + 椅子
      { x1: 450, y1: 166, x2: 492, y2: 252 }, // 衣柜
      { x1: 22, y1: 202, x2: 74, y2: 268 }, // 书架
      { x1: 288, y1: 222, x2: 316, y2: 256 }, // 盆栽
    ],
    spots: {
      'npc-a': { x: 190, y: 206 },
      'npc-b': { x: 256, y: 184 },
      'npc-c': { x: 378, y: 196 },
    },
    fallbackSpots: [
      { x: 220, y: 208 },
      { x: 330, y: 190 },
      { x: 104, y: 222 },
      { x: 300, y: 198 },
      { x: 256, y: 132 },
      { x: 390, y: 224 },
    ],
    exits: [
      { locationId: 'corridor', x1: 230, y1: 248, x2: 282, y2: 287 },
    ],
    objects: [
      { objectId: 'home-bed', x1: 30, y1: 92, x2: 154, y2: 198 },
      { objectId: 'home-computer', x1: 350, y1: 88, x2: 472, y2: 174 },
      { objectId: 'home-bookshelf', x1: 22, y1: 202, x2: 74, y2: 262 },
    ],
  },

  library: {
    theme: 'library',
    label: '图书馆',
    backgroundKey: 'scene-library',
    bounds: { minX: 38, maxX: 474, minY: 70, maxY: 260 },
    spawn: { x: 256, y: 230 },
    solids: [
      { x1: 44, y1: 68, x2: 170, y2: 116 }, // 左侧矮书柜
      { x1: 342, y1: 68, x2: 468, y2: 116 }, // 右侧矮书柜
      { x1: 224, y1: 70, x2: 288, y2: 122 }, // 地球仪 / 目录柜
      { x1: 72, y1: 116, x2: 216, y2: 206 }, // 阅读桌 A + 座椅
      { x1: 296, y1: 116, x2: 440, y2: 206 }, // 阅读桌 B + 座椅
      { x1: 42, y1: 232, x2: 74, y2: 262 }, // 左下盆栽
      { x1: 440, y1: 232, x2: 472, y2: 262 }, // 右下盆栽
    ],
    spots: {
      'npc-a': { x: 256, y: 132 },
      'npc-b': { x: 126, y: 224 },
      'npc-c': { x: 394, y: 224 },
    },
    fallbackSpots: [
      { x: 256, y: 162 },
      { x: 200, y: 222 },
      { x: 312, y: 222 },
      { x: 256, y: 216 },
      { x: 196, y: 218 },
      { x: 320, y: 218 },
    ],
    exits: [
      { locationId: 'corridor', x1: 230, y1: 248, x2: 282, y2: 287 },
    ],
    objects: [
      { objectId: 'library-shelf', x1: 44, y1: 68, x2: 170, y2: 116 },
      { objectId: 'library-globe', x1: 224, y1: 70, x2: 288, y2: 122 },
      { objectId: 'library-table', x1: 72, y1: 130, x2: 216, y2: 206 },
    ],
  },

  cafeteria: {
    theme: 'cafeteria',
    label: '食堂',
    backgroundKey: 'scene-cafeteria',
    bounds: { minX: 26, maxX: 486, minY: 60, maxY: 262 },
    spawn: { x: 256, y: 236 },
    solids: [
      { x1: 146, y1: 92, x2: 370, y2: 136 }, // 取餐台
      { x1: 58, y1: 170, x2: 162, y2: 214 }, // 1 号餐桌 + 凳子
      { x1: 350, y1: 170, x2: 454, y2: 214 }, // 2 号餐桌 + 凳子
      { x1: 238, y1: 166, x2: 274, y2: 206 }, // 桌间盆栽
      { x1: 22, y1: 196, x2: 60, y2: 260 }, // 左盆栽
      { x1: 464, y1: 196, x2: 494, y2: 260 }, // 右盆栽
    ],
    spots: {
      'npc-a': { x: 110, y: 154 },
      'npc-b': { x: 400, y: 154 },
      'npc-c': { x: 256, y: 156 },
    },
    fallbackSpots: [
      { x: 210, y: 150 },
      { x: 304, y: 150 },
      { x: 256, y: 218 },
      { x: 196, y: 232 },
      { x: 316, y: 232 },
      { x: 256, y: 246 },
    ],
    exits: [
      { locationId: 'corridor', x1: 224, y1: 250, x2: 284, y2: 278 },
    ],
    objects: [
      { objectId: 'cafeteria-counter', x1: 146, y1: 92, x2: 370, y2: 136 },
      { objectId: 'cafeteria-menu', x1: 180, y1: 8, x2: 332, y2: 79 },
      { objectId: 'cafeteria-table', x1: 58, y1: 170, x2: 162, y2: 214 },
      { objectId: 'cafeteria-table-2', x1: 350, y1: 170, x2: 454, y2: 214 },
    ],
  },

  rooftop: {
    theme: 'rooftop',
    label: '天台',
    backgroundKey: 'scene-rooftop',
    bounds: { minX: 24, maxX: 488, minY: 148, maxY: 260 },
    spawn: { x: 256, y: 230 },
    solids: [
      { x1: 30, y1: 150, x2: 124, y2: 224 }, // 水塔
      { x1: 336, y1: 146, x2: 460, y2: 203 }, // 通风机组
      { x1: 464, y1: 198, x2: 482, y2: 214 }, // 天线底座
      { x1: 404, y1: 210, x2: 488, y2: 243 }, // 长椅
      { x1: 32, y1: 234, x2: 64, y2: 262 }, // 左侧盆栽
      { x1: 300, y1: 236, x2: 332, y2: 262 }, // 右侧盆栽
    ],
    spots: {
      'npc-a': { x: 256, y: 170 },
      'npc-b': { x: 174, y: 214 },
      'npc-c': { x: 340, y: 214 },
    },
    fallbackSpots: [
      { x: 170, y: 188 },
      { x: 256, y: 206 },
      { x: 330, y: 186 },
      { x: 104, y: 234 },
      { x: 376, y: 232 },
      { x: 256, y: 220 },
    ],
    exits: [
      { locationId: 'corridor', x1: 230, y1: 248, x2: 282, y2: 287 },
    ],
    objects: [
      { objectId: 'rooftop-tank', x1: 30, y1: 146, x2: 124, y2: 224 },
      { objectId: 'rooftop-vent', x1: 336, y1: 146, x2: 460, y2: 203 },
      { objectId: 'rooftop-bench', x1: 404, y1: 210, x2: 488, y2: 243 },
    ],
  },
};
