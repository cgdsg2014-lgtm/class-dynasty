import type { GameConfig } from '../core/types';

/**
 * 示例内容（待设计确认）：游戏全局配置。
 * 所有数值均为 Stage 1-B 的占位示例，不是正式设定。
 */
export const GAME_CONFIG: GameConfig = {
  title: '班级王朝',
  version: '1.0.1',
  daysPerWeek: 5,
  actionPoints: { morning: 2, afternoon: 2, afterSchool: 1 },
  startLocationId: 'classroom',
  startDay: 1,
  restEnergy: 10,
  power: {
    supporterAffinity: 60,
    supporterTrust: 50,
    opponentAffinity: 25,
    opponentTrust: 35,
  },
};
