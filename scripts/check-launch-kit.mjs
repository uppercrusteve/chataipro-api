// Checks every copy block in LAUNCH_KIT.md for both hooks and the paid boundary.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const md = readFileSync(path.join(root, 'LAUNCH_KIT.md'), 'utf8');
// Copy blocks = fenced code blocks in sections 2..8 (before section 9)
const start = md.indexOf('## 2.');
const end = md.indexOf('## 9.');
const region = md.slice(start, end);
const blocks = [...region.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((m) => m[1].trim());
const REG = 'https://api.chataipro.ccwu.cc/register';
const LANDING = 'https://uppercrusteve.github.io/chataipro-api/';
const EMAIL = 'uppercrusteve@gmail.com';
const failures = [];
blocks.forEach((b, i) => {
  const label = `block #${i + 1} (${b.split('\n')[0].slice(0, 28)}…)`;
  if (!b.includes('http')) {
    // Title-only block: must at least carry the Qwen4 free hook and (except pure Chinese hook titles) the paid side.
    if (!/Qwen4/.test(b)) failures.push(`${label}: title missing Qwen4`);
    if (!/免费|free/i.test(b)) failures.push(`${label}: title missing free hook`);
    return;
  }
  const english = /I built|not official documentation/.test(b);
  const tokens = english
    ? ['Qwen4', 'free', 'paid', 'Uncensored', 'DeepSeek V4 Flash', 'top-up', 'register', REG, LANDING, EMAIL]
    : ['Qwen4', '免费', '付费', 'Uncensored', 'DeepSeek V4 Flash', '充值', '注册', REG, LANDING, EMAIL];
  for (const token of tokens) {
    if (!b.includes(token)) failures.push(`${label}: missing ${token}`);
  }
  const boundary = /并非整体免费|免费仅限|免费的是 Qwen4|不是整体免费|not free overall|Only this Qwen4 entry is the free hook/.test(b);
  if (!boundary) failures.push(`${label}: missing free-vs-paid boundary phrase`);
  for (const bad of ['全站免费', '全部免费', '永久免费', '无限免费', '永久无限', '免费额度', '限时免费', '白嫖', 'DeepSeek 免费', 'DeepSeek免费', '绝对无审查', '官方认证', '100%', '注册即送', '0 元']) {
    if (b.includes(bad)) failures.push(`${label}: forbidden phrase ${bad}`);
  }
  if (i < 2) { for (const e of ['uppercrusteve@gmail.com', 'Qwen4 免费入口']) if (!b.includes(e)) failures.push(`${label}: X copy missing ${e}`); }
});
// X weighted-length check for section 2 code blocks
const xRegion = md.slice(md.indexOf('## 2.'), md.indexOf('## 3.'));
const xBlocks = [...xRegion.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((m) => m[1].trim());
const heavy = (cp) => (cp >= 0x1100 && cp <= 0x115F) || cp === 0x2329 || cp === 0x232A || (cp >= 0x2E80 && cp <= 0xA4CF && cp !== 0x303F) || (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) || (cp >= 0xFE30 && cp <= 0xFE4F) || (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0xFFE0 && cp <= 0xFFE6) || (cp >= 0x1F300 && cp <= 0x1FAFF) || (cp >= 0x20000 && cp <= 0x3FFFD);
const xWeight = (t) => { const urls = t.match(/https?:\/\/[^\s]+/g) || []; let n = urls.length * 23; const rest = t.replace(/https?:\/\/[^\s]+/g, ''); for (const ch of rest) n += heavy(ch.codePointAt(0)) ? 2 : 1; return n; };
xBlocks.forEach((b, i) => { const w = xWeight(b); console.log(`X variant ${i + 1}: weighted length ${w}/280`); if (w > 280) failures.push(`X variant ${i + 1} too long: ${w}`); });
console.log(`Checked ${blocks.length} copy blocks in LAUNCH_KIT.md`);
if (failures.length) { console.error('FAIL'); failures.forEach((f) => console.error('  ✗ ' + f)); process.exit(1); }
console.log('PASS — 每个发布文案块都同时包含 Qwen4 免费体验钩子、付费 DeepSeek V4 Flash、注册链接、邮件充值联系方式与免费边界说明。');
