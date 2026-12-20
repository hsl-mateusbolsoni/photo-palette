// Cambric: Hover card, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: Escape hides a shown card until the pointer or focus leaves (WCAG 1.4.13). The card works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const c of document.querySelectorAll(".cb-hovercard:hover, .cb-hovercard:has(:focus-visible)")) {
    c.classList.add("cb-is-dismissed");
    const clear = () => c.classList.remove("cb-is-dismissed");
    c.addEventListener("mouseleave", clear, { once: true });
    c.addEventListener("focusout", clear, { once: true });
  }
});
})();
