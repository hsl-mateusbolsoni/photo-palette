// The photo never leaves the device. Loads the real page in headless Chrome,
// gives it a test image, waits for the palette, and fails on any request that
// isn't one of the page's own files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { fixtureBmp } from './fixture.js';
import { SAMPLES } from '../src/samples.js';

// SITE_ROOT=dist runs the same check against the folder that gets uploaded (npm run site).
const root = fileURLToPath(new URL(process.env.SITE_ROOT ? `../${process.env.SITE_ROOT}/` : '..', import.meta.url));
const OWN_FILES = new Set(['/', '/index.html', '/src/app.js', '/src/color.js', '/src/ramps.js', '/src/tokens.js', '/src/samples.js', '/src/styles.css',
  // The colour engine (palette-engine), copied into this repo and served from the same place.
  '/vendor/palette-engine/src/color.js', '/vendor/palette-engine/src/photo.js', '/vendor/palette-engine/src/ramps.js',
  // The Cambric design system, copied into this repo and served from the same place: its tokens with no hue, the
  // parts bundle, three part scripts, Inter and the icons.
  '/vendor/cambric-tokens.css', '/vendor/cambric-parts.css', '/vendor/cambric/js/upload.js', '/vendor/cambric/js/palette.js',
  '/vendor/cambric/js/stepper.js', '/vendor/cambric/fonts/Inter-Regular.woff2', '/vendor/cambric/fonts/Inter-Bold.woff2', '/vendor/cambric/icons.svg',
  // The mark and icons (brand/make-mark.mjs).
  '/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png',
  // Sample photos saved with the page (samples/CREDITS.md).
  ...SAMPLES.map((s) => s.name).flatMap((n) => [`/samples/${n}.jpg`, `/samples/${n}-thumb.jpg`])]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve() {
  const server = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    try {
      const file = join(root, normalize(path === '/' ? '/index.html' : path));
      if (!file.startsWith(root)) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

test('the page sends nothing anywhere while making a palette', async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    const requests = [];
    page.on('request', (r) => requests.push(r.url()));
    page.on('websocket', (w) => requests.push(w.url()));

    await page.goto(origin + '/');
    // The page opens on the picker alone: no swatches, and no full-size photo fetched, until one is chosen.
    await page.waitForLoadState('networkidle');
    assert.equal(await page.isVisible('#result'), false, 'swatches shown before a photo was chosen');
    assert.equal(requests.some((u) => /samples\/[a-z-]+(?<!-thumb)\.jpg$/.test(u)), false, 'a full-size sample loaded on its own');
    assert.equal(await page.locator('[data-sample]').count(), 6, 'samples not offered');

    // Choosing a sample shows its palette and credits the photographer; another sample changes it.
    await page.click('[data-sample] >> nth=0');
    await page.waitForSelector('body[data-ready="true"]', { timeout: 10000 });
    assert.equal(await page.locator('#palette li').count(), 6, 'no palette from the chosen sample');
    assert.equal(await page.isChecked('[data-sample] >> nth=0'), true);
    assert.equal(await page.isVisible('#credit'), true, 'sample photographer not credited');
    const firstHex = await page.textContent('#palette li .cb-colour-value');
    assert.equal(await page.isVisible('#status'), false, 'loading shown after the palette was ready');
    // A slow photo shows the loading bar and its stage until the palette is ready.
    const third = await page.getAttribute('[data-sample] >> nth=2', 'data-sample');
    await page.route(`**/${third}`, async (route) => { await new Promise((ok) => setTimeout(ok, 800)); await route.continue(); });
    await page.click('[data-sample] >> nth=2');
    await page.waitForSelector('#status:not([hidden])', { timeout: 2000 });
    assert.match(await page.textContent('#status'), /Loading the photo\s*1 of 2/);
    await page.waitForFunction((hex) => document.querySelector('#palette li .cb-colour-value').textContent !== hex, firstHex);
    assert.equal(await page.isVisible('#status'), false, 'loading still shown after the palette was ready');
    assert.equal(await page.isChecked('[data-sample] >> nth=2'), true);

    await page.setInputFiles('#file', { name: 'test.bmp', mimeType: 'image/bmp', buffer: fixtureBmp() });
    await page.waitForSelector('body[data-ready="true"]', { timeout: 10000 });
    await page.waitForFunction(() => document.getElementById('credit').hidden); // own photo: no credit
    await page.waitForSelector('.samples', { state: 'hidden', timeout: 2000 }); // samples go once their own photo is in
    await page.fill('#count', '4'); // re-run with another count
    await page.waitForTimeout(300);
    // The stepper's plus and minus change the count by one and re-run it.
    await page.click('[data-step="1"]');
    await page.waitForFunction(() => document.querySelectorAll('#palette li').length === 5);
    assert.equal(await page.inputValue('#count'), '5', 'plus did not add a colour');
    await page.click('[data-step="-1"]');
    await page.waitForFunction(() => document.querySelectorAll('#palette li').length === 4);

    // First view: swatches only. Contrast and ramps wait until they're opened.
    const swatches = await page.locator('#palette li').count();
    console.log(`requests: ${requests.join(' ')}`);
    assert.equal(swatches, 4, 'palette did not render');
    assert.equal(await page.locator('#grid td').count(), 0, 'contrast grid shown before it was asked for');
    assert.equal(await page.locator('#ramps td').count(), 0, 'ramps built before they were asked for');

    await page.click('#contrast > summary');
    await page.waitForSelector('#grid td[data-level]');
    const cells = await page.locator('#grid td[data-level]').count();
    console.log(`palette: ${swatches} colours, contrast grid: ${cells} pairs`);
    assert.equal(cells, 6, 'contrast grid should show each of the 6 pairs of 4 colours once');

    await page.click('#ui > summary');
    await page.waitForSelector('#ramps td');
    const rampRows = await page.locator('#ramps tr').count();
    console.log(`ramps: ${rampRows - 1} rows, requests: ${requests.length}`);
    assert.ok(rampRows >= 3, 'UI ramps did not render');

    // Each export saves a local file, not a request, and holds the right tokens.
    for (const [what, check] of [['palette', (j) => j.color.palette['1']], ['ramps', (j) => j.color.primary['500']]]) {
      const [saved] = await Promise.all([page.waitForEvent('download'), page.click(`[data-download="${what}"]`)]);
      assert.equal(saved.suggestedFilename(), `${what}.tokens.json`);
      const json = JSON.parse(await readFile(await saved.path(), 'utf8'));
      assert.match(check(json)?.$value?.hex ?? '', /^#[0-9a-f]{6}$/, `${what} export is missing its first token`);
    }

    // A count out of range is snapped to what was used once the field is left.
    await page.fill('#count', '20');
    await page.locator('#count').blur();
    assert.equal(await page.inputValue('#count'), '10', 'count field should show the 10 colours actually used');

    // Dropping a photo well away from the choose button still loads it, and the page stays put.
    const before = await page.getAttribute('#photo', 'src');
    const bytes = [...fixtureBmp()];
    await page.evaluate((bytes) => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array(bytes)], 'dropped.bmp', { type: 'image/bmp' }));
      const target = document.querySelector('#ui');
      for (const type of ['dragenter', 'dragover', 'drop']) {
        target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt }));
      }
    }, bytes);
    await page.waitForFunction((before) => document.getElementById('photo').src !== before, before, { timeout: 5000 });
    assert.equal(page.url(), origin + '/', 'a drop away from the button navigated away from the page');
    assert.equal(await page.locator('.cb-upload-drop.cb-is-over').count(), 0, 'drop outline left on');

    const foreign = requests.filter((u) => {
      if (u.startsWith('blob:') || u.startsWith('data:')) return false; // the photo, read locally
      const url = new URL(u);
      return url.origin !== origin || !OWN_FILES.has(url.pathname);
    });
    assert.deepEqual(foreign, [], `unexpected requests: ${foreign.join(', ')}`);
  } finally {
    await browser.close();
    server.close();
  }
});

test('the page forbids network requests in its Content-Security-Policy', async () => {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] ?? '';
  assert.match(csp, /connect-src 'none'/, `CSP is: "${csp}"`);
  assert.match(csp, /form-action 'none'/, `CSP is: "${csp}"`);
});

test('flat images, the count limits, copying a ramp step and a failed sample', async () => {
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
    await page.goto(origin + '/');
    // A sample that can't be fetched is the connection's fault, not the photo's.
    await page.route('**/samples/*.jpg', (r) => (r.request().url().includes('-thumb') ? r.continue() : r.fulfill({ status: 404 })));
    await page.click('[data-sample] >> nth=0');
    await page.waitForSelector('#error:not([hidden])');
    assert.match(await page.textContent('#error-text'), /sample didn’t load/);
    await page.unroute('**/samples/*.jpg');

    // A two-colour graphic: two swatches, each hex once, and the count says why there are fewer.
    await page.evaluate(async () => {
      const c = new OffscreenCanvas(200, 100), x = c.getContext('2d');
      x.fillStyle = '#c0392b'; x.fillRect(0, 0, 100, 100); x.fillStyle = '#2980b9'; x.fillRect(100, 0, 100, 100);
      const dt = new DataTransfer();
      dt.items.add(new File([await c.convertToBlob()], 'flat.png', { type: 'image/png' }));
      document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
    });
    await page.waitForSelector('body[data-ready="true"]');
    const hexes = await page.locator('#palette li .cb-colour-value').allTextContents();
    assert.deepEqual([...hexes].sort(), ['#2980b9', '#c0392b'], `flat image gave ${hexes}`);
    assert.equal(await page.textContent('#count-help'), 'This image has 2 colours.');
    assert.equal(await page.isDisabled('[data-step="1"]'), true, 'plus offered more colours than the image has');
    assert.equal(await page.textContent('.cb-upload-file'), 'Opened flat.png');

    // A real photo at 10 colours: plus stops at 10, and the tiles sit in equal rows (no stretched last tile).
    await page.setInputFiles('#file', { name: 'test.bmp', mimeType: 'image/bmp', buffer: fixtureBmp() });
    await page.waitForFunction(() => document.getElementById('count-help').textContent === '3 to 10.');
    for (const n of [4, 5, 7, 10]) {
      await page.fill('#count', String(n));
      await page.waitForFunction((n) => document.querySelectorAll('#palette li').length === n, n);
      const widths = await page.$$eval('#palette li', (li) => li.map((l) => Math.round(l.getBoundingClientRect().width)));
      assert.equal(new Set(widths).size, 1, `${n} colours: tiles of different widths ${widths}`);
    }
    assert.equal(await page.getAttribute('[data-step="1"]', 'aria-disabled'), 'true', 'plus still enabled at 10');
    await page.fill('#count', '3');
    await page.waitForFunction(() => document.querySelector('[data-step="-1"]').getAttribute('aria-disabled') === 'true');

    // On a phone the ramps table scrolls sideways and its row names stay at the visible edge (Cambric's sticky column).
    await page.click('#ui > summary');
    await page.waitForSelector('#ramps td');
    const stuck = await page.evaluate(() => {
      const wrap = document.querySelector('#ui .cb-table-wrap');
      wrap.scrollLeft = 300;
      const name = document.querySelector('#ramps th[scope="row"]').getBoundingClientRect().left;
      return { scrolled: wrap.scrollLeft > 0, offset: Math.round(name - wrap.getBoundingClientRect().left) };
    });
    assert.ok(stuck.scrolled, 'the ramps table should scroll sideways at 375 px');
    assert.equal(stuck.offset, 0, 'the ramp names should stay at the visible edge of the table');

    // A ramp step copies its hex, the same as a swatch.
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    const step = page.locator('#ramps td button').first();
    const hex = await step.locator('.cb-colour-value').textContent();
    await step.click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), hex);
    assert.equal(await step.locator('.cb-colour-pass').textContent(), 'Copied');
  } finally {
    await browser.close();
    server.close();
  }
});
