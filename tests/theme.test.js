// The no-hue Cambric theme (vendor/cambric-tokens.css, written by scripts/neutral-theme.mjs) in every theme it
// covers: every colour is a grey, words reach 4.5:1 on each surface they sit on, and the edges and fills that make a
// control reach 3:1 (WCAG 2.2, 1.4.3 and 1.4.11). Run in Chrome, so var() chains resolve as the page sees them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const css = await readFile(new URL('../vendor/cambric-tokens.css', import.meta.url), 'utf8');
const THEMES = [['light', ''], ['light', 'more'], ['dark', ''], ['dark', 'more']];
const SURFACES = ['--cb-page', '--cb-raised', '--cb-surface'];
const TEXT = ['--cb-text', '--cb-muted', '--cb-danger']; // words: 4.5:1 on every surface
// Controls: [part, what it sits on]. The main action's fill against the page, its words on it, the field edge, focus.
const CONTROLS = [['--cb-accent', '--cb-page'], ['--cb-accent', '--cb-raised'], ['--cb-line-strong', '--cb-page'],
  ['--cb-line-strong', '--cb-raised'], ['--cb-focus', '--cb-page'], ['--cb-focus', '--cb-raised']];

test('the no-hue theme is grey and keeps WCAG contrast in light, dark and more contrast', async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    const failures = [];
    for (const [theme, contrast] of THEMES) {
      await page.setContent(`<!DOCTYPE html><html data-theme="${theme}"${contrast ? ` data-contrast="${contrast}"` : ''}><style>${css}</style><body></body></html>`);
      const rgb = await page.evaluate((names) => Object.fromEntries(names.map((n) => {
        const d = document.createElement('div');
        d.style.color = `var(${n})`;
        document.body.append(d);
        const v = getComputedStyle(d).color.match(/[\d.]+/g).slice(0, 3).map(Number);
        d.remove();
        return [n, v];
      })), [...new Set([...SURFACES, ...TEXT, '--cb-on-accent', ...CONTROLS.flat()])]);
      const lum = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
        .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (a, b) => { const [x, y] = [lum(rgb[a]), lum(rgb[b])].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const name = `${theme}${contrast ? ' + more contrast' : ''}`;
      for (const [n, [r, g, b]] of Object.entries(rgb)) if (r !== g || g !== b) failures.push(`${name}: ${n} has a hue (${r} ${g} ${b})`);
      const pairs = [...TEXT.flatMap((t) => SURFACES.map((s) => [t, s, 4.5])), ['--cb-on-accent', '--cb-accent', 4.5],
        ...CONTROLS.map(([a, b]) => [a, b, 3])];
      for (const [a, b, min] of pairs) {
        const r = ratio(a, b);
        if (r < min) failures.push(`${name}: ${a} on ${b} is ${r.toFixed(2)}:1, needs ${min}:1`);
      }
    }
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
});
