import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor Android 外壳配置（iOS 走 Safari PWA，不在此生成 IPA）。
 * Web 资源来自 npm run build 生成的 dist/；本地存档在 WebView 内使用 IndexedDB，与 Web 版本逻辑一致。
 */
const config: CapacitorConfig = {
  appId: 'com.classdynasty.game',
  appName: '班级王朝',
  webDir: 'dist',
  backgroundColor: '#13251b',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
