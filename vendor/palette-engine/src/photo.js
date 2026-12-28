// Palettes from a photo's pixels: Photo Palette's extraction (seeded k-means in OKLab) and its UI ramps.
// Pixels are RGBA bytes (a Uint8ClampedArray or a plain array); the same pixels always give the same palette.
import { maxChroma, oklabToOklch, oklabToRgb, rgbToHex, rgbToOklab } from './color.js';
import { LIGHTNESS, STEPS, NEUTRAL_CHROMA, rampFromKey } from './ramps.js';
import { needWhole, show } from './guard.js';

// Small seeded random generator (mulberry32).
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

// Hue and chroma count this many times more than lightness when grouping colours, so the green of foliage in shadow
// doesn't disappear into the browns.
const AB_WEIGHT = 2;
const ACCENT_CHROMA = 0.12; // chroma above which a pixel counts as vivid for the accent pass
// Lightness counts half when judging whether two picks differ: a light and a dark blue read as one colour.
const pickDistance = (p, q) =>
  Math.sqrt(((p[0] - q[0]) * 0.5) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
const unweight = ([L, a, b]) => [L, a / AB_WEIGHT, b / AB_WEIGHT];

function samplePoints(pixels, maxPoints) {
  const total = Math.floor(pixels.length / 4); // a stray byte or two at the end is not a pixel
  const step = Math.max(1, Math.ceil(total / maxPoints));
  const pts = [];
  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if (pixels[o + 3] < 128) continue;
    const [L, a, b] = rgbToOklab([pixels[o], pixels[o + 1], pixels[o + 2]]);
    if (L !== L) throw new TypeError(`pixels must be numbers from 0 to 255, got ${show(pixels[o])}, ${show(pixels[o + 1])}, ${show(pixels[o + 2])}`);
    pts.push([L, a * AB_WEIGHT, b * AB_WEIGHT]);
  }
  return pts;
}

// k-means in OKLab with a seeded k-means++ start.
function kmeans(pts, k, iterations, random) {
  const centers = [pts[Math.floor(random() * pts.length)]];
  const d = new Float64Array(pts.length).fill(Infinity);
  while (centers.length < k) {
    const last = centers[centers.length - 1];
    let sum = 0;
    for (let i = 0; i < pts.length; i++) {
      d[i] = Math.min(d[i], dist2(pts[i], last));
      sum += d[i];
    }
    if (sum === 0) break; // fewer distinct colours than k
    let r = random() * sum, i = 0;
    while (i < pts.length - 1 && (r -= d[i]) > 0) i++;
    centers.push(pts[i]);
  }
  const assign = new Int32Array(pts.length);
  for (let it = 0; it < iterations; it++) {
    const acc = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < pts.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dd = dist2(pts[i], centers[c]);
        if (dd < bd) { bd = dd; best = c; }
      }
      assign[i] = best;
      const a = acc[best];
      a[0] += pts[i][0]; a[1] += pts[i][1]; a[2] += pts[i][2]; a[3]++;
    }
    for (let c = 0; c < centers.length; c++) {
      const a = acc[c];
      if (a[3]) centers[c] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
    }
  }
  const counts = new Array(centers.length).fill(0);
  for (let i = 0; i < pts.length; i++) counts[assign[i]]++;
  return centers.map((lab, c) => ({ lab, share: counts[c] / pts.length })).filter((c) => c.share > 0);
}

// Find many small colour groups, then pick `count`: the largest first, then each next pick balancing how much of
// the photo it covers, how vivid it is, and how different it is from the picks so far. Sorted dark to light.
// Returns [{ hex, rgb, oklch, share }], shares adding up to 1.
export function extractPalette(pixels, options) {
  const { count = 6, clusters = 32, maxPoints = 40000 } = options ?? {};
  if (pixels === null || typeof pixels !== 'object' || typeof pixels.length !== 'number') throw new TypeError('pixels must be RGBA bytes, four numbers a pixel: a Uint8ClampedArray or an array');
  needWhole('count', count);
  needWhole('clusters', clusters);
  if (typeof maxPoints !== 'number' || !(maxPoints >= 1)) throw new RangeError(`maxPoints must be 1 or more, got ${show(maxPoints)}`);
  const pts = samplePoints(pixels, maxPoints);
  if (!pts.length) return [];
  const random = rng(20261212);
  const found = kmeans(pts, clusters, 12, random), big = found.filter((g) => g.share >= 0.002);
  const groups = big.length ? big : found; // with very many clusters every group can be tiny: keep them all then

  // Accent pass: a small vivid thing covers too little to get a group of its own, so group the vivid pixels again.
  const vivid = pts.filter((p) => Math.hypot(p[1], p[2]) / AB_WEIGHT >= ACCENT_CHROMA);
  if (vivid.length >= pts.length * 0.0005) {
    for (const g of kmeans(vivid, 6, 8, random)) {
      const share = (g.share * vivid.length) / pts.length;
      if (share >= 0.0005) groups.push({ lab: g.lab, share });
    }
  }

  const salience = (g) => {
    const chroma = Math.hypot(g.lab[1], g.lab[2]) / AB_WEIGHT;
    return g.share ** 0.35 * (0.4 + chroma * 5);
  };
  // A palette never repeats a hex: a candidate whose hex is already picked is skipped; its share goes to that pick.
  const hexOf = (g) => (g.hex ??= rgbToHex(oklabToRgb(unweight(g.lab))));
  const picked = [];
  const left = [...groups];
  left.sort((a, b) => b.share - a.share);
  picked.push(left.shift());
  while (picked.length < count && left.length) {
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < left.length; i++) {
      if (picked.some((p) => hexOf(p) === hexOf(left[i]))) continue;
      const nearest = Math.min(...picked.map((p) => pickDistance(p.lab, left[i].lab)));
      const score = salience(left[i]) * nearest;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (best < 0) break;
    picked.push(left.splice(best, 1)[0]);
  }

  const share = picked.map(() => 0);
  for (const g of groups) {
    let bi = 0, bd = Infinity;
    picked.forEach((p, i) => { const dd = dist2(p.lab, g.lab); if (dd < bd) { bd = dd; bi = i; } });
    share[bi] += g.share;
  }
  const totalShare = share.reduce((a, b) => a + b, 0);
  return picked
    .map((p, i) => {
      const rgb = oklabToRgb(unweight(p.lab));
      return { hex: rgbToHex(rgb), rgb, oklch: oklabToOklch(rgbToOklab(rgb)), share: share[i] / totalShare };
    })
    .sort((a, b) => a.oklch[0] - b.oklch[0]);
}

const MIN_KEY_CHROMA = 0.04; // below this a colour reads as grey, not a hue
const MIN_HUE_GAP = 45; // degrees between ramps, so no two ramps look alike
const MAX_HUED_RAMPS = 3;
const DULL_CHROMA = 0.07; // below this, a colour near the neutral's hue counts as the neutral
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// The key colours for UI ramps: a neutral with the hue of the colour covering most of the photo, then up to three
// hues, the most prominent first, each at least 45° apart.
const needPalette = (palette, min) => {
  if (!Array.isArray(palette) || palette.length < min || palette.some((c) => !Array.isArray(c?.oklch) || typeof c.share !== 'number'))
    throw new TypeError(`palette must be what extractPalette returns${min ? ', with at least one colour' : ''}`);
};

export function pickKeys(palette) {
  needPalette(palette, 1);
  const keys = [];
  const base = [...palette].sort((a, b) => b.share - a.share)[0];
  const isNeutralLike = (c) => c.oklch[1] < DULL_CHROMA && hueGap(c.oklch[2], base.oklch[2]) < MIN_HUE_GAP;
  const hued = palette
    .filter((c) => c.oklch[1] >= MIN_KEY_CHROMA && !isNeutralLike(c))
    .sort((a, b) => b.share ** 0.5 * b.oklch[1] - a.share ** 0.5 * a.oklch[1]);
  for (const c of hued) {
    if (keys.length >= MAX_HUED_RAMPS) break;
    if (keys.every((k) => hueGap(k.oklch[2], c.oklch[2]) >= MIN_HUE_GAP)) keys.push(c);
  }
  return [
    { name: 'neutral', neutral: true, oklch: [base.oklch[0], NEUTRAL_CHROMA, base.oklch[2]] },
    ...keys.map((c, i) => ({ name: i === 0 ? 'primary' : `accent-${i}`, oklch: c.oklch, hex: c.hex })),
  ];
}

// Status ramps: each hue stays inside the range people read as that status; the photo tunes them within it.
// Warning's main step sits lightest (300) so it stays apart from success even with protanopia.
export const STATUS = [
  { name: 'danger', hue: 27, range: [15, 33], main: 600 },
  { name: 'warning', hue: 75, range: [65, 90], main: 300 },
  { name: 'success', hue: 148, range: [130, 165], main: 500 },
  { name: 'info', hue: 245, range: [225, 265], main: 600 },
];
const STATUS_PULL = 0.5;
const STATUS_REACH = 45;
const STATUS_CHROMA = { floor: 0.13, ceiling: 0.19, base: 0.06, scale: 0.8 };
const signedGap = (from, to) => ((to - from + 540) % 360) - 180;

export function statusKeys(palette) {
  needPalette(palette, 0);
  const total = palette.reduce((n, c) => n + c.share, 0) || 1;
  const vividness = palette.reduce((n, c) => n + c.oklch[1] * c.share, 0) / total;
  const C = Math.min(STATUS_CHROMA.ceiling, Math.max(STATUS_CHROMA.floor, STATUS_CHROMA.base + STATUS_CHROMA.scale * vividness));
  return STATUS.map(({ name, hue, range, main }) => {
    const near = palette
      .filter((c) => c.oklch[1] >= MIN_KEY_CHROMA && hueGap(c.oklch[2], hue) <= STATUS_REACH)
      .sort((a, b) => b.share * b.oklch[1] - a.share * a.oklch[1])[0];
    let h = near ? hue + STATUS_PULL * signedGap(hue, near.oklch[2]) : hue;
    h = Math.min(range[1], Math.max(range[0], h));
    const L = LIGHTNESS[STEPS.indexOf(main)];
    return { name, status: true, oklch: [L, Math.min(C, maxChroma(L, h)), h] };
  });
}

// Photo Palette's UI mode: the neutral, up to three hued ramps and the four status ramps.
export function photoRamps(pixels) {
  const palette = extractPalette(pixels, { count: 8 });
  if (!palette.length) return [];
  return [...pickKeys(palette), ...statusKeys(palette)].map(rampFromKey);
}
