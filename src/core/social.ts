/**
 * 班级社会模拟：NPC 计划/自主行为、NPC 间关系、心情、记忆。
 * 纯 TypeScript，不依赖 engine/UI，避免循环依赖；engine 在时段推进时调用本模块。
 */
import {
  SOCIAL_CHRONICLE_LIMIT,
  defaultMoodForStyle,
  defaultTieWarmth,
} from './defaults';
import type {
  GameContent,
  GameState,
  MemoryKind,
  NpcDef,
  NpcPlan,
  NpcState,
  NpcStyle,
  Period,
  SocialLogEntry,
} from './types';

export const MEMORY_KIND_LABELS: Record<MemoryKind, string> = {
  helped: '受过帮助',
  studied: '一起学习',
  supported: '公开支持',
  'promise-kept': '信守承诺',
  'promise-broken': '承诺落空',
  'helped-class': '服务班级',
  impressed: '留下好印象',
  offended: '被冒犯',
  betrayed: '被背刺',
  'invitation-declined': '邀约未成',
  'shared-meal': '同桌吃饭',
};

function clamp100(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function npcStateOf(state: GameState, npcId: string): NpcState | undefined {
  return state.npcs.find((npc) => npc.id === npcId);
}

export function npcStyleOf(content: GameContent, npcId: string): NpcStyle {
  return content.npcs[npcId]?.style ?? 'scholar';
}

export function tieKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function getTieWarmth(state: GameState, a: string, b: string): number {
  const key = tieKey(a, b);
  const tie = state.social.ties.find((item) => `${item.a}|${item.b}` === key);
  return tie?.warmth ?? defaultTieWarmth(a, b);
}

export function getMood(state: GameState, npcId: string): number {
  return state.social.moods[npcId] ?? defaultMoodForStyle(npcStyleOfById(npcId));
}

/** 仅用于没有内容上下文时的心情兜底。 */
function npcStyleOfById(npcId: string): NpcStyle {
  if (npcId === 'npc-b') return 'politician';
  if (npcId === 'npc-c') return 'mediator';
  return 'scholar';
}

export function getMemoriesFor(state: GameState, npcId: string) {
  return state.social.memories.filter((memory) => memory.npcId === npcId);
}

/**
 * 记忆对当前判断的影响（好感/信任/认可/投票时使用）。
 * 只看最近 12 天，避免一次旧事永远决定关系；同类记忆堆叠封顶。
 */
export function memoryBias(state: GameState, npcId: string, kinds?: MemoryKind[]): number {
  let sum = 0;
  const counts: Partial<Record<MemoryKind, number>> = {};
  for (const memory of state.social.memories) {
    if (memory.npcId !== npcId) continue;
    if (state.day - memory.day > 12) continue;
    if (kinds !== undefined && !kinds.includes(memory.kind)) continue;
    const count = counts[memory.kind] ?? 0;
    if (count >= 2) continue;
    counts[memory.kind] = count + 1;
    sum += memory.valence;
  }
  return Math.max(-6, Math.min(6, sum));
}

function nextMemoryId(state: GameState, npcId: string, kind: MemoryKind): string {
  return `${npcId}:${kind}:${state.day}:${state.period}:${state.social.memories.length}`;
}

export interface MemoryInput {
  npcId: string;
  kind: MemoryKind;
  valence: -2 | -1 | 0 | 1 | 2;
  summary: string;
}

/** 记录 NPC 记忆；只保留最近 80 条，避免存档无限增长。 */
export function addMemories(state: GameState, entries: MemoryInput[]): GameState {
  if (entries.length === 0) return state;
  const added = entries.map((entry) => ({
    id: nextMemoryId(state, entry.npcId, entry.kind),
    npcId: entry.npcId,
    kind: entry.kind,
    valence: entry.valence,
    day: state.day,
    period: state.period,
    summary: entry.summary,
  }));
  const memories = [...state.social.memories, ...added].slice(-80);
  return { ...state, social: { ...state.social, memories } };
}

export interface RelationshipPatch {
  npcId: string;
  affinity?: number;
  trust?: number;
  respect?: number;
}

/** 对一个或多个 NPC 应用关系变化（夹在 0..100，不改入参）。 */
export function patchRelationships(state: GameState, patches: RelationshipPatch[]): GameState {
  if (patches.length === 0) return state;
  const npcs = state.npcs.map((npc) => {
    const patch = patches.find((item) => item.npcId === npc.id);
    if (patch === undefined) return npc;
    return {
      ...npc,
      affinity: clamp100(npc.affinity + (patch.affinity ?? 0)),
      trust: clamp100(npc.trust + (patch.trust ?? 0)),
      respect: clamp100(npc.respect + (patch.respect ?? 0)),
    };
  });
  return { ...state, npcs };
}

export function patchTies(state: GameState, changes: Array<{ a: string; b: string; delta: number }>): GameState {
  if (changes.length === 0) return state;
  const ties = state.social.ties.map((tie) => ({ ...tie }));
  for (const change of changes) {
    const key = tieKey(change.a, change.b);
    const existing = ties.find((tie) => `${tie.a}|${tie.b}` === key);
    if (existing !== undefined) {
      existing.warmth = clamp100(existing.warmth + change.delta);
    } else {
      const [a, b] = key.split('|') as [string, string];
      ties.push({ a, b, warmth: clamp100(defaultTieWarmth(a, b) + change.delta) });
    }
  }
  return { ...state, social: { ...state.social, ties } };
}

export function patchMoods(state: GameState, changes: Record<string, number>): GameState {
  const moods = { ...state.social.moods };
  let changed = false;
  for (const [npcId, delta] of Object.entries(changes)) {
    if (delta === 0) continue;
    if (!state.npcs.some((npc) => npc.id === npcId)) continue;
    const current = moods[npcId] ?? defaultMoodForStyle(npcStyleOfById(npcId));
    moods[npcId] = clamp100(current + delta);
    changed = true;
  }
  return changed ? { ...state, social: { ...state.social, moods } } : state;
}

export function addChronicle(
  state: GameState,
  kind: SocialLogEntry['kind'],
  text: string,
  day = state.day,
  period = state.period,
): GameState {
  const entry: SocialLogEntry = { day, period, kind, text };
  const chronicle = [...state.social.chronicle, entry].slice(-SOCIAL_CHRONICLE_LIMIT);
  return { ...state, social: { ...state.social, chronicle } };
}


/**
 * 计算 after 相对 before 新增的班级动态。
 * 不能用 length 之差：chronicle 达到 SOCIAL_CHRONICLE_LIMIT 后旧条目会被裁掉，
 * 长度差会变成 0，导致结果提示与日志全部丢失。这里用最长「before 后缀 == after 前缀」重叠来识别新增条目。
 */
export function newChronicleEntries(before: GameState, after: GameState): SocialLogEntry[] {
  const oldEntries = before.social.chronicle;
  const newEntries = after.social.chronicle;
  if (newEntries.length === 0) return [];
  const maxOverlap = Math.min(oldEntries.length, newEntries.length);
  for (let overlap = maxOverlap; overlap > 0; overlap -= 1) {
    let same = true;
    for (let i = 0; i < overlap; i += 1) {
      const a = oldEntries[oldEntries.length - overlap + i]!;
      const b = newEntries[i]!;
      if (a.day !== b.day || a.period !== b.period || a.kind !== b.kind || a.text !== b.text) {
        same = false;
        break;
      }
    }
    if (same) return newEntries.slice(overlap);
  }
  return [...newEntries];
}

export function getLatestChronicle(state: GameState, count = 6): SocialLogEntry[] {
  return state.social.chronicle.slice(-count).reverse();
}

// ---------------------------------------------------------------------------
// NPC 自主计划（时段开始时确定；同一个时段内保持稳定）
// ---------------------------------------------------------------------------

export function scheduledLocation(
  def: NpcDef,
  content: GameContent,
  day: number,
  period: Period,
): string {
  const weekday = (((day - 1) % Math.max(1, content.config.daysPerWeek)) + content.config.daysPerWeek) %
    Math.max(1, content.config.daysPerWeek);
  const entry = def.schedule.find((item) => item.weekday === weekday && item.period === period);
  if (entry !== undefined && content.locations[entry.locationId] !== undefined) return entry.locationId;
  return content.config.startLocationId;
}

function defaultActivity(locationId: string, period: Period): Pick<NpcPlan, 'activity' | 'reason'> {
  if (locationId === 'classroom' && period === 'morning') return { activity: 'class', reason: '上午在教室上课' };
  if (locationId === 'library') return { activity: 'study', reason: '去图书馆自习' };
  if (locationId === 'rooftop') return { activity: 'breather', reason: '去天台吹吹风' };
  if (locationId === 'corridor') return { activity: 'social', reason: '在走廊和路过的同学聊几句' };
  if (locationId === 'playground') {
    return { activity: 'social', reason: period === 'afterSchool' ? '放学后在操场放松' : '到操场活动一下' };
  }
  if (locationId === 'office') return { activity: 'duty', reason: '去办公室交作业' };
  if (locationId === 'home') return { activity: 'rest', reason: '回家休息一下' };
  if (period === 'afterSchool') return { activity: 'social', reason: '放学后的自由活动' };
  return { activity: 'class', reason: '今天的安排' };
}

/** 计算单个 NPC 在指定日/时段的计划（确定性、可解释）。 */
export function computeNpcPlan(
  state: GameState,
  content: GameContent,
  def: NpcDef,
  day: number,
  period: Period,
): NpcPlan {
  const baseLoc = scheduledLocation(def, content, day, period);
  const base = defaultActivity(baseLoc, period);
  let plan: NpcPlan = { npcId: def.id, day, period, locationId: baseLoc, ...base };
  const mood = state.social.moods[def.id] ?? defaultMoodForStyle(def.style ?? 'scholar');

  // 1) 放学后心情很低落：去天台独处（不是随机；由 NPC 心情状态驱动）
  if (period === 'afterSchool' && mood <= 24 && content.locations.rooftop !== undefined && baseLoc !== 'rooftop') {
    return {
      npcId: def.id,
      day,
      period,
      locationId: 'rooftop',
      activity: 'breather',
      reason: '心情有些低落，放学后一个人去天台静一静',
    };
  }

  // 2) 竞选期：若玩家已宣布参选，同学B会主动到同学A/C的常去地点拉票
  const politics = state.politics;
  if (
    def.id === 'npc-b' &&
    politics.phase === 'campaign' &&
    politics.declared &&
    day <= politics.electionDay &&
    day >= politics.electionDay - 2
  ) {
    if (period === 'afternoon' && content.locations.library !== undefined) {
      return {
        npcId: def.id,
        day,
        period,
        locationId: 'library',
        activity: 'campaign',
        reason: '竞选期：到图书馆找同学A争取支持',
      };
    }
    if (period === 'afterSchool' && content.locations.playground !== undefined) {
      return {
        npcId: def.id,
        day,
        period,
        locationId: 'playground',
        activity: 'campaign',
        reason: '竞选期：去操场找同学C聊聊竞选的事',
      };
    }
  }

  // 3) 放学后的自主社交：同学C会按与A/B的关系温度，决定去陪更亲近的一位
  if (def.id === 'npc-c' && period === 'afterSchool') {
    const aDef = content.npcs['npc-a'];
    const bDef = content.npcs['npc-b'];
    const warmA = getTieWarmth(state, 'npc-c', 'npc-a');
    const warmB = getTieWarmth(state, 'npc-c', 'npc-b');
    if (aDef !== undefined && warmA >= 62 && warmA >= warmB && content.locations[baseLoc] !== undefined) {
      const loc = scheduledLocation(aDef, content, day, period);
      if (loc !== baseLoc) {
        return {
          npcId: def.id,
          day,
          period,
          locationId: loc,
          activity: 'social',
          reason: '和同学A关系不错，放学后主动去找A一起走走',
        };
      }
    } else if (bDef !== undefined && warmB >= 55 && content.locations[baseLoc] !== undefined) {
      const loc = scheduledLocation(bDef, content, day, period);
      if (loc !== baseLoc) {
        return {
          npcId: def.id,
          day,
          period,
          locationId: loc,
          activity: 'social',
          reason: '和同学B关系不错，放学后主动去找B聊聊天',
        };
      }
    }
  }

  return plan;
}

/** 为当前日/时段重新生成所有 NPC 的计划。 */
export function buildPlansForPeriod(state: GameState, content: GameContent, day: number, period: Period): NpcPlan[] {
  const plans: NpcPlan[] = [];
  for (const def of Object.values(content.npcs)) {
    if (!state.npcs.some((npc) => npc.id === def.id)) continue;
    plans.push(computeNpcPlan(state, content, def, day, period));
  }
  return plans;
}

export function currentPlans(state: GameState, content: GameContent): NpcPlan[] {
  const plans: NpcPlan[] = [];
  for (const def of Object.values(content.npcs)) {
    if (!state.npcs.some((npc) => npc.id === def.id)) continue;
    const stored = state.social.plans.find(
      (plan) => plan.npcId === def.id && plan.day === state.day && plan.period === state.period,
    );
    plans.push(stored ?? computeNpcPlan(state, content, def, state.day, state.period));
  }
  return plans;
}

export function planForNpc(state: GameState, content: GameContent, npcId: string): NpcPlan | null {
  const def = content.npcs[npcId];
  if (def === undefined) return null;
  const stored = state.social.plans.find(
    (plan) => plan.npcId === npcId && plan.day === state.day && plan.period === state.period,
  );
  return stored ?? computeNpcPlan(state, content, def, state.day, state.period);
}

// ---------------------------------------------------------------------------
// NPC 间自主互动（时段推进后运行一次）
// ---------------------------------------------------------------------------

const ACTIVITY_LABEL: Record<string, string> = {
  class: '上课',
  study: '自习',
  campaign: '拉票',
  social: '和同学相处',
  duty: '办事',
  breather: '静一静',
  rest: '休息',
};

export function activityLabel(activity: string): string {
  return ACTIVITY_LABEL[activity] ?? activity;
}

/**
 * 时段推进后的自主模拟：
 * - 同一地点的 NPC 会按彼此的关系温度互动，改变关系/心情并写入班级动态；
 * - 竞选期的同学B若和其他同学同处一地，会主动拉票（提高自己的竞选积累）；
 * - 同学B、C也会因玩家之前的失信/帮助记忆而小幅改变对玩家的态度（有来源的反应）。
 * 不抛出随机结果，所有变化均可从当前状态解释。
 */
export function runSocialTick(state: GameState, content: GameContent): GameState {
  let next = state;
  const plans = currentPlans(next, content);
  const byLocation = new Map<string, NpcPlan[]>();
  for (const plan of plans) {
    const list = byLocation.get(plan.locationId) ?? [];
    list.push(plan);
    byLocation.set(plan.locationId, list);
  }
  const moodChanges: Record<string, number> = {};
  const addMood = (id: string, delta: number) => {
    moodChanges[id] = (moodChanges[id] ?? 0) + delta;
  };
  const tieChanges: Array<{ a: string; b: string; delta: number }> = [];
  let rivalActions = 0;

  for (const [locationId, group] of byLocation) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const pA = group[i]!;
        const pB = group[j]!;
        const locName = content.locations[locationId]?.name ?? locationId;

        // 竞选拉票：同学B主动找另一位同学谈竞选（每位对手的每个时段只触发一次）
        const campaignPair = pA.activity === 'campaign' || pB.activity === 'campaign';
        if (campaignPair && (pA.npcId === 'npc-b' || pB.npcId === 'npc-b')) {
          const other = pA.npcId === 'npc-b' ? pB : pA;
          if (other.activity !== 'campaign') {
            rivalActions += 1;
            tieChanges.push({ a: 'npc-b', b: other.npcId, delta: 1 });
            next = patchTies(next, [{ a: 'npc-b', b: other.npcId, delta: 1 }]);
            const otherName = npcStateOf(next, other.npcId)?.name ?? other.npcId;
            next = addChronicle(
              next,
              'politics',
              `竞选动态：同学B在${locName}拉着${otherName}聊了好一会儿，明显是在争取支持。`,
            );
            // 被拉票的人若很在意公平（同学C）且玩家已经公开承诺过，会有一点为难
            if (other.npcId === 'npc-c' && next.politics.pledges['npc-c'] === next.politics.term) {
              addMood('npc-c', -1);
            }
          }
          continue;
        }

        const warmth = getTieWarmth(next, pA.npcId, pB.npcId);
        const nameA = npcStateOf(next, pA.npcId)?.name ?? pA.npcId;
        const nameB = npcStateOf(next, pB.npcId)?.name ?? pB.npcId;
        if (warmth >= 62) {
          tieChanges.push({ a: pA.npcId, b: pB.npcId, delta: 2 });
          next = patchTies(next, [{ a: pA.npcId, b: pB.npcId, delta: 2 }]);
          addMood(pA.npcId, 2);
          addMood(pB.npcId, 2);
          next = addChronicle(
            next,
            'interaction',
            `${nameA}和${nameB}在${locName}${pA.activity === 'study' ? '一起讨论了题目' : '聊得很投机'}，两个人的关系更近了一些。`,
          );
        } else if (warmth <= 38) {
          tieChanges.push({ a: pA.npcId, b: pB.npcId, delta: -1 });
          next = patchTies(next, [{ a: pA.npcId, b: pB.npcId, delta: -1 }]);
          addMood(pA.npcId, -2);
          addMood(pB.npcId, -2);
          next = addChronicle(
            next,
            'interaction',
            `${nameA}和${nameB}在${locName}话不投机，气氛有点僵。`,
          );
        } else {
          tieChanges.push({ a: pA.npcId, b: pB.npcId, delta: 1 });
          next = patchTies(next, [{ a: pA.npcId, b: pB.npcId, delta: 1 }]);
          addMood(pA.npcId, 1);
          addMood(pB.npcId, 1);
          next = addChronicle(
            next,
            'interaction',
            `${nameA}和${nameB}在${locName}打了个照面，随意聊了几句，关系不冷不热。`,
          );
        }
      }
    }
  }

  // NPC 会依据对玩家行为的记忆，在每个时段产生一点自然的态度变化（有依据、封顶）
  for (const npc of next.npcs) {
    const bias = memoryBias(next, npc.id);
    if (bias >= 3) addMood(npc.id, 1);
    else if (bias <= -3) addMood(npc.id, -1);
  }

  next = patchMoods(next, moodChanges);
  if (rivalActions > 0) {
    next = {
      ...next,
      politics: {
        ...next.politics,
        campaign: {
          ...next.politics.campaign,
          rivalActions: Math.min(4, next.politics.campaign.rivalActions + rivalActions),
        },
      },
    };
  }
  return next;
}

export function describeMood(mood: number): string {
  if (mood >= 75) return '干劲十足';
  if (mood >= 55) return '状态不错';
  if (mood >= 35) return '平平淡淡';
  if (mood >= 25) return '有些疲惫';
  return '心情低落';
}

export function tieLabel(warmth: number): string {
  if (warmth >= 62) return '亲近';
  if (warmth <= 38) return '紧张';
  return '一般';
}
