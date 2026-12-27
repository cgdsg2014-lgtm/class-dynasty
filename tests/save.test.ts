import { describe, expect, it } from 'vitest';
import { crc32Hex } from '../src/core/save/crc32';
import {
  SAVE_FORMAT_VERSION,
  SAVE_MAGIC,
  buildEnvelope,
  computeChecksum,
  migratePayload,
  parseEnvelope,
  serializeEnvelope,
  stableStringify,
} from '../src/core/save/envelope';
import { AUTO_SLOT, MANUAL_SLOT_1, SaveRepository } from '../src/core/save/repository';
import { GAME_CONTENT } from '../src/content';
import { createInitialState } from '../src/core/engine';
import { CURRENT_SCHEMA_VERSION, type GameState } from '../src/core/types';
import { MemorySaveStorage } from './memory-storage';

const FIXED_DATE = new Date('2026-12-26T12:00:00.000Z');
const fixedNow = (): Date => new Date(FIXED_DATE.getTime());

function makeRepo(maxGenerations = 3): { storage: MemorySaveStorage; repo: SaveRepository } {
  const storage = new MemorySaveStorage();
  const repo = new SaveRepository(storage, { now: fixedNow, maxGenerations });
  return { storage, repo };
}

function stateWithKnowledge(knowledge: number): GameState {
  const state = createInitialState(GAME_CONTENT);
  state.player.knowledge = knowledge;
  state.day = 2;
  return state;
}

function sortedSeqs(seqs: number[]): number[] {
  return [...seqs].sort((a, b) => a - b);
}

describe('存档信封与校验', () => {
  it('CRC32 对标准测试向量 "123456789" 得到 cbf43926', () => {
    expect(crc32Hex('123456789')).toBe('cbf43926');
  });

  it('stableStringify 与对象键顺序无关', () => {
    const a = { b: 1, a: { d: 2, c: 3 } };
    const b = { a: { c: 3, d: 2 }, b: 1 };
    expect(stableStringify(a)).toBe('{"a":{"c":3,"d":2},"b":1}');
    expect(stableStringify(a)).toBe(stableStringify(b));
    expect(computeChecksum(1, a)).toBe(computeChecksum(1, b));
  });

  it('信封可序列化/解析，篡改 payload 会被校验和发现', () => {
    const state = createInitialState(GAME_CONTENT);
    const text = serializeEnvelope(buildEnvelope(state, 1, FIXED_DATE.toISOString()));

    const parsed = parseEnvelope(text);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(parsed.value.payload).toEqual(state);
    }

    const tampered = text.replace('"knowledge":10', '"knowledge":99');
    expect(tampered).not.toBe(text);
    const failed = parseEnvelope(tampered);
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.error).toContain('校验和不匹配');
  });

  it('拒绝非法 JSON、错误 magic 与未知 formatVersion', () => {
    expect(parseEnvelope('{not json').ok).toBe(false);

    const state = createInitialState(GAME_CONTENT);
    const env = buildEnvelope(state, 1, FIXED_DATE.toISOString());
    expect(parseEnvelope(JSON.stringify({ ...env, magic: 'WRONG' })).ok).toBe(false);
    expect(
      parseEnvelope(JSON.stringify({ ...env, formatVersion: SAVE_FORMAT_VERSION + 1 })).ok,
    ).toBe(false);
  });
});

describe('SaveRepository 读写与轮转', () => {
  it('保存/读取往返一致，seq 递增，时间来自注入时钟', async () => {
    const { storage, repo } = makeRepo();

    const first = await repo.save(AUTO_SLOT, createInitialState(GAME_CONTENT));
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.seq).toBe(1);
      expect(first.savedAt).toBe(FIXED_DATE.toISOString());
    }

    const state = stateWithKnowledge(42);
    const second = await repo.save(AUTO_SLOT, state);
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.seq).toBe(2);

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(2);
      expect(loaded.state).toEqual(state);
      expect(loaded.migratedFrom).toBeNull();
      expect(loaded.attempts).toEqual([]);
    }
    expect(sortedSeqs(await storage.list(AUTO_SLOT))).toEqual([1, 2]);
  });

  it('每个槽位只保留最近 3 代，不同槽位互不影响', async () => {
    const { storage, repo } = makeRepo(3);

    for (let i = 1; i <= 5; i += 1) {
      const saved = await repo.save(AUTO_SLOT, stateWithKnowledge(i));
      expect(saved.ok).toBe(true);
    }
    await repo.save(MANUAL_SLOT_1, createInitialState(GAME_CONTENT));

    expect(sortedSeqs(await storage.list(AUTO_SLOT))).toEqual([3, 4, 5]);
    expect(sortedSeqs(await storage.list(MANUAL_SLOT_1))).toEqual([1]);
    expect(storage.count()).toBe(4);

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(5);
      expect(loaded.state.player.knowledge).toBe(5);
    }
  });

  it('最新代损坏时回退到上一代，并记录跳过原因', async () => {
    const { storage, repo } = makeRepo(3);
    for (let i = 1; i <= 3; i += 1) {
      await repo.save(AUTO_SLOT, stateWithKnowledge(i));
    }

    storage.overwrite(AUTO_SLOT, 3, '{broken json');
    let loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(2);
      expect(loaded.state.player.knowledge).toBe(2);
      expect(loaded.attempts).toHaveLength(1);
      expect(loaded.attempts[0]?.seq).toBe(3);
    }

    // 再破坏第 2 代的 payload（保留合法 JSON，但校验和不匹配）
    const second = await storage.read(AUTO_SLOT, 2);
    storage.overwrite(AUTO_SLOT, 2, second.replace('"knowledge":2', '"knowledge":77'));
    loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(1);
      expect(loaded.attempts).toHaveLength(2);
    }

    // 全部损坏：返回失败与每代的错误
    storage.overwrite(AUTO_SLOT, 1, 'not-json');
    loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(false);
    expect(loaded.attempts).toHaveLength(3);
    expect(loaded.attempts.map((item) => item.seq)).toEqual([3, 2, 1]);
  });

  it('某代读取抛错时回退到更早的代并记录原因', async () => {
    const { storage, repo } = makeRepo(3);
    await repo.save(AUTO_SLOT, stateWithKnowledge(1));
    await repo.save(AUTO_SLOT, stateWithKnowledge(2));
    await repo.save(AUTO_SLOT, stateWithKnowledge(3));

    storage.failNextRead = true;
    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(2);
      expect(loaded.attempts[0]?.seq).toBe(3);
      expect(loaded.attempts[0]?.error).toContain('读取失败');
    }
  });

  it('某代记录消失时回退到更早的代', async () => {
    const { storage, repo } = makeRepo(3);
    await repo.save(AUTO_SLOT, stateWithKnowledge(1));
    await repo.save(AUTO_SLOT, stateWithKnowledge(2));
    await repo.save(AUTO_SLOT, stateWithKnowledge(3));

    storage.drop(AUTO_SLOT, 3);
    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(2);
      expect(loaded.attempts).toEqual([]);
    }
  });

  it('保存写入中断时，新代不落盘且旧代仍可读取', async () => {
    const { repo, storage } = makeRepo(3);
    await repo.save(AUTO_SLOT, stateWithKnowledge(1));

    storage.failNextWrite = true;
    const failed = await repo.save(AUTO_SLOT, stateWithKnowledge(2));
    expect(failed.ok).toBe(false);
    if (!failed.ok) expect(failed.error).toContain('模拟写入中断');

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.seq).toBe(1);
      expect(loaded.state.player.knowledge).toBe(1);
    }
  });

  it('空槽位、非法槽位、非法状态与超范围数值会被拒绝', async () => {
    const { repo } = makeRepo(3);

    const empty = await repo.load(AUTO_SLOT);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error).toBe('该槽位没有存档');

    expect((await repo.save('../escape', createInitialState(GAME_CONTENT))).ok).toBe(false);
    expect((await repo.load('Bad Slot')).ok).toBe(false);

    const invalid = createInitialState(GAME_CONTENT);
    invalid.player.knowledge = 999;
    const saved = await repo.save(AUTO_SLOT, invalid);
    expect(saved.ok).toBe(false);
    if (!saved.ok) expect(saved.error).toContain('状态结构校验失败');
  });
});

describe('存档迁移', () => {
  it('schemaVersion 0 存档经 v1→v2→v3 迁移，补齐关系/社会/政治/任务字段', async () => {
    const { storage, repo } = makeRepo(3);
    const v0Payload = {
      schemaVersion: 0,
      day: 3,
      period: 'afternoon',
      player: { name: '玩家（占位）', energy: 40 },
      npcs: [{ id: 'npc-a', name: '同学A', relationship: 60 }],
      currentEventId: null,
    };
    const v0Envelope = {
      magic: SAVE_MAGIC,
      formatVersion: SAVE_FORMAT_VERSION,
      schemaVersion: 0,
      seq: 1,
      savedAt: '2026-12-01T00:00:00.000Z',
      checksum: computeChecksum(0, v0Payload),
      payload: v0Payload,
    };
    await storage.writeAtomic(AUTO_SLOT, 1, JSON.stringify(v0Envelope));

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.migratedFrom).toBe(0);
      expect(loaded.state.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(loaded.state.day).toBe(3);
      expect(loaded.state.period).toBe('afternoon');
      expect(loaded.state.player).toEqual({
        name: '玩家（占位）',
        energy: 40,
        knowledge: 0,
        influence: 10,
      });
      expect(loaded.state.npcs).toEqual([
        { id: 'npc-a', name: '同学A', affinity: 60, trust: 50, clout: 40, respect: 50 },
      ]);
      expect(loaded.state.reputation).toEqual({ reliability: 50, leadership: 45, empathy: 50 });
      expect(loaded.state.politics.phase).toBe('campaign');
      expect(loaded.state.quests).toEqual([]);
      expect(loaded.state.minigames.debate.plays).toBe(0);
      expect(loaded.state.locationId).toBe('classroom');
      expect(loaded.state.actionPoints).toBe(2);
      expect(loaded.state.currentEventId).toBeNull();
      expect(loaded.state.eventsSeen).toEqual([]);
      expect(loaded.state.flags).toEqual({});
      expect(loaded.state.actedThisPeriod).toEqual([]);
      expect(loaded.state.finished).toBe(false);
    }
  });

  it('Stage 1-A 的 schemaVersion 1 存档迁移到 v3：关系转为好感，补信任/话事权/认可/影响力与扩展状态', async () => {
    const { storage, repo } = makeRepo(3);
    const v1Payload = {
      schemaVersion: 1,
      day: 7,
      period: 'afterSchool',
      player: { name: '玩家（占位）', energy: 55, knowledge: 33 },
      npcs: [
        { id: 'npc-a', name: '同学A', relationship: 47 },
        { id: 'npc-b', name: '同学B', relationship: 22 },
      ],
      currentEventId: 'placeholder-first-day-duty',
      eventsSeen: ['placeholder-first-day-duty'],
      finished: false,
    };
    const v1Envelope = {
      magic: SAVE_MAGIC,
      formatVersion: SAVE_FORMAT_VERSION,
      schemaVersion: 1,
      seq: 1,
      savedAt: '2026-12-20T00:00:00.000Z',
      checksum: computeChecksum(1, v1Payload),
      payload: v1Payload,
    };
    await storage.writeAtomic(AUTO_SLOT, 1, JSON.stringify(v1Envelope));

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.migratedFrom).toBe(1);
      expect(loaded.state.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(loaded.state.day).toBe(7);
      expect(loaded.state.period).toBe('afterSchool');
      expect(loaded.state.locationId).toBe('classroom');
      expect(loaded.state.actionPoints).toBe(2);
      expect(loaded.state.player).toEqual({
        name: '玩家（占位）',
        energy: 55,
        knowledge: 33,
        influence: 10,
      });
      expect(loaded.state.npcs).toEqual([
        { id: 'npc-a', name: '同学A', affinity: 47, trust: 50, clout: 40, respect: 50 },
        { id: 'npc-b', name: '同学B', affinity: 22, trust: 50, clout: 40, respect: 50 },
      ]);
      // 旧占位事件已不存在：待处理事件清空，旧出现记录保留但无害
      expect(loaded.state.currentEventId).toBeNull();
      expect(loaded.state.eventsSeen).toEqual(['placeholder-first-day-duty']);
      expect(loaded.state.flags).toEqual({});
      expect(loaded.state.actedThisPeriod).toEqual([]);
      expect(loaded.state.finished).toBe(false);
    }
  });

  it('Stage 6 的 schemaVersion 2 存档迁移到 v3：保留场景/数值/事件记录，补 respect 与扩展状态', async () => {
    const { storage, repo } = makeRepo(3);
    const v2Payload = {
      schemaVersion: 2,
      day: 6,
      period: 'afterSchool',
      locationId: 'rooftop',
      actionPoints: 1,
      player: { name: '玩家', energy: 66, knowledge: 24, influence: 31 },
      npcs: [
        { id: 'npc-a', name: '同学A', affinity: 70, trust: 65, clout: 42 },
        { id: 'npc-b', name: '同学B', affinity: 30, trust: 40, clout: 55 },
        { id: 'npc-c', name: '同学C', affinity: 58, trust: 61, clout: 37 },
      ],
      currentEventId: null,
      eventsSeen: ['weekly-council@week1'],
      flags: { 'custom-flag': 7 },
      actedThisPeriod: ['dialogue:npc-a'],
      finished: false,
    };
    const envelope = {
      magic: SAVE_MAGIC,
      formatVersion: SAVE_FORMAT_VERSION,
      schemaVersion: 2,
      seq: 1,
      savedAt: '2026-12-27T00:30:00.000Z',
      checksum: computeChecksum(2, v2Payload),
      payload: v2Payload,
    };
    await storage.writeAtomic(AUTO_SLOT, 1, JSON.stringify(envelope));
    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.migratedFrom).toBe(2);
      expect(loaded.state.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(loaded.state.day).toBe(6);
      expect(loaded.state.locationId).toBe('rooftop');
      expect(loaded.state.player).toEqual({ name: '玩家', energy: 66, knowledge: 24, influence: 31 });
      expect(loaded.state.flags).toEqual({ 'custom-flag': 7 });
      expect(loaded.state.actedThisPeriod).toEqual(['dialogue:npc-a']);
      expect(loaded.state.npcs.map((npc) => [npc.id, npc.affinity, npc.trust, npc.clout, npc.respect])).toEqual([
        ['npc-a', 70, 65, 42, 50],
        ['npc-b', 30, 40, 55, 50],
        ['npc-c', 58, 61, 37, 50],
      ]);
      expect(loaded.state.social.ties).toHaveLength(3);
      expect(loaded.state.social.moods['npc-a']).toBe(60);
      expect(loaded.state.politics.electionDay).toBe(3);
      expect(loaded.state.reputation).toEqual({ reliability: 50, leadership: 45, empathy: 50 });
    }
  });

  it('高于当前 schemaVersion 的存档被拒绝，不静默读取', async () => {
    const { storage, repo } = makeRepo(3);
    const futurePayload = { ...createInitialState(GAME_CONTENT), schemaVersion: 99 };
    const futureEnvelope = {
      magic: SAVE_MAGIC,
      formatVersion: SAVE_FORMAT_VERSION,
      schemaVersion: 99,
      seq: 1,
      savedAt: '2026-12-26T00:00:00.000Z',
      checksum: computeChecksum(99, futurePayload),
      payload: futurePayload,
    };
    await storage.writeAtomic(AUTO_SLOT, 1, JSON.stringify(futureEnvelope));

    const loaded = await repo.load(AUTO_SLOT);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.attempts[0]?.error).toContain('高于当前支持');
  });

  it('v0 迁移输入非法时返回错误而非抛异常', () => {
    const result = migratePayload({ schemaVersion: 0, day: 1 }, 0);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('迁移失败');
  });
});

describe('导出与导入', () => {
  it('导出最新可用存档文本，导入到另一槽位后可读回相同状态', async () => {
    const { repo } = makeRepo(3);
    const state = stateWithKnowledge(77);
    await repo.save(AUTO_SLOT, state);

    const exported = await repo.exportLatest(AUTO_SLOT);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const imported = await repo.importText(exported.text, MANUAL_SLOT_1);
    expect(imported.ok).toBe(true);
    if (imported.ok) expect(imported.seq).toBe(1);

    const loaded = await repo.load(MANUAL_SLOT_1);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.state).toEqual(state);
      expect(loaded.seq).toBe(1);
    }
  });

  it('导入损坏文本或结构非法文本失败，且不改变已有存档', async () => {
    const { repo, storage } = makeRepo(3);
    await repo.save(AUTO_SLOT, stateWithKnowledge(1));

    const badJson = await repo.importText('{oops', AUTO_SLOT);
    expect(badJson.ok).toBe(false);

    const exported = await repo.exportLatest(AUTO_SLOT);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    // 修改 payload 中的 day 并重算校验和：checksum 正确但结构非法（day=0）
    const envelope = JSON.parse(exported.text) as Record<string, unknown>;
    const payload = envelope.payload as Record<string, unknown>;
    payload.day = 0;
    envelope.checksum = computeChecksum(CURRENT_SCHEMA_VERSION, payload);
    const imported = await repo.importText(JSON.stringify(envelope), AUTO_SLOT);
    expect(imported.ok).toBe(false);
    if (!imported.ok) expect(imported.error).toContain('结构校验失败');

    expect(sortedSeqs(await storage.list(AUTO_SLOT))).toEqual([1]);
  });

  it('没有自动档时导出失败而非生成空文件', async () => {
    const { repo } = makeRepo(3);
    const exported = await repo.exportLatest(AUTO_SLOT);
    expect(exported.ok).toBe(false);
    if (!exported.ok) expect(exported.error).toBe('该槽位没有存档');
  });
});
