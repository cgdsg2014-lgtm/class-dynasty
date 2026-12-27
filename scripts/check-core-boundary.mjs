#!/usr/bin/env node
/**
 * 边界检查：src/core 必须是纯 TypeScript。
 * - 不得 import phaser / node: / electron / @capacitor / 第三方运行时包；
 * - 不得使用 DOM、浏览器存储、网络或 Node 全局对象；
 * - 相对 import 解析后必须仍在 src/core 内。
 */

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const coreDir = path.join(root, 'src', 'core');

const FORBIDDEN_GLOBALS = [
  'window',
  'document',
  'indexedDB',
  'localStorage',
  'sessionStorage',
  'XMLHttpRequest',
  'WebSocket',
  'fetch',
  'process',
  'require',
  'Buffer',
];
const GLOBAL_RE = new RegExp(`\\b(${FORBIDDEN_GLOBALS.join('|')})\\b`, 'g');
const IMPORT_RE = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

async function collect(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(full)));
    else if (entry.name.endsWith('.ts')) files.push(full);
  }
  return files;
}

const files = await collect(coreDir);
const violations = [];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const relative = path.relative(root, file).replaceAll('\\', '/');
  const lines = source.split(/\r?\n/);

  lines.forEach((line, index) => {
    const lineNumber = index + 1;

    if (/\bfrom\s+['"]phaser['"]/.test(line)) {
      violations.push(`${relative}:${lineNumber} 禁止 import phaser`);
    }
    if (/\bfrom\s+['"](node:[^'"]+|fs|path|electron|@capacitor\/[^'"]+)['"]/.test(line)) {
      violations.push(`${relative}:${lineNumber} 禁止 import 平台/Node/第三方模块`);
    }

    const globalMatch = line.match(GLOBAL_RE);
    if (globalMatch !== null) {
      violations.push(`${relative}:${lineNumber} 禁止使用全局对象：${globalMatch.join(', ')}`);
    }
  });

  const importMatches = [...source.matchAll(IMPORT_RE)];
  for (const match of importMatches) {
    const specifier = match[1] ?? match[2];
    if (specifier === undefined) continue;
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), specifier);
      if (!(resolved === coreDir || resolved.startsWith(coreDir + path.sep))) {
        violations.push(`${relative} 相对 import 越出 core：${specifier}`);
      }
    } else if (specifier !== 'phaser') {
      violations.push(`${relative} 禁止从非相对模块 import：${specifier}`);
    }
  }
}

if (violations.length > 0) {
  console.error('core 边界检查失败：');
  for (const violation of violations) console.error(`  - ${violation}`);
  process.exit(1);
}

console.log(`core 边界检查通过：${files.length} 个文件均为纯 TypeScript，无 Phaser/DOM/Node/平台依赖。`);
