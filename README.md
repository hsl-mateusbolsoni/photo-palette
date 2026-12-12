# Photo Palette

A colour palette from a photo, ready to use as design tokens.

**Status:** early. Graphic mode, UI mode ramps, the contrast check and the export (DTCG JSON + CSS) work.

## How it works

Drop in a photo and pick a mode: **Graphic** for a few colours that feel like the photo, or **UI** for tonal ramps built from its key colours. The page shows which colour pairs are readable together, and exports the colours as design tokens. The photo stays on your device.

## Run it

```bash
npm install
npm start
```

Then open http://localhost:8417. `npm test` runs the checks (needs Google Chrome).

## Credits and licences

- OKLab conversion: the matrices from Björn Ottosson's [published definition of OKLab](https://bottosson.github.io/posts/oklab/).
- [playwright-core](https://github.com/microsoft/playwright) (Apache-2.0), used only by the tests and not shipped with the page.
- The DOS design system from ds-generator (MIT) and the Hashdot font (SIL OFL 1.1), copied into `vendor/dos/` with their licences.
- [style-dictionary](https://github.com/style-dictionary/style-dictionary) (Apache-2.0), used only by the tests to check the export loads in a real token tool.

No code from OKpalette is used.

## License

[MIT](LICENSE). Use it, change it and share it, with the copyright notice kept.
