# Photo Palette on Cambric 0.12.1: what people do, and what does it now

2026-12-20. Written before any code changes, for the move from DOS 2.8.0 to Cambric 0.12.1 (tag `cambric-0.12.1`, commit 2f78efca6). This is a new look, not an upgrade.

## The rule that shapes everything

**The photo's colours are the only colour on the page** (brief, Constraints). Cambric has colour of its own:
- a terracotta main button;
- teal links and focus ring;
- warm greys, hue about 55°: the light page is #f8f6f4, not white.

On a warm page, a neutral grey from the photo looks cool and a warm one looks greyer, which is wrong for a tool people use to judge colour.

**Decision (mine, under Mateus's rule; sent to Coach):** Photo Palette sets its own light and dark themes. These are a supported Cambric mechanism: `manifest.json` lists every theme role, and the upgrade check reads a project's themes.
- **Generated, not hand-written:** a script takes each of Cambric's own role values, keeps its OKLCH lightness and sets its chroma to 0. Every role keeps the contrast Cambric measured.
- **Main action:** the accent becomes the text colour, so the one primary button is a near-black (or near-white) fill, as in DOS.
- **Status roles go grey too:** notices and results already differ by icon and first word, so they read without colour.
- **What stays Cambric:** shapes, Inter, radius, shadows, spacing and every part.

Rejected:
- **Keep Cambric's greys, swap only the accent:** the warm page still tints every swatch.
- **Use Cambric as it is:** this breaks the rule outright.

## What people do, and the Cambric part or pattern that does it

| Task | Today (DOS) | Cambric | Fit |
|---|---|---|---|
| Arrive with nothing yet | Panel "New palette", facts list, privacy line | Panel + Facts; privacy line in the upload's limits ("It stays on your device") | Good |
| Add a photo: choose, or drop anywhere | Primary button in a label, own page-drop script | **Add files** pattern, Upload in its one-file form (`cb-upload-single`, `data-drop="page"`): area, limits, drag over the page, chosen file's name | Good. upload.js takes the page drop, so app.js's own drag code goes |
| Try a sample | List of picture buttons | **Thumbnail picker** (`cb-thumbs`): picks one picture; the chosen one shows which sample is loaded | Good, with a catch: it is a radio group, so arrowing through it loads each sample. **Adjust a design** does the same (the picture follows each pick), so it reads as intended |
| Wait while it loads | DOS progress with "1/2 Loading the photo" | Progress (`cb-progress`): known steps, fills in whole steps. Not Loading, which is for no known end | Good |
| It fails: not an image, unreadable, sample offline | DOS error notice | Notice, danger (`cb-notice-danger`); per **Recover from errors**, the last palette stays | Good |
| See the palette | Big swatch grid with hex, L/C/H and share | **Colour tile** (`cb-colours`), its "text on the colour" form (`cb-colour-sample`): a large fill with the hex on it in black or white, then L/C/H and the share | Good. The plain tile's fill is one 48 px square, too small to judge a palette by eye; the sample form is the large one |
| Adjust: more or fewer colours | DOS stepper, live | **Adjust a design**: picture and settings in columns; Number stepper (`cb-stepper`) | Good |
| Copy one colour | Press the swatch | Colour tile fill is the copy button; "Copied" in its live line | Good |
| Check contrast | Own grid table with ratio badges | Colour tile matrix (`cb-colour-matrix cb-colour-sample`): text colour down the side, background across, each cell the pair with its result in words ("AA 5.9:1") | Good. Built for exactly this |
| Make UI ramps | Own table, outlined key, dashed status step, B/W badge | Colour tile matrix with ink and pass line; key cell (`cb-colour-key`) for the photo's own colour | Partly: see gaps 2 and 3 |
| Copy or export | Plain buttons, button text turns "Copied" | Buttons + **Inline message** beside them ("Copied palette CSS") | Good |
| Start again | Choose button turns "Choose another photo" | The same upload area, now one row high; a drop anywhere still works | Good |
| Phone and desktop | DOS bar, one column | Bar (`cb-bar`), Page footer (`cb-footer`), One column frame; columns fold to one at narrow widths | Good |
| Light and dark | DOS themes, auto | The two neutral project themes, auto by the system setting | Good |

Patterns not used:
- **Show its saving:** nothing is saved; the photo never leaves the page.
- **First visit:** the start panel already says what the page does.

## What doesn't fit, and the gaps (for Coach to batch)

1. **No neutral theme.** Cambric's greys are warm and it has brand colours, with no switch for a tool where colour is the content. Photo Palette generates its own; a built-in "no hue" option would serve every colour tool.
2. **The colour matrix has one mark.** Ramps need two: the photo's own colour, and for a status ramp the step to use first. For now the key frame does both; the line above the matrix says which, by row. A second mark, or a documented "main step", would say it directly.
3. **Matrix cells don't copy.** Tiles copy their value; matrix fills are plain spans. Photo Palette lets people copy every ramp step (from the second critique), so the page renders those fills as buttons itself.
4. **The tile's large form is tied to text on the colour.** The sample form is the only large fill. A palette viewed whole wants a large fill whether or not text sits on it.
5. **Docs typo:** palette.md says the matrix scrolls in `ds-table-wrap`; the class is `cb-table-wrap`.

## Kept unchanged

The palette engine and its results: all 270 sample palettes must match. Exports, the no-network rule, the CSP and the copy texts stay as they are, except for new words where Cambric's writing rules ask for them.
