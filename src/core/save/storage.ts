/**
 * 存档存储适配接口。
 *
 * 实现要求：
 * - list(slot) 返回该槽位已有的代数 seq（顺序不限，仓库层会排序）；
 * - writeAtomic(slot, seq, text) 必须保证：调用前若目标 seq 已存在则不得破坏它；
 *   写入中断时不能破坏任何已存在的代；返回即表示可被 read 完整读到；
 * - read(slot, seq) 读取失败必须抛错（仓库层会回退到更早的代）；
 * - 不得覆盖已有 seq（代数只增不减，由仓库层保证 seq 单调）。
 */
export interface SaveStorage {
  list(slot: string): Promise<number[]>;
  read(slot: string, seq: number): Promise<string>;
  writeAtomic(slot: string, seq: number, text: string): Promise<void>;
  remove(slot: string, seq: number): Promise<void>;
}
