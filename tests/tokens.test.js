// Exported tokens load in other tools: the DTCG JSON follows the 2025.10
// format, and the CSS says exactly what the JSON says.
import { test } from 'node:test';
import StyleDictionary from 'style-dictionary';
import assert from 'node:assert/strict';
import { extractPalette } from '../src/color.js';
import { buildRamps, STEPS } from '../src/ramps.js';
import { graphicTokens, uiTokens, toDtcg, toCss, cssName } from '../src/tokens.js';
import { fixturePixels } from './fixture.js';

const pixels = fixturePixels();
const exports = {
  graphic: graphicTokens(extractPalette(pixels, { count: 6 })),
  ui: uiTokens(buildRamps(pixels)),
};

// Every token in a DTCG tree, with its path. A token is any object with $value.
function leaves(node, path = []) {
  if (node && typeof node === 'object' && '$value' in node) return [{ path, token: node }];
  return Object.entries(node).flatMap(([k, v]) => {
    assert.ok(!k.startsWith('$'), `group property ${k} at ${path.join('.')}`);
    assert.match(k, /^[^{}.]+$/, `name "${k}" has a character DTCG forbids`);
    return leaves(v, [...path, k]);
  });
}

const HEX = /^#[0-9a-f]{6}$/;

for (const [mode, tokens] of Object.entries(exports)) {
  test(`${mode}: the DTCG JSON parses and every token is a valid 2025.10 colour`, () => {
    const tree = JSON.parse(toDtcg(tokens));
    const found = leaves(tree);
    assert.equal(found.length, tokens.length);
    for (const { path, token } of found) {
      const where = path.join('.');
      assert.equal(token.$type, 'color', where);
      const v = token.$value;
      assert.equal(v.colorSpace, 'srgb', where);
      assert.equal(v.components.length, 3, where);
      for (const c of v.components) assert.ok(typeof c === 'number' && c >= 0 && c <= 1, `${where}: component ${c}`);
      assert.match(v.hex, HEX, where);
      // The components and the hex fallback describe the same colour.
      const fromComponents = '#' + v.components.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
      assert.equal(fromComponents, v.hex, where);
    }
  });

  test(`${mode}: every CSS variable matches its JSON value, one for one`, () => {
    const tree = JSON.parse(toDtcg(tokens));
    const json = new Map(leaves(tree).map(({ path, token }) => [cssName(path), token.$value.hex]));
    const css = new Map([...toCss(tokens).matchAll(/^\s*(--[\w-]+):\s*(#[0-9a-f]{6});/gm)].map((m) => [m[1], m[2]]));
    assert.equal(css.size, tokens.length, 'a CSS variable is missing or duplicated');
    assert.deepEqual(css, json);
  });
}

test('names: Graphic is color.palette.1…N, UI is color.<ramp>.<step>', () => {
  const g = exports.graphic.map((t) => t.path.join('.'));
  assert.deepEqual(g, g.map((_, i) => `color.palette.${i + 1}`));
  // Numbered dark to light, as on the page and in the docs.
  const L = extractPalette(pixels, { count: 6 }).map((c) => c.oklch[0]);
  assert.deepEqual(L, [...L].sort((a, b) => a - b), 'palette is not dark to light');
  const ramps = buildRamps(pixels);
  for (const ramp of ramps) {
    const names = exports.ui.filter((t) => t.path[1] === ramp.name).map((t) => t.path[2]);
    assert.deepEqual(names, STEPS.map(String), ramp.name);
  }
  assert.ok(exports.ui.some((t) => t.path[1] === 'neutral'));
  assert.ok(exports.ui.some((t) => t.path[1] === 'primary'));
});

test('the export is the same for the same photo', () => {
  const again = uiTokens(buildRamps(fixturePixels()));
  assert.equal(toDtcg(again), toDtcg(exports.ui));
  assert.equal(toCss(again), toCss(exports.ui));
});

// A real tool: Style Dictionary 5 (built on DTCG 2025.10) reads the JSON and
// writes CSS. Its variables must match ours exactly, with no warnings.
const cssVars = (css) => new Map([...css.matchAll(/^\s*(--[\w-]+):\s*(#[0-9a-f]{6});/gm)].map((m) => [m[1], m[2]]));

for (const [mode, tokens] of Object.entries(exports)) {
  test(`${mode}: Style Dictionary builds the export into the same CSS`, async () => {
    const warnings = [];
    const sd = new StyleDictionary({
      tokens: JSON.parse(toDtcg(tokens)),
      log: { verbosity: 'silent', warnings: 'warn' },
      platforms: { css: { transformGroup: 'css', files: [{ destination: 'tokens.css', format: 'css/variables' }] } },
    });
    const originalWarn = console.warn;
    console.warn = (...a) => warnings.push(a.join(' '));
    try {
      const [file] = await sd.formatPlatform('css');
      const theirs = cssVars(file.output);
      assert.equal(theirs.size, tokens.length, 'Style Dictionary dropped or added tokens');
      assert.deepEqual(theirs, cssVars(toCss(tokens)));
    } finally {
      console.warn = originalWarn;
    }
    assert.deepEqual(warnings, [], 'Style Dictionary warned');
  });
}
