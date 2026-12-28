// Cambric: Stage, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the full-screen button. Without this it stays hidden and the stage shows in the page.
// Pressing it moves the stage itself into a page-wide dialog (one scene, resized, never copied); pressing it again,
// or Escape, moves it back to where it was and puts focus on the button.
each(".cb-stage-full", button => {
  const stage = button.closest(".cb-stage-under, .cb-stage");  // with its strip, so the way back comes along
  if (!stage || !stage.parentElement || stage.closest(".cb-stage-dialog")) return;
  const named = stage.matches(".cb-stage") ? stage : stage.querySelector(".cb-stage");
  const use = button.querySelector("use"), icon = use && use.getAttribute("href");
  const label = button.getAttribute("aria-label"), leave = button.dataset.leave || "Leave full screen";
  let dialog, spot;
  const set = full => {
    button.setAttribute("aria-label", full ? leave : label);
    if (use) use.setAttribute("href", full ? icon.replace(/#.*/, "#exit-fullscreen") : icon);
  };
  button.addEventListener("click", () => {
    if (dialog && dialog.open) return dialog.close();
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "cb-stage-dialog";
      dialog.setAttribute("aria-label", named && named.getAttribute("aria-label") || label);
      dialog.addEventListener("close", () => {
        spot.replaceWith(stage);
        set(false);
        stage.dispatchEvent(new CustomEvent("cb-stage", { bubbles: true, detail: { full: false } }));
        button.focus();
      });
      document.body.append(dialog);
    }
    spot = document.createElement("div");
    spot.className = stage.className;
    if (stage !== named) spot.style.height = stage.offsetHeight + "px";
    spot.setAttribute("aria-hidden", "true");
    stage.replaceWith(spot);
    dialog.append(stage);
    set(true);
    dialog.showModal();
    button.focus();
    stage.dispatchEvent(new CustomEvent("cb-stage", { bubbles: true, detail: { full: true } }));
  });
  button.hidden = false;
});
// Optional: Zoom in and Zoom out, which start hidden. Each step makes the picture a half bigger, up to three times, and
// marks the button unavailable at its end; a picture that is zoomed in moves by
// dragging, by pressing the spot to look at, or with the arrow keys on either button.
each(".cb-stage-zoom", zoom => {
  const stage = zoom.closest(".cb-stage"), picture = stage && stage.firstElementChild;
  const more = zoom.querySelector(".cb-stage-in"), less = zoom.querySelector(".cb-stage-out");
  if (!picture || !more || !less) return;
  let size = 1, x = 0, y = 0, from;
  const draw = () => {
    const far = v => Math.max(-50 * (size - 1), Math.min(50 * (size - 1), v));
    x = far(x); y = far(y);
    picture.style.transform = size === 1 ? "" : `translate(${x}%, ${y}%) scale(${size})`;
    picture.style.cursor = size === 1 ? "" : "grab";
    picture.style.touchAction = size === 1 ? "" : "none";
    more.setAttribute("aria-disabled", size >= 3 ? "true" : "false");
    less.setAttribute("aria-disabled", size <= 1 ? "true" : "false");
  };
  more.addEventListener("click", () => { size = Math.min(3, size + 0.5); draw(); });
  less.addEventListener("click", () => { size = Math.max(1, size - 0.5); draw(); });
  picture.addEventListener("pointerdown", e => { if (size > 1) { from = [e.clientX, e.clientY, x, y]; picture.setPointerCapture(e.pointerId); } });
  picture.addEventListener("pointermove", e => {
    if (!from) return;
    x = from[2] + (e.clientX - from[0]) / stage.clientWidth * 100;
    y = from[3] + (e.clientY - from[1]) / stage.clientHeight * 100;
    draw();
  });
  // Without dragging: a press on the picture brings that spot to the middle, and the arrow keys on either button move it.
  picture.addEventListener("pointerup", e => {
    if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 4) {
      const box = stage.getBoundingClientRect();
      x -= (e.clientX - box.left - box.width / 2) / box.width * 100;
      y -= (e.clientY - box.top - box.height / 2) / box.height * 100;
      draw();
    }
    from = null;
  });
  picture.addEventListener("pointercancel", () => { from = null; });
  zoom.addEventListener("keydown", e => {
    const by = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!by || size === 1) return;
    e.preventDefault();
    x += by[0]; y += by[1];
    draw();
  });
  zoom.hidden = false;
  draw();
});
})();
