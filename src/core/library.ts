/**
 * Stage 10.x：图书馆互动升级（纯函数）。
 * 现有 study-library（静读自习）仍由 engine 负责；这里处理新增的查找资料、阅读分享、
 * 学习小组、借阅一本书的后续效果。所有互动复用现有行动/委托/关系/记忆/学期证据系统，
 * 不新增学习属性、关系属性、书籍库存或图书馆货币。
 */
import { progressQuests } from './quests';
import { recordSemesterEvidence } from './semester';
import { addChronicle, addMemories, patchRelationships, planForNpc } from './social';
import type { GameContent, GameState } from './types';

export const LIBRARY_ACTION_IDS = [
  'library-research',
  'library-read-share',
  'library-study-group',
  'library-borrow',
] as const;

const BOOK_TITLES = ['《夏洛的网》', '《稻草人》', '《宝葫芦的秘密》', '《昆虫记》', '《小王子》'];
const READING_CORNER_LABEL = '图书馆阅读角';

function presentNpcIds(state: GameState, content: GameContent): string[] {
  const ids: string[] = [];
  for (const def of Object.values(content.npcs)) {
    if (!state.npcs.some((npc) => npc.id === def.id)) continue;
    const plan = planForNpc(state, content, def.id);
    if (plan !== null && plan.locationId === state.locationId) ids.push(def.id);
  }
  return ids;
}

function hasActiveLibraryStudyQuest(state: GameState, content: GameContent): boolean {
  return state.quests.some((record) => {
    if (record.status !== 'active') return false;
    const def = content.quests.find((quest) => quest.id === record.id);
    return (
      def?.objective.kind === 'action' &&
      (def.objective.targetId === 'study-library' || def.objective.targetId === 'library-research')
    );
  });
}

/**
 * 行动的基础效果（AP、知识、精力）已由 engine 应用后调用本函数。
 * 只处理额外后果：委托推进、关系、记忆、班级动态、学期证据。
 */
export function applyLibraryActionFollowUp(state: GameState, content: GameContent, actionId: string): GameState {
  if (actionId === 'library-borrow') {
    const book = BOOK_TITLES[state.day % BOOK_TITLES.length] ?? BOOK_TITLES[0]!;
    let next: GameState = {
      ...state,
      flags: { ...state.flags, [`library-topic:${state.day}`]: book },
    };
    next = addChronicle(next, 'player', `你在图书馆书架上借了${book}，准备今天读一读。`);
    return next;
  }

  if (actionId === 'library-research') {
    let next = state;
    const hasQuest = hasActiveLibraryStudyQuest(state, content);
    if (hasQuest) {
      // 查找资料能推进现有“图书馆自习”学习委托；没有可推进委托时不凭空发奖励。
      next = progressQuests(next, content, { kind: 'action', actionId: 'study-library' });
    }
    next = recordSemesterEvidence(next, 'learning', 1, 'library-research');
    next = addChronicle(
      next,
      'player',
      hasQuest
        ? `你在图书馆书架间查到了需要的资料，认真记下页码和要点，学习委托向前推进了。`
        : `你在图书馆翻了翻书架上的资料，把可能有用的内容记在了本子上。`,
    );
    return next;
  }

  if (actionId === 'library-read-share') {
    const present = presentNpcIds(state, content);
    if (present.length === 0) return state;
    // 角色差异化回应：A 关注细节与学习方法，C 关注公平/帮助，B 喜欢辩论和表达。
    const npcId = present.includes('npc-a') ? 'npc-a' : present.includes('npc-c') ? 'npc-c' : present[0]!;
    const npc = state.npcs.find((item) => item.id === npcId);
    if (npc === undefined) return state;
    const name = content.npcs[npcId]?.name ?? npcId;
    const topicRaw = state.flags[`library-topic:${state.day}`];
    const topicText = typeof topicRaw === 'string' ? `你借的${topicRaw}` : `你刚读到的一段内容`;
    type Response = { affinity: number; trust: number; respect: number; memoryKind: 'studied' | 'helped' | 'impressed'; valence: 1 | 2; text: string };
    const response: Response =
      npcId === 'npc-a'
        ? {
            affinity: 2,
            trust: 1,
            respect: 0,
            memoryKind: 'studied',
            valence: 2,
            text: `${name}认真听完${topicText}，还追问了书里的一个细节，并和你交换了笔记。`,
          }
        : npcId === 'npc-c'
          ? {
              affinity: 2,
              trust: 1,
              respect: 0,
              memoryKind: 'helped',
              valence: 2,
              text: `${name}对书里关于公平和帮助别人的段落很有感触，和你聊了很久，还说自己也想读读。`,
            }
          : {
              affinity: 1,
              trust: 0,
              respect: 1,
              memoryKind: 'impressed',
              valence: 1,
              text: `${name}提出了一个不同的看法，你们争论了一会儿，但气氛不坏；${name}记住了你的观点。`,
            };
    let next = patchRelationships(state, [
      { npcId, affinity: response.affinity, trust: response.trust, respect: response.respect },
    ]);
    next = addMemories(next, [
      { npcId, kind: response.memoryKind, valence: response.valence, summary: `你在${READING_CORNER_LABEL}和${name}分享了${topicText}` },
    ]);
    next = addChronicle(next, 'player', `你在图书馆的阅读角和${name}分享${topicText}：${response.text}`);
    next = recordSemesterEvidence(next, 'relationship', 1, npcId);
    return next;
  }

  if (actionId === 'library-study-group') {
    const npcId = 'npc-a';
    const npc = state.npcs.find((item) => item.id === npcId);
    if (npc === undefined) return state;
    const name = content.npcs[npcId]?.name ?? '同学A';
    let next = patchRelationships(state, [{ npcId, affinity: 2, trust: 1 }]);
    next = addMemories(next, [
      { npcId, kind: 'studied', valence: 2, summary: `你和${name}在图书馆组织了学习小组，互相提问、一起复习` },
    ]);
    next = addChronicle(next, 'player', `你和${name}在图书馆一起复习：你讲了一遍错题，${name}帮你补上了漏掉的步骤，两个人都收获不少。`);
    next = recordSemesterEvidence(next, 'learning', 1, 'library-study-group');
    next = recordSemesterEvidence(next, 'relationship', 1, npcId);
    return next;
  }

  return state;
}
