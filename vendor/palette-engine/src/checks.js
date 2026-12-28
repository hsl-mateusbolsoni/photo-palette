// The checks every palette of roles has to pass, whether a rule made a colour or a person set it by hand.
// The pairs and the accent's distance come from Brand Generator's studio/colour.mjs.
import { contrastRatio, fitChroma, hexToOklch, hexToRgb, oklchToHex, rgbToHex } from './color.js';
import { show } from './guard.js';
import { CVD, gap, simulate } from './vision.js';
import { AA } from './ramps.js';

// The pairs text is set in, and what each is for.
export const TEXT_PAIRS = [
  ['ink', 'ground', 'headlines and body'], ['quiet', 'ground', 'labels'],
  ['ink', 'raised', 'text on cards'], ['quiet', 'raised', 'labels on cards'],
  ['ink', 'deep', 'text at the dark edge'], ['deep', 'accent', 'text on the accent'], ['deep', 'ink', 'text on light pieces'],
];
export const ACCENT_GAP = 0.15; // OKLab distance; closer than this, the accent stops standing out
const SURFACES = ['ground', 'raised', 'deep']; // what the accent sits on; the glow is light behind, not a surface

const NEEDED = [...new Set([...TEXT_PAIRS.flatMap((p) => [p[0], p[1]]), 'accent', ...SURFACES])];

// { name: hex } from either shape, every colour checked and written the same way (#rrggbb, lower case).
function hexes(roles) {
  if (!roles || typeof roles !== 'object' || Array.isArray(roles)) throw new TypeError('roles must be { role: "#rrggbb" } or palette().roles');
  const missing = NEEDED.filter((r) => !Object.hasOwn(roles, r));
  if (missing.length) throw new TypeError(`missing roles: ${missing.join(', ')}`);
  return Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, rgbToHex(hexToRgb(v !== null && typeof v === 'object' ? v.hex : v))]));
}

function textPair(c, [fg, bg, use]) {
  const ratio = contrastRatio(c[fg], c[bg]);
  return { fg, bg, use, ratio, pass: ratio >= AA };
}

// The accent against one surface, for whichever kind of sight brings them closest.
function accentOn(c, against) {
  let distance = Infinity, vision = '';
  for (const kind of ['normal', ...Object.keys(CVD)]) {
    const see = (hex) => (kind === 'normal' ? hex : simulate(hex, kind)), d = gap(see(c.accent), see(c[against]));
    if (d < distance) { distance = d; vision = kind; }
  }
  return { against, distance, vision, pass: distance >= ACCENT_GAP };
}

// roles: { name: hex } or palette().roles. Returns { pass, text: [...], accent: [...] }.
export function checkPalette(roles) {
  const c = hexes(roles);
  const text = TEXT_PAIRS.map((p) => textPair(c, p)), accent = SURFACES.map((s) => accentOn(c, s));
  return { pass: [...text, ...accent].every((x) => x.pass), text, accent };
}

// The nearest colour to this role's own, in lightness, that passes every check the role takes part in with the other
// colours as they are. Hue is kept, and chroma as far as sRGB allows. Returns the colour itself if it already passes,
// or null if no lightness does.
export function nearestFix(roles, role) {
  const c = hexes(roles);
  if (typeof role !== 'string' || !Object.hasOwn(c, role)) throw new TypeError(`unknown role: ${show(role)} (${Object.keys(c).join(', ')})`);
  const passes = (hex) => {
    const t = { ...c, [role]: hex };
    return TEXT_PAIRS.every((p) => (p[0] !== role && p[1] !== role) || textPair(t, p).pass)
      && SURFACES.every((s) => (role !== 'accent' && role !== s) || accentOn(t, s).pass);
  };
  if (passes(c[role])) return c[role];
  const [L, C, h] = hexToOklch(c[role]);
  for (let d = 0.005; d <= 1; d += 0.005) for (const L2 of [L + d, L - d]) {
    if (L2 < 0 || L2 > 1) continue;
    const hex = oklchToHex(fitChroma([L2, C, h]));
    if (passes(hex)) return hex;
  }
  return null;
}
