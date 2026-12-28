// Cambric: Truncate, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: hides Show more when the text fits in its lines anyway, and shows it again when a narrower screen cuts it.
// Without this Show more is always there; opening it on text that already fits changes nothing.
each(".cb-truncate", box => {
  const text = box.querySelector(":scope > .cb-truncate-text");
  const more = box.querySelector(":scope > .cb-truncate-more");
  if (!text || !more) return;
  const fit = () => { if (!more.open) more.hidden = text.scrollHeight <= text.clientHeight + 1; };
  new ResizeObserver(fit).observe(text);
  fit();
});
})();
