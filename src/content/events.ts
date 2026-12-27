import type { EventDef } from '../core/types';

/**
 * 每周固定事件（班级议事会、随堂小测）+ 由玩家行为触发的动态事件（流言风波）。
 * 周四随堂小测、周五议事会的既有触发时间与选项 id 保持不变。
 */
export const EVENTS: EventDef[] = [
  {
    id: 'weekly-council',
    title: '班级议事会',
    text: '周五下午的班级议事会上，大家讨论这一周的班级事务。有人提到了你的名字，轮到你表态了。',
    trigger: { weekday: 4, period: 'afternoon' },
    repeat: 'weekly',
    choices: [
      {
        id: 'show-academic',
        label: '展示本周学习成果',
        requires: [{ type: 'statAtLeast', stat: 'knowledge', value: 20 }],
        effects: [
          { type: 'stat', stat: 'influence', delta: 6 },
          { type: 'stat', stat: 'energy', delta: -3 },
        ],
        resultText: '你把本周整理的学习成果摊开来讲，条理清楚，赢得不少认可：影响力 +6，精力 -3，担当也有所提升。',
      },
      {
        id: 'rally-supporters',
        label: '为支持者发声',
        requires: [{ type: 'supportersAtLeast', value: 1 }],
        effects: [
          { type: 'stat', stat: 'influence', delta: 5 },
          { type: 'trust', npcId: 'all', delta: 2 },
        ],
        resultText: '你替愿意支持你的同学把心里话说了出来，班里的同学更信任你了：影响力 +5，全体信任 +2。',
      },
      {
        id: 'observe',
        label: '低调旁听',
        effects: [{ type: 'stat', stat: 'influence', delta: 1 }],
        resultText: '你没有多说什么，安静地听完了议事会，把各方的态度记在心里：影响力 +1。',
      },
    ],
  },
  {
    id: 'weekly-quiz',
    title: '随堂小测',
    text: '周四上午的随堂小测开始了，老师把卷子发了下来。教室里只剩下笔尖划过纸面的声音。',
    trigger: { weekday: 3, period: 'morning' },
    repeat: 'weekly',
    choices: [
      {
        id: 'take-seriously',
        label: '认真作答',
        effects: [
          { type: 'stat', stat: 'knowledge', delta: 4 },
          { type: 'stat', stat: 'energy', delta: -3 },
        ],
        resultText: '你认真答完了整张卷子，把不会的题也标了出来准备课后弄懂：学业 +4，精力 -3。',
      },
      {
        id: 'guess',
        label: '凭感觉作答',
        effects: [
          { type: 'stat', stat: 'knowledge', delta: 2 },
          { type: 'stat', stat: 'energy', delta: -1 },
        ],
        resultText: '你凭感觉答完了卷子，成绩大概中规中矩：学业 +2，精力 -1。',
      },
      {
        id: 'rest',
        label: '趴下休息',
        effects: [{ type: 'stat', stat: 'energy', delta: 5 }],
        resultText: '你趴在桌上休息了一会儿，精神恢复了些：精力 +5。',
      },
    ],
  },
  {
    id: 'rumor-storm',
    title: '走廊里的风声',
    text: '你之前答应的事没有做到，走廊里不知什么时候传开了议论。几位同学看你的眼神有些微妙——同学B抱着胳膊站在一旁，似乎在等你怎么解释。',
    trigger: {
      weekday: 2,
      period: 'afternoon',
      requires: [{ type: 'reputationAtMost', key: 'reliability', value: 42 }],
    },
    repeat: 'weekly',
    choices: [
      {
        id: 'own-up',
        label: '坦白承认，把没做好的事补上',
        effects: [
          { type: 'stat', stat: 'energy', delta: -3 },
          { type: 'stat', stat: 'influence', delta: -1 },
        ],
        resultText: '你没有找借口，当着大家的面承认自己失了约，并说清楚打算怎么补上。气氛还是有些尴尬，但至少有人愿意再相信你一次。',
      },
      {
        id: 'explain',
        label: '解释前因后果，希望被理解',
        effects: [{ type: 'trust', npcId: 'all', delta: 1 }],
        resultText: '你尽量平静地解释了当时的难处。有人点头表示理解，也有人仍然保留意见。',
      },
      {
        id: 'ignore',
        label: '不理会，清者自清',
        effects: [{ type: 'stat', stat: 'influence', delta: -1 }],
        resultText: '你没有回应，继续做自己的事。议论没有立刻停下，你在班里的口碑又淡了一些。',
      },
    ],
  },

  {
    id: 'class-gathering',
    title: '周五放学后的小聚',
    text: '周五放学铃响过，已经有两位同学愿意响应你的号召。同学B抱着篮球在门口晃了晃：“难得有空，要不要一起去操场放松一下？或者你想把大家留下来一起学习也行。”',
    trigger: { weekday: 4, period: 'afterSchool', requires: [{ type: 'supportersAtLeast', value: 2 }] },
    repeat: 'once',
    choices: [
      {
        id: 'join-gathering',
        label: '提议去操场小聚，放松一下',
        effects: [
          { type: 'affinity', npcId: 'all', delta: 2 },
          { type: 'stat', stat: 'energy', delta: -2 },
        ],
        resultText: '你把大家带到操场，聊着天、投着篮，气氛轻松了不少：全体好感 +2，精力 -2，彼此关系也更近了。',
      },
      {
        id: 'study-group',
        label: '把聚会改成学习互助',
        effects: [
          { type: 'stat', stat: 'knowledge', delta: 2 },
          { type: 'affinity', npcId: 'npc-a', delta: 1 },
        ],
        resultText: '你提议把这次小聚变成学习互助，同学A很赞成，同学C也觉得有意义，只有同学B嘀咕了一句“真扫兴”。',
      },
      {
        id: 'skip-gathering',
        label: '谢过大家，自己先回家休息',
        effects: [{ type: 'stat', stat: 'energy', delta: 2 }],
        resultText: '你婉拒了这次小聚，先回家休息了一会儿：精力 +2。有人理解，也有人觉得你不太合群。',
      },
    ],
  },

  {
    id: 'duty-roster',
    title: '早读前的值日表',
    text: '早读前，走廊公告栏前围了几个人。值日表上，同一组同学连续三天被排到最重的清扫任务。同学C站在人群外，看着那张表，眉头微微皱着。',
    trigger: {
      weekday: 1,
      period: 'morning',
      requires: [
        { type: 'reputationAtLeast', key: 'reliability', value: 55 },
        { type: 'supportersAtLeast', value: 1 },
      ],
    },
    repeat: 'once',
    choices: [
      {
        id: 'roster-report',
        label: '和C一起问清楚，再把情况反映给班主任',
        effects: [
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'reputation', key: 'reliability', delta: 1 },
          { type: 'trust', npcId: 'npc-c', delta: 2 },
          { type: 'respect', npcId: 'npc-c', delta: 1 },
          { type: 'trust', npcId: 'npc-a', delta: 1 },
          { type: 'mood', npcId: 'npc-c', delta: 2 },
        ],
        resultText: '你和同学C把值日安排的来龙去脉问了个清楚，又一起把情况反映给班主任。C第一次主动和你站得很近：“总算有人愿意把这件小事当回事。”体谅 +1、守信 +1，C信任 +2、认可 +1。',
      },
      {
        id: 'roster-cover',
        label: '先替那一组把最重的活干完',
        effects: [
          { type: 'stat', stat: 'energy', delta: -2 },
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'affinity', npcId: 'npc-a', delta: 1 },
          { type: 'affinity', npcId: 'npc-c', delta: 1 },
          { type: 'trust', npcId: 'npc-c', delta: 1 },
        ],
        resultText: '你没多说什么，卷起袖子替那一组把最重的清扫做了。C看着你，轻轻点了点头。体谅 +1，A/C好感 +1，精力 -2。',
      },
      {
        id: 'roster-ignore',
        label: '当作没看见，先忙自己的事',
        effects: [
          { type: 'reputation', key: 'empathy', delta: -1 },
          { type: 'trust', npcId: 'npc-c', delta: -1 },
          { type: 'mood', npcId: 'npc-c', delta: -2 },
        ],
        resultText: '你看了一眼那张值日表，没有停下脚步。C把这一切看在眼里，什么也没说：体谅 -1，C信任 -1、心情 -2。',
      },
    ],
  },
  {
    id: 'blackboard-wall',
    title: '放学前的黑板报',
    text: '下午最后一节课前，教室后面的黑板报还留着上周的内容。同学A想换成复习专题，同学B想画运动会，同学C觉得该留一半写班级提案的进度。三个人都看着你，等你这个“有主意的人”说句话。',
    trigger: {
      weekday: 2,
      period: 'afternoon',
      requires: [
        { type: 'reputationAtLeast', key: 'empathy', value: 55 },
        { type: 'supportersAtLeast', value: 1 },
      ],
    },
    repeat: 'once',
    choices: [
      {
        id: 'board-balanced',
        label: '做成复习专题 + 班级提案进度双栏',
        effects: [
          { type: 'reputation', key: 'leadership', delta: 1 },
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'respect', npcId: 'npc-a', delta: 1 },
          { type: 'respect', npcId: 'npc-c', delta: 1 },
          { type: 'trust', npcId: 'npc-a', delta: 1 },
          { type: 'trust', npcId: 'npc-c', delta: 1 },
          { type: 'mood', npcId: 'npc-b', delta: -1 },
        ],
        resultText: '你把黑板分成两栏：一栏放同学A整理的复习要点，一栏写班级提案的进度。A和C都点头，B虽然有些扫兴，但也不得不承认这样“看起来挺像回事”。担当 +1、体谅 +1。',
      },
      {
        id: 'board-sports',
        label: '让B画运动会，先把气氛带起来',
        effects: [
          { type: 'affinity', npcId: 'npc-b', delta: 2 },
          { type: 'trust', npcId: 'npc-b', delta: 1 },
          { type: 'respect', npcId: 'npc-b', delta: 1 },
          { type: 'mood', npcId: 'npc-b', delta: 2 },
          { type: 'mood', npcId: 'npc-a', delta: -1 },
        ],
        resultText: '你拍板让B来设计运动会的版面。B一下子就来了精神，抓起粉笔开始画；A看着被挤到角落的复习专题，轻轻叹了口气。B好感 +2、信任 +1、认可 +1。',
      },
      {
        id: 'board-ask',
        label: '先让每个人说一说，再一起定',
        effects: [
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'trust', npcId: 'all', delta: 1 },
          { type: 'mood', npcId: 'npc-a', delta: 1 },
          { type: 'mood', npcId: 'npc-b', delta: 1 },
          { type: 'mood', npcId: 'npc-c', delta: 1 },
        ],
        resultText: '你没有急着拍板，而是让三个人各说一句。最后讨论出的版面不算完美，但每一条意见都被听见了。体谅 +1，全体信任 +1、心情 +1。',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Stage 10 教师事件（可选参与，不参与不惩罚；每周最多触发 2 个）
  // -------------------------------------------------------------------------
  {
    id: 'math-class-helper',
    title: '数学课的课堂小帮手',
    text: '周一下午的数学课，陈老师抱着一摞刚批完的练习册走进教室：“哪位同学愿意帮我把练习册按小组发下去？发完再回到座位跟大家一起看第三题。”',
    trigger: { weekday: 0, period: 'afternoon', minDay: 2, locationId: 'classroom' },
    teacherEvent: true,
    repeat: 'once',
    choices: [
      {
        id: 'math-help',
        label: '站起来帮陈老师分发练习册',
        effects: [
          { type: 'stat', stat: 'knowledge', delta: 2 },
          { type: 'stat', stat: 'energy', delta: -2 },
        ],
        resultText: '你接过练习册，按小组一份一份发下去，回到座位时正好跟上第三题。陈老师朝你点了点头：学业 +2，精力 -2。',
      },
      {
        id: 'math-listen',
        label: '先专心听课，课后再去帮忙',
        effects: [],
        resultText: '你选择先把这道题听懂。陈老师没有勉强你，下课后你把练习册按组放好，也没有被扣分。',
      },
    ],
  },
  {
    id: 'chinese-expression',
    title: '语文课的表达练习',
    text: '周三下午的语文课，林老师请大家合上课本，用自己的话说一说对这篇课文的理解：“不用怕说错，重要的是把想法讲清楚。”',
    trigger: {
      weekday: 2,
      period: 'afternoon',
      minDay: 6,
      locationId: 'classroom',
      requires: [{ type: 'statAtLeast', stat: 'knowledge', value: 15 }],
    },
    teacherEvent: true,
    repeat: 'once',
    choices: [
      {
        id: 'chinese-share',
        label: '举手说说自己对课文的理解',
        effects: [
          { type: 'reputation', key: 'empathy', delta: 1 },
          { type: 'stat', stat: 'knowledge', delta: 1 },
        ],
        resultText: '你举手把自己的理解讲了出来，也认真接住了同学的不同看法。林老师说你“敢表达，也肯倾听”：体谅 +1，学业 +1。',
      },
      {
        id: 'chinese-listen',
        label: '先听同学发言，把自己的想法记在心里',
        effects: [],
        resultText: '你认真听了几位同学的表达，也把自己的想法记在课本边角。林老师说，愿意倾听也是表达的一部分；你没有勉强自己，也没有被扣分。',
      },
    ],
  },
  {
    id: 'english-word-challenge',
    title: '英语课的单词挑战',
    text: '周二下午的英语课上，周老师写完单词卡，笑着问：“有没有同学愿意上来挑战一下？把这三张词卡拼成一句通顺的话。没准备好也没关系，先看看别人怎么做也行。”',
    trigger: { weekday: 1, period: 'afternoon', minDay: 7, locationId: 'classroom' },
    teacherEvent: true,
    repeat: 'once',
    choices: [
      {
        id: 'english-try',
        label: '举手接受周老师的单词挑战',
        effects: [{ type: 'stat', stat: 'knowledge', delta: 2 }],
        resultText: '你走上讲台，把三张词卡排成了一句完整的英文句子。周老师带头鼓起掌来：学业 +2。',
      },
      {
        id: 'english-pair',
        label: '和同桌互相抽背这几个单词',
        effects: [
          { type: 'stat', stat: 'knowledge', delta: 1 },
          { type: 'affinity', npcId: 'npc-c', delta: 1 },
        ],
        resultText: '你没上台，而是和同桌互相抽背了几个单词，把读音和意思都对了一遍：学业 +1，C好感 +1。',
      },
      {
        id: 'english-watch',
        label: '先看其他同学挑战，自己在心里默念',
        effects: [],
        resultText: '你坐在座位上跟着默念了几遍，没有勉强自己。周老师说，准备好了再举手也一样：没有扣分。',
      },
    ],
  },
];
