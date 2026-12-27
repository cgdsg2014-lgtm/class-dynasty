/**
 * 班级智斗框架：支持者 / 观望者 / 反对者（派生值，不单独存档）。
 */

import type { GameContent, GameState, NpcState, PowerSummary } from './types';

export function getPowerSummary(state: GameState, content: GameContent): PowerSummary {
  const { supporterAffinity, supporterTrust, opponentAffinity, opponentTrust } = content.config.power;

  const supporters: NpcState[] = [];
  const neutrals: NpcState[] = [];
  const opponents: NpcState[] = [];

  for (const npc of state.npcs) {
    // 同学B是竞选对手，无论好感/信任多高都不会成为玩家的支持者。
    // 另外，已在本届竞选里公开答应支持玩家的同学（pledge）才是真正的支持者，
    // 避免「已承诺但门槛差一点」或「对手被算成支持者」造成事件/投票口径不一致。
    const pledged = npc.id !== 'npc-b' && state.politics.pledges[npc.id] === state.politics.term;
    const meetsThreshold = npc.affinity >= supporterAffinity && npc.trust >= supporterTrust;
    if (npc.id !== 'npc-b' && (pledged || meetsThreshold)) {
      supporters.push(npc);
    } else if (npc.affinity <= opponentAffinity && npc.trust <= opponentTrust) {
      opponents.push(npc);
    } else {
      neutrals.push(npc);
    }
  }

  return {
    supporters,
    neutrals,
    opponents,
    supporterCount: supporters.length,
    neutralCount: neutrals.length,
    opponentCount: opponents.length,
    supporterClout: supporters.reduce((sum, npc) => sum + npc.clout, 0),
  };
}
