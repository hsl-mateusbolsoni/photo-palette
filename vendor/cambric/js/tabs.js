// Cambric: Tabs, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the tab list form (role="tablist"). Only the chosen tab is a Tab stop; the arrow keys move along the row
// and choose as they go, Home and End jump to the ends, and tabs that can't be used are skipped. Each tab shows its own
// panel (aria-controls) and hides the others. Without this every panel shows, one after another. The radio form needs none of it.
each(".cb-tabs[role='tablist']", list => {
  const tabs = () => [...list.querySelectorAll("[role='tab']")];
  const usable = () => tabs().filter(t => !t.disabled && t.getAttribute("aria-disabled") !== "true");
  const panel = tab => document.getElementById(tab.getAttribute("aria-controls"));
  const choose = (tab, focus) => {
    for (const t of tabs()) {
      const on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      const p = panel(t);
      if (p) p.hidden = !on;
    }
    if (focus) tab.focus();
  };
  choose(tabs().find(t => t.getAttribute("aria-selected") === "true") || usable()[0] || tabs()[0], false);
  list.addEventListener("click", e => {
    const tab = e.target.closest("[role='tab']");
    if (tab && list.contains(tab) && usable().includes(tab)) choose(tab, true);
  });
  list.addEventListener("keydown", e => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const all = usable(), at = all.indexOf(e.target);
    if (at < 0) return;
    e.preventDefault();
    const back = (e.key === "ArrowLeft") !== (getComputedStyle(list).direction === "rtl");
    const next = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (at + (back ? -1 : 1) + all.length) % all.length;
    choose(all[next], true);
  });
});
})();
