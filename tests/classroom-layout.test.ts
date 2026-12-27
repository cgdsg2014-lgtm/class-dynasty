import { describe, expect, it } from 'vitest';
import {
  CLASSROOM_BOUNDS,
  CLASSROOM_FALLBACK_SPOTS,
  CLASSROOM_SEATS,
  CLASSROOM_SPAWN,
  CLASSROOM_SPOTS,
  DESK_POSITIONS,
  NPC_SEAT_BY_ID,
  getSeatForNpc,
  isClassroomWalkable,
} from '../src/game/classroomLayout';

describe('教室样板场景布局与碰撞', () => {
  it('出生点与中间主通道可通行', () => {
    expect(isClassroomWalkable(CLASSROOM_SPAWN.x, CLASSROOM_SPAWN.y)).toBe(true);
    expect(isClassroomWalkable(256, 100)).toBe(true);
    expect(isClassroomWalkable(256, 150)).toBe(true);
    expect(isClassroomWalkable(256, 200)).toBe(true);
    expect(isClassroomWalkable(200, 156)).toBe(true);
    expect(isClassroomWalkable(310, 156)).toBe(true);
    expect(isClassroomWalkable(256, 260)).toBe(true);
  });

  it('课桌与椅子是实体，不能穿过', () => {
    for (const desk of DESK_POSITIONS) {
      // 桌面中心
      expect(isClassroomWalkable(desk.x + 24, desk.y + 10)).toBe(false);
      // 椅子中心
      expect(isClassroomWalkable(desk.x + 24, desk.y + 30)).toBe(false);
      // 桌子左侧/右侧紧贴处（玩家有 3px 容差）
      expect(isClassroomWalkable(desk.x - 1, desk.y + 10)).toBe(false);
      expect(isClassroomWalkable(desk.x + 49, desk.y + 10)).toBe(false);
    }
  });

  it('讲台、矮柜、书架、盆栽、公告栏均为实体', () => {
    expect(isClassroomWalkable(256, 60)).toBe(false); // 讲台
    expect(isClassroomWalkable(36, 62)).toBe(false); // 矮柜
    expect(isClassroomWalkable(476, 250)).toBe(false); // 书架
    expect(isClassroomWalkable(34, 254)).toBe(false); // 盆栽
    expect(isClassroomWalkable(482, 82)).toBe(false); // 公告栏
  });

  it('墙体与地图外不可通行', () => {
    expect(isClassroomWalkable(CLASSROOM_BOUNDS.minX - 5, 150)).toBe(false);
    expect(isClassroomWalkable(CLASSROOM_BOUNDS.maxX + 5, 150)).toBe(false);
    expect(isClassroomWalkable(256, CLASSROOM_BOUNDS.minY - 5)).toBe(false);
    expect(isClassroomWalkable(256, CLASSROOM_BOUNDS.maxY + 5)).toBe(false);
    expect(isClassroomWalkable(-10, 100)).toBe(false);
    expect(isClassroomWalkable(600, 100)).toBe(false);
  });

  it('所有 NPC 站位与备用站位都位于可通行区域', () => {
    for (const spot of Object.values(CLASSROOM_SPOTS)) {
      expect(isClassroomWalkable(spot.x, spot.y)).toBe(true);
    }
    for (const spot of CLASSROOM_FALLBACK_SPOTS) {
      expect(isClassroomWalkable(spot.x, spot.y)).toBe(true);
    }
  });

  it('讲台在上方：紧身坐在椅面、人物在椅子下面（课桌 < 人物 < 椅子 depth）', () => {
    expect(CLASSROOM_SEATS).toHaveLength(8);
    for (const [index, seat] of CLASSROOM_SEATS.entries()) {
      const desk = DESK_POSITIONS[index];
      expect(desk).toBeDefined();
      if (desk === undefined) continue;
      expect(seat.x).toBe(desk.x + 24);
      // v3.1 坐姿：人物上移 3px 让头/肩从椅背后露出来（y=desk.y+31）；椅子贴图 depth 更高盖在人物下半身
      expect(seat.y).toBe(desk.y + 31);
      expect(seat.y).toBeGreaterThan(desk.y + 22);
      expect(seat.y).toBeLessThan(desk.y + 38);
      // 深度：课桌(y+22) < 人物(y+37) < 椅子(y+38) → 椅子贴图盖在人物上面（人物在椅子下面）
      expect(seat.depth).toBe(desk.y + 37);
      expect(seat.depth).toBeGreaterThan(desk.y + 22);
      expect(seat.depth).toBeLessThan(desk.y + 38);
      // 椅子/桌子本身仍不可穿越
      expect(isClassroomWalkable(seat.x, seat.y)).toBe(false);
    }
    expect(Object.keys(NPC_SEAT_BY_ID).sort()).toEqual(['npc-a', 'npc-b', 'npc-c']);
    for (const npcId of ['npc-a', 'npc-b', 'npc-c']) {
      expect(getSeatForNpc(npcId)).toBeDefined();
    }
    expect(getSeatForNpc('unknown-npc')).toBeUndefined();
  });
});
