// Page logic: swatches first, then contrast, ramps and export when asked for. Everything happens on this device: the photo
// is read from the file the user picks (or a sample saved with the page), drawn to a canvas and never sent anywhere.
import { extractPalette, contrastRatio, wcagLevel } from './color.js';
import { buildRamps, STEPS } from './ramps.js';
import { graphicTokens, uiTokens, toDtcg, toCss } from './tokens.js';

const MAX_SIDE = 256; // Enough pixels for colour; keeps extraction fast.

const $ = (id) => document.getElementById(id);
let pixels = null;

function showError(message) {
  $('error').textContent = message;
  $('error').hidden = !message;
}

async function loadFile(file) {
  showError('');
  if (!file || !file.type.startsWith('image/')) {
    showError('That file isn’t an image. Try a JPEG, PNG or WebP photo.');
    return;
  }
  await loadImage(URL.createObjectURL(file), null);
}

// Samples: a few photos saved with the page (samples/CREDITS.md), so there's a palette to play with on arrival.
// They're the page's own files, so loading one sends nothing anywhere either.
const sampleButtons = [...document.querySelectorAll('[data-sample]')];
let loads = 0;

async function loadImage(src, sample) {
  showError('');
  for (const b of sampleButtons) b.setAttribute('aria-pressed', String(b === sample));
  $('credit').hidden = !sample;
  if (sample) {
    $('credit-link').textContent = sample.dataset.by;
    $('credit-link').href = sample.dataset.page;
  }
  const img = $('photo');
  img.alt = sample ? sample.querySelector('img').alt : 'The photo the palette comes from';
  img.src = src;
  const mine = ++loads; // a newer choice wins over one still decoding
  try {
    await img.decode();
  } catch {
    if (mine !== loads) return;
    showError('This photo couldn’t be read. Try saving it as a JPEG first.');
    return;
  }
  if (mine !== loads) return;
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  pixels = ctx.getImageData(0, 0, w, h).data;
  ramps = null;
  render();
  showRamps();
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
  $('result').hidden = false;
  document.body.dataset.ready = 'true';
}

const clampCount = () => Math.min(10, Math.max(3, Math.round(Number($('count').value)) || 6));

function showRamps() {
  if (!pixels || !$('ui').open) return;
  ramps ??= buildRamps(pixels);
  renderRamps(ramps);
}

const pct = (share) => (share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`);
const oklchText = ([L, C, h]) => `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${h.toFixed(0)})`;
// Black or white, whichever reads better on this colour.
const inkFor = (rgb) => (contrastRatio(rgb, [0, 0, 0]) >= contrastRatio(rgb, [255, 255, 255]) ? '#000' : '#fff');

function renderPalette(colours) {
  $('palette').replaceChildren(
    ...colours.map((c) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.style.background = c.hex;
      button.style.color = inkFor(c.rgb);
      const hex = document.createElement('b');
      hex.textContent = c.hex;
      const value = document.createElement('span');
      value.textContent = oklchText(c.oklch);
      const share = document.createElement('span');
      share.textContent = `${pct(c.share)} of photo`;
      button.append(hex, value, share);
      button.setAttribute('aria-label', `${c.hex}, ${oklchText(c.oklch)}, ${pct(c.share)} of the photo. Copy hex`);
      button.addEventListener('click', () => flash(hex, c.hex, c.hex));
      li.append(button);
      return li;
    }),
  );
}

// Contrast is the same either way round, so each pair shows once: rows 2…N against columns 1…N−1, lower triangle only.
function renderGrid(palette) {
  const table = $('grid');
  const head = document.createElement('tr');
  head.append(document.createElement('th'));
  for (const bg of palette.slice(0, -1)) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.innerHTML = `<i></i>${bg.hex}`;
    th.firstChild.style.background = bg.hex;
    head.append(th);
  }
  const rows = palette.slice(1).map((fg, row) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.innerHTML = `<i></i>${fg.hex}`;
    th.firstChild.style.background = fg.hex;
    tr.append(th);
    palette.slice(0, -1).forEach((bg, col) => {
      const td = document.createElement('td');
      if (col <= row) {
        const ratio = contrastRatio(fg.rgb, bg.rgb);
        const level = wcagLevel(ratio);
        td.style.background = bg.hex;
        td.style.color = fg.hex;
        td.dataset.level = level;
        td.innerHTML = `<span class="aa">Aa</span><span class="badge">${ratioText(ratio)} ${level}</span>`;
        td.title = `${fg.hex} on ${bg.hex}: ${ratio.toFixed(2)}:1, ${level}`;
      }
      tr.append(td);
    });
    return tr;
  });
  table.replaceChildren(head, ...rows);
}

// Floor to one decimal so a ratio never looks like it passes when it doesn't.
const ratioText = (r) => (Math.floor(r * 10) / 10).toFixed(1);

function renderRamps(ramps) {
  const table = $('ramps');
  const head = document.createElement('tr');
  head.append(document.createElement('th'));
  for (const step of STEPS) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = step;
    head.append(th);
  }
  const rows = ramps.map((ramp) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = ramp.name;
    tr.append(th);
    for (const s of ramp.steps) {
      const td = document.createElement('td');
      td.style.background = s.hex;
      td.style.color = inkFor(s.rgb);
      if (s.isKey) td.className = 'key';
      const onWhite = contrastRatio(s.rgb, [255, 255, 255]);
      const onBlack = contrastRatio(s.rgb, [0, 0, 0]);
      td.innerHTML = `<b>${s.hex}</b>${rampBadge('W', onWhite)}${rampBadge('B', onBlack)}`;
      td.title = `${ramp.name} ${s.step}: ${s.hex}. White text ${onWhite.toFixed(2)}:1 (${wcagLevel(onWhite)}), black text ${onBlack.toFixed(2)}:1 (${wcagLevel(onBlack)})`;
      tr.append(td);
    }
    return tr;
  });
  table.replaceChildren(head, ...rows);
}

// Body text needs AA; anything less is marked × rather than struck through, so the number stays readable.
function rampBadge(ink, ratio) {
  const level = wcagLevel(ratio);
  const miss = level === 'Fail' || level === 'AA Large';
  return `<span class="badge" data-level="${level}">${ink} ${ratioText(ratio)}${miss ? ' ×' : ''}</span>`;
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

// Copy text, say so on the button for a moment, then put its label back.
async function flash(button, text, label) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Couldn’t copy';
  }
  setTimeout(() => { button.textContent = label; }, 1500);
}

for (const b of document.querySelectorAll('[data-copy]')) {
  const label = b.textContent;
  b.addEventListener('click', () => flash(b, toCss(TOKENS[b.dataset.copy]()), label));
}
for (const b of document.querySelectorAll('[data-download]')) b.addEventListener('click', () => download(b.dataset.download));

$('contrast').addEventListener('toggle', () => { if ($('contrast').open) renderGrid(palette); });
$('ui').addEventListener('toggle', showRamps);

// DOS theme: Mono (dark) or Paper (light), so the colours can be judged on both.
for (const radio of document.querySelectorAll('input[name="theme"]')) {
  radio.addEventListener('change', () => { document.documentElement.dataset.theme = radio.value; });
}

$('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
for (const b of sampleButtons) b.addEventListener('click', () => loadImage(b.dataset.sample, b));
$('count').addEventListener('input', render);
// Once the field is left, show the count actually used (typing 20 gives 10).
$('count').addEventListener('change', () => { $('count').value = clampCount(); });

// Drop anywhere: the whole window takes the photo. Without this, a drop that misses a small target makes the
// browser open the image in this tab, replacing the page and the palette.
const holdsFile = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
let dragDepth = 0; // dragenter/dragleave fire for every child, so count them
const setDropping = (on) => document.body.classList.toggle('dropping', on);
document.addEventListener('dragenter', (e) => { if (holdsFile(e)) { dragDepth += 1; setDropping(true); } });
document.addEventListener('dragleave', (e) => { if (holdsFile(e) && --dragDepth <= 0) { dragDepth = 0; setDropping(false); } });
document.addEventListener('dragover', (e) => { if (holdsFile(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
document.addEventListener('drop', (e) => {
  if (!holdsFile(e)) return;
  e.preventDefault();
  dragDepth = 0;
  setDropping(false);
  loadFile(e.dataTransfer.files[0]);
});

// Open on the first sample, unless a photo was already chosen while it loaded.
if (!pixels && sampleButtons.length) loadImage(sampleButtons[0].dataset.sample, sampleButtons[0]);
