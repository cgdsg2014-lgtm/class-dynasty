/**
 * 浏览器 IndexedDB 适配器（仅 Web 开发/演示用）。
 * 每个槽位的每一代是一个独立记录，key = [slot, seq]；写入在单个事务内完成。
 * 进入 Electron / Android 阶段时由各自的平台适配器替换，游戏核心无需改动。
 */

import type { SaveStorage } from '../../core/save/storage';

const DB_NAME = 'class-dynasty';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

interface SaveRecord {
  slot: string;
  seq: number;
  text: string;
}

export class IndexedDbSaveStorage implements SaveStorage {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    if (this.dbPromise === null) {
      this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
          reject(new Error('当前环境不支持 IndexedDB'));
          return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: ['slot', 'seq'] });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB 打开失败'));
      });
    }
    return this.dbPromise;
  }

  async list(slot: string): Promise<number[]> {
    const db = await this.open();
    return new Promise<number[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const range = IDBKeyRange.bound(
        [slot, 0],
        [slot, Number.MAX_SAFE_INTEGER],
      );
      const request = tx.objectStore(STORE_NAME).getAllKeys(range);
      request.onsuccess = () => {
        const keys = request.result as IDBValidKey[];
        resolve(keys.map((key) => (key as [string, number])[1]));
      };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB 读取列表失败'));
    });
  }

  async read(slot: string, seq: number): Promise<string> {
    const db = await this.open();
    return new Promise<string>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get([slot, seq]);
      request.onsuccess = () => {
        const record = request.result as SaveRecord | undefined;
        if (record === undefined || typeof record.text !== 'string') {
          reject(new Error(`存档不存在：${slot} #${seq}`));
          return;
        }
        resolve(record.text);
      };
      request.onerror = () => reject(request.error ?? new Error('IndexedDB 读取失败'));
    });
  }

  async writeAtomic(slot: string, seq: number, text: string): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      // add() 而不是 put()：同一槽位/代数绝不允许覆盖，防止多标签页并发写入互相破坏。
      tx.objectStore(STORE_NAME).add({ slot, seq, text } satisfies SaveRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB 写入失败：该代存档已存在或写入被拒绝'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB 写入被中止：该代存档可能已存在'));
    });
  }

  async remove(slot: string, seq: number): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete([slot, seq]);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB 删除失败'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB 删除被中止'));
    });
  }
}
