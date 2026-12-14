// Colour maths for Photo Palette. Pure functions, no DOM, so they run in the
// browser and in Node tests alike.

// ---------- sRGB <-> OKLab (Björn Ottosson's published matrices) ----------

const toLinear = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, v)) * 255);
};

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

// Linear sRGB, unclamped: a channel outside 0..1 means the colour can't be shown.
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
  const r = (h * Math.PI) / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export function oklabToOklch([L, a, b]) {
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, h];
}

export const toHex = (rgb) =>
  '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');

export function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

// ---------- WCAG 2.2 contrast ----------

export function relativeLuminance([r, g, b]) {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(rgbA, rgbB) {
  const a = relativeLuminance(rgbA), b = relativeLuminance(rgbB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// The level a pair reaches for text. Thresholds compare the exact ratio,
// never a rounded one: 4.48 is a fail even though it shows as "4.5" at one decimal.
export function wcagLevel(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

// ---------- Palette extraction ----------

// Small seeded random generator (mulberry32), so the same photo always gives
// the same palette.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

// Hue and chroma differences count this many times more than lightness when
// grouping and comparing colours. In plain OKLab, a dark green and a dark brown
// sit close together, and the green of foliage in shadow disappears into the
// browns. A palette is about telling colours apart, so hue gets more say.
const AB_WEIGHT = 2;
// Chroma above which a pixel counts as vivid for the accent pass.
const ACCENT_CHROMA = 0.12;
// When judging whether two picks are different enough, lightness counts half:
// a light and a dark version of the same blue read as one colour in a palette.
const pickDistance = (p, q) =>
  Math.sqrt(((p[0] - q[0]) * 0.5) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2);
const unweight = ([L, a, b]) => [L, a / AB_WEIGHT, b / AB_WEIGHT];

// Turn RGBA pixels into OKLab points, skipping transparent pixels and keeping
// at most maxPoints by taking every n-th pixel.
function samplePoints(pixels, maxPoints) {
  const total = pixels.length / 4;
  const step = Math.max(1, Math.ceil(total / maxPoints));
  const pts = [];
  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if (pixels[o + 3] < 128) continue;
    const [L, a, b] = rgbToOklab([pixels[o], pixels[o + 1], pixels[o + 2]]);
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
  return centers
    .map((lab, c) => ({ lab, share: counts[c] / pts.length }))
    .filter((c) => c.share > 0);
}

// Graphic mode. Find many small colour groups, then pick `count` of them:
// the largest first, then each next pick balancing how much of the photo it
// covers, how vivid it is, and how different it is from the picks so far.
// Vividness matters so a small bright accent (a red flower, a sign) can beat a
// large patch of a colour that's already nearly in the palette.
export function extractPalette(pixels, { count = 6, clusters = 32, maxPoints = 40000 } = {}) {
  const pts = samplePoints(pixels, maxPoints);
  if (!pts.length) return [];
  const random = rng(20261212);
  const groups = kmeans(pts, clusters, 12, random).filter((g) => g.share >= 0.002);

  // Accent pass. A small vivid thing (a red sign, a flower) covers too little
  // of the photo to get a group of its own, so group the vivid pixels again on
  // their own and offer those as extra candidates, with their true share.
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

  // Two groups can land on the same hex (a flat graphic gives many identical groups). A palette never repeats a
  // colour: a candidate whose hex is already picked is skipped, and its share goes to that pick below.
  const hexOf = (g) => (g.hex ??= toHex(oklabToRgb(unweight(g.lab))));
  const picked = [];
  const left = [...groups];
  // First pick: the colour covering the most of the photo.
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
    if (best < 0) break; // fewer distinct colours in the photo than asked for
    picked.push(left.splice(best, 1)[0]);
  }

  // Give each pick the share of every group closest to it, so the shares add up to 1.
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
      return { hex: toHex(rgb), rgb, oklch: oklabToOklch(rgbToOklab(rgb)), share: share[i] / totalShare };
    })
    .sort((a, b) => a.oklch[0] - b.oklch[0]);
}
