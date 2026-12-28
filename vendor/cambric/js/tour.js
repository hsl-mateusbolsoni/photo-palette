// Cambric: Tour, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: turns the inline hints that share a data-tour name into a tour that shows one at a time. A button with
// data-tour-start="<name>" (hidden until this runs) starts it. Each hint floats beside the element its data-target
// names, which gets a ring; Back and Next (data-tour-go) move, the last hint's Done and the end button end it, and so
// does Escape. On a phone the page dims round the element, and a pointer joins the hint to it. The page stays usable
// and focus is never trapped: focus moves to each hint so it is read, Tab goes on
// from there, and when the tour ends focus returns to the button that started it.
const tourHints = name => [...document.querySelectorAll(".cb-tour")].filter(h => h.dataset.tour === name);
let tourNow = null;
const tourLight = document.createElement("div");
tourLight.className = "cb-tour-light";
tourLight.popover = "manual";
const tourPoint = document.createElement("span");
tourPoint.className = "cb-tour-point";
for (const part of [tourLight, tourPoint]) part.setAttribute("aria-hidden", "true");
const tourAim = () => { // the pointer, at the side of the hint that faces the target
  if (!tourNow?.target) return;
  const { hint, target } = tourNow, h = hint.getBoundingClientRect(), t = target.getBoundingClientRect();
  const above = h.bottom <= t.top + 1, rtl = getComputedStyle(hint).direction === "rtl";
  const at = t.width < 64 ? t.left + t.width / 2 : rtl ? t.right - 32 : t.left + 32;
  hint.classList.toggle("cb-tour-above", above);
  hint.classList.toggle("cb-tour-off", !above && h.top < t.bottom - 1);
  hint.style.setProperty("--cb-tour-at", `${Math.min(h.width - 24, Math.max(24, at - h.left))}px`);
};
for (const kind of ["scroll", "resize"]) addEventListener(kind, () => requestAnimationFrame(tourAim), { capture: true, passive: true });
const tourEnd = () => {
  if (!tourNow) return;
  const { hint, target, from } = tourNow;
  tourNow = null;
  const inside = hint.contains(document.activeElement); // only take focus back if it was in the hint
  if (hint.matches(":popover-open")) hint.hidePopover();
  if (tourLight.matches(":popover-open")) tourLight.hidePopover();
  tourLight.remove();
  if (target) target.classList.remove("cb-tour-target");
  if (from && inside) from.focus();
};
const tourShow = (name, at, from) => {
  const hints = tourHints(name);
  const hint = hints[at];
  if (!hint) return tourEnd();
  if (tourNow) {
    tourNow.target?.classList.remove("cb-tour-target");
    if (tourNow.hint !== hint && tourNow.hint.matches(":popover-open")) tourNow.hint.hidePopover();
  }
  const target = document.getElementById(hint.dataset.target || "");
  tourNow = { name, at, hint, target, from: from || tourNow?.from };
  if (target) {
    target.classList.add("cb-tour-target");
    target.scrollIntoView({ block: getComputedStyle(hint).getPropertyValue("--cb-tour-dims").trim() === "1" ? "center" : "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  if (target) {
    if (!tourLight.isConnected) document.body.append(tourLight);
    if (!tourLight.matches(":popover-open")) tourLight.showPopover(); // first, so the hint lies over it
    hint.append(tourPoint);
  } else if (tourLight.matches(":popover-open")) tourLight.hidePopover();
  if (!hint.matches(":popover-open")) hint.showPopover();
  hint.focus({ preventScroll: true });
  tourAim();
};
each(".cb-tour[data-tour]", hint => {
  if (hint.classList.contains("cb-is-open")) return;
  hint.popover = "manual";
  hint.tabIndex = -1;
  for (const part of hint.querySelectorAll(".cb-tour-foot, .cb-tour-end")) part.hidden = false;
  hint.addEventListener("click", e => {
    const go = e.target.closest("[data-tour-go], .cb-tour-end");
    if (!go || !tourNow || tourNow.hint !== hint) return;
    const way = go.dataset.tourGo;
    if (way === "next") tourShow(tourNow.name, tourNow.at + 1);
    else if (way === "back") tourShow(tourNow.name, Math.max(0, tourNow.at - 1));
    else tourEnd();
  });
});
each("[data-tour-start]", button => {
  button.hidden = false;
  button.addEventListener("click", () => tourShow(button.dataset.tourStart, 0, button));
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !tourNow || e.defaultPrevented) return;
  e.preventDefault();
  tourEnd();
});
})();
