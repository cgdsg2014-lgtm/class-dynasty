import { validateContent } from '../core/content-validate';
import type { GameContent } from '../core/types';
import { ACTIONS } from './actions';
import { GAME_CONFIG } from './config';
import { DIALOGUES } from './dialogues';
import { EVENTS } from './events';
import { LOCATIONS } from './locations';
import { NPCS } from './npcs';
import { QUESTS } from './quests';

/**
 * 示例内容（待设计确认）：全部内容的汇总入口。
 * 替换本目录内容无需修改核心规则代码；引用完整性由 validateContent 校验。
 */
export const GAME_CONTENT: GameContent = {
  config: GAME_CONFIG,
  locations: LOCATIONS,
  npcs: NPCS,
  actions: ACTIONS,
  dialogues: DIALOGUES,
  events: EVENTS,
  quests: QUESTS,
};

export { ACTIONS, DIALOGUES, EVENTS, GAME_CONFIG, LOCATIONS, NPCS, QUESTS };

const problems = validateContent(GAME_CONTENT);
if (problems.length > 0) throw new Error(`示例内容校验失败：\n${problems.join('\n')}`);
