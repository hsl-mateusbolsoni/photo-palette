# Get Started — Photo Palette

*The living plan: what we're building, where it stands, what's next. Not a transcript.*

**Started:** 2026-12-11
**Last Updated:** 2026-12-11
**Current Status:** Set up, with a first brief from the Coach session. Kickoff and the definition of done come next.

---

## How this file works

- Read it first in every session, and update it before ending one.
- **Current Status** is today's state in five lines or fewer. Replace it; don't add to it.
- Reasons go in `decision-log.md`. Finished work goes to `archive/`. Data goes in its own files.
- `plan-tracker.html` is generated from this file and the decision log. Never edit it by hand.

---

## Project Brief

*What it is, who it's for, and why. Two or three sentences.*

A page that takes a photo and returns a colour palette a designer can use: checked for contrast and exported as design tokens. It's for Mateus's own design work first.

## Constraints

*What a fresh session couldn't guess: platform, privacy, budget, brand, deadlines.*

- The photo is processed in the browser and never uploaded.
- Colours should look right together, not just be the most common ones. Mateus judges that by eye.
- Don't copy OKpalette. The difference here is the contrast check and the export.
- Uses the design system from `ds-generator` once its DOS theme exists. Until then, plain styles that are easy to replace.
- Check the license before using anyone's code or fonts, and list what's used in the README.

## Done Means

*Three to six results, each with a check that can fail: auto (a script), look (a stated view) or user (their call).*

| Result | Check |
|---|---|
| [Result] | |

## Where Things Live

*Files, links, repos, the live address. For a Figma file, note whether the Figma connector can reach it or there are only exports.*

- Reference: [OKpalette](https://okpalette.color.pizza/) by David Aerne.
- Design system: `~/Projects/ds-generator`.

## Plan of Execution

*The first slice, then rough milestones. Change it as the work takes shape.*

| Milestone | Status | Notes |
|---|---|---|
| Five photos, five palettes | Not Started | Mateus judges whether the colours feel like the photo |

<!-- The portfolio-coach skill adds its own "Portfolio Plan" section here when needed. -->

## Open Questions

*Once answered, move the answer to `decision-log.md`.*

-

## Next Steps

*Most urgent first. Remove a step when it's done.*

1. Run `project-kickoff`. Suggested first slice: palettes from five of Mateus's photos, judged by eye, before any export.
