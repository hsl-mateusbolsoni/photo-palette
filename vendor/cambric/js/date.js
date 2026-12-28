// Cambric: Date input, on its own. Load this or components.js, not both. Built from components/; don't edit.
(() => {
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
})();
