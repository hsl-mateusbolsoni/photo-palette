// Writes vendor/cambric-tokens.css: Cambric's own tokens.css with every hue taken out, so the photo's colours are the
// only colour on the page (the brief's rule). The page loads it in place of vendor/cambric/tokens.css.
// Run with `npm run neutral-theme`; `npm run update-cambric` runs it too.
//
// It is the release's tokens.css, every rule in its place, with each colour value (hex, rgb()) turned to the grey of
// the same OKLab lightness. Roles that point at a colour scale (var(--cb-terracotta-600)) follow, because the scales
// turn grey too. Lightness is kept, so every pair keeps the contrast Cambric measured; tests/ check it. Keywords such
// as Canvas and Highlight (forced colours) are not colours here and stay as they are.
// After it, three roles change outright, except in forced colours: the main action fills with the text colour (as DOS
// did) and its words take the page colour; focus is the text colour, as Cambric's principles describe it.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hexToRgb, rgbToHex, rgbToOklab, oklabToRgb } from '../vendor/palette-engine/src/color.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const css = await readFile(`${root}vendor/cambric/tokens.css`, 'utf8');
const version = (await readFile(`${root}vendor/cambric/VERSION`, 'utf8')).trim();

const grey = (rgb) => oklabToRgb([rgbToOklab(rgb)[0], 0, 0]);
const neutral = css
  .replace(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g, (hex) => rgbToHex(grey(hexToRgb(hex))))
  .replace(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*([/,][^)]*)?\)/g, (_, r, g, b, alpha = '') =>
    `rgb(${grey([+r, +g, +b]).join(' ')}${alpha ? ` / ${alpha.replace(/^[/,]\s*/, '')}` : ''})`)
  .replace(/url\("fonts\//g, 'url("cambric/fonts/'); // this file sits one folder up from the release's fonts

const ROLES = '--cb-accent:var(--cb-text);--cb-accent-hover:var(--cb-text);--cb-accent-press:var(--cb-text);'
  + '--cb-on-accent:var(--cb-page);--cb-on-accent-hover:var(--cb-page);--cb-on-accent-press:var(--cb-page);'
  + '--cb-focus:var(--cb-text)';

await writeFile(`${root}vendor/cambric-tokens.css`,
  `/* Cambric ${version} tokens with no hue: written by scripts/neutral-theme.mjs from vendor/cambric/tokens.css. `
  + `Don't edit; run npm run neutral-theme. */\n${neutral}\n`
  + `/* Photo Palette: the main action and focus in the text colour. */\n`
  + `@media not (forced-colors:active){:root,[data-theme],[data-theme][data-contrast=more],[data-accent],[data-theme] [data-accent]{${ROLES}}}\n`);
const left = [...neutral.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0]).filter((h) => !(h.slice(1, 3) === h.slice(3, 5) && h.slice(3, 5) === h.slice(5, 7)));
if (left.length) throw new Error(`colours left with a hue: ${left.slice(0, 5).join(', ')}`);
console.log('vendor/cambric-tokens.css: every colour grey');
