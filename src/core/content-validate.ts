/**
 * 内容完整性校验（纯 TypeScript，不依赖 Phaser/DOM）。
 * 在内容模块加载时执行，尽早暴露示例/正式内容中的引用错误。
 */

import {
  PERIODS,
  type Condition,
  type Effect,
  type FlagValue,
  type GameContent,
  type Period,
} from './types';

type EffectContext = 'dialogue' | 'action' | 'event';

const STAT_KEYS = ['energy', 'knowledge', 'influence'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isFlagValue(value: unknown): value is FlagValue {
  return (
    typeof value === 'boolean' ||
    typeof value === 'string' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function isPeriod(value: unknown): value is Period {
  return typeof value === 'string' && (PERIODS as readonly string[]).includes(value);
}

function checkStatKey(stat: unknown, where: string, problems: string[]): void {
  if (typeof stat !== 'string' || !(STAT_KEYS as readonly string[]).includes(stat)) {
    problems.push(`${where}: 未知属性 ${String(stat)}`);
  }
}

function checkConditions(
  conditions: Condition[] | undefined,
  ctx: EffectContext,
  content: GameContent,
  where: string,
  problems: string[],
): void {
  if (conditions === undefined) return;
  if (!Array.isArray(conditions)) {
    problems.push(`${where}: requires 必须是数组`);
    return;
  }
  conditions.forEach((condition, index) => {
    const at = `${where}.requires[${index}]`;
    if (!isRecord(condition)) {
      problems.push(`${at}: 条件不是对象`);
      return;
    }
    const type = condition.type;
    switch (type) {
      case 'statAtLeast':
      case 'statAtMost': {
        checkStatKey(condition.stat, at, problems);
        if (!isFiniteNumber(condition.value)) problems.push(`${at}: value 必须是数字`);
        break;
      }
      case 'npcAffinityAtLeast':
      case 'npcTrustAtLeast': {
        if (ctx !== 'dialogue') problems.push(`${at}: ${type} 只能用于对话选择`);
        if (!isFiniteNumber(condition.value) || condition.value < 0 || condition.value > 100) {
          problems.push(`${at}: value 必须在 0..100`);
        }
        break;
      }
      case 'flagEquals': {
        if (!isNonEmptyString(condition.key)) problems.push(`${at}: flag key 必须非空`);
        if (!isFlagValue(condition.value)) problems.push(`${at}: flag 值非法`);
        break;
      }
      case 'flagAtLeast': {
        if (!isNonEmptyString(condition.key)) problems.push(`${at}: flag key 必须非空`);
        if (!isFiniteNumber(condition.value)) problems.push(`${at}: value 必须是数字`);
        break;
      }
      case 'supportersAtLeast':
      case 'actionPointsAtLeast': {
        if (!isFiniteNumber(condition.value) || !Number.isInteger(condition.value) || condition.value < 0) {
          problems.push(`${at}: value 必须是非负整数`);
        }
        break;
      }
      case 'reputationAtLeast':
      case 'reputationAtMost': {
        if (
          condition.key !== 'reliability' &&
          condition.key !== 'leadership' &&
          condition.key !== 'empathy'
        ) {
          problems.push(`${at}: 未知的班级评价 key ${String(condition.key)}`);
        }
        if (!isFiniteNumber(condition.value) || condition.value < 0 || condition.value > 100) {
          problems.push(`${at}: value 必须在 0..100`);
        }
        break;
      }
      case 'questStatus': {
        if (!isNonEmptyString(condition.questId) || !(content.quests ?? []).some((quest) => quest.id === condition.questId)) {
          problems.push(`${at}: 未知委托 ${String(condition.questId)}`);
        }
        if (condition.status !== 'active' && condition.status !== 'completed' && condition.status !== 'failed') {
          problems.push(`${at}: 非法委托状态 ${String(condition.status)}`);
        }
        break;
      }
      case 'all':
      case 'any': {
        if (!Array.isArray(condition.conditions)) {
          problems.push(`${at}: conditions 必须是数组`);
        } else {
          checkConditions(condition.conditions, ctx, content, at, problems);
        }
        break;
      }
      case 'not': {
        checkConditions([condition.condition], ctx, content, at, problems);
        break;
      }
      default:
        problems.push(`${at}: 未知条件类型 ${String(type)}`);
    }
  });
}

function checkEffects(
  effects: Effect[],
  ctx: EffectContext,
  content: GameContent,
  where: string,
  problems: string[],
): void {
  if (!Array.isArray(effects)) {
    problems.push(`${where}: effects 必须是数组`);
    return;
  }
  effects.forEach((effect, index) => {
    const at = `${where}.effects[${index}]`;
    if (!isRecord(effect)) {
      problems.push(`${at}: 效果不是对象`);
      return;
    }
    switch (effect.type) {
      case 'stat': {
        checkStatKey(effect.stat, at, problems);
        if (!isFiniteNumber(effect.delta)) problems.push(`${at}: delta 必须是数字`);
        break;
      }
      case 'affinity':
      case 'trust':
      case 'respect':
      case 'mood': {
        const target = effect.npcId;
        if (!isNonEmptyString(target)) {
          problems.push(`${at}: npcId 必须非空`);
        } else if (target === 'target') {
          if (ctx !== 'dialogue') problems.push(`${at}: target 只能用于对话效果`);
        } else if (target !== 'all' && !(target in content.npcs)) {
          problems.push(`${at}: 未知 npcId ${target}`);
        }
        if (!isFiniteNumber(effect.delta)) problems.push(`${at}: delta 必须是数字`);
        break;
      }
      case 'reputation': {
        if (effect.key !== 'reliability' && effect.key !== 'leadership' && effect.key !== 'empathy') {
          problems.push(`${at}: 未知班级评价 ${String(effect.key)}`);
        }
        if (!isFiniteNumber(effect.delta)) problems.push(`${at}: delta 必须是数字`);
        break;
      }
      case 'setFlag': {
        if (!isNonEmptyString(effect.key)) problems.push(`${at}: flag key 必须非空`);
        if (!isFlagValue(effect.value)) problems.push(`${at}: flag 值非法`);
        break;
      }
      case 'addFlag': {
        if (!isNonEmptyString(effect.key)) problems.push(`${at}: flag key 必须非空`);
        if (!isFiniteNumber(effect.delta)) problems.push(`${at}: delta 必须是数字`);
        break;
      }
      default:
        problems.push(`${at}: 未知效果类型 ${String((effect as { type?: unknown }).type)}`);
    }
  });
}

function checkNumberInRange(
  value: unknown,
  min: number,
  max: number,
  where: string,
  problems: string[],
): void {
  if (!isFiniteNumber(value) || value < min || value > max) {
    problems.push(`${where}: 必须是 ${min}..${max} 的数字`);
  }
}

export function validateContent(content: GameContent): string[] {
  const problems: string[] = [];
  const { config } = content;

  // --- config ---
  if (!isNonEmptyString(config.title)) problems.push('config.title 必须非空');
  if (!isNonEmptyString(config.version)) problems.push('config.version 必须非空');
  if (!Number.isInteger(config.daysPerWeek) || config.daysPerWeek < 1 || config.daysPerWeek > 7) {
    problems.push('config.daysPerWeek 必须是 1..7 的整数');
  }
  for (const period of PERIODS) {
    const ap = config.actionPoints[period];
    if (!Number.isInteger(ap) || ap < 0) {
      problems.push(`config.actionPoints.${period} 必须是非负整数`);
    }
  }
  if (!Number.isInteger(config.startDay) || config.startDay < 1) {
    problems.push('config.startDay 必须是 >=1 的整数');
  }
  if (!isFiniteNumber(config.restEnergy) || config.restEnergy < 0) {
    problems.push('config.restEnergy 必须是非负数');
  }
  for (const key of ['supporterAffinity', 'supporterTrust', 'opponentAffinity', 'opponentTrust'] as const) {
    checkNumberInRange(config.power[key], 0, 100, `config.power.${key}`, problems);
  }
  if (config.power.supporterAffinity <= config.power.opponentAffinity) {
    problems.push('config.power: supporterAffinity 必须大于 opponentAffinity');
  }
  if (config.power.supporterTrust <= config.power.opponentTrust) {
    problems.push('config.power: supporterTrust 必须大于 opponentTrust');
  }
  if (!(config.startLocationId in content.locations)) {
    problems.push(`config.startLocationId 不存在：${config.startLocationId}`);
  }

  // --- locations ---
  for (const [id, location] of Object.entries(content.locations)) {
    if (id !== location.id) problems.push(`locations[${id}]: id 必须与 key 一致`);
    if (!isNonEmptyString(location.name)) problems.push(`locations[${id}]: name 必须非空`);
    if (!isNonEmptyString(location.description)) problems.push(`locations[${id}]: description 必须非空`);
    if (!isNonEmptyString(location.theme)) problems.push(`locations[${id}]: theme 必须非空`);
    if (!Array.isArray(location.exits)) {
      problems.push(`locations[${id}]: exits 必须是数组`);
      continue;
    }
    for (const exit of location.exits) {
      if (exit === id) problems.push(`locations[${id}]: 不能把自己作为出口`);
      if (!(exit in content.locations)) {
        problems.push(`locations[${id}]: 出口不存在 ${exit}`);
        continue;
      }
      if (!content.locations[exit]?.exits.includes(id)) {
        problems.push(`locations[${id}]: 出口 ${exit} 不是双向的`);
      }
    }
  }

  // --- npcs ---
  for (const [id, npc] of Object.entries(content.npcs)) {
    if (id !== npc.id) problems.push(`npcs[${id}]: id 必须与 key 一致`);
    if (!isNonEmptyString(npc.name)) problems.push(`npcs[${id}]: name 必须非空`);
    if (!isNonEmptyString(npc.role)) problems.push(`npcs[${id}]: role 必须非空`);
    if (!isNonEmptyString(npc.description)) problems.push(`npcs[${id}]: description 必须非空`);
    for (const key of ['affinity', 'trust', 'clout'] as const) {
      checkNumberInRange(npc.initial[key], 0, 100, `npcs[${id}].initial.${key}`, problems);
    }
    if (npc.initial.respect !== undefined) {
      checkNumberInRange(npc.initial.respect, 0, 100, `npcs[${id}].initial.respect`, problems);
    }
    if (
      npc.style !== undefined &&
      npc.style !== 'scholar' &&
      npc.style !== 'politician' &&
      npc.style !== 'mediator'
    ) {
      problems.push(`npcs[${id}].style: 未知风格 ${String(npc.style)}`);
    }
    if (!(npc.dialogueId in content.dialogues)) {
      problems.push(`npcs[${id}]: dialogueId 不存在 ${npc.dialogueId}`);
    }
    if (!Array.isArray(npc.schedule) || npc.schedule.length === 0) {
      problems.push(`npcs[${id}]: schedule 必须非空数组`);
      continue;
    }
    const seenSlots = new Set<string>();
    for (const entry of npc.schedule) {
      if (!Number.isInteger(entry.weekday) || entry.weekday < 0 || entry.weekday >= config.daysPerWeek) {
        problems.push(`npcs[${id}].schedule: weekday 越界 ${String(entry.weekday)}`);
      }
      if (!isPeriod(entry.period)) problems.push(`npcs[${id}].schedule: period 非法`);
      if (!(entry.locationId in content.locations)) {
        problems.push(`npcs[${id}].schedule: locationId 不存在 ${entry.locationId}`);
      }
      const slotKey = `${entry.weekday}:${entry.period}`;
      if (seenSlots.has(slotKey)) {
        problems.push(`npcs[${id}].schedule: 同一星期/时段重复 ${slotKey}`);
      }
      seenSlots.add(slotKey);
    }
  }

  // --- dialogues ---
  for (const [id, dialogue] of Object.entries(content.dialogues)) {
    if (id !== dialogue.id) problems.push(`dialogues[${id}]: id 必须与 key 一致`);
    if (!(dialogue.npcId in content.npcs)) {
      problems.push(`dialogues[${id}]: npcId 不存在 ${dialogue.npcId}`);
    } else if (content.npcs[dialogue.npcId]?.dialogueId !== id) {
      problems.push(`dialogues[${id}]: 与 npcs[${dialogue.npcId}].dialogueId 不一致`);
    }
    if (!isNonEmptyString(dialogue.text)) problems.push(`dialogues[${id}]: text 必须非空`);
    if (!Array.isArray(dialogue.choices) || dialogue.choices.length === 0) {
      problems.push(`dialogues[${id}]: choices 必须非空数组`);
      continue;
    }
    const choiceIds = new Set<string>();
    dialogue.choices.forEach((choice, index) => {
      const at = `dialogues[${id}].choices[${index}]`;
      if (choiceIds.has(choice.id)) problems.push(`${at}: choice id 重复 ${choice.id}`);
      choiceIds.add(choice.id);
      if (!isNonEmptyString(choice.label)) problems.push(`${at}: label 必须非空`);
      if (!isNonEmptyString(choice.resultText)) problems.push(`${at}: resultText 必须非空`);
      const cost = choice.cost ?? 1;
      if (!Number.isInteger(cost) || cost < 0) problems.push(`${at}: cost 必须是非负整数`);
      if (choice.acceptQuestId !== undefined) {
        const quest = (content.quests ?? []).find((item) => item.id === choice.acceptQuestId);
        if (quest === undefined) {
          problems.push(`${at}: acceptQuestId 不存在 ${String(choice.acceptQuestId)}`);
        } else if (quest.giverNpcId !== dialogue.npcId) {
          problems.push(`${at}: 只能接取当前对话 NPC 的委托`);
        }
      }
      checkConditions(choice.requires, 'dialogue', content, at, problems);
      checkEffects(choice.effects, 'dialogue', content, at, problems);
    });
  }

  // --- actions ---
  const actionIds = new Set<string>();
  content.actions.forEach((action, index) => {
    const at = `actions[${index}](${action.id})`;
    if (actionIds.has(action.id)) problems.push(`${at}: id 重复`);
    actionIds.add(action.id);
    if (!isNonEmptyString(action.name)) problems.push(`${at}: name 必须非空`);
    if (!isNonEmptyString(action.description)) problems.push(`${at}: description 必须非空`);
    if (!isNonEmptyString(action.resultText)) problems.push(`${at}: resultText 必须非空`);
    if (action.locationIds !== undefined) {
      if (!Array.isArray(action.locationIds)) {
        problems.push(`${at}: locationIds 必须是数组`);
      } else {
        for (const locationId of action.locationIds) {
          if (!(locationId in content.locations)) {
            problems.push(`${at}: locationId 不存在 ${locationId}`);
          }
        }
      }
    }
    const cost = action.cost ?? 1;
    if (!Number.isInteger(cost) || cost < 0) problems.push(`${at}: cost 必须是非负整数`);
    if (action.oncePerPeriod !== undefined && typeof action.oncePerPeriod !== 'boolean') {
      problems.push(`${at}: oncePerPeriod 必须是布尔值`);
    }
    checkConditions(action.requirements, 'action', content, at, problems);
    checkEffects(action.effects, 'action', content, at, problems);
  });

  // --- events ---
  const eventIds = new Set<string>();
  content.events.forEach((event, index) => {
    const at = `events[${index}](${event.id})`;
    if (eventIds.has(event.id)) problems.push(`${at}: id 重复`);
    eventIds.add(event.id);
    if (!isNonEmptyString(event.title)) problems.push(`${at}: title 必须非空`);
    if (!isNonEmptyString(event.text)) problems.push(`${at}: text 必须非空`);
    if (event.repeat !== 'once' && event.repeat !== 'weekly') {
      problems.push(`${at}: repeat 必须是 once/weekly`);
    }
    if (event.trigger.weekday !== undefined) {
      if (
        !Number.isInteger(event.trigger.weekday) ||
        event.trigger.weekday < 0 ||
        event.trigger.weekday >= config.daysPerWeek
      ) {
        problems.push(`${at}: trigger.weekday 越界`);
      }
    }
    if (event.trigger.period !== undefined && !isPeriod(event.trigger.period)) {
      problems.push(`${at}: trigger.period 非法`);
    }
    if (event.trigger.locationId !== undefined && content.locations[event.trigger.locationId] === undefined) {
      problems.push(`${at}: trigger.locationId 不存在`);
    }
    if (event.teacherEvent !== undefined && typeof event.teacherEvent !== 'boolean') {
      problems.push(`${at}: teacherEvent 必须是布尔值`);
    }
    if (
      event.trigger.minDay !== undefined &&
      (!Number.isInteger(event.trigger.minDay) || event.trigger.minDay < 1)
    ) {
      problems.push(`${at}: trigger.minDay 必须是 >=1 的整数`);
    }
    if (
      event.trigger.maxDay !== undefined &&
      (!Number.isInteger(event.trigger.maxDay) || event.trigger.maxDay < 1)
    ) {
      problems.push(`${at}: trigger.maxDay 必须是 >=1 的整数`);
    }
    if (
      event.trigger.minDay !== undefined &&
      event.trigger.maxDay !== undefined &&
      event.trigger.minDay > event.trigger.maxDay
    ) {
      problems.push(`${at}: trigger.minDay 不能大于 maxDay`);
    }
    checkConditions(event.trigger.requires, 'event', content, `${at}.trigger`, problems);
    if (!Array.isArray(event.choices) || event.choices.length === 0) {
      problems.push(`${at}: choices 必须非空数组`);
      return;
    }
    const choiceIds = new Set<string>();
    event.choices.forEach((choice, choiceIndex) => {
      const choiceAt = `${at}.choices[${choiceIndex}]`;
      if (choiceIds.has(choice.id)) problems.push(`${choiceAt}: choice id 重复 ${choice.id}`);
      choiceIds.add(choice.id);
      if (!isNonEmptyString(choice.label)) problems.push(`${choiceAt}: label 必须非空`);
      if (!isNonEmptyString(choice.resultText)) problems.push(`${choiceAt}: resultText 必须非空`);
      checkConditions(choice.requires, 'event', content, choiceAt, problems);
      checkEffects(choice.effects, 'event', content, choiceAt, problems);
    });
  });

  // --- quests ---
  const questIds = new Set<string>();
  for (const quest of content.quests ?? []) {
    const at = `quests(${quest.id})`;
    if (!isNonEmptyString(quest.id)) problems.push('quests: id 必须非空');
    if (questIds.has(quest.id)) problems.push(`${at}: id 重复`);
    questIds.add(quest.id);
    if (!isNonEmptyString(quest.title)) problems.push(`${at}: title 必须非空`);
    if (!isNonEmptyString(quest.description)) problems.push(`${at}: description 必须非空`);
    if (!(quest.giverNpcId in content.npcs)) problems.push(`${at}: giverNpcId 不存在 ${String(quest.giverNpcId)}`);
    if (!Number.isInteger(quest.dueDays) || quest.dueDays < 1) problems.push(`${at}: dueDays 必须是 >=1 的整数`);
    const obj = quest.objective;
    if (!isRecord(obj)) {
      problems.push(`${at}: objective 缺失`);
    } else {
      if (obj.kind !== 'action' && obj.kind !== 'talk-npc' && obj.kind !== 'debate-grade' && obj.kind !== 'shoot-grade') {
        problems.push(`${at}: 未知 objective.kind ${String(obj.kind)}`);
      }
      if (!Number.isInteger(obj.count) || (obj.count as number) < 1) problems.push(`${at}: objective.count 必须是 >=1 的整数`);
      if (!isNonEmptyString(obj.label)) problems.push(`${at}: objective.label 必须非空`);
      if (obj.kind === 'action' && !content.actions.some((action) => action.id === obj.targetId)) {
        problems.push(`${at}: objective.targetId 不是已知行动 ${String(obj.targetId)}`);
      }
      if (obj.kind === 'talk-npc' && !(String(obj.targetId) in content.npcs)) {
        problems.push(`${at}: objective.targetId 不是已知 NPC ${String(obj.targetId)}`);
      }
      if ((obj.kind === 'debate-grade' || obj.kind === 'shoot-grade') && !['S', 'A', 'B', 'C'].includes(String(obj.targetId))) {
        problems.push(`${at}: 小游戏评级目标非法 ${String(obj.targetId)}`);
      }
    }
    for (const [label, outcome] of [['rewards', quest.rewards], ['failure', quest.failure]] as const) {
      if (!isRecord(outcome)) {
        problems.push(`${at}.${label}: 缺失`);
        continue;
      }
      if (!isNonEmptyString(outcome.resultText)) problems.push(`${at}.${label}: resultText 必须非空`);
      if (outcome.stats !== undefined) {
        if (!isRecord(outcome.stats)) problems.push(`${at}.${label}: stats 必须是对象`);
        else for (const key of Object.keys(outcome.stats)) checkStatKey(key, `${at}.${label}.stats`, problems);
      }
      if (outcome.reputation !== undefined && isRecord(outcome.reputation)) {
        for (const key of Object.keys(outcome.reputation)) {
          if (!['reliability', 'leadership', 'empathy'].includes(key)) problems.push(`${at}.${label}: 未知评价 ${key}`);
        }
      }
      if (outcome.npc !== undefined) {
        if (!Array.isArray(outcome.npc)) problems.push(`${at}.${label}: npc 必须是数组`);
        else for (const item of outcome.npc) {
          if (!isRecord(item) || !(String(item.npcId) in content.npcs)) problems.push(`${at}.${label}: 未知 npcId`);
        }
      }
      if (outcome.ties !== undefined) {
        if (!Array.isArray(outcome.ties)) problems.push(`${at}.${label}: ties 必须是数组`);
        else for (const tie of outcome.ties) {
          if (!isRecord(tie) || !(String(tie.a) in content.npcs) || !(String(tie.b) in content.npcs) || !isFiniteNumber(tie.delta)) {
            problems.push(`${at}.${label}: 非法关系变化`);
          }
        }
      }
      if (outcome.memory !== undefined) {
        if (!Array.isArray(outcome.memory)) problems.push(`${at}.${label}: memory 必须是数组`);
        else for (const mem of outcome.memory) {
          if (!isRecord(mem) || !(String(mem.npcId) in content.npcs) || !isNonEmptyString(mem.summary)) {
            problems.push(`${at}.${label}: 非法记忆条目`);
          }
        }
      }
    }
  }

  return problems;
}
