// Cambric: Button, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional. An inactive or loading button (aria-disabled="true") still takes the press, so the page can say why it
// won't run, but it never sends its form. An icon-only button whose drawing didn't arrive (no icons.svg, or no such
// icon in it) shows its name in words instead of an empty box.
document.addEventListener("click", e => {
  const btn = e.target.closest?.('button[aria-disabled="true"]');
  if (btn && btn.form && btn.type === "submit") e.preventDefault();
}, true);
window.addEventListener("load", () => {
  for (const btn of document.querySelectorAll(".cb-button-icon[aria-label]")) {
    const use = btn.querySelector(".cb-icon use");
    if (!use || !btn.getClientRects().length) continue;
    let box;
    try { box = use.getBBox(); } catch { box = { width: 0, height: 0 }; }
    if (!box.width && !box.height) btn.classList.add("cb-is-bare");
  }
});
})();
