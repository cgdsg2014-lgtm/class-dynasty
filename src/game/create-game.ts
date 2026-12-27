import * as Phaser from 'phaser';
import { CampusScene, CAMPUS_HEIGHT, CAMPUS_RENDER_ZOOM, CAMPUS_WIDTH } from './CampusScene';

/**
 * 启动 Phaser 游戏实例：世界坐标保持 512×288（16:9），画布分辨率按 4× 渲染（2048×1152）
 * 并由场景相机 zoom=4 显示完整世界。这样角色 96×128 / 坐姿 96×88 贴图可在画布上 1:1 原生呈现，
 * 场景背景/家具/阴影/提示仍沿用原世界坐标，不发生布局或碰撞变化。像素美术使用 pixelArt / roundPixels。
 */
export function startCampusGame(parentId: string): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: parentId,
    width: CAMPUS_WIDTH * CAMPUS_RENDER_ZOOM,
    height: CAMPUS_HEIGHT * CAMPUS_RENDER_ZOOM,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#1f2d26',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [CampusScene],
  });
}
