import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, oklabToLinearRgb, oklchToOklab } from '../src/color.js';
import { buildRamps, buildRamp, STEPS, maxChroma, INK, inkOf, AA } from '../src/ramps.js';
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

// The promise on the page: every step reaches AA with its own text colour, black on 50–500 and white on 600–950,
// across hues, chromas and key lightnesses, and moving a step never breaks the order.
test('every step passes AA with its text colour, for any key', () => {
  let moved = 0, total = 0;
  for (let h = 0; h < 360; h += 15) {
    for (const C of [0.03, 0.1, 0.2, 0.3]) {
      for (const L of [0.25, 0.45, 0.6, 0.75, 0.9]) {
        const r = buildRamp({ name: 'sweep', oklch: [L, Math.min(C, maxChroma(L, h)), h] });
        r.steps.forEach((s, i) => {
          total += 1;
          if (s.moved) moved += 1;
          assert.equal(s.ink, inkOf(s.step));
          const ratio = contrastRatio(s.rgb, INK[s.ink]);
          assert.ok(ratio >= AA, `h ${h} C ${C} L ${L}: step ${s.step} ${s.hex} is ${ratio.toFixed(2)}:1 with ${s.ink}`);
          if (i) assert.ok(s.oklch[0] < r.steps[i - 1].oklch[0], `h ${h} C ${C} L ${L}: step ${s.step} out of order`);
        });
      }
    }
  }
  console.log(`steps moved to reach AA: ${moved} of ${total}`);
});

// Status ramps: the photo tunes them, but each keeps its job.
import { STATUS, statusKeys } from '../src/ramps.js';

test('every photo gets danger, warning, success and info ramps, after its own', () => {
  const status = ramps.filter((r) => r.status).map((r) => r.name);
  assert.deepEqual(status, STATUS.map((s) => s.name));
  assert.ok(ramps.findIndex((r) => r.status) > ramps.findLastIndex((r) => !r.status), 'status ramps mixed in with the photo’s');
});

test('each status ramp has one main step, at its set step, and no photo colour', () => {
  for (const r of ramps.filter((r) => r.status)) {
    const main = r.steps.filter((s) => s.isMain);
    assert.equal(main.length, 1, `${r.name} has ${main.length} main steps`);
    assert.equal(main[0].step, STATUS.find((s) => s.name === r.name).main);
    assert.equal(r.steps.some((s) => s.isKey), false);
  }
});

test('danger and success main steps differ in lightness and text colour', () => {
  const main = (n) => ramps.find((r) => r.name === n).steps.find((s) => s.isMain);
  assert.notEqual(main('danger').ink, main('success').ink);
  assert.ok(main('success').oklch[0] - main('danger').oklch[0] > 0.05);
});

test('a status hue moves towards a nearby photo colour but never leaves its range', () => {
  const swatch = (L, C, h, share) => ({ oklch: [L, C, h], share });
  for (const h of [0, 20, 60, 100, 140, 200, 250, 300]) {
    for (const C of [0.02, 0.1, 0.25]) {
      for (const k of statusKeys([swatch(0.6, C, h, 0.7), swatch(0.3, 0.01, 0, 0.3)])) {
        const { range } = STATUS.find((s) => s.name === k.name);
        assert.ok(k.oklch[2] >= range[0] && k.oklch[2] <= range[1], `${k.name} hue ${k.oklch[2]} from photo hue ${h}`);
        assert.ok(k.oklch[1] >= 0.1 || k.oklch[1] >= maxChroma(k.oklch[0], k.oklch[2]) - 1e-6, `${k.name} too grey`);
      }
    }
  }
  const pulled = statusKeys([swatch(0.6, 0.15, 40, 1)]).find((k) => k.name === 'danger');
  assert.ok(pulled.oklch[2] > 27, 'a nearby orange-red did not pull danger towards it');
  const muted = statusKeys([swatch(0.6, 0.02, 200, 1)])[0].oklch[1];
  const vivid = statusKeys([swatch(0.6, 0.2, 200, 1)])[0].oklch[1];
  assert.ok(vivid > muted, 'a vivid photo should give stronger status colours than a muted one');
});

// Colour blindness: the four main status colours stay apart under protanopia, deuteranopia and tritanopia
// (Machado et al. 2009, full severity), for photos of any hue and strength. 0.05 in OKLab is a clearly visible gap.
import { rgbToOklab } from '../src/color.js';
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const toLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toGam = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const simulate = (rgb, m) => { const l = rgb.map(toLin); return m.map((r) => Math.min(255, Math.max(0, toGam(r[0] * l[0] + r[1] * l[1] + r[2] * l[2])))); };
const gap = (a, b) => { const x = rgbToOklab(a), y = rgbToOklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

test('status colours stay apart with colour blindness, whatever the photo', () => {
  let worst = { d: Infinity };
  for (let h = 0; h < 360; h += 10) {
    for (const C of [0.02, 0.08, 0.16, 0.25]) {
      const mains = statusKeys([{ oklch: [0.6, C, h], share: 0.8 }, { oklch: [0.3, 0.01, 0], share: 0.2 }])
        .map((k) => ({ name: k.name, rgb: buildRamp(k).steps.find((s) => s.isMain).rgb }));
      for (const [kind, m] of Object.entries(CVD)) {
        for (let i = 0; i < mains.length; i++) for (let j = i + 1; j < mains.length; j++) {
          const d = gap(simulate(mains[i].rgb, m), simulate(mains[j].rgb, m));
          if (d < worst.d) worst = { d, kind, pair: `${mains[i].name}/${mains[j].name}`, h, C };
        }
      }
    }
  }
  console.log(`closest status pair with colour blindness: ${worst.pair}, ${worst.kind}, ${worst.d.toFixed(3)} (photo hue ${worst.h}, chroma ${worst.C})`);
  assert.ok(worst.d >= 0.05, `${worst.pair} too close for ${worst.kind}: ${worst.d.toFixed(3)}`);
});
