// Cambric: Inline edit, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: each .cb-inlineedit opens in place. Its value (a link to the edit page) becomes a button; a press, Enter or
// Space hides it and shows the form after it, with focus in the field and its words selected. Escape or Cancel puts
// back what was there and closes it; either way focus goes back to the value. Save checks the field first: if it is
// wrong, the form's hidden .cb-inlineedit-error shows under it (or the browser's own words) and focus stays. A form with an
// action is then sent as usual; one without is the page's own to save (listen for submit): the script writes what
// was typed into the value's words (.cb-inlineedit-text), closes it and says "Saved" (or the form's data-saved) to
// screen readers. Without this script the value stays a link to the edit page.
each(".cb-inlineedit", box => {
  const value = box.querySelector(".cb-inlineedit-value[href]");
  const form = box.querySelector(".cb-inlineedit-form");
  const field = form && form.querySelector("input, textarea, select");
  if (!value || !field) return;
  const words = value.querySelector(".cb-inlineedit-text") || value;
  const status = document.createElement("span");
  status.className = "cb-hidden";
  status.setAttribute("role", "status");
  box.append(status);
  value.setAttribute("role", "button");
  form.noValidate = true;
  let was = field.value;
  const error = () => form.querySelector(".cb-inlineedit-error");
  const described = (id, on) => {
    const ids = (field.getAttribute("aria-describedby") || "").split(" ").filter(x => x && x !== id);
    if (on) ids.push(id);
    if (ids.length) field.setAttribute("aria-describedby", ids.join(" ")); else field.removeAttribute("aria-describedby");
  };
  const clear = () => {
    field.removeAttribute("aria-invalid");
    const e = error();
    if (e) { e.hidden = true; if (e.id) described(e.id, false); }
  };
  const open = () => {
    was = field.value;
    status.textContent = "";
    value.hidden = true;
    form.hidden = false;
    field.focus();
    if (field.select) field.select();
  };
  const close = () => {
    form.hidden = true;
    value.hidden = false;
    value.focus();
  };
  const cancel = () => {
    field.value = was;
    clear();
    close();
  };
  value.addEventListener("click", e => { e.preventDefault(); open(); });
  value.addEventListener("keydown", e => {
    if (e.key === " ") { e.preventDefault(); open(); }
  });
  form.addEventListener("keydown", e => {
    if (e.key === "Escape" && !form.hidden) { e.preventDefault(); e.stopPropagation(); cancel(); }
  });
  form.addEventListener("click", e => {
    if (e.target.closest(".cb-inlineedit-cancel")) cancel();
  });
  field.addEventListener("input", () => { if (field.checkValidity()) clear(); });
  form.addEventListener("submit", e => {
    if (!field.checkValidity()) {
      e.preventDefault();
      let msg = error();
      if (!msg) {
        msg = document.createElement("p");
        msg.className = "cb-inlineedit-error";
        msg.textContent = field.validationMessage;
        form.append(msg);
      }
      if (!msg.id) msg.id = `inlineedit-error-${Math.random().toString(36).slice(2, 8)}`;
      msg.hidden = false;
      field.setAttribute("aria-invalid", "true");
      described(msg.id, true);
      field.focus();
      return;
    }
    if (form.hasAttribute("action")) return;
    e.preventDefault();
    words.textContent = field.value.trim();
    was = field.value;
    clear();
    close();
    status.textContent = form.dataset.saved || "Saved";
  });
});
})();
