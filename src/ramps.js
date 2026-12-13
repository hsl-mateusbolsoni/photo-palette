// UI mode: tonal ramps built in OKLCH from the photo's key colours.
import { contrastRatio, extractPalette, oklchToOklab, oklabToLinearRgb, oklabToRgb, oklabToOklch, rgbToOklab, toHex } from './color.js';

// Steps and their OKLCH lightness. Every ramp uses the same lightness per step,
// so the same step pair (say 100 and 800) gives similar contrast in every ramp.
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
export const LIGHTNESS = [0.97, 0.93, 0.87, 0.79, 0.7, 0.61, 0.53, 0.45, 0.37, 0.29, 0.22];

// Each step is made for one text colour: black on 50–500, white on 600–950, and must reach AA (4.5:1) with it.
// The fixed lightness above already does this for almost every hue; a step that misses moves to the
// nearest lightness that passes, keeping its hue.
export const AA = 4.5;
export const INK = { black: [0, 0, 0], white: [255, 255, 255] };
export const inkOf = (step) => (step <= 500 ? 'black' : 'white');

const NEUTRAL_CHROMA = 0.012; // a light tint of the photo's main hue
const MIN_KEY_CHROMA = 0.04; // below this a colour reads as grey, not a hue
const MIN_HUE_GAP = 45; // degrees between ramps, so no two ramps look alike
const MAX_HUED_RAMPS = 3;
const DULL_CHROMA = 0.07; // below this, a colour near the neutral's hue counts as the neutral
const END_TAPER = 0.65; // the farthest step keeps 35% of the key's chroma

const inGamut = (lch) => oklabToLinearRgb(oklchToOklab(lch)).every((v) => v >= -1e-4 && v <= 1 + 1e-4);

// The most chroma sRGB can show at this lightness and hue.
export function maxChroma(L, h) {
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut([L, mid, h])) lo = mid; else hi = mid;
  }
  return lo;
}

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// Pick the key colours for UI mode from the Graphic extraction: a neutral, then
// up to three hues, the most prominent first, each at least MIN_HUE_GAP apart.
export function pickKeys(palette) {
  const keys = [];
  const byShare = [...palette].sort((a, b) => b.share - a.share);
  // The neutral takes the hue of the colour covering most of the photo.
  const base = byShare[0];
  // A dull colour with the neutral's hue is already covered by the neutral
  // ramp, so it shouldn't take a hued ramp's place (the opera house's olive
  // was pushing out the red).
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

// One ramp. Each step keeps the key colour's hue and the same share of the
// chroma sRGB allows at that lightness, capped at the key's own chroma and
// tapered toward the ends, so ends soften instead of clipping. The step nearest the key's lightness
// is the key colour itself, so the photo's colour appears exactly.
export function buildRamp(key) {
  const [kL, kC, kh] = key.oklch;
  const relative = key.neutral ? null : Math.min(1, kC / Math.max(1e-6, maxChroma(kL, kh)));
  let keyStep = -1;
  if (!key.neutral) {
    let bd = Infinity;
    LIGHTNESS.forEach((L, i) => { const d = Math.abs(L - kL); if (d < bd) { bd = d; keyStep = i; } });
  }
  const steps = STEPS.map((step, i) => {
    const L = LIGHTNESS[i];
    let lch;
    if (i === keyStep) {
      lch = key.oklch;
    } else {
      // Taper toward both ends, so 50 is a pale tint and 950 a deep shade,
      // not a vivid colour at an extreme lightness.
      const t = Math.abs(L - kL) / Math.max(kL - LIGHTNESS.at(-1), LIGHTNESS[0] - kL, 1e-6);
      const taper = 1 - END_TAPER * t * t;
      const C = key.neutral
        ? Math.min(NEUTRAL_CHROMA, maxChroma(L, kh))
        : Math.min(kC * taper, relative * maxChroma(L, kh));
      lch = [L, C, kh];
    }
    const ink = inkOf(step);
    const passes = (c) => contrastRatio(oklabToRgb(oklchToOklab(c)), INK[ink]) >= AA;
    let moved = false;
    if (!passes(lch)) { lch = nearestPassing(lch, ink, passes); moved = true; }
    const rgb = oklabToRgb(oklchToOklab(lch));
    // A key that had to move is no longer the photo's exact colour.
    return { step, rgb, hex: toHex(rgb), oklch: oklabToOklch(rgbToOklab(rgb)), isKey: i === keyStep && !moved, moved, ink,
      contrast: contrastRatio(rgb, INK[ink]) };
  });
  return { name: key.name, keyHex: key.hex ?? null, steps };
}

// Lighter for black text, darker for white, in small steps until the step passes. Chroma is clipped to what sRGB
// shows at the new lightness, so the hue holds.
function nearestPassing([L, C, h], ink, passes) {
  const dir = ink === 'black' ? 1 : -1;
  for (let k = 1; k <= 400; k++) {
    const L2 = Math.min(1, Math.max(0, L + dir * k * 0.0025));
    const lch = [L2, Math.min(C, maxChroma(L2, h)), h];
    if (passes(lch)) return lch;
  }
  return [dir > 0 ? 1 : 0, 0, h]; // white or black always pass
}

export function buildRamps(pixels) {
  const palette = extractPalette(pixels, { count: 8 });
  if (!palette.length) return [];
  return pickKeys(palette).map(buildRamp);
}
