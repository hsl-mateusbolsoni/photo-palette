// Page logic: swatches first, then contrast, ramps and export when asked for. Everything happens on this device: the photo
// is read from the file the user picks (or a sample saved with the page), drawn to a canvas and never sent anywhere.
import { extractPalette, contrastRatio, wcagLevel } from './color.js';
import { buildRamps, STEPS } from './ramps.js';
import { graphicTokens, uiTokens, toDtcg, toCss } from './tokens.js';
import { pickSamples } from './samples.js';

const MAX_SIDE = 256; // Enough pixels for colour; keeps extraction fast.

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => Object.assign(document.createElement(tag), className ? { className } : {}, text ? { textContent: text } : {});
let pixels = null;

function showError(message) {
  $('error-text').textContent = message;
  $('error').hidden = !message;
}

// What's on screen now: the sample it came from (or null), and for a photo of the user's own its name and the
// object URL the preview reads, which is freed when another photo takes its place.
let shown = { sample: null, name: '', url: '' };
// Cambric's upload says "Opened <name>" as soon as the input is handed a file, before the page knows whether it
// decodes as a photo. Once it knows, the page sets the line the way Cambric offers (`cb-upload-said`, since 0.13.3):
// the name of the photo actually shown, or nothing. After a tick, so it lands after Cambric's own line.
const sayFile = () => setTimeout(() => $('file').dispatchEvent(new CustomEvent('cb-upload-said', { bubbles: true, detail: { say: shown.name ? `Opened ${shown.name}` : '' } })));

async function loadFile(file) {
  if (!file) return sayFile(); // the file dialog was cancelled: what's on screen stays, and it's no error
  showError('');
  // Some systems give a photo no type (HEIC on some, files from a share sheet): let the decoder decide those.
  if (file.type && !file.type.startsWith('image/')) {
    showError('That file isn’t an image. Try a JPEG, PNG or WebP photo.');
    return sayFile();
  }
  const url = URL.createObjectURL(file);
  if (!await loadImage(url, null, file.name)) URL.revokeObjectURL(url);
  sayFile();
}

// Samples: a random 6 of the 30 photos saved with the page (src/samples.js), to try before choosing one's own, as a
// Cambric thumbnail picker: picking one loads it, and the picked one keeps its frame, so it's clear which is shown.
// Only their thumbnails load until one is picked. They're the page's own files, so loading one sends nothing anywhere.
const sampleInputs = pickSamples().map((s) => {
  const label = document.createElement('label');
  label.className = 'cb-thumb';
  const thumb = new Image(120, 80);
  thumb.className = 'cb-thumb-pic';
  thumb.src = `samples/${s.name}-thumb.jpg`;
  thumb.alt = '';
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'sample', value: s.name });
  input.dataset.sample = `samples/${s.name}.jpg`;
  input.dataset.by = s.by;
  input.dataset.page = s.page;
  input.dataset.alt = s.alt;
  const caption = document.createElement('span');
  caption.className = 'cb-thumb-label';
  const name = document.createElement('span');
  name.textContent = s.name[0].toUpperCase() + s.name.slice(1).replace(/-/g, ' '); // pink-lake: Pink lake
  // The caption names it; what the photo shows is its description, as the thumbnail itself was before.
  const about = el('span', 'cb-hidden', s.alt);
  about.id = `sample-${s.name}`;
  input.setAttribute('aria-describedby', about.id);
  caption.append(input, name, about);
  label.append(thumb, caption);
  $('samples').append(label);
  return input;
});
let loads = 0;

// Loading: Cambric's progress, in whole steps, with the stage, shown only if reading takes longer than a blink (a
// cached sample is instant, and a flash of "Loading" would be noise). Two honest stages: fetching and decoding the
// photo, then finding its colours, which runs here on the page's own thread.
const STAGES = ['Loading the photo', 'Finding its colours'];
let showStatus = 0;
function setStage(i) {
  const done = i / STAGES.length; // a stage under way isn't done: the bar never claims more than it knows
  $('status-bar').style.setProperty('--cb-value', String(done));
  $('status-bar').setAttribute('aria-valuenow', String(Math.round(done * 100)));
  $('status-text').textContent = STAGES[i];
  $('status-count').textContent = `${i + 1} of ${STAGES.length}`;
}
function startLoading() {
  clearTimeout(showStatus);
  setStage(0);
  document.querySelector('main').setAttribute('aria-busy', 'true');
  showStatus = setTimeout(() => { $('status').hidden = false; }, 150);
}
function stopLoading() {
  clearTimeout(showStatus);
  $('status').hidden = true;
  document.querySelector('main').removeAttribute('aria-busy');
}
// Wait for the stage to paint. A background tab doesn't paint, so a short timer stands in and the palette still
// arrives while the tab is hidden.
const nextPaint = () => new Promise((ok) => {
  requestAnimationFrame(() => requestAnimationFrame(ok));
  setTimeout(ok, 100);
});

// Reads a photo and shows its palette. Nothing on screen changes until the photo has been read and has colours: a
// file that fails leaves the photo and palette that were there. Says whether this photo is the one now shown.
async function loadImage(src, sample, name = '') {
  showError('');
  startLoading();
  for (const input of sampleInputs) input.checked = input === sample; // the choice shows at once, while it loads
  const mine = ++loads; // a newer choice wins over one still decoding
  const failed = (message) => {
    if (mine !== loads) return false;
    stopLoading();
    for (const input of sampleInputs) input.checked = input === shown.sample; // back to the one still on screen
    showError(message);
    return false;
  };
  const probe = new Image();
  probe.src = src;
  try {
    await probe.decode();
  } catch {
    // A sample is the page's own file, so a failure there is the connection, not the photo.
    return failed(sample
      ? 'That sample didn’t load. Check your connection, or choose a photo of your own: those work offline.'
      : 'This photo couldn’t be read. Try saving it as a JPEG first.');
  }
  if (mine !== loads) return false;
  setStage(1);
  await nextPaint(); // let the stage show before the colour maths holds the thread
  if (mine !== loads) return false;
  const scale = Math.min(1, MAX_SIDE / Math.max(probe.naturalWidth, probe.naturalHeight));
  const w = Math.max(1, Math.round(probe.naturalWidth * scale));
  const h = Math.max(1, Math.round(probe.naturalHeight * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(probe, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  // A fully transparent image has no colour to read: say so, instead of an empty palette.
  if (!extractPalette(data, { count: 3 }).length) return failed('This image is fully transparent, so it has no colours to read. Try another photo.');
  const img = $('photo');
  img.alt = sample ? sample.dataset.alt : 'The photo the palette comes from';
  img.src = src;
  // A very small image (an icon, a pixel test) would preview as a sliver: show it larger, as sharp pixels.
  img.classList.toggle('small', Math.max(probe.naturalWidth, probe.naturalHeight) < 120);
  $('credit').hidden = !sample;
  if (sample) {
    $('credit-link').textContent = sample.dataset.by;
    $('credit-link').href = sample.dataset.page;
  }
  // Once a photo of their own is in, the samples have done their job: they go and don't come back this visit.
  if (!sample) document.querySelector('.samples').hidden = true;
  if (shown.url) URL.revokeObjectURL(shown.url); // the photo this one replaces
  shown = { sample, name, url: sample ? '' : src };
  pixels = data;
  ramps = null;
  render();
  showRamps();
  stopLoading();
  return true;
}

// What's on screen now. Swatches first; contrast and ramps only when opened.
let palette = [];
let ramps = null; // built the first time "Make UI ramps" is opened, per photo

function render() {
  if (!pixels) return;
  const count = clampCount();
  palette = extractPalette(pixels, { count });
  renderPalette(palette);
  if ($('contrast').open) renderGrid(palette);
  // A flat graphic can hold fewer colours than asked for: say so beside the count, and don't offer more.
  const fewer = palette.length < count;
  $('count-help').textContent = fewer ? `This image has ${palette.length === 1 ? 'one colour' : `${palette.length} colours`}.` : '3 to 10.';
  // Cambric's stepper marks the ends of 3 to 10 itself (aria-disabled, so focus stays); more is off outright when the
  // image has no more colours to give.
  document.querySelector('[data-step="1"]').disabled = fewer;
  $('result').hidden = false;
  document.body.dataset.ready = 'true';
}

// The count in use: what's typed, held to 3 to 10 (0 or 2 give 3, 99 gives 10). An empty field or one that isn't a
// number keeps the count it had, so clearing the field to type a new number doesn't jump the palette.
let count = 6;
function clampCount() {
  const typed = $('count').value.trim();
  const n = Math.round(Number(typed));
  if (typed !== '' && Number.isFinite(n)) count = Math.min(10, Math.max(3, n));
  return count;
}

function showRamps() {
  if (!pixels || !$('ui').open) return;
  ramps ??= buildRamps(pixels);
  renderRamps(ramps);
}

const pct = (share) => (share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`);
// Black or white, whichever reads better on this colour.
const inkFor = (rgb) => (contrastRatio(rgb, [0, 0, 0]) >= contrastRatio(rgb, [255, 255, 255]) ? '#000000' : '#ffffff');

// Swatches: Cambric colour tiles in their large form, the hex on the colour in black or white. Under it the OKLCH
// value and the colour's share of the photo. Cambric's palette.js turns each fill into the button that copies the hex
// and says "Copied" in the tile; without it the hex can still be selected.
function renderPalette(colours) {
  $('palette').replaceChildren(
    ...colours.map((c) => {
      const li = el('li', 'cb-colour cb-colour-sample');
      const fill = el('button', 'cb-colour-fill');
      fill.type = 'button';
      fill.disabled = true;
      fill.style.setProperty('--cb-value-colour', c.hex);
      fill.style.setProperty('--cb-value-ink', inkFor(c.rgb));
      fill.setAttribute('aria-label', `Copy ${c.hex}`);
      fill.append(el('code', 'cb-colour-value', c.hex));
      const text = el('span', 'cb-colour-text');
      // OKLCH as L, C and H, each kept whole, so a narrow tile wraps between them and never inside a value.
      const [L, C, h] = c.oklch;
      const lch = el('span', 'cb-colour-name lch');
      lch.append(...[`L ${(L * 100).toFixed(1)}%`, `C ${C.toFixed(3)}`, `H ${h.toFixed(0)}`].flatMap((part, k) => [k ? ' ' : '', el('span', null, part)]));
      text.append(lch, el('span', 'cb-muted', `${pct(c.share)} of the photo`),
        el('span', 'cb-colour-said'));
      text.lastChild.setAttribute('aria-live', 'polite');
      li.append(fill, text);
      return li;
    }),
  );
}

// A small swatch beside a row or column name, so each hex in the grid's edges shows its colour.
const chip = (hex) => {
  const fill = el('span', 'cb-colour-fill');
  fill.style.setProperty('--cb-value-colour', hex);
  return fill;
};
const named = (th, hex) => { th.append(chip(hex), el('code', 'cb-colour-value', hex)); return th; };

// Contrast is the same either way round, so each pair shows once: rows 2…N against columns 1…N−1, lower triangle only.
// A Cambric colour matrix with text on the colour: each cell is the background with the row's colour as its text.
// LOCAL (Cambric declined it, 2026-12-20; keep until a second project needs it): the result sits under the cell in the page's
// own text, not on the colour, because a pair that fails can't be read.
function renderGrid(palette) {
  const table = $('grid');
  const head = document.createElement('tr');
  head.append(el('th', null));
  head.firstChild.append(el('span', 'cb-hidden', 'Text on background'));
  for (const bg of palette.slice(0, -1)) {
    const th = named(el('th'), bg.hex);
    th.scope = 'col';
    head.append(th);
  }
  const rows = palette.slice(1).map((fg, row) => {
    const tr = document.createElement('tr');
    const th = named(el('th'), fg.hex);
    th.scope = 'row';
    tr.append(th);
    palette.slice(0, -1).forEach((bg, col) => {
      const td = document.createElement('td');
      if (col <= row) {
        const ratio = contrastRatio(fg.rgb, bg.rgb);
        const level = wcagLevel(ratio);
        td.dataset.level = level;
        const fill = el('span', 'cb-colour-fill');
        fill.style.setProperty('--cb-value-colour', bg.hex);
        fill.style.setProperty('--cb-value-ink', fg.hex);
        fill.setAttribute('aria-hidden', 'true');
        fill.append(el('span', 'cb-colour-value', 'Aa'));
        td.append(fill, el('span', 'cb-colour-pass', `${ratioText(ratio)}:1, ${level}`));
        td.title = `${fg.hex} on ${bg.hex}: ${ratio.toFixed(2)}:1, ${level}`;
      }
      tr.append(td);
    });
    return tr;
  });
  table.replaceChildren(section('thead', [head]), section('tbody', rows));
}

// A head and a body, so Cambric's sticky row names also keep the corner above them.
const section = (tag, rows) => { const s = document.createElement(tag); s.append(...rows); return s; };

// Floor to one decimal so a ratio never looks like it passes when it doesn't.
const ratioText = (r) => (Math.floor(r * 10) / 10).toFixed(1);

// Ramps: a Cambric colour matrix, one ramp a row. Each step shows its hex in the text colour it's made for, with the
// result on the colour ("AA 5.9:1"). The heavy key frame marks the photo's own colour, or in a status ramp the step to
// use first. Each step is a button that copies its hex.
// LOCAL (Cambric declined it, 2026-12-20; keep until a second project needs it): one key frame serves both marks, and each step
// is a copy button the page wires itself (Cambric's matrix has one mark and its cells don't copy).
function renderRamps(ramps) {
  const table = $('ramps');
  const head = document.createElement('tr');
  head.append(el('th', null));
  head.firstChild.append(el('span', 'cb-hidden', 'Ramp'));
  for (const step of STEPS) {
    const th = el('th', null, String(step));
    th.scope = 'col';
    head.append(th);
  }
  const rows = ramps.flatMap((ramp, r) => {
    const tr = document.createElement('tr');
    // The status ramps get their own group, so nobody takes them for the photo's colours.
    const group = [];
    if (ramp.status && !ramps[r - 1]?.status) {
      const label = el('tr', 'group');
      const th = el('th', null, 'Status');
      th.scope = 'rowgroup';
      th.colSpan = STEPS.length + 1;
      label.append(th);
      group.push(label);
    }
    const th = el('th', null, ramp.name);
    th.scope = 'row';
    tr.append(th);
    for (const s of ramp.steps) {
      const td = document.createElement('td');
      if (s.isKey || s.isMain) td.className = 'cb-colour-key';
      const ink = s.ink === 'black' ? '#000000' : '#ffffff';
      const level = wcagLevel(s.contrast);
      const fill = el('button', 'cb-colour-fill');
      fill.type = 'button';
      fill.style.setProperty('--cb-value-colour', s.hex);
      fill.style.setProperty('--cb-value-ink', ink);
      const pass = el('span', 'cb-colour-pass', `${level} ${ratioText(s.contrast)}:1`);
      fill.append(el('code', 'cb-colour-value', s.hex), pass);
      fill.setAttribute('aria-label', `Copy ${s.hex}: ${s.ink} text ${ratioText(s.contrast)} to 1, ${level}`
        + (s.isKey ? ', the photo’s own colour' : '') + (s.isMain ? ', the step to use first' : ''));
      fill.title = `${ramp.name} ${s.step}: ${s.hex}. ${s.ink === 'black' ? 'Black' : 'White'} text ${s.contrast.toFixed(2)}:1 (${level})`
        + (s.moved ? '. Moved from the even lightness step to reach AA.' : '')
        + (s.isMain ? '. The step to use first: for badges and buttons.' : '') + '. Copy hex';
      fill.addEventListener('click', () => copy(s.hex, s.hex, (words) => {
        pass.textContent = words;
        setTimeout(() => { pass.textContent = `${level} ${ratioText(s.contrast)}:1`; }, 1500);
      }));
      td.append(fill);
      tr.append(td);
    }
    return [...group, tr];
  });
  table.replaceChildren(section('thead', [head]), section('tbody', rows));
}

// Export: the swatches, or the ramps. Built from what's on screen, saved from memory.
const TOKENS = {
  palette: () => graphicTokens(palette),
  ramps: () => uiTokens(ramps ?? []),
};

function download(what) {
  const blob = new Blob([toDtcg(TOKENS[what]())], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${what}.tokens.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Copy text and say how it went: where the copy was asked for (show), and once to screen readers.
async function copy(text, label, show) {
  let words = 'Copied';
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    words = 'Couldn’t copy';
  }
  show(words);
  $('announce').textContent = words === 'Copied' ? `Copied ${label}` : words;
}

// Export: an inline message beside the buttons says what was copied, then goes.
for (const b of document.querySelectorAll('[data-copy]')) {
  const label = b.textContent;
  const message = b.parentElement.querySelector('.cb-inlinemessage');
  b.addEventListener('click', () => copy(toCss(TOKENS[b.dataset.copy]()), label.replace(/^Copy /, ''), (words) => {
    message.querySelector('span').textContent = words === 'Copied' ? `Copied ${label.replace(/^Copy /, '')}` : words;
    message.hidden = false;
    clearTimeout(message.timer);
    message.timer = setTimeout(() => { message.hidden = true; }, 3000);
  }));
}
for (const b of document.querySelectorAll('[data-download]')) b.addEventListener('click', () => download(b.dataset.download));

$('contrast').addEventListener('toggle', () => { if ($('contrast').open) renderGrid(palette); });
$('ui').addEventListener('toggle', showRamps);

$('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
for (const input of sampleInputs) input.addEventListener('change', () => { if (input.checked) loadImage(input.dataset.sample, input); });
$('count').addEventListener('input', render);
// Once the field is left, show the count actually used (typing 20 gives 10).
$('count').addEventListener('change', () => { $('count').value = clampCount(); });
// Minus and plus are Cambric's stepper (vendor/cambric/js/stepper.js). A drop anywhere on the page is Cambric's upload
// (data-drop="page"): it hands the file to the input, which fires the change above.
