// Palette Engine: one OKLCH colour engine. JSON in, JSON out, same input same output.
export * from './color.js';
export * from './ramps.js';
export * from './vision.js';
export * from './seed.js';
export * from './photo.js';

import { brandPalette } from './seed.js';

// The engine's front door, which the CLI calls too: { seed, rule?, turn? } -> the brand palette.
export function palette(input) {
  if (!input || typeof input !== 'object') throw new TypeError('give { seed: "#rrggbb", rule?: "bold", turn?: degrees }');
  return brandPalette(input);
}
