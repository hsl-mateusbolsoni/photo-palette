// Cambric: Suggest menu, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: the suggest menu. Typing the list's data-trigger ("/" or "@") at the start of a word in the text box
// opens the list under the caret; more letters filter it, Up and Down move, Enter or Tab picks, Escape closes; Shift+Tab goes back without picking.
// Picking puts the option's data-value (or its label) in place of what was typed. Without this it never appears.
each(".cb-suggest[data-trigger]:not(.cb-is-open)", (list, n) => {
  const host = list.closest(".cb-suggest-host"), box = host && host.querySelector("textarea, input");
  const trigger = list.dataset.trigger;
  if (!box || !trigger) return;
  const options = [...list.querySelectorAll("[role=option]")];
  const label = o => (o.querySelector(".cb-suggest-label") || o).textContent.trim();
  list.id ||= `cb-suggest-${n}`;
  options.forEach((o, i) => { o.id ||= `${list.id}-${i}`; });
  box.setAttribute("aria-autocomplete", "list");
  box.setAttribute("aria-controls", list.id);
  let start = -1, shut = -1, shown = [], at = 0;

  const close = () => { list.hidden = true; box.removeAttribute("aria-activedescendant"); };
  const move = i => {
    at = i;
    shown.forEach((o, j) => o.setAttribute("aria-selected", j === i));
    box.setAttribute("aria-activedescendant", shown[i].id);
    // Scrolls the list alone: scrollIntoView would move the page, and the page round a frame, too.
    const o = shown[i].getBoundingClientRect(), l = list.getBoundingClientRect();
    if (o.top < l.top) list.scrollTop -= l.top - o.top;
    else if (o.bottom > l.bottom) list.scrollTop += o.bottom - l.bottom;
  };
  // The words typed since the trigger, or null when the caret isn't in a word that starts with it.
  const query = () => {
    const before = box.value.slice(0, box.selectionStart), i = before.lastIndexOf(trigger);
    if (i < 0 || (i > 0 && !/\s/.test(before[i - 1])) || /\s/.test(before.slice(i + trigger.length))) return null;
    start = i;
    return before.slice(i + trigger.length).toLowerCase();
  };
  // Under the caret: a hidden copy of the text up to the trigger shows where the trigger sits.
  const place = () => {
    const s = getComputedStyle(box), m = document.createElement("div");
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingLeft",
      "paddingRight", "borderTopWidth", "borderLeftWidth", "borderRightWidth", "boxSizing", "width", "overflowWrap", "tabSize"]) m.style[p] = s[p];
    Object.assign(m.style, { position: "absolute", top: "0", left: "0", visibility: "hidden", borderStyle: "solid",
      whiteSpace: box.tagName === "INPUT" ? "pre" : "pre-wrap" });
    m.textContent = box.value.slice(0, start);
    const mark = m.appendChild(document.createElement("span"));
    mark.textContent = trigger;
    host.append(m);
    const below = box.tagName === "INPUT" ? box.offsetHeight : Math.min(mark.offsetTop + mark.offsetHeight - box.scrollTop, box.offsetHeight);
    const x = box.offsetLeft + mark.offsetLeft - box.scrollLeft;
    m.remove();
    list.style.top = `${box.offsetTop + below}px`;
    list.style.left = `${Math.max(0, Math.min(x, host.clientWidth - list.offsetWidth))}px`;
  };
  const update = () => {
    const q = query();
    if (q === null) { shut = -1; return close(); }
    if (start === shut) return close();
    shown = options.filter(o => !(o.hidden = !label(o).toLowerCase().replace(trigger, "").includes(q)));
    if (!shown.length) return close();
    list.hidden = false;
    place();
    move(0);
  };
  const pick = o => {
    if (start < 0) return; // the list was never opened by its trigger: there is nothing typed to replace
    // The text may have been replaced since the list opened (a script, an undo): the name goes in where the cursor is now.
    box.setRangeText(`${o.dataset.value || label(o)} `, Math.min(start, box.selectionStart), box.selectionStart, "end");
    close();
    box.focus();
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };

  box.addEventListener("input", update);
  box.addEventListener("blur", close);
  box.addEventListener("keyup", e => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) update(); });
  box.addEventListener("keydown", e => {
    if (list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move((at + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length);
    } else if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      pick(shown[at]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      shut = start;
      close();
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const o = e.target.closest("[role=option]"); if (o) pick(o); });
});
})();
