# Photo Palette

Turn a photo into colours you can design with. **Use it at https://photo-palette.mateusbolsoni.workers.dev**

![Photo Palette](og.png)

## What it gives you

- **Colours:** the few that define the photo, as hex and OKLCH, with how much of the photo each covers. Click one to copy it.
- **Contrast:** which pairs are readable together, against WCAG 2.2 (AA, AA Large, AAA).
- **UI ramps:** 50–950 tonal ramps in OKLCH from the photo's key colours, plus danger, warning, success and info ramps tuned to the photo. Every step passes AA with black or white text, and the status colours stay apart with colour blindness.
- **Export:** W3C design tokens (DTCG JSON) or CSS custom properties.

No photo of your own to hand? Try one of the samples: a random 6 of 30 free Unsplash photos.

## Private by design

The photo is read in your browser and never uploaded. The page loads only its own files: no analytics, no fonts or scripts from elsewhere, and its security policy blocks network requests (`connect-src 'none'`). A test fails if the page sends anything.

## Run it

```bash
npm install
npm start
```

Then open http://localhost:8417. `npm test` runs the checks (needs Google Chrome). `npm run site` builds the folder that gets published into `dist/`.

## Credits and licences

- OKLab conversion: the matrices from Björn Ottosson's [published definition of OKLab](https://bottosson.github.io/posts/oklab/).
- [playwright-core](https://github.com/microsoft/playwright) (Apache-2.0), used only by the tests and not shipped with the page.
- The Cambric design system and its icons from ds-generator (MIT) and the Inter font (SIL OFL 1.1), copied into `vendor/cambric/` with their licences. `vendor/cambric-tokens.css` is its tokens with the hue taken out, and `vendor/cambric-parts.css` the parts this page uses.
- Sample photos from [Unsplash](https://unsplash.com/license), credited in [`samples/CREDITS.md`](samples/CREDITS.md).
- [style-dictionary](https://github.com/style-dictionary/style-dictionary) (Apache-2.0), used only by the tests to check the export loads in a real token tool.

No code from OKpalette is used.

## License

[MIT](LICENSE). Use it, change it and share it, with the copyright notice kept.
