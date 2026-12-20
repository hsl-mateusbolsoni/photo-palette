// Cambric: Banner, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: the dismiss button hides its banner. Without this the banner still reads; it just stays.
// Hiding the button that has focus would drop focus to the page, so focus moves to the next thing that takes it
// after the banner (or, at the very end of the page, the one before), as if the banner had never been there.
const bannerFocusable = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";
document.addEventListener("click", e => {
  const close = e.target.closest(".cb-banner-close");
  if (!close) return;
  const banner = close.closest(".cb-banner");
  const had = document.activeElement === close;
  banner.hidden = true;
  if (!had) return;
  const all = [...document.querySelectorAll(bannerFocusable)].filter(el => !banner.contains(el) && el.getClientRects().length);
  const next = all.find(el => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    || all.reverse().find(el => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
  if (next) next.focus();
});
})();
