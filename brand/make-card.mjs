// The link preview card (og.png, 1200x630): what a chat app or social site shows when someone shares the link.
// The mark, the name, one line on what it does, and a palette from one of the sample photos (the sunset), in the
// page's own font (Inter, from Cambric). Run: npm run card   (drawn by headless Chrome, like the icons)
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const root = new URL('..', import.meta.url).pathname;
const font = (f) => readFileSync(root + 'vendor/cambric/fonts/' + f).toString('base64');
const mark = readFileSync(root + 'favicon.svg', 'utf8');
// The sunset sample's six colours, as the page gives them.
const SWATCHES = ['#a7461d', '#c7692e', '#ee5826', '#f28137', '#f69d45', '#fcbb4e'];

const html = `<style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${font('Inter-Regular.woff2')}); }
@font-face { font-family: Inter; font-weight: 700; src: url(data:font/woff2;base64,${font('Inter-Bold.woff2')}); }
body { margin: 0; width: 1200px; height: 630px; background: #000; color: #fff; font-family: Inter, sans-serif; box-sizing: border-box;
  padding: 72px 80px; display: flex; flex-direction: column; justify-content: space-between; }
.top { display: flex; align-items: center; gap: 32px; }
.top img { width: 128px; height: 128px; image-rendering: pixelated; }
h1 { font-size: 72px; font-weight: 700; margin: 0; }
p { font-size: 34px; line-height: 1.4; margin: 0; color: #c6c6c6; }
.row { display: flex; height: 120px; }
.row i { flex: 1; }
</style>
<div class="top"><img src="data:image/svg+xml,${encodeURIComponent(mark)}"><h1>Photo Palette</h1></div>
<p>Turn a photo into colours you can design with: hex, OKLCH, contrast checks and UI ramps. Free, and your photo never leaves your device.</p>
<div class="row">${SWATCHES.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: root + 'og.png' });
await browser.close();
console.log('wrote og.png');
