// The Photo Palette mark: a picture above, the swatches it gives below, on a 16x16 pixel grid in neutral greys.
// This file is the source; it writes favicon.svg, favicon-32.png and apple-touch-icon.png at the repo root.
// Run: npm run mark   (the PNGs are drawn by headless Chrome, so it needs Google Chrome, like the tests)
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const root = new URL('..', import.meta.url).pathname;

// '.' is the black tile. The other inks are fixed greys, first taken from the DOS grey scale the page used then.
const INK = { '#': '#ffffff', b: '#919191', c: '#5e5e5e' };
const MAP = [
  '................',
  '.##############.',
  '.#............#.',
  '.#.........##.#.',
  '.#.........##.#.',
  '.#....#.......#.',
  '.#...###......#.',
  '.#..#####.....#.',
  '.#.#######....#.',
  '.##############.',
  '................',
  '.cccc.bbbb.####.',
  '.cccc.bbbb.####.',
  '.cccc.bbbb.####.',
  '.cccc.bbbb.####.',
  '................',
];

// One path per ink, built from horizontal runs, so the file stays small.
function paths() {
  const d = {};
  MAP.forEach((row, y) => {
    for (let x = 0; x < 16;) {
      const ch = row[x];
      let end = x;
      while (end < 16 && row[end] === ch) end++;
      if (INK[ch]) (d[ch] ??= []).push(`M${x} ${y}h${end - x}v1h${x - end}z`);
      x = end;
    }
  });
  return Object.entries(d).map(([ch, parts]) => `<path fill="${INK[ch]}" d="${parts.join('')}"/>`).join('');
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">`
  + `<title>Photo Palette</title><rect width="16" height="16"/>${paths()}</svg>\n`;
writeFileSync(root + 'favicon.svg', svg);

// PNGs for browsers and home screens that don't take SVG icons. Whole-pixel scales only, so no pixel blurs:
// 32 = 2x, filling the tab icon. The 180 home-screen icon is 8x (128) on a 26px black margin, about 71% of the
// icon: iOS rounds the corners off and Apple's icon grid keeps the artwork well inside them, so the frame's
// corners no longer touch the curve and the mark sits like other home-screen icons.
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [file, size, scale] of [['favicon-32.png', 32, 2], ['apple-touch-icon.png', 180, 8]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:#000;display:grid;place-items:center;height:${size}px">`
    + `<img style="image-rendering:pixelated;width:${16 * scale}px" src="data:image/svg+xml,${encodeURIComponent(svg)}">`);
  await page.screenshot({ path: root + file, omitBackground: false });
}
await browser.close();
console.log('wrote favicon.svg, favicon-32.png, apple-touch-icon.png');
