# Get Started — Photo Palette

*The living plan: what we're building, where it stands, what's next. Not a transcript.*

**Started:** 2026-12-11
**Last Updated:** 2026-12-20
**Current Status:** Live at https://photo-palette.mateusbolsoni.workers.dev on Cambric 0.12.2 with its hue taken out and palette-engine v0.1.0, deployed 2026-12-20 (version 0b105ecd). Live checks passed: all 90 served files match the build, 270 sample palettes and ramp sets unchanged, no errors or outside requests at 375 and 1280 px in both themes. `npm test` passes 36 of 36. Waiting on Cambric's next minor (a neutral theme) to retire `scripts/neutral-theme.mjs`, and a bundler fix for `cb-hidden` pulling in two unused parts.

---

## How this file works

- Read it first in every session, and update it before ending one.
- **Current Status** is today's state in five lines or fewer. Replace it; don't add to it.
- Reasons go in `decision-log.md`. Finished work goes to `archive/`. Data goes in its own files.
- `plan-tracker.html` is generated from this file and the decision log. Never edit it by hand.

---

## Project Brief

*What it is, who it's for, and why. Two or three sentences.*

A page that takes a photo and returns a colour palette a designer can use: checked for contrast and exported as design tokens. It starts simple: a few distinct colours that feel like the photo. On request it checks their contrast or turns the photo's key colours into OKLCH tonal ramps for an interface. It's for Mateus's own design work first.

## Constraints

*What a fresh session couldn't guess: platform, privacy, budget, brand, deadlines.*

- The photo is processed in the browser and never uploaded.
- Both modes start from the same key colours, found in a perceptual space (OKLab). UI ramps are built in OKLCH.
- Contrast uses WCAG 2.2: AA is 4.5:1 for body text, 3:1 for large text and UI parts.
- Export is W3C DTCG JSON plus CSS custom properties.
- A plain static page with no build step, so it runs from any static host.
- Colours should look right together, not just be the most common ones. Mateus judges that by eye.
- Don't copy OKpalette. Same goal for Graphic mode, written from scratch without reading its code. The difference is the contrast check, the UI mode and the export.
- Uses the Cambric design system from `ds-generator`, copied into `vendor/cambric/`, with its hue taken out (`vendor/cambric-tokens.css`). Page styles use only its tokens; the photo's colours are the only colour on the page.
- Check the license before using anyone's code or fonts, and list what's used in the README.

## Done Means

*Three to six results, each with a check that can fail: auto (a script), look (a stated view) or user (their call).*

| Result | Check |
|---|---|
| The photo never leaves the device | **auto (passing):** a headless test loads the page, extracts a palette from a test image, and fails on any network request after the page's own files |
| Graphic palettes feel like the photo | **user (passed 2026-12-12):** Mateus rates the palette for each of his five photos; passes at 4 of 5 with no colour he'd remove |
| Contrast numbers are right | **auto (passing):** a test checks the ratio against known pairs (#000/#fff = 21:1, #767676/#fff = 4.54:1, #777/#fff = 4.48:1) and that AA/AAA labels flip at the thresholds |
| The same photo gives the same palette | **auto (passing):** extracting twice from a test image gives identical hex values |
| UI ramps give usable text pairs | **auto (passing), user (passed 2026-12-12):** every ramp has the same steps, lightness falls step by step, and the lightest and darkest steps of each ramp reach at least 4.5:1 |
| Exported tokens load in other tools | **auto (passing), user (passed 2026-12-12):** the DTCG JSON parses, every token has `$type: color` and a 2025.10 sRGB `$value` whose components match its hex, and every CSS variable matches its JSON value. Style Dictionary 5 builds the JSON into the same CSS with no warnings |

## Where Things Live

*Files, links, repos, the live address. For a Figma file, note whether the Figma connector can reach it or there are only exports.*

- Reference: [OKpalette](https://okpalette.color.pizza/) by David Aerne.
- Preview (private artifact): https://claude.ai/artifact/KRsRokiJD2hqfCce6a5qnG
- Reviews: `reviews/` (design critiques).
- Mark: `brand/make-mark.mjs` writes `favicon.svg` and the PNG icons (`npm run mark`).
- Live site: https://photo-palette.mateusbolsoni.workers.dev, an assets-only Cloudflare Worker named `photo-palette`. `npm run deploy` builds `dist/`, tests it and uploads it. Offline: delete the Worker in the Cloudflare dashboard.
- Link preview: `og.png`, made by `brand/make-card.mjs` (`npm run card`).
- Source: https://github.com/hsl-mateusbolsoni/photo-palette (public, MIT).
- Samples: `samples/` (30 Unsplash photos and thumbnails, a random 6 shown per visit; list in `src/samples.js`, credits in `samples/CREDITS.md`).
- Design system: `~/Projects/ds-generator` (Cambric release copied into `vendor/cambric/`, version in `vendor/cambric/VERSION`; parts bundle `vendor/cambric-parts.css`; no-hue tokens `vendor/cambric-tokens.css`).

## Plan of Execution

*The first slice, then rough milestones. Change it as the work takes shape.*

| Milestone | Status | Notes |
|---|---|---|
| 1. Graphic mode + contrast, on five photos | Done | Key colours, Graphic palette, WCAG grid of its pairs. Mateus judges by eye |
| 2. UI mode: OKLCH ramps | Done | Mateus approved 2026-12-12 |
| 3. Export: DTCG JSON + CSS | Done | Names approved in Figma 2026-12-12 |
| 4. Swap in the ds-generator DOS theme | Done | DOS files copied into `vendor/dos/`; Mono and Paper themes |

<!-- The portfolio-coach skill adds its own "Portfolio Plan" section here when needed. -->

## Open Questions

*Once answered, move the answer to `decision-log.md`.*

- How many colours Graphic mode gives. It's adjustable from 3 to 10 (default 6) for now; keep that unless it gets in the way.
- Anthurium gives two near-identical reds. A minimum-distance rule didn't fix it; revisit if it shows up on other photos.

## Next Steps

*Most urgent first. Remove a step when it's done.*

1. After site changes: push, then `npm run deploy`.
