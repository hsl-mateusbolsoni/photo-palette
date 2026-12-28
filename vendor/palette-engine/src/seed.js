// Palettes from one seed colour. Lightness is fixed, not multiplied, so dark and muted seeds work too.
import { contrastRatio, fitChroma, hexToOklch, hexToRgb, oklchToHex, rgbToHex } from './color.js';
import { checkPalette, nearestFix } from './checks.js';
import { show } from './guard.js';

export const GOLDEN_TURN = 137.5; // any turn of 120–150° behaves the same; this is the golden angle

const mod360 = (x) => { const m = x % 360; return m < 0 ? m + 360 : m; };

// DS Generator's from_one(): soft (the seed's hue at 0.382 of its chroma, L 0.93), dark (its hue, chroma at most
// 0.09, L 0.28) and accent (the hue turned about 137.5°, chroma at least 0.15, L 0.72). With no turn given, both
// directions are tried and the one whose accent reads better on the dark wins (the first of equals).
export function fromOne(seed, turn = null) {
  if (turn !== null && (typeof turn !== 'number' || !Number.isFinite(turn))) throw new TypeError(`turn must be a number of degrees, got ${show(turn)}`);
  const [, C0, h0] = hexToOklch(seed);
  const make = (L, C, h) => oklchToHex(fitChroma([L, C, h]));
  const soft = make(0.93, C0 * 0.382, h0);
  const dark = make(0.28, Math.min(C0, 0.09), h0);
  let best = null, score = -Infinity;
  for (const t of turn !== null ? [turn] : [GOLDEN_TURN, -GOLDEN_TURN]) {
    const s = contrastRatio(make(0.72, Math.max(C0, 0.15), mod360(h0 + t)), dark);
    if (s > score) { best = t; score = s; }
  }
  const accentHue = mod360(h0 + best);
  return { hue: h0, chroma: C0, turn: best, accentHue, soft, dark, accent: make(0.72, Math.max(C0, 0.15), accentHue) };
}

// The roles of a brand palette, each a lightness and a chroma from the seed's chroma C, at the seed's hue unless it
// is the accent or names its own. Brand Generator's buildPalette(), from the poster colour library study.
const BOLD_ROLES = {
  ground: { L: 0.28, C: (c) => Math.min(c, 0.09), job: 'base: most of every frame' },
  ink: { L: 0.93, C: (c) => c * 0.38, job: 'type: headlines, numbers, the main shapes' },
  accent: { L: 0.72, C: (c) => Math.max(c, 0.15), accent: true, job: 'accent: one motif only, the approved state' },
  deep: { L: 0.17, C: (c) => Math.min(c, 0.07), job: 'step of base: the dark edge of the gradient' },
  raised: { L: 0.35, C: (c) => Math.min(c, 0.07), job: 'step of base: cards and screens, lighter instead of a shadow' },
  quiet: { L: 0.78, C: (c) => c * 0.18, job: 'step of type: labels and secondary text' },
  glow: { L: 0.62, C: (c) => Math.max(c, 0.18), job: 'step of base: the light in the gradient' },
};

// The quiet rule, measured from the luxury set of the poster colour library study: one deep colour (the seed's hue),
// warm off-white type instead of tinted type, and an accent near in hue and muted (camel on bordeaux is 45° away at
// L 0.72, C 0.08). Contrast comes from light against dark, not from hue. Nothing is pure black or pure white.
// For a light piece, swap the roles: ink as the field, ground and raised as type.
const WARM = 85; // hue of the off-whites: the study's creams and sands sit at 65–100
const CAMEL = 71; // hue of the study's accent; the accent turns whichever way lands nearer to it
const LUXURY_ROLES = {
  ground: { L: 0.28, C: (c) => Math.min(c, 0.08), job: 'base: the one deep colour, most of every frame' },
  ink: { L: 0.95, C: () => 0.012, hue: WARM, job: 'type: a warm off-white for headlines and the main shapes' },
  accent: { L: 0.72, C: (c) => Math.min(Math.max(c * 0.75, 0.06), 0.085), accent: true, job: 'accent: one motif only, muted and near the base in hue' },
  deep: { L: 0.18, C: (c) => Math.min(c * 0.4, 0.035), job: 'step of base: an off-black for the dark edge' },
  raised: { L: 0.34, C: (c) => Math.min(c, 0.07), job: 'step of base: cards and screens, lighter instead of a shadow' },
  quiet: { L: 0.8, C: () => 0.025, hue: WARM, job: 'step of type: a warm sand for labels and secondary text' },
  glow: { L: 0.45, C: (c) => Math.min(c, 0.09), job: 'step of base: a low light in the gradient' },
};

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// Rules: how the accent relates to the seed. turn is the default, in degrees or worked out from the seed's hue;
// range is how far, either way, a given turn may go.
export const RULES = {
  bold: { turn: GOLDEN_TURN, range: [120, 150], roles: BOLD_ROLES, about: 'accent 120–150° round the hue from the seed, vivid' },
  luxury: {
    turn: (h) => (hueGap(h + 45, CAMEL) <= hueGap(h - 45, CAMEL) ? 45 : -45), range: [20, 60], roles: LUXURY_ROLES,
    about: 'accent 20–60° from the seed, muted; one deep colour with warm off-white type',
  },
};

// The brand palette: { seed, rule, turn, roles: { name: { hex, oklch, job } } }. Its gamut method is Brand
// Generator's ('scale'), so it gives Brand Generator's colours exactly.
// set: { role: hex } replaces roles by hand. Only those roles change, each marked set: true, and the result gains
// checks: checkPalette()'s answer plus fixes, { role: hex or null }, for each hand-set colour that fails. A failing
// colour is reported, not refused or altered: the person decides.
export function brandPalette(input = {}) {
  if (!input || typeof input !== 'object') throw new TypeError('give { seed: "#rrggbb", rule?: "bold", turn?: degrees, set?: { role: "#rrggbb" } }');
  const { seed, rule = 'bold', turn, set } = input;
  // hasOwn, so "constructor" or "toString" isn't mistaken for a rule
  if (typeof rule !== 'string' || !Object.hasOwn(RULES, rule)) throw new TypeError(`unknown rule: ${show(rule)} (${Object.keys(RULES).join(', ')})`);
  const r = RULES[rule];
  const [, C, H] = hexToOklch(seed);
  const a = turn ?? (typeof r.turn === 'function' ? r.turn(H) : r.turn);
  if (typeof a !== 'number' || !Number.isFinite(a)) throw new TypeError(`turn must be a number of degrees, got ${show(a)}`);
  if (Math.abs(a) < r.range[0] || Math.abs(a) > r.range[1]) throw new RangeError(`rule ${rule} turns the accent ${r.range[0]}–${r.range[1]}° either way; ${a} is outside`);
  const acc = mod360(H + a);
  const roles = {};
  for (const [name, role] of Object.entries(r.roles)) {
    const L = role.L, c = role.C(C), h = role.accent ? acc : role.hue ?? H;
    roles[name] = { hex: oklchToHex(fitChroma([L, c, h], 'scale')), oklch: `oklch(${L} ${+c.toFixed(3)} ${+h.toFixed(1)})`, job: role.job };
  }
  const out = { seed: normalHex(seed), rule, turn: a, roles };
  if (set === undefined || set === null) return out;
  if (typeof set !== 'object' || Array.isArray(set)) throw new TypeError('set must be { role: "#rrggbb" }');
  const names = Object.keys(set);
  if (!names.length) return out;
  for (const name of names) {
    if (!Object.hasOwn(roles, name)) throw new TypeError(`unknown role: ${show(name)} (${Object.keys(roles).join(', ')})`);
    const hex = normalHex(set[name]), [l, c, h] = hexToOklch(hex);
    roles[name] = { hex, oklch: `oklch(${+l.toFixed(3)} ${+c.toFixed(3)} ${+h.toFixed(1)})`, job: roles[name].job, set: true };
  }
  const fixes = {};
  for (const name of names) { const fix = nearestFix(roles, name); if (fix !== roles[name].hex) fixes[name] = fix; }
  return { ...out, checks: { ...checkPalette(roles), fixes } };
}

const normalHex = (hex) => rgbToHex(hexToRgb(hex));
