// Cambric: Formatted input, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: sets out a field as people type, from its data-mask: # is a figure, A a letter, * either; anything else
// is a separator the script adds ("### #### ####", "#### AA", "*****-*****"). It reformats after every change, typed or
// pasted, so no key or paste is blocked. Characters the mask has no place for (a letter in a phone number, the
// spaces people type themselves) are left out; characters past the end of the mask are kept as they are, for the form
// to check, never dropped. Letters are set in capitals. The caret stays after the same character it was after, and
// deleting next to a separator deletes the character beyond it, so Backspace never seems to do nothing.
const maskSlot = { "#": /\d/, A: /[a-z]/i, "*": /[a-z\d]/i };
const maskKeep = mask => {
  const kinds = [...new Set([...mask].filter(c => maskSlot[c]))];
  return c => kinds.some(k => maskSlot[k].test(c));
};
const maskFormat = (mask, chars) => {
  let out = "", i = 0;
  for (const m of mask) {
    if (i >= chars.length) break;
    if (maskSlot[m]) out += m === "#" ? chars[i++] : chars[i++].toUpperCase();
    else out += m;
  }
  return out + chars.slice(i).join("");
};
each("input[data-mask]", field => {
  const mask = field.dataset.mask, keep = maskKeep(mask);
  const chars = text => [...text].filter(keep);
  let last = chars(field.value);
  field.value = maskFormat(mask, last);
  field.addEventListener("input", e => {
    if (e.isComposing) return;
    const caret = field.selectionStart ?? field.value.length;
    const now = chars(field.value);
    let before = chars(field.value.slice(0, caret)).length;
    // Only a separator went: take the character beyond it instead.
    if (now.join("") === last.join("") && field.value.length < maskFormat(mask, last).length) {
      if (e.inputType === "deleteContentBackward" && before > 0) now.splice(--before, 1);
      else if (e.inputType === "deleteContentForward" && before < now.length) now.splice(before, 1);
    }
    last = now;
    const text = maskFormat(mask, now);
    if (text !== field.value) field.value = text;
    // Put the caret back after the same character: count kept characters up to it in the new text.
    let at = 0;
    for (let seen = 0; at < text.length && seen < before; at++) if (keep(text[at])) seen++;
    if (document.activeElement === field) field.setSelectionRange(at, at);
  });
});
})();
