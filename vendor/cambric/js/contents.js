// Cambric: Page contents, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: marks the link of the section being read with aria-current="location", as the page scrolls. The section
// being read is the last one whose start has passed a line a quarter of the way down the window; at the very end of the
// page it is the last section, so a short last section still gets its turn; before the first one reaches the line,
// the first one, if it shows. A list none of whose sections is on the page is left alone. Without this, the links still work; none
// is marked, or the one the server marked stays marked.
(() => {
  const lists = new Set();
  // On a phone the list folds into one button, which says which section is being read.
  const name = nav => {
    const here = nav.querySelector('a[aria-current]') || nav.querySelector("a"), words = nav.querySelector(".cb-contents-fold b");
    if (words && here && words.textContent !== here.textContent.trim()) words.textContent = here.textContent.trim();
  };
  const fold = nav => {
    const list = nav.querySelector(":scope > ul"), title = nav.querySelector(":scope > .cb-contents-title");
    if (!list || !title || nav.querySelector(".cb-contents-fold")) return;
    const button = document.createElement("button"), span = document.createElement("span"), what = document.createElement("i");
    button.type = "button";
    button.className = "cb-contents-fold";
    button.setAttribute("aria-expanded", "false");
    what.textContent = title.textContent.trim() + ": ";
    span.append(what, document.createElement("b"));
    button.append(span);
    nav.prepend(button);
    nav.classList.add("cb-contents-folds");
    name(nav);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-expanded") === "true" || !rises(button)) return;
      button.setAttribute("aria-expanded", "true");
      riseUp(button, list, title.textContent.trim(), () => button.setAttribute("aria-expanded", "false"));
    });
  };
  const mark = nav => {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const parts = links.map(a => { try { return document.getElementById(decodeURIComponent(a.hash.slice(1))); } catch (e) { return null; } });
    if (!parts.some(Boolean)) return; // none of its sections is on this page: leave it as the server drew it
    const line = innerHeight / 4;
    let at = -1;
    parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= line) at = i; });
    const first = parts.findIndex(Boolean);
    if (at === -1 && parts[first].getBoundingClientRect().top < innerHeight) at = first; // the first section in view, not yet at the line
    const last = parts.findLastIndex(Boolean);
    if (last > -1 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && parts[last].getBoundingClientRect().top < innerHeight) at = last;
    links.forEach((a, i) => {
      if (i === at) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    name(nav);
  };
  let queued = false;
  const update = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; lists.forEach(nav => nav.isConnected ? mark(nav) : lists.delete(nav)); });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  addEventListener("hashchange", update);
  // A page drawn or filled in by script changes height without a scroll: mark the section being read again then.
  if (window.ResizeObserver) new ResizeObserver(update).observe(document.body);
  each(".cb-contents", nav => { fold(nav); lists.add(nav); mark(nav); });
})();
})();
