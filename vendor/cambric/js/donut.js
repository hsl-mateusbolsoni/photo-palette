// Cambric: Donut chart, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: point at a part of a donut, or at its row in the key, and the middle shows that part's number and name. The
// key already says every number, so nothing is lost without this, or on a keyboard.
each(".cb-donut", box => {
  const ring = box.querySelector(".cb-donut-ring"), total = box.querySelector(".cb-donut-total"), number = total?.querySelector("b");
  const parts = [...box.querySelectorAll(".cb-donut-part")], rows = [...box.querySelectorAll(".cb-donut-key tbody tr")];
  if (!number || !rows.length || rows.length !== parts.length) return;
  const name = number.nextSibling, was = [number.textContent, name?.textContent];
  const pick = i => {
    box.classList.toggle("cb-is-reading", i >= 0);
    [parts, rows].forEach(list => list.forEach((el, j) => el.classList.toggle("cb-is-picked", j === i)));
    number.textContent = i < 0 ? was[0] : rows[i].children[1].textContent;
    if (name) name.textContent = i < 0 ? was[1] : rows[i].children[0].textContent.trim();
  };
  ring.addEventListener("pointermove", e => {
    const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, far = Math.hypot(x, y) / (r.width / 2);
    const at = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 * 100;
    pick(far > 1 || far < 0.7 ? -1 : parts.findIndex(p => at < Number(p.style.getPropertyValue("--cb-to"))));
  });
  rows.forEach((row, i) => row.addEventListener("pointerenter", () => pick(i)));
  box.addEventListener("pointerleave", () => pick(-1));
});
})();
