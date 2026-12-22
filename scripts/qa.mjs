// Real-browser QA for the ChataiPro API promo page.
// Usage:
//   node scripts/qa.mjs                 -> local static server + full QA
//   node scripts/qa.mjs --url <url>     -> QA the deployed site (layout/screenshots/links)
// Needs playwright-core + local Chrome. Override with PLAYWRIGHT_CORE / CHROME_PATH.
import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pwSpec = process.env.PLAYWRIGHT_CORE || 'file:///E:/codingspace/.tmp/node_modules/playwright-core/index.mjs';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const { chromium } = await import(pwSpec);

const args = process.argv.slice(2);
const urlIdx = args.indexOf('--url');
const liveArg = urlIdx >= 0 ? args[urlIdx + 1] : null;
const mode = liveArg ? 'live' : 'local';
const shotsDir = path.join(root, 'qa', 'shots');
await mkdir(shotsDir, { recursive: true });

const failures = [];
const results = { mode, startedAt: new Date().toISOString(), url: '', scenarios: {}, contrast: {}, fonts: {}, copy: {}, summary: {} };
const fail = (scope, msg) => failures.push(`[${scope}] ${msg}`);
const check = (cond, scope, msg) => { if (!cond) fail(scope, msg); return !!cond; };

// ---------------- local static server ----------------
let server = null;
let baseUrl = liveArg;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
if (!liveArg) {
  server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (p === '/' || p.endsWith('/')) p += 'index.html';
      if (p === '/favicon.ico') p = '/assets/img/favicon.ico';
      const file = path.resolve(root, '.' + p);
      if (!file.startsWith(path.resolve(root))) { res.writeHead(403); res.end(); return; }
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/`;
}
results.url = baseUrl;
const origin = new URL(baseUrl).origin;

const browser = await chromium.launch({ executablePath: chromePath, headless: true });

// ---------------- helpers ----------------
const shots = [];
async function openPage(opts = {}) {
  const { width = 1440, height = 900, isMobile = false, reducedMotion = 'no-preference', javaScriptEnabled = true, permissions = false } = opts;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile, locale: 'zh-CN',
    colorScheme: 'dark', reducedMotion, javaScriptEnabled,
  });
  if (permissions) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  const page = await context.newPage();
  const logs = { consoleErrors: [], consoleWarnings: [], pageErrors: [], failedRequests: [], badResponses: [], requests: [] };
  page.on('console', (m) => { if (m.type() === 'error') logs.consoleErrors.push(m.text()); else if (m.type() === 'warning') logs.consoleWarnings.push(m.text()); });
  page.on('pageerror', (e) => logs.pageErrors.push(String(e)));
  page.on('requestfailed', (r) => logs.failedRequests.push(`${r.url()} :: ${r.failure() ? r.failure().errorText : ''}`));
  page.on('response', (r) => { if (r.status() >= 400) logs.badResponses.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith('data:')) logs.requests.push(u); });
  const resp = await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 60000 });
  return { context, page, logs, status: resp ? resp.status() : null };
}

async function autoScroll(page) {
  const info = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, vh: window.innerHeight }));
  const step = Math.max(240, Math.floor(info.vh * 0.72));
  for (let y = 0; y <= info.h; y += step) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(90);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(250);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1000);
}

async function shot(page, name, target = null) {
  const file = path.join(shotsDir, `${mode}-${name}.png`);
  if (target) await page.locator(target).first().screenshot({ path: file });
  else await page.screenshot({ path: file });
  shots.push(path.relative(root, file).replaceAll('\\', '/'));
}
async function fullShot(page, name, fullPage = true) {
  const file = path.join(shotsDir, `${mode}-${name}.png`);
  await page.screenshot({ path: file, fullPage });
  shots.push(path.relative(root, file).replaceAll('\\', '/'));
}

function networkCheck(scope, logs) {
  if (mode === 'local') {
    check(logs.consoleErrors.length === 0, scope, `console errors: ${logs.consoleErrors.join(' | ')}`);
    check(logs.pageErrors.length === 0, scope, `page errors: ${logs.pageErrors.join(' | ')}`);
  } else {
    check(logs.consoleErrors.length === 0, scope, `console errors: ${logs.consoleErrors.join(' | ')}`);
    check(logs.pageErrors.length === 0, scope, `page errors: ${logs.pageErrors.join(' | ')}`);
  }
  check(logs.failedRequests.length === 0, scope, `failed requests: ${logs.failedRequests.join(' | ')}`);
  check(logs.badResponses.length === 0, scope, `HTTP >=400 responses: ${logs.badResponses.join(' | ')}`);
  const outside = logs.requests.filter((u) => {
    if (u.startsWith(origin)) return false;
    if (u.startsWith('data:') || u.startsWith('blob:')) return false;
    return true;
  });
  check(outside.length === 0, scope, `unexpected third-party requests: ${outside.join(' | ')}`);
  return { errors: logs.consoleErrors.length + logs.pageErrors.length, failed: logs.failedRequests.length, bad: logs.badResponses.length, requests: logs.requests.length, thirdParty: outside.length };
}

async function layoutAudit(page, scope, opts = {}) {
  const checkReveal = opts.checkReveal !== false;
  const data = await page.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0.5 && r.height > 0.5 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.01; };
    const decorSel = '.ticker, .lens-stage, .qwen__bubbles, .hero__aurora, .hero__dots, .paper-band__watermark, .final__rings, .skip-link, .sr-only, .hero::before';
    const inDecor = (el) => el.closest('.ticker, .lens-stage, .qwen__bubbles, .hero__aurora, .hero__dots, .paper-band__watermark, .final__rings, .skip-link, .sr-only') || el.closest('[aria-hidden="true"]');
    const skipDecor = (el) => el.closest('.ticker, .lens-stage, .qwen__bubbles, .hero__aurora, .hero__dots, .paper-band__watermark, .final__rings, .skip-link, .sr-only');
    const overflowers = [];
    document.querySelectorAll('main *, footer *, header *').forEach((el) => {
      if (!visible(el) || skipDecor(el) || el.closest('[aria-hidden="true"]')) return;
      const r = el.getBoundingClientRect();
      if (r.right > cw + 1.5 || r.left < -1.5) overflowers.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), left: +r.left.toFixed(1), right: +r.right.toFixed(1) });
    });
    const clipped = [];
    document.querySelectorAll('h1, h2, h3, h4, p, li, dt, dd, a, button, summary').forEach((el) => {
      if (!visible(el) || inDecor(el)) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'inline') return;
      const txt = (el.innerText || '').trim();
      if (!txt) return;
      if (el.scrollWidth > el.clientWidth + 1.5) clipped.push({ tag: el.tagName, cls: String(el.className).slice(0, 50), sw: el.scrollWidth, cw: el.clientWidth, txt: txt.replace(/\s+/g, ' ').slice(0, 28) });
    });
    const vclipped = [];
    document.querySelectorAll('a.btn, .free-hook, button, summary, .model-poster__badge, .qwen__notice, .receipt__total, .receipt__foot, .final__title, .hero__title, .qwen__title, .ticker__control').forEach((el) => {
      if (!visible(el) || skipDecor(el) || el.closest('[aria-hidden="true"]')) return;
      const cs = getComputedStyle(el);
      if (cs.overflowY === 'visible' && cs.overflowX === 'visible') return;
      if (el.scrollHeight > el.clientHeight + 1.5) vclipped.push({ tag: el.tagName, cls: String(el.className).slice(0, 50), sh: el.scrollHeight, ch: el.clientHeight });
    });
    const rect = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top + window.scrollY, r: r.right, b: r.bottom + window.scrollY, w: r.width, h: r.height }; };
    const inter = (a, b) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1.5;
    const overlaps = [];
    if (inter(rect('.hero__copy'), rect('.hero__visual'))) overlaps.push('hero copy × lens visual');
    if (inter(rect('.hero__fineprint'), rect('.lens-stage'))) overlaps.push('hero fineprint × lens');
    if (inter(rect('.qwen__stage'), rect('.qwen__body'))) overlaps.push('qwen stage × qwen body');
    if (inter(rect('.final__title'), rect('.final__lead'))) overlaps.push('final title × final lead');
    if (inter(rect('.site-header'), rect('.free-hook'))) overlaps.push('header × free-hook');
    const small = [];
    document.querySelectorAll('a.btn, .free-hook, .copy-btn, .ticker__control, .text-link, .faq-item summary, .footer__nav a, .site-nav a').forEach((el) => {
      if (!visible(el)) return;
      const r = el.getBoundingClientRect();
      if (Math.min(r.width, r.height) < 43.5) small.push({ txt: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 22), w: Math.round(r.width), h: Math.round(r.height) });
    });
    const revealHidden = [...document.querySelectorAll('[data-reveal]')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99).length;
    return {
      innerWidth: window.innerWidth, clientWidth: cw, scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, pageHeight: document.documentElement.scrollHeight,
      overflowers: overflowers.slice(0, 12), clipped: clipped.slice(0, 12), vclipped: vclipped.slice(0, 12), overlaps, small: small.slice(0, 12), revealHidden,
    };
  });
  check(data.scrollWidth <= data.clientWidth + 0.5, scope, `horizontal overflow: scrollWidth ${data.scrollWidth} > clientWidth ${data.clientWidth}`);
  check(data.overflowers.length === 0, scope, `elements out of viewport: ${JSON.stringify(data.overflowers)}`);
  check(data.clipped.length === 0, scope, `text horizontally clipped: ${JSON.stringify(data.clipped)}`);
  check(data.vclipped.length === 0, scope, `content vertically clipped: ${JSON.stringify(data.vclipped)}`);
  check(data.overlaps.length === 0, scope, `unexpected overlaps: ${data.overlaps.join(', ')}`);
  check(data.small.length === 0, scope, `touch targets < 44px: ${JSON.stringify(data.small)}`);
  if (checkReveal) check(data.revealHidden === 0, scope, `${data.revealHidden} reveal elements still hidden after scroll`);
  return data;
}

// ---------------- contrast audit ----------------
const contrastCases = [
  ['.hero__eyebrow', '#07131a', 'eyebrow'], ['.hero__lead', '#07131a', 'hero lead'], ['.hero__fineprint', '#05090d', 'hero fineprint'],
  ['.hero__contact-label', '#07131a', 'contact label'], ['.free-hook__text strong', '#0d3036', 'free hook title'], ['.free-hook__text span', '#0d3036', 'free hook sub'],
  ['.switchboard__row--free .switchboard__key', '#0a1d23', 'free key'], ['.switchboard__row--paid .switchboard__key', '#1b1918', 'paid key'], ['.switchboard__row p', '#0a1a20', 'switchboard text'],
  ['.qwen__free', '#0b262c', 'qwen free title'], ['.qwen__tagline', '#0b262c', 'qwen tagline'], ['.qwen__eyebrow', '#0b262c', 'qwen eyebrow'], ['.qwen__lead', '#0b262c', 'qwen lead'],
  ['.qwen__notice p', '#082228', 'qwen notice'], ['.qwen__notice-label', '#082228', 'qwen notice label'], ['.qwen__paid-hint', '#0b262c', 'qwen paid hint'], ['.qwen .kicker', '#0b262c', 'qwen kicker'], ['.qwen .kicker__en', '#0b262c', 'qwen kicker en'], ['.qwen__name', '#0b262c', 'qwen name'],
  ['.model .kicker', '#05090d', 'model kicker'], ['.model .kicker__en', '#05090d', 'model kicker en'], ['.model .section-lead', '#05090d', 'model lead'], ['.model-poster__meta', '#05090d', 'poster meta'],
  ['.model-poster__badge', '#2a1d17', 'poster badge'], ['.model-poster__note', '#05090d', 'poster note'], ['.source-note', '#05090d', 'source note'], ['.note__idx', '#05090d', 'note idx'], ['.note > p:last-child', '#05090d', 'note body'], ['.note h4', '#05090d', 'note title'], ['.model-poster__name', '#05090d', 'poster name'],
  ['.start .kicker', '#05090d', 'start kicker'], ['.start .section-lead', '#05090d', 'start lead'], ['.start__callout p', '#231a16', 'callout'], ['.step__tag', '#05090d', 'step tag'], ['.step--accent .step__tag', '#05090d', 'accent step tag'], ['.step__title', '#05090d', 'step title'], ['.step__body > p:not(.step__tag):not(.step__mail)', '#05090d', 'step body'], ['.step__hint', '#05090d', 'step hint'], ['.step__mail', '#05090d', 'step mail'], ['.text-link', '#05090d', 'text link'],
  ['.kicker--ink', '#f1e8d9', 'paper kicker'], ['.kicker--ink .kicker__en', '#f1e8d9', 'paper kicker en'], ['.section-title--ink', '#f1e8d9', 'paper title'], ['.section-lead--ink', '#f1e8d9', 'paper lead'], ['.terms-list p', '#f1e8d9', 'terms text'], ['.terms-list__no', '#f1e8d9', 'terms no'], ['.inline-link--ink', '#f1e8d9', 'inline link ink'],
  ['.receipt__top', '#fffaf0', 'receipt top'], ['.receipt__title', '#fffaf0', 'receipt title'], ['.receipt__title span', '#fffaf0', 'receipt title en'], ['.receipt__rows dt', '#fffaf0', 'receipt dt'], ['.receipt__rows dd', '#fffaf0', 'receipt dd'], ['.receipt__rows dd span', '#fffaf0', 'receipt dd span'], ['.receipt__email', '#fffaf0', 'receipt email'], ['.receipt__total span', '#fffaf0', 'receipt total label'], ['.receipt__total strong', '#fffaf0', 'receipt total value'], ['.receipt__foot', '#fffaf0', 'receipt foot'], ['.receipt__stamp span', '#fffaf0', 'receipt stamp'], ['.receipt__stamp small', '#fffaf0', 'receipt stamp small'], ['.receipt-caption', '#f1e8d9', 'receipt caption'],
  ['.faq .kicker', '#05090d', 'faq kicker'], ['.faq .section-lead', '#05090d', 'faq lead'], ['.faq-item__no', '#05090d', 'faq no'], ['.faq-item__q', '#05090d', 'faq question'], ['.faq-item__a p', '#05090d', 'faq answer'], ['.faq .text-link', '#05090d', 'faq link'],
  ['.final .kicker', '#0a161d', 'final kicker'], ['.final .kicker__en', '#0a161d', 'final kicker en'], ['.final__title', '#0a161d', 'final title'], ['.final__serif', '#0a161d', 'final serif'], ['.final__latin', '#0a161d', 'final latin'], ['.final__lead', '#0a161d', 'final lead'], ['.final__contact-label', '#0a161d', 'final contact label'], ['.final__fine', '#0a161d', 'final fine'],
  ['.footer__tagline', '#05090d', 'footer tagline'], ['.footer__col h3', '#05090d', 'footer heading'], ['.footer__links', '#05090d', 'footer links'], ['.footer__disclaimer', '#05090d', 'footer disclaimer'], ['.footer__bottom', '#05090d', 'footer bottom'], ['.footer__nav a', '#05090d', 'footer nav'],
  ['.ticker__group', '#f1e8d9', 'ticker text'], ['.ticker__star', '#f1e8d9', 'ticker star'],
  ['.btn--primary', '#ff8a52', 'primary btn'], ['.btn--ghost', '#101920', 'ghost btn'], ['.btn--ink', '#191510', 'ink btn'], ['.btn--ice', '#9cefe6', 'ice btn'], ['.copy-btn', '#0d171d', 'copy btn'], ['.brand__word', '#07131a', 'brand'], ['.brand__api', '#07131a', 'brand api'], ['.site-nav a', '#07131a', 'nav link'], ['.inline-link', '#05090d', 'inline link'], ['.email-link', '#07131a', 'email link'], ['.hero__title', '#07131a', 'hero title'], ['.hero__serif', '#07131a', 'hero serif'], ['.hero__latin', '#07131a', 'hero latin'], ['.hero__stop', '#07131a', 'hero stop'],
];
function rgbToHex(rgb) { const m = rgb.match(/[\d.]+/g); if (!m) return null; return '#' + m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, '0')).join(''); }
function luminance(hex) { const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function contrast(a, b) { const la = luminance(a), lb = luminance(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }

async function contrastAudit(page) {
  const computed = {};
  for (const [sel] of contrastCases) {
    if (computed[sel]) continue;
    computed[sel] = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { color: cs.color, fontSize: parseFloat(cs.fontSize), fontWeight: parseInt(cs.fontWeight, 10) || 400, text: (el.innerText || '').trim().slice(0, 18) };
    }, sel);
  }
  const rows = [];
  for (const [sel, bg, label] of contrastCases) {
    const c = computed[sel];
    if (!c) { fail('contrast', `selector not found: ${sel}`); continue; }
    const fg = rgbToHex(c.color);
    const ratio = contrast(fg, bg);
    const large = c.fontSize >= 24 || (c.fontSize >= 18.66 && c.fontWeight >= 700);
    const min = large ? 3 : 4.5;
    const row = { sel, label, fg, bg, ratio: +ratio.toFixed(2), fontSize: +c.fontSize.toFixed(1), fontWeight: c.fontWeight, large, min, pass: ratio >= min };
    if (!row.pass) fail('contrast', `${label} ${fg} on ${bg} ratio ${row.ratio} < ${min}`);
    rows.push(row);
  }
  return rows;
}

const layoutScenarios = [
  { name: '1440', width: 1440, height: 900, isMobile: false, isDesktopMain: true },
  { name: '1024', width: 1024, height: 768, isMobile: false },
  { name: '768', width: 768, height: 1024, isMobile: false },
  { name: '390', width: 390, height: 844, isMobile: true },
  { name: '320', width: 320, height: 568, isMobile: true },
];

for (const s of layoutScenarios) {
  const scope = `layout-${s.name}`;
  const { context, page, logs, status } = await openPage({ width: s.width, height: s.height, isMobile: s.isMobile, permissions: s.name === '1440' || s.name === '390' });
  check(status === 200, scope, `document status ${status}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const before = await layoutAudit(page, scope + '-initial', { checkReveal: false });
  // hero screenshot before auto scroll (top of page)
  await shot(page, `${s.name}-hero`);
  await autoScroll(page);
  const after = await layoutAudit(page, scope);
  await fullShot(page, `${s.name}-full`, true);
  if (s.name === '1440') {
    for (const [id, name] of [['#qwen4', 'qwen'], ['#model', 'model'], ['#start', 'start'], ['#pricing', 'pricing'], ['#faq', 'faq'], ['.final', 'final'], ['.site-footer', 'footer']]) {
      await shot(page, `1440-${name}`, id);
    }
  }
  if (s.name === '390' || s.name === '320') {
    await shot(page, `${s.name}-qwen`, '#qwen4');
    await shot(page, `${s.name}-pricing`, '#pricing');
  }
  if (s.name === '768') await shot(page, '768-qwen', '#qwen4');
  const net = networkCheck(scope, logs);
  results.scenarios[s.name] = { width: s.width, height: s.height, initial: before, after, network: net, consoleWarnings: logs.consoleWarnings, status };
  if (s.isDesktopMain) {
    // ---- fonts actually used ----
    try {
      const client = await context.newCDPSession(page);
      await client.send('DOM.enable'); await client.send('CSS.enable');
      const { root: docRoot } = await client.send('DOM.getDocument');
      const fontMap = {};
      for (const sel of ['.hero__title', '.hero__serif', '.qwen__name', '.qwen__free', '.hero__lead', '.model-poster__name', '.model-poster__v4', '.receipt__email', '.receipt__rows dt', '.ticker__group', '.btn--primary', '.final__serif']) {
        const { nodeId } = await client.send('DOM.querySelector', { nodeId: docRoot.nodeId, selector: sel });
        if (!nodeId) continue;
        const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId });
        fontMap[sel] = fonts.map((f) => `${f.familyName}${f.isCustomFont ? ' [webfont]' : ''} ×${f.glyphCount}`);
      }
      results.fonts = fontMap;
    } catch (e) { results.fontsError = String(e); }

    // ---- contrast ----
    const rows = await contrastAudit(page);
    results.contrast = { total: rows.length, min: Math.min(...rows.map((r) => r.ratio)), failures: rows.filter((r) => !r.pass), rows };

    // ---- links / content structure ----
    const links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => ({ text: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 44), href: a.getAttribute('href') || '', target: a.getAttribute('target') || '', rel: a.getAttribute('rel') || '' })));
    const registerLinks = links.filter((l) => l.href === 'https://api.chataipro.ccwu.cc/register');
    check(registerLinks.length >= 6, 'links', `register links ${registerLinks.length}`);
    check(registerLinks.every((l) => l.target === '_blank' && l.rel.includes('noopener')), 'links', 'register link missing target/rel');
    const mailtos = links.filter((l) => l.href.startsWith('mailto:'));
    let prefilled = 0;
    for (const l of mailtos) {
      const u = new URL(l.href);
      if (u.pathname.toLowerCase() !== 'uppercrusteve@gmail.com') fail('links', `mailto address ${u.pathname}`);
      if (u.searchParams.has('subject') || u.searchParams.has('body')) {
        prefilled++;
        const sub = u.searchParams.get('subject') || '', body = u.searchParams.get('body') || '';
        if (!sub.includes('注册邮箱')) fail('links', 'mailto subject missing 注册邮箱');
        for (const k of ['注册邮箱', '价格', '额度', '开通']) if (!body.includes(k)) fail('links', `mailto body missing ${k}`);
      }
    }
    check(prefilled >= 4, 'links', `prefilled mailto count ${prefilled}`);
    results.copy = { registerLinks: registerLinks.length, mailtoLinks: mailtos.length, prefilledMailto: prefilled, titles: (await page.title()), h1Count: await page.locator('h1').count(), faqCount: await page.locator('.faq-item').count(), copyButtons: await page.locator('[data-copy]').count() };

    // ---- copy button + clipboard ----
    const copyButtons = page.locator('[data-copy]');
    for (let i = 0; i < await copyButtons.count(); i++) {
      const btn = copyButtons.nth(i);
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await page.waitForTimeout(200);
      const state = await btn.getAttribute('data-state');
      check(state === 'copied', 'copy', `copy button #${i + 1} state=${state}`);
      const groupStatus = await btn.evaluate((el) => { const g = el.closest('[data-copy-group]'); return g ? (g.querySelector('[data-copy-status]')?.textContent || '') : ''; });
      check(groupStatus.includes('邮箱已复制'), 'copy', `copy button #${i + 1} status="${groupStatus}"`);
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR:' + e.message));
      check(clip === 'uppercrusteve@gmail.com', 'copy', `clipboard content="${clip}"`);
      const label = await btn.locator('[data-copy-text]').textContent();
      results.scenarios[s.name][`copy_${i + 1}`] = { state, groupStatus, clipboard: clip, label };
    }
    await page.waitForTimeout(2600);
    const resetLabel = await copyButtons.first().locator('[data-copy-text]').textContent();
    check(resetLabel === '复制', 'copy', `copy label did not reset: ${resetLabel}`);
    results.scenarios[s.name].copyResetLabel = resetLabel;

    // ---- ticker toggle ----
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    const tickerBefore = await page.evaluate(() => getComputedStyle(document.querySelector('.ticker__track')).animationPlayState);
    check(tickerBefore === 'running', 'ticker', `animationPlayState before=${tickerBefore}`);
    await page.locator('[data-ticker-toggle]').click();
    await page.waitForTimeout(200);
    const tickerPaused = await page.evaluate(() => ({ state: getComputedStyle(document.querySelector('.ticker__track')).animationPlayState, pressed: document.querySelector('[data-ticker-toggle]').getAttribute('aria-pressed'), label: document.querySelector('[data-ticker-toggle]').getAttribute('aria-label'), cls: document.querySelector('.ticker').className }));
    check(tickerPaused.state === 'paused' && tickerPaused.pressed === 'true' && tickerPaused.label === '继续要点滚动', 'ticker', `pause failed: ${JSON.stringify(tickerPaused)}`);
    await page.locator('[data-ticker-toggle]').click();
    await page.waitForTimeout(200);
    const tickerResumed = await page.evaluate(() => ({ state: getComputedStyle(document.querySelector('.ticker__track')).animationPlayState, pressed: document.querySelector('[data-ticker-toggle]').getAttribute('aria-pressed'), label: document.querySelector('[data-ticker-toggle]').getAttribute('aria-label') }));
    check(tickerResumed.state === 'running' && tickerResumed.pressed === 'false' && tickerResumed.label === '暂停要点滚动', 'ticker', `resume failed: ${JSON.stringify(tickerResumed)}`);
    results.scenarios[s.name].ticker = { before: tickerBefore, paused: tickerPaused, resumed: tickerResumed };

    // ---- lens pointer parallax ----
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(450);
    await page.locator('[data-lens]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    const lensBox = await page.locator('[data-lens]').boundingBox();
    await page.mouse.move(lensBox.x + lensBox.width * 0.3, lensBox.y + lensBox.height * 0.3);
    await page.waitForTimeout(320);
    const lensA = await page.evaluate(() => ({ px: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--px').trim(), py: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--py').trim(), transform: getComputedStyle(document.querySelector('.lens-rig')).transform, sx: getComputedStyle(document.querySelector('.hero')).getPropertyValue('--sx').trim() }));
    await page.mouse.move(lensBox.x + lensBox.width * 0.78, lensBox.y + lensBox.height * 0.74);
    await page.waitForTimeout(320);
    const lensB = await page.evaluate(() => ({ px: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--px').trim(), py: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--py').trim(), transform: getComputedStyle(document.querySelector('.lens-rig')).transform }));
    await page.mouse.move(8, 8);
    await page.waitForTimeout(400);
    const lensReset = await page.evaluate(() => ({ px: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--px').trim(), py: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--py').trim(), transform: getComputedStyle(document.querySelector('.lens-rig')).transform }));
    check(parseFloat(lensA.px) < 0 && parseFloat(lensB.px) > 0 && lensA.transform !== lensB.transform && lensB.transform !== 'none', 'lens', `pointer parallax not active: ${JSON.stringify({ lensA, lensB })}`);
    check(parseFloat(lensReset.px) === 0 && parseFloat(lensReset.py) === 0, 'lens', `pointer reset failed: ${JSON.stringify(lensReset)}`);
    results.scenarios[s.name].lens = { lensA, lensB, lensReset };

    // ---- FAQ accordion click + keyboard ----
    const faqItems = page.locator('.faq-item');
    const initialOpen = await faqItems.evaluateAll((els) => els.map((e) => e.open));
    check(initialOpen[0] === true && initialOpen.slice(1).every((v) => v === false), 'faq', `initial open state unexpected: ${initialOpen}`);
    const q2 = faqItems.nth(1).locator('summary');
    await q2.scrollIntoViewIfNeeded();
    await q2.click();
    await page.waitForTimeout(200);
    const afterClick = await faqItems.evaluateAll((els) => els.map((e) => e.open));
    check(afterClick[1] === true && afterClick[0] === false, 'faq', `accordion click state: ${afterClick}`);
    const q3 = faqItems.nth(2).locator('summary');
    await q3.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const afterKey = await faqItems.evaluateAll((els) => els.map((e) => e.open));
    check(afterKey[2] === true && afterKey[1] === false, 'faq', `accordion keyboard state: ${afterKey}`);
    const focusRing = await q3.evaluate((el) => { const cs = getComputedStyle(el); return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor }; });
    check(focusRing.style !== 'none' && parseFloat(focusRing.width) >= 2, 'a11y-focus', `summary focus ring missing: ${JSON.stringify(focusRing)}`);
    results.scenarios[s.name].faq = { initialOpen, afterClick, afterKey, focusRing };
    await shot(page, '1440-faq-open-q3', '#faq');
    // restore first item open
    await faqItems.nth(0).locator('summary').click();
    await page.waitForTimeout(150);

    // ---- anchor navigation ----
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.locator('.site-nav a[href="#pricing"]').click();
    await page.waitForTimeout(1400);
    const navState = await page.evaluate(() => ({ hash: location.hash, y: Math.round(window.scrollY), top: Math.round(document.querySelector('#pricing').getBoundingClientRect().top) }));
    check(navState.hash === '#pricing' && navState.y > 1000 && Math.abs(navState.top - 92) < 20, 'anchors', `anchor scroll unexpected: ${JSON.stringify(navState)}`);
    results.scenarios[s.name].anchorNav = navState;
    await page.close();
    await context.close();
    continue;
  }

  // Mobile 390: touch toggle + copy check
  if (s.name === '390') {
    const btn = page.locator('[data-copy]').first();
    await btn.scrollIntoViewIfNeeded();
    await btn.tap();
    await page.waitForTimeout(250);
    const state = await btn.getAttribute('data-state');
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR:' + e.message));
    check(state === 'copied' && clip === 'uppercrusteve@gmail.com', 'mobile-390', `tap copy state=${state} clip=${clip}`);
    results.scenarios[s.name].tapCopy = { state, clip };
    const q2 = page.locator('.faq-item').nth(1).locator('summary');
    await q2.scrollIntoViewIfNeeded();
    await q2.tap();
    await page.waitForTimeout(250);
    const opened = await page.locator('.faq-item').nth(1).evaluate((el) => el.open);
    check(opened === true, 'mobile-390', 'FAQ tap did not open');
    results.scenarios[s.name].faqTap = opened;
  }
  await page.close();
  await context.close();
}

// ---------------- reduced motion ----------------
{
  const scope = 'reduced-motion';
  const { context, page, logs, status } = await openPage({ width: 1280, height: 800, reducedMotion: 'reduce' });
  check(status === 200, scope, `status ${status}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  const rm = await page.evaluate(() => {
    const cs = (s) => getComputedStyle(document.querySelector(s));
    return {
      matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
      orbit: cs('.lens-orbit').animationName, float: cs('.lens-float').animationName, blob: cs('.lens__blob--a').animationName,
      ticker: cs('.ticker__track').animationName, trackTransform: cs('.ticker__track').transform,
      controlDisplay: cs('.ticker__control').display,
      dupDisplay: cs('.ticker__group[aria-hidden="true"]').display,
      groupWrap: cs('.ticker__group').flexWrap, groupWhiteSpace: cs('.ticker__group').whiteSpace,
      lensTransform: cs('.lens-rig').transform,
      hiddenReveal: [...document.querySelectorAll('[data-reveal]')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99).length,
      heroHidden: [...document.querySelectorAll('.hero__copy > *, .hero__visual')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99).length,
      scrollBehavior: cs('html').scrollBehavior,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    };
  });
  check(rm.matches, scope, 'prefers-reduced-motion not applied');
  check(rm.orbit === 'none' && rm.float === 'none' && rm.blob === 'none', scope, `decorative animations still running: ${JSON.stringify(rm)}`);
  check(rm.ticker === 'none' && rm.trackTransform === 'none' && rm.controlDisplay === 'none' && rm.dupDisplay === 'none' && rm.groupWrap === 'wrap', scope, `ticker not static: ${JSON.stringify(rm)}`);
  check(rm.lensTransform === 'none', scope, 'lens transform not disabled');
  check(rm.hiddenReveal === 0 && rm.heroHidden === 0, scope, 'content hidden under reduced motion');
  check(rm.scrollBehavior === 'auto', scope, `scroll-behavior=${rm.scrollBehavior}`);
  check(rm.sw <= rm.cw + 0.5, scope, `overflow ${rm.sw}/${rm.cw}`);
  const box = await page.locator('[data-lens]').boundingBox();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.75);
  await page.waitForTimeout(350);
  const afterMove = await page.evaluate(() => ({ px: getComputedStyle(document.querySelector('[data-lens]')).getPropertyValue('--px').trim(), transform: getComputedStyle(document.querySelector('.lens-rig')).transform }));
  check(parseFloat(afterMove.px) === 0 && afterMove.transform === 'none', scope, `lens still moves under reduced motion: ${JSON.stringify(afterMove)}`);
  // ticker should remain fully readable & inside viewport
  const tickerBounds = await page.evaluate(() => { const t = document.querySelector('.ticker'); const r = t.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height), text: t.querySelector('.ticker__group').innerText.replace(/\s+/g, ' ').slice(0, 80) }; });
  check(tickerBounds.left >= -1 && tickerBounds.right <= 1281, scope, `static ticker out of viewport: ${JSON.stringify(tickerBounds)}`);
  const net = networkCheck(scope, logs);
  results.scenarios.reducedMotion = { ...rm, afterMove, tickerBounds, network: net };
  await autoScroll(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await shot(page, '1280-reduced-motion-hero');
  await fullShot(page, '1280-reduced-motion-full', true);
  await page.close(); await context.close();
}

// ---------------- no-JS ----------------
{
  const scope = 'no-js';
  const { context, page, logs, status } = await openPage({ width: 1440, height: 900, javaScriptEnabled: false });
  check(status === 200, scope, `status ${status}`);
  await page.waitForTimeout(1200);
  const nojs = await page.evaluate(() => ({
    hasJsClass: document.documentElement.classList.contains('js'),
    hiddenReveal: [...document.querySelectorAll('[data-reveal]')].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.99).length,
    scrollHeight: document.documentElement.scrollHeight,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    firstFaqOpen: document.querySelector('.faq-item').open,
    q1AnswerVisible: (() => { const a = document.querySelector('.faq-item__a'); const r = a.getBoundingClientRect(); return r.height > 20; })(),
    registerCount: document.querySelectorAll('a[href="https://api.chataipro.ccwu.cc/register"]').length,
  }));
  check(!nojs.hasJsClass, scope, 'js class present without JS');
  check(nojs.hiddenReveal === 0, scope, `${nojs.hiddenReveal} hidden reveal elements without JS`);
  check(nojs.scrollHeight > 6000, scope, `content height ${nojs.scrollHeight}`);
  check(nojs.sw <= nojs.cw + 0.5, scope, `overflow ${nojs.sw}/${nojs.cw}`);
  check(nojs.firstFaqOpen === true && nojs.q1AnswerVisible === true, scope, 'FAQ answer not visible without JS');
  check(nojs.registerCount === 7, scope, `register links=${nojs.registerCount}`);
  await page.locator('.faq-item').nth(1).locator('summary').click();
  await page.waitForTimeout(150);
  const secondOpen = await page.locator('.faq-item').nth(1).evaluate((el) => el.open);
  check(secondOpen === true, scope, 'native details toggle failed without JS');
  results.scenarios.noJs = { ...nojs, secondOpen };
  const net = networkCheck(scope, logs);
  results.scenarios.noJs.network = net;
  await page.screenshot({ path: path.join(shotsDir, `${mode}-1440-nojs-hero.png`) });
  shots.push(path.relative(root, path.join(shotsDir, `${mode}-1440-nojs-hero.png`)).replaceAll('\\', '/'));
  await page.screenshot({ path: path.join(shotsDir, `${mode}-1440-nojs-full.png`), fullPage: true });
  shots.push(path.relative(root, path.join(shotsDir, `${mode}-1440-nojs-full.png`)).replaceAll('\\', '/'));
  await page.close(); await context.close();
}

await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));

results.finishedAt = new Date().toISOString();
results.shots = shots;
results.failures = failures;
results.summary = {
  scenarios: Object.keys(results.scenarios),
  shots: shots.length,
  contrastCases: results.contrast.total || 0,
  minContrast: results.contrast.min || null,
  failures: failures.length,
};
const outFile = path.join(root, 'qa', `last-${mode}.json`);
await writeFile(outFile, JSON.stringify(results, null, 2), 'utf8');

console.log(`== QA (${mode}) ${baseUrl} ==`);
for (const [k, v] of Object.entries(results.scenarios)) {
  if (k === 'reducedMotion' || k === 'noJs') { console.log(`· ${k}: checked`); continue; }
  console.log(`· ${k}: ${v.width}x${v.height} scrollWidth=${v.after.scrollWidth}/${v.after.clientWidth} height=${v.after.pageHeight} overflowers=${v.after.overflowers.length} clipped=${v.after.clipped.length} vclipped=${v.after.vclipped.length} overlaps=${v.after.overlaps.length} small=${v.after.small.length} hiddenReveal=${v.after.revealHidden} consoleErrors=${v.network.errors} failed=${v.network.failed} thirdParty=${v.network.thirdParty}`);
}
console.log(`· contrast: ${results.contrast.total || 0} key text pairs, min ratio ${results.contrast.min || 'n/a'}, failures ${(results.contrast.failures || []).length}`);
console.log(`· fonts: ${JSON.stringify(results.fonts)}`);
console.log(`· copy/link facts: ${JSON.stringify(results.copy)}`);
console.log(`· screenshots: ${shots.length} → qa/shots/ (${mode}-*)`);
console.log(`· json: qa/last-${mode}.json`);
if (failures.length) {
  console.error(`\nFAIL (${failures.length})`);
  failures.forEach((f) => console.error('  ✗ ' + f));
  process.exit(1);
}
console.log(`\nPASS — 0 failures.`);
