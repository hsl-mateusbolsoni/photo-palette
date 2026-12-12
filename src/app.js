// Page logic for both modes and the export. Everything happens on this device: the photo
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
  render();
}

function render() {
  if (!pixels) return;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  $('graphic').hidden = mode !== 'graphic';
  $('count-control').hidden = mode !== 'graphic';
  $('ui').hidden = mode !== 'ui';
  $('mode-hint').textContent = mode === 'graphic'
    ? 'A few distinct colours that feel like the photo.'
    : 'Tonal ramps for an interface, built from the photo’s key colours.';
  if (mode === 'graphic') {
    const count = Math.min(10, Math.max(3, Number($('count').value) || 6));
    const palette = extractPalette(pixels, { count });
    renderPalette(palette);
    renderGrid(palette);
    renderExport(graphicTokens(palette), 'graphic');
  } else {
    const ramps = buildRamps(pixels);
    renderRamps(ramps);
    renderExport(uiTokens(ramps), 'ui');
  }
  $('result').hidden = false;
  document.body.dataset.ready = 'true';
}

const pct = (share) => (share < 0.01 ? '<1%' : `${Math.round(share * 100)}%`);
const oklchText = ([L, C, h]) => `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${h.toFixed(0)})`;
// Black or white, whichever reads better on this colour.
const inkFor = (rgb) => (contrastRatio(rgb, [0, 0, 0]) >= contrastRatio(rgb, [255, 255, 255]) ? '#000' : '#fff');

function renderPalette(palette) {
  const list = $('palette');
  list.replaceChildren(
    ...palette.map((c) => {
      const li = document.createElement('li');
      li.style.background = c.hex;
      li.style.color = inkFor(c.rgb);
      li.innerHTML = `<b>${c.hex}</b><span>${oklchText(c.oklch)}</span><span>${pct(c.share)} of the photo</span>`;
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

const EXPORT_HINT = {
  graphic: 'The palette above, named color.palette.1 to color.palette.N from light to dark.',
  ui: 'Every ramp step above, named color.<ramp>.<step>, for example color.primary.500.',
};
let exportMode = 'graphic';

function renderExport(tokens, mode) {
  exportMode = mode;
  $('export-hint').textContent = EXPORT_HINT[mode];
  $('export-json').textContent = toDtcg(tokens);
  $('export-css').textContent = toCss(tokens);
}

const FILES = {
  'export-json': { ext: 'tokens.json', type: 'application/json' },
  'export-css': { ext: 'css', type: 'text/css' },
};

// Saved straight from memory: nothing is sent anywhere.
function download(id) {
  const blob = new Blob([$(id).textContent], { type: FILES[id].type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `palette-${exportMode}.${FILES[id].ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copy(button) {
  const text = $(button.dataset.copy).textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Couldn’t copy';
  }
  setTimeout(() => { button.textContent = 'Copy'; }, 1500);
}

for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', () => copy(b));
for (const b of document.querySelectorAll('[data-download]')) b.addEventListener('click', () => download(b.dataset.download));

for (const radio of document.querySelectorAll('input[name="mode"]')) radio.addEventListener('change', render);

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
