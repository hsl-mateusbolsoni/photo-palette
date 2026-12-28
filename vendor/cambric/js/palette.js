// Cambric: Colour tile, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: lets each colour tile's fill copy its value, and says "Copied" in the tile's live region. Where the
// clipboard can't be used (an http address, permission refused) the value is selected instead and the tile says
// which keys copy it, or on a touch screen that it's selected (copyText, shared with the code block and copy button).
// Without this the fills stay disabled and the value can still be selected and copied by hand.
each(".cb-colour button.cb-colour-fill:disabled", b => { b.disabled = false; });
document.addEventListener("click", async e => {
  const button = e.target.closest("button.cb-colour-fill");
  const tile = button && button.closest(".cb-colour");
  const value = tile && tile.querySelector(".cb-colour-value");
  if (!value) return;
  const said = tile.querySelector(".cb-colour-said");
  const words = await copyText(value, value.textContent.trim());
  if (!said) return;
  said.textContent = words;
  clearTimeout(button.dsColourTimer);
  button.dsColourTimer = setTimeout(() => { said.textContent = ""; }, 2000);
});
})();
