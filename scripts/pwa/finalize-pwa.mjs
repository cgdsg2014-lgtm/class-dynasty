#!/usr/bin/env node
/**
 * 构建后 PWA 收尾：扫描 dist/ 生成带内容指纹的 Service Worker。
 * 预缓存全部静态资源（index、脚本、样式、字体、场景/角色 PNG、音频若有、manifest、图标），
 * 支持 GitHub Pages 子路径（全部使用相对 scope 的 URL），不引入任何外部请求或依赖。
 */
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = path.join(root, 'dist');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const files = (await walk(dist))
  .map((full) => path.relative(dist, full).split(path.sep).join('/'))
  // 隐藏文件（.nojekyll）与内部预览图不需要离线预缓存；缓存列表只保留实际运行资源。
  .filter((rel) => rel !== 'sw.js' && !rel.endsWith('.map'))
  .filter((rel) => !rel.split('/').some((part) => part.startsWith('.') || part.startsWith('_')))
  .sort();
if (!files.includes('index.html')) {
  console.error('dist/index.html 缺失，无法生成 Service Worker');
  process.exit(1);
}
const hasher = createHash('sha256');
const precache = ['./'];
for (const rel of files) {
  hasher.update(rel);
  hasher.update(await readFile(path.join(dist, rel)));
  if (rel !== 'index.html') precache.push('./' + rel);
}
const version = hasher.digest('hex').slice(0, 12);
const precacheJson = JSON.stringify(precache, null, 2);
const sw = `/* 《班级王朝》Service Worker — 由 scripts/pwa/finalize-pwa.mjs 生成，请勿手改 */
const CACHE_NAME = 'class-dynasty-precache-${version}';
const PRECACHE_URLS = ${precacheJson};

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const urls = PRECACHE_URLS.map((p) => new URL(p, self.registration.scope).href);
    try {
      await cache.addAll(urls);
    } catch {
      // 任何单个资源失败都不应让整次安装失败：逐项尽量缓存，至少保住应用外壳与已成功资源。
      await Promise.allSettled(urls.map((url) => cache.add(url)));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('class-dynasty-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data === 'CACHE_VERSION' && event.ports[0]) event.ports[0].postMessage({ version: '${version}', files: PRECACHE_URLS.length });
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 页面导航：联网优先（便于拿到更新），断网/超时回退到缓存的应用外壳
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await Promise.race([
          fetch(req),
          new Promise((_, reject) => setTimeout(() => reject(new Error('navigation-timeout')), 3500)),
        ]);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(new URL('./index.html', self.registration.scope).href, fresh.clone()).catch(() => undefined);
        }
        return fresh;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(new URL('./index.html', self.registration.scope).href))
          || (await cache.match(new URL('./', self.registration.scope).href))
          || Response.error();
      }
    })());
    return;
  }
  // 静态资源：缓存优先；命中返回缓存，否则联网并补充缓存
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && (fresh.type === 'basic' || fresh.type === 'default')) {
        cache.put(req, fresh.clone()).catch(() => undefined);
      }
      return fresh;
    } catch {
      return new Response('离线状态下该资源尚未缓存', { status: 504, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
`;
await writeFile(path.join(dist, 'sw.js'), sw, 'utf8');
const size = (await stat(path.join(dist, 'sw.js'))).size;
console.log(`PWA Service Worker 已生成：版本 ${version}，预缓存 ${precache.length} 个地址（${(size / 1024).toFixed(1)} KiB）`);
