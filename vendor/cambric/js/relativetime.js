// Cambric: Relative time, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: keeps each <time class="cb-relativetime" data-write="..."> right as it ages, rewriting its words once a minute
// from its datetime, the way the system writes times (its Writing page):
//   exact: 14:32 today, Tue 14:32 within six days, 3 Mar this year, 3 Mar 2025 before that. Never "ago".
//   day:   today, 14:02 today, then the date in words: Wednesday 16 March, with the year when it isn't this one.
//   words: just now, 5 minutes ago within the hour, today, 14:02, yesterday, then 14 Apr (and the year when it isn't this one).
// Without this, or without data-write, the words stay as the server wrote them.
const relativeDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const relativeMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const relativeWrite = (el, now = new Date()) => {
  const when = new Date(el.getAttribute("datetime"));
  if (Number.isNaN(when.getTime())) return;
  const two = n => String(n).padStart(2, "0");
  const clock = `${two(when.getHours())}:${two(when.getMinutes())}`;
  const start = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((start(now) - start(when)) / 864e5); // whole days back; rounding absorbs a clock change
  const year = when.getFullYear() === now.getFullYear() ? "" : ` ${when.getFullYear()}`;
  const short = `${when.getDate()} ${relativeMonths[when.getMonth()].slice(0, 3)}${year}`;
  const minutes = Math.trunc((now - when) / 6e4); // whole minutes: 5 minutes ago until it is 6
  const count = n => `${n} minute${n === 1 ? "" : "s"}`;
  let words;
  switch (el.dataset.write) {
    case "exact":
      words = days === 0 ? clock : Math.abs(days) < 7 ? `${relativeDays[when.getDay()].slice(0, 3)} ${clock}` : short;
      break;
    case "day":
      words = days === 0 ? `today, ${clock}` : `${relativeDays[when.getDay()]} ${when.getDate()} ${relativeMonths[when.getMonth()]}${year}`;
      break;
    case "words":
      words = minutes === 0 ? "just now" : minutes > 0 && minutes < 60 ? `${count(minutes)} ago` : minutes < 0 && minutes > -60 ? `in ${count(-minutes)}`
        : days === 0 ? `today, ${clock}` : days === 1 ? "yesterday" : days === -1 ? "tomorrow" : short;
      break;
    default:
      return;
  }
  if (el.textContent !== words) el.textContent = words;
};
each("time.cb-relativetime[data-write]", el => relativeWrite(el));
const relativeTick = () => {
  document.querySelectorAll("time.cb-relativetime[data-write]").forEach(el => relativeWrite(el));
  setTimeout(relativeTick, 60000);
};
setTimeout(relativeTick, 60000);
})();
