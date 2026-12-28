// Cambric: Password, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: shows each password box's Show button, and pressing it swaps the box between hidden and plain text.
// Sending the form hides the password again, so the browser never saves it as plain text.
// Without this the button stays hidden and the box is a plain password box.
each(".cb-password-toggle[hidden]", b => { b.hidden = false; });
document.addEventListener("click", e => {
  const button = e.target.closest(".cb-password-toggle");
  const input = button && button.closest(".cb-password")?.querySelector("input");
  if (!input) return;
  const show = button.getAttribute("aria-pressed") !== "true";
  button.setAttribute("aria-pressed", String(show));
  input.type = show ? "text" : "password";
});
document.addEventListener("submit", e => {
  for (const button of e.target.querySelectorAll(".cb-password-toggle[aria-pressed=true]")) {
    button.setAttribute("aria-pressed", "false");
    const input = button.closest(".cb-password")?.querySelector("input");
    if (input) input.type = "password";
  }
});
// The rules for a new password (.cb-password-rules after the box, in the same field) tick as people type. A rule with
// data-min="12" needs that many characters and says how many are left; one with data-without="marlow, lane" needs none of
// those words in it. A screen reader hears how many rules are met a second after typing stops.
each(".cb-password-rules", list => {
  const input = list.parentElement.querySelector(".cb-password input");
  if (!input) return;
  const said = document.createElement("p");
  said.className = "cb-hidden";
  said.setAttribute("role", "status");
  list.after(said);
  const rules = [...list.children].map(li => {
    const left = document.createElement("span");
    const words = document.createElement("span");
    words.append(...[...li.childNodes].filter(n => !(n.nodeType === 1 && n.matches(".cb-icon"))));
    words.append(left);
    li.append(words);
    return { li, left, min: Number(li.dataset.min) || 0, without: (li.dataset.without || "").toLowerCase().split(",").map(x => x.trim()).filter(Boolean) };
  });
  let wait;
  const check = e => {
    const value = input.value, long = [...value].length;
    let met = 0;
    for (const { li, left, min, without } of rules) {
      const ok = (min || without.length) > 0 && long > 0 && long >= min && !without.some(x => value.toLowerCase().includes(x));
      li.classList.toggle("cb-is-met", ok);
      left.textContent = min && long && long < min ? `, ${min - long} to go` : "";
      met += ok;
    }
    if (!e) return;
    clearTimeout(wait);
    wait = setTimeout(() => { said.textContent = value ? `${met} of ${rules.length} rules met` : ""; }, 1000);
  };
  input.addEventListener("input", check);
  check();
});
})();
