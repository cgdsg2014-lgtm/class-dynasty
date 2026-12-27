#!/usr/bin/env node
/** PWA 产物自检：manifest/icons/sw 是否齐全、SW 预缓存是否覆盖 dist 全部静态资源、是否存在外部 URL。 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dist = path.join(root, 'dist');
const problems = [];
async function walk(dir) { const out=[]; for (const e of await readdir(dir,{withFileTypes:true})) { const f=path.join(dir,e.name); if(e.isDirectory()) out.push(...await walk(f)); else out.push(f); } return out; }
for (const rel of ['manifest.webmanifest','sw.js','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png','.nojekyll']) {
  try { const st=await stat(path.join(dist,rel)); if(st.size===0 && rel!=='.nojekyll') problems.push(rel+' 为空'); } catch { problems.push('缺少 dist/'+rel); }
}
let manifest=null, sw='', index='';
try { manifest=JSON.parse(await readFile(path.join(dist,'manifest.webmanifest'),'utf8')); sw=await readFile(path.join(dist,'sw.js'),'utf8'); index=await readFile(path.join(dist,'index.html'),'utf8'); } catch(e) { problems.push('读取 PWA 产物失败：'+e.message); }
if (manifest) {
  if (manifest.display!=='standalone') problems.push('manifest.display 应为 standalone');
  if (manifest.start_url!=='./index.html' || manifest.scope!=='./') problems.push('manifest start_url/scope 应使用相对路径以兼容 GitHub Pages 子路径');
  for (const icon of manifest.icons ?? []) { try { await stat(path.join(dist, icon.src.replace(/^\.\//,''))); } catch { problems.push('manifest 图标缺失 '+icon.src); } }
}
if (index && !/rel="manifest"/.test(index)) problems.push('index.html 缺少 manifest link');
if (index && !/apple-mobile-web-app-capable/.test(index)) problems.push('index.html 缺少 iOS 主屏幕 meta');
if (sw) {
  const m = sw.match(/const PRECACHE_URLS = (\[[\s\S]*?\]);/);
  if (!m) problems.push('sw.js 缺少 PRECACHE_URLS');
  else {
    const pre = JSON.parse(m[1]);
    const files = (await walk(dist))
      .map(f=>path.relative(dist,f).split(path.sep).join('/'))
      .filter(r=>r!=='sw.js' && !r.endsWith('.map'))
      // 与 finalize-pwa 保持一致：隐藏文件与内部预览图不参与预缓存。
      .filter(r=>!r.split('/').some((part)=>part.startsWith('.') || part.startsWith('_')));
    for (const f of files) if (f!=='index.html' && !pre.includes('./'+f)) problems.push('SW 未预缓存 '+f);
  }
  if (/https?:\/\//.test(sw)) problems.push('sw.js 存在 http(s) 引用');
}
if (problems.length) { console.error('PWA 检查失败：\n - '+problems.join('\n - ')); process.exit(1); }
console.log('PWA 产物检查通过：manifest / icons / apple-touch-icon / sw.js / .nojekyll 齐全；SW 预缓存覆盖 dist 全部静态资源。');
