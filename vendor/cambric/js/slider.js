// Cambric: Slider, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: keeps the number beside a slider current while it moves, and says how far along the thumb is
// (--cb-slider-at) for systems that fill the track up to it. Without this, the number shows where it started.
// A bar slider's number can also be typed: double-click it, or press Enter on the slider; Enter keeps the number,
// Escape puts the old one back, and leaving the field keeps it. The input's data-unit is written after the number.
const dsSliderAt = r => {
  const n = (r.value - (r.min || 0)) / ((r.max || 100) - (r.min || 0));
  r.style.setProperty("--cb-slider-at", n * 100 + "%");
  r.style.setProperty("--cb-slider-n", n);
  const out = r.closest(".cb-slider")?.querySelector("output");
  if (out) out.value = r.value + (r.dataset.unit || "");
};
document.addEventListener("input", e => { if (e.target.type === "range") dsSliderAt(e.target); });
document.querySelectorAll(".cb-slider input[type=range]").forEach(dsSliderAt);
const dsSliderType = r => {
  const bar = r.closest(".cb-slider-bar"), out = bar?.querySelector("output");
  if (!out || r.disabled || bar.querySelector(".cb-slider-type")) return;
  const f = document.createElement("input");
  Object.assign(f, { type: "number", className: "cb-slider-type", min: r.min, max: r.max, step: r.step || 1, value: r.value });
  f.setAttribute("aria-label", (bar.querySelector(".cb-slider-label")?.textContent || "Value") + ", type a number");
  out.hidden = true;
  out.after(f);
  f.focus();
  f.select();
  let done = false;
  const close = keep => {
    if (done) return;
    done = true;
    if (keep && f.value !== "") {
      const lo = +(r.min || 0), hi = +(r.max || 100);
      r.value = Math.min(hi, Math.max(lo, +f.value));
      r.dispatchEvent(new Event("input", { bubbles: true }));
      r.dispatchEvent(new Event("change", { bubbles: true }));
    }
    f.remove();
    out.hidden = false;
    r.focus();
  };
  f.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); close(true); }
    if (e.key === "Escape") { e.preventDefault(); close(false); }
  });
  f.addEventListener("blur", () => close(true));
};
document.addEventListener("dblclick", e => {
  const out = e.target.closest?.(".cb-slider-bar output");
  if (out) dsSliderType(out.closest(".cb-slider-bar").querySelector("input[type=range]"));
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.type === "range" && e.target.closest(".cb-slider-bar")) { e.preventDefault(); dsSliderType(e.target); }
});
})();
