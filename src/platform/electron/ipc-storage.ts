/**
 * Electron 渲染进程侧存档适配器：通过 preload 暴露的白名单 API 访问主进程 fs。
 * 仅在 window.classDynasty 存在时使用；Web 开发仍使用 IndexedDB。
 */
import type { SaveStorage } from '../../core/save/storage';

export interface ClassDynastyBridge {
  platform: 'electron';
  save: {
    list(slot: string): Promise<number[]>;
    read(slot: string, seq: number): Promise<string>;
    writeAtomic(slot: string, seq: number, text: string): Promise<void>;
    remove(slot: string, seq: number): Promise<void>;
  };
}

function bridgeFromGlobal(): ClassDynastyBridge | null {
  const globalObject = globalThis as unknown as { classDynasty?: ClassDynastyBridge };
  return globalObject.classDynasty ?? null;
}

export function hasElectronBridge(): boolean {
  return bridgeFromGlobal() !== null;
}

export class ElectronIpcSaveStorage implements SaveStorage {
  private readonly bridge: ClassDynastyBridge;

  constructor() {
    const bridge = bridgeFromGlobal();
    if (bridge === null) throw new Error('Electron 存档桥不可用');
    this.bridge = bridge;
  }

  list(slot: string): Promise<number[]> {
    return this.bridge.save.list(slot);
  }

  read(slot: string, seq: number): Promise<string> {
    return this.bridge.save.read(slot, seq);
  }

  writeAtomic(slot: string, seq: number, text: string): Promise<void> {
    return this.bridge.save.writeAtomic(slot, seq, text);
  }

  remove(slot: string, seq: number): Promise<void> {
    return this.bridge.save.remove(slot, seq);
  }
}
