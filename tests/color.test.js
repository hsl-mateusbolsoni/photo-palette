import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, wcagLevel, hexToRgb, extractPalette, rgbToOklab, oklabToRgb } from '../src/color.js';
import { fixturePixels } from './fixture.js';

const ratio = (a, b) => contrastRatio(hexToRgb(a), hexToRgb(b));

test('contrast ratios match known WCAG pairs', () => {
  const pairs = [
    ['#000000', '#ffffff', 21],
    ['#767676', '#ffffff', 4.54],
    ['#777777', '#ffffff', 4.48],
    ['#ffffff', '#ffffff', 1],
  ];
  for (const [a, b, want] of pairs) {
    const got = ratio(a, b);
    assert.ok(Math.abs(got - want) < 0.01, `${a} on ${b}: got ${got.toFixed(3)}, expected ${want}`);
    assert.equal(ratio(b, a), got, `${a}/${b} should not depend on order`);
  }
});

test('WCAG levels flip exactly at the thresholds', () => {
  assert.equal(wcagLevel(7), 'AAA');
  assert.equal(wcagLevel(6.99), 'AA');
  assert.equal(wcagLevel(4.5), 'AA');
  assert.equal(wcagLevel(4.49), 'AA Large');
  assert.equal(wcagLevel(3), 'AA Large');
  assert.equal(wcagLevel(2.99), 'Fail');
  // #777 on white shows as 4.5 when rounded but must fail AA.
  assert.equal(wcagLevel(ratio('#777777', '#ffffff')), 'AA Large');
  assert.equal(wcagLevel(ratio('#767676', '#ffffff')), 'AA');
});

test('OKLab round trip keeps the colour', () => {
  for (const hex of ['#000000', '#ffffff', '#ff0000', '#1f5fd1', '#e69331', '#3a3e21']) {
    const rgb = hexToRgb(hex);
    assert.deepEqual(oklabToRgb(rgbToOklab(rgb)), rgb, hex);
  }
});

test('the same image gives the same palette', () => {
  const a = extractPalette(fixturePixels()).map((c) => c.hex);
  const b = extractPalette(fixturePixels()).map((c) => c.hex);
  assert.ok(a.length > 0, 'palette is empty');
  assert.deepEqual(a, b);
});

test('palette finds every colour in the test image, small accent included', () => {
  const palette = extractPalette(fixturePixels(), { count: 4 });
  assert.equal(palette.length, 4, `got ${palette.length} colours`);
  const hues = { sky: 255, foliage: 130, sand: 75, red: 25 };
  for (const [name, hue] of Object.entries(hues)) {
    const hit = palette.some((c) => {
      const d = Math.abs(c.oklch[2] - hue);
      return Math.min(d, 360 - d) < 25 && c.oklch[1] > 0.04;
    });
    assert.ok(hit, `no ${name} (hue ~${hue}) in ${palette.map((c) => `${c.hex} h${c.oklch[2].toFixed(0)}`).join(', ')}`);
  }
  const total = palette.reduce((s, c) => s + c.share, 0);
  assert.ok(Math.abs(total - 1) < 1e-9, `shares add up to ${total}`);
});

test('an empty or fully transparent image gives an empty palette', () => {
  assert.deepEqual(extractPalette(new Uint8ClampedArray(0)), []);
  assert.deepEqual(extractPalette(new Uint8ClampedArray(400)), []);
});

// A flat graphic has fewer colours than asked for. The palette gives what's there, never the same hex twice.
const flat = (colours, n = 4000) => {
  const px = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const [r, g, b] = colours[Math.floor((i / n) * colours.length)];
    px.set([r, g, b, 255], i * 4);
  }
  return px;
};

test('a flat two-colour image gives two colours, each once', () => {
  const palette = extractPalette(flat([[192, 57, 43], [41, 128, 185]]), { count: 6 });
  assert.deepEqual(palette.map((c) => c.hex).sort(), ['#2980b9', '#c0392b']);
  assert.ok(Math.abs(palette.reduce((a, c) => a + c.share, 0) - 1) < 1e-9);
});

test('a solid image gives one colour', () => {
  assert.deepEqual(extractPalette(flat([[58, 125, 92]]), { count: 6 }).map((c) => c.hex), ['#3a7d5c']);
});

test('no palette repeats a hex, at any count', () => {
  for (let count = 3; count <= 10; count++) {
    const hexes = extractPalette(fixturePixels(), { count }).map((c) => c.hex);
    assert.equal(new Set(hexes).size, hexes.length, `count ${count}`);
  }
});
