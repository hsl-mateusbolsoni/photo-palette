// Tonal ramps 50..950 in OKLCH. Every ramp uses the same lightness per step, so a step pair gives similar contrast
// in every ramp. Each step is made for one text colour (black on 50–500, white on 600–950) and moves to the nearest
// lightness that reaches AA with it if it misses.
import { contrastRatio, inGamut, maxChroma, oklchToHex, oklchToRgb, rgbToHex, rgbToOklch, hexToOklch } from './color.js';
import { needNumber, show } from './guard.js';

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
export const LIGHTNESS = [0.97, 0.93, 0.87, 0.79, 0.7, 0.61, 0.53, 0.45, 0.37, 0.29, 0.22];
export const AA = 4.5;
export const END_TAPER = 0.65; // the farthest step keeps 35% of the ramp's chroma
export const INK = { black: [0, 0, 0], white: [255, 255, 255] };
export const inkOf = (step) => (step <= 500 ? 'black' : 'white');

// Lighter for black text, darker for white, in steps of 0.0025 until the colour passes. Chroma is clipped to what
// sRGB shows at the new lightness, so the hue holds.
function nearestPassing([L, C, h], ink, passes) {
  const dir = ink === 'black' ? 1 : -1;
  let lch;
  for (let k = 1; k <= 400; k++) {
    const L2 = Math.min(1, Math.max(0, L + dir * k * 0.0025));
    lch = [L2, Math.min(C, maxChroma(L2, h)), h];
    if (passes(lch)) return lch;
  }
  return lch;
}

const passesFor = (ink) => (lch) => contrastRatio(oklchToRgb(lch), INK[ink]) >= AA;

// One hued ramp from a hue and a chroma: {step: hex}. Chroma is fullest at the peak step (500 unless told otherwise;
// a yellow is most itself light, at 300) and tapers toward both ends. DS Generator's palette.ramp().
export function ramp(hue, chroma, peak = 500) {
  needNumber('hue', hue);
  if (needNumber('chroma', chroma) < 0) throw new RangeError(`chroma can't be negative, got ${chroma}`);
  const peakL = LIGHTNESS[STEPS.indexOf(peak)];
  if (peakL === undefined) throw new RangeError(`peak must be one of ${STEPS.join(', ')}`);
  const out = {};
  STEPS.forEach((step, i) => {
    const L = LIGHTNESS[i];
    const t = Math.abs(L - peakL) / Math.max(peakL - LIGHTNESS.at(-1), LIGHTNESS[0] - peakL, 1e-6);
    const C = Math.min(chroma * (1 - END_TAPER * t * t), maxChroma(L, hue));
    const ink = inkOf(step), passes = passesFor(ink);
    let lch = [L, C, hue];
    if (!passes(lch)) lch = nearestPassing(lch, ink, passes);
    out[step] = oklchToHex(lch);
  });
  return out;
}

// One ramp around a key colour: Photo Palette's buildRamp(). The step nearest the key's lightness is the key itself,
// so the photo's colour appears exactly; the others keep the key's share of the chroma sRGB allows, tapered.
// key: { name, oklch: [L, C, h], hex?, neutral?, status? }. NEUTRAL_CHROMA caps a neutral ramp's chroma.
export const NEUTRAL_CHROMA = 0.012;
export function rampFromKey(key) {
  const lch = key?.oklch;
  if (!Array.isArray(lch) || lch.length !== 3 || lch.some((v) => typeof v !== 'number' || !Number.isFinite(v))) throw new TypeError(`key must be { name, oklch: [L, C, h] } with three numbers, got ${show(lch)}`);
  // A key sRGB can't show loses chroma until it can; otherwise clipping its channels would shift its lightness.
  const [kL, , kh] = lch, kC = inGamut(lch) ? lch[1] : Math.min(lch[1], maxChroma(kL, kh)), keyLch = [kL, kC, kh];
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
      lch = keyLch;
    } else {
      const t = Math.abs(L - kL) / Math.max(kL - LIGHTNESS.at(-1), LIGHTNESS[0] - kL, 1e-6);
      const taper = 1 - END_TAPER * t * t;
      const C = key.neutral
        ? Math.min(NEUTRAL_CHROMA, maxChroma(L, kh))
        : Math.min(kC * taper, relative * maxChroma(L, kh));
      lch = [L, C, kh];
    }
    const ink = inkOf(step), passes = passesFor(ink);
    let moved = false;
    if (!passes(lch)) {
      lch = nearestPassing(lch, ink, passes);
      if (!passes(lch)) lch = [ink === 'black' ? 1 : 0, 0, kh]; // white or black always pass
      moved = true;
    }
    const rgb = oklchToRgb(lch);
    return {
      step, rgb, hex: rgbToHex(rgb), oklch: rgbToOklch(rgb),
      isKey: i === keyStep && !moved && !key.status, isMain: !!key.status && i === keyStep,
      moved, ink, contrast: contrastRatio(rgb, INK[ink]),
    };
  });
  return { name: key.name, keyHex: key.hex ?? null, status: !!key.status, steps };
}

// A neutral grey warmed: the same OKLab lightness with a little chroma at this hue, less toward black and white,
// so the ends stay clean. DS Generator's palette.tint_grey().
export function tintGrey(hex, hue, chroma) {
  needNumber('hue', hue);
  needNumber('chroma', chroma);
  const L = hexToOklch(hex)[0];
  if (L <= 0.001 || L >= 0.999) return hex;
  const C = Math.min(chroma * Math.sin(Math.PI * L) ** 0.5, maxChroma(L, hue));
  return oklchToHex([L, C, hue]);
}
