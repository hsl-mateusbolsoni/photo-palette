// Cambric: Stacked column chart, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// In a chart that slides on a phone (.cb-chart-slide), bring a place across into view.
const slideOf = plot => { const s = plot.closest(".cb-chart-slide"); return s && s.scrollWidth > s.clientWidth ? s : null; };
const slideTo = (plot, x) => {
  const s = slideOf(plot), r = s?.getBoundingClientRect();
  if (r && (x < r.left + 44 || x > r.right - 44)) s.scrollBy({ left: x - (r.left + r.right) / 2, behavior: "instant" });
};
// Read a chart's values: a note beside the mark under the pointer, or picked with the arrow keys (Home and End jump to the
// ends, Escape hides it). Under a finger it is a line above the chart, there only until the finger lifts. The words come from the table under the chart, or from the mark.
const readMarks = (plot, { box, count, from, spot, words, pick, slider = true, across = 1, down = -1 }) => {
  const note = document.createElement("div");
  note.className = "cb-chart-note";
  note.hidden = true;
  note.setAttribute("aria-hidden", "true");
  box.classList.add("cb-chart-read");
  box.append(note);
  plot.classList.add("cb-chart-touch");
  let at = -1, touched = false;
  const say = i => {
    const [name, ...values] = words(i);
    return name + (name ? ": " : "") + values.map(([v, n]) => v + (n ? " " + n : "")).join(", ");
  };
  const hide = () => { note.hidden = true; box.classList.remove("cb-is-reading"); pick(-1); };
  const show = (i, finger = false) => {
    at = Math.max(0, Math.min(count - 1, i));
    const [name, ...values] = words(at);
    const line = (v, n) => { const el = document.createElement("span"), b = document.createElement("strong"); b.textContent = v; el.append(b, n ? " " + n : ""); return el; };
    note.replaceChildren(...(values.length === 1 ? [line(values[0][0], values[0][1] || name)] : [name, ...values.map(v => line(...v))]));
    note.hidden = false;
    box.classList.add("cb-is-reading");
    pick(at);
    if (slider) { plot.setAttribute("aria-valuenow", at + 1); plot.setAttribute("aria-valuetext", say(at)); }
    note.style.left = note.style.top = "";
    note.classList.toggle("cb-chart-note-above", finger);
    if (finger) {
      // It covers what is above the chart for that moment, on the same background.
      let under = box;
      while (under.parentElement && getComputedStyle(under).backgroundColor === "rgba(0, 0, 0, 0)") under = under.parentElement;
      note.style.background = getComputedStyle(under).backgroundColor;
      if (note.getBoundingClientRect().top >= 0) return;
      note.classList.remove("cb-chart-note-above"); // no room above: beside the mark
    }
    note.style.background = "";
    const edge = box.getBoundingClientRect(), [x, y] = spot(at), w = note.offsetWidth, h = note.offsetHeight;
    note.style.left = Math.max(0, Math.min(edge.width - w, x - edge.left - w / 2)) + "px";
    note.style.top = (y - h - 10 < 0 ? y - edge.top + 14 : y - edge.top - h - 10) + "px";
  };
  plot.tabIndex = 0;
  if (slider) {
    plot.setAttribute("role", "slider");
    plot.setAttribute("aria-valuemin", 1);
    plot.setAttribute("aria-valuemax", count);
    plot.setAttribute("aria-valuenow", count);
    plot.setAttribute("aria-valuetext", say(count - 1));
  }
  const point = e => { touched = e.pointerType === "touch"; const i = from(e); if (i >= 0) show(i, touched); else hide(); };
  plot.addEventListener("pointermove", point);
  plot.addEventListener("pointerdown", point);
  for (const gone of ["pointerleave", "pointerup", "pointercancel"]) plot.addEventListener(gone, e => { if (gone === "pointerleave" || e.pointerType === "touch") hide(); });
  plot.addEventListener("mousedown", e => { if (touched) e.preventDefault(); }); // a tap leaves no focus ring behind
  plot.addEventListener("focus", () => { if (plot.matches(":focus-visible") && note.hidden) show(at < 0 ? count - 1 : at); });
  plot.addEventListener("blur", hide);
  plot.addEventListener("keydown", e => {
    if (e.key === "Escape") return hide();
    const on = getComputedStyle(box).direction === "rtl" ? -1 : 1, now = at < 0 ? count - 1 : at;
    const to = { ArrowLeft: now - on * across, ArrowDown: now + down, ArrowRight: now + on * across, ArrowUp: now - down, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to < 0 || to >= count) return;
    show(to);
    slideTo(plot, spot(to)[0]);
    if (slideOf(plot)) show(to);
  });
};
// A chart's words, from the table under it when that has one row for each mark: [name, [value, what], ...].
const rowWords = (box, count) => {
  const rows = [...box.querySelectorAll("table tbody tr")], heads = [...box.querySelectorAll("table thead th")].map(h => h.textContent.trim());
  if (rows.length !== count) return null;
  return i => {
    const [name, ...values] = [...rows[i].children].map(c => c.textContent.trim());
    return [/^\d+$/.test(name) ? heads[0] + " " + name : name, ...values.map((v, j) => [v, values.length > 1 ? heads[j + 1] : ""])];
  };
};
// Which of a row of columns the pointer is over, and where a column's top is.
const inRow = (plot, marks) => ({
  from: e => marks.findIndex(m => { const r = m.getBoundingClientRect(); return e.clientX >= r.left - 2 && e.clientX < r.right + 2; }),
  spot: i => { const r = marks[i].getBoundingClientRect(); return [(r.left + r.right) / 2, r.top]; },
  pick: i => marks.forEach((m, j) => m.classList.toggle("cb-is-picked", j === i)),
});

// Optional: read a column's numbers with the pointer, a tap or the arrow keys: a note beside it says its row of the table.
each(".cb-columnchart:not(.cb-columnchart-pick) .cb-columnchart-plot", plot => {
  const cols = [...plot.querySelectorAll(":scope > .cb-columnchart-col")], box = plot.closest(".cb-columnchart");
  const words = rowWords(box, cols.length);
  if (!cols.length || !words) return;
  const row = inRow(plot, cols);
  readMarks(plot, { box, count: cols.length, ...row, words, spot: i => { const r = (cols[i].lastElementChild || cols[i]).getBoundingClientRect(); return [(r.left + r.right) / 2, r.top]; } });
});
// Optional: pick a column on a column chart marked .cb-columnchart-pick, with the pointer or the arrow keys (Home and
// End jump to the ends), and write its data-label into the chart's own <output class="cb-columnchart-value"> when it
// has one, or else the panel's <output class="cb-panel-value">. Without this, the table has every column.
each(".cb-columnchart-pick .cb-columnchart-plot", plot => {
  const cols = [...plot.querySelectorAll(":scope > .cb-columnchart-col")];
  if (!cols.length) return;
  const chart = plot.closest(".cb-columnchart");
  const out = chart.querySelector(".cb-columnchart-value") || plot.closest(".cb-panel")?.querySelector(".cb-panel-value");
  const start = cols.findIndex(c => c.classList.contains("cb-is-picked"));
  let at = 0;
  const pick = i => {
    at = Math.max(0, Math.min(cols.length - 1, i));
    cols.forEach((c, j) => c.classList.toggle("cb-is-picked", j === at));
    const label = cols[at].dataset.label || "";
    plot.setAttribute("aria-valuenow", at + 1);
    plot.setAttribute("aria-valuetext", label);
    if (out) out.value = label;
  };
  plot.tabIndex = 0;
  plot.setAttribute("role", "slider");
  plot.setAttribute("aria-valuemin", 1);
  plot.setAttribute("aria-valuemax", cols.length);
  pick(start < 0 ? cols.length - 1 : start);
  const fromPointer = e => {
    const box = plot.getBoundingClientRect();
    pick(Math.floor((e.clientX - box.left) / box.width * cols.length));
  };
  let touched = false;
  plot.classList.add("cb-chart-touch");
  plot.addEventListener("pointerdown", e => { touched = e.pointerType === "touch"; fromPointer(e); });
  plot.addEventListener("pointermove", fromPointer);
  // The pointer gone, the line says the first pick again.
  for (const gone of ["pointerleave", "pointercancel"]) plot.addEventListener(gone, () => pick(start < 0 ? cols.length - 1 : start));
  plot.addEventListener("mousedown", e => { if (touched) e.preventDefault(); }); // a tap leaves no focus ring behind
  plot.addEventListener("keydown", e => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: cols.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to);
  });
});
})();
