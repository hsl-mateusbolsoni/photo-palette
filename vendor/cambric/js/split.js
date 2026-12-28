// Cambric: Split, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Where icons.svg is, for the icons a script adds: as the page's own icons say, or beside components.js.
const iconsAt = (script => () => document.querySelector('use[href*="icons.svg#"]')?.getAttribute("href").split("#")[0] ||
  (script ? script.replace(/(js\/)?[^/]*$/, "icons.svg") : "icons.svg"))(document.currentScript?.src);
// Set up each matching element once: those on the page now, and any added later by a script.
const each = (() => {
  const runs = [];
  new MutationObserver(records => {
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) for (const run of runs) run(n);
  }).observe(document.documentElement, { childList: true, subtree: true });
  return (selector, setup) => {
    const done = new WeakSet();
    let count = 0;
    const run = root => {
      const found = root.matches && root.matches(selector) ? [root] : [];
      for (const el of [...found, ...root.querySelectorAll(selector)]) {
        if (done.has(el)) continue;
        done.add(el);
        // One element a part can't set up (markup it doesn't expect) is reported, and must not stop the rest of the page's parts.
        try { setup(el, count++); } catch (err) { console.error(err, el); }
      }
    };
    runs.push(run);
    run(document);
  };
})();

// Optional: when a row's details open by their address (#id), that row becomes the selected one. The split works without this.
{
  const sync = () => {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {} // a mangled address (%E0%A4%A) is looked up as written
    const pane = id && document.getElementById(id);
    if (!pane || !pane.classList.contains("cb-split-pane")) return;
    for (const row of pane.closest(".cb-split").querySelectorAll(".cb-split-row")) {
      const li = row.closest("li");
      if (row.getAttribute("href") === "#" + pane.id) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");
    }
  };
  addEventListener("hashchange", sync);
  sync();
}
// Optional: a split with .cb-split-resize gets a handle between its sides (the WAI-ARIA Window Splitter pattern). Drag it,
// or focus it and press Left or Right to move it a step (Shift for a bigger step), Home for the narrowest list and
// End for the widest. The list's width, a share of the split, is remembered on this device under the list's id.
// Without this script the split keeps its set width and no handle shows.
each(".cb-split.cb-split-resize", split => {
  const list = split.querySelector(":scope > .cb-split-list");
  const detail = split.querySelector(":scope > .cb-split-detail");
  if (!list || !detail || split.querySelector(":scope > .cb-split-handle")) return;
  const MIN = 20, MAX = 60;
  const key = "cb-split:" + (list.id || "list");
  const handle = document.createElement("div");
  handle.className = "cb-split-handle";
  handle.setAttribute("role", "separator");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-valuemin", MIN);
  handle.setAttribute("aria-valuemax", MAX);
  handle.tabIndex = 0;
  if (list.id) handle.setAttribute("aria-controls", list.id);
  handle.setAttribute("aria-label", list.getAttribute("aria-label") || "List width");
  split.insertBefore(handle, detail);
  const set = (share, keep) => {
    share = Math.round(Math.min(MAX, Math.max(MIN, share)));
    split.style.setProperty("--cb-split-at", share + "%");
    handle.setAttribute("aria-valuenow", share);
    handle.setAttribute("aria-valuetext", "List " + share + "% of the width");
    if (keep) try { localStorage.setItem(key, share); } catch (e) {}
  };
  let saved = NaN;
  try { saved = parseFloat(localStorage.getItem(key)); } catch (e) {}
  set(saved >= MIN ? saved : list.getBoundingClientRect().width / split.getBoundingClientRect().width * 100, false);
  const now = () => parseFloat(handle.getAttribute("aria-valuenow"));
  handle.addEventListener("keydown", e => {
    const rtl = getComputedStyle(split).direction === "rtl";
    const step = e.shiftKey ? 10 : 2;
    const moves = { ArrowLeft: rtl ? step : -step, ArrowRight: rtl ? -step : step };
    if (e.key in moves) set(now() + moves[e.key], true);
    else if (e.key === "Home") set(MIN, true);
    else if (e.key === "End") set(MAX, true);
    else return;
    e.preventDefault();
  });
  handle.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("cb-is-press");
    e.preventDefault();
  });
  handle.addEventListener("pointermove", e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const box = split.getBoundingClientRect();
    const from = getComputedStyle(split).direction === "rtl" ? box.right - e.clientX : e.clientX - box.left;
    set(from / box.width * 100, false);
  });
  const done = e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    handle.releasePointerCapture(e.pointerId);
    handle.classList.remove("cb-is-press");
    set(now(), true);
  };
  handle.addEventListener("pointerup", done);
  handle.addEventListener("pointercancel", done);
});
})();
