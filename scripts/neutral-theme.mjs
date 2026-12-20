// Writes src/theme.css: Cambric's own themes with every hue taken out, so the photo's colours are the only colour on
// the page (the brief's rule). Run with `npm run neutral-theme` after `npm run update-cambric`.
//
// It reads vendor/cambric/tokens.css and repeats each rule that sets a colour, under the same selector and media
// query, with every colour value (hex, rgb()) turned to the grey of the same OKLab lightness. Roles that point at a
// colour scale (var(--cb-terracotta-600)) follow, because the scales themselves turn grey. Lightness is kept, so every
// pair keeps the contrast Cambric measured; the checks in tests/ confirm it.
// Then three roles change outright: the main action fills with the text colour (as DOS did) and its words take the
// page colour, and focus is the text colour, as Cambric's principles describe it. Forced colours and print are left
// to Cambric.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hexToRgb, rgbToHex, rgbToOklab, oklabToRgb } from '../vendor/palette-engine/src/color.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const css = await readFile(`${root}vendor/cambric/tokens.css`, 'utf8');
const version = (await readFile(`${root}vendor/cambric/VERSION`, 'utf8')).trim();

const grey = (rgb) => oklabToRgb([rgbToOklab(rgb)[0], 0, 0]);
const neutral = (value) => value
  .replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (hex) => rgbToHex(grey(hexToRgb(hex))))
  .replace(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*([/,][^)]*)?\)/g, (_, r, g, b, alpha = '') =>
    `rgb(${grey([+r, +g, +b]).join(' ')}${alpha ? ` / ${alpha.replace(/^[/,]\s*/, '')}` : ''})`);
const isColour = (value) => /#[0-9a-fA-F]{3,6}\b|rgba?\(/.test(value);

// Top-level rules and one level of @media / @supports, which is all tokens.css has.
function* rules(text, wrapper = null) {
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) return;
    const head = text.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    let depth = 1, j = open + 1;
    while (depth && j < text.length) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
    const body = text.slice(open + 1, j - 1);
    if (head.startsWith('@media') || head.startsWith('@supports')) yield* rules(body, head);
    else if (!head.startsWith('@')) yield { wrapper, selector: head, body };
    i = j;
  }
}

const skip = (wrapper) => wrapper && /forced-colors|print/.test(wrapper);
const out = [];
for (const { wrapper, selector, body } of rules(css)) {
  if (skip(wrapper)) continue;
  const decls = body.split(';').map((d) => d.trim()).filter((d) => /^--cb-[\w-]+\s*:/.test(d))
    .map((d) => { const k = d.indexOf(':'); return [d.slice(0, k).trim(), d.slice(k + 1).trim()]; })
    .filter(([, v]) => isColour(v));
  if (!decls.length) continue;
  const rule = `${selector}{${decls.map(([k, v]) => `${k}:${neutral(v)}`).join(';')}}`;
  out.push(wrapper ? `${wrapper}{${rule}}` : rule);
}

const ROLES = '--cb-accent:var(--cb-text);--cb-accent-hover:var(--cb-text);--cb-accent-press:var(--cb-text);'
  + '--cb-on-accent:var(--cb-page);--cb-on-accent-hover:var(--cb-page);--cb-on-accent-press:var(--cb-page);'
  + '--cb-focus:var(--cb-text)';
out.push(`@media not (forced-colors:active){:root,[data-theme],[data-theme][data-contrast=more],[data-accent]{${ROLES}}}`);

await writeFile(`${root}src/theme.css`, `/* Cambric ${version} with no hue: written by scripts/neutral-theme.mjs from vendor/cambric/tokens.css. `
  + `Don't edit; run npm run neutral-theme. Load it after tokens.css. */\n${out.join('\n')}\n`);
console.log(`src/theme.css: ${out.length} rules`);
