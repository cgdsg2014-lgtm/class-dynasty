#!/usr/bin/env node
/**
 * SenseNova U1.5/U1.6 Lite 图像生成 / 参考图编辑调用器（本项目自用，不依赖 DSH 多模态插件）。
 *
 * 官方文档：https://platform.sensenova.cn/docs （OpenAI 图像 API 兼容；Base URL https://token.sensenova.cn/v1）
 * 密钥读取顺序：环境变量 SENSENOVA_API_KEY → 本机文件 ~/.dsh/sensenova.key（不写入仓库、不打印）。
 *
 * 用法：
 *   node scripts/art/sensenova_generate.mjs --prompt-file prompt.txt --out docs/review/sensenova/player.png
 *   node scripts/art/sensenova_generate.mjs --prompt "..." --out out.png --size 1536x1024
 *   node scripts/art/sensenova_generate.mjs --prompt-file p.txt --ref ref1.png --ref ref2.png --out out.png
 * 可选：--model sensenova-u1.5-lite（默认） / sensenova-u1.6-lite；--size 1536x1024 或 2K/4K；--n 1；--extend false
 * 参考图编辑：使用 /images/edits，本地参考图以 data URL（base64）传入，不需要公网可访问图床。
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = 'https://token.sensenova.cn/v1';

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith('--') ? fallback : v;
}
function argAll(name) {
  const out = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === `--${name}` && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) out.push(process.argv[i + 1]);
  }
  return out;
}
function guessMime(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'image/png';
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
const model = arg('model', 'sensenova-u1.5-lite');
const size = arg('size', '1536x1024');
const n = Math.max(1, Math.min(4, Number(arg('n', '1')) || 1));
const extend = arg('extend', 'true') !== 'false';
const refs = argAll('ref');
const key = (process.env.SENSENOVA_API_KEY || '').trim() || (existsSync(path.join(os.homedir(), '.dsh', 'sensenova.key')) ? (await readFile(path.join(os.homedir(), '.dsh', 'sensenova.key'), 'utf8')).trim() : '');
if (!key) {
  console.error('未找到 SenseNova API Key：请在 platform.sensenova.cn 创建 sk- 密钥，写入环境变量 SENSENOVA_API_KEY 或 ~/.dsh/sensenova.key');
  process.exit(3);
}
if (!/^sk-/.test(key)) console.error('提示：SenseNova 密钥通常以 sk- 开头；请确认没有贴错其他平台的 token。');

const body = {
  model,
  prompt,
  n,
  size,
  watermark: false,
  prompt_extend: extend,
  response_format: 'url',
};
let url = `${BASE}/images/generations`;
if (refs.length > 0) {
  url = `${BASE}/images/edits`;
  body.images = [];
  for (const file of refs) {
    if (!existsSync(file)) { console.error(`参考图不存在：${file}`); process.exit(2); }
    const data = await readFile(file);
    body.images.push({ image_url: `data:${guessMime(file)};base64,${data.toString('base64')}` });
  }
}

console.error(`[sensenova] POST ${url} model=${model} size=${size} refs=${refs.length}`);
const res = await fetch(url, {
  method: 'POST',
  headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const text = await res.text();
if (!res.ok) {
  console.error(`生成失败：HTTP ${res.status}`);
  console.error(text.slice(0, 1200));
  process.exit(1);
}
let json;
try { json = JSON.parse(text); } catch { console.error('返回不是 JSON：', text.slice(0, 600)); process.exit(1); }
const items = Array.isArray(json.data) ? json.data : [];
if (items.length === 0) {
  console.error('返回中没有 data：', JSON.stringify(json).slice(0, 900));
  process.exit(1);
}
for (let i = 0; i < items.length; i += 1) {
  const item = items[i];
  const target = items.length === 1 ? out : out.replace(/(\.[a-z]+)?$/i, `-${i + 1}$1`);
  await mkdir(path.dirname(target), { recursive: true });
  if (item.url) {
    const img = await fetch(item.url);
    if (!img.ok) { console.error(`下载失败 HTTP ${img.status}`); process.exit(1); }
    await writeFile(target, Buffer.from(await img.arrayBuffer()));
    console.log('saved', target, `(${i + 1}/${items.length})`);
  } else if (item.b64_json) {
    await writeFile(target, Buffer.from(item.b64_json, 'base64'));
    console.log('saved', target, `(${i + 1}/${items.length})`);
  } else {
    console.error('返回项既无 url 也无 b64_json：', JSON.stringify(item).slice(0, 300));
    process.exit(1);
  }
}
console.log('done', { model, size, n: items.length });
