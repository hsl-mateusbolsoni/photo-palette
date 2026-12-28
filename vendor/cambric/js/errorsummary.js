// Cambric: Error summary, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: a link in an error summary moves focus to its field, not only the page, and scrolls the field's label (or
// its group's legend) into view with it, so people see what the field asks. A link to a group, such as a fieldset's
// id, goes to its first field. Without this the link still jumps to the field.
document.addEventListener("click", e => {
  const link = e.target.closest && e.target.closest(".cb-errorsummary a[href^='#']");
  if (!link) return;
  let id = link.hash.slice(1);
  try { id = decodeURIComponent(id); } catch (x) {} // a mangled address is looked up as written
  const target = document.getElementById(id);
  if (!target) return;
  const field = target.matches("input, select, textarea") ? target : target.querySelector("input:not([type='hidden']), select, textarea");
  if (!field) return;
  e.preventDefault();
  const legend = field.closest("fieldset")?.querySelector("legend");
  const label = field.labels && field.labels[0];
  (legend || label || field).scrollIntoView({ block: "start" });
  field.focus({ preventScroll: true });
});
})();
