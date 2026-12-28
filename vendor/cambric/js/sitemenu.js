// Cambric: Site menu, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: a site menu's panels open one at a time, and Escape, a press outside, or Tab moving on past a panel closes
// it. Escape returns focus to the panel's word. Without this, groups sharing a name="" still open one at a time in
// browsers that know it, and each panel closes from its own word.
const sitemenuGroups = nav => [...nav.querySelectorAll("details.cb-sitemenu-group:not(.cb-is-open)")];
const sitemenuFloats = group => getComputedStyle(group.querySelector(".cb-sitemenu-panel")).position === "absolute";
each(".cb-sitemenu", nav => {
  nav.addEventListener("toggle", e => {
    if (!e.target.matches("details.cb-sitemenu-group") || !e.target.open) return;
    for (const g of sitemenuGroups(nav)) if (g !== e.target && g.open) g.open = false;
  }, true);
  // Tab moving out of an open panel and its word closes it, where the panel floats over the page; folded into the
  // column on a narrow screen it stays open, as any section of the column would.
  nav.addEventListener("focusout", e => {
    const group = e.target.closest("details.cb-sitemenu-group");
    if (!group || !group.open || group.classList.contains("cb-is-open") || group.contains(e.relatedTarget)) return;
    if (e.relatedTarget && sitemenuFloats(group)) group.open = false;
  });
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const group = e.target.closest && e.target.closest("details.cb-sitemenu-group[open]:not(.cb-is-open)");
  if (!group) return;
  e.preventDefault();
  group.open = false;
  group.querySelector(":scope > summary")?.focus();
});
document.addEventListener("click", e => {
  for (const g of document.querySelectorAll("details.cb-sitemenu-group[open]:not(.cb-is-open)")) {
    if (!g.contains(e.target) && sitemenuFloats(g)) g.open = false;
  }
});
})();
