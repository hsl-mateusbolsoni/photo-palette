// Palettes from one seed colour. Lightness is fixed, not multiplied, so dark and muted seeds work too.
import { contrastRatio, fitChroma, hexToOklch, oklchToHex } from './color.js';

export const GOLDEN_TURN = 137.5; // any turn of 120–150° behaves the same; this is the golden angle

const mod360 = (x) => { const m = x % 360; return m < 0 ? m + 360 : m; };

// DS Generator's from_one(): soft (the seed's hue at 0.382 of its chroma, L 0.93), dark (its hue, chroma at most
// 0.09, L 0.28) and accent (the hue turned about 137.5°, chroma at least 0.15, L 0.72). With no turn given, both
// directions are tried and the one whose accent reads better on the dark wins (the first of equals).
export function fromOne(seed, turn = null) {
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
// is the accent. Brand Generator's buildPalette(), from the poster colour library study.
const BOLD_ROLES = {
  ground: { L: 0.28, C: (c) => Math.min(c, 0.09), job: 'base: most of every frame' },
  ink: { L: 0.93, C: (c) => c * 0.38, job: 'type: headlines, numbers, the main shapes' },
  accent: { L: 0.72, C: (c) => Math.max(c, 0.15), accent: true, job: 'accent: one motif only, the approved state' },
  deep: { L: 0.17, C: (c) => Math.min(c, 0.07), job: 'step of base: the dark edge of the gradient' },
  raised: { L: 0.35, C: (c) => Math.min(c, 0.07), job: 'step of base: cards and screens, lighter instead of a shadow' },
  quiet: { L: 0.78, C: (c) => c * 0.18, job: 'step of type: labels and secondary text' },
  glow: { L: 0.62, C: (c) => Math.max(c, 0.18), job: 'step of base: the light in the gradient' },
};

// Rules: how the accent relates to the seed. Only 'bold' exists today; 'luxury' (accent near in hue, deep, low
// chroma) and checked hand-set overrides come later, each as an entry here.
export const RULES = {
  bold: { turn: GOLDEN_TURN, range: [120, 150], roles: BOLD_ROLES, about: 'accent 120–150° round the hue from the seed, vivid' },
};

// The brand palette: { seed, rule, turn, roles: { name: { hex, oklch, job } } }. Its gamut method is Brand
// Generator's ('scale'), so it gives Brand Generator's colours exactly.
export function brandPalette({ seed, rule = 'bold', turn } = {}) {
  const r = RULES[rule];
  if (!r) throw new TypeError(`unknown rule: ${rule} (${Object.keys(RULES).join(', ')})`);
  const a = turn ?? r.turn;
  if (typeof a !== 'number' || !Number.isFinite(a)) throw new TypeError(`turn must be a number of degrees`);
  if (Math.abs(a) < r.range[0] || Math.abs(a) > r.range[1]) throw new RangeError(`rule ${rule} turns the accent ${r.range[0]}–${r.range[1]}° either way; ${a} is outside`);
  const s = hexToOklch(seed);
  const [, C, H] = s, acc = mod360(H + a);
  const roles = {};
  for (const [name, role] of Object.entries(r.roles)) {
    const L = role.L, c = role.C(C), h = role.accent ? acc : H;
    roles[name] = { hex: oklchToHex(fitChroma([L, c, h], 'scale')), oklch: `oklch(${L} ${+c.toFixed(3)} ${+h.toFixed(1)})`, job: role.job };
  }
  return { seed: '#' + seedHex(seed), rule, turn: a, roles };
}

const seedHex = (seed) => {
  let h = String(seed).trim().replace(/^#/, '').toLowerCase();
  return h.length === 3 ? [...h].map((c) => c + c).join('') : h;
};
