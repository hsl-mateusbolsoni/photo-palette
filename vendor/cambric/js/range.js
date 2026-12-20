// Cambric: Range slider, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: keeps a range slider's two handles from crossing, fills the bar between them and writes both numbers.
// Without this, both handles still move, the bar shows no fill and the numbers stay at their start.
const dsRange = (box, moved) => {
  const [from, to] = box.querySelectorAll("input[type=range]");
  if (!from || !to) return;
  if (+from.value > +to.value) (moved === to ? to : from).value = moved === to ? from.value : to.value;
  const min = +from.min || 0, span = (+from.max || 100) - min;
  box.style.setProperty("--cb-range-from", (from.value - min) / span);
  box.style.setProperty("--cb-range-to", (to.value - min) / span);
  from.style.zIndex = moved === from ? 1 : "";  // the handle last moved sits on top, so two at one place can both be reached
  const out = box.querySelector("output");
  if (out) out.value = `${from.value}–${to.value}${out.dataset.unit ? " " + out.dataset.unit : ""}`;
};
document.addEventListener("input", e => {
  const box = e.target.closest?.(".cb-range");
  if (box && e.target.type === "range") dsRange(box, e.target);
});
document.querySelectorAll(".cb-range").forEach(box => dsRange(box));
})();
