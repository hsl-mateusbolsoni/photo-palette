// Page logic for Graphic mode. Everything happens on this device: the photo
// is read from the file the user picks, drawn to a canvas and never sent anywhere.
import { extractPalette, contrastRatio, wcagLevel } from './color.js';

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
  const count = Math.min(10, Math.max(3, Number($('count').value) || 6));
  const palette = extractPalette(pixels, { count });
  renderPalette(palette);
  renderGrid(palette);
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
        // Floor to one decimal so a ratio never looks like it passes when it doesn't.
        td.innerHTML = `<span class="aa">Aa</span><span class="badge">${(Math.floor(ratio * 10) / 10).toFixed(1)} ${level}</span>`;
        td.title = `${fg.hex} on ${bg.hex}: ${ratio.toFixed(2)}:1, ${level}`;
      }
      tr.append(td);
    }
    return tr;
  });
  table.replaceChildren(head, ...rows);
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
