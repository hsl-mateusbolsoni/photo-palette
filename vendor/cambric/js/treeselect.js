// Cambric: Tree select, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// A list that rose from the bottom follows a finger that pulls its head down, and closes past a quarter of its height or
// on a quick flick; otherwise it goes back up.
const pullDown = (head, sheet, close) => {
  let from = null, pulled = 0, speed = 0, then = 0;
  head.addEventListener("pointerdown", e => {
    if (e.button) return;
    from = e.clientY; pulled = speed = 0; then = e.timeStamp;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  head.addEventListener("pointermove", e => {
    if (from === null) return;
    const now = Math.max(0, e.clientY - from);
    speed = (now - pulled) / Math.max(1, e.timeStamp - then);
    pulled = now; then = e.timeStamp;
    sheet.style.translate = `0 ${pulled}px`;
  });
  const letGo = e => {
    if (from === null) return;
    from = null;
    sheet.style.transition = "";
    if (e.type === "pointercancel" || (pulled < sheet.offsetHeight / 4 && speed < 0.5)) { sheet.style.translate = ""; return; }
    sheet.style.translate = "0 100%";
    Promise.allSettled(sheet.getAnimations().map(a => a.finished)).then(() => { close(); sheet.style.translate = ""; });
  };
  head.addEventListener("pointerup", letGo);
  head.addEventListener("pointercancel", letGo);
};

// Optional: keeps a tree select's button saying the chosen path, and makes picking a leaf feel like a select. Opening
// the tree opens the folders down to the chosen leaf and moves focus to it (or to the first row). A press on a leaf,
// or Enter or Space on it, picks it, closes the tree and puts focus back on the button; the arrow keys move between
// leaves as on any radio group and leave it open. Escape and a press outside close it, as on any popover. Without this
// the tree still opens and the form still sends the pick; the button then says the path the page was drawn with.
const treeselectPath = leaf => {
  const names = [];
  for (let d = leaf.closest("details"); d; d = d.parentElement.closest("details")) {
    const name = d.querySelector(":scope > summary .cb-tree-name");
    if (name) names.unshift(name.textContent.trim());
  }
  const said = leaf.closest("label") || leaf;
  names.push((said.querySelector(".cb-tree-name") || said).textContent.trim());
  return names;
};
each(".cb-treeselect-panel[popover]", panel => {
  const button = panel.id && [...document.querySelectorAll("[popovertarget]")].find(b => b.getAttribute("popovertarget") === panel.id);
  const value = button && button.querySelector(".cb-treeselect-value");
  if (!value) return;
  const write = () => {
    const leaf = panel.querySelector("input[type=radio]:checked");
    if (!leaf) return;
    value.replaceChildren(...treeselectPath(leaf).map(name => {
      const part = document.createElement("span");
      part.className = "cb-treeselect-part";
      part.textContent = name;
      return part;
    }));
  };
  const done = () => { panel.hidePopover(); button.focus(); };
  let byArrow = false;
  panel.addEventListener("change", write);
  panel.addEventListener("keydown", e => {
    byArrow = e.key.startsWith("Arrow");
    if (e.key === "Enter" && e.target.matches("input[type=radio]")) {
      e.preventDefault(); // Enter would send the form; here it picks
      e.target.checked = true;
      write();
      done();
    }
  });
  panel.addEventListener("click", e => {
    if (!e.target.matches("input[type=radio]")) return;
    if (byArrow) { byArrow = false; return; } // moving with the arrows picks, but keeps the tree open
    done();
  });
  // On a phone the tree rises from the bottom of the screen, under a head with the field's name.
  let veil = false;
  const lower = () => {
    panel.classList.remove("cb-rise");
    panel.querySelector(":scope > .cb-rise-head")?.remove();
    panel.style.translate = panel.style.transition = "";
  };
  panel.addEventListener("beforetoggle", e => {
    if (e.newState !== "open" || getComputedStyle(panel).getPropertyValue("--cb-rises").trim() !== "1") return;
    const head = document.createElement("div");
    head.className = "cb-rise-head";
    head.setAttribute("aria-hidden", "true"); // the tree's own legend says it
    head.textContent = (panel.querySelector("legend") || button).textContent.trim();
    panel.prepend(head);
    panel.classList.add("cb-rise");
    pullDown(head, panel, done);
  });
  // A press on the veil only closes it; it doesn't also press what is under the veil.
  document.addEventListener("pointerdown", e => { veil = panel.matches(".cb-rise:popover-open") && !panel.contains(e.target); }, true);
  document.addEventListener("click", e => {
    if (!veil) return;
    veil = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  panel.addEventListener("toggle", e => {
    if (e.newState !== "open") { lower(); return; }
    const leaf = panel.querySelector("input[type=radio]:checked");
    for (let d = leaf && leaf.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    (leaf || panel.querySelector("summary, input[type=radio]")).focus();
  });
  write();
});
})();
