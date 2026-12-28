// Cambric: Carousel, on its own. Load this or components.js, not both. Built from components/; don't edit.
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

// Optional: shows each carousel's Previous and Next buttons. Each scrolls the row by what is in view, a page at a
// time, and is marked unavailable at its end (aria-disabled, so it keeps focus); the line beside them says which
// slides are in view, such as "1 to 3 of 8". On a phone dots under the row
// take the buttons' place. It also fades the edge the row goes on past, fills .cb-carousel-dots, and
// marks the small picture of the slide in view. Without this the buttons stay hidden and the row still scrolls.
{
  const slides = list => [...list.children];
  const update = carousel => {
    const list = carousel.querySelector(".cb-carousel-list");
    const prev = carousel.querySelector(".cb-carousel-prev"), next = carousel.querySelector(".cb-carousel-next");
    const said = carousel.querySelector(".cb-carousel-said");
    const max = list.scrollWidth - list.clientWidth, at = Math.abs(list.scrollLeft);
    if (prev) prev.setAttribute("aria-disabled", at <= 1 ? "true" : "false");
    if (next) next.setAttribute("aria-disabled", at >= max - 1 ? "true" : "false");
    list.classList.toggle("cb-carousel-more-start", at > 1);
    list.classList.toggle("cb-carousel-more-end", at < max - 1);
    const here = Math.round(at / (list.clientWidth || 1));
    const start = s => Math.abs(getComputedStyle(list).direction === "rtl" ? s.getBoundingClientRect().right - list.getBoundingClientRect().right : s.getBoundingClientRect().left - list.getBoundingClientRect().left);
    const all = slides(list), first = at >= max - 1 && max > 1 ? all.length - 1 : all.reduce((b, s, i) => start(s) < start(all[b]) ? i : b, 0);
    const dots = carousel.querySelector(".cb-carousel-dots");
    if (dots) [...dots.children].forEach((d, i) => d.classList.toggle("cb-is-on", i === first));
    const count = carousel.querySelector(".cb-carousel-swipe:not(.cb-carousel-dots)");
    if (count) count.textContent = `${first + 1} of ${all.length}`;
    carousel.querySelectorAll(".cb-carousel-picks a").forEach((a, i) => i === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    if (!said) return;
    const box = list.getBoundingClientRect();
    const seen = slides(list).map((s, i) => [s.getBoundingClientRect(), i + 1]).filter(([r]) => r.left >= box.left - 1 && r.right <= box.right + 1).map(([, n]) => n);
    const words = seen.length ? (seen.length === 1 ? `${seen[0]} of ${all.length}` : `${seen[0]} to ${seen[seen.length - 1]} of ${all.length}`) : "";
    if (said.textContent !== words) said.textContent = words;
  };
  each(".cb-carousel", carousel => {
    const list = carousel.querySelector(".cb-carousel-list");
    const nav = carousel.querySelector(".cb-carousel-nav");
    if (!list) return;
    if (nav) nav.hidden = false;
    if (nav && !carousel.querySelector(".cb-carousel-dots, .cb-carousel-picks")) {
      const swipe = document.createElement("div");
      swipe.className = slides(list).length > 8 ? "cb-carousel-swipe" : "cb-carousel-swipe cb-carousel-dots";
      swipe.setAttribute("aria-hidden", "true");
      list.after(swipe);
    }
    const dots = carousel.querySelector(".cb-carousel-dots");
    if (dots) dots.replaceChildren(...slides(list).map(() => document.createElement("span")));
    let timer;
    list.addEventListener("scroll", () => { clearTimeout(timer); timer = setTimeout(() => update(carousel), 100); }, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(() => update(carousel)).observe(list);
    update(carousel);
  });
  document.addEventListener("click", e => {
    // A small picture moves only its own row, not the page.
    const pick = e.target.closest && e.target.closest(".cb-carousel-picks a[href^='#']");
    const slide = pick && document.getElementById(pick.getAttribute("href").slice(1));
    if (slide) {
      e.preventDefault();
      const row = slide.closest(".cb-carousel-list");
      row.scrollBy({ left: slide.getBoundingClientRect().left - row.getBoundingClientRect().left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    const button = e.target.closest && e.target.closest(".cb-carousel-prev, .cb-carousel-next");
    const carousel = button && button.closest(".cb-carousel");
    if (!carousel || button.getAttribute("aria-disabled") === "true") return;
    const list = carousel.querySelector(".cb-carousel-list");
    const way = (button.matches(".cb-carousel-next") ? 1 : -1) * (getComputedStyle(list).direction === "rtl" ? -1 : 1);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: way * list.clientWidth, behavior: still ? "auto" : "smooth" });
  });
}
})();
