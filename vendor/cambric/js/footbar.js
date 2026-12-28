// Cambric: Action footer, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: keeps action footers above a phone's on-screen keyboard. While the keyboard covers the bottom of the
// screen, each footer's --cb-keyboard holds its height and the footer moves up by that much. Without this the
// footer stays at the bottom of the page and can sit under the keyboard while people type.
const footbars = new Set();
const footbarLift = () => {
  const v = window.visualViewport;
  const covered = v ? Math.round(innerHeight - v.height - v.offsetTop) : 0;
  for (const bar of footbars) {
    if (!bar.isConnected) { footbars.delete(bar); continue; }
    bar.style.setProperty("--cb-keyboard", covered > 1 ? covered + "px" : "0px");
  }
};
if (window.visualViewport) {
  visualViewport.addEventListener("resize", footbarLift);
  visualViewport.addEventListener("scroll", footbarLift);
}
each(".cb-footbar", bar => { footbars.add(bar); footbarLift(); });
})();
