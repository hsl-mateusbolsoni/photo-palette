// Cambric: Input, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: each .cb-input-clear shows while its box has something in it, and a press empties the box and puts the
// cursor back in it. Without this the button stays hidden.
const inputClear = button => {
  const input = button.parentElement.querySelector("input");
  if (input) button.hidden = !input.value || input.disabled || input.readOnly;
};
each(".cb-input-clear", inputClear);
document.addEventListener("input", e => {
  const button = e.target.closest?.(".cb-input-affix")?.querySelector(".cb-input-clear");
  if (button) inputClear(button);
});
document.addEventListener("click", e => {
  const button = e.target.closest?.(".cb-input-clear");
  if (!button) return;
  const input = button.parentElement.querySelector("input");
  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});
})();
