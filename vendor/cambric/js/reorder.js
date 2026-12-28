// Cambric: Reorder, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: shows the reorder handles and their help line, and makes them work. Drag a handle, or focus it and press
// Up or Down (or Alt+Up, Alt+Down). The new place is read out in a live region. Without this the list keeps its order.
each(".cb-reorder", list => {
  for (const h of list.querySelectorAll(".cb-reorder-handle[hidden]")) {
    h.hidden = false;
    for (const id of (h.getAttribute("aria-describedby") || "").split(/\s+/)) {
      const help = id && document.getElementById(id);
      if (help) help.hidden = false;
    }
  }
  const say = Object.assign(document.createElement("p"), { className: "cb-hidden" });
  say.setAttribute("aria-live", "polite");
  list.after(say);
  const rows = () => [...list.children];
  const fixed = li => !!li.querySelector(".cb-reorder-handle:disabled");
  const name = li => (li.querySelector(".cb-reorder-text") || li).textContent.trim();
  const moved = li => { say.textContent = `${name(li)}: moved to ${rows().indexOf(li) + 1} of ${rows().length}.`; };
  const clear = () => { for (const li of rows()) li.classList.remove("cb-is-drop-before", "cb-is-drop-after", "cb-is-dragging"); };

  list.addEventListener("keydown", e => {
    const h = e.target.closest(".cb-reorder-handle");
    if (!h || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    const li = h.closest("li"), to = e.key === "ArrowUp" ? li.previousElementSibling : li.nextElementSibling;
    if (!to || fixed(to)) return;
    e.key === "ArrowUp" ? to.before(li) : to.after(li);
    h.focus();
    moved(li);
  });

  // Dragging: the row stays put on the tint; the drop line shows where it will land. A fixed row can't be passed.
  let drag = null;
  list.addEventListener("pointerdown", e => {
    const h = e.target.closest(".cb-reorder-handle");
    if (!h || h.disabled || e.button !== 0) return;
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    drag = { li: h.closest("li"), h, at: undefined };
    drag.li.classList.add("cb-is-dragging");
  });
  list.addEventListener("pointermove", e => {
    if (!drag) return;
    const all = rows();
    let lo = all.indexOf(drag.li), hi = lo;
    while (lo > 0 && !fixed(all[lo - 1])) lo--;
    while (hi < all.length - 1 && !fixed(all[hi + 1])) hi++;
    const span = all.slice(lo, hi + 1), last = span[span.length - 1];
    const next = span.find(li => { const r = li.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    for (const li of all) li.classList.remove("cb-is-drop-before", "cb-is-drop-after");
    if (next) drag.at = next === drag.li || next.previousElementSibling === drag.li ? undefined : { before: next };
    else drag.at = last === drag.li ? undefined : { after: last };
    if (drag.at) (drag.at.before || drag.at.after).classList.add(drag.at.before ? "cb-is-drop-before" : "cb-is-drop-after");
  });
  const drop = e => {
    if (!drag) return;
    const { li, h, at } = drag;
    drag = null;
    clear();
    if (e.type === "pointerup" && at) {
      at.before ? at.before.before(li) : at.after.after(li);
      moved(li);
    }
    h.focus();
  };
  list.addEventListener("pointerup", drop);
  list.addEventListener("pointercancel", drop);
});
})();
