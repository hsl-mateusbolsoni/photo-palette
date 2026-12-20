// Cambric: Tooltip, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: Escape hides a shown tip until the pointer or focus leaves (WCAG 1.4.13). The tip works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const t of document.querySelectorAll(".cb-tooltip:hover, .cb-tooltip:has(:focus-visible)")) {
    t.classList.add("cb-is-dismissed");
    const clear = () => t.classList.remove("cb-is-dismissed");
    t.addEventListener("mouseleave", clear, { once: true });
    t.addEventListener("focusout", clear, { once: true });
  }
});
// On a touch screen, holding the button shows its name for a moment; letting go then doesn't press it.
let tipHeld = null;
document.addEventListener("pointerdown", e => {
  const tip = e.pointerType === "touch" && e.target.closest(".cb-tooltip");
  document.querySelectorAll(".cb-tooltip.cb-is-held").forEach(t => t.classList.remove("cb-is-held"));
  if (!tip) return;
  const on = new AbortController(), o = { signal: on.signal, capture: true };
  const wait = setTimeout(() => { tipHeld = tip; tip.classList.add("cb-is-held"); }, 500);
  const end = () => {
    clearTimeout(wait);
    on.abort();
    if (tipHeld !== tip) return;
    setTimeout(() => { tipHeld = null; }, 50);
    setTimeout(() => tip.classList.remove("cb-is-held"), 1500);
  };
  document.addEventListener("pointerup", end, o);
  document.addEventListener("pointercancel", end, o);
});
document.addEventListener("click", e => { if (tipHeld && tipHeld.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener("contextmenu", e => { if (e.target.closest(".cb-tooltip.cb-is-held, .cb-tooltip:active") && matchMedia("(hover: none)").matches) e.preventDefault(); });
})();
