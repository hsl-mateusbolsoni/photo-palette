// Colour-blindness simulation (Machado et al. 2009, full severity, on linear sRGB) and how far apart colours stay.
// From DS Generator's palette.py.
import { show } from './guard.js';
import { fromLinear, hexToRgb, rgbToHex, rgbToOklab, toLinear } from './color.js';

export const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

export function simulate(hex, kind) {
  if (typeof kind !== 'string' || !Object.hasOwn(CVD, kind)) throw new TypeError(`unknown vision: ${show(kind)} (${Object.keys(CVD).join(', ')})`);
  const lin = hexToRgb(hex).map(toLinear);
  return rgbToHex(CVD[kind].map((r) => fromLinear(r[0] * lin[0] + r[1] * lin[1] + r[2] * lin[2])));
}

// Euclidean distance in OKLab.
export function gap(a, b) {
  const x = rgbToOklab(hexToRgb(a)), y = rgbToOklab(hexToRgb(b));
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

// The two colours of {name: hex} that come closest, with normal sight and each kind of colour blindness.
export function closestPair(colours) {
  if (!colours || typeof colours !== 'object') throw new TypeError('colours must be { name: "#rrggbb" }');
  const names = Object.keys(colours);
  if (names.length < 2) throw new TypeError('closestPair needs at least two colours');
  let worst = { distance: Infinity, vision: '', a: '', b: '' };
  for (const vision of ['normal', ...Object.keys(CVD)]) {
    const seen = Object.fromEntries(names.map((n) => [n, vision === 'normal' ? colours[n] : simulate(colours[n], vision)]));
    names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
      const d = gap(seen[a], seen[b]);
      if (d < worst.distance) worst = { distance: d, vision, a, b };
    }));
  }
  return worst;
}
