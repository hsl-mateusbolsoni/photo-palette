// Cambric: Multi-select, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: turns a .cb-multiselect fieldset of checkboxes into one box. The picks show as tags with a remove button;
// typing filters the list of options, as in the combobox. Down opens the list and moves, Enter picks or drops the
// arrowed option, Backspace in an empty box drops the last pick, Escape closes. Each change is said in a live region.
// The checkboxes stay in the form, hidden, and hold the value, so the form sends the same either way. Without this it is
// the list of checkboxes. Copies in the docs' States grid (.cb-is-*) stay put.
each(".cb-multiselect:not([class*='cb-is-'])", (set, n) => {
  const holder = set.querySelector(".cb-multiselect-options");
  const checks = holder ? [...holder.querySelectorAll("input[type=checkbox]")] : [];
  if (!checks.length) return;
  const make = (tag, className, attrs = {}) => {
    const el = Object.assign(document.createElement(tag), { className });
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const id = `cb-multiselect-${n}`;
  const legend = set.querySelector("legend");
  if (legend && !legend.id) legend.id = `${id}-legend`;
  const name = c => (c.labels[0] || c.parentElement).textContent.trim();
  const off = set.disabled || checks.every(c => c.disabled);
  const bad = checks.some(c => c.getAttribute("aria-invalid") === "true");
  const wrap = make("div", "cb-combobox");
  const box = make("div", "cb-input cb-multiselect-box" + (off ? " cb-is-disabled" : "") + (bad ? " cb-is-invalid" : ""));
  const tokens = make("ul", "cb-multiselect-tokens");
  const input = make("input", "cb-multiselect-input", { type: "text", id: `${id}-input`, role: "combobox", autocomplete: "off",
    "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": `${id}-list` });
  const list = make("ul", "cb-combobox-list cb-multiselect-list", { id: `${id}-list`, role: "listbox", "aria-multiselectable": "true" });
  const live = make("span", "cb-hidden", { "aria-live": "polite" });
  if (legend) {
    for (const el of [input, list]) el.setAttribute("aria-labelledby", legend.id);
    tokens.setAttribute("aria-label", `${legend.textContent.trim()}, picked`);
  }
  if (set.hasAttribute("aria-describedby")) input.setAttribute("aria-describedby", set.getAttribute("aria-describedby"));
  if (bad) input.setAttribute("aria-invalid", "true");
  input.disabled = off;
  list.hidden = true;
  box.append(tokens, input);
  wrap.append(box, list);
  holder.hidden = true;
  holder.after(wrap, live);
  let active = -1;
  const move = i => {
    active = i;
    [...list.children].forEach((li, j) => li.classList.toggle("cb-is-active", j === i));
    const li = list.children[i];
    if (li) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  // On a phone a short list rises from the bottom of the screen instead, under the field's name, with Done at its foot.
  if (checks.length <= 12) set.classList.add("cb-multiselect-short");
  const rises = () => getComputedStyle(set).getPropertyValue("--cb-rises").trim() === "1";
  let sheet = null;
  const raise = () => {
    sheet = make("div", "cb-popover cb-rise", { popover: "manual" });
    const head = make("div", "cb-rise-head", { "aria-hidden": "true" });
    head.textContent = legend ? legend.textContent.trim() : "";
    const foot = make("div", "cb-rise-foot");
    const finish = make("button", "cb-button cb-button-primary", { type: "button" });
    finish.textContent = "Done";
    finish.addEventListener("click", () => shut());
    foot.append(finish);
    sheet.append(head, list, foot);
    sheet.addEventListener("mousedown", e => e.preventDefault()); // the text box keeps the keyboard
    wrap.append(sheet);
    sheet.showPopover();
    pullDown(head, sheet, () => shut());
  };
  const show = (on, pressed) => {
    if (on && pressed && !sheet && rises()) raise(); // only when a person opens it
    list.hidden = !on;
    input.setAttribute("aria-expanded", on);
    if (on) return;
    move(-1);
    if (sheet) { const old = sheet; sheet = null; wrap.append(list); old.remove(); }
  };
  const shut = () => { show(false); input.focus({ preventScroll: true }); };
  // A press on the veil only closes it; it doesn't also press what is under the veil.
  document.addEventListener("click", e => {
    if (!sheet || sheet.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    shut();
  }, true);
  wrap.addEventListener("focusout", e => { if (sheet && e.relatedTarget && !wrap.contains(e.relatedTarget)) show(false); });
  wrap.addEventListener("keydown", e => { if (e.key === "Escape" && sheet && e.target !== input) { e.stopPropagation(); shut(); } });
  addEventListener("resize", () => { if (sheet && !rises()) show(false); });
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren(...checks.flatMap((c, i) => c.disabled || !name(c).toLowerCase().includes(q) ? [] : [(() => {
      const li = make("li", "cb-multiselect-option", { id: `${id}-${i}`, role: "option", "aria-selected": c.checked });
      li.textContent = name(c);
      li.dataset.index = i;
      return li;
    })()]));
  };
  const draw = () => {
    tokens.replaceChildren(...checks.filter(c => c.checked).map(c => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="cb-tag"><span class="cb-tag-label"></span><button type="button" class="cb-tag-remove">' +
        `<svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#x"/></svg></button></span>`;
      li.querySelector(".cb-tag-label").textContent = name(c);
      const remove = li.querySelector("button");
      remove.setAttribute("aria-label", `Remove ${name(c)}`);
      remove.disabled = off || c.disabled;
      remove.addEventListener("click", () => { flip(c); input.focus(); });
      return li;
    }));
  };
  const flip = c => {
    c.checked = !c.checked;
    c.dispatchEvent(new Event("change", { bubbles: true }));
    live.textContent = `${name(c)} ${c.checked ? "picked" : "removed"}`;
    draw();
    if (!list.hidden) {
      const at = list.children[active] && list.children[active].dataset.index;
      filter();
      move([...list.children].findIndex(li => li.dataset.index === at));
    }
  };
  const pick = li => {
    flip(checks[li.dataset.index]);
    if (input.value) { input.value = ""; filter(); move([...list.children].findIndex(x => x.dataset.index === li.dataset.index)); }
  };
  input.addEventListener("input", () => { filter(); move(-1); show(list.children.length > 0); });
  input.addEventListener("blur", () => { if (!sheet) show(false); });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) { filter(); show(list.children.length > 0, true); }
      const count = list.children.length;
      if (count) move(e.key === "ArrowDown" ? (active + 1) % count : (active <= 0 ? count : active) - 1);
    } else if (e.key === "Enter" && !list.hidden && active >= 0) {
      e.preventDefault();
      pick(list.children[active]);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      show(false);
    } else if (e.key === "Backspace" && !input.value) {
      const last = checks.filter(c => c.checked && !c.disabled).pop();
      if (last) flip(last);
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(li); });
  box.addEventListener("pointerdown", () => { input.inputMode = rises() ? "none" : ""; }); // no keyboard over the list
  box.addEventListener("click", e => {
    if (e.target.closest("button") || input.disabled) return;
    input.focus();
    if (rises() && !sheet) { filter(); show(list.children.length > 0, true); }
  });
  const form = set.closest("form");
  if (form) form.addEventListener("reset", () => setTimeout(draw));
  draw();
});
})();
