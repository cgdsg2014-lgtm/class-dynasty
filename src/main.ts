import './style.css';
import { GAME_CONTENT } from './content/index';
import { SaveRepository } from './core/save/repository';
import { startCampusGame } from './game/create-game';
import { hasElectronBridge, ElectronIpcSaveStorage } from './platform/electron/ipc-storage';
import { IndexedDbSaveStorage } from './platform/web/indexed-db-storage';
import { registerPwa } from './platform/pwa/register-pwa';
import { App } from './ui/app';

function bootstrap(): void {
  // Electron 打包后使用主进程 fs 存档（userData/saves）；Web 开发仍用 IndexedDB。
  const storage = hasElectronBridge() ? new ElectronIpcSaveStorage() : new IndexedDbSaveStorage();
  const repository = new SaveRepository(storage);
  const app = new App(repository, GAME_CONTENT);

  // 先注册 window 事件监听并派发初始视图，再启动 Phaser。
  // 场景 create() 末尾会派发 campus:ready，App 在该回调里再次补发当前视图。
  app.start();
  startCampusGame('game-root');
  // PWA：生产构建在 http/https 下注册 Service Worker；Electron app:// 自动跳过
  registerPwa();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
