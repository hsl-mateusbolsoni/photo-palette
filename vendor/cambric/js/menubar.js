// Cambric: Menubar, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: a menubar is one Tab stop; Left and Right (and Home, End) move between its menus' words, wrapping round.
// With a menu open they carry it along: the next menu opens in its place, and from inside a list focus lands on the
// next list's first item, as desktop menu bars do. One menu is open at a time, and while one is open, pointing at
// another word opens that one (a press on it then keeps it open). Without this every word is its own Tab stop, and menus sharing a name="" still open
// one at a time in browsers that know it.
const menubarMenus = bar => [...bar.children].filter(m => m.matches("details.cb-menu"));
const menubarItems = menu => [...menu.querySelectorAll(".cb-menu-item")].filter(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
const menubarStop = (bar, to) => {
  const words = menubarMenus(bar).map(m => m.querySelector(":scope > summary"));
  to = words.includes(to) ? to : words.find(w => w.tabIndex === 0) || words[0];
  for (const w of words) w.tabIndex = w === to ? 0 : -1;
};
const menubarOpen = (bar, menu, focusItem) => {
  for (const m of menubarMenus(bar)) if (m !== menu && m.open) m.open = false;
  menu.open = true;
  const word = menu.querySelector(":scope > summary");
  menubarStop(bar, word);
  const first = focusItem && menubarItems(menu)[0];
  (first || word).focus();
};
each(".cb-menubar", bar => {
  if (bar.classList.contains("cb-is-open")) return;
  menubarStop(bar);
  bar.addEventListener("focusin", e => {
    const menu = e.target.closest("details.cb-menu");
    if (menu && menu.parentElement === bar) menubarStop(bar, menu.querySelector(":scope > summary"));
  });
  bar.addEventListener("toggle", e => {
    if (e.target.parentElement !== bar || !e.target.open) return;
    for (const m of menubarMenus(bar)) if (m !== e.target && m.open) m.open = false;
  }, true);
  bar.addEventListener("pointerover", e => {
    const word = e.target.closest && e.target.closest("summary");
    const menu = word && word.parentElement;
    if (!menu || menu.parentElement !== bar || menu.open || e.pointerType === "touch") return;
    if (!menubarMenus(bar).some(m => m.open)) return;
    menubarOpen(bar, menu, false);
    bar.menubarPointed = menu;
  });
  // A press on a word the pointer has just opened keeps it open, rather than shutting what the person meant to open.
  bar.addEventListener("click", e => {
    const menu = e.target.closest && e.target.closest("summary") && e.target.closest("summary").parentElement;
    if (menu && menu === bar.menubarPointed && menu.open) e.preventDefault();
    bar.menubarPointed = null;
  }, true);
});
document.addEventListener("keydown", e => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  const menu = e.target.closest && e.target.closest("details.cb-menu");
  const bar = menu && menu.parentElement;
  if (!bar || !bar.matches(".cb-menubar") || bar.classList.contains("cb-is-open")) return;
  const word = menu.querySelector(":scope > summary");
  const onWord = e.target === word;
  if (!onWord && (e.key === "Home" || e.key === "End")) return;  // in a list, menu.js moves to its first or last item
  const menus = menubarMenus(bar), at = menus.indexOf(menu);
  const rtl = getComputedStyle(bar).direction === "rtl";
  const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
  const next = e.key === "Home" ? 0 : e.key === "End" ? menus.length - 1 : (at + step + menus.length) % menus.length;
  e.preventDefault();
  const to = menus[next];
  if (menu.open) { menubarOpen(bar, to, !onWord); return; }
  menubarStop(bar, to.querySelector(":scope > summary"));
  to.querySelector(":scope > summary")?.focus();
});
// Optional: Alt and a menu's access letter (<u class="cb-menu-key"> in its word) opens that menu on its first item, as
// text-mode menu bars did. Alt+Shift and the letter does the same, for a browser that keeps Alt and a letter for
// itself. The menubar that holds focus is tried first, then the others on the page that can be seen.
document.addEventListener("keydown", e => {
  if (!e.altKey || e.ctrlKey || e.metaKey || !/^Key[A-Z]$/.test(e.code || "")) return;
  const letter = e.code.slice(3).toLowerCase();
  const bars = [...document.querySelectorAll(".cb-menubar:not(.cb-is-open)")]
    .sort((a, b) => b.contains(document.activeElement) - a.contains(document.activeElement));
  for (const bar of bars) {
    if (bar.checkVisibility && !bar.checkVisibility()) continue;
    const menu = menubarMenus(bar).find(m => {
      const key = m.querySelector(":scope > summary .cb-menu-key");
      return key && key.textContent.trim().toLowerCase() === letter;
    });
    if (!menu) continue;
    e.preventDefault();
    menubarOpen(bar, menu, true);
    return;
  }
});
})();
