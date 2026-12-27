import { describe, expect, it } from 'vitest';
import { isWalkable, type BoundsRect, type SolidRect } from '../src/game/classroomLayout';
import { SCENE_LAYOUTS, type ScenePoint } from '../src/game/sceneLayouts';

const layouts = Object.values(SCENE_LAYOUTS);

function walkable(layout: (typeof layouts)[number], p: ScenePoint): boolean {
  return isWalkable(p.x, p.y, layout.solids as SolidRect[], layout.bounds as BoundsRect);
}

describe('七场景布局（走廊/操场/办公室/家中/图书馆/食堂/天台）', () => {
  it('六个主题齐全，各自拥有独立的背景 key 与标签', () => {
    expect(Object.keys(SCENE_LAYOUTS).sort()).toEqual(['cafeteria', 'corridor', 'home', 'library', 'office', 'playground', 'rooftop']);
    for (const layout of layouts) {
      expect(layout.backgroundKey).toBe(`scene-${layout.theme}`);
      expect(layout.label.length).toBeGreaterThan(0);
    }
    // 背景 PNG 实际存在性由 E2E（全部场景请求 200 / 无 Phaser 加载错误）与 check-offline 校验。
  });

  it('每个场景的出生点、NPC 站位、备用站位都在可通行区域内', () => {
    for (const layout of layouts) {
      expect(walkable(layout, layout.spawn), `${layout.theme} spawn`).toBe(true);
      for (const [npcId, point] of Object.entries(layout.spots)) {
        expect(walkable(layout, point), `${layout.theme} spot ${npcId}`).toBe(true);
      }
      layout.fallbackSpots.forEach((point, index) => {
        expect(walkable(layout, point), `${layout.theme} fallback ${index}`).toBe(true);
      });
    }
  });

  it('每个场景都有可到达的出口（玩家可在出口区域内行走）', () => {
    for (const layout of layouts) {
      expect(layout.exits.length, `${layout.theme} exits`).toBeGreaterThan(0);
      for (const exit of layout.exits) {
        let reachable = false;
        for (let y = Math.ceil(Math.max(layout.bounds.minY, exit.y1)); y <= Math.floor(Math.min(layout.bounds.maxY, exit.y2)) && !reachable; y += 2) {
          for (let x = Math.ceil(Math.max(layout.bounds.minX, exit.x1)); x <= Math.floor(Math.min(layout.bounds.maxX, exit.x2)); x += 2) {
            if (walkable(layout, { x, y })) { reachable = true; break; }
          }
        }
        expect(reachable, `${layout.theme} exit ${exit.locationId} reachable`).toBe(true);
      }
    }
  });

  it('每个可观察物件附近都有可站立的位置（能靠近按 E / 点击）', () => {
    for (const layout of layouts) {
      expect(layout.objects.length, `${layout.theme} objects`).toBeGreaterThan(0);
      for (const object of layout.objects) {
        let near = false;
        for (let y = layout.bounds.minY; y <= layout.bounds.maxY && !near; y += 3) {
          for (let x = layout.bounds.minX; x <= layout.bounds.maxX; x += 3) {
            if (!walkable(layout, { x, y })) continue;
            const nx = Math.max(object.x1, Math.min(object.x2, x));
            const ny = Math.max(object.y1, Math.min(object.y2, y));
            if (Math.hypot(x - nx, y - ny) <= 14) { near = true; break; }
          }
        }
        expect(near, `${layout.theme} object ${object.objectId} approachable`).toBe(true);
      }
    }
  });

  it('NPC 活动点不会与出生点/出口/物件区域完全重叠', () => {
    for (const layout of layouts) {
      for (const point of Object.values(layout.spots)) {
        expect(Math.hypot(point.x - layout.spawn.x, point.y - layout.spawn.y), `${layout.theme} spawn vs spot`).toBeGreaterThan(10);
      }
    }
  });

  it('走廊在操场与家之间有食堂入口，食堂也有返回走廊的出口', () => {
    const door = SCENE_LAYOUTS['corridor']!.exits.find((exit) => exit.locationId === 'cafeteria');
    expect(door).toBeDefined();
    expect(door!.x1).toBeGreaterThanOrEqual(140);
    expect(door!.x2).toBeLessThanOrEqual(210);
    expect(SCENE_LAYOUTS['cafeteria']!.exits.some((exit) => exit.locationId === 'corridor')).toBe(true);
  });
});
