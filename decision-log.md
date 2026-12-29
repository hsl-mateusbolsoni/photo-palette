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

## 2026-12-13 — DOS 1.2.1, and which parts swap for DOS ones

**Decision:** Copy DOS 1.2.1 into `vendor/dos/` (with `VERSION`, `icons.svg` and its licence). Swap in DOS parts where they keep the behaviour: `dos-hidden`, the focus tokens, `data-theme="auto"`, `dos-accordion` for Check contrast and Make UI ramps, `dos-notice` for errors, and `dos-stepper` in a `dos-field` for the colour count. Keep the drop row, start panel, swatches, ramp table, contrast badges and sample picker local.
**Alternatives:** 1.2.0, as Coach's brief named; 1.2.1 was released meanwhile with fixes from the other projects' upgrades. Loading DOS's `components.js` for the stepper; `app.js` steps it in a few lines instead. `dos-colours` and `dos-colour-matrix` for the swatches and ramps.
**Why:** Each swap was checked by pixel diff of 12 screens in both themes at 1280 and 375 px. The parts kept local do something the DOS part doesn't: DOS colour tiles and the matrix forbid text on the colour, but here the hex and the B/W contrast badge on the colour are the content. `dos-thumbs` is a radio group with captions, while a sample loads the moment it's pressed. `dos-upload` lists files, while a photo is read at once and can be dropped anywhere. `dos-empty` is one sentence and one action, while the start panel explains the tool and opens out into the picker. `dos-badge` is a count. The two visible changes from the copy itself, panel titles in caps and a darker border on button hover, are DOS's own rules.
**Affects:** `index.html`, `src/styles.css`, `src/app.js`, the site build and the network test (`icons.svg`). Fixed on the way: hidden text in ramp cells had made the page scroll sideways on phones.
**Status:** Done and live (deployed 2026-12-13 on Mateus's go-ahead).

## 2026-12-13 — The repo goes public, with a link preview and a current README

**Decision:** Make `hsl-mateusbolsoni/photo-palette` public and link it from the footer ("on GitHub under the MIT licence"). Add a 1200×630 link preview card (`og.png`, from `brand/make-card.mjs`, `npm run card`) with Open Graph and Twitter tags and a page description. The README now describes the tool as it is.
**Alternatives:** Keep the repo private (the footer offered copying but there was nothing to copy beyond the served files).
**Why:** Mateus asked to resolve everything that was missing, including the public repo. Before going public, the whole history was scanned: no keys, tokens, personal emails or local paths, and every commit uses the GitHub noreply address. Making it public is reversible in settings, but anything copied while public stays copied.
**Affects:** `index.html` (meta tags, footer), `og.png`, `brand/make-card.mjs`, `README.md`, the site build.
**Status:** Done and live.

## 2026-12-13 — Status colours checked with colour blindness; warning's main step moves to 300

**Decision:** Warning's main step moves from 400 to 300 (reverses that part of "Status ramps tuned to the photo"). A test now simulates protanopia, deuteranopia and tritanopia (Machado et al. 2009, full severity) for photos of every hue and strength, and fails if any two main status colours come closer than 0.05 in OKLab.
**Why:** Simulated on all 30 samples, warning (400) and success (500) on the sunset photo were almost identical with protanopia (0.024). At 300 the closest pair anywhere is 0.065 (danger and success, deuteranopia), still clearly apart.
**Affects:** `src/ramps.js` (`STATUS`), `tests/ramps.test.js` (31 tests).
**Status:** Done and live.

## 2026-12-13 — Accessibility pass on the page itself

**Decision:** Fixes from a WCAG 2.2 pass, checked in the browser with the keyboard:
- The photo picker's accessible name was only "or drop one anywhere" (the button text was hidden from screen readers); it now reads "Choose a photo or drop one anywhere" (SC 4.1.2).
- A chosen sample hid its keyboard focus (the pressed border overrode it); focus now uses the DOS outline outside the border (SC 2.4.7).
- Copying a swatch changed only visible text under an aria-label, so screen readers heard nothing; a hidden status line now says "Copied #hex" (SC 4.1.3).
- Ramp cells read "B 19.2"; screen readers now hear "black text 19.2 to 1" and whether it's the photo's colour or the main step. The "Aa" samples in the contrast grid are hidden from them (SC 1.1.1).
- The result has a heading ("Your palette", for screen readers) (SC 2.4.6); the photographer link says it opens a new tab.
- Loading no longer waits for a paint that a background tab never does, so a palette finishes while the tab is hidden.
**Checked:** keyboard order (picker, samples, swatches, buttons, disclosures, footer links), focus visible everywhere, muted text 6.7:1 (dark) and 6.4:1 (light), targets at least 24px, no animation.
**Not checked by me:** a real screen reader (VoiceOver), and reflow at exactly 320px (375px is checked). Mateus reported his checks passed (2026-12-13).
**Status:** Done and live.


## 2026-12-13 — A smaller mark in the iPhone home-screen icon

**Decision:** The 180px home-screen icon (`apple-touch-icon.png`) draws the 16-pixel mark at 8x (128px, about 71% of the icon) on a 26px black margin, instead of 11x (176px) edge to edge. The browser favicons stay full size.
**Alternatives:** 9x (144px, 80%), still close to the corners; 7x (112px), small beside other home-screen icons. Non-whole scales would blur the pixels.
**Why:** iOS rounds the icon's corners, and Apple's icon grid keeps the artwork inside them. At 11x the frame's corners were cut off. At 8x the whole mark sits clear of the curve and stays crisp. Seen against an iOS-style rounded mask at full and home-screen size.
**Affects:** `brand/make-mark.mjs`, `apple-touch-icon.png`.
**Status:** Done and live (fourth deploy, 2026-12-13, version 121f20e4).


## 2026-12-13 — Status ramps tuned to the photo, without losing their job

**Decision:** UI ramps now end with a Status group: danger, warning, success and info, each 50–950 with every step passing AA like the others. Each keeps to the hue range people read as that status (danger 15–33°, warning 65–90°, success 130–165°, info 225–265° in OKLCH). A photo colour within 45° pulls the hue halfway towards it, and the photo's overall vividness sets their strength between 0.13 and 0.19 chroma. Each has a main step, outlined dashed: danger 600 (white text), warning 400, success 500 (black text), info 600. Exported with the other ramps (`--color-danger-600`).
**Alternatives:** Fixed status colours (the same for every photo, so they don't belong to the palette). Taking status hues straight from the photo (a teal photo would give a teal "danger").
**Why:** Mateus: status colours are there to be accessible, so the photo influences them but they mustn't lose their job. Checked on all 30 samples: the first ranges let danger drift to rust orange (40°) and warning to orange (60°) on warm photos, so both were narrowed. Danger and success differ in lightness and text colour at their main steps, so they can be told apart without telling red from green.
**Affects:** `src/ramps.js` (`STATUS`, `statusKeys`), the ramps table, the export, 4 new tests (30 now).
**Status:** Done and live (third deploy, 2026-12-13, version d77c60b3).


## 2026-12-13 — Thirty sample photos, a random six per visit

**Decision:** Save 30 free Unsplash photos with the site, none with people in them, and offer a random 6 on each visit. The list, alt text and credits live in `src/samples.js`; `samples/CREDITS.md` lists them all. The market and neon-street photos went because they have people in them; four of the first six stayed.
**Alternatives:** The live Unsplash API through a Worker (fresh photos every time, but it needs a key, sends every visitor's browser to Unsplash, breaks the "sends nothing" rule, and has rate limits). Keeping the six (no variety).
**Why:** It feels fresh without a server or a key, and the page still only loads its own files. Each photo was checked as free (not Unsplash+) on its Unsplash page and looked at full size for people. The site grows to about 7 MB, but a visit only loads six 240px thumbnails until a photo is chosen.
**Affects:** `src/samples.js`, `src/app.js` (builds the buttons), `index.html`, `samples/`, the site build and the tests (26 now).
**Status:** Done and live (third deploy, 2026-12-13, version d77c60b3).


## 2026-12-13 — Theme follows the device; a footer with credit and licence

**Decision:** The Mono/Paper buttons are gone. The page uses DOS Mono (dark) by default and DOS Paper (light) when the device asks for light (`prefers-color-scheme`). This is set in CSS, not a script, so there's no flash of the wrong theme. A DOS foot bar ends every page:
- "Made by Mateus Bolsoni", linking to bolsoni.work.
- "Free to use. The code is MIT-licensed: copy it, change it, build on it", linking to the licence, which the build copies as `LICENSE.txt`.
- "Sample photos are under the Unsplash License", linking to it.

The page is a column, so the footer sits at the bottom of the screen even in the empty state.

**Alternatives considered:**
- Keeping a manual switch beside the device setting: one more control for little gain.
- A footer link to the source code: the repo stays private, so the link points to the licence. The page's own files are the code anyone can copy.

**Why:** Mateus asked for both. The licence line says plainly that the tool is free to use and copy, and that the photos have their own terms.

**Affects:** Supersedes the Mono/Paper switch from the DOS decision. Judging colours on both backgrounds now needs the device setting changed. `dist/` gains `LICENSE.txt`.

**Status:** Done and live (third deploy, 2026-12-13, version d77c60b3).

## 2026-12-13 — Samples go once a photo of your own is added

**Decision:** When someone adds their own photo (chosen or dropped) and it reads correctly, the sample row and its "Or try one:" label are hidden for the rest of the visit. Picking a sample keeps the row, so people can still compare samples. A file that isn't an image leaves the samples in place.

**Alternatives considered:**
- Hiding the samples after any choice: that would stop people trying a second sample.
- Remembering it across visits: it would hide the samples from someone coming back to try again.

**Why:** Mateus asked for the placeholder photos to go once a picture is added. They are there to try the tool, not to sit beside real work.

**Affects:** The no-network test checks that the samples are hidden after a photo is added.

**Status:** Active

## 2026-12-13 — A loading bar while a photo is read

**Decision:** While a photo loads, a DOS progress bar (`.dos-progress`) appears under the samples with its stage: "Loading the photo 1/2", then "Finding its colours 2/2". It only appears if the wait passes 150 ms, so a cached photo doesn't flash it. The bar moves by stage, not by a made-up percentage. The page is marked `aria-busy` while loading, and the stage line is a status region, so screen readers hear it. Between the stages the page waits one paint before the colour maths runs, so the second stage can show.

**Alternatives considered:**
- A spinner or blinking cursor: says nothing about where it is.
- A fake smooth percentage.
- Moving the colour maths to a Web Worker so the page never pauses: worth it only if big photos stall; it runs on a 256px copy.

**Why:** Mateus asked for loading feedback when choosing a picture. Everything runs in the visitor's browser: the photo is decoded there, drawn to a 256px canvas, and k-means in `src/color.js` finds the colours. No server is involved.

**Affects:** The no-network test delays one sample by 800 ms. It checks that the bar shows "Loading the photo 1/2" and hides once the palette is ready.

**Status:** Active

## 2026-12-13 — The empty state is a centred DOS panel that explains the app

**Decision:** Before a photo is chosen, the page is one DOS panel (`.dos-panel`, titled "New palette"), centred on the screen. It holds:
- One sentence: "Turn a photo into colours you can design with."
- A DOS facts list of what you get: colours (hex and OKLCH), contrast, 50–950 ramps, export as tokens or CSS.
- "Choose a photo", the drop hint and the six samples.
- The privacy line in the panel foot: "Your photo stays on your device. Nothing is uploaded."

Once a photo is chosen, the panel's frame, title and explanation go, leaving the picker and the privacy line above the results. The panel is as wide as the six thumbnails; on a phone the thumbnails scroll sideways.

**Alternatives considered:**
- A longer paragraph: harder to scan than the facts list.
- A separate hero heading above the panel: the bar already names the app.
- Keeping the explanation after a photo is chosen: it would push the results down for someone already using the tool.

**Why:** Mateus asked for the empty state to use the DOS components, centred, with more explanation of what the app does.

**Affects:** Builds on "The page opens on the picker alone". The privacy line moved from the top of the page into the panel foot.

**Status:** Active

## 2026-12-13 — The page opens on the picker alone

**Decision:** Nothing but the picker shows until a photo is chosen. That's "Choose a photo", "or drop one anywhere", then "Or try one:" with the six sample thumbnails, all in a frame drawn with the DOS line colour. Picking a sample or a photo shows the photo, swatches and sections, and the frame goes. The picker stays above them so another photo can be chosen. Full-size samples load only when picked; the thumbnails are all the page fetches on arrival.

**Alternatives considered:**
- Keep opening on the first sample: it showed everything at once, which Mateus didn't want.
- No label over the thumbnails: on an otherwise empty page they could read as decoration, so the short "Or try one:" came back.

**Why:** Mateus asked for progressive disclosure: an empty state to choose from, swatches only after a choice. Starting empty also saves loading a 200 KB photo nobody asked for.

**Affects:** Supersedes "the page opens on one" in the sample photos entry. The no-network test now checks that the page opens without swatches or a full-size photo, then picks a sample.

**Status:** Active

## 2026-12-13 — Going online: public, on Cloudflare, repo stays private

**Decision:** The site goes public on Cloudflare at its free address. The GitHub repo stays private. The cf CLI uploads it as an assets-only Worker, so the address is `photo-palette.<account subdomain>.workers.dev` rather than `pages.dev`; it's the same free static hosting. `npm run site` copies only the 28 files the page needs into `dist/`, adds a `_headers` file and runs the no-network browser test against that folder. `npm run deploy` does that, then `cf deploy ./dist`. Updates ride on the end-of-session push: run `npm run deploy` after pushing. The `_headers` file:
- makes browsers revalidate the page and its scripts on every visit;
- repeats the CSP as a header, adding `frame-ancestors 'none'`;
- turns off the referrer and camera, microphone and location access.

**Alternatives considered:**
- Only Mateus can open it, behind Cloudflare Access.
- Staying on the Claude preview.
- GitHub Pages, which needs a paid plan for a private repo.
- A custom domain, which can be added later.
- Making the repo public.

**Why:** Mateus chose all four recommended options. Nothing personal is in the site:
- The files and the git history were checked: no keys or personal documents; the only emails are noreply and commit addresses.
- Photos never leave the visitor's device.
- The licences allow it: Unsplash for the samples, MIT for DOS, OFL for Hashdot.

**Affects:** The no-network test can now run against `dist/` (`SITE_ROOT=dist`). The cache headers fix the stale-script problem found while testing the ramps. To take the site offline, delete the `photo-palette` Worker in the Cloudflare dashboard. Deployed 2026-12-13 to https://photo-palette.mateusbolsoni.workers.dev. The global cf (v0.15) couldn't upload a folder and updating it needs admin rights, so `npm run deploy` runs cf 1.1.0 through npx. Second deploy, with Mateus's go-ahead, the same day (version 821933f2): only the 3 changed files were uploaded, and the live page matched the build, which confirms updates arrive.

**Status:** Active

## 2026-12-13 — Rules between the collapsibles

**Decision:** A DOS rule (`--dos-line`, one line-width) runs above each collapsible. That puts one between the swatches and Check contrast, and one between Check contrast and Make UI ramps. It's drawn as a background, the way DOS draws its table rules, so it adds no height and the text stays on the character grid.

**Alternatives considered:** `<hr>` elements, which add height and sit off the grid; a rule below the last section too (not asked for, and the page ends there).

**Why:** Mateus asked for dividers so the sections read as separate.

**Affects:** Only `src/styles.css`. Mateus approved the dividers and the label cleanup ("Great", 2026-12-13).

**Status:** Active

## 2026-12-13 — Fewer labels on the page

**Decision:** Mateus asked to clean up the page and remove the labels it doesn't need.
- **Intro:** cut to "Your photo stays on your device." The privacy promise is the one thing a visitor can't see for themselves.
- **Drop hint:** "or drop one anywhere".
- **Removed:** "Or try one of these:" (now an aria-label on the sample row), "Click a colour to copy its hex" (now a "Copy hex" tooltip on each swatch), the "3–10" range note (the field still clamps), and the "What's in the files" section.
- **Swatch share:** "16%" instead of "16% of photo".
- **Captions:** the contrast and ramp captions are one line each.
- **Kept:** the swatches' OKLCH line and the photo credit.

**Alternatives considered:** Dropping the privacy line too, or the contrast legend. Both kept: without the legend, "AA Large" means nothing to someone new to WCAG.

**Why:** Mateus approved the samples and ramps and asked for a cleaner page. Each label that went is either self-evident from the control or moved into a tooltip or the screen-reader name.

**Affects:** Replaces the critique fix that showed the count range ("3–10") on the page. Token names are no longer listed on the page, only in the exported files.

**Status:** Active

## 2026-12-13 — Each ramp step has one text colour, and passes AA with it

**Decision:** Each step is made for one text colour: black on 50–500, white on 600–950. The table shows each step in that colour with its ratio ("B 7.8", "W 5.3"); the second ratio and the × marks are gone. Every step passes AA (4.5:1) with its text colour. If a step misses, it moves to the nearest lightness that passes, keeping its hue. A moved key step loses its outline, since it is no longer the photo's exact colour. Each exported token's description now says which text it passes with ("AA with white text").

**Alternatives considered:**
- A "Fix contrast" toggle, as Mateus first suggested. Checked first: on all six samples every step already passed with its text colour, so a toggle would change nothing visible.
- Making text steps (600–950) also pass on the tinted 50 and 100 backgrounds. Stricter, but it moves the dark steps for a rarer case.

**Why:** The × marks were on the ink nobody would use with that step, so the ramps looked broken when they weren't. Mateus chose clearer labels over the toggle. The fixed lightness per step already does almost all of the work: across 5,280 test steps (24 hues × 4 chromas × 5 lightnesses), one had to move.

**Affects:** A new test sweeps hues, chromas and lightnesses and checks every step against its text colour and the step order. Replaces the "× instead of strikethrough" rule from the critique fixes for ramps; the contrast grid is unchanged.

**Status:** Active

## 2026-12-13 — Sample photos, and the page opens on one (opening part superseded)

**Decision:** The page opens with a palette already showing, from one of six sample photos: pastel houses, a market, a neon street, an autumn forest, a beach from above and desert dunes. They were picked so their palettes differ (soft, busy, dark, warm, cool, near-monochrome). A row of thumbnails under "Choose a photo" swaps between them, and the chosen one is outlined. Under the photo a line credits the photographer, with a link to the photo on Unsplash; it hides for your own photo. The photos are saved in `samples/` at 1200px wide, with 240×160 thumbnails, 1.3 MB in all. Credits are in `samples/CREDITS.md`. On a phone the thumbnails become one row that scrolls sideways.

**Alternatives considered:**
- Loading them from Unsplash's servers: that would break "the page sends nothing anywhere" and the CSP, so they're saved with the page.
- An empty page with only a picker: Mateus asked for something to play with on arrival.

**Why:** Mateus said the empty first view gave people nothing to try. Licence: all six are "Free to use under the Unsplash License", checked on each photo's page, and none is Unsplash+. The licence allows using them in an app without asking, and credit is appreciated, not required; we credit anyway.

**Affects:** The no-network test now also checks that the page opens on a sample, that the credit shows, and that clicking another sample changes the palette. A newer choice wins over one still loading, so picking a file while a sample decodes can't show an error or the wrong photo.

**Status:** Active

## 2026-12-13 — The mark: a picture above its swatches

**Decision:** The logo and favicon are one 16×16 pixel mark on a black tile, in DOS greys. It shows a framed picture (a hill and a sun), with three swatches below it: dark grey, mid grey and white. In the header it sits at 24px, one DOS line, before "Photo Palette" in Hashdot Bold. `brand/make-mark.mjs` is the source and writes `favicon.svg`, `favicon-32.png` (2×) and `apple-touch-icon.png` (11× on a 2px margin); run it with `npm run mark`. Only whole-pixel scales are used, so the pixels stay sharp.

**Alternatives considered:**
- A, a grey ramp. The cleanest, but it says "palette", not "photo".
- C, a sampled pixel. It turned to a blob at 16px and vanished on dark tab bars.
- B with live colours, where the favicon swatches turn into the loaded photo's colours. Recommended, but Mateus chose plain B; it can be added later without changing the mark.

**Why:** Mateus picked B. It reads clearest in the header and still holds at 16px. It keeps the page black and white, so the photo's colours stay the only colour.

**Affects:** The no-network test allows the three icon files. Comparison image: `private/logo/compare.png` (not in git). In the Mono header the black tile merges into the black bar, so only the white parts show. Mateus saw it in place on the preview link and approved it ("Great", 2026-12-13).

**Status:** Active

## 2026-12-12 — Critique fixes: drop anywhere, named exports, visible OKLCH, half grid

**Decision:** All eight items from `reviews/2026-12-12-design-critique.md` are acted on:
- The whole window takes a dropped photo, with an outline round the page while a file is held. A near miss used to open the image in place of the page.
- The export buttons say what they export ("Copy palette CSS", "Download ramp tokens").
- Each swatch shows its OKLCH value and its share of the photo under the hex, not only in a tooltip.
- The contrast grid shows each pair once, as the lower triangle. The caption says swapping them gives the same ratio.
- The colour count shows "3–10" and snaps to the count used once the field is left.
- Ramp ratios that miss AA end in "×" instead of being struck through.
- On a touch screen, the "drop" hint is hidden.
- Swatches stay equal widths: with the share now written on each one, proportional widths add little.

**Alternatives considered:**
- For the grid, keeping the full 6×6 so one background's column can be scanned. Rejected: it shows every result twice.
- For ramp misses, greying them out. Rejected: it lowers the contrast of the number being read.

**Why:** Mateus asked to fix all of them after reading the critique.

**Affects:** The browser test now drops a photo on the bottom disclosure and checks it loads without leaving the page; it fails if the drop listens only on the choose row. It also checks the count snaps from 20 to 10, and that the grid has 6 cells for 4 colours. The preview artifact is republished, and Mateus approved the fixes there.

**Status:** Active; its "3–10" range note and ramp "×" marks were replaced on 2026-12-13 (Fewer labels; Each ramp step has one text colour).

## 2026-12-12 — Export imported into Figma variables

**Decision:** The opera-house exports (6 palette colours, 44 ramp steps) were brought into a new Figma file, "Photo Palette — token import" (Mateus's Personal team, drafts): https://www.figma.com/design/bjxmSsKmO7az9KRHlshb1O. That makes one collection, "Photo Palette", with one mode. Token paths become Figma groups (`color/primary/500`). Values come from the DTCG sRGB components, `$description` becomes the variable description, and WEB code syntax is `var(--color-primary-500)`. Scopes are fills and strokes.

**Alternatives considered:** Figma's own "Import variables" from the JSON file, which only Mateus can run in the Figma app.

**Why:** He asked for the import to be done for him. All 50 values read back from Figma match the file's hex exactly.

**Affects:** This went through the Plugin API, not Figma's built-in JSON import, so it proves the values and names map cleanly but not that Figma's importer reads the file. Mateus looked at them in Figma and said the names work, which closes slice 3.

**Status:** Active

## 2026-12-12 — Preview link as a private Claude artifact

**Decision:** Mateus asked for a link to try the page. It's published as a private artifact (only he can open it): https://claude.ai/artifact/KRsRokiJD2hqfCce6a5qnG. Not a public deploy.

**Alternatives considered:** A public host (Cloudflare Pages); a local server only.

**Why:** He asked for a link to look at, not a launch. A private artifact needs no hosting decision and can be replaced later.

**Affects:** Mateus confirmed it loads and works (2026-12-12). Download buttons don’t work there (the viewer blocks downloads); Copy does. Republish after changes. A public deploy still needs his go-ahead (`go-live`).

**Status:** Active

## 2026-12-12 — Swatches first, the rest on request

**Decision:** The page no longer asks for a mode. A photo gives simple swatches (colour and hex; click copies the hex) with Copy CSS and Download tokens under them. Three closed sections open on request: Check contrast, Make UI ramps (built only when opened, with its own Copy and Download), and What's in the files. OKLCH and share moved to each swatch's tooltip; the code previews are gone.

**Alternatives considered:** Keeping the Graphic/UI switch; one combined export with palette and ramps together.

**Why:** Mateus asked for the complexity to be disclosed step by step. Most visits want the colours; the mode switch made you choose before seeing anything. Each section exporting itself keeps it clear what a file holds.

**Affects:** Mateus approved it, DOS look included (2026-12-12). Replaces the "two modes" layout; the two outputs (palette, ramps) and their token names stay. Uses DOS's disclosure component. The browser test checks that contrast and ramps aren't built until opened.

**Status:** Active

## 2026-12-12 — The DOS design system, copied into the repo

**Decision:** The page uses ds-generator's DOS build. `tokens.css`, `components.css` and the Hashdot fonts are copied into `vendor/dos/`, with the source commit in `vendor/dos/README.md`. The page uses its bar, tabs, buttons and panels. `src/styles.css` holds only layout and uses only DOS tokens. A Mono/Paper switch lets the colours be judged on a dark and a light page.

**Alternatives considered:** Linking to ds-generator's files by path (breaks once the page is hosted alone); a git submodule (more setup for three files).

**Why:** A static page served from one place has to carry its own files, and the CSP only allows the page's own origin. Copying keeps the page working with no build step. The photo's colours stay the only colour on the page, which suits a colour tool.

**Affects:** Updating the theme means rebuilding in ds-generator and copying the files again. The no-network test lists the copied files as the page's own. Swatches and contrast tables keep their own layout, since no DOS component shows colour. The drop area isn't a dashed box, because a dashed line means disabled in DOS.

**Status:** Active

## 2026-12-12 — Style Dictionary as a test-only check

**Decision:** Style Dictionary 5.8 (Apache-2.0) is a dev dependency. A test builds both exports through it and requires the same CSS variables as ours, with no warnings. Mateus approved adding it.

**Alternatives considered:** Checking only against the spec's shape.

**Why:** "Loads in other tools" needs a real tool. Style Dictionary 5 is built on DTCG 2025.10 and is what most token pipelines use.

**Affects:** `npm audit` reports 4 moderate issues in its file-matching dependencies (minimatch/glob). They only matter to the test run, never to the page, so they're accepted. It doesn't catch every spec mistake (it ignored a malformed `$extensions`), so the shape test stays.

**Status:** Active

## 2026-12-12 — Token names

**Decision:** Graphic mode: `color.palette.1` … `color.palette.N`, dark to light, as shown on the page. (First written as "light to dark" by mistake; corrected the same day.) UI mode: `color.<ramp>.<step>`, for example `color.primary.500` and `color.neutral.50`. CSS joins the path with dashes: `--color-primary-500`.

**Alternatives considered:** Graphic colours named by hue ("blue", "red"); named by share ("dominant"); role names (background, text) in UI mode.

**Why:** Graphic colours have no roles, and hue names collide (two reds on the anthurium). Lightness order is what the page shows and is stable for a given photo. UI ramp names and 50–950 steps match the usual convention (Tailwind, Radix), so they drop into existing systems; roles belong in the design system that uses them, not here.

**Affects:** Renaming later breaks anyone using the exported files.

**Status:** Active

## 2026-12-12 — Export format: DTCG 2025.10 colour objects, plus CSS

**Decision:** The JSON follows the first stable DTCG spec (2025.10): each colour is `{ "colorSpace": "srgb", "components": [r, g, b] (0–1), "hex": "#rrggbb" }`, with `$type: "color"` on every token and the OKLCH value in `$description`. CSS is `:root` custom properties with the hex value. Both are built from one token list, and a test checks they match one for one.

**Alternatives considered:** Hex strings as `$value` (older drafts, still read by some tools); exporting in OKLCH colour space.

**Why:** 2025.10 is the stable format and Style Dictionary 5 uses it as its base. sRGB with a hex fallback is what every tool can show; OKLCH would need gamut mapping in tools that don't support it, and our colours are all in sRGB anyway.

**Affects:** A tool that only reads hex-string values won't read this file. If Mateus's tool turns out to be one, add a "legacy hex" option rather than switch.

**Status:** Active

## 2026-12-12 — Slice 2 passes as built

**Decision:** Mateus looked at the UI ramps for his five photos and approved them ("they look honest"). The ramps stay as built, including the cliff's blue-tinted neutral and the dusk photo's dark olive ramp.

**Alternatives considered:** Tinting the neutral from something other than the largest colour; dropping low-chroma accent ramps.

**Why:** Both followed from the photo, which is what the ramps are meant to show. Neither got in the way.

**Affects:** Slice 3 (export) starts.

**Status:** Active

## 2026-12-12 — A plain static page, no build step

**Decision:** One static HTML page with plain JavaScript modules and no framework or build. Tests run on the pure colour functions, and a headless browser checks that nothing is sent over the network.

**Alternatives considered:** Vite with TypeScript; a framework.

**Why:** It's the plainest thing that works. It runs from any static host, it's easy to restyle when the ds-generator theme arrives, and with no server, the photo staying on the device is easy to show.

**Affects:** Slice 1. A test tool may come in as a dev dependency, with its licence checked.

**Status:** Active

## 2026-12-12 — Export as DTCG JSON plus CSS

**Decision:** Tokens export as W3C Design Tokens (DTCG) JSON and as CSS custom properties.

**Alternatives considered:** CSS only; waiting for ds-generator's format.

**Why:** Tokens Studio, Style Dictionary and Figma variable importers read DTCG. CSS can be pasted straight into code. ds-generator can read DTCG too.

**Affects:** Slice 3. Check this against ds-generator's format once that's decided.

**Status:** Active

## 2026-12-12 — WCAG 2.2 for contrast

**Decision:** Contrast uses WCAG 2.2 ratios: AA is 4.5:1 for body text and 3:1 for large text and UI parts. AAA is shown as well.

**Alternatives considered:** APCA (WCAG 3 draft); both together.

**Why:** It's what audits and clients ask for, and it's easy to explain. APCA is still a draft.

**Affects:** The contrast tests use known WCAG pairs. APCA could be added later as extra information.

**Status:** Active

## 2026-12-12 — Graphic mode: OKpalette's goal, our own method

**Decision:** Graphic mode aims for what OKpalette does well, distinct colours that feel like the photo, found in OKLab. It is written from scratch without reading OKpalette's code.

**Alternatives considered:** Studying OKpalette's source after a licence check.

**Why:** It keeps the project clearly its own. A quick GitHub search found no repository for it under David Aerne's name, so its licence isn't known. What sets this tool apart is the contrast check, the UI mode and the export, not the extraction.

**Affects:** Extraction quality depends on our own work. Any library used still needs its licence checked and listed in the README.

**Status:** Active

## 2026-12-12 — Two modes: Graphic and UI

**Decision:** The user picks a mode. Graphic gives a few distinct colours that feel like the photo. UI turns the photo's key colours into OKLCH tonal ramps.

**Alternatives considered:** One role-based palette (background, surface, text, accent); flat swatches; ramps only.

**Why:** Mateus's call. A graphic designer and a UI designer need different output from the same photo, and one palette shape would serve one of them badly.

**Affects:** Contrast checking differs by mode: a grid of every pair in Graphic, ramp steps in UI. Token names differ too (settled in slice 3).

**Status:** Partly superseded by "Swatches first, the rest on request": both outputs remain, but there is no mode switch.

## 2026-12-12 — First slice: Graphic mode and contrast, UI mode second

**Decision:** Slice 1 is the key colours from the photo, the Graphic mode palette and the WCAG check on its pairs, tried on five of Mateus's photos. UI mode (OKLCH ramps) is slice 2 and export is slice 3.

**Alternatives considered:** Graphic and UI modes with no contrast check; both modes plus contrast in one slice.

**Why:** Both modes start from the same key colours, so those are the riskiest part. If they don't feel like the photo, the ramps built from them are wrong too. Mateus wanted contrast in the first slice, and dropping UI mode from it keeps it small.

**Affects:** Nothing about ramps or token names is built until slice 1 passes its by-eye check.

**Status:** Active

## 2026-12-12 — Two layers keep the photo on the device

**Decision:** The page's Content-Security-Policy forbids network requests (`connect-src 'none'`, `form-action 'none'`). A headless Chrome test also loads the page, makes a palette and fails on any request beyond the page's own files. Tests use a generated image, not a personal photo.

**Alternatives considered:** The test alone; a code search for `fetch`.

**Why:** The policy blocks a request even if code that sends one is added by mistake, and the test catches it if the policy is ever removed. Both were broken on purpose to confirm: with the policy in place a planted upload never left the page, and with it removed the test failed on `/upload`. A generated image keeps personal photos out of git.

**Affects:** Any future feature that needs the network (none is planned) would have to change the policy on purpose. playwright-core (Apache-2.0) is a dev dependency only.

**Status:** Active

## 2026-12-12 — Graphic mode extraction: grouping, then distinct picks

**Decision:** Graphic mode groups the photo's pixels with k-means in OKLab (32 groups, seeded so the same photo always gives the same result). Vivid pixels (chroma ≥ 0.12) are grouped again on their own so small accents get a chance. The palette is then picked one at a time: the largest group first, then whichever group best combines coverage, vividness and difference from the picks so far. Hue and chroma differences count twice as much as lightness, both when grouping and when picking.

**Alternatives considered:** The most common colours (median cut); plain OKLab k-means without weighting.

**Why:** On Mateus's photos, plain OKLab merged the cliff's shadowed foliage into the browns, picked two near-identical blues, and missed the opera house's red cubes. Weighting hue fixed the merging, and the accent pass found the red cubes, the green umbrellas and the dusk's orange horizon. The cliff's foliage is still missing: its pixels are a grey olive (around #6d6046), which reads as green only next to the rest of the photo.

**Affects:** UI mode ramps will start from these key colours. Tuning waits for Mateus's ratings.

**Status:** Active

## 2026-12-12 — Slice 1 passes: Graphic mode method kept

**Decision:** Slice 1 is done. Mateus judged the five palettes "pretty nice", and the extraction method stays as it is.

**Alternatives considered:** Compared on the same five photos (`private/compare.html`): plain OKLab k-means with 6 groups, the approach okolors and Elixir's Image.Palette describe; and the 6 most common colours, the Color Thief style. Also checked against how Material Color Utilities (quantize, then score for chroma, proportion and hue variety) and Vibrant/Android Palette (swatches by saturation and lightness targets) describe their approach.

**Why:** Plain k-means matches the photo's pixels most closely on average. That is what it optimises, but it gives muddy palettes: four dark greys for the opera house, and no vivid orange for the dusk. The most-common approach repeats one colour (five blues for the cliff, five darks for the dusk). Ours keeps the most distinct colours in four of five photos and is the only one to find the accents: the red cubes and green umbrellas, the lime and the dusk orange. The cost is a slightly looser overall fit, which suits a palette. Its weak spot is the anthurium's two near-identical reds. A rule penalising picks closer than 0.1 was tried and didn't fix it, so it wasn't added.

**Affects:** UI mode ramps build on these key colours.

**Status:** Active

## 2026-12-12 — UI mode ramps: shape and key colours

**Decision:** UI mode builds a neutral ramp and up to three hued ramps (primary, accent-1, accent-2), each with steps 50, 100–900 and 950. Every ramp uses the same OKLCH lightness per step (0.97 down to 0.22), so a pair like 100 on 800 gives similar contrast in any ramp. Each step keeps the key's hue and the same share of the chroma sRGB allows at that lightness. That is capped at the key's chroma and tapered to 35% at the far ends, so 50 is a pale tint and 950 a deep shade. The step closest to the key's lightness is the photo's exact colour, outlined on the page. Keys come from an 8-colour Graphic extraction: the neutral takes the hue of the largest colour at chroma 0.012. Hued keys need chroma ≥ 0.04 and at least 45° of hue between them, the most prominent first. A dull colour near the neutral's hue is skipped, since the neutral already covers it.

**Alternatives considered:** Lightness spaced from each key's own lightness (contrast would then differ between ramps); a fixed chroma per step (vivid colours clip and pale ones go grey); placing the key without its exact value (the photo's colour would be lost); 10 steps without 950.

**Why:** Equal lightness per step makes the contrast of step pairs predictable across ramps, which is what makes ramps usable in an interface. 50–950 is the scale designers already know from Tailwind and others. The taper stopped vivid hues, like the drink's lime, from turning into neon tints at 50. Skipping dull near-neutral keys let the opera house's red cubes get a ramp instead of a second olive.

**Affects:** Slice 3 token names (`neutral-50` … `accent-2-950` is the obvious shape). Contrast is shown per step against white and black text. Pairs within a ramp are predictable from the fixed lightness.

**Status:** Active
