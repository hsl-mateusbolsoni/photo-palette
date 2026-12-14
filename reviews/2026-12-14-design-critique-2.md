# Design critique, second run — 2026-12-14

*The revised `design-critique` skill (Coach commit 72c365a), run fresh at Coach's request. Critique only: nothing was changed. The first report, `2026-12-14-design-critique.md`, is left as it was.*

## Verdict

- **Start panel:** ready. A stranger who was sent the link knows what the tool does and has something to press within seconds.
- **The tool (result, contrast grid, ramps):** ready for typical photos, but not for flat-colour images. On those it shows the same colour twice and quietly gives fewer colours than asked. On a phone the swatch rows break unevenly at most counts.

## What was critiqued

**Screens and their kinds:**
- **Start panel:** judged as a page someone was sent and didn't choose (the link preview exists for sharing). The test is whether a stranger can use it at once.
- **Result, Check contrast, Make UI ramps:** judged as a tool, on speed and clarity. It is used now and then for one task, not all day; the skill has no kind for that, so see the note to Coach.

**Sizes and themes:**
- The live site, at 375 px (iPhone 13 emulation) and 1280 px.
- Mono (dark) checked in full. Paper (light) only swaps colours, so it was spot-checked on the start panel, the result and the contrast grid.

**Data tried:**
- 3 to 10 colours at both widths, with the rows counted.
- Generated images:
  - a tall portrait (600×2400);
  - a panorama (4000×500);
  - one solid colour;
  - a grey gradient;
  - two flat colours;
  - a 2×2 pixel image;
  - an 8000×6000 image.
- A dark photo at 10 colours, with the contrast grid and ramps open.
- Credit names: the longest is three words. Hex values are fixed length.

**Failures caused:**
- a corrupt JPEG;
- an undecodable HEIC;
- a sample photo returning 404;
- going offline, then picking a sample and then my own photo;
- the clipboard refused, on a swatch and on "Copy palette CSS";
- + pressed at 10;
- the count field emptied, and 0 typed into it.

**Not judged:**
- a real screen reader;
- scrolling the wide tables by touch on a device;
- motion, because there is none to time;
- what the CSS and token files contain when two swatches share a hex.

**Passes with nothing to report:** pattern fit, motion, and friction and honesty. Copy and download have no confirmation, which is right. The loader moves by real stages. Nothing pressures the visitor.

## What's working

- **The start panel works for a stranger.** It has:
  - one sentence;
  - a four-line facts list;
  - one filled action;
  - samples as the easy way in;
  - the privacy line where the worry comes up.
- **It holds up under heavy data.** An 8000×6000 image gave a palette in under a second at both widths. The tall and wide photos are capped in height, so neither pushes the swatches away. With the network off, my own photo still made a palette, which shows the privacy promise in action.
- **Failures are named, and the page recovers.** A non-image, a corrupt file and an undecodable HEIC each get a plain error that keeps the last palette and clears on the next good photo. A refused clipboard says "Couldn't copy" in place and to screen readers, then restores the label.
- **The frame is quieter than the work.** Greys on the character grid leave the photo's colours as the only colour. The ramps table shows each step's text colour and ratio on the colour itself.

## Issues

### 🔴 Blocking

**1. Flat-colour images give a duplicate swatch and fewer colours than asked, without saying so.**

- **What happened:**
  - **Two flat colours:** the image gave three swatches. The first two are the same hex (#c0392b), one at 67% and one at "<1%". The count still reads 6.
  - **One solid colour:** one swatch, with the count at 6.
  - **2×2 pixel image:** the same as two flat colours.
- **Fails:**
  - pass 7, a "fewer results than asked" state is missing;
  - heuristic 1, the count says 6 and the screen shows 3;
  - pass 1, a duplicate looks like a second colour.
- **Why it's blocking:** it misleads, and it costs the trust a palette tool runs on. A designer who drops in a logo, an illustration or a UI screenshot sees the tool repeat itself. The duplicate will likely ride into the exported tokens (not checked).
- **How often:** rare for photos, common for flat graphics.
- **Direction:**
  - never return two swatches with the same hex: merge them and add up their shares;
  - when the image holds fewer distinct colours than asked, show what's there and set the count to match, or say "This image has 2 colours" beside the count.

  The second is added text, but it's the answer to a question the screen raises.
- **Whose fix:** the project (`src/color.js` extraction and `app.js`).
- **Touches:** the open Anthurium question (near-identical reds). This is the exact-match end of the same problem.

### 🟡 Should fix

**2. Swatch rows break unevenly, and size reads as importance.**

| Width | Colours | Rows |
|---|---|---|
| 375 px | 4 | 3+1 |
| 375 px | 5 | 3+2 |
| 375 px | 7 | 3+3+1 |
| 375 px | 8 | 3+3+2 |
| 375 px | 10 | 3+3+3+1 |
| 1280 px | 10 | 9+1 |

- **What's wrong:** the last tile stretches to the full width, so a small share of the photo becomes the biggest tile.
- **Fails:** pass 1 and pass 4 (similar things treated the same).
- **Severity:** should fix, not blocking, because the correct share is printed on every tile.
- **How often:** 5 of 8 counts at phone width, and the default (6) is unaffected.
- **Direction:** a grid with equal tiles that lets the last row end short (`repeat(auto-fill, minmax(14ch, 1fr))`), instead of `flex: 1 1 14ch`.
- **Whose fix:** the project.
- **Touches decision 2026-12-12** "Critique fixes" (equal widths). This keeps that decision.

**3. A failed sample load is blamed on the photo.**

- **What happens:** when a sample can't be fetched (a 404, or going offline after the page has loaded), the error reads "This photo couldn't be read. Try saving it as a JPEG first." That is wrong advice for a photo the visitor didn't supply and can't save.
- **Fails:** heuristic 9, precise diagnosis.
- **How often:** rare (a flaky connection on a phone).
- **Direction:** tell a fetch failure apart from a decode failure. For example: "That sample didn't load. Check your connection, or choose a photo of your own." Choosing your own works offline.
- **Whose fix:** the project (`app.js`).

**4. After a photo is chosen, the picker is still the loudest and the first thing.**

- **Where:**
  - **Both widths:** "Choose a photo" stays the only filled button.
  - **Phone, typical photo:** the swatches start 544 px down an 812 px screen with your own photo, and lower with a sample (the sample strip stays).
- **Fails:** pass 1 (the palette is what the screen is now for).
- **Direction:** once there's a palette, make the button outlined ("Choose another photo"). On a phone, shrink the photo so the first swatch row shows.
- **Whose fix:** the project.
- **Touches decision 2026-12-13** "The page opens on the picker alone". This changes the picker's weight, not its place.

**5. The same thing, a hex value, can be copied in one view and not in the other two.**

- **What's wrong:** a swatch copies its hex when pressed. A ramp step and a contrast-grid header show a hex with no control: they aren't buttons, and clicking does nothing.
- **Why it matters:** a designer who wants one ramp step, say primary-600, has to copy all the ramp CSS or select text by hand.
- **Fails:** pass 5 (one control everywhere the thing appears) and heuristic 4.
- **Direction:** make each ramp step copy its hex the same way a swatch does, with the same "Copied" feedback. The grid can stay read-only.
- **Whose fix:** the project.

**6. The OKLCH value breaks in the middle.**

- **Where:** at 1280 px with 6 colours, the hue drops to its own line; at 375 px the value always splits, at a different place per tile.
- **Fails:** pass 4. A value someone reads and copies shouldn't break inside itself.
- **Direction:** keep it on one line (`white-space: nowrap`). If it doesn't fit, show the three numbers without the `oklch(` wrapper on screen.
- **Whose fix:** the project.

### ⚪ Consider

7. **Failing pairs in the contrast grid are as loud as passing ones.**
   - Every badge is a solid chip, so "1.0 Fail" weighs as much as "13.4 AAA". With 10 colours the grid holds 45 pairs and is about three screens wide on a phone.
   - Let Fail cells recede (an outline chip, or the ratio alone) so the passes can be scanned.
   - Down from should fix: the grid is opened on request, and every cell is labelled correctly.
   - Project fix.
8. **The stepper has no limits.**
   - Pressed at 10, + does nothing and looks the same as at 6. Typing 0 snaps back on blur with no message.
   - Disable − at 3 and + at 10; DOS already styles `.dos-stepper .dos-button:disabled`.
   - Project fix.
9. **Ramp and grid row names scroll away on a phone.**
   - At 375 px the ramps table is 856 px wide and the 10-colour grid 1064 px, and the first column scrolls off with the rest.
   - A sticky first column keeps each row named.
   - Design-system fix: this belongs in `dos-table-wrap`, so every DOS table gets it. Note for ds-generator below.
10. **Near-black colours lose their edge on the Mono page.** On a dark photo, the first contrast-grid column (#010b0e) and a near-black first swatch merge into the black page, so the block has no visible edge. A one-line `--dos-line` border round the swatch strip and the grid's colour cells would fix it. Project fix.
11. **The loading line wraps at 375 px.** "1/2" drops onto a line of its own. Put the count first ("1/2 Loading the photo"). Project fix.
12. **A tiny image shows as a sliver.** A 2×2 image previews 2 px tall. Give the preview a minimum height, and scale small images up as pixels (`image-rendering: pixelated`). This is rare. Project fix.

## Missed chances

- **Show where each colour came from.** Focusing a swatch could mark its pixels on the photo. That would make "feels like the photo" checkable, and make issue 1's duplicate obvious at a glance.
- **Show the ramps in use.** A small preview built from the tokens (page, text, a button, a danger notice) would let a designer judge the ramps by eye rather than by a table of ratios.

## One thing to do first

**Issue 1: merge identical swatches, and say when an image has fewer colours than asked.** It's the only issue that makes the tool look wrong rather than unpolished, and it's in the extraction step, so it also protects the exports.

## Note for the design system

To pass to ds-generator, in the shared notes folder (not in this repo): `dos-table-wrap` could offer a sticky first column (`position: sticky; left: 0` on the row header, with the page background). Every wide DOS table on a phone loses its row names when scrolled otherwise.

## Against the first run

- **New:**
  - 1, duplicate swatches and fewer colours than asked (from varying the data);
  - 3, a failed sample load blamed on the photo (from causing failures);
  - 5, hex copyable in one view only (from the new consistency pass);
  - 10, near-black colours losing their edge;
  - 12, a tiny image shown as a sliver.
- **Changed severity:**
  - the contrast grid's loud Fail badges, from should fix to consider, under the new rule that a misleading mark beside the correct number is usually should fix for an expert tool, and lower when it's opened on request;
  - the uneven rows stay should fix, now with how often they happen.
- **Dropped as noise:** none of the first run's issues. The revision's "skip what the system settles" removed checks I'd have raised (corners, icon weight and accent colour, all settled by DOS), and tabular figures, which I'd already marked as passing.

## Fixes

*Added 2026-12-14, after Mateus asked to "fix all" and Coach's fixes brief.*

**Fixed:** all twelve issues, in commit f8df66a, in the report's order.
- The duplicate swatch and "fewer colours than asked" first (issue 1).
- Then the should-fix issues: the sample error (3), the swatch rows (2), the picker weight (4), copyable ramp steps (5) and OKLCH as L/C/H lines (6).
- Then the consider issues: quiet Fail chips with even columns (7), stepper limits (8), edges on near-page colours (10), the loading line (11) and tiny images (12).
- Issue 9, sticky row names, was a local rule in f8df66a. Since 903baee it comes from DOS 1.3.0 (copied in 85fea24).

**Re-checked the way each issue was found:**
- a two-colour and a one-colour image;
- 3 to 10 colours at 375 and 1280 px;
- a sample returning 404;
- + at 10 and − at 3;
- the ramps table scrolled at 375 px;
- a 2×2 image;
- the loading stage at 375 px;
- the refused clipboard.

Each repeat has a test except the refused clipboard, the loading line and the tiny image, which were checked by screenshot. No sample's palette or ramps changed (270 sets compared with the live version).

**Left:** none. One local rule stays for a DOS gap: inside a disclosure, the table's indent is a margin so the sticky names sit at the visible edge. This is noted for ds-generator.

**Live:** pushed and deployed 2026-12-14 on Mateus's go-ahead (version da375457), and checked on the live site.
