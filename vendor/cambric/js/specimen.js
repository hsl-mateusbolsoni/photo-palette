// Cambric: Type specimen, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
// Optional: draws the chosen character large, with its name (data-name on its radio) and its code. Without this the grid
// still works as a list to read, and the character written in the page stays the large one.
document.addEventListener("change", e => {
  const part = e.target.closest && e.target.closest(".cb-specimen");
  if (!part || e.target.type !== "radio") return;
  const put = (name, text) => { const el = part.querySelector(name); if (el) el.textContent = text; };
  put(".cb-specimen-glyph", e.target.value);
  put(".cb-specimen-label", e.target.dataset.name || "");
  put(".cb-specimen-code", [...e.target.value].map(c => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(" "));
});
})();
