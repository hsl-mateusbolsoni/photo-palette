// Colour maths: sRGB <-> OKLab <-> OKLCH, gamut, WCAG contrast. Pure functions, no DOM, no randomness.
// Grown from Photo Palette's src/color.js (MIT, Mateus Bolsoni); sRGB to OKLab uses Björn Ottosson's published matrices.

import { needNumber, needTriple, show } from './guard.js';

// Python's round(): halves go to the even neighbour. DS Generator's build is Python, so its colours round this way;
// the engine rounds the same way everywhere so one function gives the Python build's colours exactly.
// (Math.round differs only when a channel lands on exactly k.5 / 255, which no fixture colour does; see the tests.)
export function roundHalfEven(x) {
  const f = Math.floor(x), d = x - f;
  if (d === 0.5) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

export const toLinear = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// Linear 0..1 to an sRGB channel 0..255, clamped.
export const fromLinear = (c) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055;
  return roundHalfEven(Math.min(1, Math.max(0, v)) * 255);
};

export function hexToRgb(hex) {
  // Text only: the number 123456 or a list holding a hex is someone's mistake, not a colour.
  let h = typeof hex === 'string' ? hex.trim().replace(/^#/, '') : '';
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new TypeError(`not a colour: ${show(hex)} (give #rrggbb or #rgb)`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

// Every hex the engine returns is made here, so a bad number anywhere upstream stops here instead of leaving as
// "#NaNNaNNaN".
export function rgbToHex(rgb) {
  let hex = '#';
  for (let i = 0; i < 3; i++) {
    const v = rgb?.[i];
    if (rgb?.length !== 3 || !Number.isInteger(v) || v < 0 || v > 255) throw new TypeError(`can't make a colour from ${show(rgb)} (needs three whole numbers, 0 to 255)`);
    hex += v.toString(16).padStart(2, '0');
  }
  return hex;
}

export function rgbToOklab([r, g, b]) {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

// Linear sRGB, unclamped: a channel outside 0..1 means sRGB can't show the colour.
export function oklabToLinearRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export const oklabToRgb = (lab) => oklabToLinearRgb(lab).map(fromLinear);

export function oklchToOklab([L, C, h]) {
  const r = (h * Math.PI) / 180; // this form, not h * (PI / 180): Photo and Brand Generator use it, and the last bit shows
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export function oklabToOklch([L, a, b]) {
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, Math.hypot(a, b), h];
}

export const hexToOklch = (hex) => oklabToOklch(rgbToOklab(hexToRgb(hex)));
export const rgbToOklch = (rgb) => oklabToOklch(rgbToOklab(rgb));

// OKLCH straight to hex. Out-of-gamut channels are clipped, so pass a colour that fits (see maxChroma, fitChroma).
export const oklchToRgb = (lch) => oklabToRgb(oklchToOklab(lch));
export const oklchToHex = (lch) => rgbToHex(oklchToRgb(needTriple('oklch', lch)));

export const inGamut = (lch) => oklabToLinearRgb(oklchToOklab(lch)).every((v) => v >= -1e-4 && v <= 1 + 1e-4);

// The most chroma sRGB can show at this lightness and hue (binary search, 24 halvings).
export function maxChroma(L, h) {
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut([L, mid, h])) lo = mid; else hi = mid;
  }
  return lo;
}

// Two ways to bring a colour into sRGB keeping hue and lightness. 'clip' (the default; Photo Palette, DS Generator):
// chroma becomes at most maxChroma. 'scale' (Brand Generator): chroma shrinks by 5% a time, up to 60 times, until
// it fits; it lands a little below the edge. They give different hexes for vivid colours, so each consumer keeps its own.
export function fitChroma(lch, gamut = 'clip') {
  let [L, C, h] = needTriple('oklch', lch);
  if (gamut === 'clip') return [L, Math.min(C, maxChroma(L, h)), h];
  if (gamut === 'scale') {
    for (let i = 0; i < 60 && !inGamut([L, C, h]); i++) C *= 0.95;
    if (!inGamut([L, C, h])) C = Math.min(C, maxChroma(L, h)); // 60 steps weren't enough: very near black or white
    return [L, C, h];
  }
  throw new TypeError(`unknown gamut method: ${gamut} (clip or scale)`);
}

// ---------- WCAG 2.2 contrast ----------

export function relativeLuminance([r, g, b]) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

// Takes two rgb arrays or two hex strings.
export function contrastRatio(a, b) {
  const la = relativeLuminance(typeof a === 'string' ? hexToRgb(a) : a);
  const lb = relativeLuminance(typeof b === 'string' ? hexToRgb(b) : b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// The level a pair reaches for text. Thresholds compare the exact ratio, never a rounded one:
// 4.48 is a fail even though it shows as "4.5" at one decimal.
export function wcagLevel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

// A neutral grey at this CIELAB lightness (0..1 for L* 0..100). L* rather than OKLab L, because OKLab's ramp crowds
// near black. From DS Generator's build.py.
export function grey(lightness) {
  const L = needNumber('lightness', lightness) * 100;
  const y = L > 8 ? ((L + 16) / 116) ** 3 : L / 903.3;
  const s = y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055;
  const n = roundHalfEven(Math.min(1, Math.max(0, s)) * 255).toString(16).padStart(2, '0');
  return `#${n}${n}${n}`;
}
