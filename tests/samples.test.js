// The sample photos: 30 on file, each with its credit, and a random 6 offered per visit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SAMPLES, SHOWN, pickSamples } from '../src/samples.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('30 samples, each saved with its thumbnail and credited', async () => {
  assert.equal(SAMPLES.length, 30);
  assert.equal(new Set(SAMPLES.map((s) => s.name)).size, 30, 'two samples share a name');
  const credits = await readFile(root + 'samples/CREDITS.md', 'utf8');
  for (const s of SAMPLES) {
    await access(root + `samples/${s.name}.jpg`);
    await access(root + `samples/${s.name}-thumb.jpg`);
    assert.ok(s.alt && s.by, `${s.name} lacks alt text or a photographer`);
    assert.match(s.page, /^https:\/\/unsplash\.com\/photos\//);
    assert.ok(credits.includes(s.page) && credits.includes(s.by), `${s.name} missing from CREDITS.md`);
  }
});

test('each visit offers 6 different samples, and not always the same 6', () => {
  const seen = new Set();
  for (let i = 0; i < 50; i++) {
    const picked = pickSamples();
    assert.equal(picked.length, SHOWN);
    assert.equal(new Set(picked).size, SHOWN, 'a sample offered twice');
    for (const s of picked) seen.add(s.name);
  }
  assert.ok(seen.size > 20, `only ${seen.size} of 30 samples came up in 50 visits`);
});
