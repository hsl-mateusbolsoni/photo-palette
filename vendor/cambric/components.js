// Cambric components: optional extras (Escape, press outside). Everything works without it. Built from components/; don't edit.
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

// In a chart that slides on a phone (.cb-chart-slide), bring a place across into view.
const slideOf = plot => { const s = plot.closest(".cb-chart-slide"); return s && s.scrollWidth > s.clientWidth ? s : null; };
const slideTo = (plot, x) => {
  const s = slideOf(plot), r = s?.getBoundingClientRect();
  if (r && (x < r.left + 44 || x > r.right - 44)) s.scrollBy({ left: x - (r.left + r.right) / 2, behavior: "instant" });
};
// Read a chart's values: a note beside the mark under the pointer, or picked with the arrow keys (Home and End jump to the
// ends, Escape hides it). Under a finger it is a line above the chart, there only until the finger lifts. The words come from the table under the chart, or from the mark.
const readMarks = (plot, { box, count, from, spot, words, pick, slider = true, across = 1, down = -1 }) => {
  const note = document.createElement("div");
  note.className = "cb-chart-note";
  note.hidden = true;
  note.setAttribute("aria-hidden", "true");
  box.classList.add("cb-chart-read");
  box.append(note);
  plot.classList.add("cb-chart-touch");
  let at = -1, touched = false;
  const say = i => {
    const [name, ...values] = words(i);
    return name + (name ? ": " : "") + values.map(([v, n]) => v + (n ? " " + n : "")).join(", ");
  };
  const hide = () => { note.hidden = true; box.classList.remove("cb-is-reading"); pick(-1); };
  const show = (i, finger = false) => {
    at = Math.max(0, Math.min(count - 1, i));
    const [name, ...values] = words(at);
    const line = (v, n) => { const el = document.createElement("span"), b = document.createElement("strong"); b.textContent = v; el.append(b, n ? " " + n : ""); return el; };
    note.replaceChildren(...(values.length === 1 ? [line(values[0][0], values[0][1] || name)] : [name, ...values.map(v => line(...v))]));
    note.hidden = false;
    box.classList.add("cb-is-reading");
    pick(at);
    if (slider) { plot.setAttribute("aria-valuenow", at + 1); plot.setAttribute("aria-valuetext", say(at)); }
    note.style.left = note.style.top = "";
    note.classList.toggle("cb-chart-note-above", finger);
    if (finger) {
      // It covers what is above the chart for that moment, on the same background.
      let under = box;
      while (under.parentElement && getComputedStyle(under).backgroundColor === "rgba(0, 0, 0, 0)") under = under.parentElement;
      note.style.background = getComputedStyle(under).backgroundColor;
      if (note.getBoundingClientRect().top >= 0) return;
      note.classList.remove("cb-chart-note-above"); // no room above: beside the mark
    }
    note.style.background = "";
    const edge = box.getBoundingClientRect(), [x, y] = spot(at), w = note.offsetWidth, h = note.offsetHeight;
    note.style.left = Math.max(0, Math.min(edge.width - w, x - edge.left - w / 2)) + "px";
    note.style.top = (y - h - 10 < 0 ? y - edge.top + 14 : y - edge.top - h - 10) + "px";
  };
  plot.tabIndex = 0;
  if (slider) {
    plot.setAttribute("role", "slider");
    plot.setAttribute("aria-valuemin", 1);
    plot.setAttribute("aria-valuemax", count);
    plot.setAttribute("aria-valuenow", count);
    plot.setAttribute("aria-valuetext", say(count - 1));
  }
  const point = e => { touched = e.pointerType === "touch"; const i = from(e); if (i >= 0) show(i, touched); else hide(); };
  plot.addEventListener("pointermove", point);
  plot.addEventListener("pointerdown", point);
  for (const gone of ["pointerleave", "pointerup", "pointercancel"]) plot.addEventListener(gone, e => { if (gone === "pointerleave" || e.pointerType === "touch") hide(); });
  plot.addEventListener("mousedown", e => { if (touched) e.preventDefault(); }); // a tap leaves no focus ring behind
  plot.addEventListener("focus", () => { if (plot.matches(":focus-visible") && note.hidden) show(at < 0 ? count - 1 : at); });
  plot.addEventListener("blur", hide);
  plot.addEventListener("keydown", e => {
    if (e.key === "Escape") return hide();
    const on = getComputedStyle(box).direction === "rtl" ? -1 : 1, now = at < 0 ? count - 1 : at;
    const to = { ArrowLeft: now - on * across, ArrowDown: now + down, ArrowRight: now + on * across, ArrowUp: now - down, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to < 0 || to >= count) return;
    show(to);
    slideTo(plot, spot(to)[0]);
    if (slideOf(plot)) show(to);
  });
};
// A chart's words, from the table under it when that has one row for each mark: [name, [value, what], ...].
const rowWords = (box, count) => {
  const rows = [...box.querySelectorAll("table tbody tr")], heads = [...box.querySelectorAll("table thead th")].map(h => h.textContent.trim());
  if (rows.length !== count) return null;
  return i => {
    const [name, ...values] = [...rows[i].children].map(c => c.textContent.trim());
    return [/^\d+$/.test(name) ? heads[0] + " " + name : name, ...values.map((v, j) => [v, values.length > 1 ? heads[j + 1] : ""])];
  };
};
// Which of a row of columns the pointer is over, and where a column's top is.
const inRow = (plot, marks) => ({
  from: e => marks.findIndex(m => { const r = m.getBoundingClientRect(); return e.clientX >= r.left - 2 && e.clientX < r.right + 2; }),
  spot: i => { const r = marks[i].getBoundingClientRect(); return [(r.left + r.right) / 2, r.top]; },
  pick: i => marks.forEach((m, j) => m.classList.toggle("cb-is-picked", j === i)),
});

// A list that rose from the bottom follows a finger that pulls its head down, and closes past a quarter of its height or
// on a quick flick; otherwise it goes back up.
const pullDown = (head, sheet, close) => {
  let from = null, pulled = 0, speed = 0, then = 0;
  head.addEventListener("pointerdown", e => {
    if (e.button) return;
    from = e.clientY; pulled = speed = 0; then = e.timeStamp;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  head.addEventListener("pointermove", e => {
    if (from === null) return;
    const now = Math.max(0, e.clientY - from);
    speed = (now - pulled) / Math.max(1, e.timeStamp - then);
    pulled = now; then = e.timeStamp;
    sheet.style.translate = `0 ${pulled}px`;
  });
  const letGo = e => {
    if (from === null) return;
    from = null;
    sheet.style.transition = "";
    if (e.type === "pointercancel" || (pulled < sheet.offsetHeight / 4 && speed < 0.5)) { sheet.style.translate = ""; return; }
    sheet.style.translate = "0 100%";
    Promise.allSettled(sheet.getAnimations().map(a => a.finished)).then(() => { close(); sheet.style.translate = ""; });
  };
  head.addEventListener("pointerup", letGo);
  head.addEventListener("pointercancel", letGo);
};

// On a phone a button's list goes into a sheet at the bottom of the screen, over a veil, under a head with the button's
// words, and back to its place when it closes: on a link in it, a press on the veil, Escape, a pull on the head, Tab moving
// out of it, or a screen widened past a phone. A part opts in with --cb-rises in its CSS.
const rises = el => "showPopover" in el && getComputedStyle(el).getPropertyValue("--cb-rises").trim() === "1";
const riseUp = (button, list, words, done) => {
  const place = document.createComment(""), sheet = document.createElement("div"), head = document.createElement("div");
  const on = new AbortController(), listen = (to, kind, fn, capture) => to.addEventListener(kind, fn, { signal: on.signal, capture });
  sheet.className = "cb-popover cb-rise";
  sheet.setAttribute("popover", "manual");
  head.className = "cb-rise-head";
  head.setAttribute("aria-hidden", "true");
  head.textContent = words;
  list.before(place);
  place.after(sheet);
  sheet.append(head, list);
  sheet.showPopover();
  const close = back => {
    if (on.signal.aborted) return;
    on.abort();
    place.replaceWith(list);
    sheet.remove();
    done();
    if (back) button.focus({ preventScroll: true });
  };
  pullDown(head, sheet, () => close(true));
  listen(document, "click", e => {
    if (sheet.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    close(true);
  }, true);
  listen(sheet, "click", e => { if (e.target.closest("a[href]")) close(false); });
  listen(document, "keydown", e => { if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(true); } });
  listen(sheet, "focusout", e => { if (e.relatedTarget && !sheet.contains(e.relatedTarget)) close(false); });
  listen(window, "resize", () => { if (!rises(button)) close(false); });
};

// Banner
// Optional: the dismiss button hides its banner. Without this the banner still reads; it just stays.
// Hiding the button that has focus would drop focus to the page, so focus moves to the next thing that takes it
// after the banner (or, at the very end of the page, the one before), as if the banner had never been there.
const bannerFocusable = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";
document.addEventListener("click", e => {
  const close = e.target.closest(".cb-banner-close");
  if (!close) return;
  const banner = close.closest(".cb-banner");
  const had = document.activeElement === close;
  banner.hidden = true;
  if (!had) return;
  const all = [...document.querySelectorAll(bannerFocusable)].filter(el => !banner.contains(el) && el.getClientRects().length);
  const next = all.find(el => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    || all.reverse().find(el => banner.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
  if (next) next.focus();
});

// Button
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

// Calendar
// Optional: the calendar becomes one Tab stop, and arrow keys move between days: Left and Right a day, Up and Down
// a week, Home and End to the ends of the week. Disabled days are skipped. Without this, every day is its own Tab stop.
each(".cb-calendar", cal => {
  if (cal.closest(".cb-date-pop")) return; // the date box's calendar moves its own focus, from month to month too
  const cells = [...cal.querySelectorAll("tbody td")];
  const days = [...cal.querySelectorAll("tbody .cb-calendar-day")];
  const at = i => (cells[i] && cells[i].querySelector(".cb-calendar-day")) || null;
  const open = d => d && !d.disabled && !d.classList.contains("cb-is-disabled");
  const start = days.find(d => open(d) && d.getAttribute("aria-pressed") === "true")
    || days.find(d => open(d) && d.getAttribute("aria-current") === "date") || days.find(open);
  if (!start) return;
  const stop = d => { for (const x of days) x.tabIndex = x === d ? 0 : -1; };
  stop(start);
  cal.addEventListener("focusin", e => { if (days.includes(e.target)) stop(e.target); });
  cal.addEventListener("keydown", e => {
    const i = cells.findIndex(c => c.contains(e.target));
    if (i < 0 || !days.includes(e.target)) return;
    const col = i % 7;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -1, End: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    let to = null;
    if (e.key === "Home" || e.key === "End") {
      // The open day furthest along the week in that direction.
      for (let j = i + move, n = 1; n <= (move < 0 ? col : 6 - col); j += move, n++) if (open(at(j))) to = at(j);
    } else {
      // The nearest open day in that direction, past any disabled ones.
      for (let j = i + move; j >= 0 && j < cells.length; j += move) if (open(at(j))) { to = at(j); break; }
    }
    if (to) to.focus();
  });
});

// Carousel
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

// Checkbox
// Optional: a checkbox with data-all ticks or unticks every other box in its group (its fieldset or table), and shows
// whether all, some or none of them are ticked. Boxes that can't be used, or in a row that's hidden, are left alone. Without the script each box
// works on its own and the all box does nothing.
(() => {
  const members = all => [...(all.closest("table, fieldset, [role=group]") || document).querySelectorAll('input[type="checkbox"]:not([data-all])')].filter(b => !b.disabled && !b.closest("[hidden]"));
  const sync = all => {
    const boxes = members(all), on = boxes.filter(b => b.checked).length;
    all.checked = on > 0 && on === boxes.length;
    all.indeterminate = on > 0 && on < boxes.length;
    all.closest(".cb-checkbox")?.classList.remove("cb-is-mixed");
  };
  const alls = () => document.querySelectorAll('.cb-checkbox input[data-all]');
  document.addEventListener("change", e => {
    const box = e.target;
    if (!box.matches?.('input[type="checkbox"]')) return;
    if (box.matches("[data-all]")) {
      members(box).forEach(b => { b.checked = box.checked; });
      box.indeterminate = false;
      box.closest(".cb-checkbox")?.classList.remove("cb-is-mixed");
      return;
    }
    alls().forEach(all => { if (members(all).includes(box)) sync(all); });
  });
  const start = () => alls().forEach(sync);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

// Filter chips
// Optional: a press flips a chip on or off, and Clear all turns every chip in its row off. Each change sends a
// "change" event from the row, so the page can narrow its list. Chips in the docs' States grid (.cb-is-*) stay put.
document.addEventListener("click", e => {
  const row = e.target.closest(".cb-chips");
  if (!row) return;
  const chip = e.target.closest(".cb-chip:not([class*='cb-is-'])");
  const clear = e.target.closest(".cb-chips-clear");
  if (chip && !chip.disabled) {
    chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
  } else if (clear) {
    for (const c of row.querySelectorAll(".cb-chip[aria-pressed='true']:not([class*='cb-is-'])")) c.setAttribute("aria-pressed", "false");
  } else return;
  row.dispatchEvent(new Event("change", { bubbles: true }));
});

// Code block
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

// Colour picker
// Optional: shows each colour picker's hex field and keeps the swatches, the colour well and the field in step.
// Picking a swatch moves the well and the field to its colour; using the well or typing a full hex picks the swatch
// with that colour, or Other, whose square and value take the new colour. A hex that isn't six digits is marked
// wrong when people leave the field, with the line under it saying so. Without this the field stays hidden, and the
// swatches and the well each still work: a form gets the chosen swatch, or "other" and the well's colour.
{
  const hex = v => {
    const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(v).trim());
    if (!m) return null;
    const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join("") : m[1];
    return "#" + h.toUpperCase();
  };
  const parts = picker => ({
    radios: [...picker.querySelectorAll(".cb-swatch input[type=radio]")],
    other: picker.querySelector(".cb-colourpicker-other input[type=radio]"),
    well: picker.querySelector(".cb-colourpicker-well input[type=color]"),
    field: picker.querySelector(".cb-colourpicker-hex input"),
    error: picker.querySelector(".cb-colourpicker-error"),
  });
  // Pick the swatch whose colour this is, or Other with the colour, and move the well and the field to it.
  const show = (picker, colour, from) => {
    const p = parts(picker);
    const same = p.radios.find(r => r !== p.other && hex(r.value) === colour);
    const pick = same || p.other;
    if (pick && !pick.disabled) pick.checked = true;
    if (p.other && !same) {
      p.other.value = colour;
      p.other.closest(".cb-swatch")?.style.setProperty("--cb-value-colour", colour);
    }
    if (p.well && from !== p.well) p.well.value = colour.toLowerCase();
    if (p.field && from !== p.field) p.field.value = colour;
    if (p.field) mark(picker, false);
  };
  const mark = (picker, wrong) => {
    const p = parts(picker);
    if (wrong) p.field.setAttribute("aria-invalid", "true");
    else p.field.removeAttribute("aria-invalid");
    if (p.error) p.error.hidden = !wrong;
  };
  each(".cb-colourpicker", picker => {
    const p = parts(picker);
    if (p.field) p.field.closest(".cb-colourpicker-hex").hidden = false;
    const chosen = p.radios.find(r => r.checked && r !== p.other);
    if (p.field && p.well && p.field.getAttribute("aria-invalid") !== "true") p.field.value = hex(chosen ? chosen.value : p.well.value) || p.field.value;
  });
  document.addEventListener("change", e => {
    const picker = e.target.closest && e.target.closest(".cb-colourpicker");
    if (!picker) return;
    const p = parts(picker);
    if (e.target.type === "radio" && e.target !== p.other && hex(e.target.value)) show(picker, hex(e.target.value), e.target);
    else if (e.target === p.other && p.well) show(picker, hex(p.well.value), e.target);
    else if (e.target === p.field) {
      const colour = hex(p.field.value);
      if (colour) show(picker, colour);
      else mark(picker, p.field.value.trim() !== "");
    }
  });
  document.addEventListener("input", e => {
    const picker = e.target.closest && e.target.closest(".cb-colourpicker");
    if (!picker) return;
    const p = parts(picker);
    if (e.target === p.well) show(picker, hex(p.well.value), p.well);
    else if (e.target === p.field && /^#?[0-9a-f]{6}$/i.test(p.field.value.trim())) show(picker, hex(p.field.value), p.field);
  });
}

// Stacked column chart
// Optional: read a column's numbers with the pointer, a tap or the arrow keys: a note beside it says its row of the table.
each(".cb-columnchart:not(.cb-columnchart-pick) .cb-columnchart-plot", plot => {
  const cols = [...plot.querySelectorAll(":scope > .cb-columnchart-col")], box = plot.closest(".cb-columnchart");
  const words = rowWords(box, cols.length);
  if (!cols.length || !words) return;
  const row = inRow(plot, cols);
  readMarks(plot, { box, count: cols.length, ...row, words, spot: i => { const r = (cols[i].lastElementChild || cols[i]).getBoundingClientRect(); return [(r.left + r.right) / 2, r.top]; } });
});
// Optional: pick a column on a column chart marked .cb-columnchart-pick, with the pointer or the arrow keys (Home and
// End jump to the ends), and write its data-label into the chart's own <output class="cb-columnchart-value"> when it
// has one, or else the panel's <output class="cb-panel-value">. Without this, the table has every column.
each(".cb-columnchart-pick .cb-columnchart-plot", plot => {
  const cols = [...plot.querySelectorAll(":scope > .cb-columnchart-col")];
  if (!cols.length) return;
  const chart = plot.closest(".cb-columnchart");
  const out = chart.querySelector(".cb-columnchart-value") || plot.closest(".cb-panel")?.querySelector(".cb-panel-value");
  const start = cols.findIndex(c => c.classList.contains("cb-is-picked"));
  let at = 0;
  const pick = i => {
    at = Math.max(0, Math.min(cols.length - 1, i));
    cols.forEach((c, j) => c.classList.toggle("cb-is-picked", j === at));
    const label = cols[at].dataset.label || "";
    plot.setAttribute("aria-valuenow", at + 1);
    plot.setAttribute("aria-valuetext", label);
    if (out) out.value = label;
  };
  plot.tabIndex = 0;
  plot.setAttribute("role", "slider");
  plot.setAttribute("aria-valuemin", 1);
  plot.setAttribute("aria-valuemax", cols.length);
  pick(start < 0 ? cols.length - 1 : start);
  const fromPointer = e => {
    const box = plot.getBoundingClientRect();
    pick(Math.floor((e.clientX - box.left) / box.width * cols.length));
  };
  let touched = false;
  plot.classList.add("cb-chart-touch");
  plot.addEventListener("pointerdown", e => { touched = e.pointerType === "touch"; fromPointer(e); });
  plot.addEventListener("pointermove", fromPointer);
  // The pointer gone, the line says the first pick again.
  for (const gone of ["pointerleave", "pointercancel"]) plot.addEventListener(gone, () => pick(start < 0 ? cols.length - 1 : start));
  plot.addEventListener("mousedown", e => { if (touched) e.preventDefault(); }); // a tap leaves no focus ring behind
  plot.addEventListener("keydown", e => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: cols.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to);
  });
});

// Combobox
// Optional: turns <input list> + <datalist> inside .cb-combobox into an ARIA combobox with the system's own list.
// Type to filter, arrows to move, Enter to pick, Escape to close. Without this the browser's datalist works.
each(".cb-combobox:not(.cb-is-open)", (box, n) => {
  const input = box.querySelector("input[list]");
  const data = input && document.getElementById(input.getAttribute("list"));
  if (!data) return;
  const id = input.id || (input.id = `cb-combobox-${n}`);
  const values = [...data.options].map(o => o.value);
  const list = Object.assign(document.createElement("ul"), { id: `${id}-list`, className: "cb-combobox-list", hidden: true });
  list.setAttribute("role", "listbox");
  if (input.labels[0]) list.setAttribute("aria-label", input.labels[0].textContent.trim());
  input.removeAttribute("list");
  for (const [k, v] of Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": list.id })) input.setAttribute(k, v);
  box.append(list);
  let active = -1;
  const move = i => {
    active = i;
    [...list.children].forEach((li, j) => li.setAttribute("aria-selected", j === i));
    const li = list.children[i];
    if (li) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const show = on => { list.hidden = !on; input.setAttribute("aria-expanded", on); if (!on) move(-1); };
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren(...values.filter(v => v.toLowerCase().includes(q)).map((v, i) => {
      const li = Object.assign(document.createElement("li"), { id: `${id}-${i}`, className: "cb-combobox-option", textContent: v });
      li.setAttribute("role", "option");
      return li;
    }));
    move(-1);
    show(list.children.length > 0);
  };
  const pick = li => { input.value = li.textContent; show(false); input.dispatchEvent(new Event("change", { bubbles: true })); };
  input.addEventListener("input", filter);
  input.addEventListener("blur", () => show(false));
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) filter();
      const count = list.children.length;
      if (count) move(e.key === "ArrowDown" ? (active + 1) % count : (active <= 0 ? count : active) - 1);
    } else if (e.key === "Enter" && !list.hidden && active >= 0) {
      e.preventDefault();
      pick(list.children[active]);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      show(false);
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(li); });
});

// Command menu
// Optional: the command menu's search box. It shows the box, filters the list as you type, moves with Up and Down,
// and runs the first match on Enter. Without this the menu is a plain list of commands.
each(".cb-command .cb-command-search[hidden]", box => { box.hidden = false; });

function commandItems(menu) {
  return [...menu.querySelectorAll(".cb-command-item")].filter(i => !i.closest("li").hidden && !i.disabled);
}
function commandChoose(menu, item) {
  for (const i of menu.querySelectorAll(".cb-command-item.cb-is-chosen")) i.classList.remove("cb-is-chosen");
  if (item) item.classList.add("cb-is-chosen");
}
function commandFilter(menu, words) {
  words = words.trim().toLowerCase();
  for (const item of menu.querySelectorAll(".cb-command-item")) {
    (item.closest("li") || item).hidden = !!words && !item.textContent.toLowerCase().includes(words);
  }
  const items = commandItems(menu);
  commandChoose(menu, words ? items[0] : null);
  const empty = menu.querySelector(".cb-command-empty");
  if (empty) empty.hidden = items.length > 0;
}
document.addEventListener("input", e => {
  const input = e.target.closest && e.target.closest(".cb-command-search input");
  if (input) commandFilter(input.closest(".cb-command"), input.value);
});
document.addEventListener("keydown", e => {
  const menu = e.target.closest && e.target.closest(".cb-command");
  if (!menu) return;
  const input = menu.querySelector(".cb-command-search input");
  const items = commandItems(menu);
  if (e.key === "Enter" && e.target === input) {
    e.preventDefault();
    const chosen = menu.querySelector(".cb-command-item.cb-is-chosen") || items[0];
    if (chosen) chosen.click();
    return;
  }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const at = items.indexOf(e.target);
  const next = e.key === "ArrowDown" ? Math.min(at + 1, items.length - 1) : at - 1;
  if (next < 0) { if (input) input.focus(); commandChoose(menu, null); return; }
  items[next].focus();
  commandChoose(menu, items[next]);
});
// Closing the menu clears the search, so it opens on the whole list.
document.addEventListener("close", e => {
  if (!e.target.classList || !e.target.classList.contains("cb-command")) return;
  const input = e.target.querySelector(".cb-command-search input");
  if (input) input.value = "";
  commandFilter(e.target, "");
}, true);

// Page contents
// Optional: marks the link of the section being read with aria-current="location", as the page scrolls. The section
// being read is the last one whose start has passed a line a quarter of the way down the window; at the very end of the
// page it is the last section, so a short last section still gets its turn; before the first one reaches the line,
// the first one, if it shows. A list none of whose sections is on the page is left alone. Without this, the links still work; none
// is marked, or the one the server marked stays marked.
(() => {
  const lists = new Set();
  // On a phone the list folds into one button, which says which section is being read.
  const name = nav => {
    const here = nav.querySelector('a[aria-current]') || nav.querySelector("a"), words = nav.querySelector(".cb-contents-fold b");
    if (words && here && words.textContent !== here.textContent.trim()) words.textContent = here.textContent.trim();
  };
  const fold = nav => {
    const list = nav.querySelector(":scope > ul"), title = nav.querySelector(":scope > .cb-contents-title");
    if (!list || !title || nav.querySelector(".cb-contents-fold")) return;
    const button = document.createElement("button"), span = document.createElement("span"), what = document.createElement("i");
    button.type = "button";
    button.className = "cb-contents-fold";
    button.setAttribute("aria-expanded", "false");
    what.textContent = title.textContent.trim() + ": ";
    span.append(what, document.createElement("b"));
    button.append(span);
    nav.prepend(button);
    nav.classList.add("cb-contents-folds");
    name(nav);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-expanded") === "true" || !rises(button)) return;
      button.setAttribute("aria-expanded", "true");
      riseUp(button, list, title.textContent.trim(), () => button.setAttribute("aria-expanded", "false"));
    });
  };
  const mark = nav => {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const parts = links.map(a => { try { return document.getElementById(decodeURIComponent(a.hash.slice(1))); } catch (e) { return null; } });
    if (!parts.some(Boolean)) return; // none of its sections is on this page: leave it as the server drew it
    const line = innerHeight / 4;
    let at = -1;
    parts.forEach((p, i) => { if (p && p.getBoundingClientRect().top <= line) at = i; });
    const first = parts.findIndex(Boolean);
    if (at === -1 && parts[first].getBoundingClientRect().top < innerHeight) at = first; // the first section in view, not yet at the line
    const last = parts.findLastIndex(Boolean);
    if (last > -1 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && parts[last].getBoundingClientRect().top < innerHeight) at = last;
    links.forEach((a, i) => {
      if (i === at) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
    name(nav);
  };
  let queued = false;
  const update = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; lists.forEach(nav => nav.isConnected ? mark(nav) : lists.delete(nav)); });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  addEventListener("hashchange", update);
  // A page drawn or filled in by script changes height without a scroll: mark the section being read again then.
  if (window.ResizeObserver) new ResizeObserver(update).observe(document.body);
  each(".cb-contents", nav => { fold(nav); lists.add(nav); mark(nav); });
})();

// Context menu
// Optional: right-click inside a .cb-contextmenu region, or Shift+F10 or the context-menu key while focus is in it,
// opens the region's own menu where people are: at the pointer, or under the focused element from the keyboard. Its
// first item takes focus; Escape, running an item or a press outside closes it, and focus goes back to where it was.
// Right-click in a text field, on selected text or with Shift held keeps the browser's own menu, so copy and paste
// still work. Without this, right-click gives the browser's menu and the menu's own button opens the same actions.
{
  let opener = null, openedAt = 0;
  const place = (menu, x, y) => {
    const list = menu.querySelector(".cb-menu-list");
    menu.classList.add("cb-menu-at");
    menu.open = true;
    const box = menu.getBoundingClientRect(), w = list.offsetWidth, h = list.offsetHeight, edge = 8;
    const rtl = getComputedStyle(menu).direction === "rtl";
    let left = rtl ? x - w : x;
    left = Math.max(edge, Math.min(left, innerWidth - w - edge));
    const top = y + h + edge > innerHeight && y - h > edge ? y - h : y;
    menu.style.setProperty("--cb-at-x", `${Math.round(left - box.left)}px`);
    menu.style.setProperty("--cb-at-y", `${Math.round(top - box.top)}px`);
    const first = [...list.querySelectorAll(".cb-menu-item")].find(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
    if (first) first.focus({ preventScroll: true });
    openedAt = Date.now();
  };
  const close = menu => {
    menu.open = false;
  };
  const regionMenu = region => region && region.querySelector("details.cb-menu");
  document.addEventListener("contextmenu", e => {
    const region = e.target.closest && e.target.closest(".cb-contextmenu");
    const menu = regionMenu(region);
    if (!menu || e.shiftKey || Date.now() - openedAt < 300) return;
    if (e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || String(getSelection()).trim()) return;
    e.preventDefault();
    opener = document.activeElement !== document.body && region.contains(document.activeElement) ? document.activeElement : null;
    // A keyboard-made event has no pointer: open under the focused element instead.
    if (e.button === -1 || (e.clientX === 0 && e.clientY === 0)) {
      const r = (region.contains(document.activeElement) ? document.activeElement : region).getBoundingClientRect();
      place(menu, r.left, r.bottom);
    } else {
      place(menu, e.clientX, e.clientY);
    }
  });
  document.addEventListener("keydown", e => {
    if (!((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu")) return;
    const region = e.target.closest && e.target.closest(".cb-contextmenu");
    const menu = regionMenu(region);
    if (!menu || e.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") || menu.contains(e.target) && e.target !== menu.querySelector("summary")) return;
    e.preventDefault();
    opener = e.target;
    const r = e.target.getBoundingClientRect();
    place(menu, document.dir === "rtl" || getComputedStyle(e.target).direction === "rtl" ? r.right : r.left, r.bottom);
  });
  // Escape closes a menu opened at the pointer and goes back to where it was opened from.
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const menu = document.querySelector("details.cb-menu.cb-menu-at[open]");
    if (!menu) return;
    e.stopPropagation();
    close(menu);
  }, true);
  // Running an item or pressing outside closes it too (menu.js does the same for any menu; this works alone).
  document.addEventListener("click", e => {
    const menu = document.querySelector("details.cb-menu.cb-menu-at[open]");
    if (!menu) return;
    const item = e.target.closest && e.target.closest(".cb-menu-item");
    if (menu.contains(e.target) && !(item && !/^menuitem(checkbox|radio)$/.test(item.getAttribute("role") || ""))) return;
    if (menu.querySelector("summary")?.contains(e.target)) return;
    close(menu);
  });
  // However it closed, the list goes back under its button, and focus that was in the menu returns to the opener.
  document.addEventListener("toggle", e => {
    const menu = e.target;
    if (!(menu.matches && menu.matches("details.cb-menu.cb-menu-at")) || menu.open) return;
    menu.classList.remove("cb-menu-at");
    menu.style.removeProperty("--cb-at-x");
    menu.style.removeProperty("--cb-at-y");
    const back = opener;
    opener = null;
    if (back && back.isConnected && (menu.contains(document.activeElement) || document.activeElement === document.body)) back.focus();
  }, true);
}

// Copy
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

// Date input
// Optional: on a computer, pressing a date box's calendar icon opens the system's own calendar under it, in place of
// the browser's. Typing the date still works. Space, F4 or Alt+Down open it from the keyboard; in it, arrows move by a
// day or a week, Page Up and Page Down by a month, Home and End to the ends of the week, Enter picks, Escape closes.
// It keeps to the box's min, max and step, and in a date range shows the days between the two dates. data-today on the
// box, or round it, sets which day is today. On a phone a press anywhere on the box brings the same calendar up from the
// bottom of the screen, with Clear at its foot unless the box is required; in a date range it goes on from From to To
// when To is still to pick. data-picker="own" on the box, a touch on a wider screen, and any page without this script
// get the browser's own picker.
(() => {
  const DAY = 864e5;
  const iso = d => d.toISOString().slice(0, 10);
  const parse = s => new Date(`${s}T00:00:00Z`);
  const computer = () => "showPopover" in document.body && matchMedia("(pointer: fine)").matches;
  const isDate = i => i instanceof HTMLInputElement && i.matches(".cb-date[type=date]");
  const usable = i => !i.matches(":disabled") && !i.readOnly;
  const rises = i => "showPopover" in document.body && i.dataset.picker !== "own" && getComputedStyle(i).getPropertyValue("--cb-rises").trim() === "1";
  let pop, body, input, at, month, wasOpen = null, probe, veil = false, spot = null;
  const opened = () => Boolean(pop && pop.matches(":popover-open"));
  // The box's own limits decide, read through a spare input with the same min, max and step.
  const allowed = day => { probe.value = day; return probe.validity.valid; };
  const say = options => {
    const lang = input.closest("[lang]")?.lang || undefined;
    try { return new Intl.DateTimeFormat(lang, { timeZone: "UTC", ...options }); } catch { return new Intl.DateTimeFormat(undefined, { timeZone: "UTC", ...options }); }
  };
  // The week starts where the person's own does, as the box's order of day and month does.
  const weekStart = () => {
    try { const l = new Intl.Locale(navigator.language); return ((l.getWeekInfo?.() || l.weekInfo).firstDay) % 7; } catch { return 1; }
  };
  const monthsOn = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));

  const draw = () => {
    const start = weekStart(), first = new Date(month - ((month.getUTCDay() - start + 7) % 7) * DAY);
    const today = input.closest("[data-today]")?.dataset.today || iso(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4));
    const ends = [...(input.closest(".cb-daterange")?.querySelectorAll("input[type=date]") || [input])].map(i => i.value);
    const span = ends.length === 2 && ends[0] && ends[1] && ends[0] < ends[1];
    const full = say({ weekday: "long", day: "numeric", month: "long" }), title = say({ month: "long", year: "numeric" });
    const long = say({ weekday: "long" }), short = say({ weekday: "short" });
    const turn = (n, words, icon) => {
      const to = monthsOn(month, n), last = new Date(monthsOn(to, 1) - DAY);
      const off = (input.min && iso(last) < input.min) || (input.max && iso(to) > input.max);
      return `<button type="button" class="cb-button cb-button-icon" data-turn="${n}" aria-label="${words}, ${title.format(to)}"${off ? " disabled" : ""}><svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#${icon}"/></svg></button>`;
    };
    const week = [...Array(7)].map((_, i) => new Date(+first + i * DAY));
    let rows = "";
    for (let d = first; d < monthsOn(month, 1); d = new Date(+d + 7 * DAY)) {
      rows += "<tr>" + [...Array(7)].map((_, i) => {
        const x = new Date(+d + i * DAY), day = iso(x), chosen = ends.includes(day);
        const classes = ["cb-calendar-day", x.getUTCMonth() !== month.getUTCMonth() && "cb-calendar-outside",
          span && day === ends[0] && "cb-calendar-from", span && day === ends[1] && "cb-calendar-to",
          span && day > ends[0] && day < ends[1] && "cb-calendar-in"].filter(Boolean).join(" ");
        return `<td><button type="button" class="${classes}" value="${day}" tabindex="${day === at ? 0 : -1}" aria-label="${full.format(x)}" aria-pressed="${chosen}"${day === today ? ' aria-current="date"' : ""}${allowed(day) ? "" : " disabled"}>${x.getUTCDate()}</button></td>`;
      }).join("") + "</tr>";
    }
    body.innerHTML = `<div class="cb-calendar"><div class="cb-calendar-head">${turn(-1, "Previous month", "chevron-left")}<div class="cb-calendar-title" aria-live="polite">${title.format(month)}</div>${turn(1, "Next month", "chevron-right")}</div>` +
      `<table aria-label="${title.format(month)}"><thead><tr>${week.map(d => `<th scope="col"><abbr title="${long.format(d)}">${short.format(d).slice(0, 2)}</abbr></th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  const focusDay = () => pop.querySelector(`.cb-calendar-day[value="${at}"]`)?.focus();
  // The nearest day that can be picked, from `day` on in steps of `by`, or null. A year is as far as it looks.
  const nearest = (day, by) => {
    for (let d = parse(day), n = 0; n < 366; n++, d = new Date(+d + by * DAY)) if (allowed(iso(d))) return iso(d);
    return null;
  };
  const goTo = day => {
    if (!day) return;
    at = day;
    month = monthsOn(parse(day), 0);
    draw();
    focusDay();
  };
  // Under the box, or over it where there is no room below; always whole on the screen.
  const place = () => {
    if (pop.classList.contains("cb-rise")) return;
    const box = input.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, gap = 4;
    const wide = document.documentElement.clientWidth;
    const top = box.bottom + gap + h > innerHeight && box.top - gap - h >= 0 ? box.top - gap - h : box.bottom + gap;
    const left = getComputedStyle(input).direction === "rtl" ? box.right - w : box.left;
    pop.style.top = `${Math.max(0, Math.min(top, innerHeight - h))}px`;
    pop.style.left = `${Math.max(0, Math.min(left, wide - w))}px`;
  };

  // Turns the calendar to a box: its limits, and the day to start from.
  const aim = i => {
    input = i;
    probe = Object.assign(document.createElement("input"), { type: "date" });
    for (const a of ["min", "max", "step"]) if (input.hasAttribute(a)) probe.setAttribute(a, input.getAttribute(a));
    const today = input.closest("[data-today]")?.dataset.today || iso(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4));
    let from = input.value || input.closest(".cb-daterange")?.querySelector("input[type=date]").value || today;
    // A min, max or data-today that isn't a date (a typo, a template's empty value) is left out, or the calendar couldn't open.
    const real = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(parse(s));
    if (!real(from)) from = iso(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4));
    if (real(input.max) && from > input.max) from = input.max;
    if (real(input.min) && from < input.min) from = input.min;
    at = nearest(from, 1) || nearest(from, -1) || from;
    month = monthsOn(parse(at), 0);
  };
  // What the box is called: "Firing day", or "Delivered between: From" in a range.
  const called = () => {
    const own = input.labels?.[0]?.textContent.trim() || input.getAttribute("aria-label") || "", group = input.closest("fieldset")?.querySelector("legend")?.textContent.trim();
    return !group ? own : input.closest(".cb-daterange") ? `${group}: ${own}` : group;
  };
  const dress = () => {
    const name = called(), head = document.createElement("div");
    undress();
    pop.setAttribute("aria-label", name || "Choose a date");
    head.className = "cb-rise-head";
    head.setAttribute("aria-hidden", "true"); // the calendar's own name says it
    head.textContent = name;
    pop.prepend(head);
    pullDown(head, pop, close);
    if (!input.required && input.value) pop.insertAdjacentHTML("beforeend", '<div class="cb-rise-foot"><button type="button" class="cb-button" data-clear>Clear</button></div>');
    pop.classList.add("cb-rise");
  };
  const undress = () => {
    pop.querySelectorAll(":scope > .cb-rise-head, :scope > .cb-rise-foot").forEach(n => n.remove());
    pop.classList.remove("cb-rise");
    pop.setAttribute("aria-label", "Choose a date");
    pop.style.translate = pop.style.transition = "";
  };

  const open = i => {
    aim(i);
    if (!pop) {
      pop = document.createElement("div");
      pop.className = "cb-popover cb-date-pop";
      pop.popover = "auto";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", "Choose a date");
      body = pop.appendChild(document.createElement("div"));
      pop.addEventListener("click", onClick);
      // Focus goes back to the box as it closes; read-only for that moment, so a phone doesn't open its own picker.
      pop.addEventListener("beforetoggle", e => {
        if (e.newState !== "closed" || !pop.classList.contains("cb-rise")) return;
        const i = input;
        i.readOnly = true;
        setTimeout(() => { i.readOnly = false; }, 50);
      });
      pop.addEventListener("toggle", e => {
        if (e.newState !== "closed") return;
        if (pop.classList.contains("cb-rise") && document.activeElement === document.body) input.focus({ preventScroll: true });
        undress();
      });
      pop.addEventListener("keydown", onKey);
    }
    // Inside the nearest dialog, popover or themed area, so it isn't shut out of the dialog and takes the area's colours.
    const home = input.closest("dialog, [popover], [data-theme]:not(html)") || document.body;
    if (pop.parentNode !== home) home.append(pop);
    draw();
    undress();
    if (rises(input)) dress();
    pop.showPopover();
    place();
    focusDay();
  };
  const close = () => { if (opened()) pop.hidePopover(); input.focus(); };
  const onClick = e => {
    const turn = e.target.closest("[data-turn]"), day = e.target.closest(".cb-calendar-day, [data-clear]"), clear = day?.matches("[data-clear]");
    if (turn) {
      month = monthsOn(month, Number(turn.dataset.turn));
      const last = iso(new Date(monthsOn(month, 1) - DAY)), first = nearest(iso(month), 1);
      at = first && first <= last ? first : iso(month);
      draw();
      const again = pop.querySelector(`[data-turn="${turn.dataset.turn}"]`);
      if (again.disabled) focusDay(); else again.focus();
    } else if (day) {
      input.value = clear ? "" : day.value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      // On a phone a range goes on to To while that is empty or before the new From.
      const ends = input.closest(".cb-daterange")?.querySelectorAll("input[type=date]"), to = ends?.[1];
      if (!clear && pop.classList.contains("cb-rise") && to && input === ends[0] && usable(to) && (!to.value || to.value < input.value)) {
        aim(to);
        dress();
        draw();
        focusDay();
      } else close();
    }
  };
  const onKey = e => {
    if (e.key === "Tab") { // the calendar is a dialog: Tab goes round inside it
      const stops = [...pop.querySelectorAll("button:not(:disabled)")].filter(b => b.tabIndex === 0);
      const to = stops[(stops.indexOf(e.target) + (e.shiftKey ? stops.length - 1 : 1)) % stops.length];
      e.preventDefault();
      to?.focus();
      return;
    }
    if (!e.target.matches(".cb-calendar-day")) return;
    const d = parse(e.target.value), rtl = getComputedStyle(pop).direction === "rtl" ? -1 : 1;
    const by = { ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const col = (d.getUTCDay() - weekStart() + 7) % 7;
    let to;
    if (by) to = nearest(iso(new Date(+d + by * DAY)), by);
    else if (e.key === "Home") to = nearest(iso(new Date(d - col * DAY)), 1);
    else if (e.key === "End") to = nearest(iso(new Date(+d + (6 - col) * DAY)), -1);
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const n = e.key === "PageUp" ? -1 : 1, there = monthsOn(d, n), last = new Date(monthsOn(there, 1) - DAY).getUTCDate();
      const same = iso(new Date(+there + (Math.min(d.getUTCDate(), last) - 1) * DAY));
      to = nearest(same, n) || nearest(same, -n);
    } else return;
    e.preventDefault();
    e.stopPropagation();
    goTo(to);
  };

  // The icon sits at the end of the box; a press there opens the calendar, a press on the date puts the cursor in it.
  const onIcon = (i, e) => {
    const r = i.getBoundingClientRect(), rtl = getComputedStyle(i).direction === "rtl";
    const from = rtl ? e.clientX - r.left : r.right - e.clientX;
    return from >= 0 && from <= Math.min(i.offsetHeight, 44) && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  addEventListener("pointerdown", e => {
    wasOpen = opened() ? input : null;
    const sheet = document.querySelector(".cb-rise:popover-open");
    veil = Boolean(sheet && !sheet.contains(e.target)); // a press on the veil only closes what rose
  }, true);
  // Phones open their own picker as the finger lifts, so ours answers there, before they do. A slide is a scroll.
  document.addEventListener("touchstart", e => { spot = e.touches.length === 1 && isDate(e.target) ? e.touches[0] : null; }, { passive: true });
  document.addEventListener("touchend", e => {
    const i = e.target, end = e.changedTouches[0], still = spot && Math.hypot(end.clientX - spot.clientX, end.clientY - spot.clientY) < 10;
    spot = null;
    if (!still || !isDate(i) || !usable(i) || !rises(i)) return;
    e.preventDefault();
    if (!veil) { open(i); return; }
    const sheet = document.querySelector(".cb-rise[popover=auto]:popover-open"); // with the touch answered here, the browser may leave it open
    if (sheet) sheet.hidePopover();
  }, { passive: false });
  document.addEventListener("click", e => {
    if (veil && wasOpen) { veil = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("click", e => {
    const i = e.target;
    if (isDate(i) && usable(i) && rises(i)) { e.preventDefault(); if (!opened()) open(i); return; }
    if (!isDate(i) || i.dataset.picker === "own" || e.pointerType === "touch" || !computer()) return;
    e.preventDefault(); // some browsers open their own wherever the box is pressed
    if (usable(i) && onIcon(i, e) && wasOpen !== i) open(i);
  });
  document.addEventListener("keydown", e => {
    if (!isDate(e.target) || e.target.dataset.picker === "own" || !(computer() || rises(e.target)) || !usable(e.target)) return;
    if (e.key === " " || e.key === "F4" || (e.altKey && e.key === "ArrowDown")) { e.preventDefault(); open(e.target); }
  });
  addEventListener("scroll", e => { if (opened() && !(e.target instanceof Node && pop.contains(e.target))) place(); }, true); // a script may send scroll from the window, which is no node
  addEventListener("resize", () => {
    if (!opened()) return;
    if (pop.classList.contains("cb-rise") === rises(input)) place(); else pop.hidePopover();
  });
})();

// Date range
// Optional: presets fill both dates in place instead of sending the form, and an end before the start shows the
// error at once. Preset values: "last-7" (the last N days, today included) or "month" (this month so far).
// Put data-today="YYYY-MM-DD" on the fieldset to count from a fixed day. Without this, the server does both.
(() => {
  const day = d => d.toISOString().slice(0, 10);
  const check = range => {
    const [from, to] = range.querySelectorAll("input[type=date]");
    if (!from || !to) return; // not both boxes: nothing to compare
    const error = range.querySelector(".cb-daterange-error");
    const wrong = Boolean(from.value && to.value && to.value < from.value);
    if (wrong) to.setAttribute("aria-invalid", "true");
    else to.removeAttribute("aria-invalid");
    if (!error) return;
    error.hidden = !wrong;
    const ids = (to.getAttribute("aria-describedby") || "").split(" ").filter(id => id && id !== error.id);
    if (wrong) ids.push(error.id);
    if (ids.length) to.setAttribute("aria-describedby", ids.join(" "));
    else to.removeAttribute("aria-describedby");
  };
  document.addEventListener("change", e => {
    const range = e.target.closest(".cb-daterange");
    if (range && e.target.type === "date") check(range);
  });
  document.addEventListener("click", e => {
    const preset = e.target.closest(".cb-daterange-presets button");
    const range = preset && preset.closest(".cb-daterange");
    if (!range || preset.disabled) return;
    const [from, to] = range.querySelectorAll("input[type=date]");
    if (!from || !to) return;
    const now = new Date();
    const today = range.dataset.today ? new Date(range.dataset.today + "T00:00:00Z") : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    if (isNaN(today)) return; // data-today that isn't a date
    const start = new Date(today);
    const last = /^last-(\d+)$/.exec(preset.value);
    if (last) start.setUTCDate(start.getUTCDate() - Number(last[1]) + 1);
    else if (preset.value === "month") start.setUTCDate(1);
    else return;
    e.preventDefault();
    from.value = day(start);
    to.value = day(today);
    check(range);
  });
})();

// Day strip
// Optional: pick a day on a day strip with the pointer or the arrow keys (Home and End jump to the ends), and write
// its data-label into the strip's own <output class="cb-daystrip-value"> when it has one, or else the panel's
// <output class="cb-panel-value">; with neither, a note beside the day says it. Without this, the strip is a picture and the table has every day.
each(".cb-daystrip-plot", plot => {
  const days = [...plot.querySelectorAll(":scope > i")];  // the days only: a trend line's SVG is not a day
  if (!days.length) return;
  const out = plot.closest(".cb-daystrip")?.querySelector(".cb-daystrip-value") || plot.closest(".cb-panel")?.querySelector(".cb-panel-value");
  if (!out) {
    readMarks(plot, { box: plot.closest(".cb-daystrip"), count: days.length, ...inRow(plot, days), words: i => ["", [days[i].dataset.label || "", ""]] });
    return;
  }
  const start = days.findIndex(d => d.classList.contains("cb-is-picked"));
  let at = 0;
  const pick = i => {
    at = Math.max(0, Math.min(days.length - 1, i));
    days.forEach((d, j) => d.classList.toggle("cb-is-picked", j === at));
    const label = days[at].dataset.label || "";
    plot.setAttribute("aria-valuenow", at + 1);
    plot.setAttribute("aria-valuetext", label);
    if (out) out.value = label;
  };
  plot.tabIndex = 0;
  plot.setAttribute("role", "slider");
  plot.setAttribute("aria-valuemin", 1);
  plot.setAttribute("aria-valuemax", days.length);
  pick(start < 0 ? days.length - 1 : start);
  const fromPointer = e => {
    const box = plot.getBoundingClientRect();
    pick(Math.floor((e.clientX - box.left) / box.width * days.length));
  };
  let touched = false;
  plot.classList.add("cb-chart-touch");
  plot.addEventListener("pointerdown", e => { touched = e.pointerType === "touch"; fromPointer(e); });
  plot.addEventListener("pointermove", fromPointer);
  // The pointer gone, the line says the first pick again.
  for (const gone of ["pointerleave", "pointercancel"]) plot.addEventListener(gone, () => pick(start < 0 ? days.length - 1 : start));
  plot.addEventListener("mousedown", e => { if (touched) e.preventDefault(); }); // a tap leaves no focus ring behind
  plot.addEventListener("keydown", e => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: days.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to);
    const r = days[at].getBoundingClientRect();
    slideTo(plot, (r.left + r.right) / 2);
  });
});

// Day dial
// Day dial: point at an hour, tap it or use the arrow keys, and a note gives its number.
each(".cb-dial", box => {
  const clock = box.querySelector(".cb-dial-plot svg");
  if (!clock) return;
  const plot = clock.closest(".cb-dial-plot"), hours = [...clock.querySelectorAll("path")];
  const words = rowWords(box, hours.length);
  if (!words) return;
  const middle = () => { const r = clock.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2]; };
  readMarks(plot, {
    box, count: hours.length, words,
    from: e => {
      const [x, y, far] = middle(), dx = e.clientX - x, dy = e.clientY - y, out = Math.hypot(dx, dy);
      return out > far || out < far * 0.3 ? -1 : Math.floor(((Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1) * hours.length);
    },
    spot: i => { const [x, y, far] = middle(), a = ((i + 0.5) / hours.length) * 2 * Math.PI; return [x + Math.sin(a) * far * 0.7, y - Math.cos(a) * far * 0.7]; },
    pick: i => hours.forEach((h, j) => h.classList.toggle("cb-is-picked", j === i)),
  });
});

// Dialog
// Optional: on a phone, where a question rises from the bottom, a handle at its top pulls it down, which cancels it as
// Escape does. Everything else about the dialog works without this.
each(".cb-dialog", dialog => {
  if (dialog.matches(".cb-dialog-full, .cb-command, .cb-is-open")) return;
  const pull = document.createElement("div");
  pull.className = "cb-dialog-pull";
  pull.setAttribute("aria-hidden", "true");
  dialog.prepend(pull);
  pullDown(pull, dialog, () => {
    if (dialog.requestClose) return dialog.requestClose();
    if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
  });
});

// Donut chart
// Optional: point at a part of a donut, or at its row in the key, and the middle shows that part's number and name. The
// key already says every number, so nothing is lost without this, or on a keyboard.
each(".cb-donut", box => {
  const ring = box.querySelector(".cb-donut-ring"), total = box.querySelector(".cb-donut-total"), number = total?.querySelector("b");
  const parts = [...box.querySelectorAll(".cb-donut-part")], rows = [...box.querySelectorAll(".cb-donut-key tbody tr")];
  if (!number || !rows.length || rows.length !== parts.length) return;
  const name = number.nextSibling, was = [number.textContent, name?.textContent];
  const pick = i => {
    box.classList.toggle("cb-is-reading", i >= 0);
    [parts, rows].forEach(list => list.forEach((el, j) => el.classList.toggle("cb-is-picked", j === i)));
    number.textContent = i < 0 ? was[0] : rows[i].children[1].textContent;
    if (name) name.textContent = i < 0 ? was[1] : rows[i].children[0].textContent.trim();
  };
  ring.addEventListener("pointermove", e => {
    const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, far = Math.hypot(x, y) / (r.width / 2);
    const at = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 * 100;
    pick(far > 1 || far < 0.7 ? -1 : parts.findIndex(p => at < Number(p.style.getPropertyValue("--cb-to"))));
  });
  rows.forEach((row, i) => row.addEventListener("pointerenter", () => pick(i)));
  box.addEventListener("pointerleave", () => pick(-1));
});

// Error summary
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

// Field
// Optional: a character count (.cb-field-count with data-max) under an input or textarea says how many are left as
// people type, and how many too many past the limit. Screen readers hear it once typing pauses, not at every key.
// Without the script the count's own words stay, such as "Up to 80 characters".
(() => {
  const say = n => n >= 0 ? `${n} character${n === 1 ? "" : "s"} left` : `${-n} character${n === -1 ? "" : "s"} too many`;
  const timers = new WeakMap();
  const update = (count, control, announce) => {
    const left = Number(count.dataset.max) - [...control.value].length;
    count.textContent = say(left);
    count.classList.toggle("cb-is-over", left < 0);
    if (!announce) return;
    let live = count.nextElementSibling;
    if (!live || !live.matches(".cb-field-count-live")) {
      live = document.createElement("span");
      live.className = "cb-hidden cb-field-count-live";
      live.setAttribute("aria-live", "polite");
      count.after(live);
    }
    clearTimeout(timers.get(count));
    timers.set(count, setTimeout(() => { live.textContent = say(left); }, 1000));
  };
  const pair = control => {
    const count = control.closest(".cb-field")?.querySelector(".cb-field-count[data-max]");
    return count && control.matches("input, textarea") ? count : null;
  };
  document.addEventListener("input", e => { const c = pair(e.target); if (c) update(c, e.target, true); });
  const start = () => document.querySelectorAll(".cb-field-count[data-max]").forEach(c => {
    const control = c.closest(".cb-field")?.querySelector("input, textarea");
    if (control) update(c, control, false);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

// Action footer
// Optional: keeps action footers above a phone's on-screen keyboard. While the keyboard covers the bottom of the
// screen, each footer's --cb-keyboard holds its height and the footer moves up by that much. Without this the
// footer stays at the bottom of the page and can sit under the keyboard while people type.
const footbars = new Set();
const footbarLift = () => {
  const v = window.visualViewport;
  const covered = v ? Math.round(innerHeight - v.height - v.offsetTop) : 0;
  for (const bar of footbars) {
    if (!bar.isConnected) { footbars.delete(bar); continue; }
    bar.style.setProperty("--cb-keyboard", covered > 1 ? covered + "px" : "0px");
  }
};
if (window.visualViewport) {
  visualViewport.addEventListener("resize", footbarLift);
  visualViewport.addEventListener("scroll", footbarLift);
}
each(".cb-footbar", bar => { footbars.add(bar); footbarLift(); });

// Editable grid
// Optional: makes a table of .cb-grid-cell inputs a grid. One cell takes Tab; arrows, Home and End move; Enter, F2 or
// typing edits (typing replaces the value); Enter again keeps it and moves down; Escape undoes; Delete empties a cell.
// Shows the Add row and Add column buttons (aria-controls names the table). Without this it is a table of inputs.
each("table.cb-grid", grid => {
  grid.setAttribute("role", "grid");
  const body = grid.tBodies[0];
  if (!body) return; // a table with no body has no cells to move between
  const rows = () => [...body.rows].map(r => [...r.querySelectorAll(".cb-grid-cell")]);
  const where = c => { const m = rows(), r = m.findIndex(row => row.includes(c)); return [m, r, m[r].indexOf(c)]; };
  const step = (m, r, k, dr, dk) => {
    for (r += dr, k += dk; m[r] && m[r][k]; r += dr, k += dk) if (!m[r][k].disabled) return m[r][k];
  };
  const go = c => {
    if (!c) return;
    for (const x of body.querySelectorAll(".cb-grid-cell")) x.tabIndex = -1;
    c.tabIndex = 0;
    c.focus();
  };
  const edit = (c, on) => { c.classList.toggle("cb-is-editing", on); if (on) c.dataset.was = c.value; };
  const label = (c, r, k) => { c.setAttribute("aria-label", `${grid.tHead?.rows[0]?.cells[k]?.textContent.trim() || `Column ${k + 1}`}, row ${r + 1}`); };
  [...body.querySelectorAll(".cb-grid-cell")].forEach((c, i) => { c.tabIndex = i ? -1 : 0; });

  grid.addEventListener("focusin", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (c) for (const x of body.querySelectorAll(".cb-grid-cell")) x.tabIndex = x === c ? 0 : -1;
  });
  grid.addEventListener("focusout", e => { const c = e.target.closest(".cb-grid-cell"); if (c) edit(c, false); });
  grid.addEventListener("click", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (c && !c.classList.contains("cb-is-editing")) edit(c, true);
  });
  grid.addEventListener("keydown", e => {
    const c = e.target.closest(".cb-grid-cell");
    if (!c) return;
    const [m, r, k] = where(c);
    if (c.classList.contains("cb-is-editing")) {
      if (e.key === "Enter") { e.preventDefault(); edit(c, false); go(step(m, r, k, 1, 0)); }
      else if (e.key === "Escape") { e.preventDefault(); c.value = c.dataset.was; edit(c, false); }
      return;
    }
    const to = {
      ArrowUp: () => step(m, r, k, -1, 0), ArrowDown: () => step(m, r, k, 1, 0),
      ArrowLeft: () => step(m, r, k, 0, -1), ArrowRight: () => step(m, r, k, 0, 1),
      Home: () => m[r].find(x => !x.disabled), End: () => m[r].findLast(x => !x.disabled),
    }[e.key];
    if (to) { e.preventDefault(); go(to()); }
    else if (e.key === "Enter" || e.key === "F2") { e.preventDefault(); edit(c, true); c.setSelectionRange(c.value.length, c.value.length); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); c.value = ""; c.dispatchEvent(new Event("input", { bubbles: true })); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { edit(c, true); c.select(); }
  });

  for (const b of grid.id ? document.querySelectorAll(`.cb-grid-actions [aria-controls="${grid.id}"]`) : []) {
    b.hidden = false;
    b.addEventListener("click", () => {
      if (b.dataset.add === "row") {
        const row = body.rows[body.rows.length - 1].cloneNode(true);
        body.append(row);
        [...row.querySelectorAll(".cb-grid-cell")].forEach((c, k) => {
          c.value = ""; c.disabled = false; c.removeAttribute("aria-invalid"); c.classList.remove("cb-is-editing");
          if (c.name) c.name = c.name.replace(/\d+$/, body.rows.length);
          label(c, body.rows.length - 1, k);
        });
        go(row.querySelector(".cb-grid-cell"));
      } else if (b.dataset.add === "column") {
        const head = grid.tHead?.rows[0], th = document.createElement("th");
        if (!head) return; // a grid with no heading row has nowhere to name a new column
        th.scope = "col";
        th.textContent = `Column ${head.cells.length + 1}`;
        head.append(th);
        [...body.rows].forEach((tr, r) => {
          const td = tr.insertCell(), c = Object.assign(document.createElement("input"), { className: "cb-grid-cell", type: "text", tabIndex: -1 });
          c.name = `${grid.id}-c${head.cells.length}-r${r + 1}`;
          td.append(c);
          label(c, r, head.cells.length - 1);
        });
        go(body.rows[0].cells[head.cells.length - 1].querySelector(".cb-grid-cell"));
      }
    });
  }
});

// Heatmap
// Optional: read a heatmap's days with the pointer, a tap or the arrow keys: a note says the day and its number, from the
// cell's own label. Up and down move a week. Without this, the label shows as the browser's own tip.
each(".cb-heatmap > table, .cb-heatmap .cb-heatmap-days", grid => {
  const list = grid.matches("ol"), box = grid.closest(".cb-heatmap");
  const cells = [...grid.querySelectorAll(list ? ":scope > li" : "td > .cb-heatmap-cell")];
  if (!cells.length) return;
  const labels = cells.map(c => (c.getAttribute("aria-label") || c.textContent).trim());
  cells.forEach(c => c.removeAttribute("title"));
  readMarks(grid, {
    box, count: cells.length, slider: false, across: list ? 7 : 1, down: list ? 1 : grid.querySelectorAll("thead th").length,
    from: e => cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest(list ? ".cb-heatmap-days > li" : ".cb-heatmap-cell")), // a finger's events stay on the cell it first touched
    spot: i => { const r = cells[i].getBoundingClientRect(); return [(r.left + r.right) / 2, r.top]; },
    words: i => { const [name, value] = labels[i].split(/: (.*)/); return value ? [name, [value, name]] : ["", [name, ""]]; },
    pick: i => cells.forEach((c, j) => c.classList.toggle("cb-is-picked", j === i)),
  });
});

// Histogram
// Optional: read a histogram's counts with the pointer, a tap or the arrow keys. Without this, the table has every bin.
each(".cb-histogram-plot", plot => {
  const bins = [...plot.querySelectorAll(":scope > i")], box = plot.closest(".cb-histogram");
  if (!bins.length) return;
  readMarks(plot, { box, count: bins.length, ...inRow(plot, bins), words: rowWords(box, bins.length) || (i => ["", [bins[i].style.getPropertyValue("--cb-value"), ""]]) });
});

// Hover card
// Optional: Escape hides a shown card until the pointer or focus leaves (WCAG 1.4.13). The card works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const c of document.querySelectorAll(".cb-hovercard:hover, .cb-hovercard:has(:focus-visible)")) {
    c.classList.add("cb-is-dismissed");
    const clear = () => c.classList.remove("cb-is-dismissed");
    c.addEventListener("mouseleave", clear, { once: true });
    c.addEventListener("focusout", clear, { once: true });
  }
});

// Image
// Optional: a picture that fails to load marks its frame (.cb-is-failed), so the tinted box and its words show in
// every browser, Safari included, rather than the browser's broken icon. Pictures that failed before this ran are
// caught too. Without it, Chrome and Firefox still cover a broken picture in CSS. Opening the larger picture needs no
// script: its button opens the dialog by itself (command="show-modal").
each(".cb-image-frame > img", img => {
  const failed = () => img.parentElement.classList.add("cb-is-failed");
  img.addEventListener("error", failed);
  img.addEventListener("load", () => img.parentElement.classList.remove("cb-is-failed"));
  if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) failed();
});

// Inline edit
// Optional: each .cb-inlineedit opens in place. Its value (a link to the edit page) becomes a button; a press, Enter or
// Space hides it and shows the form after it, with focus in the field and its words selected. Escape or Cancel puts
// back what was there and closes it; either way focus goes back to the value. Save checks the field first: if it is
// wrong, the form's hidden .cb-inlineedit-error shows under it (or the browser's own words) and focus stays. A form with an
// action is then sent as usual; one without is the page's own to save (listen for submit): the script writes what
// was typed into the value's words (.cb-inlineedit-text), closes it and says "Saved" (or the form's data-saved) to
// screen readers. Without this script the value stays a link to the edit page.
each(".cb-inlineedit", box => {
  const value = box.querySelector(".cb-inlineedit-value[href]");
  const form = box.querySelector(".cb-inlineedit-form");
  const field = form && form.querySelector("input, textarea, select");
  if (!value || !field) return;
  const words = value.querySelector(".cb-inlineedit-text") || value;
  const status = document.createElement("span");
  status.className = "cb-hidden";
  status.setAttribute("role", "status");
  box.append(status);
  value.setAttribute("role", "button");
  form.noValidate = true;
  let was = field.value;
  const error = () => form.querySelector(".cb-inlineedit-error");
  const described = (id, on) => {
    const ids = (field.getAttribute("aria-describedby") || "").split(" ").filter(x => x && x !== id);
    if (on) ids.push(id);
    if (ids.length) field.setAttribute("aria-describedby", ids.join(" ")); else field.removeAttribute("aria-describedby");
  };
  const clear = () => {
    field.removeAttribute("aria-invalid");
    const e = error();
    if (e) { e.hidden = true; if (e.id) described(e.id, false); }
  };
  const open = () => {
    was = field.value;
    status.textContent = "";
    value.hidden = true;
    form.hidden = false;
    field.focus();
    if (field.select) field.select();
  };
  const close = () => {
    form.hidden = true;
    value.hidden = false;
    value.focus();
  };
  const cancel = () => {
    field.value = was;
    clear();
    close();
  };
  value.addEventListener("click", e => { e.preventDefault(); open(); });
  value.addEventListener("keydown", e => {
    if (e.key === " ") { e.preventDefault(); open(); }
  });
  form.addEventListener("keydown", e => {
    if (e.key === "Escape" && !form.hidden) { e.preventDefault(); e.stopPropagation(); cancel(); }
  });
  form.addEventListener("click", e => {
    if (e.target.closest(".cb-inlineedit-cancel")) cancel();
  });
  field.addEventListener("input", () => { if (field.checkValidity()) clear(); });
  form.addEventListener("submit", e => {
    if (!field.checkValidity()) {
      e.preventDefault();
      let msg = error();
      if (!msg) {
        msg = document.createElement("p");
        msg.className = "cb-inlineedit-error";
        msg.textContent = field.validationMessage;
        form.append(msg);
      }
      if (!msg.id) msg.id = `inlineedit-error-${Math.random().toString(36).slice(2, 8)}`;
      msg.hidden = false;
      field.setAttribute("aria-invalid", "true");
      described(msg.id, true);
      field.focus();
      return;
    }
    if (form.hasAttribute("action")) return;
    e.preventDefault();
    words.textContent = field.value.trim();
    was = field.value;
    clear();
    close();
    status.textContent = form.dataset.saved || "Saved";
  });
});

// Input
// Optional: each .cb-input-clear shows while its box has something in it, and a press empties the box and puts the
// cursor back in it. Without this the button stays hidden.
const inputClear = button => {
  const input = button.parentElement.querySelector("input");
  if (input) button.hidden = !input.value || input.disabled || input.readOnly;
};
each(".cb-input-clear", inputClear);
document.addEventListener("input", e => {
  const button = e.target.closest?.(".cb-input-affix")?.querySelector(".cb-input-clear");
  if (button) inputClear(button);
});
document.addEventListener("click", e => {
  const button = e.target.closest?.(".cb-input-clear");
  if (!button) return;
  const input = button.parentElement.querySelector("input");
  input.value = "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});

// Line chart
// Optional: read a line chart's values with the pointer, a tap or the arrow keys. A note says the value beside the line.
// Without this, the line is a picture and the table under it has every number.
each(".cb-linechart > svg", svg => {
  const box = svg.parentElement, view = svg.viewBox.baseVal, ns = "http://www.w3.org/2000/svg";
  const lines = [...svg.querySelectorAll("polyline")].map(el => ({ el, at: el.getAttribute("points").trim().split(/\s+/).map(p => p.split(",").map(Number)) }));
  const count = Math.max(0, ...lines.map(l => l.at.length));
  if (!count) return;
  const names = svg.dataset.names?.split(",").map(n => n.trim()); // for a small one, whose table is elsewhere
  const longest = lines.find(l => l.at.length === count).at;
  const marks = document.createElementNS(ns, "g");
  svg.append(marks);
  const rtl = () => getComputedStyle(box).direction === "rtl";
  readMarks(svg, {
    box, count,
    from: e => {
      const r = svg.getBoundingClientRect(), part = (e.clientX - r.left) / r.width, x = view.x + (rtl() ? 1 - part : part) * view.width;
      return longest.reduce((best, p, i) => Math.abs(p[0] - x) < Math.abs(longest[best][0] - x) ? i : best, 0);
    },
    spot: i => {
      const r = svg.getBoundingClientRect(), part = (longest[i][0] - view.x) / view.width;
      const top = Math.min(...lines.filter(l => l.at[i]).map(l => l.at[i][1]));
      return [r.left + (rtl() ? 1 - part : part) * r.width, r.top + (top - view.y) / view.height * r.height];
    },
    words: rowWords(box, count) || (i => [names?.[i] || "", ...lines.filter(l => l.at[i]).map(l => [String(-l.at[i][1]), ""])]),
    pick: i => {
      marks.replaceChildren();
      if (i < 0) return;
      const rule = document.createElementNS(ns, "line");
      rule.setAttribute("class", "cb-linechart-at");
      for (const [k, v] of Object.entries({ x1: longest[i][0], x2: longest[i][0], y1: view.y, y2: view.y + view.height })) rule.setAttribute(k, v);
      marks.append(rule);
      for (const l of lines) if (l.at[i]) {
        const dot = document.createElementNS(ns, "path");
        dot.setAttribute("class", ["cb-linechart-dot", "cb-is-picked", ...l.el.classList].join(" "));
        dot.setAttribute("d", `M${l.at[i][0]},${l.at[i][1]}h0`);
        marks.append(dot);
      }
    },
  });
});

// Loading
// Optional: lets a thinking indicator move. Without this it shows one still frame, and its words still say what's
// happening. It stays still when people ask for less motion (see loading.css).
each(".cb-loading-think", el => el.classList.add("cb-is-live"));

// Formatted input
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

// Menu
// Optional: on a phone a menu people open rises from the bottom of the screen, over a veil, with a head that says what
// its actions are for. The list goes to the browser's top layer, so nothing round it cuts it off, and back under its
// button when it closes. A press on the veil only closes it; pulling the head down does too. Without this, or where
// the browser has no popover, the list opens under its button. A menu already open in the page stays where it is.
{
  let pressed = 0;
  for (const kind of ["click", "keydown", "contextmenu"]) document.addEventListener(kind, () => { pressed = performance.now(); }, true);
  const small = menu => getComputedStyle(menu).getPropertyValue("--cb-menu-up").trim() === "1";
  const listOf = menu => menu.querySelector(":scope > .cb-menu-list");
  const lower = menu => {
    const list = listOf(menu);
    menu.classList.remove("cb-menu-up");
    list.querySelector(":scope > .cb-menu-head")?.remove();
    list.style.translate = list.style.transition = "";
    if (!list.hasAttribute("popover")) return;
    if (list.matches(":popover-open")) list.hidePopover();
    list.removeAttribute("popover");
  };
  const raise = menu => {
    const list = listOf(menu), button = menu.querySelector(":scope > summary");
    const had = document.activeElement;
    const head = document.createElement("li");
    head.className = "cb-menu-head";
    head.setAttribute("role", "presentation");
    head.textContent = (button.getAttribute("aria-label") || button.textContent).trim();
    list.prepend(head);
    menu.classList.add("cb-menu-up");
    list.setAttribute("popover", "manual");
    list.showPopover();
    if (menu.contains(had) && had !== document.activeElement) had.focus({ preventScroll: true });
    pullDown(head, list, () => { menu.open = false; button.focus({ preventScroll: true }); });
  };
  document.addEventListener("toggle", e => {
    const menu = e.target;
    if (!(menu.matches && menu.matches("details.cb-menu:not(.cb-is-open)")) || !listOf(menu) || !listOf(menu).showPopover) return;
    const up = menu.classList.contains("cb-menu-up");
    if (!menu.open) { if (up) lower(menu); return; }
    if (!up && performance.now() - pressed < 500 && small(menu)) raise(menu);
  }, true);
  document.addEventListener("click", e => {
    const menu = document.querySelector("details.cb-menu-up[open]:not(.cb-is-open)");
    if (!menu || listOf(menu).contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    menu.open = false;
    menu.querySelector(":scope > summary")?.focus({ preventScroll: true });
  }, true);
  // Turned on its side or widened past a phone, an open one goes back under its button.
  addEventListener("resize", () => { for (const m of document.querySelectorAll("details.cb-menu-up[open]:not(.cb-is-open)")) if (!small(m)) lower(m); });
}
// Optional: Escape or a press outside closes an open menu. The menu works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const m of document.querySelectorAll("details.cb-menu[open]:not(.cb-is-open)")) {
    m.open = false;
    m.querySelector("summary")?.focus();
  }
});
document.addEventListener("click", e => {
  for (const m of document.querySelectorAll("details.cb-menu[open]:not(.cb-is-open)")) {
    if (!m.contains(e.target)) m.open = false;
  }
});
// The items that can be used, in order, and an item's own words (without the shortcut drawn at its end).
const menuItems = menu => [...menu.querySelectorAll(".cb-menu-item")].filter(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
const menuWords = item => [...item.childNodes].filter(n => !(n.nodeType === 1 && n.matches(".cb-kbd"))).map(n => n.textContent).join("").trim().toLowerCase();
// Optional: arrow keys move through the items, as people expect in any list of actions. Down or Up on the menu
// button opens it on the first or last item; Home and End jump to the ends; items that can't be used are skipped.
// Tab still moves through the items too, so the menu works the same without this.
document.addEventListener("keydown", e => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const menu = e.target.closest("details.cb-menu");
  if (!menu) return;
  const items = menuItems(menu);
  if (!items.length) return;
  const onButton = e.target === menu.querySelector("summary");
  if (onButton && (e.key === "Home" || e.key === "End")) return;
  e.preventDefault();
  if (onButton) {
    menu.open = true;
    (e.key === "ArrowUp" ? items[items.length - 1] : items[0]).focus();
    return;
  }
  const at = items.indexOf(e.target);
  const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
    : (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
  items[next].focus();
});
// Optional: letters. In a list with access letters (an item's <u class="cb-menu-key">), pressing one picks that item,
// as text-mode menus did. Otherwise typing moves to the next item that starts with what was typed; the same letter
// again goes on to the next one, and a pause of half a second starts the word afresh.
let menuTyped = "", menuTypedAt = 0;
document.addEventListener("keydown", e => {
  if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.key === " ") return;
  const menu = e.target.closest && e.target.closest("details.cb-menu[open]:not(.cb-is-open)");
  if (!menu || !(e.target.matches(".cb-menu-item") || e.target === menu.querySelector("summary"))) return;
  const items = menuItems(menu), key = e.key.toLowerCase();
  if (menu.querySelector(".cb-menu-key")) {
    const keyed = items.find(i => { const u = i.querySelector(".cb-menu-key"); return u && u.textContent.trim().toLowerCase() === key; });
    if (!keyed) return;
    e.preventDefault();
    keyed.focus();
    keyed.click();
    return;
  }
  const now = Date.now();
  menuTyped = now - menuTypedAt > 500 ? key : menuTyped + key;
  menuTypedAt = now;
  const same = [...menuTyped].every(c => c === key);
  const word = same ? key : menuTyped;
  // One letter, or the same one again, looks past the item you're on; a longer word may still match it.
  const from = items.indexOf(e.target) + (same ? 1 : 0);
  const order = from <= 0 ? items : [...items.slice(from), ...items.slice(0, from)];
  const found = order.find(i => menuWords(i).startsWith(word));
  if (!found) return;
  e.preventDefault();
  found.focus();
});
// Optional: an item with a tick turns on and off when pressed (role="menuitemcheckbox"); one of a set
// (role="menuitemradio") is chosen and the others in its group are not. Without this, the page's own code sets
// aria-checked, as it would for any button.
document.addEventListener("click", e => {
  const item = e.target.closest && e.target.closest(".cb-menu-item[role='menuitemcheckbox'], .cb-menu-item[role='menuitemradio']");
  if (!item || item.disabled || item.getAttribute("aria-disabled") === "true") return;
  if (item.getAttribute("role") === "menuitemcheckbox") {
    item.setAttribute("aria-checked", item.getAttribute("aria-checked") === "true" ? "false" : "true");
    return;
  }
  const group = item.closest("[role='group'], .cb-menu-list");
  for (const other of group.querySelectorAll(".cb-menu-item[role='menuitemradio']")) other.setAttribute("aria-checked", other === item ? "true" : "false");
});
// Optional: running an item closes the list and puts focus back on the menu button, as any menu does. A ticked item
// (menuitemcheckbox, menuitemradio) leaves it open, so several settings can be changed at once. If the item's own
// code moved focus somewhere else, such as into a dialog, focus stays there. Without this the list stays open
// until the menu button is pressed again.
document.addEventListener("click", e => {
  const item = e.target.closest && e.target.closest(".cb-menu-item");
  const menu = item && item.closest("details.cb-menu[open]:not(.cb-is-open)");
  if (!menu || item.disabled || item.getAttribute("aria-disabled") === "true") return;
  if (/^menuitem(checkbox|radio)$/.test(item.getAttribute("role") || "")) return;
  const had = document.activeElement;
  menu.open = false;
  if (had === item || had === document.body || !had || menu.contains(had)) menu.querySelector("summary")?.focus();
});

// Menubar
// Optional: a menubar is one Tab stop; Left and Right (and Home, End) move between its menus' words, wrapping round.
// With a menu open they carry it along: the next menu opens in its place, and from inside a list focus lands on the
// next list's first item, as desktop menu bars do. One menu is open at a time, and while one is open, pointing at
// another word opens that one (a press on it then keeps it open). Without this every word is its own Tab stop, and menus sharing a name="" still open
// one at a time in browsers that know it.
const menubarMenus = bar => [...bar.children].filter(m => m.matches("details.cb-menu"));
const menubarItems = menu => [...menu.querySelectorAll(".cb-menu-item")].filter(i => !i.disabled && i.getAttribute("aria-disabled") !== "true");
const menubarStop = (bar, to) => {
  const words = menubarMenus(bar).map(m => m.querySelector(":scope > summary"));
  to = words.includes(to) ? to : words.find(w => w.tabIndex === 0) || words[0];
  for (const w of words) w.tabIndex = w === to ? 0 : -1;
};
const menubarOpen = (bar, menu, focusItem) => {
  for (const m of menubarMenus(bar)) if (m !== menu && m.open) m.open = false;
  menu.open = true;
  const word = menu.querySelector(":scope > summary");
  menubarStop(bar, word);
  const first = focusItem && menubarItems(menu)[0];
  (first || word).focus();
};
each(".cb-menubar", bar => {
  if (bar.classList.contains("cb-is-open")) return;
  menubarStop(bar);
  bar.addEventListener("focusin", e => {
    const menu = e.target.closest("details.cb-menu");
    if (menu && menu.parentElement === bar) menubarStop(bar, menu.querySelector(":scope > summary"));
  });
  bar.addEventListener("toggle", e => {
    if (e.target.parentElement !== bar || !e.target.open) return;
    for (const m of menubarMenus(bar)) if (m !== e.target && m.open) m.open = false;
  }, true);
  bar.addEventListener("pointerover", e => {
    const word = e.target.closest && e.target.closest("summary");
    const menu = word && word.parentElement;
    if (!menu || menu.parentElement !== bar || menu.open || e.pointerType === "touch") return;
    if (!menubarMenus(bar).some(m => m.open)) return;
    menubarOpen(bar, menu, false);
    bar.menubarPointed = menu;
  });
  // A press on a word the pointer has just opened keeps it open, rather than shutting what the person meant to open.
  bar.addEventListener("click", e => {
    const menu = e.target.closest && e.target.closest("summary") && e.target.closest("summary").parentElement;
    if (menu && menu === bar.menubarPointed && menu.open) e.preventDefault();
    bar.menubarPointed = null;
  }, true);
});
document.addEventListener("keydown", e => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  const menu = e.target.closest && e.target.closest("details.cb-menu");
  const bar = menu && menu.parentElement;
  if (!bar || !bar.matches(".cb-menubar") || bar.classList.contains("cb-is-open")) return;
  const word = menu.querySelector(":scope > summary");
  const onWord = e.target === word;
  if (!onWord && (e.key === "Home" || e.key === "End")) return;  // in a list, menu.js moves to its first or last item
  const menus = menubarMenus(bar), at = menus.indexOf(menu);
  const rtl = getComputedStyle(bar).direction === "rtl";
  const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
  const next = e.key === "Home" ? 0 : e.key === "End" ? menus.length - 1 : (at + step + menus.length) % menus.length;
  e.preventDefault();
  const to = menus[next];
  if (menu.open) { menubarOpen(bar, to, !onWord); return; }
  menubarStop(bar, to.querySelector(":scope > summary"));
  to.querySelector(":scope > summary")?.focus();
});
// Optional: Alt and a menu's access letter (<u class="cb-menu-key"> in its word) opens that menu on its first item, as
// text-mode menu bars did. Alt+Shift and the letter does the same, for a browser that keeps Alt and a letter for
// itself. The menubar that holds focus is tried first, then the others on the page that can be seen.
document.addEventListener("keydown", e => {
  if (!e.altKey || e.ctrlKey || e.metaKey || !/^Key[A-Z]$/.test(e.code || "")) return;
  const letter = e.code.slice(3).toLowerCase();
  const bars = [...document.querySelectorAll(".cb-menubar:not(.cb-is-open)")]
    .sort((a, b) => b.contains(document.activeElement) - a.contains(document.activeElement));
  for (const bar of bars) {
    if (bar.checkVisibility && !bar.checkVisibility()) continue;
    const menu = menubarMenus(bar).find(m => {
      const key = m.querySelector(":scope > summary .cb-menu-key");
      return key && key.textContent.trim().toLowerCase() === letter;
    });
    if (!menu) continue;
    e.preventDefault();
    menubarOpen(bar, menu, true);
    return;
  }
});

// Multi-select
// Optional: turns a .cb-multiselect fieldset of checkboxes into one box. The picks show as tags with a remove button;
// typing filters the list of options, as in the combobox. Down opens the list and moves, Enter picks or drops the
// arrowed option, Backspace in an empty box drops the last pick, Escape closes. Each change is said in a live region.
// The checkboxes stay in the form, hidden, and hold the value, so the form sends the same either way. Without this it is
// the list of checkboxes. Copies in the docs' States grid (.cb-is-*) stay put.
each(".cb-multiselect:not([class*='cb-is-'])", (set, n) => {
  const holder = set.querySelector(".cb-multiselect-options");
  const checks = holder ? [...holder.querySelectorAll("input[type=checkbox]")] : [];
  if (!checks.length) return;
  const make = (tag, className, attrs = {}) => {
    const el = Object.assign(document.createElement(tag), { className });
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const id = `cb-multiselect-${n}`;
  const legend = set.querySelector("legend");
  if (legend && !legend.id) legend.id = `${id}-legend`;
  const name = c => (c.labels[0] || c.parentElement).textContent.trim();
  const off = set.disabled || checks.every(c => c.disabled);
  const bad = checks.some(c => c.getAttribute("aria-invalid") === "true");
  const wrap = make("div", "cb-combobox");
  const box = make("div", "cb-input cb-multiselect-box" + (off ? " cb-is-disabled" : "") + (bad ? " cb-is-invalid" : ""));
  const tokens = make("ul", "cb-multiselect-tokens");
  const input = make("input", "cb-multiselect-input", { type: "text", id: `${id}-input`, role: "combobox", autocomplete: "off",
    "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": `${id}-list` });
  const list = make("ul", "cb-combobox-list cb-multiselect-list", { id: `${id}-list`, role: "listbox", "aria-multiselectable": "true" });
  const live = make("span", "cb-hidden", { "aria-live": "polite" });
  if (legend) {
    for (const el of [input, list]) el.setAttribute("aria-labelledby", legend.id);
    tokens.setAttribute("aria-label", `${legend.textContent.trim()}, picked`);
  }
  if (set.hasAttribute("aria-describedby")) input.setAttribute("aria-describedby", set.getAttribute("aria-describedby"));
  if (bad) input.setAttribute("aria-invalid", "true");
  input.disabled = off;
  list.hidden = true;
  box.append(tokens, input);
  wrap.append(box, list);
  holder.hidden = true;
  holder.after(wrap, live);
  let active = -1;
  const move = i => {
    active = i;
    [...list.children].forEach((li, j) => li.classList.toggle("cb-is-active", j === i));
    const li = list.children[i];
    if (li) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  // On a phone a short list rises from the bottom of the screen instead, under the field's name, with Done at its foot.
  if (checks.length <= 12) set.classList.add("cb-multiselect-short");
  const rises = () => getComputedStyle(set).getPropertyValue("--cb-rises").trim() === "1";
  let sheet = null;
  const raise = () => {
    sheet = make("div", "cb-popover cb-rise", { popover: "manual" });
    const head = make("div", "cb-rise-head", { "aria-hidden": "true" });
    head.textContent = legend ? legend.textContent.trim() : "";
    const foot = make("div", "cb-rise-foot");
    const finish = make("button", "cb-button cb-button-primary", { type: "button" });
    finish.textContent = "Done";
    finish.addEventListener("click", () => shut());
    foot.append(finish);
    sheet.append(head, list, foot);
    sheet.addEventListener("mousedown", e => e.preventDefault()); // the text box keeps the keyboard
    wrap.append(sheet);
    sheet.showPopover();
    pullDown(head, sheet, () => shut());
  };
  const show = (on, pressed) => {
    if (on && pressed && !sheet && rises()) raise(); // only when a person opens it
    list.hidden = !on;
    input.setAttribute("aria-expanded", on);
    if (on) return;
    move(-1);
    if (sheet) { const old = sheet; sheet = null; wrap.append(list); old.remove(); }
  };
  const shut = () => { show(false); input.focus({ preventScroll: true }); };
  // A press on the veil only closes it; it doesn't also press what is under the veil.
  document.addEventListener("click", e => {
    if (!sheet || sheet.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    shut();
  }, true);
  wrap.addEventListener("focusout", e => { if (sheet && e.relatedTarget && !wrap.contains(e.relatedTarget)) show(false); });
  wrap.addEventListener("keydown", e => { if (e.key === "Escape" && sheet && e.target !== input) { e.stopPropagation(); shut(); } });
  addEventListener("resize", () => { if (sheet && !rises()) show(false); });
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren(...checks.flatMap((c, i) => c.disabled || !name(c).toLowerCase().includes(q) ? [] : [(() => {
      const li = make("li", "cb-multiselect-option", { id: `${id}-${i}`, role: "option", "aria-selected": c.checked });
      li.textContent = name(c);
      li.dataset.index = i;
      return li;
    })()]));
  };
  const draw = () => {
    tokens.replaceChildren(...checks.filter(c => c.checked).map(c => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="cb-tag"><span class="cb-tag-label"></span><button type="button" class="cb-tag-remove">' +
        `<svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#x"/></svg></button></span>`;
      li.querySelector(".cb-tag-label").textContent = name(c);
      const remove = li.querySelector("button");
      remove.setAttribute("aria-label", `Remove ${name(c)}`);
      remove.disabled = off || c.disabled;
      remove.addEventListener("click", () => { flip(c); input.focus(); });
      return li;
    }));
  };
  const flip = c => {
    c.checked = !c.checked;
    c.dispatchEvent(new Event("change", { bubbles: true }));
    live.textContent = `${name(c)} ${c.checked ? "picked" : "removed"}`;
    draw();
    if (!list.hidden) {
      const at = list.children[active] && list.children[active].dataset.index;
      filter();
      move([...list.children].findIndex(li => li.dataset.index === at));
    }
  };
  const pick = li => {
    flip(checks[li.dataset.index]);
    if (input.value) { input.value = ""; filter(); move([...list.children].findIndex(x => x.dataset.index === li.dataset.index)); }
  };
  input.addEventListener("input", () => { filter(); move(-1); show(list.children.length > 0); });
  input.addEventListener("blur", () => { if (!sheet) show(false); });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list.hidden) { filter(); show(list.children.length > 0, true); }
      const count = list.children.length;
      if (count) move(e.key === "ArrowDown" ? (active + 1) % count : (active <= 0 ? count : active) - 1);
    } else if (e.key === "Enter" && !list.hidden && active >= 0) {
      e.preventDefault();
      pick(list.children[active]);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      show(false);
    } else if (e.key === "Backspace" && !input.value) {
      const last = checks.filter(c => c.checked && !c.disabled).pop();
      if (last) flip(last);
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const li = e.target.closest("[role=option]"); if (li) pick(li); });
  box.addEventListener("pointerdown", () => { input.inputMode = rises() ? "none" : ""; }); // no keyboard over the list
  box.addEventListener("click", e => {
    if (e.target.closest("button") || input.disabled) return;
    input.focus();
    if (rises() && !sheet) { filter(); show(list.children.length > 0, true); }
  });
  const form = set.closest("form");
  if (form) form.addEventListener("reset", () => setTimeout(draw));
  draw();
});

// Notice
// Optional: the close button hides its notice. Without this the notice still reads; it just stays.
// Focus would drop to the page with the button, so it moves to the next thing that takes it after the notice (or, at the
// very end of the page, the one before).
const noticeFocusable = "a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";
document.addEventListener("click", e => {
  const close = e.target.closest(".cb-notice-close");
  if (!close) return;
  const notice = close.closest(".cb-notice"), had = document.activeElement === close;
  notice.hidden = true;
  if (!had) return;
  const all = [...document.querySelectorAll(noticeFocusable)].filter(el => !notice.contains(el) && el.getClientRects().length);
  const next = all.find(el => notice.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
    || all.reverse().find(el => notice.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
  if (next) next.focus();
});

// One-time code
// Optional: draws a box for each character of a one-time code behind the same input, which keeps the label, the focus,
// the typing, the paste and the phone's offer of the code from a message. The count comes from maxlength (6 if none);
// maxlength itself goes, so a pasted "123 456" or "ABCD-EFGH" isn't cut short before the space or dash is taken out.
// With inputmode="numeric" only digits stay. The caret stays at the end, so the next character always goes in the next box. Without this it is
// one input. Copies in the docs' States grid (.cb-is-*) stay put.
each("input.cb-otp:not([class*='cb-is-'])", input => {
  const count = input.maxLength > 0 ? input.maxLength : 6;
  input.removeAttribute("maxlength");
  const wrap = Object.assign(document.createElement("span"), { className: "cb-otp-split" });
  wrap.style.setProperty("--cb-otp-count", count);
  const boxes = Object.assign(document.createElement("span"), { className: "cb-otp-boxes" });
  boxes.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) boxes.append(Object.assign(document.createElement("span"), { className: "cb-input cb-otp-box" }));
  input.before(wrap);
  wrap.append(input, boxes);
  const digits = input.inputMode === "numeric";
  const end = () => { if (document.activeElement === input) input.setSelectionRange(input.value.length, input.value.length); };
  const draw = () => {
    const value = input.value, on = document.activeElement === input;
    [...boxes.children].forEach((b, i) => {
      b.textContent = value[i] || "";
      b.classList.toggle("cb-is-focus", on && i === Math.min(value.length, count - 1));
      b.classList.toggle("cb-is-invalid", input.getAttribute("aria-invalid") === "true");
      b.classList.toggle("cb-is-disabled", input.disabled);
    });
  };
  const clean = () => {
    const kept = (digits ? input.value.replace(/\D/g, "") : input.value.replace(/[\s\-\u2010-\u2015\u2212]/g, "")).slice(0, count);
    if (kept !== input.value) input.value = kept;
  };
  input.addEventListener("input", () => { clean(); end(); draw(); });
  for (const type of ["focus", "blur", "click", "keyup"]) input.addEventListener(type, () => { requestAnimationFrame(end); draw(); });
  new MutationObserver(draw).observe(input, { attributes: true, attributeFilter: ["aria-invalid", "disabled"] });
  clean();
  draw();
});

// Colour tile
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

// Password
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

// Popover
// Optional: on a phone a popover rises from the bottom of the screen, over a veil, with a handle that pulls it down. A
// press on the veil closes it and does nothing else. Lists that a field opens have scripts of their own.
each(".cb-popover[popover]", pop => {
  if (pop.popover !== "auto" || pop.matches(".cb-treeselect-panel, .cb-date-pop")) return;
  const pull = document.createElement("div"), up = () => pull.isConnected && pop.matches(":popover-open");
  pull.className = "cb-popover-pull";
  pull.setAttribute("aria-hidden", "true");
  pullDown(pull, pop, () => pop.hidePopover());
  pop.addEventListener("beforetoggle", e => {
    if (e.newState !== "open" || getComputedStyle(pop).getPropertyValue("--cb-popover-up").trim() !== "1") return;
    pop.prepend(pull);
    pop.classList.add("cb-rise", "cb-popover-up");
  });
  pop.addEventListener("toggle", e => {
    if (e.newState !== "closed") return;
    pull.remove();
    pop.classList.remove("cb-rise", "cb-popover-up");
  });
  document.addEventListener("pointerdown", e => {
    if (!up() || pop.contains(e.target)) return;
    const stop = c => { c.preventDefault(); c.stopPropagation(); };
    document.addEventListener("click", stop, { capture: true, once: true });
    addEventListener("pointerup", () => setTimeout(() => document.removeEventListener("click", stop, true), 400), { once: true });
  }, true);
  addEventListener("resize", () => { if (up() && getComputedStyle(pop).getPropertyValue("--cb-popover-up").trim() !== "1") pop.hidePopover(); });
});

// Range slider
// Optional: keeps a range slider's two handles from crossing, fills the bar between them and writes both numbers.
// Without this, both handles still move, the bar shows no fill and the numbers stay at their start.
const dsRange = (box, moved) => {
  const [from, to] = box.querySelectorAll("input[type=range]");
  if (!from || !to) return;
  if (+from.value > +to.value) (moved === to ? to : from).value = moved === to ? from.value : to.value;
  const min = +from.min || 0, span = (+from.max || 100) - min;
  box.style.setProperty("--cb-range-from", (from.value - min) / span);
  box.style.setProperty("--cb-range-to", (to.value - min) / span);
  from.style.zIndex = moved === from ? 1 : "";  // the handle last moved sits on top, so two at one place can both be reached
  const out = box.querySelector("output");
  if (out) out.value = `${from.value}–${to.value}${out.dataset.unit ? " " + out.dataset.unit : ""}`;
};
document.addEventListener("input", e => {
  const box = e.target.closest?.(".cb-range");
  if (box && e.target.type === "range") dsRange(box, e.target);
});
document.querySelectorAll(".cb-range").forEach(box => dsRange(box));

// Rank chart
// Rank chart: point at a period, tap it or use the arrow keys, and a note gives every place in it.
each(".cb-ranking", box => {
  const lines = box.querySelector(".cb-ranking-plot svg");
  if (!lines) return;
  const plot = lines.closest(".cb-ranking-plot"), count = box.querySelectorAll("table tbody tr").length;
  const words = rowWords(box, count), dots = [...plot.querySelectorAll(".cb-ranking-dot")];
  if (!words || !count) return;
  const turned = () => getComputedStyle(plot).direction === "rtl";
  readMarks(plot, {
    box, count,
    words: i => { const [name, ...places] = words(i); return [name, ...places.sort((a, b) => a[0] - b[0])]; },
    from: e => { const r = lines.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, i = Math.floor((turned() ? 1 - x : x) * count); return i >= 0 && i < count ? i : -1; },
    spot: i => { const r = lines.getBoundingClientRect(), x = (i + 0.5) / count; return [r.left + r.width * (turned() ? 1 - x : x), r.top]; },
    pick: i => dots.forEach(d => d.classList.toggle("cb-is-picked", +d.style.getPropertyValue("--cb-col") === i + 1)),
  });
});

// Relative time
// Optional: keeps each <time class="cb-relativetime" data-write="..."> right as it ages, rewriting its words once a minute
// from its datetime, the way the system writes times (its Writing page):
//   exact: 14:32 today, Tue 14:32 within six days, 3 Mar this year, 3 Mar 2025 before that. Never "ago".
//   day:   today, 14:02 today, then the date in words: Wednesday 16 March, with the year when it isn't this one.
//   words: just now, 5 minutes ago within the hour, today, 14:02, yesterday, then 14 Apr (and the year when it isn't this one).
// Without this, or without data-write, the words stay as the server wrote them.
const relativeDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const relativeMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const relativeWrite = (el, now = new Date()) => {
  const when = new Date(el.getAttribute("datetime"));
  if (Number.isNaN(when.getTime())) return;
  const two = n => String(n).padStart(2, "0");
  const clock = `${two(when.getHours())}:${two(when.getMinutes())}`;
  const start = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((start(now) - start(when)) / 864e5); // whole days back; rounding absorbs a clock change
  const year = when.getFullYear() === now.getFullYear() ? "" : ` ${when.getFullYear()}`;
  const short = `${when.getDate()} ${relativeMonths[when.getMonth()].slice(0, 3)}${year}`;
  const minutes = Math.trunc((now - when) / 6e4); // whole minutes: 5 minutes ago until it is 6
  const count = n => `${n} minute${n === 1 ? "" : "s"}`;
  let words;
  switch (el.dataset.write) {
    case "exact":
      words = days === 0 ? clock : Math.abs(days) < 7 ? `${relativeDays[when.getDay()].slice(0, 3)} ${clock}` : short;
      break;
    case "day":
      words = days === 0 ? `today, ${clock}` : `${relativeDays[when.getDay()]} ${when.getDate()} ${relativeMonths[when.getMonth()]}${year}`;
      break;
    case "words":
      words = minutes === 0 ? "just now" : minutes > 0 && minutes < 60 ? `${count(minutes)} ago` : minutes < 0 && minutes > -60 ? `in ${count(-minutes)}`
        : days === 0 ? `today, ${clock}` : days === 1 ? "yesterday" : days === -1 ? "tomorrow" : short;
      break;
    default:
      return;
  }
  if (el.textContent !== words) el.textContent = words;
};
each("time.cb-relativetime[data-write]", el => relativeWrite(el));
const relativeTick = () => {
  document.querySelectorAll("time.cb-relativetime[data-write]").forEach(el => relativeWrite(el));
  setTimeout(relativeTick, 60000);
};
setTimeout(relativeTick, 60000);

// Reorder
// Optional: shows the reorder handles and their help line, and makes them work. Drag a handle, or focus it and press
// Up or Down (or Alt+Up, Alt+Down). The new place is read out in a live region. Without this the list keeps its order.
each(".cb-reorder", list => {
  for (const h of list.querySelectorAll(".cb-reorder-handle[hidden]")) {
    h.hidden = false;
    for (const id of (h.getAttribute("aria-describedby") || "").split(/\s+/)) {
      const help = id && document.getElementById(id);
      if (help) help.hidden = false;
    }
  }
  const say = Object.assign(document.createElement("p"), { className: "cb-hidden" });
  say.setAttribute("aria-live", "polite");
  list.after(say);
  const rows = () => [...list.children];
  const fixed = li => !!li.querySelector(".cb-reorder-handle:disabled");
  const name = li => (li.querySelector(".cb-reorder-text") || li).textContent.trim();
  const moved = li => { say.textContent = `${name(li)}: moved to ${rows().indexOf(li) + 1} of ${rows().length}.`; };
  const clear = () => { for (const li of rows()) li.classList.remove("cb-is-drop-before", "cb-is-drop-after", "cb-is-dragging"); };

  list.addEventListener("keydown", e => {
    const h = e.target.closest(".cb-reorder-handle");
    if (!h || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    const li = h.closest("li"), to = e.key === "ArrowUp" ? li.previousElementSibling : li.nextElementSibling;
    if (!to || fixed(to)) return;
    e.key === "ArrowUp" ? to.before(li) : to.after(li);
    h.focus();
    moved(li);
  });

  // Dragging: the row stays put on the tint; the drop line shows where it will land. A fixed row can't be passed.
  let drag = null;
  list.addEventListener("pointerdown", e => {
    const h = e.target.closest(".cb-reorder-handle");
    if (!h || h.disabled || e.button !== 0) return;
    e.preventDefault();
    h.setPointerCapture(e.pointerId);
    drag = { li: h.closest("li"), h, at: undefined };
    drag.li.classList.add("cb-is-dragging");
  });
  list.addEventListener("pointermove", e => {
    if (!drag) return;
    const all = rows();
    let lo = all.indexOf(drag.li), hi = lo;
    while (lo > 0 && !fixed(all[lo - 1])) lo--;
    while (hi < all.length - 1 && !fixed(all[hi + 1])) hi++;
    const span = all.slice(lo, hi + 1), last = span[span.length - 1];
    const next = span.find(li => { const r = li.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    for (const li of all) li.classList.remove("cb-is-drop-before", "cb-is-drop-after");
    if (next) drag.at = next === drag.li || next.previousElementSibling === drag.li ? undefined : { before: next };
    else drag.at = last === drag.li ? undefined : { after: last };
    if (drag.at) (drag.at.before || drag.at.after).classList.add(drag.at.before ? "cb-is-drop-before" : "cb-is-drop-after");
  });
  const drop = e => {
    if (!drag) return;
    const { li, h, at } = drag;
    drag = null;
    clear();
    if (e.type === "pointerup" && at) {
      at.before ? at.before.before(li) : at.after.after(li);
      moved(li);
    }
    h.focus();
  };
  list.addEventListener("pointerup", drop);
  list.addEventListener("pointercancel", drop);
});

// Scatter chart
// Optional: read a scatter's dots with the pointer, a tap or the arrow keys: the nearest dot says its row of the table.
// Without this, the table has every dot.
each(".cb-scatter-plot", plot => {
  const dots = [...plot.querySelectorAll(":scope > i")], box = plot.closest(".cb-scatter");
  if (!dots.length) return;
  const middle = d => { const r = d.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.top]; };
  readMarks(plot, {
    box, count: dots.length,
    from: e => {
      const far = dots.map(d => { const [x, y] = middle(d); return Math.hypot(x - e.clientX, y - e.clientY); }), least = Math.min(...far);
      return least < 40 ? far.indexOf(least) : -1;
    },
    spot: i => { const [x, , top] = middle(dots[i]); return [x, top]; },
    words: rowWords(box, dots.length) || (i => ["", [dots[i].style.getPropertyValue("--cb-y"), ""], [dots[i].style.getPropertyValue("--cb-x"), ""]]),
    pick: i => dots.forEach((d, j) => d.classList.toggle("cb-is-picked", j === i)),
  });
});

// Week plan
// Optional: where a week plan has no room for its columns, a row of days sits above the lists, and they hold one day at a
// time, opening on today (or the first day). A row with nothing that day says "Free"; data-free on the plan says it in
// other words. It follows bookings the page adds or moves. Without this the lists hold the whole week.
each(".cb-schedule", plan => {
  const days = [...plan.querySelectorAll(".cb-schedule-days li")];
  if (!days.length) return;
  const row = document.createElement("div");
  row.className = "cb-schedule-pick";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Day");
  let on = Math.max(0, days.findIndex(d => d.matches("[aria-current]")));
  const buttons = days.map((day, n) => {
    const b = document.createElement("button"), [name, ...date] = day.textContent.trim().split(/\s+/), strong = document.createElement("strong");
    b.type = "button";
    strong.textContent = date.join(" ");
    b.append(name, " ", strong);
    if (day.matches("[aria-current]")) b.setAttribute("aria-current", "date");
    b.addEventListener("click", () => { on = n; show(); });
    return b;
  });
  const show = () => {
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", n === on));
    for (const list of plan.querySelectorAll(".cb-schedule-items")) {
      let busy = false;
      for (const item of list.querySelectorAll(".cb-schedule-item")) {
        const style = getComputedStyle(item), from = Number(style.getPropertyValue("--cb-from")) || 1, length = Number(style.getPropertyValue("--cb-for")) || 1;
        const here = from <= on + 1 && on + 1 < from + length;
        item.toggleAttribute("data-off", !here);
        busy = busy || here;
      }
      if (busy) list.removeAttribute("data-free"); else list.setAttribute("data-free", plan.dataset.free || "Free");
    }
  };
  row.append(...buttons);
  plan.prepend(row);
  show();
  // Where the row slides, it opens with the chosen day in view.
  new ResizeObserver((_, watch) => {
    if (!row.clientWidth) return;
    const day = buttons[on].getBoundingClientRect(), box = row.getBoundingClientRect();
    row.scrollLeft += day.left + day.width / 2 - box.left - box.width / 2;
    watch.disconnect();
  }).observe(row);
  new MutationObserver(show).observe(plan, { childList: true, subtree: true, attributeFilter: ["style"] });
});

// Search field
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

// Segmented control
// Optional: a segmented control with data-theme-switch sets the page's theme. Each choice's value is a theme's name in
// lower case, or "auto" to follow the device. With a name in data-theme-switch the choice is remembered on this device
// under it; to use it before the first paint, put this in <head>, with the same name:
//   <script>try{document.documentElement.dataset.theme=localStorage.getItem("my-theme")||"auto"}catch(e){}</script>
{
  const root = document.documentElement;
  const every = () => [...document.querySelectorAll("[data-theme-switch]")];
  const show = theme => {
    for (const set of every()) for (const input of set.querySelectorAll("input[type=radio]")) input.checked = input.value === theme;
  };
  const known = theme => every().some(set => [...set.querySelectorAll("input[type=radio]")].some(input => input.value === theme));
  addEventListener("change", e => {
    const set = e.target.closest && e.target.closest("[data-theme-switch]");
    if (!set) return;
    root.dataset.theme = e.target.value;
    show(e.target.value);
    if (set.dataset.themeSwitch) try { localStorage.setItem(set.dataset.themeSwitch, e.target.value); } catch (e) {}
  });
  let saved = null;
  const named = every().find(set => set.dataset.themeSwitch);
  if (named) try { saved = localStorage.getItem(named.dataset.themeSwitch); } catch (e) {}
  if (saved && known(saved)) root.dataset.theme = saved;
  if (known(root.dataset.theme)) show(root.dataset.theme);
}

// Sheet
// Optional: on a phone, where the sheet rises from the bottom, pulling its head down closes it, as Close does. Let go
// early and it goes back. Everything else about the sheet works without this.
each(".cb-sheet", sheet => {
  const head = sheet.querySelector(".cb-sheet-head");
  if (!head || sheet.classList.contains("cb-is-open")) return;
  let from = null, pulled = 0, speed = 0, then = 0;
  head.addEventListener("pointerdown", e => {
    if (e.button || e.target.closest("button, a") || getComputedStyle(head, "::before").content === "none") return;
    from = e.clientY; pulled = speed = 0; then = e.timeStamp;
    head.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  head.addEventListener("pointermove", e => {
    if (from === null) return;
    const now = Math.max(0, e.clientY - from);
    speed = (now - pulled) / Math.max(1, e.timeStamp - then);
    pulled = now; then = e.timeStamp;
    sheet.style.translate = `0 ${pulled}px`;
  });
  const letGo = e => {
    if (from === null) return;
    from = null;
    sheet.style.transition = "";
    if (e.type === "pointercancel" || (pulled < sheet.offsetHeight / 4 && speed < 0.5)) { sheet.style.translate = ""; return; }
    sheet.style.translate = "0 100%";
    Promise.allSettled(sheet.getAnimations().map(a => a.finished)).then(() => { sheet.close(); sheet.style.translate = ""; });
  };
  head.addEventListener("pointerup", letGo);
  head.addEventListener("pointercancel", letGo);
});

// Site menu
// Optional: a site menu's panels open one at a time, and Escape, a press outside, or Tab moving on past a panel closes
// it. Escape returns focus to the panel's word. Without this, groups sharing a name="" still open one at a time in
// browsers that know it, and each panel closes from its own word.
const sitemenuGroups = nav => [...nav.querySelectorAll("details.cb-sitemenu-group:not(.cb-is-open)")];
const sitemenuFloats = group => getComputedStyle(group.querySelector(".cb-sitemenu-panel")).position === "absolute";
each(".cb-sitemenu", nav => {
  nav.addEventListener("toggle", e => {
    if (!e.target.matches("details.cb-sitemenu-group") || !e.target.open) return;
    for (const g of sitemenuGroups(nav)) if (g !== e.target && g.open) g.open = false;
  }, true);
  // Tab moving out of an open panel and its word closes it, where the panel floats over the page; folded into the
  // column on a narrow screen it stays open, as any section of the column would.
  nav.addEventListener("focusout", e => {
    const group = e.target.closest("details.cb-sitemenu-group");
    if (!group || !group.open || group.classList.contains("cb-is-open") || group.contains(e.relatedTarget)) return;
    if (e.relatedTarget && sitemenuFloats(group)) group.open = false;
  });
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const group = e.target.closest && e.target.closest("details.cb-sitemenu-group[open]:not(.cb-is-open)");
  if (!group) return;
  e.preventDefault();
  group.open = false;
  group.querySelector(":scope > summary")?.focus();
});
document.addEventListener("click", e => {
  for (const g of document.querySelectorAll("details.cb-sitemenu-group[open]:not(.cb-is-open)")) {
    if (!g.contains(e.target) && sitemenuFloats(g)) g.open = false;
  }
});

// Slider
// Optional: keeps the number beside a slider current while it moves, and says how far along the thumb is
// (--cb-slider-at) for systems that fill the track up to it. Without this, the number shows where it started.
// A bar slider's number can also be typed: double-click it, or press Enter on the slider; Enter keeps the number,
// Escape puts the old one back, and leaving the field keeps it. The input's data-unit is written after the number.
const dsSliderAt = r => {
  const n = (r.value - (r.min || 0)) / ((r.max || 100) - (r.min || 0));
  r.style.setProperty("--cb-slider-at", n * 100 + "%");
  r.style.setProperty("--cb-slider-n", n);
  const out = r.closest(".cb-slider")?.querySelector("output");
  if (out) out.value = r.value + (r.dataset.unit || "");
};
document.addEventListener("input", e => { if (e.target.type === "range") dsSliderAt(e.target); });
document.querySelectorAll(".cb-slider input[type=range]").forEach(dsSliderAt);
const dsSliderType = r => {
  const bar = r.closest(".cb-slider-bar"), out = bar?.querySelector("output");
  if (!out || r.disabled || bar.querySelector(".cb-slider-type")) return;
  const f = document.createElement("input");
  Object.assign(f, { type: "number", className: "cb-slider-type", min: r.min, max: r.max, step: r.step || 1, value: r.value });
  f.setAttribute("aria-label", (bar.querySelector(".cb-slider-label")?.textContent || "Value") + ", type a number");
  out.hidden = true;
  out.after(f);
  f.focus();
  f.select();
  let done = false;
  const close = keep => {
    if (done) return;
    done = true;
    if (keep && f.value !== "") {
      const lo = +(r.min || 0), hi = +(r.max || 100);
      r.value = Math.min(hi, Math.max(lo, +f.value));
      r.dispatchEvent(new Event("input", { bubbles: true }));
      r.dispatchEvent(new Event("change", { bubbles: true }));
    }
    f.remove();
    out.hidden = false;
    r.focus();
  };
  f.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); close(true); }
    if (e.key === "Escape") { e.preventDefault(); close(false); }
  });
  f.addEventListener("blur", () => close(true));
};
document.addEventListener("dblclick", e => {
  const out = e.target.closest?.(".cb-slider-bar output");
  if (out) dsSliderType(out.closest(".cb-slider-bar").querySelector("input[type=range]"));
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.type === "range" && e.target.closest(".cb-slider-bar")) { e.preventDefault(); dsSliderType(e.target); }
});

// Type specimen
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

// Split
// Optional: when a row's details open by their address (#id), that row becomes the selected one. The split works without this.
{
  const sync = () => {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {} // a mangled address (%E0%A4%A) is looked up as written
    const pane = id && document.getElementById(id);
    if (!pane || !pane.classList.contains("cb-split-pane")) return;
    for (const row of pane.closest(".cb-split").querySelectorAll(".cb-split-row")) {
      const li = row.closest("li");
      if (row.getAttribute("href") === "#" + pane.id) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");
    }
  };
  addEventListener("hashchange", sync);
  sync();
}
// Optional: a split with .cb-split-resize gets a handle between its sides (the WAI-ARIA Window Splitter pattern). Drag it,
// or focus it and press Left or Right to move it a step (Shift for a bigger step), Home for the narrowest list and
// End for the widest. The list's width, a share of the split, is remembered on this device under the list's id.
// Without this script the split keeps its set width and no handle shows.
each(".cb-split.cb-split-resize", split => {
  const list = split.querySelector(":scope > .cb-split-list");
  const detail = split.querySelector(":scope > .cb-split-detail");
  if (!list || !detail || split.querySelector(":scope > .cb-split-handle")) return;
  const MIN = 20, MAX = 60;
  const key = "cb-split:" + (list.id || "list");
  const handle = document.createElement("div");
  handle.className = "cb-split-handle";
  handle.setAttribute("role", "separator");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-valuemin", MIN);
  handle.setAttribute("aria-valuemax", MAX);
  handle.tabIndex = 0;
  if (list.id) handle.setAttribute("aria-controls", list.id);
  handle.setAttribute("aria-label", list.getAttribute("aria-label") || "List width");
  split.insertBefore(handle, detail);
  const set = (share, keep) => {
    share = Math.round(Math.min(MAX, Math.max(MIN, share)));
    split.style.setProperty("--cb-split-at", share + "%");
    handle.setAttribute("aria-valuenow", share);
    handle.setAttribute("aria-valuetext", "List " + share + "% of the width");
    if (keep) try { localStorage.setItem(key, share); } catch (e) {}
  };
  let saved = NaN;
  try { saved = parseFloat(localStorage.getItem(key)); } catch (e) {}
  set(saved >= MIN ? saved : list.getBoundingClientRect().width / split.getBoundingClientRect().width * 100, false);
  const now = () => parseFloat(handle.getAttribute("aria-valuenow"));
  handle.addEventListener("keydown", e => {
    const rtl = getComputedStyle(split).direction === "rtl";
    const step = e.shiftKey ? 10 : 2;
    const moves = { ArrowLeft: rtl ? step : -step, ArrowRight: rtl ? -step : step };
    if (e.key in moves) set(now() + moves[e.key], true);
    else if (e.key === "Home") set(MIN, true);
    else if (e.key === "End") set(MAX, true);
    else return;
    e.preventDefault();
  });
  handle.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("cb-is-press");
    e.preventDefault();
  });
  handle.addEventListener("pointermove", e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const box = split.getBoundingClientRect();
    const from = getComputedStyle(split).direction === "rtl" ? box.right - e.clientX : e.clientX - box.left;
    set(from / box.width * 100, false);
  });
  const done = e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    handle.releasePointerCapture(e.pointerId);
    handle.classList.remove("cb-is-press");
    set(now(), true);
  };
  handle.addEventListener("pointerup", done);
  handle.addEventListener("pointercancel", done);
});

// Stage
// Optional: the full-screen button. Without this it stays hidden and the stage shows in the page.
// Pressing it moves the stage itself into a page-wide dialog (one scene, resized, never copied); pressing it again,
// or Escape, moves it back to where it was and puts focus on the button.
each(".cb-stage-full", button => {
  const stage = button.closest(".cb-stage-under, .cb-stage");  // with its strip, so the way back comes along
  if (!stage || !stage.parentElement || stage.closest(".cb-stage-dialog")) return;
  const named = stage.matches(".cb-stage") ? stage : stage.querySelector(".cb-stage");
  const use = button.querySelector("use"), icon = use && use.getAttribute("href");
  const label = button.getAttribute("aria-label"), leave = button.dataset.leave || "Leave full screen";
  let dialog, spot;
  const set = full => {
    button.setAttribute("aria-label", full ? leave : label);
    if (use) use.setAttribute("href", full ? icon.replace(/#.*/, "#exit-fullscreen") : icon);
  };
  button.addEventListener("click", () => {
    if (dialog && dialog.open) return dialog.close();
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "cb-stage-dialog";
      dialog.setAttribute("aria-label", named && named.getAttribute("aria-label") || label);
      dialog.addEventListener("close", () => {
        spot.replaceWith(stage);
        set(false);
        stage.dispatchEvent(new CustomEvent("cb-stage", { bubbles: true, detail: { full: false } }));
        button.focus();
      });
      document.body.append(dialog);
    }
    spot = document.createElement("div");
    spot.className = stage.className;
    if (stage !== named) spot.style.height = stage.offsetHeight + "px";
    spot.setAttribute("aria-hidden", "true");
    stage.replaceWith(spot);
    dialog.append(stage);
    set(true);
    dialog.showModal();
    button.focus();
    stage.dispatchEvent(new CustomEvent("cb-stage", { bubbles: true, detail: { full: true } }));
  });
  button.hidden = false;
});
// Optional: Zoom in and Zoom out, which start hidden. Each step makes the picture a half bigger, up to three times, and
// marks the button unavailable at its end; a picture that is zoomed in moves by
// dragging, by pressing the spot to look at, or with the arrow keys on either button.
each(".cb-stage-zoom", zoom => {
  const stage = zoom.closest(".cb-stage"), picture = stage && stage.firstElementChild;
  const more = zoom.querySelector(".cb-stage-in"), less = zoom.querySelector(".cb-stage-out");
  if (!picture || !more || !less) return;
  let size = 1, x = 0, y = 0, from;
  const draw = () => {
    const far = v => Math.max(-50 * (size - 1), Math.min(50 * (size - 1), v));
    x = far(x); y = far(y);
    picture.style.transform = size === 1 ? "" : `translate(${x}%, ${y}%) scale(${size})`;
    picture.style.cursor = size === 1 ? "" : "grab";
    picture.style.touchAction = size === 1 ? "" : "none";
    more.setAttribute("aria-disabled", size >= 3 ? "true" : "false");
    less.setAttribute("aria-disabled", size <= 1 ? "true" : "false");
  };
  more.addEventListener("click", () => { size = Math.min(3, size + 0.5); draw(); });
  less.addEventListener("click", () => { size = Math.max(1, size - 0.5); draw(); });
  picture.addEventListener("pointerdown", e => { if (size > 1) { from = [e.clientX, e.clientY, x, y]; picture.setPointerCapture(e.pointerId); } });
  picture.addEventListener("pointermove", e => {
    if (!from) return;
    x = from[2] + (e.clientX - from[0]) / stage.clientWidth * 100;
    y = from[3] + (e.clientY - from[1]) / stage.clientHeight * 100;
    draw();
  });
  // Without dragging: a press on the picture brings that spot to the middle, and the arrow keys on either button move it.
  picture.addEventListener("pointerup", e => {
    if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 4) {
      const box = stage.getBoundingClientRect();
      x -= (e.clientX - box.left - box.width / 2) / box.width * 100;
      y -= (e.clientY - box.top - box.height / 2) / box.height * 100;
      draw();
    }
    from = null;
  });
  picture.addEventListener("pointercancel", () => { from = null; });
  zoom.addEventListener("keydown", e => {
    const by = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!by || size === 1) return;
    e.preventDefault();
    x += by[0]; y += by[1];
    draw();
  });
  zoom.hidden = false;
  draw();
});

// Step area chart
// Optional: read a step area's totals with the pointer, a tap or the arrow keys. Each day's data-label is its name; the
// key under the plot names the totals. Without this, the table has every day that changed.
each(".cb-steparea-plot", plot => {
  const days = [...plot.querySelectorAll(":scope > i")], box = plot.closest(".cb-steparea");
  if (!days.length) return;
  const names = [...box.querySelectorAll(".cb-chartkey > li")].map(li => li.firstChild.textContent.trim());
  const words = i => {
    const own = days[i].style.getPropertyValue("--cb-value") || "0", behind = days[i].style.getPropertyValue("--cb-behind");
    return [days[i].dataset.label || "", [own, behind ? names[0] : ""], ...(behind ? [[behind, names[1]]] : [])];
  };
  readMarks(plot, { box, count: days.length, ...inRow(plot, days), words });
});

// Number stepper
// Optional: the minus and plus buttons step the number by its step, kept between its min and max. At the min the
// minus button, and at the max the plus button, is marked aria-disabled: it looks unavailable and does nothing, but
// keeps focus, so pressing it until it stops never drops focus to the page. Typing in the box updates them too.
const stepperBounds = stepper => {
  const input = stepper.querySelector("input");
  if (!input) return;
  const n = Number(input.value);
  const at = { "-1": input.min !== "" && input.value !== "" && n <= Number(input.min),
               "1": input.max !== "" && input.value !== "" && n >= Number(input.max) };
  for (const b of stepper.querySelectorAll("button[data-step]")) {
    if (b.disabled) continue;
    if (at[Math.sign(Number(b.dataset.step))]) b.setAttribute("aria-disabled", "true");
    else b.removeAttribute("aria-disabled");
  }
};
each(".cb-stepper", stepperBounds);
document.addEventListener("input", e => { const s = e.target.closest && e.target.closest(".cb-stepper"); if (s) stepperBounds(s); });
document.addEventListener("click", e => {
  const btn = e.target.closest(".cb-stepper button[data-step]");
  if (!btn || btn.getAttribute("aria-disabled") === "true") return;
  const input = btn.closest(".cb-stepper").querySelector("input");
  if (!input || input.readOnly || input.disabled) return;
  const step = Number(input.step) || 1, dir = Number(btn.dataset.step);
  let n = (Number(input.value) || 0) + step * dir;
  if (input.min !== "") n = Math.max(n, Number(input.min));
  if (input.max !== "") n = Math.min(n, Number(input.max));
  input.value = n;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
});

// Suggest menu
// Optional: the suggest menu. Typing the list's data-trigger ("/" or "@") at the start of a word in the text box
// opens the list under the caret; more letters filter it, Up and Down move, Enter or Tab picks, Escape closes; Shift+Tab goes back without picking.
// Picking puts the option's data-value (or its label) in place of what was typed. Without this it never appears.
each(".cb-suggest[data-trigger]:not(.cb-is-open)", (list, n) => {
  const host = list.closest(".cb-suggest-host"), box = host && host.querySelector("textarea, input");
  const trigger = list.dataset.trigger;
  if (!box || !trigger) return;
  const options = [...list.querySelectorAll("[role=option]")];
  const label = o => (o.querySelector(".cb-suggest-label") || o).textContent.trim();
  list.id ||= `cb-suggest-${n}`;
  options.forEach((o, i) => { o.id ||= `${list.id}-${i}`; });
  box.setAttribute("aria-autocomplete", "list");
  box.setAttribute("aria-controls", list.id);
  let start = -1, shut = -1, shown = [], at = 0;

  const close = () => { list.hidden = true; box.removeAttribute("aria-activedescendant"); };
  const move = i => {
    at = i;
    shown.forEach((o, j) => o.setAttribute("aria-selected", j === i));
    box.setAttribute("aria-activedescendant", shown[i].id);
    // Scrolls the list alone: scrollIntoView would move the page, and the page round a frame, too.
    const o = shown[i].getBoundingClientRect(), l = list.getBoundingClientRect();
    if (o.top < l.top) list.scrollTop -= l.top - o.top;
    else if (o.bottom > l.bottom) list.scrollTop += o.bottom - l.bottom;
  };
  // The words typed since the trigger, or null when the caret isn't in a word that starts with it.
  const query = () => {
    const before = box.value.slice(0, box.selectionStart), i = before.lastIndexOf(trigger);
    if (i < 0 || (i > 0 && !/\s/.test(before[i - 1])) || /\s/.test(before.slice(i + trigger.length))) return null;
    start = i;
    return before.slice(i + trigger.length).toLowerCase();
  };
  // Under the caret: a hidden copy of the text up to the trigger shows where the trigger sits.
  const place = () => {
    const s = getComputedStyle(box), m = document.createElement("div");
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingLeft",
      "paddingRight", "borderTopWidth", "borderLeftWidth", "borderRightWidth", "boxSizing", "width", "overflowWrap", "tabSize"]) m.style[p] = s[p];
    Object.assign(m.style, { position: "absolute", top: "0", left: "0", visibility: "hidden", borderStyle: "solid",
      whiteSpace: box.tagName === "INPUT" ? "pre" : "pre-wrap" });
    m.textContent = box.value.slice(0, start);
    const mark = m.appendChild(document.createElement("span"));
    mark.textContent = trigger;
    host.append(m);
    const below = box.tagName === "INPUT" ? box.offsetHeight : Math.min(mark.offsetTop + mark.offsetHeight - box.scrollTop, box.offsetHeight);
    const x = box.offsetLeft + mark.offsetLeft - box.scrollLeft;
    m.remove();
    list.style.top = `${box.offsetTop + below}px`;
    list.style.left = `${Math.max(0, Math.min(x, host.clientWidth - list.offsetWidth))}px`;
  };
  const update = () => {
    const q = query();
    if (q === null) { shut = -1; return close(); }
    if (start === shut) return close();
    shown = options.filter(o => !(o.hidden = !label(o).toLowerCase().replace(trigger, "").includes(q)));
    if (!shown.length) return close();
    list.hidden = false;
    place();
    move(0);
  };
  const pick = o => {
    if (start < 0) return; // the list was never opened by its trigger: there is nothing typed to replace
    // The text may have been replaced since the list opened (a script, an undo): the name goes in where the cursor is now.
    box.setRangeText(`${o.dataset.value || label(o)} `, Math.min(start, box.selectionStart), box.selectionStart, "end");
    close();
    box.focus();
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };

  box.addEventListener("input", update);
  box.addEventListener("blur", close);
  box.addEventListener("keyup", e => { if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) update(); });
  box.addEventListener("keydown", e => {
    if (list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      move((at + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length);
    } else if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
      e.preventDefault();
      pick(shown[at]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      shut = start;
      close();
    }
  });
  list.addEventListener("mousedown", e => e.preventDefault());
  list.addEventListener("click", e => { const o = e.target.closest("[role=option]"); if (o) pick(o); });
});

// Table
// Optional: in a .cb-table-bulk, the bar's count ([data-table-count]) follows the ticked rows. Rows that can't be
// picked don't count. Without the script the bar still shows and hides; the count stays as the page wrote it.
(() => {
  const recount = bulk => {
    const n = bulk.querySelectorAll("tbody .cb-table-check input:checked").length;
    bulk.querySelectorAll("[data-table-count]").forEach(c => { c.textContent = n; });
  };
  document.addEventListener("change", e => {
    const bulk = e.target.closest?.(".cb-table-bulk");
    if (bulk) queueMicrotask(() => recount(bulk));  // after select-all has ticked the rows
  });
  const start = () => document.querySelectorAll(".cb-table-bulk").forEach(recount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
// Optional: a sort button in a header (<th aria-sort> holding a .cb-table-sort) sorts the rows by that column: first
// press A to Z or smallest first, the next press the other way. aria-sort and the caret follow, and the other columns
// go back to "none". Numbers sort as numbers ("1,203" after "999"; units and a leading sign are allowed), a dash or an
// empty cell sorts last, and words sort as people read them ("File 2" before "File 10"). A cell's data-sort, such as
// an ISO date, is used in place of its words. Each <tbody> sorts on its own, so groups stay whole, with the group row
// (or a parent row) first and the subtotal last. Focus stays on the button. Without this the page does the sorting.
const tableWords = new Intl.Collator(document.documentElement.lang || undefined, { numeric: true, sensitivity: "base" });
const tableKey = cell => {
  if (!cell) return { empty: true };
  const raw = (cell.dataset.sort ?? cell.textContent).trim();
  if (!raw || /^[\u2014\u2013-]$/.test(raw)) return { empty: true };
  const text = raw.replace(/\u2212/g, "-");
  // A figure may have a currency sign before it and a unit after it ("£12.50", "48 KB"), but not a date's dashes.
  const num = "sort" in cell.dataset ? text.match(/^(-?\d+(?:\.\d+)?)$/) : text.match(/^[^\d-]{0,3}(-?\d[\d,]*(?:\.\d+)?)(?![\d.,-])/);
  return num ? { raw, n: Number(num[1].replace(/,/g, "")) } : { raw };
};
const tableColumn = th => {
  let col = 0;
  for (let c = th.previousElementSibling; c; c = c.previousElementSibling) col += c.colSpan || 1;
  return col;
};
const tableCellAt = (row, col) => {
  for (let i = 0, at = 0; i < row.cells.length; i++) { if (at === col) return row.cells[i]; at += row.cells[i].colSpan || 1; if (at > col) return null; }
  return null;
};
const tableIcon = (th, name) => {
  const use = th.querySelector(".cb-table-sort svg use");
  if (!use) return;
  const attr = use.hasAttribute("href") ? "href" : "xlink:href";
  use.setAttribute(attr, use.getAttribute(attr).replace(/#.*$/, "#" + name));
};
document.addEventListener("click", e => {
  const button = e.target.closest && e.target.closest(".cb-table-sort");
  const th = button && button.closest("th[aria-sort]");
  const table = th && th.closest("table");
  if (!table || !th.closest("thead")) return;
  const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
  for (const other of th.parentElement.querySelectorAll("th[aria-sort]")) {
    if (other === th) continue;
    other.setAttribute("aria-sort", "none");
    tableIcon(other, "sort");
  }
  th.setAttribute("aria-sort", dir);
  tableIcon(th, dir === "ascending" ? "caret-up" : "caret-down");
  const col = tableColumn(th), sign = dir === "ascending" ? 1 : -1;
  for (const body of table.tBodies) {
    const rows = [...body.rows];
    const head = rows.filter(r => r.classList.contains("cb-table-group") || r.classList.contains("cb-table-parent"));
    const foot = rows.filter(r => r.classList.contains("cb-table-subtotal"));
    const keyed = rows.filter(r => !head.includes(r) && !foot.includes(r)).map((r, i) => ({ r, i, k: tableKey(tableCellAt(r, col)) }));
    const numbers = keyed.every(x => x.k.empty || "n" in x.k);
    keyed.sort((a, b) => {
      if (a.k.empty || b.k.empty) return (!!a.k.empty - !!b.k.empty) || a.i - b.i;  // blanks last, either way
      const d = numbers ? a.k.n - b.k.n : tableWords.compare(a.k.raw, b.k.raw);
      return d * sign || a.i - b.i;
    });
    body.append(...head, ...keyed.map(x => x.r), ...foot);
  }
});
// Optional: nested rows. The words of each parent row's name (.cb-table-parent > th) become a disclosure button,
// closed unless the row has data-open, that shows and hides the child rows (.cb-table-child) after it in its <tbody>:
// aria-expanded on the button says which, and aria-controls names the rows. A button the page wrote in is kept as it
// is. Without this every row shows and the name stays plain words.
each(".cb-table-parent > th", (th, n) => {
  const kids = [...th.closest("tbody").querySelectorAll(":scope > .cb-table-child")];
  if (!kids.length) return;
  let open = th.querySelector(".cb-table-open");
  if (!open) {
    open = document.createElement("button");
    open.type = "button";
    open.className = "cb-table-open";
    const words = document.createElement("span");
    words.append(...th.childNodes);
    open.append(words);
    open.setAttribute("aria-expanded", th.parentElement.hasAttribute("data-open") ? "true" : "false");
    th.append(open);
  }
  kids.forEach((row, i) => { if (!row.id) row.id = `table-rows-${n}-${i}`; });
  open.setAttribute("aria-controls", kids.map(row => row.id).join(" "));
});
document.addEventListener("click", e => {
  const open = e.target.closest && e.target.closest(".cb-table-open");
  if (open) open.setAttribute("aria-expanded", open.getAttribute("aria-expanded") === "true" ? "false" : "true");
});

// Tabs
// Optional: the tab list form (role="tablist"). Only the chosen tab is a Tab stop; the arrow keys move along the row
// and choose as they go, Home and End jump to the ends, and tabs that can't be used are skipped. Each tab shows its own
// panel (aria-controls) and hides the others. Without this every panel shows, one after another. The radio form needs none of it.
each(".cb-tabs[role='tablist']", list => {
  const tabs = () => [...list.querySelectorAll("[role='tab']")];
  const usable = () => tabs().filter(t => !t.disabled && t.getAttribute("aria-disabled") !== "true");
  const panel = tab => document.getElementById(tab.getAttribute("aria-controls"));
  const choose = (tab, focus) => {
    for (const t of tabs()) {
      const on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      const p = panel(t);
      if (p) p.hidden = !on;
    }
    if (focus) tab.focus();
  };
  choose(tabs().find(t => t.getAttribute("aria-selected") === "true") || usable()[0] || tabs()[0], false);
  list.addEventListener("click", e => {
    const tab = e.target.closest("[role='tab']");
    if (tab && list.contains(tab) && usable().includes(tab)) choose(tab, true);
  });
  list.addEventListener("keydown", e => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const all = usable(), at = all.indexOf(e.target);
    if (at < 0) return;
    e.preventDefault();
    const back = (e.key === "ArrowLeft") !== (getComputedStyle(list).direction === "rtl");
    const next = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : (at + (back ? -1 : 1) + all.length) % all.length;
    choose(all[next], true);
  });
});

// Toast
// Optional: toasts in a .cb-toast-region. One the page adds later goes first, so the newest is nearest the edge
// and first to be read; one polite live region says each new message once, and focus stays where it was. Each toast
// closes on its own: its dismiss button, or Escape while focus is in it, which puts focus back where it came from.
// Toasts already on the page when it loads are left in their order. Without this, role="status" on each one speaks
// and the page's own code removes it.
// On a phone a region with several shows only the newest, the rest stacked behind it: a tap on it, or its button for the
// keyboard and screen readers, opens them into a column, and a press anywhere else folds them again. data-all on the
// region puts the button's words in another language.
const toastSay = document.createElement("div");
toastSay.className = "cb-hidden";
toastSay.setAttribute("role", "status");
(document.body || document.documentElement).append(toastSay);
let toastReady = false, toastBack = null;
document.addEventListener("focusin", e => { if (!e.target.closest(".cb-toast-region")) toastBack = e.target; });
const toastFold = region => {
  const open = region.classList.contains("cb-is-spread"), several = region.querySelectorAll(":scope > .cb-toast").length > 1;
  if (!several) region.classList.remove("cb-is-spread");
  region.classList.toggle("cb-toast-stack", several && !open);
  if (several && !region.querySelector(":scope > .cb-toast-all")) {
    const all = document.createElement("button");
    all.type = "button";
    all.className = "cb-toast-all";
    all.setAttribute("aria-label", region.dataset.all || "Show all messages");
    region.append(all);
  } else if (!several) region.querySelector(":scope > .cb-toast-all")?.remove();
};
each(".cb-toast-region", region => {
  toastFold(region);
  new MutationObserver(() => toastFold(region)).observe(region, { childList: true });
  region.addEventListener("click", e => {
    const all = region.querySelector(":scope > .cb-toast-all");
    if (!all || !all.offsetParent || (e.target !== all && e.target.closest("a, button"))) return;
    const had = document.activeElement === all;
    region.classList.add("cb-is-spread");
    toastFold(region);
    if (had) region.querySelector(".cb-toast-close")?.focus();
  });
  document.addEventListener("pointerdown", e => {
    if (!region.classList.contains("cb-is-spread") || region.contains(e.target)) return;
    region.classList.remove("cb-is-spread");
    toastFold(region);
  });
});
const toastClose = toast => {
  const region = toast.parentElement, had = toast.contains(document.activeElement);
  const all = [...region.querySelectorAll(":scope > .cb-toast")], rest = all.filter(t => t !== toast);
  const next = rest[all.indexOf(toast)] || rest[rest.length - 1];
  toast.remove();
  toastFold(region);
  if (!had) return;
  const button = next && next.querySelector(".cb-toast-close");
  (button || (toastBack && toastBack.isConnected ? toastBack : document.body)).focus();
};
each(".cb-toast-region > .cb-toast", toast => {
  if (toastReady) {
    toast.parentElement.prepend(toast);
    toast.removeAttribute("role");
    // A line of its own, so two toasts at once are both said; it goes once said.
    const line = document.createElement("p");
    line.textContent = [...toast.childNodes].filter(n => !(n.nodeType === 1 && n.matches(".cb-toast-close, .cb-toast-count"))).map(n => n.textContent).join(" ").trim().replace(/\s+/g, " ");
    setTimeout(() => toastSay.append(line), 100);
    setTimeout(() => line.remove(), 8000);
  }
  const close = toast.querySelector(".cb-toast-close");
  if (close) close.addEventListener("click", () => toastClose(toast));
  // Undo or Try again answers the toast, so it goes too. The page listens on the button for the work itself.
  const action = toast.querySelector(".cb-toast-action");
  if (action) action.addEventListener("click", () => toastClose(toast));
  toast.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    toastClose(toast);
  });
});
toastReady = true;

// Toggle group
// Optional: a press flips a toggle's aria-pressed, and the group sends a "change" event so the page can apply it.
// A group inside a toolbar is left to toolbar.js, which flips it already. Copies in the docs' States grid (.cb-is-*) stay put.
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".cb-togglegroup > button[aria-pressed]:not([class*='cb-is-'])");
  if (!b || b.disabled || b.closest(".cb-toolbar")) return;
  b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
  b.parentElement.dispatchEvent(new Event("change", { bubbles: true }));
});

// Toolbar
// Optional: a toolbar is one Tab stop; Left and Right (and Home, End) move between its buttons. Without this every
// button is a Tab stop. Hidden and disabled buttons are skipped, and the Tab stop moves on whenever the toolbar
// changes (a group shown or hidden, a button turned on or off), so a toolbar that changes is never left unreachable.
const toolbarButtons = bar => [...bar.querySelectorAll("button")].filter(b =>
  !b.disabled && (b.checkVisibility ? b.checkVisibility() : b.offsetParent !== null));
const toolbarStop = (bar, to) => {
  const buttons = toolbarButtons(bar);
  to = buttons.includes(to) ? to : buttons.find(b => b.tabIndex === 0) || buttons[0];
  for (const b of bar.querySelectorAll("button")) b.tabIndex = b === to ? 0 : -1;
};
each(".cb-toolbar", bar => {
  toolbarStop(bar);
  new MutationObserver(() => toolbarStop(bar)).observe(bar, {
    subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "disabled", "class", "style"],
  });
  bar.addEventListener("focusin", e => { if (e.target.matches("button")) toolbarStop(bar, e.target); });
});
document.addEventListener("keydown", e => {
  const bar = e.target.closest && e.target.closest(".cb-toolbar");
  if (!bar || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const buttons = toolbarButtons(bar);
  const at = buttons.indexOf(e.target);
  if (at < 0) return;
  const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: buttons.length - 1 }[e.key];
  const to = buttons[(next + buttons.length) % buttons.length];
  e.preventDefault();
  toolbarStop(bar, to);
  to.focus();
});
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest(".cb-toolbar button[aria-pressed]");
  if (b) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
});

// Tooltip
// Optional: Escape hides a shown tip until the pointer or focus leaves (WCAG 1.4.13). The tip works without this.
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  for (const t of document.querySelectorAll(".cb-tooltip:hover, .cb-tooltip:has(:focus-visible)")) {
    t.classList.add("cb-is-dismissed");
    const clear = () => t.classList.remove("cb-is-dismissed");
    t.addEventListener("mouseleave", clear, { once: true });
    t.addEventListener("focusout", clear, { once: true });
  }
});
// On a touch screen, holding the button shows its name for a moment; letting go then doesn't press it.
let tipHeld = null;
document.addEventListener("pointerdown", e => {
  const tip = e.pointerType === "touch" && e.target.closest(".cb-tooltip");
  document.querySelectorAll(".cb-tooltip.cb-is-held").forEach(t => t.classList.remove("cb-is-held"));
  if (!tip) return;
  const on = new AbortController(), o = { signal: on.signal, capture: true };
  const wait = setTimeout(() => { tipHeld = tip; tip.classList.add("cb-is-held"); }, 500);
  const end = () => {
    clearTimeout(wait);
    on.abort();
    if (tipHeld !== tip) return;
    setTimeout(() => { tipHeld = null; }, 50);
    setTimeout(() => tip.classList.remove("cb-is-held"), 1500);
  };
  document.addEventListener("pointerup", end, o);
  document.addEventListener("pointercancel", end, o);
});
document.addEventListener("click", e => { if (tipHeld && tipHeld.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener("contextmenu", e => { if (e.target.closest(".cb-tooltip.cb-is-held, .cb-tooltip:active") && matchMedia("(hover: none)").matches) e.preventDefault(); });

// Top nav
// Optional: on a phone the Menu button brings the links up from the bottom of the screen. Without this they open in
// place, under the button.
document.addEventListener("click", e => {
  const button = e.target.closest && e.target.closest(".cb-topnav-fold > summary"), fold = button && button.parentElement;
  if (!fold || fold.open || !rises(button)) return;
  const list = fold.querySelector(":scope > .cb-topnav-links");
  if (!list) return;
  e.preventDefault();
  fold.open = true;
  riseUp(button, list, button.textContent.trim(), () => { fold.open = false; });
});

// Tour
// Optional: turns the inline hints that share a data-tour name into a tour that shows one at a time. A button with
// data-tour-start="<name>" (hidden until this runs) starts it. Each hint floats beside the element its data-target
// names, which gets a ring; Back and Next (data-tour-go) move, the last hint's Done and the end button end it, and so
// does Escape. On a phone the page dims round the element, and a pointer joins the hint to it. The page stays usable
// and focus is never trapped: focus moves to each hint so it is read, Tab goes on
// from there, and when the tour ends focus returns to the button that started it.
const tourHints = name => [...document.querySelectorAll(".cb-tour")].filter(h => h.dataset.tour === name);
let tourNow = null;
const tourLight = document.createElement("div");
tourLight.className = "cb-tour-light";
tourLight.popover = "manual";
const tourPoint = document.createElement("span");
tourPoint.className = "cb-tour-point";
for (const part of [tourLight, tourPoint]) part.setAttribute("aria-hidden", "true");
const tourAim = () => { // the pointer, at the side of the hint that faces the target
  if (!tourNow?.target) return;
  const { hint, target } = tourNow, h = hint.getBoundingClientRect(), t = target.getBoundingClientRect();
  const above = h.bottom <= t.top + 1, rtl = getComputedStyle(hint).direction === "rtl";
  const at = t.width < 64 ? t.left + t.width / 2 : rtl ? t.right - 32 : t.left + 32;
  hint.classList.toggle("cb-tour-above", above);
  hint.classList.toggle("cb-tour-off", !above && h.top < t.bottom - 1);
  hint.style.setProperty("--cb-tour-at", `${Math.min(h.width - 24, Math.max(24, at - h.left))}px`);
};
for (const kind of ["scroll", "resize"]) addEventListener(kind, () => requestAnimationFrame(tourAim), { capture: true, passive: true });
const tourEnd = () => {
  if (!tourNow) return;
  const { hint, target, from } = tourNow;
  tourNow = null;
  const inside = hint.contains(document.activeElement); // only take focus back if it was in the hint
  if (hint.matches(":popover-open")) hint.hidePopover();
  if (tourLight.matches(":popover-open")) tourLight.hidePopover();
  tourLight.remove();
  if (target) target.classList.remove("cb-tour-target");
  if (from && inside) from.focus();
};
const tourShow = (name, at, from) => {
  const hints = tourHints(name);
  const hint = hints[at];
  if (!hint) return tourEnd();
  if (tourNow) {
    tourNow.target?.classList.remove("cb-tour-target");
    if (tourNow.hint !== hint && tourNow.hint.matches(":popover-open")) tourNow.hint.hidePopover();
  }
  const target = document.getElementById(hint.dataset.target || "");
  tourNow = { name, at, hint, target, from: from || tourNow?.from };
  if (target) {
    target.classList.add("cb-tour-target");
    target.scrollIntoView({ block: getComputedStyle(hint).getPropertyValue("--cb-tour-dims").trim() === "1" ? "center" : "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  if (target) {
    if (!tourLight.isConnected) document.body.append(tourLight);
    if (!tourLight.matches(":popover-open")) tourLight.showPopover(); // first, so the hint lies over it
    hint.append(tourPoint);
  } else if (tourLight.matches(":popover-open")) tourLight.hidePopover();
  if (!hint.matches(":popover-open")) hint.showPopover();
  hint.focus({ preventScroll: true });
  tourAim();
};
each(".cb-tour[data-tour]", hint => {
  if (hint.classList.contains("cb-is-open")) return;
  hint.popover = "manual";
  hint.tabIndex = -1;
  for (const part of hint.querySelectorAll(".cb-tour-foot, .cb-tour-end")) part.hidden = false;
  hint.addEventListener("click", e => {
    const go = e.target.closest("[data-tour-go], .cb-tour-end");
    if (!go || !tourNow || tourNow.hint !== hint) return;
    const way = go.dataset.tourGo;
    if (way === "next") tourShow(tourNow.name, tourNow.at + 1);
    else if (way === "back") tourShow(tourNow.name, Math.max(0, tourNow.at - 1));
    else tourEnd();
  });
});
each("[data-tour-start]", button => {
  button.hidden = false;
  button.addEventListener("click", () => tourShow(button.dataset.tourStart, 0, button));
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape" || !tourNow || e.defaultPrevented) return;
  e.preventDefault();
  tourEnd();
});

// Tree select
// Optional: keeps a tree select's button saying the chosen path, and makes picking a leaf feel like a select. Opening
// the tree opens the folders down to the chosen leaf and moves focus to it (or to the first row). A press on a leaf,
// or Enter or Space on it, picks it, closes the tree and puts focus back on the button; the arrow keys move between
// leaves as on any radio group and leave it open. Escape and a press outside close it, as on any popover. Without this
// the tree still opens and the form still sends the pick; the button then says the path the page was drawn with.
const treeselectPath = leaf => {
  const names = [];
  for (let d = leaf.closest("details"); d; d = d.parentElement.closest("details")) {
    const name = d.querySelector(":scope > summary .cb-tree-name");
    if (name) names.unshift(name.textContent.trim());
  }
  const said = leaf.closest("label") || leaf;
  names.push((said.querySelector(".cb-tree-name") || said).textContent.trim());
  return names;
};
each(".cb-treeselect-panel[popover]", panel => {
  const button = panel.id && [...document.querySelectorAll("[popovertarget]")].find(b => b.getAttribute("popovertarget") === panel.id);
  const value = button && button.querySelector(".cb-treeselect-value");
  if (!value) return;
  const write = () => {
    const leaf = panel.querySelector("input[type=radio]:checked");
    if (!leaf) return;
    value.replaceChildren(...treeselectPath(leaf).map(name => {
      const part = document.createElement("span");
      part.className = "cb-treeselect-part";
      part.textContent = name;
      return part;
    }));
  };
  const done = () => { panel.hidePopover(); button.focus(); };
  let byArrow = false;
  panel.addEventListener("change", write);
  panel.addEventListener("keydown", e => {
    byArrow = e.key.startsWith("Arrow");
    if (e.key === "Enter" && e.target.matches("input[type=radio]")) {
      e.preventDefault(); // Enter would send the form; here it picks
      e.target.checked = true;
      write();
      done();
    }
  });
  panel.addEventListener("click", e => {
    if (!e.target.matches("input[type=radio]")) return;
    if (byArrow) { byArrow = false; return; } // moving with the arrows picks, but keeps the tree open
    done();
  });
  // On a phone the tree rises from the bottom of the screen, under a head with the field's name.
  let veil = false;
  const lower = () => {
    panel.classList.remove("cb-rise");
    panel.querySelector(":scope > .cb-rise-head")?.remove();
    panel.style.translate = panel.style.transition = "";
  };
  panel.addEventListener("beforetoggle", e => {
    if (e.newState !== "open" || getComputedStyle(panel).getPropertyValue("--cb-rises").trim() !== "1") return;
    const head = document.createElement("div");
    head.className = "cb-rise-head";
    head.setAttribute("aria-hidden", "true"); // the tree's own legend says it
    head.textContent = (panel.querySelector("legend") || button).textContent.trim();
    panel.prepend(head);
    panel.classList.add("cb-rise");
    pullDown(head, panel, done);
  });
  // A press on the veil only closes it; it doesn't also press what is under the veil.
  document.addEventListener("pointerdown", e => { veil = panel.matches(".cb-rise:popover-open") && !panel.contains(e.target); }, true);
  document.addEventListener("click", e => {
    if (!veil) return;
    veil = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  panel.addEventListener("toggle", e => {
    if (e.newState !== "open") { lower(); return; }
    const leaf = panel.querySelector("input[type=radio]:checked");
    for (let d = leaf && leaf.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    (leaf || panel.querySelector("summary, input[type=radio]")).focus();
  });
  write();
});

// Truncate
// Optional: hides Show more when the text fits in its lines anyway, and shows it again when a narrower screen cuts it.
// Without this Show more is always there; opening it on text that already fits changes nothing.
each(".cb-truncate", box => {
  const text = box.querySelector(":scope > .cb-truncate-text");
  const more = box.querySelector(":scope > .cb-truncate-more");
  if (!text || !more) return;
  const fit = () => { if (!more.open) more.hidden = text.scrollHeight <= text.clientHeight + 1; };
  new ResizeObserver(fit).observe(text);
  fit();
});

// Upload
// Optional: lists the chosen files below the drop area (name, size, a remove button), marks the ones over the
// input's data-max-bytes, and shows drag over. A picture shows as itself. Without this the area still takes files by
// click or drop. A page that sends files on its own tells the list how each one is going, by its name:
//   input.dispatchEvent(new CustomEvent("cb-upload", { bubbles: true, detail: { name: "list.pdf", done: 0.62, say: "62%, 3 seconds left" } }))
// done: 1 ends it; error: "Didn't finish: the connection dropped" marks it and offers Try again. Pressing Stop or Try
// again sends "cb-upload-stop" or "cb-upload-retry" from the input, with the file's name in detail.
function uploadSize(bytes) {
  return bytes < 1024 ? `${bytes} bytes` : bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(2)} MB`;
}
function uploadList(input) {
  const list = input.closest(".cb-upload")?.querySelector(".cb-upload-list");
  if (!list || !input.files) return; // .files is null on anything but a file input
  const max = Number(input.dataset.maxBytes) || Infinity;
  // The words for a wide screen and, where there are some, the shorter ones for a phone.
  for (const title of input.closest(".cb-upload-drop").querySelectorAll("[data-more]")) {
    title.dataset.first ??= title.textContent;
    title.textContent = input.files.length ? title.dataset.more : title.dataset.first;
  }
  list.replaceChildren(...[...input.files].map((file, i) => {
    const li = document.createElement("li");
    const big = file.size > max;
    if (big) li.classList.add("cb-is-invalid");
    li.innerHTML = `<span class="cb-upload-pic"><svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#file-text"/></svg></span>` +
      '<div class="cb-list-text"><span class="cb-list-main"></span><span class="cb-list-sub"></span></div>' +
      `<span class="cb-upload-actions"><button type="button" class="cb-list-action"><svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#x"/></svg><span class="cb-upload-word">Remove</span></button></span>`;
    if (/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type)) {
      const img = document.createElement("img");
      img.alt = "";
      img.onload = img.onerror = () => URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(file);
      li.querySelector(".cb-upload-pic").replaceChildren(img);
    }
    li.querySelector(".cb-list-main").textContent = file.name;
    li.querySelector(".cb-list-sub").textContent = big ? `Error: ${uploadSize(file.size)}, too big. The limit is ${uploadSize(max)}.` : uploadSize(file.size);
    const remove = li.querySelector("button");
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    remove.addEventListener("click", () => {
      const keep = new DataTransfer();
      [...input.files].forEach((f, j) => { if (j !== i) keep.items.add(f); });
      input.files = keep.files;
      uploadList(input);
      input.focus();
    });
    return li;
  }));
}
document.addEventListener("change", e => {
  if (e.target.matches && e.target.matches(".cb-upload-input")) uploadList(e.target);
});
const uploadAct = (row, action, icon, words, name) => {
  const input = row.closest(".cb-upload").querySelector(".cb-upload-input");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cb-list-action cb-upload-act";
  button.innerHTML = `<svg class="cb-icon cb-icon-16" aria-hidden="true"><use href="${iconsAt()}#${icon}"/></svg>${icon === "x" ? `<span class="cb-upload-word">${words}</span>` : words}`;
  button.setAttribute("aria-label", `${words}: ${name}`);
  button.addEventListener("click", () => input.dispatchEvent(new CustomEvent(action, { bubbles: true, detail: { name } })));
  row.querySelector(".cb-upload-actions").prepend(button);
};
document.addEventListener("cb-upload", e => {
  const { name, done, say, error } = e.detail || {};
  const row = [...(e.target.closest?.(".cb-upload")?.querySelectorAll(".cb-upload-list > li") || [])].find(li => li.querySelector(".cb-list-main").textContent === name);
  if (!row || !row.querySelector(".cb-upload-actions")) return;
  const sub = row.querySelector(".cb-list-sub"), remove = row.querySelector(".cb-list-action:not(.cb-upload-act)");
  sub.dataset.size ??= sub.textContent;
  let bar = row.querySelector(".cb-upload-bar");
  const going = !error && done < 1;
  if (!going || !bar) row.querySelectorAll(".cb-upload-act").forEach(b => b.remove());
  row.classList.toggle("cb-is-invalid", !!error);
  remove.hidden = going;
  if (going) {
    if (!bar) {
      bar = document.createElement("span");
      bar.className = "cb-upload-bar";
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-label", name);
      sub.before(bar);
      sub.setAttribute("aria-live", "off"); // the bar says how far; the words would be read at every step
      uploadAct(row, "cb-upload-stop", "x", "Stop", name);
    }
    bar.style.setProperty("--cb-value", done);
    bar.setAttribute("aria-valuenow", Math.round(done * 100));
    sub.textContent = say || `${Math.round(done * 100)}%`;
    return;
  }
  if (bar) bar.remove();
  sub.removeAttribute("aria-live");
  sub.textContent = error ? `Error: ${error}` : say || sub.dataset.size;
  if (error) uploadAct(row, "cb-upload-retry", "refresh", "Try again", name);
});
for (const type of ["dragenter", "dragleave", "drop"]) {
  document.addEventListener(type, e => {
    const drop = e.target.closest && e.target.closest(".cb-upload-drop");
    if (drop && !drop.querySelector(":disabled")) drop.classList.toggle("cb-is-over", type === "dragenter");
  });
}
// One file at once: say which file was opened, in the area's live line. The page decides first: the input sends
// "cb-upload-open" with the file in detail, and a page that won't take it calls preventDefault() and may set detail.say
// to its reason ("Not a picture: notes.txt"), which the line then says. Closing the file dialog without choosing keeps
// the line as it was, since the file opened before is still the one in use.
document.addEventListener("change", e => {
  const input = e.target;
  if (!(input.matches && input.matches(".cb-upload-single .cb-upload-input"))) return;
  const said = input.closest(".cb-upload")?.querySelector(".cb-upload-file");
  if (!said || !input.files || !input.files.length) return;
  const ask = new CustomEvent("cb-upload-open", { bubbles: true, cancelable: true, detail: { file: input.files[0], say: "" } });
  if (input.dispatchEvent(ask)) said.textContent = `Opened ${input.files[0].name}`;
  else if (ask.detail.say) said.textContent = ask.detail.say;
});
// data-drop="page": a file dropped anywhere on the page goes to that input, as if dropped on its area.
let uploadHeld = 0;
const uploadPageInput = () => document.querySelector('.cb-upload-input[data-drop="page"]:not(:disabled)');
const uploadHasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
document.addEventListener("dragenter", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  uploadHeld++;
  input.closest(".cb-upload-drop").classList.add("cb-is-over");
});
document.addEventListener("dragleave", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  if (--uploadHeld <= 0) { uploadHeld = 0; input.closest(".cb-upload-drop").classList.remove("cb-is-over"); }
});
document.addEventListener("dragover", e => { if (uploadPageInput() && uploadHasFiles(e) && !(e.target.matches && e.target.matches(".cb-upload-input"))) e.preventDefault(); });
document.addEventListener("drop", e => {
  const input = uploadPageInput();
  if (!input || !uploadHasFiles(e)) return;
  uploadHeld = 0;
  input.closest(".cb-upload-drop").classList.remove("cb-is-over");
  if (e.target === input) return; // dropped on the area itself: the input takes it natively
  e.preventDefault();
  const one = new DataTransfer();
  one.items.add(e.dataTransfer.files[0]);
  input.files = one.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
});
