// Cambric: Colour picker, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: shows each colour picker's hex field and keeps the swatches, the colour well and the field in step.
// Picking a swatch moves the well and the field to its colour; using the well or typing a full hex picks the swatch
// with that colour, or Other, whose square and value take the new colour. A hex that isn't six digits is marked
// wrong when people leave the field, with the line under it saying so. Without this the field stays hidden, and the
// swatches and the well each still work: a form gets the chosen swatch, or "other" and the well's colour.
{
  const hex = v => {
    const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(v).trim());
    if (!m) return null;
    const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
    return "#" + h.toUpperCase();
  };
  const parts = picker => ({
    radios: [...picker.querySelectorAll(".cb-swatch input[type=radio]")],
    other: picker.querySelector(".cb-colourpicker-other input[type=radio]"),
    well: picker.querySelector(".cb-colourpicker-well input[type=color]"),
    field: picker.querySelector(".cb-colourpicker-hex input"),
    error: picker.querySelector(".cb-colourpicker-error"),
  });
  // Pick the swatch whose colour this is, or Other with the colour, and move the well and the field to it.
  const show = (picker, colour, from) => {
    const p = parts(picker);
    const same = p.radios.find(r => r !== p.other && hex(r.value) === colour);
    const pick = same || p.other;
    if (pick && !pick.disabled) pick.checked = true;
    if (p.other && !same) {
      p.other.value = colour;
      p.other.closest(".cb-swatch")?.style.setProperty("--cb-value-colour", colour);
    }
    if (p.well && from !== p.well) p.well.value = colour.toLowerCase();
    if (p.field && from !== p.field) p.field.value = colour;
    if (p.field) mark(picker, false);
  };
  const mark = (picker, wrong) => {
    const p = parts(picker);
    if (wrong) p.field.setAttribute("aria-invalid", "true");
    else p.field.removeAttribute("aria-invalid");
    if (p.error) p.error.hidden = !wrong;
  };
  each(".cb-colourpicker", picker => {
    const p = parts(picker);
    if (p.field) p.field.closest(".cb-colourpicker-hex").hidden = false;
    const chosen = p.radios.find(r => r.checked && r !== p.other);
    if (p.field && p.well && p.field.getAttribute("aria-invalid") !== "true") p.field.value = hex(chosen ? chosen.value : p.well.value) || p.field.value;
  });
  document.addEventListener("change", e => {
    const picker = e.target.closest && e.target.closest(".cb-colourpicker");
    if (!picker) return;
    const p = parts(picker);
    if (e.target.type === "radio" && e.target !== p.other && hex(e.target.value)) show(picker, hex(e.target.value), e.target);
    else if (e.target === p.other && p.well) show(picker, hex(p.well.value), e.target);
    else if (e.target === p.field) {
      const colour = hex(p.field.value);
      if (colour) show(picker, colour);
      else mark(picker, p.field.value.trim() !== "");
    }
  });
  document.addEventListener("input", e => {
    const picker = e.target.closest && e.target.closest(".cb-colourpicker");
    if (!picker) return;
    const p = parts(picker);
    if (e.target === p.well) show(picker, hex(p.well.value), p.well);
    else if (e.target === p.field && /^#?[0-9a-f]{6}$/i.test(p.field.value.trim())) show(picker, hex(p.field.value), p.field);
  });
}
})();
