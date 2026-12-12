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

const root = fileURLToPath(new URL('..', import.meta.url));
const OWN_FILES = new Set(['/', '/index.html', '/src/app.js', '/src/color.js', '/src/ramps.js', '/src/tokens.js', '/src/styles.css',
  // The DOS design system, copied into this repo and served from the same place.
  '/vendor/dos/tokens.css', '/vendor/dos/components.css', '/vendor/dos/fonts/Hashdot.woff2', '/vendor/dos/fonts/Hashdot-Bold.woff2']);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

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
    await page.setInputFiles('#file', { name: 'test.bmp', mimeType: 'image/bmp', buffer: fixtureBmp() });
    await page.waitForSelector('body[data-ready="true"]', { timeout: 10000 });
    await page.fill('#count', '4'); // re-run with another count
    await page.waitForTimeout(300);

    const swatches = await page.locator('#palette li').count();
    const cells = await page.locator('#grid td[data-level]').count();
    console.log(`requests: ${requests.join(' ')}`);
    console.log(`palette: ${swatches} colours, contrast grid: ${cells} pairs, requests: ${requests.length}`);
    assert.equal(swatches, 4, 'palette did not render');
    assert.equal(cells, 12, 'contrast grid did not render');

    await page.check('input[name="mode"][value="ui"]');
    await page.waitForSelector('#ramps td');
    const rampRows = await page.locator('#ramps tr').count();
    console.log(`ramps: ${rampRows - 1} rows`);
    assert.ok(rampRows >= 3, 'UI ramps did not render');

    // The export shows the UI tokens, and saving it makes a local file, not a request.
    const json = JSON.parse(await page.locator('#export-json').textContent());
    assert.ok(json.color.primary['500'].$value.hex, 'UI export is missing color.primary.500');
    assert.match(await page.locator('#export-css').textContent(), /--color-primary-500: #[0-9a-f]{6};/);
    const [saved] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-download="export-json"]'),
    ]);
    assert.equal(saved.suggestedFilename(), 'palette-ui.tokens.json');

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
