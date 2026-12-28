// Cambric: Week plan, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: where a week plan has no room for its columns, a row of days sits above the lists, and they hold one day at a
// time, opening on today (or the first day). A row with nothing that day says "Free"; data-free on the plan says it in
// other words. It follows bookings the page adds or moves. Without this the lists hold the whole week.
each(".cb-schedule", plan => {
  const days = [...plan.querySelectorAll(".cb-schedule-days li")];
  if (!days.length) return;
  const row = document.createElement("div");
  row.className = "cb-schedule-pick";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Day");
  let on = Math.max(0, days.findIndex(d => d.matches("[aria-current]")));
  const buttons = days.map((day, n) => {
    const b = document.createElement("button"), [name, ...date] = day.textContent.trim().split(/\s+/), strong = document.createElement("strong");
    b.type = "button";
    strong.textContent = date.join(" ");
    b.append(name, " ", strong);
    if (day.matches("[aria-current]")) b.setAttribute("aria-current", "date");
    b.addEventListener("click", () => { on = n; show(); });
    return b;
  });
  const show = () => {
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === on));
    for (const list of plan.querySelectorAll(".cb-schedule-items")) {
      let busy = false;
      for (const item of list.querySelectorAll(".cb-schedule-item")) {
        const style = getComputedStyle(item), from = Number(style.getPropertyValue("--cb-from")) || 1, length = Number(style.getPropertyValue("--cb-for")) || 1;
        const here = from <= on + 1 && on + 1 < from + length;
        item.toggleAttribute("data-off", !here);
        busy = busy || here;
      }
      if (busy) list.removeAttribute("data-free"); else list.setAttribute("data-free", plan.dataset.free || "Free");
    }
  };
  row.append(...buttons);
  plan.prepend(row);
  show();
  // Where the row slides, it opens with the chosen day in view.
  new ResizeObserver((_, watch) => {
    if (!row.clientWidth) return;
    const day = buttons[on].getBoundingClientRect(), box = row.getBoundingClientRect();
    row.scrollLeft += day.left + day.width / 2 - box.left - box.width / 2;
    watch.disconnect();
  }).observe(row);
  new MutationObserver(show).observe(plan, { childList: true, subtree: true, attributeFilter: ["style"] });
});
})();
