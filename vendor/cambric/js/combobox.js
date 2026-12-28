// Cambric: Combobox, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: turns <input list> + <datalist> inside .cb-combobox into an ARIA combobox with the system's own list.
// Type to filter, arrows to move, Enter to pick, Escape to close. Without this the browser's datalist works.
each(".cb-combobox:not(.cb-is-open)", (box, n) => {
  const input = box.querySelector("input[list]");
  const data = input && document.getElementById(input.getAttribute("list"));
  if (!data) return;
  const id = input.id || (input.id = `cb-combobox-${n}`);
  const values = [...data.options].map(o => o.value);
  const list = Object.assign(document.createElement("ul"), { id: `${id}-list`, className: "cb-combobox-list", hidden: true });
  list.setAttribute("role", "listbox");
  if (input.labels[0]) list.setAttribute("aria-label", input.labels[0].textContent.trim());
  input.removeAttribute("list");
  for (const [k, v] of Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": list.id })) input.setAttribute(k, v);
  box.append(list);
  let active = -1;
  const move = i => {
    active = i;
    [...list.children].forEach((li, j) => li.setAttribute("aria-selected", j === i));
    const li = list.children[i];
    if (li) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const show = on => { list.hidden = !on; input.setAttribute("aria-expanded", on); if (!on) move(-1); };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren(...values.filter(v => v.toLowerCase().includes(q)).map((v, i) => {
      const li = Object.assign(document.createElement("li"), { id: `${id}-${i}`, className: "cb-combobox-option", textContent: v });
      li.setAttribute("role", "option");
      return li;
    }));
    move(-1);
    show(list.children.length > 0);
  };
  const pick = li => { input.value = li.textContent; show(false); input.dispatchEvent(new Event("change", { bubbles: true })); };
  input.addEventListener("input", filter);
  input.addEventListener("blur", () => show(false));
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) filter();
      const count = list.children.length;
      if (count) move(e.key === "ArrowDown" ? (active + 1) % count : (active <= 0 ? count : active) - 1);
    } else if (e.key === "Enter" && !list.hidden && active >= 0) {
      e.preventDefault();
      pick(list.children[active]);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      show(false);
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(li); });
});
})();
