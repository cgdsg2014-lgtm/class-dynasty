import type { QuestDef } from '../core/types';

/**
 * 两位同学各自的小委托。委托不是只给物品/数值：逾期会失约并进入 NPC 记忆，
 * 影响后续对话、竞选投票与班级评价。
 */
export const QUESTS: QuestDef[] = [
  {
    id: 'quest-a-notes',
    title: '一起整理笔记',
    giverNpcId: 'npc-a',
    description: '同学A想和你一起整理这周的复习笔记，约好两天内到图书馆自习一次，把重点过一遍。',
    objective: { kind: 'action', targetId: 'study-library', count: 1, label: '在图书馆自习 1 次，整理复习笔记' },
    dueDays: 2,
    rewards: {
      stats: { knowledge: 2 },
      reputation: { reliability: 3, empathy: 1 },
      npc: [{ npcId: 'npc-a', affinity: 4, trust: 4, respect: 3 }],
      ties: [{ a: 'npc-a', b: 'npc-c', delta: 2 }],
      memory: [{ npcId: 'npc-a', kind: 'helped', valence: 2, summary: '你如约到图书馆和ta一起整理了复习笔记' }],
      resultText: '你如约到图书馆自习，把整理好的笔记重点带给了同学A。A对你更信任了，还向同学C夸了你守约。',
    },
    failure: {
      reputation: { reliability: -3 },
      npc: [{ npcId: 'npc-a', affinity: -2, trust: -4 }],
      memory: [{ npcId: 'npc-a', kind: 'promise-broken', valence: -2, summary: '约好一起整理笔记，你却一直没有出现' }],
      resultText: '同学A在图书馆等了你很久，最后只好自己整理完。ta没有责怪你，但明显有些失望。',
    },
  },
  {
    id: 'quest-c-message',
    title: '把话带到',
    giverNpcId: 'npc-c',
    description: '同学C想请你在两天内找同学B聊一聊，看看B对班里最近气氛的真实想法，也算替C听一听不同的声音。',
    objective: { kind: 'talk-npc', targetId: 'npc-b', count: 1, label: '找同学B交谈 1 次，了解B的想法' },
    dueDays: 2,
    rewards: {
      stats: { influence: 1 },
      reputation: { reliability: 2, empathy: 2 },
      npc: [
        { npcId: 'npc-c', affinity: 4, trust: 4, respect: 2 },
        { npcId: 'npc-b', affinity: 1 },
      ],
      ties: [{ a: 'npc-b', b: 'npc-c', delta: 4 }, { a: 'npc-a', b: 'npc-c', delta: 1 }],
      memory: [{ npcId: 'npc-c', kind: 'helped', valence: 1, summary: '你按约定去找B聊了聊，回来把话带给了ta' }],
      resultText: '你找同学B认真聊了一次，也把话带给了同学C。C觉得你愿意花时间理解不同的人，对B的看法也松动了一点。',
    },
    failure: {
      reputation: { reliability: -2, empathy: -1 },
      npc: [{ npcId: 'npc-c', affinity: -2, trust: -3 }],
      memory: [{ npcId: 'npc-c', kind: 'promise-broken', valence: -2, summary: '你答应去找同学B聊聊，最后却没有把话带到' }],
      resultText: '同学C等了很久，也没等到你带回B的想法。ta没再多问，只是把这件事记在了心里。',
    },
  },

  {
    id: 'quest-a-prep',
    title: '考前互助',
    giverNpcId: 'npc-a',
    description: '同学A想和你一起为下一次随堂小测做准备：三天内到图书馆自习两次，把易错的知识点互相讲一遍。',
    objective: { kind: 'action', targetId: 'study-library', count: 2, label: '在图书馆自习 2 次（考前互助）' },
    dueDays: 3,
    rewards: {
      stats: { knowledge: 3 },
      reputation: { reliability: 1, leadership: 1 },
      npc: [{ npcId: 'npc-a', affinity: 3, trust: 3, respect: 2 }],
      memory: [{ npcId: 'npc-a', kind: 'studied', valence: 2, summary: '你如约和ta一起完成了两次考前复习，互相讲透了易错点' }],
      resultText: '你和同学A在图书馆完成了两次扎实的考前复习。A觉得你不仅守信，也是真的愿意花时间把学习做好。',
    },
    failure: {
      reputation: { reliability: -2 },
      npc: [{ npcId: 'npc-a', trust: -3, respect: -1 }],
      memory: [{ npcId: 'npc-a', kind: 'promise-broken', valence: -1, summary: '约好一起做考前复习，你却没能坚持完成' }],
      resultText: '两次自习没有坚持下来，同学A只好自己整理完剩下的内容。ta对你能否把学习承诺坚持下去产生了疑问。',
    },
  },
  {
    id: 'quest-b-showcase',
    title: '给班级活动热场',
    giverNpcId: 'npc-b',
    description: '同学B想请你到操场露一手：三天内在「定点投篮」挑战里拿到 B 级以上，为下一次班级活动热热场。',
    objective: { kind: 'shoot-grade', targetId: 'B', count: 1, label: '在操场定点投篮挑战中获得 B 级或更高' },
    dueDays: 3,
    rewards: {
      stats: { influence: 1 },
      reputation: { leadership: 2 },
      npc: [{ npcId: 'npc-b', affinity: 4, trust: 3, respect: 3 }],
      ties: [{ a: 'npc-a', b: 'npc-b', delta: 2 }],
      memory: [{ npcId: 'npc-b', kind: 'helped', valence: 1, summary: '你在操场上为班里露了一手，帮B把活动气氛撑了起来' }],
      resultText: '你在操场上交出了像样的投篮表现，B拍着你的肩说“有一手”。围观的A也对你多了几分认可，B开始重新估计你的实力。',
    },
    failure: {
      reputation: { leadership: -1 },
      npc: [{ npcId: 'npc-b', affinity: -2, trust: -3 }],
      memory: [{ npcId: 'npc-b', kind: 'promise-broken', valence: -1, summary: '答应为班级活动露一手，最后却没有拿出像样的表现' }],
      resultText: '训练时间过去了，你没能交出像样的投篮表现。B嘴上说没关系，但明显有些失望。',
    },
  },

  {
    id: 'quest-b-court',
    title: '和C聊一次竞选',
    giverNpcId: 'npc-b',
    description: '同学B想请你替他去和同学C聊聊，听听C对这次竞选、对班里气氛的真实想法。B嘴上说是“了解对手”，其实也有点在意C怎么看他。',
    objective: { kind: 'talk-npc', targetId: 'npc-c', count: 1, label: '找同学C交谈 1 次，了解C对竞选的看法' },
    dueDays: 2,
    rewards: {
      stats: { influence: 1 },
      reputation: { leadership: 1 },
      npc: [
        { npcId: 'npc-b', affinity: 3, trust: 2, respect: 2 },
        { npcId: 'npc-c', affinity: 1 },
      ],
      ties: [{ a: 'npc-b', b: 'npc-c', delta: 6 }],
      memory: [
        { npcId: 'npc-b', kind: 'helped', valence: 1, summary: '你替B去和C聊了聊，带回了C对竞选的想法' },
        { npcId: 'npc-c', kind: 'supported', valence: 1, summary: '你愿意认真听C对竞选的顾虑，并如实转达' },
      ],
      resultText: '你找同学C聊了竞选的事，回头把C的顾虑原原本本带给了B。B听完沉默了一会儿，对C多了几分认真，也记住了你这份办事的实在。C和B之间的关系松动了。',
    },
    failure: {
      reputation: { reliability: -2 },
      npc: [{ npcId: 'npc-b', trust: -3, respect: -1 }],
      ties: [{ a: 'npc-b', b: 'npc-c', delta: -2 }],
      memory: [{ npcId: 'npc-b', kind: 'promise-broken', valence: -1, summary: '你答应替B去问C，最后却没能把话带到' }],
      resultText: '同学B等了你两天，也没等到C的想法。他撇撇嘴：“嘴上答应得快，事到临头就没影了。”',
    },
  },
  {
    id: 'quest-c-roster',
    title: '把值日表问清楚',
    giverNpcId: 'npc-c',
    description: '同学C觉得这周的值日表排得不对：同一组同学总被排到最重的清扫任务，却没人说得清是谁安排的。C想请你在走廊里打听清楚，给大家一个明白。',
    objective: { kind: 'action', targetId: 'gather-news', count: 1, label: '在走廊打听消息 1 次，问清值日表的安排' },
    dueDays: 2,
    rewards: {
      stats: { influence: 1 },
      reputation: { reliability: 1, empathy: 2 },
      npc: [
        { npcId: 'npc-c', affinity: 2, trust: 3, respect: 2 },
        { npcId: 'npc-a', affinity: 1 },
      ],
      ties: [{ a: 'npc-a', b: 'npc-c', delta: 2 }, { a: 'npc-b', b: 'npc-c', delta: 1 }],
      memory: [{ npcId: 'npc-c', kind: 'helped', valence: 2, summary: '你替C把值日表的来龙去脉问清楚了，没有让这事含糊过去' }],
      resultText: '你在走廊里问了几位同学，终于把值日表的来龙去脉弄清楚，回来一五一十告诉了C。C认真记下：“至少现在，这件事是明白的。”同学们也看见你愿意为公平多走几步。',
    },
    failure: {
      reputation: { reliability: -1, empathy: -1 },
      npc: [{ npcId: 'npc-c', affinity: -1, trust: -3 }],
      ties: [{ a: 'npc-a', b: 'npc-c', delta: -1 }],
      memory: [{ npcId: 'npc-c', kind: 'promise-broken', valence: -1, summary: '你答应替C问清值日表，后来却没有了下文' }],
      resultText: '同学C等了几天，值日表的事还是没人说清楚。ta没再追问，只是把这件事记在了心里。',
    },
  },
];
