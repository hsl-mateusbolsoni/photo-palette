// Cambric: Notice, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: the close button hides its notice. Without this the notice still reads; it just stays.
// Focus would drop to the page with the button, so it moves to the next thing that takes it after the notice (or, at the
// very end of the page, the one before).
const noticeFocusable = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";
document.addEventListener("click", e => {
  const close = e.target.closest(".cb-notice-close");
  if (!close) return;
  const notice = close.closest(".cb-notice"), had = document.activeElement === close;
  notice.hidden = true;
  if (!had) return;
  const all = [...document.querySelectorAll(noticeFocusable)].filter(el => !notice.contains(el) && el.getClientRects().length);
  const next = all.find(el => notice.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    || all.reverse().find(el => notice.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
  if (next) next.focus();
});
})();
