/**
 * Stage 3 视觉升级 — Phaser 场景：
 * 教室（午后·墨绿书院）+ 六个扩展场景（走廊/操场/办公室/家中/图书馆/天台）；全部原创程序绘制像素美术。
 *
 * 数据契约（window 自定义事件，见 view-types.ts）：
 * - 监听 campus:view（CampusView）重建场景；
 * - 点击 NPC / 靠近按 E → campus:npc { npcId }；
 * - 点击门/出口 → campus:exit { locationId }；
 * - 点击黑板/公告栏/讲台 → campus:object { objectId }（仅视觉/提示，不影响规则）。
 *
 * 所有美术资源都在 public/assets/art/ 下（本地文件）。场景/家具由 scripts/art/ 下的 Pillow 程序原创绘制
 * （generate_classroom_art_v2.py / generate_scenes_v4.py）；角色与头像为 v10：由用户确认的 GPT 角色行走精灵表
 * 处理而来的 96×128 sprites、96×88 坐姿与 96×96 头像（来源 docs/review/characters-v10-walk/，记录见
 * docs/CHARACTER_ART_V10_WALK.md）。
 * 逻辑仍完全由 DOM 控制器调用 core 完成，本场景不读写游戏状态。
 */

import * as Phaser from 'phaser';
import {
  CLASSROOM_BOUNDS,
  CLASSROOM_DOOR_ZONE,
  CLASSROOM_FALLBACK_SPOTS,
  CLASSROOM_OBJECTS,
  CLASSROOM_SEATS,
  CLASSROOM_SOLIDS,
  CLASSROOM_SPAWN,
  CLASSROOM_SPOTS,
  DESK_POSITIONS,
  type ClassroomSeat,
  getSeatForNpc,
  isWalkable,
  type SolidRect,
} from './classroomLayout';
import { SCENE_LAYOUTS, type SceneLayout } from './sceneLayouts';
import { CAMPUS_EVENTS, type CampusView } from './view-types';

export const CAMPUS_WIDTH = 512;
export const CAMPUS_HEIGHT = 288;
/** 场景内部渲染倍率：画布 1024×576 + 相机 zoom 2，世界坐标仍为 512×288；
 *  角色贴图为 32×64，渲染时以 0.5 的世界缩放绘制，最终在画布上 1:1 呈现 32×64 原生像素。 */
export const CAMPUS_RENDER_ZOOM = 4;
/** 角色贴图相对世界逻辑尺寸的缩放（96×128 贴图 → 24×32 世界单位；高度与原 32 对齐）。 */
export const CHARACTER_TEXTURE_SCALE = 0.25;

const PLAYER_SPEED = 92;
const OTHER_SPAWN = { x: 256, y: 226 };
const OTHER_BOUNDS = { minX: 26, maxX: 486, minY: 62, maxY: 244 };

const FONT_FAMILY =
  '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Source Han Sans SC", system-ui, sans-serif';

type Direction = 'down' | 'left' | 'right' | 'up';
type MoveKey = Direction | 'interact';

const DIRECTION_ROWS: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
const CHARACTER_IDS = ['player', 'npc-a', 'npc-b', 'npc-c'] as const;
const NPC_FALLBACK_IDS = ['npc-a', 'npc-b', 'npc-c'] as const;

const OTHER_SPOTS: Array<{ x: number; y: number }> = [
  { x: 170, y: 186 },
  { x: 342, y: 186 },
  { x: 256, y: 142 },
  { x: 150, y: 142 },
  { x: 362, y: 142 },
];

interface NpcHit {
  npcId: string;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Sprite;
  spriteId: string;
  facing: Direction;
  /** 坐在教室椅子上（使用坐姿 sheet）；depth = y，比椅子 depth 大 1px，画在椅子之上。 */
  seated: boolean;
  /** 该角色在本场景的显示缩放（教室 1；操场 characterScale=0.68）。 */
  scale: number;
}

interface ObjectHit {
  objectId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface ExitZone {
  locationId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

type Interactable =
  | { kind: 'npc'; npcId: string; x: number; y: number }
  | { kind: 'object'; objectId: string; x: number; y: number }
  | { kind: 'exit'; locationId: string; x: number; y: number }
  | { kind: 'seat'; seatId: string; x: number; y: number };

const THEME_STYLE: Record<string, { wall: number; floor: number; floorAlt: number; accent: number; label: string }> = {
  corridor: { wall: 0xe9dfc8, floor: 0xd9c9a7, floorAlt: 0xd0be98, accent: 0x8a9a86, label: '走廊' },
  playground: { wall: 0xd9e7c6, floor: 0xb9cf9e, floorAlt: 0xaec595, accent: 0x7fa06e, label: '操场' },
  library: { wall: 0xe6d8c0, floor: 0xc9b28c, floorAlt: 0xbda57e, accent: 0x8a6a4a, label: '图书馆' },
  cafeteria: { wall: 0xedd9b4, floor: 0xc9c59f, floorAlt: 0xbcb88f, accent: 0x4b7a60, label: '食堂' },
  rooftop: { wall: 0xb9c4cc, floor: 0xc9c7bd, floorAlt: 0xbdbab0, accent: 0x8a9aa4, label: '天台' },
};

export class CampusScene extends Phaser.Scene {
  private view: CampusView | null = null;
  private currentLocationId: string | null = null;
  /** 玩家是否靠近家中的床（用于睡觉限制）。 */
  private nearBed = false;
  private isClassroom = true;
  /** 当主题属于新美术场景（走廊/操场/办公室/家中/图书馆/天台）时的布局。 */
  private sceneLayout: SceneLayout | null = null;
  private bounds = CLASSROOM_BOUNDS;
  private solids: SolidRect[] = [];
  private worldObjects: Phaser.GameObjects.GameObject[] = [];
  private npcHits: NpcHit[] = [];
  private objectHits: ObjectHit[] = [];
  private exitZones: ExitZone[] = [];
  /** 当前可选座位（已排除在场 NPC 的固定座位）；玩家自己的座位在坐下时也保留可点击。 */
  private seatHits: ClassroomSeat[] = [];
  /** 玩家当前坐着的座位；运行时由场景维护并同步给 App。 */
  private playerSeatId: string | null = null;
  private player!: Phaser.GameObjects.Sprite;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private prompt!: Phaser.GameObjects.Image;
  private playerDir: Direction = 'down';
  private playerAnimKey = '';
  private moveTarget: { x: number; y: number } | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private keys: Record<MoveKey, Phaser.Input.Keyboard.Key> | null = null;

  private readonly handleViewEvent = (event: Event): void => {
    const detail = (event as CustomEvent<CampusView | undefined>).detail;
    if (detail === undefined || detail === null) return;
    if (
      typeof detail.locationId !== 'string' ||
      typeof detail.theme !== 'string' ||
      !Array.isArray(detail.npcs) ||
      !Array.isArray(detail.exits)
    ) {
      return;
    }
    this.applyView(detail);
  };

  constructor() {
    super('CampusScene');
  }

  preload(): void {
    this.load.image('classroom-bg', 'assets/art/classroom/room-classroom.png');
    this.load.image('prop-desk', 'assets/art/props/desk.png');
    this.load.image('prop-chair', 'assets/art/props/chair.png');
    this.load.image('prop-podium', 'assets/art/props/podium.png');
    this.load.image('prop-cabinet', 'assets/art/props/cabinet.png');
    this.load.image('prop-bookshelf', 'assets/art/props/bookshelf.png');
    this.load.image('prop-plant', 'assets/art/props/plant.png');
    this.load.image('ui-prompt-e', 'assets/art/ui/prompt-e.png');
    // 六场景美术（每个场景独立背景 + 独立布局，见 sceneLayouts.ts）
    for (const layout of Object.values(SCENE_LAYOUTS)) {
      this.load.image(layout.backgroundKey, `assets/art/scenes/${layout.theme}.png`);
    }
    for (const id of CHARACTER_IDS) {
      // v10 角色（GPT 行走精灵表，4 方向 × 4 帧）：96×128 站立帧（384×512 sheet；头像 96×96 独立加载）
      this.load.spritesheet(`char-${id}`, `assets/art/chars/${id}.png`, {
        frameWidth: 96,
        frameHeight: 128,
      });
      // 坐姿 sheet（从站立 sheet 裁顶部 88px：头+躯干，96×88/帧）
      this.load.spritesheet(`sit-${id}`, `assets/art/chars/sit-${id}.png`, {
        frameWidth: 96,
        frameHeight: 88,
      });
    }
  }

  create(): void {
    this.view = null;
    this.currentLocationId = null;
    this.nearBed = false;
    this.worldObjects = [];
    this.npcHits = [];
    this.objectHits = [];
    this.exitZones = [];
    this.seatHits = [];
    this.playerSeatId = null;
    this.solids = [];
    this.moveTarget = null;
    this.cursors = null;
    this.keys = null;
    this.playerDir = 'down';
    this.playerAnimKey = '';

    // 以 4× 画布 + 4× 相机缩放渲染：世界坐标仍为 512×288，角色 96×128 贴图可 1:1 显示原生细节
    this.cameras.main.setZoom(CAMPUS_RENDER_ZOOM);
    this.cameras.main.setBounds(0, 0, CAMPUS_WIDTH, CAMPUS_HEIGHT);

    this.createAnimations();
    this.createPlayer();

    const keyboard = this.input.keyboard;
    if (keyboard !== null) {
      this.cursors = keyboard.createCursorKeys();
      this.keys = keyboard.addKeys({
        up: 'W',
        down: 'S',
        left: 'A',
        right: 'D',
        interact: 'E',
      }) as Record<MoveKey, Phaser.Input.Keyboard.Key>;
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.handlePointer(pointer));

    window.addEventListener(CAMPUS_EVENTS.view, this.handleViewEvent);
    this.events.once('shutdown', () => {
      window.removeEventListener(CAMPUS_EVENTS.view, this.handleViewEvent);
    });

    window.dispatchEvent(new CustomEvent(CAMPUS_EVENTS.ready));
  }

  override update(_time: number, delta: number): void {
    if (this.view === null) return;
    const dt = Math.min(delta, 50) / 1000;

    let vx = 0;
    let vy = 0;
    if (this.cursors !== null) {
      if (this.cursors.left.isDown) vx -= 1;
      if (this.cursors.right.isDown) vx += 1;
      if (this.cursors.up.isDown) vy -= 1;
      if (this.cursors.down.isDown) vy += 1;
    }
    if (this.keys !== null) {
      if (this.keys.left.isDown) vx -= 1;
      if (this.keys.right.isDown) vx += 1;
      if (this.keys.up.isDown) vy -= 1;
      if (this.keys.down.isDown) vy += 1;
    }

    // 坐着时：方向键或 E 先起身；点击地面由 handlePointer 先站起再走过去。
    if (this.playerSeatId !== null) {
      const wantsMove = vx !== 0 || vy !== 0;
      if (wantsMove || (this.keys !== null && Phaser.Input.Keyboard.JustDown(this.keys.interact))) {
        this.standPlayer(true);
        this.moveTarget = null;
      }
      this.updateNpcFacing();
      this.updatePrompt(null);
      return;
    }

    let moved = false;
    if (vx !== 0 || vy !== 0) {
      this.moveTarget = null;
      const length = Math.hypot(vx, vy);
      this.playerDir = this.directionFromVector(vx, vy);
      moved = this.tryMove((vx / length) * PLAYER_SPEED * dt, (vy / length) * PLAYER_SPEED * dt);
    } else if (this.moveTarget !== null) {
      const dx = this.moveTarget.x - this.player.x;
      const dy = this.moveTarget.y - this.player.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= 0.8) {
        this.moveTarget = null;
      } else {
        this.playerDir = this.directionFromVector(dx, dy);
        const step = Math.min(distance, PLAYER_SPEED * dt);
        moved = this.tryMove((dx / distance) * step, (dy / distance) * step);
        if (!moved) this.moveTarget = null;
      }
    }

    this.setPlayerAnimation(moved);
    this.playerShadow.setPosition(this.player.x, this.player.y - 1);
    this.playerShadow.setDepth(this.player.y - 0.4);
    this.player.setDepth(this.player.y);

    this.updateNpcFacing();
    const target = this.nearestInteractable();
    this.updatePrompt(target);
    this.updateBedProximity();

    if (target !== null && this.keys !== null && Phaser.Input.Keyboard.JustDown(this.keys.interact)) {
      this.triggerInteractable(target);
    }
  }

  // -------------------------------------------------------------------------
  // 资源与动画
  // -------------------------------------------------------------------------

  private createAnimations(): void {
    for (const id of CHARACTER_IDS) {
      const key = `char-${id}`;
      for (const direction of ['down', 'left', 'right', 'up'] as Direction[]) {
        const base = DIRECTION_ROWS[direction] * 4;
        const idleKey = `${key}-idle-${direction}`;
        if (!this.anims.exists(idleKey)) {
          this.anims.create({
            key: idleKey,
            frames: [
              { key, frame: base },
              { key, frame: base + 2 },
            ],
            frameRate: 1.7,
            repeat: -1,
          });
        }
        const walkKey = `${key}-walk-${direction}`;
        if (!this.anims.exists(walkKey)) {
          this.anims.create({
            key: walkKey,
            frames: [
              { key, frame: base + 1 },
              { key, frame: base },
              { key, frame: base + 3 },
              { key, frame: base },
            ],
            frameRate: 8,
            repeat: -1,
          });
        }
        const sitKey = `sit-${id}`;
        const sitIdleKey = `${key}-sit-idle-${direction}`;
        if (!this.anims.exists(sitIdleKey)) {
          this.anims.create({
            key: sitIdleKey,
            frames: [
              { key: sitKey, frame: base },
              { key: sitKey, frame: base + 2 },
            ],
            frameRate: 1.7,
            repeat: -1,
          });
        }
      }
    }
  }

  private createPlayer(): void {
    this.playerShadow = this.add
      .ellipse(CLASSROOM_SPAWN.x, CLASSROOM_SPAWN.y - 1, 16, 4, 0x1f2d26, 0.3)
      .setDepth(CLASSROOM_SPAWN.y - 0.4)
      .setVisible(false);
    this.player = this.add
      .sprite(CLASSROOM_SPAWN.x, CLASSROOM_SPAWN.y, 'char-player', 0)
      .setOrigin(0.5, 1)
      .setDepth(CLASSROOM_SPAWN.y)
      .setVisible(false);
    this.prompt = this.add
      .image(0, 0, 'ui-prompt-e')
      .setOrigin(0.5, 1)
      .setDepth(3000)
      .setVisible(false);
  }

  // -------------------------------------------------------------------------
  // 视图 → 场景
  // -------------------------------------------------------------------------

  private applyView(view: CampusView): void {
    const locationChanged = this.currentLocationId !== view.locationId;
    this.view = view;
    this.currentLocationId = view.locationId;
    this.isClassroom = view.theme === 'classroom';
    this.sceneLayout = this.isClassroom ? null : (SCENE_LAYOUTS[view.theme] ?? null);
    this.bounds = this.isClassroom ? CLASSROOM_BOUNDS : (this.sceneLayout?.bounds ?? OTHER_BOUNDS);

    if (locationChanged) {
      if (this.nearBed) this.setNearBed(false);
      const spawn = this.isClassroom ? CLASSROOM_SPAWN : (this.sceneLayout?.spawn ?? OTHER_SPAWN);
      this.player.setPosition(spawn.x, spawn.y);
      this.playerShadow.setPosition(spawn.x, spawn.y - 1);
      this.playerDir = 'down';
      this.playerAnimKey = '';
      this.moveTarget = null;
      this.playerSeatId = null;
    }

    const characterScale = this.sceneLayout?.characterScale ?? 1;
    // 角色贴图 96×128，相对世界逻辑尺寸缩放 CHARACTER_TEXTURE_SCALE；阴影仍按逻辑 scale
    this.player.setScale(characterScale * CHARACTER_TEXTURE_SCALE);
    this.playerShadow.setScale(characterScale);
    this.player.setVisible(true);
    this.playerShadow.setVisible(true);
    this.rebuildWorld(view);

    // App 是座位状态的同步源：App 读档/新游戏/移动地点后把 playerSeatId 传回来。
    const requestedSeat = this.isClassroom ? view.playerSeatId : null;
    const seatAvailable =
      requestedSeat !== null && this.seatHits.some((seat) => seat.id === requestedSeat);
    if (seatAvailable) {
      this.placeSeated(requestedSeat, false);
    } else {
      // 请求的座位不存在/被 NPC 占用：若场景原来坐着，先站起；
      // 若 App 还保存着失效座位（例如该 NPC 后来回到教室），通知 App 清空。
      const wasSeated = this.playerSeatId !== null;
      if (wasSeated) this.standPlayer(true);
      else this.setPlayerAnimation(false);
      if (!wasSeated && requestedSeat !== null && this.isClassroom) this.emitSeat(null);
    }
  }

  private rebuildWorld(view: CampusView): void {
    this.clearWorld();
    if (this.isClassroom) this.buildClassroom();
    else if (this.sceneLayout !== null) this.buildScene(this.sceneLayout, view);
    else this.buildOtherTheme(view);
    this.drawNpcs(view);
  }

  private clearWorld(): void {
    for (const object of this.worldObjects) object.destroy();
    this.worldObjects = [];
    this.npcHits = [];
    this.objectHits = [];
    this.exitZones = [];
    this.seatHits = [];
    this.solids = [];
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.worldObjects.push(object);
    return object;
  }

  private buildClassroom(): void {
    this.track(this.add.image(0, 0, 'classroom-bg').setOrigin(0, 0).setDepth(0));

    // 课桌椅（按脚底基准 y 排序遮挡）
    for (const desk of DESK_POSITIONS) {
      this.track(
        this.add.image(desk.x, desk.y, 'prop-desk').setOrigin(0, 0).setDepth(desk.y + 22),
      );
      this.track(
        this.add
          .image(desk.x + 17, desk.y + 24, 'prop-chair')
          .setOrigin(0, 0)
          .setDepth(desk.y + 38),
      );
    }
    this.track(this.add.image(228, 52, 'prop-podium').setOrigin(0, 0).setDepth(80));
    this.track(this.add.image(22, 52, 'prop-cabinet').setOrigin(0, 0).setDepth(74));
    this.track(this.add.image(462, 224, 'prop-bookshelf').setOrigin(0, 0).setDepth(270));
    this.track(this.add.image(24, 238, 'prop-plant').setOrigin(0, 0).setDepth(266));

    this.solids = [...CLASSROOM_SOLIDS];

    this.objectHits = CLASSROOM_OBJECTS.map((object) => ({ ...object }));

    const exit = this.view?.exits[0];
    if (exit !== undefined) {
      this.exitZones = [
        { locationId: exit.id, ...CLASSROOM_DOOR_ZONE },
      ];
    }

    // 可坐的椅子：在场 NPC 的固定座位要被占用；空椅子给玩家。
    const occupied = new Set<string>();
    for (const npc of this.view?.npcs ?? []) {
      const seat = getSeatForNpc(npc.id);
      if (seat !== undefined) occupied.add(seat.id);
    }
    this.seatHits = CLASSROOM_SEATS.filter((seat) => !occupied.has(seat.id));
  }

  /** 新美术场景：背景烘焙式场景图 + 独立碰撞/出口/观察物件/ NPC 活动点。 */
  private buildScene(layout: SceneLayout, view: CampusView): void {
    this.track(this.add.image(0, 0, layout.backgroundKey).setOrigin(0, 0).setDepth(0));
    // 场景出入口自带的小氛围点：由各场景的布局数据定义；这里只装配纯数据。
    this.solids = layout.solids.map((solid) => ({ ...solid }));
    this.objectHits = layout.objects.map((object) => ({ ...object }));
    this.exitZones = view.exits.flatMap((exit) => {
      const zone = layout.exits.find((item) => item.locationId === exit.id);
      return zone === undefined ? [] : [{ ...zone }];
    });
  }

  private buildOtherTheme(view: CampusView): void {
    const style = THEME_STYLE[view.theme] ?? THEME_STYLE.corridor ?? {
      wall: 0xe9dfc8,
      floor: 0xd9c9a7,
      floorAlt: 0xd0be98,
      accent: 0x8a9a86,
      label: view.locationName,
    };
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(style.floor, 1);
    g.fillRect(0, 0, CAMPUS_WIDTH, CAMPUS_HEIGHT);
    g.fillStyle(style.floorAlt, 1);
    for (let ty = 48; ty < CAMPUS_HEIGHT; ty += 16) {
      for (let tx = 16; tx < CAMPUS_WIDTH; tx += 32) {
        if (((tx / 16 + ty / 16) | 0) % 2 === 0) g.fillRect(tx, ty, 16, 16);
      }
    }
    g.fillStyle(style.wall, 1);
    g.fillRect(0, 0, CAMPUS_WIDTH, 48);
    g.fillRect(0, 0, 16, CAMPUS_HEIGHT);
    g.fillRect(CAMPUS_WIDTH - 16, 0, 16, CAMPUS_HEIGHT);
    g.fillStyle(style.accent, 1);
    g.fillRect(0, 44, CAMPUS_WIDTH, 4);
    g.lineStyle(2, 0x1f2d26, 0.35);
    g.strokeRect(3, 3, CAMPUS_WIDTH - 6, CAMPUS_HEIGHT - 6);
    this.track(g);

    this.track(
      this.add
        .text(CAMPUS_WIDTH / 2, 22, `${style.label} · 场景美术待按规范重做`, {
          fontFamily: FONT_FAMILY,
          fontSize: '11px',
          color: '#5d5340',
          backgroundColor: '#f8f0dc',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(1),
    );

    // 占位出口路牌（可点击；教室样板的门在背景里）
    view.exits.forEach((exit, index) => {
      const count = view.exits.length;
      const x = 256 + (index - (count - 1) / 2) * 104;
      const y = 264;
      const sign = this.add
        .rectangle(x, y, 88, 18, 0x1f3a2e)
        .setStrokeStyle(2, 0xd9b877)
        .setDepth(200)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, y, `→ ${exit.name}`, {
          fontFamily: FONT_FAMILY,
          fontSize: '10px',
          color: '#f8f0dc',
        })
        .setOrigin(0.5)
        .setDepth(201);
      sign.on('pointerdown', () => this.emitExit(exit.id));
      this.track(sign);
      this.track(label);
      this.exitZones.push({
        locationId: exit.id,
        x1: x - 44,
        y1: y - 9,
        x2: x + 44,
        y2: y + 9,
      });
    });
  }

  private drawNpcs(view: CampusView): void {
    view.npcs.forEach((npc, index) => {
      let pos: { x: number; y: number } | undefined;
      let seated = false;
      let seatDepth: number | undefined;
      if (this.isClassroom) {
        // 教室里有固定座位的 NPC 坐到椅子上（坐姿 sheet；depth=desk.y+39 高于椅子，画在椅子上，
        // 但落点取椅面附近，让椅子底座/椅腿在角色下方露出）；其余/未知 NPC 站到主通道备用点。
        const seat = getSeatForNpc(npc.id);
        if (seat !== undefined) {
          pos = { x: seat.x, y: seat.y };
          seated = true;
          seatDepth = seat.depth;
        } else {
          pos = CLASSROOM_SPOTS[npc.id] ?? CLASSROOM_FALLBACK_SPOTS[index % CLASSROOM_FALLBACK_SPOTS.length];
        }
      } else if (this.sceneLayout !== null) {
        pos =
          this.sceneLayout.spots[npc.id] ??
          this.sceneLayout.fallbackSpots[index % this.sceneLayout.fallbackSpots.length];
      } else {
        pos = OTHER_SPOTS[index % OTHER_SPOTS.length];
      }
      if (pos === undefined) return;

      const known = (CHARACTER_IDS as readonly string[]).includes(npc.id);
      const spriteId = known ? npc.id : (NPC_FALLBACK_IDS[index % NPC_FALLBACK_IDS.length] ?? 'npc-a');
      const key = seated ? `sit-${spriteId}` : `char-${spriteId}`;
      const depth = seatDepth ?? pos.y;
      const scale = seated ? 1 : (this.sceneLayout?.characterScale ?? 1);

      const shadow = this.add
        .ellipse(pos.x, pos.y - 1, (seated ? 13 : 16) * scale, (seated ? 3 : 4) * scale, 0x1f2d26, 0.3)
        .setDepth(seated ? depth - 0.6 : pos.y - 0.4);
      const sprite = this.add
        .sprite(pos.x, pos.y, key, 0)
        .setOrigin(0.5, 1)
        .setScale(scale * CHARACTER_TEXTURE_SCALE)
        .setDepth(depth);
      // 讲台在教室上方：坐着的同学默认朝上面向黑板/讲台；椅子贴图 depth 更高，盖在人物上面。
      sprite.play(seated ? `char-${spriteId}-sit-idle-up` : `char-${spriteId}-idle-down`);
      this.track(shadow);
      this.track(sprite);
      this.npcHits.push({ npcId: npc.id, x: pos.x, y: pos.y, sprite, spriteId, facing: seated ? 'up' : 'down', seated, scale });
    });
  }

  // -------------------------------------------------------------------------
  // 移动、碰撞与朝向
  // -------------------------------------------------------------------------

  private directionFromVector(dx: number, dy: number): Direction {
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
    return dy >= 0 ? 'down' : 'up';
  }

  private canStand(x: number, y: number): boolean {
    return isWalkable(x, y, this.solids, this.bounds);
  }

  /** 站立 NPC 的身体也是阻挡体（坐着的 NPC 已被桌椅碰撞覆盖）；避免玩家与 NPC 穿模。 */
  private isBlockedByNpc(x: number, y: number): boolean {
    for (const hit of this.npcHits) {
      if (hit.seated) continue;
      if (Math.hypot(x - hit.x, y - hit.y) < 12 * hit.scale) return true;
    }
    return false;
  }

  private tryMove(dx: number, dy: number): boolean {
    const startX = this.player.x;
    const startY = this.player.y;
    const nextX = this.player.x + dx;
    const insideBeforeX = this.isBlockedByNpc(this.player.x, this.player.y);
    if (
      this.canStand(nextX, this.player.y) &&
      (insideBeforeX || !this.isBlockedByNpc(nextX, this.player.y))
    ) {
      this.player.x = nextX;
    }
    const nextY = this.player.y + dy;
    const insideBeforeY = this.isBlockedByNpc(this.player.x, this.player.y);
    if (
      this.canStand(this.player.x, nextY) &&
      (insideBeforeY || !this.isBlockedByNpc(this.player.x, nextY))
    ) {
      this.player.y = nextY;
    }
    return Math.abs(this.player.x - startX) > 0.0001 || Math.abs(this.player.y - startY) > 0.0001;
  }

  private setPlayerAnimation(moving: boolean): void {
    const key = `char-player-${moving ? 'walk' : 'idle'}-${this.playerDir}`;
    if (this.playerAnimKey === key) return;
    this.playerAnimKey = key;
    this.player.play(key);
  }

  private updateNpcFacing(): void {
    for (const hit of this.npcHits) {
      const dx = this.player.x - hit.x;
      const dy = this.player.y - hit.y;
      const direct: Direction =
        Math.hypot(dx, dy) <= 34
          ? Math.abs(dx) >= Math.abs(dy)
            ? dx >= 0
              ? 'right'
              : 'left'
            : dy >= 0
              ? 'down'
              : 'up'
          : hit.seated
            ? 'up' // 玩家离开后，坐着的同学转回讲台/黑板方向
            : 'down';
      if (direct !== hit.facing) {
        hit.facing = direct;
        hit.sprite.play(`char-${hit.spriteId}-${hit.seated ? 'sit-idle' : 'idle'}-${direct}`);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 交互
  // -------------------------------------------------------------------------

  private nearestInteractable(): Interactable | null {
    let nearestNpc: NpcHit | null = null;
    let nearestNpcDistance = 30;
    for (const hit of this.npcHits) {
      const distance = Math.hypot(this.player.x - hit.x, this.player.y - hit.y);
      if (distance < nearestNpcDistance) {
        nearestNpc = hit;
        nearestNpcDistance = distance;
      }
    }
    if (nearestNpc !== null) {
      return {
        kind: 'npc',
        npcId: nearestNpc.npcId,
        x: nearestNpc.x,
        y: nearestNpc.y - (nearestNpc.seated ? 26 : 36 * nearestNpc.scale),
      };
    }

    for (const object of this.objectHits) {
      const nx = Phaser.Math.Clamp(this.player.x, object.x1, object.x2);
      const ny = Phaser.Math.Clamp(this.player.y, object.y1, object.y2);
      if (Math.hypot(this.player.x - nx, this.player.y - ny) <= 14) {
        return {
          kind: 'object',
          objectId: object.objectId,
          x: Phaser.Math.Clamp(this.player.x, object.x1 + 8, object.x2 - 8),
          y: Math.max(object.y1 + 8, Math.min(object.y2, this.player.y) - 4),
        };
      }
    }

    for (const zone of this.exitZones) {
      const nx = Phaser.Math.Clamp(this.player.x, zone.x1, zone.x2);
      const ny = Phaser.Math.Clamp(this.player.y, zone.y1, zone.y2);
      if (Math.hypot(this.player.x - nx, this.player.y - ny) <= 12) {
        return {
          kind: 'exit',
          locationId: zone.locationId,
          x: (zone.x1 + zone.x2) / 2,
          // 高门/大门口的提示不要飘到墙顶：贴近玩家头顶，同时保持在门口区域。
          y: Math.max(zone.y1 - 2, this.player.y - 40),
        };
      }
    }

    return null;
  }

  private setNearBed(near: boolean): void {
    if (this.nearBed === near) return;
    this.nearBed = near;
    window.dispatchEvent(
      new CustomEvent(CAMPUS_EVENTS.proximity, {
        detail: { objectId: near ? 'home-bed' : null },
      }),
    );
  }

  /** 床的“附近”沿用场景交互距离：距床矩形边缘 14 游戏像素内。 */
  private updateBedProximity(): void {
    let near = false;
    if (this.currentLocationId === 'home') {
      const bed = this.objectHits.find((item) => item.objectId === 'home-bed');
      if (bed !== undefined) {
        const nx = Phaser.Math.Clamp(this.player.x, bed.x1, bed.x2);
        const ny = Phaser.Math.Clamp(this.player.y, bed.y1, bed.y2);
        near = Math.hypot(this.player.x - nx, this.player.y - ny) <= 14;
      }
    }
    this.setNearBed(near);
  }

  private updatePrompt(target: Interactable | null): void {
    if (target === null) {
      this.prompt.setVisible(false);
      return;
    }
    this.prompt.setPosition(Math.round(target.x), Math.round(target.y)).setVisible(true);
  }

  private triggerInteractable(target: Interactable): void {
    if (target.kind === 'npc') this.emitNpc(target.npcId);
    else if (target.kind === 'object') this.emitObject(target.objectId);
    else if (target.kind === 'seat') this.sitPlayer(target.seatId);
    else this.emitExit(target.locationId);
  }

  /** 点击椅子/座位附近：返回命中的座位（自己的座位总是包含在内）。 */
  private seatHitAt(px: number, py: number): ClassroomSeat | null {
    if (!this.isClassroom) return null;
    const own = this.playerSeatId === null
      ? undefined
      : CLASSROOM_SEATS.find((seat) => seat.id === this.playerSeatId);
    const seats = own !== undefined && !this.seatHits.some((seat) => seat.id === own.id)
      ? [...this.seatHits, own]
      : this.seatHits;
    for (const seat of seats) {
      if (px >= seat.x - 13 && px <= seat.x + 13 && py >= seat.y - 16 && py <= seat.y + 10) {
        return seat;
      }
    }
    return null;
  }

  /** 让玩家坐到空椅子上；emit=true 时通知 App 更新座位状态。 */
  private placeSeated(seatId: string, emit: boolean): void {
    const seat = CLASSROOM_SEATS.find((item) => item.id === seatId);
    if (seat === undefined) return;
    this.playerSeatId = seatId;
    this.moveTarget = null;
    this.playerDir = 'up';
    this.player.setPosition(seat.x, seat.y);
    this.player.setDepth(seat.depth);
    this.playerShadow.setVisible(false);
    const anim = 'char-player-sit-idle-up';
    this.playerAnimKey = anim;
    this.player.play(anim);
    this.prompt.setVisible(false);
    if (emit) this.emitSeat(seatId);
  }

  private sitPlayer(seatId: string): void {
    if (this.playerSeatId === seatId) return;
    this.placeSeated(seatId, true);
  }

  /** 从座位站到椅子下方的通道；emit=true 时通知 App。 */
  private standPlayer(emit: boolean): void {
    if (this.playerSeatId === null) return;
    const seat = CLASSROOM_SEATS.find((item) => item.id === this.playerSeatId);
    this.playerSeatId = null;
    if (seat !== undefined) {
      const desk = DESK_POSITIONS[seat.deskIndex];
      const spot = { x: seat.x, y: (desk?.y ?? seat.y - 15) + 46 };
      const canUseSpot = this.canStand(spot.x, spot.y) && !this.isBlockedByNpc(spot.x, spot.y);
      const target = canUseSpot ? spot : CLASSROOM_SPAWN;
      this.player.setPosition(target.x, target.y);
      this.playerDir = 'down';
      this.player.setDepth(this.player.y);
      this.playerShadow.setVisible(true);
      this.playerShadow.setPosition(this.player.x, this.player.y - 1);
      this.playerShadow.setDepth(this.player.y - 0.4);
      this.playerAnimKey = '';
      this.setPlayerAnimation(false);
    }
    if (emit) this.emitSeat(null);
  }

  private emitSeat(seatId: string | null): void {
    window.dispatchEvent(new CustomEvent(CAMPUS_EVENTS.seat, { detail: { seatId } }));
  }

  private handlePointer(pointer: Phaser.Input.Pointer): void {
    const { x: px, y: py } = this.pointerToGame(pointer);

    for (const hit of [...this.npcHits].reverse()) {
      const halfWidth = 10 * hit.scale;
      const top = hit.seated ? hit.y - 22 : hit.y - 30 * hit.scale;
      if (px >= hit.x - halfWidth && px <= hit.x + halfWidth && py >= top && py <= hit.y + 4) {
        this.emitNpc(hit.npcId);
        return;
      }
    }

    if (this.isClassroom) {
      const seat = this.seatHitAt(px, py);
      if (seat !== null) {
        if (this.playerSeatId === seat.id) this.standPlayer(true);
        else this.sitPlayer(seat.id);
        return;
      }
    }

    for (const object of this.objectHits) {
      if (px >= object.x1 && px <= object.x2 && py >= object.y1 && py <= object.y2) {
        this.emitObject(object.objectId);
        return;
      }
    }

    for (const zone of this.exitZones) {
      if (px >= zone.x1 && px <= zone.x2 && py >= zone.y1 && py <= zone.y2) {
        this.emitExit(zone.locationId);
        return;
      }
    }

    // 坐着点地面：先站起来再走过去。
    if (this.playerSeatId !== null) this.standPlayer(true);

    if (this.canStand(px, py) && !this.isBlockedByNpc(px, py)) {
      this.moveTarget = { x: px, y: py };
    }
  }

  /**
   * 把点击换算到 512×288 的游戏坐标。
   * 使用原生事件 + 画布实时矩形，避免滚动/缩放后 Phaser 缓存的边界滞后一帧。
   */
  private pointerToGame(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const native = pointer.event;
    if (native !== null && native !== undefined && 'clientX' in native) {
      const rect = this.game.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: ((native.clientX - rect.left) / rect.width) * CAMPUS_WIDTH,
          y: ((native.clientY - rect.top) / rect.height) * CAMPUS_HEIGHT,
        };
      }
    }
    return { x: pointer.worldX, y: pointer.worldY };
  }

  private emitNpc(npcId: string): void {
    window.dispatchEvent(new CustomEvent(CAMPUS_EVENTS.npc, { detail: { npcId } }));
  }

  private emitExit(locationId: string): void {
    window.dispatchEvent(new CustomEvent(CAMPUS_EVENTS.exit, { detail: { locationId } }));
  }

  private emitObject(objectId: string): void {
    window.dispatchEvent(new CustomEvent(CAMPUS_EVENTS.object, { detail: { objectId } }));
  }
}
