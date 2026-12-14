// Page logic: swatches first, then contrast, ramps and export when asked for. Everything happens on this device: the photo
// is read from the file the user picks (or a sample saved with the page), drawn to a canvas and never sent anywhere.
import { extractPalette, contrastRatio, wcagLevel } from './color.js';
import { buildRamps, STEPS } from './ramps.js';
import { graphicTokens, uiTokens, toDtcg, toCss } from './tokens.js';
import { pickSamples } from './samples.js';

const MAX_SIDE = 256; // Enough pixels for colour; keeps extraction fast.

const $ = (id) => document.getElementById(id);
let pixels = null;

function showError(message) {
  $('error-text').textContent = message;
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

// Samples: a random 6 of the 30 photos saved with the page (src/samples.js), to try before choosing one's own.
// Only their thumbnails load until one is picked: the page opens on the picker alone.
// They're the page's own files, so loading one sends nothing anywhere either.
const sampleButtons = pickSamples().map((s) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.sample = `samples/${s.name}.jpg`;
  b.dataset.by = s.by;
  b.dataset.page = s.page;
  b.setAttribute('aria-pressed', 'false');
  const thumb = new Image(120, 80);
  thumb.src = `samples/${s.name}-thumb.jpg`;
  thumb.alt = s.alt;
  b.append(thumb);
  const li = document.createElement('li');
  li.append(b);
  $('samples').append(li);
  return b;
});
let loads = 0;

// Loading: a DOS progress bar with its stage, shown only if reading takes longer than a blink (a cached sample is
// instant, and a flash of "Loading" would be noise). Two honest stages: fetching and decoding the photo, then
// finding its colours, which runs here on the page's own thread.
const STAGES = ['Loading the photo', 'Finding its colours'];
let showStatus = 0;
function setStage(i) {
  $('status-bar').style.setProperty('--dos-value', String((i + 1) / (STAGES.length + 1)));
  $('status-text').textContent = `${i + 1}/${STAGES.length} ${STAGES[i]}`; // count first: it never wraps off alone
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

async function loadImage(src, sample) {
  showError('');
  startLoading();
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
    stopLoading();
    // A sample is the page's own file, so a failure there is the connection, not the photo.
    showError(sample
      ? 'That sample didn’t load. Check your connection, or choose a photo of your own: those work offline.'
      : 'This photo couldn’t be read. Try saving it as a JPEG first.');
    return;
  }
  if (mine !== loads) return;
  // A very small image (an icon, a pixel test) would preview as a sliver: show it larger, as sharp pixels.
  img.classList.toggle('small', Math.max(img.naturalWidth, img.naturalHeight) < 120);
  // Once a photo of their own is in, the samples have done their job: they go and don't come back this visit.
  if (!sample) document.querySelector('.samples').hidden = true;
  setStage(1);
  await nextPaint(); // let the stage show before the colour maths holds the thread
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
  stopLoading();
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
  document.querySelector('[data-step="-1"]').disabled = count <= 3;
  document.querySelector('[data-step="1"]').disabled = count >= 10 || fewer;
  // With a palette on screen, the result is the point: choosing again becomes the secondary action.
  const choose = document.querySelector('.drop .dos-button');
  choose.classList.remove('dos-button-primary');
  choose.textContent = 'Choose another photo';
  $('result').hidden = false;
  document.body.dataset.ready = 'true';
  layoutPalette();
}

// Swatches sit in balanced rows of equal tiles: as few rows as fit, then as few columns as fill them, so the
// last row is never one stretched tile (size would read as importance). 4 on a phone is 2+2; 10 on a desktop 5+5.
const tileProbe = Object.assign(document.createElement('div'), { className: 'tile-probe' });
document.body.append(tileProbe);
function layoutPalette() {
  const list = $('palette');
  const n = list.children.length;
  if (!n) return;
  const fit = Math.max(1, Math.floor(list.clientWidth / tileProbe.offsetWidth));
  const rows = Math.ceil(n / fit);
  list.style.setProperty('--cols', String(Math.ceil(n / rows)));
}
new ResizeObserver(layoutPalette).observe($('palette'));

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
      // OKLCH as three short lines (L, C, H), so a value never breaks in the middle on a narrow tile.
      const [L, C, h] = c.oklch;
      const value = document.createElement('span');
      value.className = 'lch';
      value.textContent = `L ${(L * 100).toFixed(1)}%\nC ${C.toFixed(3)}\nH ${h.toFixed(0)}`;
      const share = document.createElement('span');
      share.textContent = pct(c.share);
      button.append(hex, value, share);
      button.title = 'Copy hex';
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
        // A miss recedes (the ratio alone, in grey) so the passes can be scanned; "Fail" is still said aloud.
        td.innerHTML = `<span class="aa" aria-hidden="true">Aa</span><span class="badge">${ratioText(ratio)}`
          + (level === 'Fail' ? '<span class="dos-hidden"> Fail</span>' : ` ${level}`) + '</span>';
        td.title = `${fg.hex} on ${bg.hex}: ${ratio.toFixed(2)}:1, ${level}`;
      }
      tr.append(td);
    });
    return tr;
  });
  table.replaceChildren(section('thead', [head]), section('tbody', rows));
}

// A head and a body, so DOS's sticky row names also keep the corner above them.
const section = (tag, rows) => { const el = document.createElement(tag); el.append(...rows); return el; };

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
  const rows = ramps.flatMap((ramp, r) => {
    const tr = document.createElement('tr');
    // The status ramps get their own group, so nobody takes them for the photo's colours.
    const group = [];
    if (ramp.status && !ramps[r - 1]?.status) {
      const label = document.createElement('tr');
      label.className = 'group';
      const th = document.createElement('th');
      th.scope = 'rowgroup';
      th.colSpan = STEPS.length + 1;
      th.textContent = 'Status';
      label.append(th);
      group.push(label);
    }
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = ramp.name;
    tr.append(th);
    for (const s of ramp.steps) {
      const td = document.createElement('td');
      td.style.background = s.hex;
      td.style.color = s.ink;
      if (s.isKey) td.className = 'key';
      if (s.isMain) td.className = 'main';
      const letter = s.ink === 'black' ? 'B' : 'W';
      // Sighted: "B 19.2". Read aloud: which text colour, the ratio, and whether it's the photo's or the main step.
      const said = `, ${s.ink} text ${ratioText(s.contrast)} to 1` + (s.isKey ? ', the photo’s own colour' : '') + (s.isMain ? ', main step' : '');
      // Each step copies its hex when pressed, the same as a swatch.
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `<b>${s.hex}</b><span class="badge" aria-hidden="true">${letter} ${ratioText(s.contrast)}</span><span class="dos-hidden">${said}. Copy hex</span>`;
      button.title = `${ramp.name} ${s.step}: ${s.hex}. ${s.ink === 'black' ? 'Black' : 'White'} text ${s.contrast.toFixed(2)}:1 (${wcagLevel(s.contrast)})`
        + (s.moved ? '. Moved from the even lightness step to reach AA.' : '')
        + (s.isMain ? '. The main step: use it for badges and buttons.' : '') + '. Copy hex';
      const hex = button.querySelector('b');
      button.addEventListener('click', () => flash(hex, s.hex, s.hex));
      td.append(button);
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

// Copy text, say so on the button for a moment, then put its label back.
async function flash(button, text, label) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Couldn’t copy';
  }
  // Screen readers don't hear a label change on a swatch (its aria-label stays), so say it in a status line too.
  $('announce').textContent = button.textContent === 'Copied' ? `Copied ${label}` : 'Couldn’t copy';
  setTimeout(() => { button.textContent = label; }, 1500);
}

for (const b of document.querySelectorAll('[data-copy]')) {
  const label = b.textContent;
  b.addEventListener('click', () => flash(b, toCss(TOKENS[b.dataset.copy]()), label));
}
for (const b of document.querySelectorAll('[data-download]')) b.addEventListener('click', () => download(b.dataset.download));

$('contrast').addEventListener('toggle', () => { if ($('contrast').open) renderGrid(palette); });
$('ui').addEventListener('toggle', showRamps);

$('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
for (const b of sampleButtons) b.addEventListener('click', () => loadImage(b.dataset.sample, b));
$('count').addEventListener('input', render);
// The stepper's minus and plus (a DOS stepper; this page doesn't load DOS's components.js for just this).
for (const b of document.querySelectorAll('.dos-stepper [data-step]')) {
  b.addEventListener('click', () => {
    const input = $('count');
    if (b.dataset.step === '1') input.stepUp(); else input.stepDown();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}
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

