// Cambric: Checkbox, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a checkbox with data-all ticks or unticks every other box in its group (its fieldset or table), and shows
// whether all, some or none of them are ticked. Boxes that can't be used, or in a row that's hidden, are left alone. Without the script each box
// works on its own and the all box does nothing.
(() => {
  const members = all => [...(all.closest("table, fieldset, [role=group]") || document).querySelectorAll('input[type="checkbox"]:not([data-all])')].filter(b => !b.disabled && !b.closest("[hidden]"));
  const sync = all => {
    const boxes = members(all), on = boxes.filter(b => b.checked).length;
    all.checked = on > 0 && on === boxes.length;
    all.indeterminate = on > 0 && on < boxes.length;
    all.closest(".cb-checkbox")?.classList.remove("cb-is-mixed");
  };
  const alls = () => document.querySelectorAll('.cb-checkbox input[data-all]');
  document.addEventListener("change", e => {
    const box = e.target;
    if (!box.matches?.('input[type="checkbox"]')) return;
    if (box.matches("[data-all]")) {
      members(box).forEach(b => { b.checked = box.checked; });
      box.indeterminate = false;
      box.closest(".cb-checkbox")?.classList.remove("cb-is-mixed");
      return;
    }
    alls().forEach(all => { if (members(all).includes(box)) sync(all); });
  });
  const start = () => alls().forEach(sync);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
})();
