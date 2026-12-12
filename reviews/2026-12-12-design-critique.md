# Design critique — 2026-12-12

**Scope:** The whole page as it stands after slice 4: Mono and Paper themes, 1200px and 375px wide. It covers the empty, error and first-result states, both disclosures open, and keyboard order. I used the opera-house photo. Screenshots are in `private/shots/crit-*.png` (not in git).

**Stage:** Near-final, for Mateus's own design work, not yet public. The bar is "would a designer use this daily without friction", not launch polish. The decisions already settled are left alone: swatches first, the DOS look, the token names and dark-to-light order.

## What's working

- **The first result is one clear thing.** Six large swatches, each with its hex, sit under the photo, with two actions below. The contrast grid and ramps stay out of the way until they're asked for (heuristic 8). Progressive disclosure did what it was meant to.
- **The contrast grid shows its own legibility.** Each cell sets the sample "Aa" in the real pair, and a badge says what it scored ("2.3 Fail", "7.8 AAA"). You see the failure and read the verdict without decoding colour.
- **The ramps table marks the photo's own colour** with an outline at the step where it lands. That answers "where does my colour sit in this scale" without explanation.
- **The error message meets heuristic 9.** "That file isn't an image. Try a JPEG, PNG or WebP photo." It uses plain words, names the problem and says how to fix it.

## Issues, ranked

### 🔴 Dropping a photo a little off target loses the page
The drop target is only the one row with "Choose a photo / or drop one here". The rest of the screen is empty black, and it looks like a place to drop. If a photo lands there, the browser opens the image itself in the tab, replacing the page and any palette on it. That's a slip, the kind heuristic 5 says to design out: the bigger the empty area, the likelier the near miss.
**Direction:** Make the whole window the drop target. Listen for `dragover` and `drop` on `document`, and show the over-state on the whole page while a file is held. Keep the row as the visible cue.

### 🟡 Two "Copy CSS" and two "Download tokens" buttons that do different things
One pair exports the 6 swatches; the pair under the ramps exports the 44 ramp steps. The labels are identical, so the only cue is position (heuristic 4, consistency; heuristic 6, recognition over recall). Once both sections are open, a designer has to remember which button belongs to what. The files themselves are named differently (`palette.tokens.json`, `ramps.tokens.json`), but the buttons don't say so.
**Direction:** Name what's exported: "Copy palette CSS" / "Download palette tokens", and "Copy ramp CSS" / "Download ramp tokens". It costs one word and removes the guess.

### 🟡 The OKLCH value and the share of the photo are hidden in tooltips
Each swatch knows its OKLCH value and how much of the photo it covers. On screen it shows only the hex; the rest is in a `title` tooltip, which touch screens never show and keyboard users don't get. The aria-label has the share but not the OKLCH. For a designer, the OKLCH value and the dominance are often the reason to pick one colour over another (heuristic 1, visibility; heuristic 6).
**Direction:** Add a second, muted line to each swatch, under the hex: the OKLCH value, then the share, for example "oklch 0.62 0.14 255 · 18%". The swatches are tall enough to hold it.

### 🟡 The contrast grid shows every pair twice
The ratio is symmetric (red on green scores the same as green on red), so the 6×6 grid shows 15 results twice over 30 cells. That's half the reading for no new information (heuristic 8). It's also the widest thing on the page after the ramps.
**Direction:** Two options, both valid; this one is partly taste. (a) Show only the lower triangle and blank the upper half, so it reads as a lookup table. (b) Keep the full grid because it lets you scan one background's column, and say so in the caption. I lean to (a) for a 6-colour palette and (b) for 10.

### ⚪ Clamping the colour count happens silently
Typing 20 into "Colours" gives 10 swatches, and nothing says why (heuristic 1). It's a small thing, since the arrows stay within 3–10.
**Direction:** Write the range beside the field ("3–10"), or snap the field's own value back to 10 so it matches the result.

### ⚪ Failing ratios in the ramps table are struck through
A struck-through "W 2.6" does signal "fails" without relying on colour, and that part is good. But the strike runs through the number you're trying to read, so the value is harder to read exactly where it matters most, near the 4.5 line.
**Direction:** Keep the numbers clean and mark the fails a different way. Grey them out, for example, or put a "×" after the number.

### ⚪ "or drop one here" on a phone
At 375px, the hint offers something a phone can't do.
**Direction:** Hide the drop hint where the pointer is coarse (`@media (pointer: coarse)`). This is taste-level, and harmless if left as is.

### ⚪ The swatches are equal widths whatever their share (taste, not a heuristic)
A colour covering 40% of the photo gets the same width as one covering 3%. Equal widths read better as a palette, but proportional widths would show the photo's balance at a glance. That's a matter of preference rather than a flaw. If the share goes on the swatches (see above), equal widths are fine.

## Prioritize

**Fix the drop target first.** It's the only issue that can throw away a result, and the fix is a few lines. After that, rename the export buttons: it's the cheapest change and removes a guess that comes up every time both sections are open.

## Outcome

Mateus asked to fix all of them; done the same day. See the decision log entry "Critique fixes". Screenshots after the fixes are `private/shots/fix-*.png`.

## Not checked

- I didn't run the real drag-and-drop by hand. The near-miss behaviour is from the code (listeners only on `#drop`) and standard browser behaviour, not observed.
- There was no screen reader pass beyond reading the aria-labels and the tab order.
- I only critiqued one photo, the opera house. A palette of near-greys could stress the swatch labels and the grid differently.
