// Cambric: Context menu, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: right-click inside a .cb-contextmenu region, or Shift+F10 or the context-menu key while focus is in it,
// opens the region's own menu where people are: at the pointer, or under the focused element from the keyboard. Its
// first item takes focus; Escape, running an item or a press outside closes it, and focus goes back to where it was.
// Right-click in a text field, on selected text or with Shift held keeps the browser's own menu, so copy and paste
// still work. Without this, right-click gives the browser's menu and the menu's own button opens the same actions.
{
  let opener = null, openedAt = 0;
  const place = (menu, x, y) => {
    const list = menu.querySelector(".cb-menu-list");
    menu.classList.add("cb-menu-at");
    menu.open = true;
    const box = menu.getBoundingClientRect(), w = list.offsetWidth, h = list.offsetHeight, edge = 8;
    const rtl = getComputedStyle(menu).direction === "rtl";
    let left = rtl ? x - w : x;
    left = Math.max(edge, Math.min(left, innerWidth - w - edge));
    const top = y + h + edge > innerHeight && y - h > edge ? y - h : y;
    menu.style.setProperty("--cb-at-x", `${Math.round(left - box.left)}px`);
    menu.style.setProperty("--cb-at-y", `${Math.round(top - box.top)}px`);
    const first = [...list.querySelectorAll(".cb-menu-item")].find(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
    if (first) first.focus({ preventScroll: true });
    openedAt = Date.now();
  };
  const close = menu => {
    menu.open = false;
  };
  const regionMenu = region => region && region.querySelector("details.cb-menu");
  document.addEventListener("contextmenu", e => {
    const region = e.target.closest && e.target.closest(".cb-contextmenu");
    const menu = regionMenu(region);
    if (!menu || e.shiftKey || Date.now() - openedAt < 300) return;
    if (e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || String(getSelection()).trim()) return;
    e.preventDefault();
    opener = document.activeElement !== document.body && region.contains(document.activeElement) ? document.activeElement : null;
    // A keyboard-made event has no pointer: open under the focused element instead.
    if (e.button === -1 || (e.clientX === 0 && e.clientY === 0)) {
      const r = (region.contains(document.activeElement) ? document.activeElement : region).getBoundingClientRect();
      place(menu, r.left, r.bottom);
    } else {
      place(menu, e.clientX, e.clientY);
    }
  });
  document.addEventListener("keydown", e => {
    if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
    const region = e.target.closest && e.target.closest(".cb-contextmenu");
    const menu = regionMenu(region);
    if (!menu || e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || menu.contains(e.target) && e.target !== menu.querySelector("summary")) return;
    e.preventDefault();
    opener = e.target;
    const r = e.target.getBoundingClientRect();
    place(menu, document.dir === "rtl" || getComputedStyle(e.target).direction === "rtl" ? r.right : r.left, r.bottom);
  });
  // Escape closes a menu opened at the pointer and goes back to where it was opened from.
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const menu = document.querySelector("details.cb-menu.cb-menu-at[open]");
    if (!menu) return;
    e.stopPropagation();
    close(menu);
  }, true);
  // Running an item or pressing outside closes it too (menu.js does the same for any menu; this works alone).
  document.addEventListener("click", e => {
    const menu = document.querySelector("details.cb-menu.cb-menu-at[open]");
    if (!menu) return;
    const item = e.target.closest && e.target.closest(".cb-menu-item");
    if (menu.contains(e.target) && !(item && !/^menuitem(checkbox|radio)$/.test(item.getAttribute("role") || ""))) return;
    if (menu.querySelector("summary")?.contains(e.target)) return;
    close(menu);
  });
  // However it closed, the list goes back under its button, and focus that was in the menu returns to the opener.
  document.addEventListener("toggle", e => {
    const menu = e.target;
    if (!(menu.matches && menu.matches("details.cb-menu.cb-menu-at")) || menu.open) return;
    menu.classList.remove("cb-menu-at");
    menu.style.removeProperty("--cb-at-x");
    menu.style.removeProperty("--cb-at-y");
    const back = opener;
    opener = null;
    if (back && back.isConnected && (menu.contains(document.activeElement) || document.activeElement === document.body)) back.focus();
  }, true);
}
})();
