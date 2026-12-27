/**
 * 存档信封、稳定序列化、校验与版本迁移。
 * 信封为纯 JSON；checksum 覆盖 { schemaVersion, payload }，与字段顺序无关。
 */

import { CURRENT_SCHEMA_VERSION, type GameState } from '../types';
import { isValidGameState } from '../state';
import { defaultCouncil, defaultMinigames, defaultSchool, defaultSemester, migratedExtensionState } from '../defaults';
import { crc32Hex } from './crc32';
import { completedTutorial } from '../tutorial';

export const SAVE_MAGIC = 'CLASS_DYNASTY_SAVE';
export const SAVE_FORMAT_VERSION = 1;

export interface SaveEnvelope {
  magic: string;
  formatVersion: number;
  schemaVersion: number;
  seq: number;
  savedAt: string;
  checksum: string;
  payload: unknown;
}

/** 键排序的确定性 JSON，用于保证校验和不受对象字段顺序影响。 */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'undefined';
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((key) => record[key] !== undefined)
    .sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(',')}}`;
}

export function computeChecksum(schemaVersion: number, payload: unknown): string {
  return crc32Hex(stableStringify({ schemaVersion, payload }));
}

export function buildEnvelope(state: GameState, seq: number, savedAt: string): SaveEnvelope {
  return {
    magic: SAVE_MAGIC,
    formatVersion: SAVE_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    seq,
    savedAt,
    checksum: computeChecksum(CURRENT_SCHEMA_VERSION, state),
    payload: state,
  };
}

export function serializeEnvelope(envelope: SaveEnvelope): string {
  return JSON.stringify(envelope);
}

export interface ParsedEnvelope {
  envelope: SaveEnvelope;
  payload: unknown;
  schemaVersion: number;
}

export type EnvelopeParseResult =
  | { ok: true; value: ParsedEnvelope }
  | { ok: false; error: string };

/** 解析并校验信封完整性（magic / formatVersion / 字段 / checksum）。 */
export function parseEnvelope(text: string): EnvelopeParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 解析失败' };
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, error: '存档不是 JSON 对象' };
  }
  const data = raw as Record<string, unknown>;

  if (data.magic !== SAVE_MAGIC) return { ok: false, error: '存档标识不匹配' };
  if (data.formatVersion !== SAVE_FORMAT_VERSION) {
    return { ok: false, error: `不支持的存档格式版本：${String(data.formatVersion)}` };
  }
  if (
    typeof data.schemaVersion !== 'number' ||
    !Number.isInteger(data.schemaVersion) ||
    data.schemaVersion < 0
  ) {
    return { ok: false, error: 'schemaVersion 非法' };
  }
  if (typeof data.seq !== 'number' || !Number.isInteger(data.seq) || data.seq < 1) {
    return { ok: false, error: 'seq 非法' };
  }
  if (typeof data.savedAt !== 'string') return { ok: false, error: 'savedAt 非法' };
  if (typeof data.checksum !== 'string') return { ok: false, error: 'checksum 缺失' };
  if (!('payload' in data)) return { ok: false, error: 'payload 缺失' };

  const expected = computeChecksum(data.schemaVersion, data.payload);
  if (expected !== data.checksum.toLowerCase()) {
    return { ok: false, error: '校验和不匹配（存档可能已损坏）' };
  }

  return {
    ok: true,
    value: {
      envelope: data as unknown as SaveEnvelope,
      payload: data.payload,
      schemaVersion: data.schemaVersion,
    },
  };
}

export type Migration = (payload: unknown) => unknown;

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('存档结构不是对象');
  }
  return value as Record<string, unknown>;
}

/**
 * 存档迁移链。每个迁移函数返回「下一版」结构，禁止跳级。
 *
 * v0（Stage 1-A 前身）：day/period/player{name,energy}/npcs[{id,name,relationship}]/currentEventId
 *   v0 → v1：补充 knowledge(0)、eventsSeen([])、finished(false)。
 * v1（Stage 1-A）：player{name,energy,knowledge}/npcs[{id,name,relationship}]/eventsSeen/finished
 *   v1 → v2（Stage 1-B）：新增 influence、trust/clout、locationId、actionPoints、flags、actedThisPeriod；
 *   relationship → affinity；旧 currentEventId 清空（旧占位事件已不存在）；内容层 reconcile 会修正地点。
 * v2（Stage 1-B ~ Stage 6）：多场景/多 NPC 关系，但尚无社会模拟扩展。
 *   v2 → v3（Stage 7）：为每个 NPC 补 respect；新增 reputation、social（心情/关系/记忆/计划/动态）、
 *   politics（班长竞选）、quests、minigames。原有数值/日程/事件全部保留。
 * v3（Stage 7）：社会模拟/班长竞选；v3 → v4（Stage 8）：新增 council（班委团队/提案/罢免）、school（出勤/纪律/教师反馈）、minigames.shoot。
 * v4（Stage 8/9）：再加 semester（Stage 10）：学期评价、行为证据计数与历史归档；v4 旧档从当前校日开始一个 20 校日学期。
 */
export const MIGRATIONS: Record<number, Migration> = {
  0: (payload) => {
    const old = asRecord(payload);
    const oldPlayer = asRecord(old.player);
    if (!Array.isArray(old.npcs)) throw new Error('v0 缺 npcs');
    const npcs = old.npcs.map((item) => {
      const npc = asRecord(item);
      return { id: npc.id, name: npc.name, relationship: npc.relationship };
    });
    return {
      schemaVersion: 1,
      day: old.day,
      period: old.period,
      player: { name: oldPlayer.name, energy: oldPlayer.energy, knowledge: 0 },
      npcs,
      currentEventId: old.currentEventId ?? null,
      eventsSeen: [],
      finished: false,
    };
  },
  1: (payload) => {
    const old = asRecord(payload);
    const oldPlayer = asRecord(old.player);
    if (!Array.isArray(old.npcs)) throw new Error('v1 缺 npcs');

    const npcs = old.npcs.map((item) => {
      const npc = asRecord(item);
      const affinity = typeof npc.relationship === 'number' ? npc.relationship : npc.affinity;
      return {
        id: npc.id,
        name: npc.name,
        affinity,
        trust: typeof npc.trust === 'number' ? npc.trust : 50,
        clout: typeof npc.clout === 'number' ? npc.clout : 40,
      };
    });

    const eventsSeen = Array.isArray(old.eventsSeen)
      ? old.eventsSeen.filter((item): item is string => typeof item === 'string')
      : [];

    return {
      schemaVersion: 2,
      day: old.day,
      period: old.period,
      locationId: 'classroom',
      actionPoints: 2,
      player: {
        name: oldPlayer.name,
        energy: oldPlayer.energy,
        knowledge: typeof oldPlayer.knowledge === 'number' ? oldPlayer.knowledge : 0,
        influence: 10,
      },
      npcs,
      currentEventId: null,
      eventsSeen,
      flags: {},
      actedThisPeriod: [],
      finished: typeof old.finished === 'boolean' ? old.finished : false,
    };
  },
  2: (payload) => {
    const old = asRecord(payload);
    if (!Array.isArray(old.npcs)) throw new Error('v2 缺 npcs');
    const npcs: Array<Record<string, unknown>> = old.npcs.map((item) => {
      const npc = asRecord(item);
      return {
        ...npc,
        respect: typeof npc.respect === 'number' ? npc.respect : 50,
      };
    });
    const ids = npcs
      .map((npc) => npc.id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);
    return {
      ...old,
      schemaVersion: 3,
      npcs,
      ...migratedExtensionState(ids),
    };
  },
  3: (payload) => {
    const old = asRecord(payload);
    const day = typeof old.day === 'number' ? old.day : 1;
    const startedInClassroom = old.locationId === 'classroom';
    const oldMinigames =
      typeof old.minigames === 'object' && old.minigames !== null && !Array.isArray(old.minigames) && 'debate' in old.minigames
        ? (old.minigames as Record<string, unknown>)
        : {};
    const defaults = defaultMinigames();
    return {
      ...old,
      schemaVersion: 4,
      council: defaultCouncil(),
      school: defaultSchool(day, startedInClassroom),
      minigames: { debate: defaults.debate, ...oldMinigames, shoot: defaults.shoot },
    };
  },
  4: (payload) => {
    const old = asRecord(payload);
    const day = typeof old.day === 'number' && Number.isInteger(old.day) && old.day >= 1 ? old.day : 1;
    // 不从旧记录推算历史计数；finished=true 的旧档也不直接当作学期已完成。
    const oldSocial =
      typeof old.social === 'object' && old.social !== null && !Array.isArray(old.social)
        ? (old.social as Record<string, unknown>)
        : {};
    return {
      ...old,
      schemaVersion: 5,
      semester: defaultSemester(day),
      tutorial: completedTutorial(),
      social: {
        ...oldSocial,
        invitations: Array.isArray(oldSocial.invitations) ? oldSocial.invitations : [],
      },
    };
  },
};

export type MigrationResult =
  | { ok: true; payload: unknown; migratedFrom: number | null }
  | { ok: false; error: string };

/** 逐级迁移（不得跳级）并做最终结构校验；高于当前版本的存档拒绝读取。 */
export function migratePayload(payload: unknown, fromVersion: number): MigrationResult {
  if (fromVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `存档版本 ${fromVersion} 高于当前支持的 ${CURRENT_SCHEMA_VERSION}`,
    };
  }

  let data = payload;
  let version = fromVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = MIGRATIONS[version];
    if (migrate === undefined) {
      return { ok: false, error: `缺少从 schemaVersion ${version} 开始的迁移` };
    }
    try {
      data = migrate(data);
    } catch (error) {
      return {
        ok: false,
        error: `迁移失败（v${version}）：${error instanceof Error ? error.message : String(error)}`,
      };
    }
    version += 1;
  }

  if (!isValidGameState(data)) {
    return { ok: false, error: '存档内容结构校验失败' };
  }

  return {
    ok: true,
    payload: data,
    migratedFrom: version === fromVersion ? null : fromVersion,
  };
}
