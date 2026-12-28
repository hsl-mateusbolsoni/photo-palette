// Cambric: Code block, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Copy a value and return the words to show: "Copied". Where the clipboard can't be used (an http address, permission
// refused) the value is selected instead, and the words say which keys copy it, or on a touch screen that it's selected.
const copyText = async (node, text = node.innerText) => {
  try {
    await navigator.clipboard.writeText(text);
    return "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(node);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    return matchMedia("(hover: none) and (pointer: coarse)").matches ? "Selected"
      : /Mac/.test(navigator.platform || navigator.userAgent) ? "Press ⌘C" : "Press Ctrl+C";
  }
};

// Optional: shows each code block's Copy button and copies the code. Where the clipboard can't be used (an http
// address, permission refused) the code is selected instead and the button says which keys copy it, or on a
// touch screen that it's selected (copyText, shared with the copy button and colour tiles).
// Without this the button stays hidden and the code can still be selected and copied by hand.
each(".cb-code-copy[hidden]", b => { b.hidden = false; });
document.addEventListener("click", async e => {
  const button = e.target.closest(".cb-code-copy");
  const pre = button && button.closest(".cb-code")?.querySelector("pre");
  if (!pre) return;
  const label = button.querySelector(".cb-code-copy-label") || button, drawing = button.querySelector("use");
  const quiet = button.classList.contains("cb-button-icon") || button.dsCodeQuiet;
  const icon = (from, to) => drawing && drawing.setAttribute("href", drawing.getAttribute("href").replace(`#${from}`, `#${to}`));
  // An icon-only button shows its words only when they say what to do next, such as the keys to press.
  const words = on => { if (quiet) { button.classList.toggle("cb-button-icon", !on); label.classList.toggle("cb-hidden", !on); } };
  const said = await copyText(pre), copied = said === "Copied";
  button.dsCodeQuiet = quiet;
  clearTimeout(button.dsCodeTimer);
  icon("check", "copy");
  label.textContent = said;
  words(!copied);
  if (copied) icon("copy", "check");
  button.dsCodeTimer = setTimeout(() => { label.textContent = "Copy"; words(false); icon("check", "copy"); }, 3000);
});
})();
