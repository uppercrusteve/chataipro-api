// Static copy / link / asset guard for the ChataiPro API promo page.
// Run: node scripts/check-site.mjs
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const js = readFileSync(path.join(root, 'assets/js/main.js'), 'utf8');
const css = readFileSync(path.join(root, 'assets/css/style.css'), 'utf8');

const failures = [];
const notes = [];
const assert = (cond, msg) => { if (!cond) failures.push(msg); };
const includes = (hay, needle, label) => assert(hay.includes(needle), `${label || 'copy'} 缺少必需文本：${needle}`);

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");

const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
assert(!!bodyMatch, '找不到 <body>');
const bodyHtml = bodyMatch ? bodyMatch[1] : '';
const visible = decode(bodyHtml
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, '\n'))
  .replace(/[ \t]+/g, ' ')
  .replace(/\n\s*\n+/g, '\n')
  .trim();
const flat = visible.replace(/\s+/g, ' ');

const REGISTER = 'https://api.chataipro.ccwu.cc/register';
const EMAIL = 'uppercrusteve@gmail.com';

// ---------- required facts (dual hook + paid distinction) ----------
const required = [
  'Qwen4 免费体验',
  '注册即可用 Qwen4 免费入口',
  '免费的是 Qwen4 引流入口',
  '站点并非整体免费',
  '并非整体免费',
  '付费主推',
  'Uncensored 取向',
  'DeepSeek V4 Flash',
  '付费服务',
  '需先注册',
  '当前没有开通自助充值',
  '当前无自助充值',
  '邮件联系站长',
  EMAIL,
  'Qwen4 免费，那 DeepSeek 也免费吗？',
  'DeepSeek V4 Flash 是付费服务',
  '需要邮件联系站长',
  '免费范围与规则',
  '以注册后站内说明及邮件确认为准',
  '上游模型',
  '部署策略',
  '按量计费',
  '一个 API 密钥',
  '2026-12-22',
];
required.forEach((s) => includes(flat, s, '页面正文'));

// FAQ Q1 answer must contain the full distinction
const faq1 = visible.match(/Qwen4 免费，那 DeepSeek 也免费吗？([\s\S]*?)Q2/);
assert(!!faq1, 'FAQ 中找不到「Qwen4 免费，那 DeepSeek 也免费吗？」');
if (faq1) {
  const answer = faq1[1].replace(/\s+/g, ' ');
  ['免费的是 Qwen4 引流入口', 'DeepSeek V4 Flash 是付费服务', '当前没有开通自助充值', EMAIL].forEach((s) => assert(answer.includes(s), `FAQ Q1 答案缺少：${s}`));
}

// ---------- forbidden claims / misleading phrases ----------
const forbidden = [
  '全站免费', '全站均可免费', '全部免费', '永久免费', '永久免费使用', '无限免费', '永久无限',
  '白嫖', '免费额度', '限时免费', '免费领取', '0元', '零元', '完全免费', '统统免费',
  'DeepSeek 免费', 'DeepSeek免费', 'DeepSeek V4 Flash 免费', 'DeepSeek V4 Flash 可免费',
  '不限量', '无限量', '不限速', '极速', '秒回', '毫秒级', '高并发', '稳定运行', '99.9%', '99.99%',
  '企业级', '银行级', '官方认证', '全网最低', '最便宜', '最强模型', '绝对无限制', '保证绝对无审查', '绝对无审查保证',
  '从不拒绝', '百分百', '100%', 'OpenAI 兼容', '兼容 OpenAI', '兼容OpenAI', '128K', '256K',
  '隐私保护', '银行级加密', '不留存', '绝不保存', '赠送额度', '注册即送', '先到先得', '名额有限',
  '限时', '仅剩', '今日截止', '官方推荐', '官方合作',
];
for (const s of forbidden) {
  assert(!flat.includes(s), `页面出现禁用/未经证实表述：${s}`);
}
for (const s of ['全站免费', '永久免费', '无限免费', '免费额度', '白嫖', 'DeepSeek 免费', '100%']) {
  assert(!js.includes(s), `main.js 出现禁用表述：${s}`);
}

// context audit of every "免费" occurrence in visible copy
const freeContexts = [];
for (const m of flat.matchAll(/免费/g)) {
  const start = Math.max(0, m.index - 26);
  const end = Math.min(flat.length, m.index + 2 + 30);
  const ctx = flat.slice(start, end);
  freeContexts.push(ctx);
  const ok = /Qwen4|并非整体免费|不是全站|免费的是|免费边界|免费范围|免费引流|整体免费|也免费吗/.test(ctx);
  assert(ok, `“免费”出现处上下文未与 Qwen4/边界说明绑定：…${ctx}…`);
}
notes.push(`“免费”出现次数（可见正文）：${freeContexts.length}；全部处于 Qwen4 或免费边界语境。`);
assert((flat.match(/Qwen4/g) || []).length >= 10, 'Qwen4 提及次数过少');
assert(flat.includes('免费的是 Qwen4 引流入口'), '缺少“免费的是 Qwen4 引流入口”');
assert((flat.match(/并非整体免费/g) || []).length >= 2, '“并非整体免费”应在多处强调');

// ---------- unverified-claim words audit (informational) ----------
for (const word of ['加密', '隐私', '试用', '赠送', '稳定']) {
  if (flat.includes(word)) notes.push(`提示：正文出现「${word}」，请人工确认语境。`);
}

// ---------- links ----------
const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => decode(m[1]));
const registerHrefs = hrefs.filter((h) => h === REGISTER);
assert(registerHrefs.length >= 6, `注册链接数量不足：${registerHrefs.length}`);
// JSON-LD carries the registration URL as metadata, not as a visible link.
const htmlWithoutScripts = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
const rawRegisterCount = (htmlWithoutScripts.match(new RegExp(REGISTER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
assert(rawRegisterCount === registerHrefs.length, '存在非 href 的注册链接？请人工检查');
assert(!/href="https:\/\/api\.chataipro\.ccwu\.cc\/?(login)?[^"]*"[^>]*>\s*注册/.test(html), '注册按钮不应指向登录页');

const mailtos = hrefs.filter((h) => h.startsWith('mailto:'));
assert(mailtos.length >= 6, `mailto 链接数量不足：${mailtos.length}`);
let prefilled = 0;
for (const href of mailtos) {
  const u = new URL(href);
  assert(u.pathname.toLowerCase() === EMAIL, `mailto 收件人不是 ${EMAIL}：${u.pathname}`);
  if (u.searchParams.has('subject') || u.searchParams.has('body')) {
    prefilled += 1;
    const subject = u.searchParams.get('subject') || '';
    const body = u.searchParams.get('body') || '';
    assert(subject.includes('注册邮箱'), 'mailto subject 未提示填写注册邮箱');
    ['注册邮箱', '价格', '额度', '开通'].forEach((k) => assert(body.includes(k), `mailto body 缺少「${k}」`));
  }
}
assert(prefilled >= 4, `带预填主题/正文的充值咨询 mailto 太少：${prefilled}`);
assert(mailtos.length - prefilled >= 2, '应保留若干纯 mailto 邮箱链接');
notes.push(`注册链接 ${registerHrefs.length} 个（均指向 /register）；mailto ${mailtos.length} 个（预填咨询 ${prefilled} 个，收件人均为 ${EMAIL}）。`);

const emails = [...new Set(flat.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [])];
assert(emails.length === 1 && emails[0] === EMAIL, `页面邮箱应仅有 ${EMAIL}，实际：${emails.join(', ')}`);

// external anchors open in new tab with rel
const anchors = [...html.matchAll(/<a\b([^>]*)>/g)].map((m) => m[1]);
for (const attrs of anchors) {
  const hrefM = attrs.match(/href="([^"]+)"/);
  if (!hrefM) continue;
  const href = decode(hrefM[1]);
  if (href.startsWith('http')) {
    assert(/target="_blank"/.test(attrs), `外部链接缺少 target=_blank：${href}`);
    assert(/rel="noopener noreferrer"/.test(attrs), `外部链接缺少 rel=noopener noreferrer：${href}`);
  }
  if (href.startsWith('#') && href.length > 1) {
    assert(html.includes(`id="${href.slice(1)}"`), `页内锚点无目标：${href}`);
  }
}

// ---------- document structure / head ----------
assert((html.match(/<h1\b/g) || []).length === 1, '应有且仅有一个 h1');
assert(/<html lang="zh-CN"/.test(html), 'html lang 应为 zh-CN');
assert(/<meta name="viewport" content="width=device-width/.test(html), '缺少 viewport meta');
assert(html.includes('rel="canonical"'), '缺少 canonical');
assert(html.includes('http-equiv="Content-Security-Policy"'), '缺少 CSP meta');
assert(!/__MAILTO__|__REGISTER__/.test(html), '仍有未替换的占位符');
for (const id of ['main', 'top', 'qwen4', 'model', 'start', 'pricing', 'faq']) {
  assert(html.includes(`id="${id}"`), `缺少锚点/地标 id=${id}`);
}
['og:title', 'og:description', 'og:image', 'og:url', 'twitter:card'].forEach((p) => assert(html.includes(`property="${p}"`) || html.includes(`name="${p}"`), `缺少社交分享 meta：${p}`));

// no external/third-party resource loads (canonical / og:url are metadata, not loads)
const externalResources = [...html.matchAll(/<(script|link|img|iframe|source|video|audio)\b([^>]*)>/g)]
  .filter((m) => {
    const tag = m[1].toLowerCase();
    const attrs = m[2];
    if (tag === 'link') {
      const rel = (attrs.match(/rel="([^"]+)"/) || [])[1] || '';
      if (/\b(canonical|alternate)\b/.test(rel)) return false;
      return /rel="(stylesheet|preload|modulepreload|icon|apple-touch-icon|manifest)"/.test(attrs) && /(?:href)="https?:\/\//.test(attrs);
    }
    return /(?:src)="https?:\/\//.test(attrs);
  })
  .map((m) => (m[2].match(/(?:src|href)="([^"]+)"/) || [])[1]);
assert(externalResources.length === 0, `发现外部资源加载：${externalResources.join(', ')}`);
assert(!/url\(\s*["']?https?:/.test(css), 'CSS 引用了外部 URL');
assert(!/@import\s+url\(/.test(css), 'CSS 使用了 @import');
assert(!/fetch\(|XMLHttpRequest|sendBeacon|gtag\(|dataLayer|analytics/i.test(js), 'JS 中疑似存在网络请求/统计');
notes.push('无外部资源请求：HTML 仅加载同源 CSS/JS/图标；CSS 无远程 URL；JS 无 fetch/XHR/统计。');

// local asset references exist
const localRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((h) => {
  const v = decode(h);
  if (/^(https?:|mailto:|#|data:)/.test(v)) return false;
  if (v === 'https://uppercrusteve.github.io/chataipro-api/') return false;
  return true;
});
for (const ref of localRefs) {
  if (ref.startsWith('assets/')) {
    assert(existsSync(path.join(root, ref)), `本地资源不存在：${ref}`);
  }
}
['assets/img/og.png', 'assets/img/favicon.svg', 'assets/img/favicon-32.png', 'assets/img/apple-touch-icon.png', 'assets/img/favicon.ico', 'LICENSE', 'README.md', 'LAUNCH_KIT.md', 'REPORT.md', '.github/workflows/pages.yml'].forEach((f) => {
  if (!existsSync(path.join(root, f))) notes.push(`待补齐/确认存在：${f}`);
});
localRefs.filter((v) => !v.startsWith('assets/')).forEach((ref) => notes.push(`非 assets 的本地引用：${ref}`));

// ---------- output ----------
console.log('== ChataiPro API 推广页 · 静态文案/链接检查 ==');
notes.forEach((n) => console.log('· ' + n));
console.log(`· 可见正文 ${flat.length} 字符；h1 1 个；必需事实 ${required.length} 项全部命中检查。`);
if (failures.length) {
  console.error(`\nFAIL (${failures.length})`);
  failures.forEach((f) => console.error('  ✗ ' + f));
  process.exit(1);
}
console.log('\nPASS：双钩子（Qwen4 免费引流 / DeepSeek V4 Flash 付费主推 · 邮件充值）与链接检查全部通过。');
