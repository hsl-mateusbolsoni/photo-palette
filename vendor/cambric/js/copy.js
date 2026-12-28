// Cambric: Copy, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: shows each Copy button and copies its value. Copied, the button's icon turns into a check for three seconds
// and the live line beside it says "Copied" to screen readers. Where the clipboard can't be used (an http address,
// permission refused) the value is selected instead and the line shows which keys copy it, or on a touch screen that
// it's selected (copyText, shared with the code block and colour tiles). data-copy, on the value or on a button that
// stands alone, copies other text than it shows, such as a figure without its currency.
// Without this the button stays hidden, and the value is still there to select and copy by hand.
each(".cb-copy-button[hidden]", b => { b.hidden = false; });
document.addEventListener("click", async e => {
  const button = e.target.closest(".cb-copy-button");
  const box = button && button.closest(".cb-copy");
  if (!box) return;
  const value = box.querySelector(".cb-copy-value"), field = value && "value" in value ? value : null;
  const text = button.dataset.copy ?? (value && (value.dataset.copy ?? (field ? field.value : value.innerText.trim())));
  if (text == null) return;
  const said = box.querySelector(".cb-copy-said"), drawing = button.querySelector("use");
  let words = await copyText(value || box, text);
  const copied = words === "Copied";
  if (!copied && field) field.select();
  if (!copied && !value) { getSelection().removeAllRanges(); words = "Couldn't copy"; }
  const icon = (from, to) => drawing && drawing.setAttribute("href", drawing.getAttribute("href").replace(`#${from}`, `#${to}`));
  const rest = () => { button.classList.remove("cb-is-copied"); icon("check", "copy"); if (said) said.textContent = ""; };
  clearTimeout(button.dsCopyTimer);
  rest();
  if (copied) { button.classList.add("cb-is-copied"); icon("copy", "check"); }
  if (said) said.textContent = words;
  button.dsCopyTimer = setTimeout(rest, 3000);
});
})();
