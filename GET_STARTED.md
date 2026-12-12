# Get Started — Photo Palette

*The living plan: what we're building, where it stands, what's next. Not a transcript.*

**Started:** 2026-12-11
**Last Updated:** 2026-12-12
**Current Status:** Slices 1 and 2 built. Graphic mode gives a palette and a contrast grid; UI mode gives OKLCH ramps (50–950) with white and black text contrast per step. `npm test` passes 15 of 15. Waiting on Mateus to judge the ramps by eye (`private/shots/ui-*.png`). Export (slice 3) not started.

---

## How this file works

- Read it first in every session, and update it before ending one.
- **Current Status** is today's state in five lines or fewer. Replace it; don't add to it.
- Reasons go in `decision-log.md`. Finished work goes to `archive/`. Data goes in its own files.
- `plan-tracker.html` is generated from this file and the decision log. Never edit it by hand.

---

## Project Brief

*What it is, who it's for, and why. Two or three sentences.*

A page that takes a photo and returns a colour palette a designer can use: checked for contrast and exported as design tokens. It has two modes. **Graphic** picks a few distinct colours that feel like the photo. **UI** turns the photo's key colours into OKLCH tonal ramps for an interface. It's for Mateus's own design work first.

## Constraints

*What a fresh session couldn't guess: platform, privacy, budget, brand, deadlines.*

- The photo is processed in the browser and never uploaded.
- Both modes start from the same key colours, found in a perceptual space (OKLab). UI ramps are built in OKLCH.
- Contrast uses WCAG 2.2: AA is 4.5:1 for body text, 3:1 for large text and UI parts.
- Export is W3C DTCG JSON plus CSS custom properties.
- A plain static page with no build step, so it runs from any static host.
- Colours should look right together, not just be the most common ones. Mateus judges that by eye.
- Don't copy OKpalette. Same goal for Graphic mode, written from scratch without reading its code. The difference is the contrast check, the UI mode and the export.
- Uses the design system from `ds-generator` once its DOS theme exists. Until then, plain styles that are easy to replace.
- Check the license before using anyone's code or fonts, and list what's used in the README.

## Done Means

*Three to six results, each with a check that can fail: auto (a script), look (a stated view) or user (their call).*

| Result | Check |
|---|---|
| The photo never leaves the device | **auto (passing):** a headless test loads the page, extracts a palette from a test image, and fails on any network request after the page's own files |
| Graphic palettes feel like the photo | **user (passed 2026-12-12):** Mateus rates the palette for each of his five photos; passes at 4 of 5 with no colour he'd remove |
| Contrast numbers are right | **auto (passing):** a test checks the ratio against known pairs (#000/#fff = 21:1, #767676/#fff = 4.54:1, #777/#fff = 4.48:1) and that AA/AAA labels flip at the thresholds |
| The same photo gives the same palette | **auto (passing):** extracting twice from a test image gives identical hex values |
| UI ramps give usable text pairs | **auto (passing):** every ramp has the same steps, lightness falls step by step, and the lightest and darkest steps of each ramp reach at least 4.5:1 |
| Exported tokens load in other tools | **auto:** the DTCG JSON parses, every token has `$type: color` and a `$value`, and every CSS variable matches its JSON value |

## Where Things Live

*Files, links, repos, the live address. For a Figma file, note whether the Figma connector can reach it or there are only exports.*

- Reference: [OKpalette](https://okpalette.color.pizza/) by David Aerne.
- Design system: `~/Projects/ds-generator`.

## Plan of Execution

*The first slice, then rough milestones. Change it as the work takes shape.*

| Milestone | Status | Notes |
|---|---|---|
| 1. Graphic mode + contrast, on five photos | Done | Key colours, Graphic palette, WCAG grid of its pairs. Mateus judges by eye |
| 2. UI mode: OKLCH ramps | Waiting on review | Built from the same key colours, once slice 1 passes |
| 3. Export: DTCG JSON + CSS | Not Started | Token names per mode decided here |
| 4. Swap in the ds-generator DOS theme | Not Started | When that theme exists |

<!-- The portfolio-coach skill adds its own "Portfolio Plan" section here when needed. -->

## Open Questions

*Once answered, move the answer to `decision-log.md`.*

- How many colours Graphic mode gives. It's adjustable from 3 to 10 (default 6) for now; keep that unless it gets in the way.
- Anthurium gives two near-identical reds. A minimum-distance rule didn't fix it; revisit if it shows up on other photos.
- Token names in Graphic mode, where colours have no roles. Settle in slice 3.

## Next Steps

*Most urgent first. Remove a step when it's done.*

1. Mateus: look at the UI ramps for the five photos. Do the right colours get ramps, and do the light and dark ends look usable?
2. Then slice 3: export DTCG JSON + CSS, and settle token names.
