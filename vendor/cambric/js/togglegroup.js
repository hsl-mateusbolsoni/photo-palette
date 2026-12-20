// Cambric: Toggle group, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a press flips a toggle's aria-pressed, and the group sends a "change" event so the page can apply it.
// A group inside a toolbar is left to toolbar.js, which flips it already. Copies in the docs' States grid (.cb-is-*) stay put.
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".cb-togglegroup > button[aria-pressed]:not([class*='cb-is-'])");
  if (!b || b.disabled || b.closest(".cb-toolbar")) return;
  b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
  b.parentElement.dispatchEvent(new Event("change", { bubbles: true }));
});
})();
