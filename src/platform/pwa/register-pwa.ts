/**
 * PWA Service Worker 注册与离线缓存状态（仅 http/https 生产构建；Electron app:// 与开发模式跳过）。
 * 不抛错、不阻塞游戏启动；状态显示在设置面板 #pwa-status。
 */
export type PwaStatus = 'ios-browser' | 'unsupported' | 'dev' | 'registering' | 'ready' | 'failed' | 'updated';

export function isIosLike(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export function registerPwa(onStatus?: (status: PwaStatus, text: string) => void): void {
  const notify = (status: PwaStatus, text: string): void => {
    onStatus?.(status, text);
    const el = document.getElementById('pwa-status');
    if (el !== null) el.textContent = `离线缓存状态：${text}`;
  };
  try {
    if (typeof window === 'undefined') return;
    const http = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    if (!http) {
      notify('unsupported', '当前为本地应用外壳（app://），无需 Service Worker');
      return;
    }
    // Capacitor WebView 同样走本地安全源；原生壳内不注册 Service Worker，
    // 避免 APK 升级后旧缓存继续提供旧版本资源。
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.() === true) {
      notify('unsupported', '当前为 Android/iOS 原生应用外壳，无需 Service Worker');
      return;
    }
    if (!('serviceWorker' in navigator)) {
      notify('unsupported', '此浏览器不支持 Service Worker；可联网游玩，但无法离线启动');
      return;
    }
    if (!import.meta.env.PROD) {
      notify('dev', '开发模式不启用离线缓存（生产构建启用）');
      return;
    }
    notify('registering', '正在准备离线缓存…');
    void navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((registration) => {
        const ready = registration.active ?? registration.waiting ?? registration.installing;
        const markReady = (): void => notify('ready', '已缓存全部本地资源，可离线游玩（iOS 主屏幕的实际行为需真机验证）');
        if (navigator.serviceWorker.controller !== null && registration.active !== null) markReady();
        else if (ready !== null) {
          ready.addEventListener('statechange', () => {
            if (ready.state === 'activated') markReady();
          });
          // 若已经激活但 controller 尚未就绪，也给一个稳定提示
          if (ready.state === 'activated') navigator.serviceWorker.ready.then(() => markReady()).catch(() => notify('ready', '离线缓存已就绪'));
        } else {
          void navigator.serviceWorker.ready.then(() => markReady()).catch(() => notify('failed', '离线缓存未能就绪，仍可联网游玩'));
        }
        registration.addEventListener('updatefound', () => {
          const next = registration.installing;
          if (next === null) return;
          next.addEventListener('statechange', () => {
            if (next.state === 'installed' && navigator.serviceWorker.controller !== null) notify('updated', '发现新版本并已更新离线缓存，下次打开生效');
          });
        });
      })
      .catch(() => notify('failed', '离线缓存注册失败（可能处于隐私模式/非 HTTPS），仍可联网游玩'));
    // 尽量让浏览器保留 IndexedDB 存档（是否授予由浏览器/系统决定）。
    void navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    notify('failed', '离线缓存注册异常，仍可联网游玩');
  }
}
