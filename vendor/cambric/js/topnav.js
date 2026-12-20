// Cambric: Top nav, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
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

// On a phone a button's list goes into a sheet at the bottom of the screen, over a veil, under a head with the button's
// words, and back to its place when it closes: on a link in it, a press on the veil, Escape, a pull on the head, Tab moving
// out of it, or a screen widened past a phone. A part opts in with --cb-rises in its CSS.
const rises = el => "showPopover" in el && getComputedStyle(el).getPropertyValue("--cb-rises").trim() === "1";
const riseUp = (button, list, words, done) => {
  const place = document.createComment(""), sheet = document.createElement("div"), head = document.createElement("div");
  const on = new AbortController(), listen = (to, kind, fn, capture) => to.addEventListener(kind, fn, { signal: on.signal, capture });
  sheet.className = "cb-popover cb-rise";
  sheet.setAttribute("popover", "manual");
  head.className = "cb-rise-head";
  head.setAttribute("aria-hidden", "true");
  head.textContent = words;
  list.before(place);
  place.after(sheet);
  sheet.append(head, list);
  sheet.showPopover();
  const close = back => {
    if (on.signal.aborted) return;
    on.abort();
    place.replaceWith(list);
    sheet.remove();
    done();
    if (back) button.focus({ preventScroll: true });
  };
  pullDown(head, sheet, () => close(true));
  listen(document, "click", e => {
    if (sheet.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  }, true);
  listen(sheet, "click", e => { if (e.target.closest("a[href]")) close(false); });
  listen(document, "keydown", e => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(true); } });
  listen(sheet, "focusout", e => { if (e.relatedTarget && !sheet.contains(e.relatedTarget)) close(false); });
  listen(window, "resize", () => { if (!rises(button)) close(false); });
};

// Optional: on a phone the Menu button brings the links up from the bottom of the screen. Without this they open in
// place, under the button.
document.addEventListener("click", e => {
  const button = e.target.closest && e.target.closest(".cb-topnav-fold > summary"), fold = button && button.parentElement;
  if (!fold || fold.open || !rises(button)) return;
  const list = fold.querySelector(":scope > .cb-topnav-links");
  if (!list) return;
  e.preventDefault();
  fold.open = true;
  riseUp(button, list, button.textContent.trim(), () => { fold.open = false; });
});
})();
