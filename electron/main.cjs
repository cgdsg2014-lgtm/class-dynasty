/**
 * 班级王朝 — Electron 主进程（Windows 桌面外壳）。
 *
 * 安全/离线基线：
 * - 只加载包内 app://bundle/ 资源；拒绝外部导航、新窗口与网页权限请求；
 * - 关闭拼写检查词典下载、DoH、后台网络、组件更新；
 * - 不引入 autoUpdater / crashReporter；
 * - 存档由主进程 fs 写入 userData/saves（原子写：先写 .tmp 再 rename）。
 */
const { app, BrowserWindow, Menu, ipcMain, protocol, session, dialog } = require('electron');
const fs = require('node:fs').promises;
const path = require('node:path');

// 开发运行与已安装版本分开 userData，避免 `npm run electron:start` 污染真实存档。
app.setName(app.isPackaged ? 'ClassDynasty' : 'ClassDynasty-Dev');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

// 必须在 ready 之前追加的后台网络开关（运行期离线加固，不替代抓包验证）。
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-domain-reliability');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('no-pings');

// 自定义标准安全协议：app://bundle/<dist 内的相对路径>
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const SAVE_SLOT_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

function distDir() {
  return path.join(app.getAppPath(), 'dist');
}

function saveDir() {
  return path.join(app.getPath('userData'), 'saves');
}

function contentFor(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
    case '.mjs':
      return 'text/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.svg':
      return 'image/svg+xml';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.webp':
      return 'image/webp';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    case '.ogg':
      return 'audio/ogg';
    case '.mp3':
      return 'audio/mpeg';
    default:
      return 'application/octet-stream';
  }
}

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    try {
      const url = new URL(request.url);
      if (url.host !== 'bundle') {
        return new Response('Not found', { status: 404 });
      }
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/' || pathname === '') pathname = '/index.html';

      const root = distDir();
      const filePath = path.normalize(path.join(root, pathname));
      if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        return new Response('Forbidden', { status: 403 });
      }

      const data = await fs.readFile(filePath);
      return new Response(data, {
        status: 200,
        headers: { 'content-type': contentFor(filePath) },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

function registerSaveIpc() {
  const checkSlot = (slot) => {
    if (typeof slot !== 'string' || !SAVE_SLOT_PATTERN.test(slot)) {
      throw new Error('非法槽位名');
    }
  };
  const checkSeq = (seq) => {
    if (!Number.isInteger(seq) || seq < 1 || seq > 1_000_000_000) {
      throw new Error('非法代数');
    }
  };
  const fileFor = (slot, seq) => path.join(saveDir(), `${slot}.${seq}.json`);

  ipcMain.handle('cd:save:list', async (_event, slot) => {
    checkSlot(slot);
    try {
      const names = await fs.readdir(saveDir());
      const seqs = [];
      for (const name of names) {
        const match = /^([a-z0-9-]+)\.(\d+)\.json$/.exec(name);
        if (match !== null && match[1] === slot) seqs.push(Number(match[2]));
      }
      return seqs;
    } catch (error) {
      // 首次运行还没有 saves 目录是正常的；其他读目录失败（权限/磁盘）必须让上层知道，
      // 不能悄悄当成“没有存档”。
      if (error && error.code === 'ENOENT') return [];
      throw error;
    }
  });

  ipcMain.handle('cd:save:read', async (_event, slot, seq) => {
    checkSlot(slot);
    checkSeq(seq);
    return fs.readFile(fileFor(slot, seq), 'utf8');
  });

  ipcMain.handle('cd:save:write', async (_event, slot, seq, text) => {
    checkSlot(slot);
    checkSeq(seq);
    if (typeof text !== 'string') throw new Error('存档内容必须是字符串');
    const dir = saveDir();
    await fs.mkdir(dir, { recursive: true });
    const target = fileFor(slot, seq);
    // 写入前确认目标代不存在，避免两个窗口/实例同时保存时静默覆盖。
    try {
      await fs.access(target);
      throw new Error(`该代存档已存在：${slot} #${seq}`);
    } catch (error) {
      if (error && error.code !== 'ENOENT') throw error;
    }
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, text, 'utf8');
    try {
      await fs.rename(tmp, target);
    } catch (error) {
      await fs.rm(tmp, { force: true }).catch(() => {});
      throw error;
    }
  });

  ipcMain.handle('cd:save:remove', async (_event, slot, seq) => {
    checkSlot(slot);
    checkSeq(seq);
    await fs.rm(fileFor(slot, seq), { force: true });
  });
}

function hardenSession() {
  const ses = session.defaultSession;
  ses.setSpellCheckerEnabled(false);
  ses.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);

  // 运行期不应出现任何 http(s)/ws 请求（导出下载走 blob，不受影响）。
  ses.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_details, callback) => callback({ cancel: true }),
  );

  try {
    app.configureHostResolver({ secureDnsMode: 'off' });
  } catch {}
  ses.setProxy({ mode: 'direct' }).catch(() => {});
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 940,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#f3f5ef',
    autoHideMenuBar: true,
    icon: path.join(app.getAppPath(), 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      webSecurity: true,
      devTools: true,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('[ClassDynasty] 页面加载失败', code, description, url);
    dialog.showErrorBox('班级王朝启动失败', `界面资源加载失败（${code}）：${description}\n${url}`);
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('app://bundle/')) return { action: 'allow' };
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://bundle/')) event.preventDefault();
  });

  win.webContents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });

  // Windows 桌面版：F11 切换全屏 / 退出全屏（默认菜单已移除，必须自己处理加速键）。
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key || '';
    const code = input.code || '';
    if (key === 'F11' || code === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    } else if ((key === 'Escape' || key === 'Esc') && win.isFullScreen()) {
      event.preventDefault();
      win.setFullScreen(false);
    }
  });

  void win.loadURL('app://bundle/index.html');
  return win;
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://bundle/')) event.preventDefault();
  });
  contents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('app://bundle/')) return { action: 'allow' };
    return { action: 'deny' };
  });
});

app.on('second-instance', () => {
  const [win] = BrowserWindow.getAllWindows();
  if (win !== undefined) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  hardenSession();
  registerAppProtocol();
  registerSaveIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

