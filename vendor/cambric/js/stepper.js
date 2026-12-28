// Cambric: Number stepper, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the minus and plus buttons step the number by its step, kept between its min and max. At the min the
// minus button, and at the max the plus button, is marked aria-disabled: it looks unavailable and does nothing, but
// keeps focus, so pressing it until it stops never drops focus to the page. Typing in the box updates them too.
const stepperBounds = stepper => {
  const input = stepper.querySelector("input");
  if (!input) return;
  const n = Number(input.value);
  const at = { "-1": input.min !== "" && input.value !== "" && n <= Number(input.min),
               "1": input.max !== "" && input.value !== "" && n >= Number(input.max) };
  for (const b of stepper.querySelectorAll("button[data-step]")) {
    if (b.disabled) continue;
    if (at[Math.sign(Number(b.dataset.step))]) b.setAttribute("aria-disabled", "true");
    else b.removeAttribute("aria-disabled");
  }
};
each(".cb-stepper", stepperBounds);
document.addEventListener("input", e => { const s = e.target.closest && e.target.closest(".cb-stepper"); if (s) stepperBounds(s); });
document.addEventListener("click", e => {
  const btn = e.target.closest(".cb-stepper button[data-step]");
  if (!btn || btn.getAttribute("aria-disabled") === "true") return;
  const input = btn.closest(".cb-stepper").querySelector("input");
  if (!input || input.readOnly || input.disabled) return;
  const step = Number(input.step) || 1, dir = Number(btn.dataset.step);
  let n = (Number(input.value) || 0) + step * dir;
  if (input.min !== "") n = Math.max(n, Number(input.min));
  if (input.max !== "") n = Math.min(n, Number(input.max));
  input.value = n;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
});
})();
