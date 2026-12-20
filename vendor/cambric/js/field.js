// Cambric: Field, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a character count (.cb-field-count with data-max) under an input or textarea says how many are left as
// people type, and how many too many past the limit. Screen readers hear it once typing pauses, not at every key.
// Without the script the count's own words stay, such as "Up to 80 characters".
(() => {
  const say = n => n >= 0 ? `${n} character${n === 1 ? "" : "s"} left` : `${-n} character${n === -1 ? "" : "s"} too many`;
  const timers = new WeakMap();
  const update = (count, control, announce) => {
    const left = Number(count.dataset.max) - [...control.value].length;
    count.textContent = say(left);
    count.classList.toggle("cb-is-over", left < 0);
    if (!announce) return;
    let live = count.nextElementSibling;
    if (!live || !live.matches(".cb-field-count-live")) {
      live = document.createElement("span");
      live.className = "cb-hidden cb-field-count-live";
      live.setAttribute("aria-live", "polite");
      count.after(live);
    }
    clearTimeout(timers.get(count));
    timers.set(count, setTimeout(() => { live.textContent = say(left); }, 1000));
  };
  const pair = control => {
    const count = control.closest(".cb-field")?.querySelector(".cb-field-count[data-max]");
    return count && control.matches("input, textarea") ? count : null;
  };
  document.addEventListener("input", e => { const c = pair(e.target); if (c) update(c, e.target, true); });
  const start = () => document.querySelectorAll(".cb-field-count[data-max]").forEach(c => {
    const control = c.closest(".cb-field")?.querySelector("input, textarea");
    if (control) update(c, control, false);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
})();
