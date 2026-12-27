import { describe, expect, it } from 'vitest';
import { GAME_CONTENT } from '../src/content';
import { validateContent } from '../src/core/content-validate';

describe('正式内容完整性与结构', () => {
  it('GAME_CONTENT 通过全部校验', () => {
    expect(validateContent(GAME_CONTENT)).toEqual([]);
  });

  it('基本规模与出口双向性', () => {
    expect(Object.keys(GAME_CONTENT.locations)).toHaveLength(8);
    expect(Object.keys(GAME_CONTENT.npcs)).toHaveLength(3);
    expect(GAME_CONTENT.actions).toHaveLength(15);
    expect(GAME_CONTENT.events).toHaveLength(9);
    expect(GAME_CONTENT.quests).toHaveLength(6);
    expect(GAME_CONTENT.npcs['npc-a']?.style).toBe('scholar');
    expect(GAME_CONTENT.npcs['npc-a']?.initial.respect).toBe(55);

    const classroom = GAME_CONTENT.locations.classroom;
    expect(classroom?.exits).toEqual(['corridor']);
    expect(GAME_CONTENT.locations.corridor?.exits.slice().sort()).toEqual(
      ['cafeteria', 'classroom', 'home', 'library', 'office', 'playground', 'rooftop'].sort(),
    );
    for (const newId of ['office', 'home'] as const) {
      expect(GAME_CONTENT.locations[newId]?.exits).toEqual(['corridor']);
      expect(GAME_CONTENT.locations[newId]?.theme).toBe(newId);
    }

    for (const [id, location] of Object.entries(GAME_CONTENT.locations)) {
      for (const exit of location.exits) {
        expect(GAME_CONTENT.locations[exit]?.exits).toContain(id);
      }
    }
  });

  it('每个 NPC 的日程覆盖 5 天 × 3 时段，且每个时段只在一个地点', () => {
    for (const npc of Object.values(GAME_CONTENT.npcs)) {
      expect(npc.schedule).toHaveLength(15);
      const slots = new Set(npc.schedule.map((entry) => `${entry.weekday}:${entry.period}`));
      expect(slots.size).toBe(15);
      for (const entry of npc.schedule) {
        expect(entry.weekday).toBeGreaterThanOrEqual(0);
        expect(entry.weekday).toBeLessThan(5);
        expect(entry.locationId in GAME_CONTENT.locations).toBe(true);
      }
    }
  });

  it('对话与 NPC 一一对应，且对话选项是目标型效果', () => {
    for (const npc of Object.values(GAME_CONTENT.npcs)) {
      const dialogue = GAME_CONTENT.dialogues[npc.dialogueId];
      expect(dialogue).toBeDefined();
      expect(dialogue?.npcId).toBe(npc.id);
      for (const choice of dialogue?.choices ?? []) {
        for (const effect of choice.effects) {
          if (effect.type === 'affinity' || effect.type === 'trust') {
            expect(effect.npcId).toBe('target');
          }
        }
      }
    }
  });

  it('事件：议事会（周五下午）、随堂小测（周四上午）与动态流言事件（低守信触发）', () => {
    const council = GAME_CONTENT.events.find((event) => event.id === 'weekly-council');
    expect(council?.repeat).toBe('weekly');
    expect(council?.trigger).toEqual({ weekday: 4, period: 'afternoon' });
    expect(council?.choices.map((choice) => choice.id)).toEqual([
      'show-academic',
      'rally-supporters',
      'observe',
    ]);

    const quiz = GAME_CONTENT.events.find((event) => event.id === 'weekly-quiz');
    expect(quiz?.repeat).toBe('weekly');
    expect(quiz?.trigger).toEqual({ weekday: 3, period: 'morning' });

    const rumor = GAME_CONTENT.events.find((event) => event.id === 'rumor-storm');
    expect(rumor?.trigger.weekday).toBe(2);
    expect(rumor?.trigger.requires).toEqual([
      { type: 'reputationAtMost', key: 'reliability', value: 42 },
    ]);
    expect(rumor?.choices.map((choice) => choice.id)).toEqual(['own-up', 'explain', 'ignore']);

    const gathering = GAME_CONTENT.events.find((event) => event.id === 'class-gathering');
    expect(gathering?.repeat).toBe('once');
    expect(gathering?.trigger.weekday).toBe(4);
    expect(gathering?.trigger.period).toBe('afterSchool');
    expect(gathering?.trigger.requires).toEqual([{ type: 'supportersAtLeast', value: 2 }]);
    expect(gathering?.choices.map((choice) => choice.id)).toEqual(['join-gathering', 'study-group', 'skip-gathering']);
  });

  it('委托定义：现有同学发起、目标可达成、完成与失约都有后果', () => {
    const a = GAME_CONTENT.quests.find((quest) => quest.id === 'quest-a-notes');
    expect(a?.giverNpcId).toBe('npc-a');
    expect(a?.objective.kind).toBe('action');
    expect(a?.objective.targetId).toBe('study-library');
    expect(a?.rewards.memory?.[0]?.kind).toBe('helped');
    expect(a?.failure.memory?.[0]?.kind).toBe('promise-broken');
    const c = GAME_CONTENT.quests.find((quest) => quest.id === 'quest-c-message');
    expect(c?.giverNpcId).toBe('npc-c');
    expect(c?.objective.kind).toBe('talk-npc');
    expect(c?.objective.targetId).toBe('npc-b');
    // 两位委托人的对话里都有对应接取选项
    const aDialogue = GAME_CONTENT.dialogues['dialogue-npc-a'];
    const cDialogue = GAME_CONTENT.dialogues['dialogue-npc-c'];
    expect(aDialogue?.choices.some((choice) => choice.acceptQuestId === 'quest-a-notes')).toBe(true);
    expect(cDialogue?.choices.some((choice) => choice.acceptQuestId === 'quest-c-message')).toBe(true);
    expect(GAME_CONTENT.quests.some((quest) => quest.id === 'quest-a-prep' && quest.objective.count === 2 && quest.giverNpcId === 'npc-a')).toBe(true);
    expect(GAME_CONTENT.quests.some((quest) => quest.id === 'quest-b-showcase' && quest.objective.kind === 'shoot-grade' && quest.giverNpcId === 'npc-b')).toBe(true);
    expect(GAME_CONTENT.dialogues['dialogue-npc-b']?.choices.some((choice) => choice.acceptQuestId === 'quest-b-showcase')).toBe(true);
  });

  it('正式文案不再使用示例/待设计确认占位，且既有地点、NPC 与日程仍在', () => {
    for (const location of Object.values(GAME_CONTENT.locations)) {
      expect(location.description).not.toContain('示例');
      expect(location.description.length).toBeGreaterThan(15);
    }
    for (const npc of Object.values(GAME_CONTENT.npcs)) {
      expect(npc.description).not.toContain('示例');
      expect(npc.role.length).toBeGreaterThan(2);
    }
    for (const dialogue of Object.values(GAME_CONTENT.dialogues)) {
      expect(dialogue.text).not.toContain('示例');
    }
    for (const event of GAME_CONTENT.events) {
      expect(event.title).not.toContain('示例');
      expect(event.text).not.toContain('示例');
    }
    for (const action of GAME_CONTENT.actions) {
      expect(action.resultText).not.toContain('示例');
    }
    expect(Object.keys(GAME_CONTENT.npcs)).toEqual(['npc-a', 'npc-b', 'npc-c']);
  });
});

describe('内容校验器能发现破坏性错误', () => {
  it('未知出口与单向出口', () => {
    const content = structuredClone(GAME_CONTENT);
    content.locations.classroom?.exits.push('nowhere');
    const problems = validateContent(content);
    expect(problems.some((problem) => problem.includes('出口不存在'))).toBe(true);

    const asymmetric = structuredClone(GAME_CONTENT);
    asymmetric.locations.classroom?.exits.push('library');
    expect(validateContent(asymmetric).some((problem) => problem.includes('不是双向'))).toBe(true);
  });

  it('未知 NPC、重复事件 id、事件中使用 target 效果、未知选项条件', () => {
    const badNpc = structuredClone(GAME_CONTENT);
    badNpc.npcs['npc-a']!.dialogueId = 'missing-dialogue';
    expect(validateContent(badNpc).some((problem) => problem.includes('dialogueId 不存在'))).toBe(true);

    const dupEvent = structuredClone(GAME_CONTENT);
    dupEvent.events[1]!.id = dupEvent.events[0]!.id;
    expect(validateContent(dupEvent).some((problem) => problem.includes('id 重复'))).toBe(true);

    const targetInEvent = structuredClone(GAME_CONTENT);
    targetInEvent.events[0]!.choices[0]!.effects.push({
      type: 'trust',
      npcId: 'target',
      delta: 1,
    });
    expect(validateContent(targetInEvent).some((problem) => problem.includes('target 只能用于对话'))).toBe(
      true,
    );

    const badFlag = structuredClone(GAME_CONTENT);
    badFlag.actions[0]!.requirements = [{ type: 'flagAtLeast', key: '', value: 1 }];
    expect(validateContent(badFlag).some((problem) => problem.includes('flag key 必须非空'))).toBe(true);
  });

  it('日程重复/地点非法会被发现', () => {
    const content = structuredClone(GAME_CONTENT);
    content.npcs['npc-a']!.schedule.push({
      weekday: 0,
      period: 'morning',
      locationId: 'classroom',
    });
    const problems = validateContent(content);
    expect(problems.some((problem) => problem.includes('重复'))).toBe(true);
  });

  it('内容校验能发现非法委托/接取选项与未知评价条件', () => {
    const badQuest = structuredClone(GAME_CONTENT);
    badQuest.quests[0]!.giverNpcId = 'npc-missing';
    badQuest.quests[0]!.dueDays = 0;
    badQuest.quests[0]!.objective.targetId = 'action-missing';
    const problems = validateContent(badQuest);
    expect(problems.some((problem) => problem.includes('giverNpcId 不存在'))).toBe(true);
    expect(problems.some((problem) => problem.includes('dueDays'))).toBe(true);
    expect(problems.some((problem) => problem.includes('不是已知行动'))).toBe(true);

    const badChoice = structuredClone(GAME_CONTENT);
    badChoice.dialogues['dialogue-npc-b']!.choices[0]!.acceptQuestId = 'quest-a-notes';
    expect(validateContent(badChoice).some((problem) => problem.includes('只能接取当前对话 NPC 的委托'))).toBe(true);

    const badCondition = structuredClone(GAME_CONTENT);
    badCondition.events[2]!.trigger.requires = [{ type: 'reputationAtMost', key: 'charisma' as never, value: 50 }];
    expect(validateContent(badCondition).some((problem) => problem.includes('未知的班级评价'))).toBe(true);
  });
});
