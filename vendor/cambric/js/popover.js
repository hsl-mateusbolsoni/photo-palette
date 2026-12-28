// Cambric: Popover, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// A list that rose from the bottom follows a finger that pulls its head down, and closes past a quarter of its height or
// on a quick flick; otherwise it goes back up.
const pullDown = (head, sheet, close) => {
  let from = null, pulled = 0, speed = 0, then = 0;
  head.addEventListener("pointerdown", e => {
    if (e.button) return;
    from = e.clientY; pulled = speed = 0; then = e.timeStamp;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  head.addEventListener("pointermove", e => {
    if (from === null) return;
    const now = Math.max(0, e.clientY - from);
    speed = (now - pulled) / Math.max(1, e.timeStamp - then);
    pulled = now; then = e.timeStamp;
    sheet.style.translate = `0 ${pulled}px`;
  });
  const letGo = e => {
    if (from === null) return;
    from = null;
    sheet.style.transition = "";
    if (e.type === "pointercancel" || (pulled < sheet.offsetHeight / 4 && speed < 0.5)) { sheet.style.translate = ""; return; }
    sheet.style.translate = "0 100%";
    Promise.allSettled(sheet.getAnimations().map(a => a.finished)).then(() => { close(); sheet.style.translate = ""; });
  };
  head.addEventListener("pointerup", letGo);
  head.addEventListener("pointercancel", letGo);
};

// Optional: on a phone a popover rises from the bottom of the screen, over a veil, with a handle that pulls it down. A
// press on the veil closes it and does nothing else. Lists that a field opens have scripts of their own.
each(".cb-popover[popover]", pop => {
  if (pop.popover !== "auto" || pop.matches(".cb-treeselect-panel, .cb-date-pop")) return;
  const pull = document.createElement("div"), up = () => pull.isConnected && pop.matches(":popover-open");
  pull.className = "cb-popover-pull";
  pull.setAttribute("aria-hidden", "true");
  pullDown(pull, pop, () => pop.hidePopover());
  pop.addEventListener("beforetoggle", e => {
    if (e.newState !== "open" || getComputedStyle(pop).getPropertyValue("--cb-popover-up").trim() !== "1") return;
    pop.prepend(pull);
    pop.classList.add("cb-rise", "cb-popover-up");
  });
  pop.addEventListener("toggle", e => {
    if (e.newState !== "closed") return;
    pull.remove();
    pop.classList.remove("cb-rise", "cb-popover-up");
  });
  document.addEventListener("pointerdown", e => {
    if (!up() || pop.contains(e.target)) return;
    const stop = c => { c.preventDefault(); c.stopPropagation(); };
    document.addEventListener("click", stop, { capture: true, once: true });
    addEventListener("pointerup", () => setTimeout(() => document.removeEventListener("click", stop, true), 400), { once: true });
  }, true);
  addEventListener("resize", () => { if (up() && getComputedStyle(pop).getPropertyValue("--cb-popover-up").trim() !== "1") pop.hidePopover(); });
});
})();
