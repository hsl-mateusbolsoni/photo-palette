// UI mode: tonal ramps built in OKLCH from the photo's key colours, from palette-engine (vendor/palette-engine, MIT).
// This file keeps the names the app and tests already use.
export { STEPS, LIGHTNESS, AA, INK, inkOf, rampFromKey as buildRamp } from '../vendor/palette-engine/src/ramps.js';
export { maxChroma } from '../vendor/palette-engine/src/color.js';
export { pickKeys, STATUS, statusKeys, photoRamps as buildRamps } from '../vendor/palette-engine/src/photo.js';
