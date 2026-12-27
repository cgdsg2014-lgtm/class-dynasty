import type { SaveStorage } from '../src/core/save/storage';

/** 测试用存储：内存 Map + 故障注入；不依赖浏览器/Node 存储。 */
export class MemorySaveStorage implements SaveStorage {
  private readonly records = new Map<string, string>();

  /** 置为 true 后，下一次 writeAtomic 抛错并自动复位（模拟写入中断）。 */
  failNextWrite = false;

  /** 置为 true 后，下一次 read 抛错并自动复位（模拟读取失败但记录仍存在）。 */
  failNextRead = false;

  private key(slot: string, seq: number): string {
    return `${slot}|${seq}`;
  }

  async list(slot: string): Promise<number[]> {
    const prefix = `${slot}|`;
    const seqs: number[] = [];
    for (const key of this.records.keys()) {
      if (key.startsWith(prefix)) seqs.push(Number(key.slice(prefix.length)));
    }
    return seqs;
  }

  async read(slot: string, seq: number): Promise<string> {
    if (this.failNextRead) {
      this.failNextRead = false;
      throw new Error('模拟读取失败');
    }
    const value = this.records.get(this.key(slot, seq));
    if (value === undefined) throw new Error(`存档不存在：${slot} #${seq}`);
    return value;
  }

  async writeAtomic(slot: string, seq: number, text: string): Promise<void> {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('模拟写入中断');
    }
    const key = this.key(slot, seq);
    if (this.records.has(key)) throw new Error(`该代存档已存在：${slot} #${seq}`);
    this.records.set(key, text);
  }

  async remove(slot: string, seq: number): Promise<void> {
    this.records.delete(this.key(slot, seq));
  }

  /** 测试专用：覆盖某代内容（模拟磁盘损坏）。 */
  overwrite(slot: string, seq: number, text: string): void {
    this.records.set(this.key(slot, seq), text);
  }

  /** 测试专用：删除某代（模拟文件丢失）。 */
  drop(slot: string, seq: number): void {
    this.records.delete(this.key(slot, seq));
  }

  count(): number {
    return this.records.size;
  }
}
