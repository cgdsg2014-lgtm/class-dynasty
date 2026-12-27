import type { DialogueChoiceDef, DialogueDef } from '../core/types';

/**
 * 三位同学的交流选项与专属话题。
 * 通用选项（聊天/一起复习/请求支持）保留原有 id 与数值；
 * 专属选项与问候语让学者、竞选对手、公正派三种性格在实际对话里有不同表现。
 * 所有 target 效果只作用于当前对话对象。
 */
function buildChoices(npcName: string): DialogueChoiceDef[] {
  return [
    {
      id: 'chat',
      label: '聊几句',
      effects: [
        { type: 'affinity', npcId: 'target', delta: 4 },
        { type: 'stat', stat: 'energy', delta: -1 },
      ],
      resultText: `你和${npcName}聊了几句，气氛不错：好感 +4，精力 -1。`,
    },
    {
      id: 'study-together',
      label: '一起复习',
      requires: [{ type: 'npcTrustAtLeast', value: 50 }],
      effects: [
        { type: 'affinity', npcId: 'target', delta: 2 },
        { type: 'stat', stat: 'knowledge', delta: 3 },
        { type: 'trust', npcId: 'target', delta: 2 },
      ],
      resultText: `你和${npcName}一起复习了一会儿，两个人都觉得有收获：好感 +2，学业 +3，信任 +2。`,
    },
    {
      id: 'ask-support',
      label: '请求支持',
      requires: [
        { type: 'npcAffinityAtLeast', value: 55 },
        { type: 'npcTrustAtLeast', value: 50 },
      ],
      effects: [
        { type: 'affinity', npcId: 'target', delta: 3 },
        { type: 'trust', npcId: 'target', delta: 5 },
        { type: 'stat', stat: 'influence', delta: 2 },
      ],
      resultText: `${npcName}认真听完你的想法，答应在班里支持你：好感 +3，信任 +5，影响力 +2。`,
    },
  ];
}

export const DIALOGUES: Record<string, DialogueDef> = {
  'dialogue-npc-a': {
    id: 'dialogue-npc-a',
    npcId: 'npc-a',
    text: '同学A把摊开的笔记往旁边挪了挪，抬头向你笑了一下：“正好碰到你。这周的复习笔记我还没整理完，要不要一起？”',
    greetings: [
      {
        requires: [{ type: 'questStatus', questId: 'quest-a-prep', status: 'active' }],
        text: '同学A把错题本推到你面前：“离小测没几天了，你把容易错的几步再讲一遍给我听，行吗？”',
      },
      {
        requires: [{ type: 'questStatus', questId: 'quest-a-notes', status: 'active' }],
        text: '同学A把摊开的笔记往旁边挪了挪：“你来了正好，这些重点我还没理完，我们一起过一遍？”',
      },
      {
        requires: [{ type: 'reputationAtMost', key: 'reliability', value: 42 }],
        text: '同学A还在整理笔记，见你过来，语气比平时淡了一点：“你来了……上次约好的事，后来没下文了。今天先把手里这页看完吧。”',
      },
      {
        requires: [{ type: 'npcTrustAtLeast', value: 65 }],
        text: '同学A抬头看见你，把椅子拉近了一些：“正好。我刚整理完一份重点，想先听听你的思路，再决定要不要讲给全班。”',
      },
      {
        requires: [{ type: 'npcAffinityAtLeast', value: 55 }],
        text: '同学A朝你招了招手：“来，这周的笔记我留了一份。你看看哪里需要补，我们商量着来。”',
      },
    ],
    choices: [
      ...buildChoices('同学A'),
      {
        id: 'a-organize',
        label: '帮A把笔记按章节理一理',
        effects: [
          { type: 'affinity', npcId: 'target', delta: 2 },
          { type: 'trust', npcId: 'target', delta: 2 },
          { type: 'respect', npcId: 'target', delta: 1 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你帮同学A把散乱的笔记按章节分好，还补上了日期。A看着整齐的目录松了口气：好感 +2、信任 +2、认可 +1、精力 -1。',
      },
      {
        id: 'accept-notes',
        label: '【委托】一起整理复习笔记',
        cost: 1,
        acceptQuestId: 'quest-a-notes',
        effects: [],
        resultText: '你答应了同学A：两天内到图书馆自习一次，把复习笔记的重点整理出来。',
      },
      {
        id: 'accept-prep',
        label: '【委托】考前互助',
        cost: 1,
        acceptQuestId: 'quest-a-prep',
        effects: [],
        resultText: '你答应同学A：三天内一起到图书馆自习两次，互相讲透易错的知识点。',
      },
    ],
  },
  'dialogue-npc-b': {
    id: 'dialogue-npc-b',
    npcId: 'npc-b',
    text: '同学B靠过来，带着点试探的笑：“班长竞选马上开始了。你最近这么活跃，不会只是随便说说吧？”',
    greetings: [
      {
        requires: [{ type: 'questStatus', questId: 'quest-b-showcase', status: 'active' }],
        text: '同学B抱着胳膊靠在桌边：“来得正好，投篮练得怎么样了？我托你给班级活动热场，可还等着看呢。”',
      },
      {
        requires: [{ type: 'questStatus', questId: 'quest-b-court', status: 'active' }],
        text: '同学B压低声音：“我托你问C的事，有眉目了吗？别让我等太久，竞选可不等人。”',
      },
      {
        requires: [{ type: 'reputationAtMost', key: 'reliability', value: 42 }],
        text: '同学B抬眼看了看你，笑意淡了些：“最近走廊里的风言风语，你也听到了吧？我这儿可都记着。”',
      },
      {
        requires: [{ type: 'npcTrustAtLeast', value: 60 }],
        text: '同学B一见你就把椅子转了过来：“坐。今天不兜圈子，聊聊班里的事。”',
      },
      {
        requires: [{ type: 'npcAffinityAtLeast', value: 55 }],
        text: '同学B朝你扬了扬下巴：“哟，今天主动过来了？那就聊点实在的。”',
      },
    ],
    choices: [
      ...buildChoices('同学B'),
      {
        id: 'b-probe',
        label: '试探B的竞选打算',
        effects: [
          { type: 'affinity', npcId: 'target', delta: 1 },
          { type: 'trust', npcId: 'target', delta: 2 },
          { type: 'stat', stat: 'influence', delta: 1 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你没有急着亮底牌，而是顺着同学B的话头聊了几句。B虽然没有全说，但也透露出自己很在意这次竞选：好感 +1，信任 +2，影响力 +1，精力 -1。',
      },
      {
        id: 'b-idea',
        label: '和B商量班级活动点子',
        effects: [
          { type: 'affinity', npcId: 'target', delta: 1 },
          { type: 'respect', npcId: 'target', delta: 2 },
          { type: 'mood', npcId: 'target', delta: 2 },
          { type: 'stat', stat: 'influence', delta: 1 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你认真和同学B碰了几个班级活动的点子，还补上了他没想到的细节。B听得眼睛发亮：“行啊，你脑子转得不慢。”：好感 +1、认可 +2、B心情 +2、影响力 +1、精力 -1。',
      },
      {
        id: 'accept-showcase',
        label: '【委托】给班级活动热场',
        cost: 1,
        acceptQuestId: 'quest-b-showcase',
        effects: [],
        resultText: '你答应同学B：三天内到操场的定点投篮挑战里拿到 B 级以上，为班级活动热场。',
      },
      {
        id: 'accept-court',
        label: '【委托】和C聊一次竞选',
        cost: 1,
        acceptQuestId: 'quest-b-court',
        effects: [],
        resultText: '你答应同学B：两天内找同学C聊聊，听听C对这次竞选的真实想法，再回来告诉B。',
      },
    ],
  },
  'dialogue-npc-c': {
    id: 'dialogue-npc-c',
    npcId: 'npc-c',
    text: '同学C朝你点点头，声音不大但很认真：“正好想找个人说说话。班里最近的气氛，你怎么看？”',
    greetings: [
      {
        requires: [{ type: 'questStatus', questId: 'quest-c-roster', status: 'active' }],
        text: '同学C看见你，先问了一句：“值日表的事，问得怎么样了？慢慢来，但要问清楚。”',
      },
      {
        requires: [{ type: 'questStatus', questId: 'quest-c-message', status: 'active' }],
        text: '同学C轻声问：“B最近怎么说？你不用替他圆，照实告诉我就行。”',
      },
      {
        requires: [{ type: 'reputationAtMost', key: 'reliability', value: 42 }],
        text: '同学C看着你，斟酌了一会儿才开口：“有件事我一直想问……最近答应同学的事，你还放在心上吗？”',
      },
      {
        requires: [{ type: 'npcTrustAtLeast', value: 65 }],
        text: '同学C朝你点点头，把声音放轻了些：“正好想找个人说说话。班里最近的气氛，你怎么看？”',
      },
      {
        requires: [{ type: 'npcAffinityAtLeast', value: 55 }],
        text: '同学C把书往旁边挪了挪：“你来了。坐一会儿吗？我刚好有些事想不明白。”',
      },
    ],
    choices: [
      ...buildChoices('同学C'),
      {
        id: 'c-listen',
        label: '听C说说班里的近况',
        effects: [
          { type: 'affinity', npcId: 'target', delta: 3 },
          { type: 'trust', npcId: 'target', delta: 2 },
          { type: 'stat', stat: 'knowledge', delta: 1 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你安静地听同学C讲了班里那些容易被忽略的小事。C说得很细，你也更清楚大家在想什么：好感 +3，信任 +2，学业 +1，精力 -1。',
      },
      {
        id: 'c-fair',
        label: '请C说说班里不公平的事',
        effects: [
          { type: 'trust', npcId: 'target', delta: 2 },
          { type: 'respect', npcId: 'target', delta: 1 },
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你请同学C把近期班里让人心里不舒服的几件事说清楚。C一开始有些犹豫，见你真的在听，便一条一条讲了下去：信任 +2、认可 +1、体谅 +1、精力 -1。',
      },
      {
        id: 'accept-message',
        label: '【委托】把话带给同学B',
        cost: 1,
        acceptQuestId: 'quest-c-message',
        effects: [],
        resultText: '你答应同学C：两天内找同学B聊一聊，看看B对班里最近气氛的真实想法。',
      },
      {
        id: 'accept-roster',
        label: '【委托】把值日表问清楚',
        cost: 1,
        acceptQuestId: 'quest-c-roster',
        effects: [],
        resultText: '你答应同学C：两天内在走廊里打听清楚值日表的安排，回来给C一个说法。',
      },
    ],
  },
};
