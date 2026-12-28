// Cambric: One-time code, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: draws a box for each character of a one-time code behind the same input, which keeps the label, the focus,
// the typing, the paste and the phone's offer of the code from a message. The count comes from maxlength (6 if none);
// maxlength itself goes, so a pasted "123 456" or "ABCD-EFGH" isn't cut short before the space or dash is taken out.
// With inputmode="numeric" only digits stay. The caret stays at the end, so the next character always goes in the next box. Without this it is
// one input. Copies in the docs' States grid (.cb-is-*) stay put.
each("input.cb-otp:not([class*='cb-is-'])", input => {
  const count = input.maxLength > 0 ? input.maxLength : 6;
  input.removeAttribute("maxlength");
  const wrap = Object.assign(document.createElement("span"), { className: "cb-otp-split" });
  wrap.style.setProperty("--cb-otp-count", count);
  const boxes = Object.assign(document.createElement("span"), { className: "cb-otp-boxes" });
  boxes.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) boxes.append(Object.assign(document.createElement("span"), { className: "cb-input cb-otp-box" }));
  input.before(wrap);
  wrap.append(input, boxes);
  const digits = input.inputMode === "numeric";
  const end = () => { if (document.activeElement === input) input.setSelectionRange(input.value.length, input.value.length); };
  const draw = () => {
    const value = input.value, on = document.activeElement === input;
    [...boxes.children].forEach((b, i) => {
      b.textContent = value[i] || "";
      b.classList.toggle("cb-is-focus", on && i === Math.min(value.length, count - 1));
      b.classList.toggle("cb-is-invalid", input.getAttribute("aria-invalid") === "true");
      b.classList.toggle("cb-is-disabled", input.disabled);
    });
  };
  const clean = () => {
    const kept = (digits ? input.value.replace(/\D/g, "") : input.value.replace(/[\s\-\u2010-\u2015\u2212]/g, "")).slice(0, count);
    if (kept !== input.value) input.value = kept;
  };
  input.addEventListener("input", () => { clean(); end(); draw(); });
  for (const type of ["focus", "blur", "click", "keyup"]) input.addEventListener(type, () => { requestAnimationFrame(end); draw(); });
  new MutationObserver(draw).observe(input, { attributes: true, attributeFilter: ["aria-invalid", "disabled"] });
  clean();
  draw();
});
})();
