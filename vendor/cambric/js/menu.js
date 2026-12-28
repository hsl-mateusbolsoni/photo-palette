// Cambric: Menu, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: on a phone a menu people open rises from the bottom of the screen, over a veil, with a head that says what
// its actions are for. The list goes to the browser's top layer, so nothing round it cuts it off, and back under its
// button when it closes. A press on the veil only closes it; pulling the head down does too. Without this, or where
// the browser has no popover, the list opens under its button. A menu already open in the page stays where it is.
{
  let pressed = 0;
  for (const kind of ["click", "keydown", "contextmenu"]) document.addEventListener(kind, () => { pressed = performance.now(); }, true);
  const small = menu => getComputedStyle(menu).getPropertyValue("--cb-menu-up").trim() === "1";
  const listOf = menu => menu.querySelector(":scope > .cb-menu-list");
  const lower = menu => {
    const list = listOf(menu);
    menu.classList.remove("cb-menu-up");
    list.querySelector(":scope > .cb-menu-head")?.remove();
    list.style.translate = list.style.transition = "";
    if (!list.hasAttribute("popover")) return;
    if (list.matches(":popover-open")) list.hidePopover();
    list.removeAttribute("popover");
  };
  const raise = menu => {
    const list = listOf(menu), button = menu.querySelector(":scope > summary");
    const had = document.activeElement;
    const head = document.createElement("li");
    head.className = "cb-menu-head";
    head.setAttribute("role", "presentation");
    head.textContent = (button.getAttribute("aria-label") || button.textContent).trim();
    list.prepend(head);
    menu.classList.add("cb-menu-up");
    list.setAttribute("popover", "manual");
    list.showPopover();
    if (menu.contains(had) && had !== document.activeElement) had.focus({ preventScroll: true });
    pullDown(head, list, () => { menu.open = false; button.focus({ preventScroll: true }); });
  };
  document.addEventListener("toggle", e => {
    const menu = e.target;
    if (!(menu.matches && menu.matches("details.cb-menu:not(.cb-is-open)")) || !listOf(menu) || !listOf(menu).showPopover) return;
    const up = menu.classList.contains("cb-menu-up");
    if (!menu.open) { if (up) lower(menu); return; }
    if (!up && performance.now() - pressed < 500 && small(menu)) raise(menu);
  }, true);
  document.addEventListener("click", e => {
    const menu = document.querySelector("details.cb-menu-up[open]:not(.cb-is-open)");
    if (!menu || listOf(menu).contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    menu.open = false;
    menu.querySelector(":scope > summary")?.focus({ preventScroll: true });
  }, true);
  // Turned on its side or widened past a phone, an open one goes back under its button.
  addEventListener("resize", () => { for (const m of document.querySelectorAll("details.cb-menu-up[open]:not(.cb-is-open)")) if (!small(m)) lower(m); });
}
// Optional: Escape or a press outside closes an open menu. The menu works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const m of document.querySelectorAll("details.cb-menu[open]:not(.cb-is-open)")) {
    m.open = false;
    m.querySelector("summary")?.focus();
  }
});
document.addEventListener("click", e => {
  for (const m of document.querySelectorAll("details.cb-menu[open]:not(.cb-is-open)")) {
    if (!m.contains(e.target)) m.open = false;
  }
});
// The items that can be used, in order, and an item's own words (without the shortcut drawn at its end).
const menuItems = menu => [...menu.querySelectorAll(".cb-menu-item")].filter(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
const menuWords = item => [...item.childNodes].filter(n => !(n.nodeType === 1 && n.matches(".cb-kbd"))).map(n => n.textContent).join("").trim().toLowerCase();
// Optional: arrow keys move through the items, as people expect in any list of actions. Down or Up on the menu
// button opens it on the first or last item; Home and End jump to the ends; items that can't be used are skipped.
// Tab still moves through the items too, so the menu works the same without this.
document.addEventListener("keydown", e => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const menu = e.target.closest("details.cb-menu");
  if (!menu) return;
  const items = menuItems(menu);
  if (!items.length) return;
  const onButton = e.target === menu.querySelector("summary");
  if (onButton && (e.key === "Home" || e.key === "End")) return;
  e.preventDefault();
  if (onButton) {
    menu.open = true;
    (e.key === "ArrowUp" ? items[items.length - 1] : items[0]).focus();
    return;
  }
  const at = items.indexOf(e.target);
  const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
    : (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
  items[next].focus();
});
// Optional: letters. In a list with access letters (an item's <u class="cb-menu-key">), pressing one picks that item,
// as text-mode menus did. Otherwise typing moves to the next item that starts with what was typed; the same letter
// again goes on to the next one, and a pause of half a second starts the word afresh.
let menuTyped = "", menuTypedAt = 0;
document.addEventListener("keydown", e => {
  if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.key === " ") return;
  const menu = e.target.closest && e.target.closest("details.cb-menu[open]:not(.cb-is-open)");
  if (!menu || !(e.target.matches(".cb-menu-item") || e.target === menu.querySelector("summary"))) return;
  const items = menuItems(menu), key = e.key.toLowerCase();
  if (menu.querySelector(".cb-menu-key")) {
    const keyed = items.find(i => { const u = i.querySelector(".cb-menu-key"); return u && u.textContent.trim().toLowerCase() === key; });
    if (!keyed) return;
    e.preventDefault();
    keyed.focus();
    keyed.click();
    return;
  }
  const now = Date.now();
  menuTyped = now - menuTypedAt > 500 ? key : menuTyped + key;
  menuTypedAt = now;
  const same = [...menuTyped].every(c => c === key);
  const word = same ? key : menuTyped;
  // One letter, or the same one again, looks past the item you're on; a longer word may still match it.
  const from = items.indexOf(e.target) + (same ? 1 : 0);
  const order = from <= 0 ? items : [...items.slice(from), ...items.slice(0, from)];
  const found = order.find(i => menuWords(i).startsWith(word));
  if (!found) return;
  e.preventDefault();
  found.focus();
});
// Optional: an item with a tick turns on and off when pressed (role="menuitemcheckbox"); one of a set
// (role="menuitemradio") is chosen and the others in its group are not. Without this, the page's own code sets
// aria-checked, as it would for any button.
document.addEventListener("click", e => {
  const item = e.target.closest && e.target.closest(".cb-menu-item[role='menuitemcheckbox'], .cb-menu-item[role='menuitemradio']");
  if (!item || item.disabled || item.getAttribute("aria-disabled") === "true") return;
  if (item.getAttribute("role") === "menuitemcheckbox") {
    item.setAttribute("aria-checked", item.getAttribute("aria-checked") === "true" ? "false" : "true");
    return;
  }
  const group = item.closest("[role='group'], .cb-menu-list");
  for (const other of group.querySelectorAll(".cb-menu-item[role='menuitemradio']")) other.setAttribute("aria-checked", other === item ? "true" : "false");
});
// Optional: running an item closes the list and puts focus back on the menu button, as any menu does. A ticked item
// (menuitemcheckbox, menuitemradio) leaves it open, so several settings can be changed at once. If the item's own
// code moved focus somewhere else, such as into a dialog, focus stays there. Without this the list stays open
// until the menu button is pressed again.
document.addEventListener("click", e => {
  const item = e.target.closest && e.target.closest(".cb-menu-item");
  const menu = item && item.closest("details.cb-menu[open]:not(.cb-is-open)");
  if (!menu || item.disabled || item.getAttribute("aria-disabled") === "true") return;
  if (/^menuitem(checkbox|radio)$/.test(item.getAttribute("role") || "")) return;
  const had = document.activeElement;
  menu.open = false;
  if (had === item || had === document.body || !had || menu.contains(had)) menu.querySelector("summary")?.focus();
});
})();
