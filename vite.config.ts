import process from 'node:process';
import { defineConfig } from 'vite';

/**
 * 生产构建才注入 CSP（开发期 HMR 需要 websocket 与内联脚本，不注入）。
 * connect-src 'self'：Phaser Loader 使用 XHR 读取本地资源；不允许任何远程来源。
 */
const PRODUCTION_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self'",
  "manifest-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const [repoOwner = '', repoName = ''] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const isUserPages = repoName !== '' && repoName.toLowerCase() === `${repoOwner.toLowerCase()}.github.io`;
// GitHub Project Pages 需要 /REPO/；本地、Electron app://、Android Capacitor 继续用相对路径。
const githubBase = process.env.GITHUB_ACTIONS === 'true' && repoName !== '' && !isUserPages ? `/${repoName}/` : './';
const base = process.env.PAGES_BASE || githubBase;

export default defineConfig({
  base,
  plugins: [
    {
      name: 'inject-production-csp',
      apply: 'build',
      transformIndexHtml(html: string): string {
        return html.replace(
          '</head>',
          `    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />\n  </head>`,
        );
      },
    },
  ],
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: { phaser: ['phaser'] },
      },
    },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});
