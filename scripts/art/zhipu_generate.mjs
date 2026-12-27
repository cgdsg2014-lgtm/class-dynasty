#!/usr/bin/env node
/**
 * 智谱 BigModel CogView-3-Flash（免费文生图模型）调用器 —— 本项目自用。
 * API: POST https://open.bigmodel.cn/api/paas/v4/images/generations
 * 密钥读取顺序：环境变量 ZHIPU_API_KEY → 本机文件 ~/.dsh/zhipu.key（不写入仓库、不打印）。
 *
 * 用法：
 *   node scripts/art/zhipu_generate.mjs --prompt-file prompt.txt --out docs/review/zhipu/player.png
 *   node scripts/art/zhipu_generate.mjs --prompt "..." --out out.png --size 1440x960
 * 提示：cogview-3-flash 是纯文生图（不支持参考图编辑）；支持尺寸以官方文档/接口为准。
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = 'https://open.bigmodel.cn/api/paas/v4/images/generations';

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith('--') ? fallback : v;
}
const promptFile = arg('prompt-file');
let prompt = arg('prompt');
if (promptFile) prompt = (await readFile(promptFile, 'utf8')).trim();
if (!prompt) {
  console.error('缺少 --prompt 或 --prompt-file');
  process.exit(2);
}
const out = arg('out');
if (!out) {
  console.error('缺少 --out');
  process.exit(2);
}
const model = arg('model', 'cogview-3-flash');
const size = arg('size', '1024x1024');
const key = (process.env.ZHIPU_API_KEY || '').trim() || (existsSync(path.join(os.homedir(), '.dsh', 'zhipu.key')) ? (await readFile(path.join(os.homedir(), '.dsh', 'zhipu.key'), 'utf8')).trim() : '');
if (!key) {
  console.error('未找到智谱 API Key：请将 key 写入环境变量 ZHIPU_API_KEY 或 ~/.dsh/zhipu.key');
  process.exit(3);
}

const body = { model, prompt, size };
console.error(`[zhipu] POST images/generations model=${model} size=${size}`);
const res = await fetch(URL, {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const text = await res.text();
if (!res.ok) {
  console.error(`生成失败：HTTP ${res.status}`);
  console.error(text.slice(0, 1000));
  process.exit(1);
}
let json;
try { json = JSON.parse(text); } catch { console.error('返回不是 JSON：', text.slice(0, 600)); process.exit(1); }
const items = Array.isArray(json.data) ? json.data : [];
if (items.length === 0) {
  console.error('返回中没有 data：', JSON.stringify(json).slice(0, 800));
  process.exit(1);
}
await mkdir(path.dirname(out), { recursive: true });
for (let i = 0; i < items.length; i += 1) {
  const item = items[i];
  const target = items.length === 1 ? out : out.replace(/(\.[a-z]+)?$/i, `-${i + 1}$1`);
  if (item.url) {
    const img = await fetch(item.url);
    if (!img.ok) { console.error(`下载失败 HTTP ${img.status}`); process.exit(1); }
    await writeFile(target, Buffer.from(await img.arrayBuffer()));
    console.log('saved', target);
  } else if (item.b64_json) {
    await writeFile(target, Buffer.from(item.b64_json, 'base64'));
    console.log('saved', target);
  } else {
    console.error('返回项既无 url 也无 b64_json：', JSON.stringify(item).slice(0, 300));
    process.exit(1);
  }
}
