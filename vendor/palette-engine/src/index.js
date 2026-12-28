// Palette Engine: one OKLCH colour engine. JSON in, JSON out, same input same output.
export * from './color.js';
export * from './ramps.js';
export * from './vision.js';
export * from './checks.js';
export * from './seed.js';
export * from './photo.js';

import { brandPalette } from './seed.js';

// The engine's front door, which the CLI calls too: { seed, rule?, turn?, set? } -> the brand palette.
export function palette(input) {
  if (!input || typeof input !== 'object') throw new TypeError('give { seed: "#rrggbb", rule?: "bold", turn?: degrees, set?: { role: "#rrggbb" } }');
  return brandPalette(input);
}
