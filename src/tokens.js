// Export: turn a palette or ramps into W3C Design Tokens (DTCG 2025.10) JSON
// and CSS custom properties. Both come from the same flat token list, so the
// two files always say the same thing.
//
// Names:
//   Graphic mode  color.palette.1 … color.palette.N   (dark to light, as shown)
//   UI mode       color.<ramp>.<step>                  (e.g. color.primary.500)
// CSS uses the same path joined with dashes: --color-primary-500.

const round = (v, digits = 4) => Number(v.toFixed(digits));
const oklchText = ([L, C, h]) => `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${h.toFixed(0)})`;

// One flat list: [{ path: ['color', 'primary', '500'], hex, rgb, description }].
export function graphicTokens(palette) {
  return palette.map((c, i) => ({
    path: ['color', 'palette', String(i + 1)],
    hex: c.hex,
    rgb: c.rgb,
    description: `${oklchText(c.oklch)}, ${Math.max(1, Math.round(c.share * 100))}% of the photo`,
  }));
}

export function uiTokens(ramps) {
  return ramps.flatMap((ramp) => ramp.steps.map((s) => ({
    path: ['color', ramp.name, String(s.step)],
    hex: s.hex,
    rgb: s.rgb,
    description: oklchText(s.oklch) + (s.isKey ? ', the photo’s own colour' : '') + (s.isMain ? ', the main step' : '') + (s.ink ? `, AA with ${s.ink} text` : ''),
  })));
}

// DTCG 2025.10 colour value: sRGB components from 0 to 1, with the hex as a fallback.
export const dtcgColor = (rgb, hex) => ({
  colorSpace: 'srgb',
  components: rgb.map((v) => round(v / 255)),
  hex,
});

export function toDtcg(tokens) {
  const root = {};
  for (const t of tokens) {
    let node = root;
    for (const key of t.path.slice(0, -1)) node = node[key] ??= {};
    node[t.path.at(-1)] = { $type: 'color', $value: dtcgColor(t.rgb, t.hex), $description: t.description };
  }
  return JSON.stringify(root, null, 2) + '\n';
}

export const cssName = (path) => '--' + path.join('-');

export function toCss(tokens) {
  const lines = tokens.map((t) => `  ${cssName(t.path)}: ${t.hex}; /* ${t.description} */`);
  return `:root {\n${lines.join('\n')}\n}\n`;
}
