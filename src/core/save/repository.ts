/**
 * 存档仓库：代数轮转、损坏回退、版本迁移、导入导出。
 * 只依赖纯 TS 与 SaveStorage 接口，不接触 DOM / Node / Phaser。
 */

import { isValidGameState } from '../state';
import type { GameState } from '../types';
import {
  buildEnvelope,
  migratePayload,
  parseEnvelope,
  serializeEnvelope,
  type SaveEnvelope,
} from './envelope';
import type { SaveStorage } from './storage';

export const AUTO_SLOT = 'auto';
export const MANUAL_SLOT_1 = 'manual-1';

/** 槽位名只允许小写字母/数字/连字符，避免未来文件实现出现路径问题。 */
const SLOT_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

export interface SaveRepositoryOptions {
  /** 每个槽位保留的最新代数，默认 3。 */
  maxGenerations?: number;
  /** 便于测试注入的时钟，默认系统时间。 */
  now?: () => Date;
}

export type SaveOutcome =
  | { ok: true; seq: number; savedAt: string; checksum: string }
  | { ok: false; error: string };

export interface LoadAttempt {
  seq: number;
  error: string;
}

export type LoadOutcome =
  | {
      ok: true;
      state: GameState;
      seq: number;
      savedAt: string;
      migratedFrom: number | null;
      /** 读取时被跳过的更新代及原因（为空表示最新一代直接成功）。 */
      attempts: LoadAttempt[];
    }
  | { ok: false; error: string; attempts: LoadAttempt[] };

export type ExportOutcome =
  | { ok: true; text: string; seq: number; savedAt: string; schemaVersion: number }
  | { ok: false; error: string };

export type ImportOutcome =
  | { ok: true; seq: number }
  | { ok: false; error: string };

interface FoundSave {
  seq: number;
  envelope: SaveEnvelope;
  state: GameState;
  migratedFrom: number | null;
  text: string;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class SaveRepository {
  private readonly maxGenerations: number;
  private readonly now: () => Date;

  constructor(
    private readonly storage: SaveStorage,
    options: SaveRepositoryOptions = {},
  ) {
    this.maxGenerations = Math.max(1, Math.floor(options.maxGenerations ?? 3));
    this.now = options.now ?? (() => new Date());
  }

  private checkSlot(slot: string): string | null {
    return SLOT_PATTERN.test(slot) ? null : `非法槽位名：${JSON.stringify(slot)}`;
  }

  /** 保存为新的一代（seq = 现有最大值 + 1），随后尽力清理超出保留数的旧代。 */
  async save(slot: string, state: GameState): Promise<SaveOutcome> {
    const slotError = this.checkSlot(slot);
    if (slotError !== null) return { ok: false, error: slotError };
    if (!isValidGameState(state)) {
      return { ok: false, error: '拒绝保存：状态结构校验失败' };
    }

    try {
      const seqs = await this.storage.list(slot);
      const seq = (seqs.length === 0 ? 0 : Math.max(...seqs)) + 1;
      const savedAt = this.now().toISOString();
      const envelope = buildEnvelope(state, seq, savedAt);
      await this.storage.writeAtomic(slot, seq, serializeEnvelope(envelope));
      try {
        await this.trim(slot);
      } catch {
        // 清理旧代失败不应让本次保存被判定为失败：新代已经完整写入。
      }
      return { ok: true, seq, savedAt, checksum: envelope.checksum };
    } catch (error) {
      return { ok: false, error: `保存失败：${errorMessage(error)}` };
    }
  }

  /**
   * 读取槽位最新一份可用存档：
   * 从最新代向旧代扫描；JSON 解析失败、校验和不符、结构非法、缺迁移都会跳过并记录原因；
   * 迁移成功且结构校验通过才返回。
   */
  async load(slot: string): Promise<LoadOutcome> {
    const slotError = this.checkSlot(slot);
    if (slotError !== null) return { ok: false, error: slotError, attempts: [] };

    const scan = await this.scan(slot);
    if (scan.listError !== undefined) {
      return { ok: false, error: `读取存档列表失败：${scan.listError}`, attempts: scan.attempts };
    }
    if (scan.found === undefined) {
      return {
        ok: false,
        error: scan.attempts.length > 0 ? '所有存档代均损坏或不可读' : '该槽位没有存档',
        attempts: scan.attempts,
      };
    }

    return {
      ok: true,
      state: scan.found.state,
      seq: scan.found.seq,
      savedAt: scan.found.envelope.savedAt,
      migratedFrom: scan.found.migratedFrom,
      attempts: scan.attempts,
    };
  }

  /** 导出最新一份可用存档的原始 JSON 文本（保留其原始 schemaVersion，导入时会迁移）。 */
  async exportLatest(slot: string): Promise<ExportOutcome> {
    const slotError = this.checkSlot(slot);
    if (slotError !== null) return { ok: false, error: slotError };

    const scan = await this.scan(slot);
    if (scan.listError !== undefined) {
      return { ok: false, error: `读取存档列表失败：${scan.listError}` };
    }
    if (scan.found === undefined) {
      return {
        ok: false,
        error: scan.attempts.length > 0 ? '所有存档代均损坏或不可读' : '该槽位没有存档',
      };
    }

    return {
      ok: true,
      text: scan.found.text,
      seq: scan.found.seq,
      savedAt: scan.found.envelope.savedAt,
      schemaVersion: scan.found.envelope.schemaVersion,
    };
  }

  /** 导入 JSON 文本：校验、迁移、结构校验全部通过后，作为该槽位的新一代写入。 */
  async importText(text: string, slot: string): Promise<ImportOutcome> {
    const slotError = this.checkSlot(slot);
    if (slotError !== null) return { ok: false, error: slotError };

    const parsed = parseEnvelope(text);
    if (!parsed.ok) return { ok: false, error: `导入失败：${parsed.error}` };

    const migrated = migratePayload(parsed.value.payload, parsed.value.schemaVersion);
    if (!migrated.ok) return { ok: false, error: `导入失败：${migrated.error}` };

    const saved = await this.save(slot, migrated.payload as GameState);
    if (!saved.ok) return { ok: false, error: `导入失败：${saved.error}` };
    return { ok: true, seq: saved.seq };
  }

  private async trim(slot: string): Promise<void> {
    const seqs = (await this.storage.list(slot)).sort((a, b) => b - a);
    for (const seq of seqs.slice(this.maxGenerations)) {
      await this.storage.remove(slot, seq);
    }
  }

  private async scan(
    slot: string,
  ): Promise<{ attempts: LoadAttempt[]; found?: FoundSave; listError?: string }> {
    const attempts: LoadAttempt[] = [];
    let seqs: number[];
    try {
      seqs = await this.storage.list(slot);
    } catch (error) {
      return { attempts, listError: errorMessage(error) };
    }

    seqs = [...seqs].sort((a, b) => b - a);
    for (const seq of seqs) {
      let text: string;
      try {
        text = await this.storage.read(slot, seq);
      } catch (error) {
        attempts.push({ seq, error: `读取失败：${errorMessage(error)}` });
        continue;
      }

      const parsed = parseEnvelope(text);
      if (!parsed.ok) {
        attempts.push({ seq, error: parsed.error });
        continue;
      }
      if (parsed.value.envelope.seq !== seq) {
        attempts.push({
          seq,
          error: `内部 seq (${parsed.value.envelope.seq}) 与存储位置不一致`,
        });
        continue;
      }

      const migrated = migratePayload(parsed.value.payload, parsed.value.schemaVersion);
      if (!migrated.ok) {
        attempts.push({ seq, error: migrated.error });
        continue;
      }

      return {
        attempts,
        found: {
          seq,
          envelope: parsed.value.envelope,
          state: migrated.payload as GameState,
          migratedFrom: migrated.migratedFrom,
          text,
        },
      };
    }

    return { attempts };
  }
}
