// Cambric: Date range, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: presets fill both dates in place instead of sending the form, and an end before the start shows the
// error at once. Preset values: "last-7" (the last N days, today included) or "month" (this month so far).
// Put data-today="YYYY-MM-DD" on the fieldset to count from a fixed day. Without this, the server does both.
(() => {
  const day = d => d.toISOString().slice(0, 10);
  const check = range => {
    const [from, to] = range.querySelectorAll("input[type=date]");
    if (!from || !to) return; // not both boxes: nothing to compare
    const error = range.querySelector(".cb-daterange-error");
    const wrong = Boolean(from.value && to.value && to.value < from.value);
    if (wrong) to.setAttribute("aria-invalid", "true");
    else to.removeAttribute("aria-invalid");
    if (!error) return;
    error.hidden = !wrong;
    const ids = (to.getAttribute("aria-describedby") || "").split(" ").filter(id => id && id !== error.id);
    if (wrong) ids.push(error.id);
    if (ids.length) to.setAttribute("aria-describedby", ids.join(" "));
    else to.removeAttribute("aria-describedby");
  };
  document.addEventListener("change", e => {
    const range = e.target.closest(".cb-daterange");
    if (range && e.target.type === "date") check(range);
  });
  document.addEventListener("click", e => {
    const preset = e.target.closest(".cb-daterange-presets button");
    const range = preset && preset.closest(".cb-daterange");
    if (!range || preset.disabled) return;
    const [from, to] = range.querySelectorAll("input[type=date]");
    if (!from || !to) return;
    const now = new Date();
    const today = range.dataset.today ? new Date(range.dataset.today + "T00:00:00Z") : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    if (isNaN(today)) return; // data-today that isn't a date
    const start = new Date(today);
    const last = /^last-(\d+)$/.exec(preset.value);
    if (last) start.setUTCDate(start.getUTCDate() - Number(last[1]) + 1);
    else if (preset.value === "month") start.setUTCDate(1);
    else return;
    e.preventDefault();
    from.value = day(start);
    to.value = day(today);
    check(range);
  });
})();
})();
