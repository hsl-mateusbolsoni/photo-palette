import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, oklabToLinearRgb, oklchToOklab } from '../src/color.js';
import { buildRamps, buildRamp, STEPS, maxChroma } from '../src/ramps.js';
import { fixturePixels } from './fixture.js';

const ramps = buildRamps(fixturePixels());

test('the test image gives a neutral ramp and at least one hued ramp', () => {
  const names = ramps.map((r) => r.name);
  console.log(`ramps: ${names.join(', ')}`);
  assert.equal(names[0], 'neutral');
  assert.ok(names.includes('primary'), `got ${names.join(', ')}`);
});

test('every ramp has the same steps, and lightness falls step by step', () => {
  assert.ok(ramps.length > 0, 'no ramps');
  for (const r of ramps) {
    assert.deepEqual(r.steps.map((s) => s.step), STEPS, `${r.name} steps`);
    for (let i = 1; i < r.steps.length; i++) {
      const [a, b] = [r.steps[i - 1], r.steps[i]];
      assert.ok(b.oklch[0] < a.oklch[0], `${r.name}: ${b.step} (L ${b.oklch[0].toFixed(3)}) is not darker than ${a.step} (L ${a.oklch[0].toFixed(3)})`);
    }
  }
});

test('the lightest and darkest steps of each ramp reach 4.5:1', () => {
  for (const r of ramps) {
    const ratio = contrastRatio(r.steps[0].rgb, r.steps.at(-1).rgb);
    assert.ok(ratio >= 4.5, `${r.name}: ${r.steps[0].hex} / ${r.steps.at(-1).hex} is ${ratio.toFixed(2)}:1`);
  }
});

test('each hued ramp holds its key colour exactly, once', () => {
  for (const r of ramps.filter((r) => r.keyHex)) {
    const keys = r.steps.filter((s) => s.isKey);
    assert.equal(keys.length, 1, `${r.name} has ${keys.length} key steps`);
    assert.equal(keys[0].hex, r.keyHex);
  }
});

test('a very light or very dark key still gives an ordered ramp', () => {
  for (const L of [0.99, 0.95, 0.25, 0.12]) {
    const r = buildRamp({ name: 'edge', oklch: [L, 0.08, 40] });
    for (let i = 1; i < r.steps.length; i++) {
      assert.ok(r.steps[i].oklch[0] < r.steps[i - 1].oklch[0], `key L ${L}: step ${r.steps[i].step} out of order`);
    }
  }
});

test('maxChroma stays inside sRGB', () => {
  for (const [L, h] of [[0.5, 30], [0.9, 110], [0.3, 265], [0.97, 145]]) {
    const C = maxChroma(L, h);
    const lin = oklabToLinearRgb(oklchToOklab([L, C, h]));
    assert.ok(lin.every((v) => v >= -1e-3 && v <= 1.001), `L ${L} h ${h} C ${C.toFixed(3)} → ${lin.map((v) => v.toFixed(3))}`);
    assert.ok(C > 0.02, `L ${L} h ${h}: max chroma only ${C}`);
  }
});

test('the same image gives the same ramps', () => {
  const again = buildRamps(fixturePixels());
  assert.deepEqual(again.map((r) => r.steps.map((s) => s.hex)), ramps.map((r) => r.steps.map((s) => s.hex)));
});
