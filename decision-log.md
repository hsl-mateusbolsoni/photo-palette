# Decision Log

*What was settled and why. Not a session transcript.*

**Project:** Photo Palette
**Started:** 2026-12-11
**Last Updated:** 2026-12-12

---

## How this file works

- Newest entries at the top. Headings always read `## YYYY-MM-DD — Title`; the tracker reads them.
- Log what would be expensive to decide again. Routine progress (a batch done, a day logged) isn't a decision.
- Each entry: what was decided, the alternatives considered, why this one won, what it affects.
- If a later decision reverses an earlier one, add a new entry — don't edit history. Note which entry it reverses.
- Skip anything still in flux. This is for decisions the team can build on without re-litigating.

---

<!-- Copy this for each entry:

## [Date] — [Short decision title]

**Decision:** [What was settled]

**Alternatives considered:** [What else was on the table, briefly]

**Why:** [The reasoning — this is the part worth preserving most]

**Affects:** [What downstream work this constrains or unlocks, if anything]

**Status:** Active (or: Superseded by [date/entry])

-->

## 2026-12-12 — First slice: Graphic mode and contrast, UI mode second

**Decision:** Slice 1 is the key colours from the photo, the Graphic mode palette and the WCAG check on its pairs, tried on five of Mateus's photos. UI mode (OKLCH ramps) is slice 2 and export is slice 3.

**Alternatives considered:** Graphic and UI modes with no contrast check; both modes plus contrast in one slice.

**Why:** Both modes start from the same key colours, so those are the riskiest part. If they don't feel like the photo, the ramps built from them are wrong too. Mateus wanted contrast in the first slice, and dropping UI mode from it keeps it small.

**Affects:** Nothing about ramps or token names is built until slice 1 passes its by-eye check.

**Status:** Active

## 2026-12-12 — Two modes: Graphic and UI

**Decision:** The user picks a mode. Graphic gives a few distinct colours that feel like the photo. UI turns the photo's key colours into OKLCH tonal ramps.

**Alternatives considered:** One role-based palette (background, surface, text, accent); flat swatches; ramps only.

**Why:** Mateus's call. A graphic designer and a UI designer need different output from the same photo, and one palette shape would serve one of them badly.

**Affects:** Contrast checking differs by mode: a grid of every pair in Graphic, ramp steps in UI. Token names differ too (settled in slice 3).

**Status:** Active

## 2026-12-12 — Graphic mode: OKpalette's goal, our own method

**Decision:** Graphic mode aims for what OKpalette does well, distinct colours that feel like the photo, found in OKLab. It is written from scratch without reading OKpalette's code.

**Alternatives considered:** Studying OKpalette's source after a licence check.

**Why:** It keeps the project clearly its own. A quick GitHub search found no repository for it under David Aerne's name, so its licence isn't known. What sets this tool apart is the contrast check, the UI mode and the export, not the extraction.

**Affects:** Extraction quality depends on our own work. Any library used still needs its licence checked and listed in the README.

**Status:** Active

## 2026-12-12 — WCAG 2.2 for contrast

**Decision:** Contrast uses WCAG 2.2 ratios: AA is 4.5:1 for body text and 3:1 for large text and UI parts. AAA is shown as well.

**Alternatives considered:** APCA (WCAG 3 draft); both together.

**Why:** It's what audits and clients ask for, and it's easy to explain. APCA is still a draft.

**Affects:** The contrast tests use known WCAG pairs. APCA could be added later as extra information.

**Status:** Active

## 2026-12-12 — Export as DTCG JSON plus CSS

**Decision:** Tokens export as W3C Design Tokens (DTCG) JSON and as CSS custom properties.

**Alternatives considered:** CSS only; waiting for ds-generator's format.

**Why:** Tokens Studio, Style Dictionary and Figma variable importers read DTCG. CSS can be pasted straight into code. ds-generator can read DTCG too.

**Affects:** Slice 3. Check this against ds-generator's format once that's decided.

**Status:** Active

## 2026-12-12 — A plain static page, no build step

**Decision:** One static HTML page with plain JavaScript modules and no framework or build. Tests run on the pure colour functions, and a headless browser checks that nothing is sent over the network.

**Alternatives considered:** Vite with TypeScript; a framework.

**Why:** It's the plainest thing that works. It runs from any static host, it's easy to restyle when the ds-generator theme arrives, and with no server, the photo staying on the device is easy to show.

**Affects:** Slice 1. A test tool may come in as a dev dependency, with its licence checked.

**Status:** Active
