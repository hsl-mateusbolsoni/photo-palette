// Cambric: Command menu, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the command menu's search box. It shows the box, filters the list as you type, moves with Up and Down,
// and runs the first match on Enter. Without this the menu is a plain list of commands.
each(".cb-command .cb-command-search[hidden]", box => { box.hidden = false; });

function commandItems(menu) {
  return [...menu.querySelectorAll(".cb-command-item")].filter(i => !i.closest("li").hidden && !i.disabled);
}
function commandChoose(menu, item) {
  for (const i of menu.querySelectorAll(".cb-command-item.cb-is-chosen")) i.classList.remove("cb-is-chosen");
  if (item) item.classList.add("cb-is-chosen");
}
function commandFilter(menu, words) {
  words = words.trim().toLowerCase();
  for (const item of menu.querySelectorAll(".cb-command-item")) {
    (item.closest("li") || item).hidden = !!words && !item.textContent.toLowerCase().includes(words);
  }
  const items = commandItems(menu);
  commandChoose(menu, words ? items[0] : null);
  const empty = menu.querySelector(".cb-command-empty");
  if (empty) empty.hidden = items.length > 0;
}
document.addEventListener("input", e => {
  const input = e.target.closest && e.target.closest(".cb-command-search input");
  if (input) commandFilter(input.closest(".cb-command"), input.value);
});
document.addEventListener("keydown", e => {
  const menu = e.target.closest && e.target.closest(".cb-command");
  if (!menu) return;
  const input = menu.querySelector(".cb-command-search input");
  const items = commandItems(menu);
  if (e.key === "Enter" && e.target === input) {
    e.preventDefault();
    const chosen = menu.querySelector(".cb-command-item.cb-is-chosen") || items[0];
    if (chosen) chosen.click();
    return;
  }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const at = items.indexOf(e.target);
  const next = e.key === "ArrowDown" ? Math.min(at + 1, items.length - 1) : at - 1;
  if (next < 0) { if (input) input.focus(); commandChoose(menu, null); return; }
  items[next].focus();
  commandChoose(menu, items[next]);
});
// Closing the menu clears the search, so it opens on the whole list.
document.addEventListener("close", e => {
  if (!e.target.classList || !e.target.classList.contains("cb-command")) return;
  const input = e.target.querySelector(".cb-command-search input");
  if (input) input.value = "";
  commandFilter(e.target, "");
}, true);
})();
