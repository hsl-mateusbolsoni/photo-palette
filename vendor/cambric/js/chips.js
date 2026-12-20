// Cambric: Filter chips, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a press flips a chip on or off, and Clear all turns every chip in its row off. Each change sends a
// "change" event from the row, so the page can narrow its list. Chips in the docs' States grid (.cb-is-*) stay put.
document.addEventListener("click", e => {
  const row = e.target.closest(".cb-chips");
  if (!row) return;
  const chip = e.target.closest(".cb-chip:not([class*='cb-is-'])");
  const clear = e.target.closest(".cb-chips-clear");
  if (chip && !chip.disabled) {
    chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
  } else if (clear) {
    for (const c of row.querySelectorAll(".cb-chip[aria-pressed='true']:not([class*='cb-is-'])")) c.setAttribute("aria-pressed", "false");
  } else return;
  row.dispatchEvent(new Event("change", { bubbles: true }));
});
})();
