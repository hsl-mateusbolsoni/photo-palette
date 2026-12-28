// Cambric: Toolbar, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: a toolbar is one Tab stop; Left and Right (and Home, End) move between its buttons. Without this every
// button is a Tab stop. Hidden and disabled buttons are skipped, and the Tab stop moves on whenever the toolbar
// changes (a group shown or hidden, a button turned on or off), so a toolbar that changes is never left unreachable.
const toolbarButtons = bar => [...bar.querySelectorAll("button")].filter(b =>
  !b.disabled && (b.checkVisibility ? b.checkVisibility() : b.offsetParent !== null));
const toolbarStop = (bar, to) => {
  const buttons = toolbarButtons(bar);
  to = buttons.includes(to) ? to : buttons.find(b => b.tabIndex === 0) || buttons[0];
  for (const b of bar.querySelectorAll("button")) b.tabIndex = b === to ? 0 : -1;
};
each(".cb-toolbar", bar => {
  toolbarStop(bar);
  new MutationObserver(() => toolbarStop(bar)).observe(bar, {
    subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "disabled", "class", "style"],
  });
  bar.addEventListener("focusin", e => { if (e.target.matches("button")) toolbarStop(bar, e.target); });
});
document.addEventListener("keydown", e => {
  const bar = e.target.closest && e.target.closest(".cb-toolbar");
  if (!bar || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const buttons = toolbarButtons(bar);
  const at = buttons.indexOf(e.target);
  if (at < 0) return;
  const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: buttons.length - 1 }[e.key];
  const to = buttons[(next + buttons.length) % buttons.length];
  e.preventDefault();
  toolbarStop(bar, to);
  to.focus();
});
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".cb-toolbar button[aria-pressed]");
  if (b) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
});
})();
