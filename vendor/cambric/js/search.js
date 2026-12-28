// Cambric: Search field, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: Clear empties the box and puts the cursor back in it. Without this, Clear resets the form to how the page loaded it.
document.addEventListener("click", e => {
  const clear = e.target.closest(".cb-search button[type=reset]");
  if (!clear) return;
  const input = clear.closest(".cb-search").querySelector("input");
  if (!input) return;
  e.preventDefault();
  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});
})();
