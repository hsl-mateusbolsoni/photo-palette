// Cambric: Calendar, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the calendar becomes one Tab stop, and arrow keys move between days: Left and Right a day, Up and Down
// a week, Home and End to the ends of the week. Disabled days are skipped. Without this, every day is its own Tab stop.
each(".cb-calendar", cal => {
  if (cal.closest(".cb-date-pop")) return; // the date box's calendar moves its own focus, from month to month too
  const cells = [...cal.querySelectorAll("tbody td")];
  const days = [...cal.querySelectorAll("tbody .cb-calendar-day")];
  const at = i => (cells[i] && cells[i].querySelector(".cb-calendar-day")) || null;
  const open = d => d && !d.disabled && !d.classList.contains("cb-is-disabled");
  const start = days.find(d => open(d) && d.getAttribute("aria-pressed") === "true")
    || days.find(d => open(d) && d.getAttribute("aria-current") === "date") || days.find(open);
  if (!start) return;
  const stop = d => { for (const x of days) x.tabIndex = x === d ? 0 : -1; };
  stop(start);
  cal.addEventListener("focusin", e => { if (days.includes(e.target)) stop(e.target); });
  cal.addEventListener("keydown", e => {
    const i = cells.findIndex(c => c.contains(e.target));
    if (i < 0 || !days.includes(e.target)) return;
    const col = i % 7;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -1, End: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    let to = null;
    if (e.key === "Home" || e.key === "End") {
      // The open day furthest along the week in that direction.
      for (let j = i + move, n = 1; n <= (move < 0 ? col : 6 - col); j += move, n++) if (open(at(j))) to = at(j);
    } else {
      // The nearest open day in that direction, past any disabled ones.
      for (let j = i + move; j >= 0 && j < cells.length; j += move) if (open(at(j))) { to = at(j); break; }
    }
    if (to) to.focus();
  });
});
})();
