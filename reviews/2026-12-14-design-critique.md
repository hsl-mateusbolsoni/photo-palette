# Design critique — 2026-12-14

*Run of the reworked `design-critique` skill, at Coach's request. Critique only: nothing changed.*

## What was critiqued, and how

The live site (https://photo-palette.mateusbolsoni.workers.dev, DOS 1.2.1), driven by script in headless Chrome. Phone: iPhone 13 emulation at 375 px. Desktop: 1280 px. Both themes (Mono dark, Paper light, following the device).

These are the four screens people use most:

1. **The start panel**: the first thing every visitor sees.
2. **The result**: photo, colour count, swatches and export buttons. This is the whole tool for most visits.
3. **Check contrast** (open).
4. **Make UI ramps** (open).

**States used:**
- loading (a sample delayed by 1.5 s);
- error, both on the empty page and over a palette;
- your own photo;
- 3 to 10 colours, measured at both widths;
- swatch hover, copied and focus;
- stepper focus, and typing 20 into the count field.

**Calibration:**
- **Stage:** near-final. It's live, so craft counts.
- **Audience:** Mateus, as designer and owner.
- **Kind of thing:** a tool. It is judged on speed and clarity, not on a first impression. The start panel is the one screen that also has to sell the tool in seconds.

**Not judged:**
- Motion: the page has no animation by design. The loading bar's steps were only seen as stills.
- A real screen reader.
- Scrolling inside the wide tables on a real phone. Only the widths were measured.

## Verdict

**Ready for what it's for, and fine to keep live. It isn't polished at the edges yet:** at most colour counts the swatch rows break unevenly, and on a phone the palette starts below the fold.

## What's working

These are what any fix must keep:

- **The start panel explains the tool in one look.** It has:
  - one sentence;
  - a four-line facts list;
  - one filled action, with samples as the easy alternative;
  - the privacy line in the panel foot, where the worry comes up.

  On desktop it is centred and calm, and both themes hold up.
- **The frame is quieter than the work.** It's all greys on the character grid, so the photo's colours are the only colour on the page. For a colour tool that's the right choice, and it's carried all the way through.
- **The ramps table is dense but reads cleanly.** Each step shows:
  - one text colour and its ratio;
  - a solid outline on the photo's own colour;
  - a dashed outline on the status colour to use first.

  The contrast proof sits on the colour itself, at both widths.
- **The error is specific and recoverable.** "That file isn't an image. Try a JPEG, PNG or WebP photo." It keeps the last palette, sits under the picker, and clears on the next good photo (heuristic 9).

## Issues

### 🔴 Blocking

None.

### 🟡 Should fix

**1. Swatch rows break unevenly, and size reads as importance.**

These counts leave a ragged last row (rows counted on the live page):

| Width | Colours | Rows |
|---|---|---|
| 375 px | 4 | 3+1 |
| 375 px | 5 | 3+2 |
| 375 px | 7 | 3+3+1 |
| 375 px | 8 | 3+3+2 |
| 375 px | 10 | 3+3+3+1 |
| 1280 px | 10 | 9+1 |

The last swatch stretches to the full width, so a colour making up 2–11% of the photo becomes the biggest tile on screen.

- **Fails:** pass 1, hierarchy (size says "this one matters most"), and pass 4, "similar things are treated the same".
- **Why it matters:** the brief's own test is that the palette feels like the photo, and tile size changes how a palette feels.
- **Direction:** keep every tile the same width and let the last row end short. Use a grid (`grid-template-columns: repeat(auto-fill, minmax(14ch, 1fr))`) instead of `flex: 1 1 14ch`. Or pick a column count that divides the count: 2×2 for 4, 5 across on desktop for 10.
- Equal widths are a logged decision. This keeps it; the bug is that flex-wrap breaks it.

**2. After a photo is chosen, the picker is still the loudest and the first thing.**

- **Phone:** the swatches start 656 px down an 812 px screen, under:
  - "Choose a photo";
  - the sample strip;
  - the privacy line;
  - a 375-px-wide photo;
  - the stepper.

  Only the top of the first row shows without scrolling.
- **Both widths:** "Choose a photo" stays the one filled button, so the start action outweighs the result.
- **Fails:** pass 1 (the palette is what the screen is now for) and heuristic 8.
- **Direction:** once there's a palette, make the picker secondary: an outlined "Choose another photo" with the sample strip one size smaller. On a phone, also shrink the photo so the first row of swatches is on screen.
- This stays within "the picker stays above them so another photo can be chosen". That decision fixes the order, not the weight.

**3. The OKLCH value breaks in the middle.**

- **Where:** at 1280 px with 6 colours, each swatch wraps after its chroma, so the hue sits alone on the next line ("…0.029 / 30)"). At 375 px it always takes two lines, split in a different place on each tile.
- **Fails:** pass 4. A value someone reads and copies shouldn't break inside itself.
- **Direction:** keep the value on one line (`white-space: nowrap`). If it doesn't fit, drop the `oklch(` wrapper on screen and show the three numbers, keeping the full form in the copy and the export.
- Digits are already equal-width because the font is monospace, so `tabular-nums` isn't needed.

**4. The contrast grid makes failing pairs as loud as passing ones.**

- **What's wrong:** each badge is a solid black or white chip, so "1.0 Fail" weighs as much as "7.4 AAA". Finding the pairs that pass means reading every cell. The columns also differ in width (the first two are wider), which makes the stair-step uneven.
- **Fails:** pass 1 (the job is "which pairs are readable together") and pass 4 (similar things treated the same).
- **Direction:** let failing cells recede. Give the Fail badge an outline or muted style, or show the ratio alone. Make the columns one width.

### ⚪ Consider

5. **The stepper has no limit or error state.**
   - At 10 the + button looks the same as at 6. `app.js` never disables it, and DOS already styles `.dos-stepper .dos-button:disabled`.
   - Typing 20 shows 20 until the field is left, then snaps back.
   - Fix (pass 6): disable − at 3 and + at 10.
6. **The loading line wraps at 375 px.** "Loading the photo" fits beside the bar, but "1/2" drops to a line of its own. Put the stage count first ("1/2 Loading the photo") or let the bar take a full line above the text.
7. **The ramp names scroll away on a phone.** The ramps and contrast tables scroll sideways at 375 px, and the row names (neutral, primary, danger…) go with them. A sticky first column keeps each row named. This was seen in stills, not tried by scrolling on a device.

## Missed chances

- **Show where each colour came from.** Hovering or focusing a swatch could mark its pixels on the photo. That is the quickest way to trust the "feels like the photo" promise, and to see why two near-identical reds both made it in. The Anthurium question is still open in `GET_STARTED.md`.
- **Show the ramps in use.** A small preview built from the exported tokens would turn a table of numbers into something a designer can judge by eye: page, text, a button, a danger notice, in the photo's ramps. It also checks the status colours in context.

## One thing to do first

**Issue 1, the uneven swatch rows.** It's one CSS rule. It shows up on most counts at phone width, and it's the only issue that misrepresents the palette itself.

## Passes with nothing to report

- **Pattern fit:** disclosures for on-request sections, a short "Copy hex" tooltip, and a sideways sample strip on phones all fit their jobs.
- **Friction and honesty:**
  - there are no confirmations, and none are needed: copy and download are safe and repeatable;
  - the loader moves by real stages;
  - nothing pressures the visitor.
- **Motion:** none on the page, which suits a tool. Not judged further.
