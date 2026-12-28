// Cambric: Toast, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: toasts in a .cb-toast-region. One the page adds later goes first, so the newest is nearest the edge
// and first to be read; one polite live region says each new message once, and focus stays where it was. Each toast
// closes on its own: its dismiss button, or Escape while focus is in it, which puts focus back where it came from.
// Toasts already on the page when it loads are left in their order. Without this, role="status" on each one speaks
// and the page's own code removes it.
// On a phone a region with several shows only the newest, the rest stacked behind it: a tap on it, or its button for the
// keyboard and screen readers, opens them into a column, and a press anywhere else folds them again. data-all on the
// region puts the button's words in another language.
const toastSay = document.createElement("div");
toastSay.className = "cb-hidden";
toastSay.setAttribute("role", "status");
(document.body || document.documentElement).append(toastSay);
let toastReady = false, toastBack = null;
document.addEventListener("focusin", e => { if (!e.target.closest(".cb-toast-region")) toastBack = e.target; });
const toastFold = region => {
  const open = region.classList.contains("cb-is-spread"), several = region.querySelectorAll(":scope > .cb-toast").length > 1;
  if (!several) region.classList.remove("cb-is-spread");
  region.classList.toggle("cb-toast-stack", several && !open);
  if (several && !region.querySelector(":scope > .cb-toast-all")) {
    const all = document.createElement("button");
    all.type = "button";
    all.className = "cb-toast-all";
    all.setAttribute("aria-label", region.dataset.all || "Show all messages");
    region.append(all);
  } else if (!several) region.querySelector(":scope > .cb-toast-all")?.remove();
};
each(".cb-toast-region", region => {
  toastFold(region);
  new MutationObserver(() => toastFold(region)).observe(region, { childList: true });
  region.addEventListener("click", e => {
    const all = region.querySelector(":scope > .cb-toast-all");
    if (!all || !all.offsetParent || (e.target !== all && e.target.closest("a, button"))) return;
    const had = document.activeElement === all;
    region.classList.add("cb-is-spread");
    toastFold(region);
    if (had) region.querySelector(".cb-toast-close")?.focus();
  });
  document.addEventListener("pointerdown", e => {
    if (!region.classList.contains("cb-is-spread") || region.contains(e.target)) return;
    region.classList.remove("cb-is-spread");
    toastFold(region);
  });
});
const toastClose = toast => {
  const region = toast.parentElement, had = toast.contains(document.activeElement);
  const all = [...region.querySelectorAll(":scope > .cb-toast")], rest = all.filter(t => t !== toast);
  const next = rest[all.indexOf(toast)] || rest[rest.length - 1];
  toast.remove();
  toastFold(region);
  if (!had) return;
  const button = next && next.querySelector(".cb-toast-close");
  (button || (toastBack && toastBack.isConnected ? toastBack : document.body)).focus();
};
each(".cb-toast-region > .cb-toast", toast => {
  if (toastReady) {
    toast.parentElement.prepend(toast);
    toast.removeAttribute("role");
    // A line of its own, so two toasts at once are both said; it goes once said.
    const line = document.createElement("p");
    line.textContent = [...toast.childNodes].filter(n => !(n.nodeType === 1 && n.matches(".cb-toast-close, .cb-toast-count"))).map(n => n.textContent).join(" ").trim().replace(/\s+/g, " ");
    setTimeout(() => toastSay.append(line), 100);
    setTimeout(() => line.remove(), 8000);
  }
  const close = toast.querySelector(".cb-toast-close");
  if (close) close.addEventListener("click", () => toastClose(toast));
  // Undo or Try again answers the toast, so it goes too. The page listens on the button for the work itself.
  const action = toast.querySelector(".cb-toast-action");
  if (action) action.addEventListener("click", () => toastClose(toast));
  toast.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    toastClose(toast);
  });
});
toastReady = true;
})();
