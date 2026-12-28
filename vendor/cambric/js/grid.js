// Cambric: Editable grid, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: makes a table of .cb-grid-cell inputs a grid. One cell takes Tab; arrows, Home and End move; Enter, F2 or
// typing edits (typing replaces the value); Enter again keeps it and moves down; Escape undoes; Delete empties a cell.
// Shows the Add row and Add column buttons (aria-controls names the table). Without this it is a table of inputs.
each("table.cb-grid", grid => {
  grid.setAttribute("role", "grid");
  const body = grid.tBodies[0];
  if (!body) return; // a table with no body has no cells to move between
  const rows = () => [...body.rows].map(r => [...r.querySelectorAll(".cb-grid-cell")]);
  const where = c => { const m = rows(), r = m.findIndex(row => row.includes(c)); return [m, r, m[r].indexOf(c)]; };
  const step = (m, r, k, dr, dk) => {
    for (r += dr, k += dk; m[r] && m[r][k]; r += dr, k += dk) if (!m[r][k].disabled) return m[r][k];
  };
  const go = c => {
    if (!c) return;
    for (const x of body.querySelectorAll(".cb-grid-cell")) x.tabIndex = -1;
    c.tabIndex = 0;
    c.focus();
  };
  const edit = (c, on) => { c.classList.toggle("cb-is-editing", on); if (on) c.dataset.was = c.value; };
  const label = (c, r, k) => { c.setAttribute("aria-label", `${grid.tHead?.rows[0]?.cells[k]?.textContent.trim() || `Column ${k + 1}`}, row ${r + 1}`); };
  [...body.querySelectorAll(".cb-grid-cell")].forEach((c, i) => { c.tabIndex = i ? -1 : 0; });

  grid.addEventListener("focusin", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (c) for (const x of body.querySelectorAll(".cb-grid-cell")) x.tabIndex = x === c ? 0 : -1;
  });
  grid.addEventListener("focusout", e => { const c = e.target.closest(".cb-grid-cell"); if (c) edit(c, false); });
  grid.addEventListener("click", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (c && !c.classList.contains("cb-is-editing")) edit(c, true);
  });
  grid.addEventListener("keydown", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (!c) return;
    const [m, r, k] = where(c);
    if (c.classList.contains("cb-is-editing")) {
      if (e.key === "Enter") { e.preventDefault(); edit(c, false); go(step(m, r, k, 1, 0)); }
      else if (e.key === "Escape") { e.preventDefault(); c.value = c.dataset.was; edit(c, false); }
      return;
    }
    const to = {
      ArrowUp: () => step(m, r, k, -1, 0), ArrowDown: () => step(m, r, k, 1, 0),
      ArrowLeft: () => step(m, r, k, 0, -1), ArrowRight: () => step(m, r, k, 0, 1),
      Home: () => m[r].find(x => !x.disabled), End: () => m[r].findLast(x => !x.disabled),
    }[e.key];
    if (to) { e.preventDefault(); go(to()); }
    else if (e.key === "Enter" || e.key === "F2") { e.preventDefault(); edit(c, true); c.setSelectionRange(c.value.length, c.value.length); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); c.value = ""; c.dispatchEvent(new Event("input", { bubbles: true })); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { edit(c, true); c.select(); }
  });

  for (const b of grid.id ? document.querySelectorAll(`.cb-grid-actions [aria-controls="${grid.id}"]`) : []) {
    b.hidden = false;
    b.addEventListener("click", () => {
      if (b.dataset.add === "row") {
        const row = body.rows[body.rows.length - 1].cloneNode(true);
        body.append(row);
        [...row.querySelectorAll(".cb-grid-cell")].forEach((c, k) => {
          c.value = ""; c.disabled = false; c.removeAttribute("aria-invalid"); c.classList.remove("cb-is-editing");
          if (c.name) c.name = c.name.replace(/\d+$/, body.rows.length);
          label(c, body.rows.length - 1, k);
        });
        go(row.querySelector(".cb-grid-cell"));
      } else if (b.dataset.add === "column") {
        const head = grid.tHead?.rows[0], th = document.createElement("th");
        if (!head) return; // a grid with no heading row has nowhere to name a new column
        th.scope = "col";
        th.textContent = `Column ${head.cells.length + 1}`;
        head.append(th);
        [...body.rows].forEach((tr, r) => {
          const td = tr.insertCell(), c = Object.assign(document.createElement("input"), { className: "cb-grid-cell", type: "text", tabIndex: -1 });
          c.name = `${grid.id}-c${head.cells.length}-r${r + 1}`;
          td.append(c);
          label(c, r, head.cells.length - 1);
        });
        go(body.rows[0].cells[head.cells.length - 1].querySelector(".cb-grid-cell"));
      }
    });
  }
});
})();
