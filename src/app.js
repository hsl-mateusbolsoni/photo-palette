// Page logic: swatches first, then contrast, ramps and export when asked for. Everything happens on this device: the photo
// is read from the file the user picks, drawn to a canvas and never sent anywhere.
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
  const url = URL.createObjectURL(file);
  const img = $('photo');
  img.src = url;
  try {
    await img.decode();
  } catch {
    showError('This photo couldn’t be read. Try saving it as a JPEG first.');
    return;
  }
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
  const count = Math.min(10, Math.max(3, Number($('count').value) || 6));
  palette = extractPalette(pixels, { count });
  renderPalette(palette);
  if ($('contrast').open) renderGrid(palette);
  $('result').hidden = false;
  document.body.dataset.ready = 'true';
}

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
      button.textContent = c.hex;
      button.title = `${oklchText(c.oklch)}, ${pct(c.share)} of the photo. Click to copy.`;
      button.setAttribute('aria-label', `${c.hex}, ${pct(c.share)} of the photo. Copy hex`);
      button.addEventListener('click', () => flash(button, c.hex, c.hex));
      li.append(button);
      return li;
    }),
  );
}

function renderGrid(palette) {
  const table = $('grid');
  const head = document.createElement('tr');
  head.append(document.createElement('th'));
  for (const bg of palette) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.innerHTML = `<i></i>${bg.hex}`;
    th.firstChild.style.background = bg.hex;
    head.append(th);
  }
  const rows = palette.map((fg) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.innerHTML = `<i></i>${fg.hex}`;
    th.firstChild.style.background = fg.hex;
    tr.append(th);
    for (const bg of palette) {
      const td = document.createElement('td');
      if (fg === bg) {
        td.className = 'same';
      } else {
        const ratio = contrastRatio(fg.rgb, bg.rgb);
        const level = wcagLevel(ratio);
        td.style.background = bg.hex;
        td.style.color = fg.hex;
        td.dataset.level = level;
        td.innerHTML = `<span class="aa">Aa</span><span class="badge">${ratioText(ratio)} ${level}</span>`;
        td.title = `${fg.hex} on ${bg.hex}: ${ratio.toFixed(2)}:1, ${level}`;
      }
      tr.append(td);
    }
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
      td.innerHTML = `<b>${s.hex}</b>`
        + `<span class="badge" data-level="${wcagLevel(onWhite)}">W ${ratioText(onWhite)}</span>`
        + `<span class="badge" data-level="${wcagLevel(onBlack)}">B ${ratioText(onBlack)}</span>`;
      td.title = `${ramp.name} ${s.step}: ${s.hex}. White text ${onWhite.toFixed(2)}:1 (${wcagLevel(onWhite)}), black text ${onBlack.toFixed(2)}:1 (${wcagLevel(onBlack)})`;
      tr.append(td);
    }
    return tr;
  });
  table.replaceChildren(head, ...rows);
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
$('count').addEventListener('input', render);

const drop = $('drop');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  loadFile(e.dataTransfer.files[0]);
});
