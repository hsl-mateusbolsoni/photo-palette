# Decision Log

*What was settled and why. Not a session transcript.*

**Project:** Photo Palette
**Started:** 2026-12-11
**Last Updated:** 2026-12-13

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

## 2026-12-28 — Only the Cambric files the project reads; Cambric 0.13.3

**Decision:** `vendor/cambric/` holds only what the project reads: `VERSION`, `LICENSE`, `tokens.css`, `icons.svg`, `icons/LICENSE`, `manifest.json`, `fonts/` and, in `js/`, the three part scripts `index.html` loads. 223 files became 12; the repo went from 337 tracked files to 126. `scripts/update-cambric.sh` extracts the release to a temporary folder, bundles there, and swaps the folder in only when every piece is ready. The site build ships whatever is in `js/`. Cambric moves to 0.13.3, and the page sets the upload's "Opened" line with its new `cb-upload-said` event in place of writing into Cambric's element.
**Alternatives considered:** Keeping every script the bundle tool names (11): the page loads three, and the rest would be unread files. Dropping `manifest.json`: nothing here reads it, but it is small and says what the release holds.
**Why:** Coach passed on the reduction Health made at Mateus's request. Unread files made every update a 200-file diff.
**Affects:** `scripts/update-cambric.sh`, `scripts/build-site.mjs`, `vendor/cambric/`, `src/app.js` (the upload line). `scripts/neutral-theme.mjs` still reads `vendor/cambric/tokens.css`; `brand/make-card.mjs` still reads the fonts.
**Checked:** The built site is byte-identical before and after the reduction (at 0.13.2). On 0.13.3: `npm test` 37 of 37, built site 4 of 4, 270 sample palettes and ramp sets unchanged, every element's box, colour and text identical on 12 screens, the error message identical. Not checked: Safari, Firefox, real phones, screen readers.
**Deployed:** 2026-12-29 on Mateus's yes, version dab8611f. Live: all 91 served files match the build (VERSION 0.13.3), the 270 live sample sets match, the file-handling fixes (now through `cb-upload-said`) run with no errors or outside requests at 375 light and 1280 dark.
**Status:** Active

## 2026-12-28 — Colour count stays 3 to 10, default 6

**Decision:** The palette's colour count stays adjustable from 3 to 10, with 6 as the default. Coach's decision; Mateus asked Coach to decide the open questions in all projects.
**Alternatives considered:** A fixed count; a narrower or wider range.
**Why:** The range has been in use since slice 1 and hasn't got in the way.
**Affects:** Nothing changes. Closes the open question in `GET_STARTED.md`.
**Status:** Active

## 2026-12-28 — Anthurium's two near-identical reds: left as is

**Decision:** Leave the two near-identical reds the Anthurium sample gives. Reopen only if a second real photo shows the same. Coach's decision; Mateus asked Coach to decide the open questions in all projects.
**Alternatives considered:** A minimum-distance rule (tried earlier; it didn't fix it); special handling for one photo.
**Why:** One photo isn't enough to change the method for every photo.
**Affects:** Nothing changes. Closes the open question in `GET_STARTED.md`.
**Status:** Active

## 2026-12-28 — Cambric 0.13.2; the no-hue script stays

**Decision:** Move from Cambric 0.12.3 to 0.13.2 (`npm run update-cambric -- 0.13.2`) and keep `scripts/neutral-theme.mjs`. Cambric 0.13.0 added `data-accent="ink"`, but it only takes the hue out of buttons, links and focus. Cambric's greys are still warm (19 of its grey steps carry a hue) and its status colours keep theirs (the red of an error, the green of "Copied"), so with it the photo would not be the only colour on the page.
**Alternatives:** Switch to the ink accent and accept warm greys and red errors (breaks the brief's rule; would be Mateus's call). Use the ink accent for buttons and focus and the script for the rest (two mechanisms for no visible gain).
**Why:** The brief's rule is that the photo's colours are the only colour. Coach is told so DS Generator can queue a full neutral theme.
**Affects:** `vendor/cambric/`, `vendor/cambric-parts.css` (23 parts, 139 KB, 31 KB gzipped), `vendor/cambric-tokens.css`. The page keeps its own correction of the upload's "Opened" line: 0.13.2's `cb-upload-open` question is answered at once, before a file is known to decode.
**Checked:** `npm test` 37 of 37; 270 sample palettes and ramp sets unchanged; every element's box, colour and text identical to 0.12.3 on 12 screens (start, sample, own photo with all open; 375 and 1280; light and dark); the error message identical at both widths. Not checked: Safari, Firefox, real phones, screen readers.
**Deployed:** 2026-12-28 on Mateus's yes, version c4b5e05e. Live: all 91 served files match the build (VERSION 0.13.2), the 270 live sample sets match, the file-handling fixes run with no errors or outside requests at 375 light and 1280 dark.
**Status:** Active

## 2026-12-28 — palette-engine v0.1.4

**Decision:** Move the colour engine from v0.1.0 to v0.1.4 (commit 08a271e), as Palette Engine asked through Coach: its own stress-test fixes, with no colour change for input that worked before. The engine now has `src/guard.js`, which the three files the page loads import, so it is added to the site's file list (`scripts/build-site.mjs`) and to the no-network test's list of the page's own files.

**Checked:** `npm test` 37/37; built site 4/4, and `dist/` holds `guard.js`. All 270 sample palettes and ramp sets match v0.1.0. The engine fuzz (64 odd images) finds one change: a count of 0 now throws, as v0.1.4 says it will; the page only ever asks for 3 to 10. The page stress scenarios that reach the engine's edges (transparent, 1 pixel, strips, flat, SVG, odd counts, hammered stepper, 320 px) behave as before, with no errors.

**Deployed:** 2026-12-28 on Mateus's yes in this chat, version cbdd8fa3. All 91 served files match the build byte for byte, `guard.js` among them; the 270 sets from the live engine match the local build; the stress-test fixes still work on the live page at 375 px light and 1280 px dark, with no errors or outside requests.

**Status:** Active

## 2026-12-28 — Stress test: a photo only replaces the one on screen once it has been read

**Decision:** Mateus asked for a stress test and every bug fixed. The engine got 64 odd images (empty, 1 pixel, transparent, flat, greys, noise, strips) at counts from 0 to 50; the page got 33 hostile scenarios in Chrome (bad, empty, cut-off and mistyped files, SVGs, strips, photos up to 16000 px a side, 24 quick sample switches, a hammered stepper, odd counts, drops of text and of two files, no clipboard, 320 px wide with everything open). Six bugs, all in `src/app.js` and `src/styles.css`, all fixed:
- Closing the file dialog without choosing showed "That file isn't an image". Now nothing happens.
- A fully transparent image gave an empty palette and "This image has 0 colours". Now an error says it has no colours to read.
- A file that failed after a good photo broke the preview while the old palette stayed, and a failed sample stayed marked as chosen. A photo is now read apart from the page and takes over only once it has colours; a failure leaves the photo, palette and chosen sample as they were.
- "Opened notes.txt" showed beside the error for a file that wasn't opened (Cambric's upload names whatever the input was handed). The page now corrects it to the photo actually shown.
- A strip a few pixels thin (4000 by 2) previewed with no height. The preview keeps a minimum size and shows the strip's middle.
- Each photo's object URL was never freed (40 photos, 0 freed). The one replaced is now freed.
Also: a count of 0 gave 6 while 1 and 2 gave 3; now 0 gives 3, and an empty field keeps the count in use. A file with no type is tried, not refused.

**Not bugs:** the engine had no throw, bad value, AA miss or non-determinism. A 16000 by 16000 JPEG gives a palette in about 4 s. Nothing overflows sideways at 320 px. A cut-off PNG that Chrome still decodes gives the colours of the part it could read, with no warning; left as is.

**Checked:** `npm test` 37/37 with a new browser test for each fix; built site 4/4. Every element's box on 12 normal screens (start, sample, own photo with all open, at 375 and 1280 px, light and dark) is unchanged from the last commit. Not checked: Safari and Firefox, real phones, screen readers.

**Deployed:** 2026-12-28 on Mateus's "Publish" in this chat, version b48167eb. All 90 served files match the build byte for byte. On the live page, at 375 px light and 1280 px dark: a cancelled dialog shows no error, a transparent image is explained, a broken file leaves the photo and its name, a count of 0 gives 3, with no errors or outside requests.

**Status:** Active

## 2026-12-20 — Cambric 0.12.3: the bundle is back to the parts the page uses

**Decision:** Move to Cambric 0.12.3 (VERSION `0.12.3+cbbacdc0b2`), as Coach asked. Its bundler gives a class to a part only if that part alone defines it, so `cb-hidden` no longer pulls in `agentsteps` and `loading`. The bundle is back to the same 23 parts as 0.12.1: 132 KB, 30 KB gzipped (0.12.2 shipped 25 parts, 143 KB and 33 KB). This closes the gap reported with 0.12.2.

**Checked:** `npm test` 36/36. All 270 sample palettes and ramp sets match 0.12.2. Of 48 screens, 17 are identical; the other 31 differ only by JPEG scaling inside the sample photos and one antialiased pixel at swatch corners, with no page size or style change.

**Deployed:** 2026-12-20 on Mateus's yes in this chat, version 82ae1820. All 90 served files match the build byte for byte, the 270 sets match, and 4 runs (light and dark at 375 and 1280 px) show no errors or outside requests.

**Status:** Active

## 2026-12-20 — Cambric 0.12.2: the scan finds the Colour tile itself

**Decision:** Move to Cambric 0.12.2 (VERSION `0.12.2+1c81f50ef3`), as Coach asked, and drop `--include palette` from `scripts/update-cambric.sh`: the bundler now finds the tile from its `cb-colour...` classes, and the bundle is the same byte for byte with or without the flag. The no-hue tokens are regenerated from 0.12.2 by the same script.

**Checked:** `npm test` 36/36 and the built site 3/3. All 270 sample palettes and ramp sets match 0.12.1. Of 48 screens, 30 are identical; the other 18 differ by at most 386 pixels, all JPEG scaling inside the sample photos and one antialiased pixel at swatch corners, with no page size or style change. Gap 7 is closed: under soft forms an invalid field keeps its bar down the edge, so it no longer rests on colour.

**New gap (sent to Coach):** the new owner rule gives `cb-hidden` (the visually-hidden utility in `base.css`) to `agentsteps`, which pulls in `loading`. The bundle grows from 23 to 25 parts (143 KB, 33 KB gzipped, up from 131 KB and 29 KB). Both parts style only their own classes and keyframes, so the page is unchanged; it ships as is until the bundler skips classes `base.css` defines.

**Deployed:** 2026-12-20 on Mateus's "Publish" in this chat, version 0b105ecd. All 90 served files match the build byte for byte, the 270 sets match, and 4 runs (light and dark at 375 and 1280 px) show no errors or outside requests.

**Status:** Active

## 2026-12-20 — Moved to Cambric 0.12.1, with its hue taken out

**Decision:** The page runs on Cambric 0.12.1 instead of DOS 2.8.0, as Mateus asked through Coach. The release is copied untouched into `vendor/cambric/`; the page loads a bundle of the 23 parts it uses (131 KB, 29 KB gzipped) and a copy of Cambric's tokens with every colour turned to the grey of the same OKLab lightness, written by `scripts/neutral-theme.mjs`. The main action and focus use the text colour. Each task got the Cambric pattern built for it (`reviews/2026-12-20-cambric-analysis.md`): single-file upload with a page-wide drop, a thumbnail picker for the samples (radios, so arrow keys go through them), progress with its stage, large colour tiles for the swatches, colour matrices for contrast and ramps, buttons with an inline message for export, an accordion for the two checks. The result follows Adjust a design: the photo beside its one setting and the colours, so the colours show on the first screen at 375 and 1280 px. DOS, its bundle script and the Hashdot font are gone; the share card is redrawn in Inter.

**Alternatives considered:** Cambric's terracotta and teal as they are (breaks the brief's rule that the photo's colours are the only colour); overriding a handful of roles by hand (leaves the scales hued, and misses any role added later); the plain 48 px colour tile (too small to judge a colour); keeping the balanced-rows swatch layout (a local workaround; Cambric's grid already keeps tiles equal).

**Why:** Greying by lightness keeps every pair's contrast as Cambric measured it (every text role is still AA in light, dark and both more-contrast themes), and redoing it from the release means an upgrade needs no hand edits. The colour engine is untouched: all 270 sample palettes and ramp sets match DOS 2.8.0 exactly.

**Temporary:** the no-hue theme is generated here only until Cambric has a neutral option of its own (gap 1 on the list to Coach); then the page switches to that and `scripts/neutral-theme.mjs` goes. Coach agreed on 2026-12-20 on four conditions: generate it rather than fork it, states still read without colour, a contrast test (`tests/theme.test.js`: every colour grey, words 4.5:1 and controls 3:1 in all four themes), and the warm and no-hue swatches side by side for Mateus, whose yes on the look is final. Without hue, an invalid field shows only a heavier border, close to focus, because Cambric's soft forms draw invalid as a red border; this page has no field that can be invalid, and it went to Coach as gap 7.

**DS Generator's answer (via Coach, 2026-12-20):** the next patch makes the bundler see the Colour tile (then drop `--include palette` from `scripts/update-cambric.sh`); the next minor adds a neutral theme (then retire `scripts/neutral-theme.mjs` after checking the output matches). Declined: two matrix marks, copyable matrix cells, a large tile with the value outside, and the result outside the fill. Those stay local, labelled `LOCAL` in `src/app.js` and `src/styles.css`, until a second project needs them.

**Deployed:** 2026-12-20 on Mateus's yes in this chat, version 11241cf7. The live files match the build byte for byte and the 270 sets match.

**Affects:** Upgrades run `npm run update-cambric`. What Cambric lacks for this page went to Coach as one list (a no-hue theme option, a matrix with more than one mark, matrix cells that copy, a large tile without the value on the colour, a docs typo, a failing pair that can't show its result on the fill).

**Status:** Active

## 2026-12-17 — DOS 2.8.0, shipped as a bundle of the parts the site uses

**Decision:** Copy DOS 2.8.0 into `vendor/dos/` from the tag `dos-2.8.0` (commit 4a706735d, VERSION `2.8.0+524421f1db`). Replace the full `components.css` with a bundle from DOS's bundle tool, made by `npm run bundle-dos -- 2.8.0`. It keeps 17 parts (accordion, bar, button, checkbox, disclosure, facts, field, grid, icon, input, link, notice, panel, progress, radio, stepper, table), at 56 KB (14 KB gzipped) instead of 406 KB (88 KB). The bundle scans only `index.html` and `src/`, the files that build the start and result screens.

**Why:** 2.8.0 fixes the 2.7.0 rollout findings and adds the bundle tool. Scanning the whole project folder would have added 6 parts (badge, empty, list, sidenav, thumbs, upload) only because the decision log mentions them, making the bundle 76 KB. The tool reads DOS's `manifest.json` and `css/` from an export of the tag, so those files don't sit in this repo.

**Checked:**
- The upgrade check finds no local edits and every class and token present. It flags `--dos-space-0`, but only DOS's own definition of it in `tokens.css`; Photo Palette doesn't use it.
- Pixel diff of 48 screens: the full 2.8.0 copy changes 0; the bundle changes 0.
- `npm test` 35/35, including the flat-image, stepper-limit, ramp-copy and failed-sample states; `npm run site` passes.
- All 270 sample palettes and ramp sets match.

**Affects:** `vendor/dos/`, `scripts/bundle-dos.sh`, `package.json`, `CLAUDE.md` (the update steps). A new DOS part used in `index.html` or `src/` needs `npm run bundle-dos` again.

**Status:** Done and live (deployed 2026-12-17 on Mateus's go-ahead, version 556a092a). The live site serves the 57,684-byte bundle, and its 270 sample palettes and ramp sets match.

## 2026-12-17 — Colour code comes from palette-engine, as a vendored copy

**Decision:** Photo Palette takes its colour method from palette-engine v0.1.0 (tag `v0.1.0`, commit 2f824e3), copied into `vendor/palette-engine/` by `npm run update-engine -- <tag>`. The script copies only the engine's `src/`, its `LICENSE` and a `VERSION` naming the tag and commit. `src/color.js` and `src/ramps.js` are now thin adapters that keep the old names (`toHex` is the engine's `rgbToHex`, `buildRamp` is `rampFromKey`, `buildRamps` is `photoRamps`), so the app and tests are unchanged.

**Why:** Mateus chose a vendored copy (relayed by Coach): "go with a, the repo history is what matters". The engine's repository and history stay private; its MIT code can live in this public repo. A git dependency would break installs for anyone but Mateus, and the static site can't serve `node_modules` anyway.

**Checked:**
- All 270 sample palettes and ramp sets match both the 2.7.0 build and the pre-critique build.
- Pixel diff of 48 screens: 0 changed.
- `npm test` 35/35; `npm run site` passes, and `dist/` carries the engine's color.js, photo.js, ramps.js, LICENSE and VERSION.
- The vendored files match the tag byte for byte and hold no addresses, paths or secrets.

**Differences in the engine that don't change any output here:**
- Channels round half to even, not half up, which only differs on an exact .5.
- `hexToRgb` throws on a bad hex; Photo Palette only passes its own hexes.

**Affects:** `vendor/palette-engine/`, `scripts/update-engine.mjs`, `src/color.js`, `src/ramps.js`, `scripts/build-site.mjs` (ships the engine files and revalidates them), `tests/no-network.test.js`.

**Status:** Done and live (pushed and deployed 2026-12-17 on Mateus's go-ahead, version 62f077a5). The live site's 270 sample palettes and ramp sets match the pre-critique build.

## 2026-12-17 — DOS 2.7.0

**Decision:** Copy DOS 2.7.0 into `vendor/dos/` from the tag `dos-2.7.0` (commit 5f35df674, VERSION `2.7.0+b103bbc21b`). Mateus held the upgrade until DS Generator finished. Keep DOS's two visible changes. Photo Palette's own colour code stays; the shared palette engine is still Mateus's call.

**Why:** 2.0.0 was major only because Ledger was renamed; DOS class names are unchanged. No local DOS workarounds were left to drop.

**Checked:**
- Pixel diff of 48 screens: every result screen is identical. The 24 start screens change in two DOS details: leader dots start right after each term (no space) and fill the line, and the error notice's icon is a filled circle.
- `npm test` 35/35; `npm run site` passes.
- All 270 sample palettes and ramp sets match.

**Affects:** `vendor/dos/`.

**Status:** Done and live (deployed 2026-12-17 on Mateus's go-ahead, version fa59ab54).

## 2026-12-14 — DOS 1.4.0, and the last local table rule goes

**Decision:** Copy DOS 1.4.0 into `vendor/dos/` from the tag `dos-1.4.0` (commit e2294d7, VERSION `1.4.0+8a151dee12`). Drop the local rule that indented a table wrap inside a disclosure by margin: 1.4.0 ships the same rule. The `thead` added for 1.3.0 stays; 1.4.0 no longer needs it, but it's correct markup.

**Why:** It was released for the gap Photo Palette reported. Health Coach found that 1.4.0 moves tables in a project that zeroes the disclosure's padding; Photo Palette doesn't, and its rule matched DOS's exactly.

**Checked:**
- Pixel diff of 48 screens: the copy alone changes 0, and dropping the rule changes 0.
- `npm test` 35/35, including the sticky-names test.
- All 270 sample palettes and ramp sets match.

**Affects:** `vendor/dos/` and `src/styles.css`. No local DOS workarounds remain.

**Status:** Done and live (deployed 2026-12-14 on Mateus's go-ahead, version 3e633056). Right after the deploy the edge served the old `VERSION` for a few seconds; it then read 1.4.0.

## 2026-12-14 — DOS 1.3.0, and its sticky row names replace the local rule

**Decision:** Copy DOS 1.3.0 into `vendor/dos/` from the tag `dos-1.3.0` (commit fcd1c46, VERSION `1.3.0+dbd61c427f`), not from `main`. The contrast grid and ramps tables now have a head and a body, so DOS's sticky row names (`th scope="row"`) also keep the corner above them. The local sticky rule is gone.

One local rule stays: a DOS disclosure pads its content on the left, and inside that padding cells show to the left of the stuck names. The table's indent moves from padding to a margin. A note for ds-generator asks DOS to handle a table wrap inside a disclosure.

**Alternatives considered:**
- Keeping the local sticky rule: it duplicates DOS, and drops DOS's edge cue and its rule on the names' edge.
- Copying from `main`: untagged builds read `-dev`.

**Why:** Coach's brief, at Mateus's request, says to take the DOS fix instead of patching locally. Each step was pixel-diffed in both themes at 1280 and 375 px, over 48 screens.
- **The copy alone** changes only what the release lists: the bar is 1 px taller (the centred start panel moves by half a pixel with it), and tables that overflow on a phone show a 2 px edge rule.
- **The swap from the local rule to DOS's** changes nothing beyond the capture noise seen between two shots of the same build.
- **No figures change:** every sample at 3 to 10 colours, and its ramps, matches the live version (270 sets).

**Affects:** `vendor/dos/`, `src/app.js` (thead and tbody), `src/styles.css`. A new test, which fails on 1.2.1, checks that the ramp names stay at the table's edge when it scrolls.

**Status:** Done and live (deployed 2026-12-14 on Mateus's go-ahead, version da375457).

## 2026-12-14 — Fixes from the second design critique

**Decision:** All twelve issues in `reviews/2026-12-14-design-critique-2.md` are acted on:
- **Flat images:** a palette never repeats a hex. When an image holds fewer colours than asked, the count's help line says "This image has 2 colours." and + is disabled.
- **Swatch layout:** swatches sit in balanced rows of equal tiles. `app.js` picks the fewest rows that fit, then the fewest columns that fill them: 4 on a phone is 2+2, and 10 on a desktop is 5+5. A short last row ends early rather than stretching one tile.
- **OKLCH on swatches:** shown as three short lines (L, C, H), so a value never breaks in the middle. The full `oklch()` form stays in the screen-reader name, the copy and the export.
- **Sample errors:** a sample that fails to load says so and points to the connection; your own photo still works offline.
- **The picker after a palette:** "Choose a photo" becomes an outlined "Choose another photo". On a phone the photo is 6 lines tall, so the first row of swatches is on the first screen.
- **Ramp steps:** each step copies its hex when pressed, like a swatch.
- **Contrast grid:**
  - a failing pair shows its ratio alone, grey on black (screen readers still hear "Fail");
  - every column has the same width;
  - every colour cell has a one-line edge.
- **Swatch edges:** each swatch has the same one-line edge, so a colour close to the page's own keeps its shape.
- **Stepper:** − is disabled at 3, and + at 10.
- **Wide tables:** the ramp and grid row names stay put while the table scrolls sideways.
- **Loading line:** the stage reads "1/2 Loading the photo" and stays on one line.
- **Tiny images:** an image under 120 px previews larger, as sharp pixels.

**Alternatives considered:**
- For OKLCH, one line without the `oklch(` wrapper. It fits on a desktop but not in three phone columns.
- A CSS `auto-fill` grid. It would leave empty cells after 6 colours on a desktop.
- A rule round the whole swatch strip. It outlined the empty cells of a short last row.

**Why:** Mateus asked to fix all of them ("fix all") after the second critique. The duplicate swatch was the one blocking issue: a flat graphic showed #c0392b twice.

**Affects:** `src/color.js` (an exact-duplicate guard; palettes without duplicates are unchanged), `src/app.js`, `src/styles.css`, and 4 new tests (35 now). The sticky row names came from a local rule at first. Since DOS 1.3.0 they come from DOS (see the next entry).

The swatches' L/C/H lines replace the one-line OKLCH from the 2026-12-12 critique fixes. The picker's weight change keeps "The page opens on the picker alone".

**Status:** Done and live (deployed 2026-12-14 on Mateus's go-ahead, version da375457).

## Earlier decisions

*Still in force. The reasons are in `archive/decision-log.md`: read the entry there before deciding the same thing again.*

- 2026-12-13 — DOS 1.2.1, and which parts swap for DOS ones
- 2026-12-13 — The repo goes public, with a link preview and a current README
- 2026-12-13 — Status colours checked with colour blindness; warning's main step moves to 300
- 2026-12-13 — Accessibility pass on the page itself
- 2026-12-13 — A smaller mark in the iPhone home-screen icon
- 2026-12-13 — Status ramps tuned to the photo, without losing their job
- 2026-12-13 — Thirty sample photos, a random six per visit
- 2026-12-13 — Theme follows the device; a footer with credit and licence
- 2026-12-13 — Samples go once a photo of your own is added
- 2026-12-13 — A loading bar while a photo is read
- 2026-12-13 — The empty state is a centred DOS panel that explains the app
- 2026-12-13 — The page opens on the picker alone
- 2026-12-13 — Going online: public, on Cloudflare, repo stays private
- 2026-12-13 — Rules between the collapsibles
- 2026-12-13 — Fewer labels on the page
- 2026-12-13 — Each ramp step has one text colour, and passes AA with it
- 2026-12-13 — Sample photos, and the page opens on one (opening part superseded)
- 2026-12-13 — The mark: a picture above its swatches
- 2026-12-12 — Export imported into Figma variables
- 2026-12-12 — Preview link as a private Claude artifact
- 2026-12-12 — Swatches first, the rest on request
- 2026-12-12 — The DOS design system, copied into the repo
- 2026-12-12 — Style Dictionary as a test-only check
- 2026-12-12 — Token names
- 2026-12-12 — Export format: DTCG 2025.10 colour objects, plus CSS
- 2026-12-12 — Slice 2 passes as built
- 2026-12-12 — A plain static page, no build step
- 2026-12-12 — Export as DTCG JSON plus CSS
- 2026-12-12 — WCAG 2.2 for contrast
- 2026-12-12 — Graphic mode: OKpalette's goal, our own method
- 2026-12-12 — First slice: Graphic mode and contrast, UI mode second
- 2026-12-12 — Two layers keep the photo on the device
- 2026-12-12 — Graphic mode extraction: grouping, then distinct picks
- 2026-12-12 — Slice 1 passes: Graphic mode method kept
- 2026-12-12 — UI mode ramps: shape and key colours
