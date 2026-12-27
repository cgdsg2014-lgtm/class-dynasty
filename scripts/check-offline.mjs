#!/usr/bin/env node
/**
 * 离线产物检查（在 npm run build 之后执行）：
 * - index.html、src/ 下自有代码与样式不得出现 http(s) 资源引用；
 * - dist/index.html 必须含生产 CSP；
 * - dist 中非 Phaser vendor 的自有 JS/CSS 不得出现 http(s) 引用。
 *
 * 说明：Phaser vendor 包内部包含文档/许可证 URL 字符串，但运行期不会请求它们；
 * 运行期是否零外联需在浏览器/Electron 中另行抓包验证（本阶段已做无头浏览器冒烟）。
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const URL_RE = /https?:\/\//;

async function collect(dir, filter) {
  const out = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collect(full, filter)));
    else if (filter(full)) out.push(full);
  }
  return out;
}

async function checkForUrls(file) {
  const text = await readFile(file, 'utf8');
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (URL_RE.test(line)) {
      problems.push(`${path.relative(root, file)}:${index + 1} 出现 http(s) 引用：${line.trim().slice(0, 120)}`);
    }
  });
}

// 1) 自有源文件
const sourceFiles = [
  path.join(root, 'index.html'),
  ...(await collect(path.join(root, 'src'), (file) => /\.(ts|css)$/.test(file))),
];
for (const file of sourceFiles) await checkForUrls(file);

// 2) 构建产物
const distDir = path.join(root, 'dist');
const distIndexPath = path.join(distDir, 'index.html');
let distIndex = '';
try {
  distIndex = await readFile(distIndexPath, 'utf8');
} catch {
  console.error('未找到 dist/index.html，请先运行 npm run build');
  process.exit(1);
}

if (!/http-equiv="Content-Security-Policy"/.test(distIndex)) {
  problems.push('dist/index.html 缺少生产 CSP meta');
}
if (URL_RE.test(distIndex)) {
  problems.push('dist/index.html 出现 http(s) 引用');
}

const distAssets = await collect(path.join(distDir, 'assets'), (file) => /\.(js|css)$/.test(file));
const report = [];
for (const file of distAssets) {
  const name = path.basename(file);
  const size = (await stat(file)).size;
  const isVendor = /phaser/i.test(name);
  report.push(`${name} (${(size / 1024).toFixed(1)} KiB${isVendor ? '，vendor，跳过 URL 扫描' : ''})`);
  if (!isVendor) await checkForUrls(file);
}

if (problems.length > 0) {
  console.error('离线检查失败：');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`离线检查通过：扫描源文件 ${sourceFiles.length} 个、dist 自有资源 ${distAssets.length} 个；生产 CSP 已注入。`);
console.log(`dist 资源：${report.join('；')}`);
