// Build the static raster assets (OG card + PNG icons) from local sources.
// Usage: node scripts/build-assets.mjs
// Needs playwright-core + a local Chrome/Chromium. Paths can be overridden with
// PLAYWRIGHT_CORE (file URL or package specifier) and CHROME_PATH.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const imgDir = path.join(root, 'assets', 'img');
const pwSpec = process.env.PLAYWRIGHT_CORE || 'file:///E:/codingspace/.tmp/node_modules/playwright-core/index.mjs';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const { chromium } = await import(pwSpec);

const browser = await chromium.launch({ executablePath: chromePath, headless: true });

// ---- OG card 1200x630 ----
const ogPage = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await ogPage.goto(pathToFileURL(path.join(here, 'og-card.html')).href, { waitUntil: 'load' });
await ogPage.evaluate(() => document.fonts.ready);
await ogPage.waitForTimeout(300);
const layout = await ogPage.evaluate(() => {
  const box = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom), right: Math.round(r.right) };
  };
  const overlap = (a, b) => a && b && a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
  const copy = box('.copy');
  const lens = box('.lens-area');
  const scope = box('.scope');
  const url = box('.url');
  const paid = box('.paid');
  return {
    copy, lens, scope, url, paid,
    copyLensOverlap: overlap(copy, lens),
    copyScopeOverlap: overlap(copy, scope),
    scopeUrlOverlap: overlap(scope, url),
    doc: { sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight },
  };
});
console.log('OG layout:', JSON.stringify(layout));
await ogPage.screenshot({ path: path.join(imgDir, 'og.png'), type: 'png' });
await ogPage.close();

// ---- icons ----
const favSvg = readFileSync(path.join(imgDir, 'favicon.svg'), 'utf8');
async function renderIcon(size, file, square = false) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const svg = square ? favSvg.replace('rx="17"', 'rx="0"') : favSvg;
  await page.setContent(`<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style></head><body>${svg}</body></html>`);
  await page.screenshot({ path: path.join(imgDir, file), omitBackground: !square, type: 'png' });
  await page.close();
}
await renderIcon(32, 'favicon-32.png');
await renderIcon(180, 'apple-touch-icon.png', true);
await renderIcon(192, 'icon-192.png');
await renderIcon(512, 'icon-512.png');
await renderIcon(48, '_favicon-48.png');

await browser.close();
console.log('assets built in', imgDir);
