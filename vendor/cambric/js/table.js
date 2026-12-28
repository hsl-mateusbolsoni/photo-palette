// Cambric: Table, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: in a .cb-table-bulk, the bar's count ([data-table-count]) follows the ticked rows. Rows that can't be
// picked don't count. Without the script the bar still shows and hides; the count stays as the page wrote it.
(() => {
  const recount = bulk => {
    const n = bulk.querySelectorAll("tbody .cb-table-check input:checked").length;
    bulk.querySelectorAll("[data-table-count]").forEach(c => { c.textContent = n; });
  };
  document.addEventListener("change", e => {
    const bulk = e.target.closest?.(".cb-table-bulk");
    if (bulk) queueMicrotask(() => recount(bulk));  // after select-all has ticked the rows
  });
  const start = () => document.querySelectorAll(".cb-table-bulk").forEach(recount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
// Optional: a sort button in a header (<th aria-sort> holding a .cb-table-sort) sorts the rows by that column: first
// press A to Z or smallest first, the next press the other way. aria-sort and the caret follow, and the other columns
// go back to "none". Numbers sort as numbers ("1,203" after "999"; units and a leading sign are allowed), a dash or an
// empty cell sorts last, and words sort as people read them ("File 2" before "File 10"). A cell's data-sort, such as
// an ISO date, is used in place of its words. Each <tbody> sorts on its own, so groups stay whole, with the group row
// (or a parent row) first and the subtotal last. Focus stays on the button. Without this the page does the sorting.
const tableWords = new Intl.Collator(document.documentElement.lang || undefined, { numeric: true, sensitivity: "base" });
const tableKey = cell => {
  if (!cell) return { empty: true };
  const raw = (cell.dataset.sort ?? cell.textContent).trim();
  if (!raw || /^[\u2014\u2013-]$/.test(raw)) return { empty: true };
  const text = raw.replace(/\u2212/g, "-");
  // A figure may have a currency sign before it and a unit after it ("£12.50", "48 KB"), but not a date's dashes.
  const num = "sort" in cell.dataset ? text.match(/^(-?\d+(?:\.\d+)?)$/) : text.match(/^[^\d-]{0,3}(-?\d[\d,]*(?:\.\d+)?)(?![\d.,-])/);
  return num ? { raw, n: Number(num[1].replace(/,/g, "")) } : { raw };
};
const tableColumn = th => {
  let col = 0;
  for (let c = th.previousElementSibling; c; c = c.previousElementSibling) col += c.colSpan || 1;
  return col;
};
const tableCellAt = (row, col) => {
  for (let i = 0, at = 0; i < row.cells.length; i++) { if (at === col) return row.cells[i]; at += row.cells[i].colSpan || 1; if (at > col) return null; }
  return null;
};
const tableIcon = (th, name) => {
  const use = th.querySelector(".cb-table-sort svg use");
  if (!use) return;
  const attr = use.hasAttribute("href") ? "href" : "xlink:href";
  use.setAttribute(attr, use.getAttribute(attr).replace(/#.*$/, "#" + name));
};
document.addEventListener("click", e => {
  const button = e.target.closest && e.target.closest(".cb-table-sort");
  const th = button && button.closest("th[aria-sort]");
  const table = th && th.closest("table");
  if (!table || !th.closest("thead")) return;
  const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
  for (const other of th.parentElement.querySelectorAll("th[aria-sort]")) {
    if (other === th) continue;
    other.setAttribute("aria-sort", "none");
    tableIcon(other, "sort");
  }
  th.setAttribute("aria-sort", dir);
  tableIcon(th, dir === "ascending" ? "caret-up" : "caret-down");
  const col = tableColumn(th), sign = dir === "ascending" ? 1 : -1;
  for (const body of table.tBodies) {
    const rows = [...body.rows];
    const head = rows.filter(r => r.classList.contains("cb-table-group") || r.classList.contains("cb-table-parent"));
    const foot = rows.filter(r => r.classList.contains("cb-table-subtotal"));
    const keyed = rows.filter(r => !head.includes(r) && !foot.includes(r)).map((r, i) => ({ r, i, k: tableKey(tableCellAt(r, col)) }));
    const numbers = keyed.every(x => x.k.empty || "n" in x.k);
    keyed.sort((a, b) => {
      if (a.k.empty || b.k.empty) return (!!a.k.empty - !!b.k.empty) || a.i - b.i;  // blanks last, either way
      const d = numbers ? a.k.n - b.k.n : tableWords.compare(a.k.raw, b.k.raw);
      return d * sign || a.i - b.i;
    });
    body.append(...head, ...keyed.map(x => x.r), ...foot);
  }
});
// Optional: nested rows. The words of each parent row's name (.cb-table-parent > th) become a disclosure button,
// closed unless the row has data-open, that shows and hides the child rows (.cb-table-child) after it in its <tbody>:
// aria-expanded on the button says which, and aria-controls names the rows. A button the page wrote in is kept as it
// is. Without this every row shows and the name stays plain words.
each(".cb-table-parent > th", (th, n) => {
  const kids = [...th.closest("tbody").querySelectorAll(":scope > .cb-table-child")];
  if (!kids.length) return;
  let open = th.querySelector(".cb-table-open");
  if (!open) {
    open = document.createElement("button");
    open.type = "button";
    open.className = "cb-table-open";
    const words = document.createElement("span");
    words.append(...th.childNodes);
    open.append(words);
    open.setAttribute("aria-expanded", th.parentElement.hasAttribute("data-open") ? "true" : "false");
    th.append(open);
  }
  kids.forEach((row, i) => { if (!row.id) row.id = `table-rows-${n}-${i}`; });
  open.setAttribute("aria-controls", kids.map(row => row.id).join(" "));
});
document.addEventListener("click", e => {
  const open = e.target.closest && e.target.closest(".cb-table-open");
  if (open) open.setAttribute("aria-expanded", open.getAttribute("aria-expanded") === "true" ? "false" : "true");
});
})();
