// Copies only the files the live site needs into dist/, the folder that gets uploaded. Everything else in the
// repo (decision log, reviews, tests, brand sources, private/) stays out. Run with `npm run site`.
import { cp, mkdir, rm, writeFile, access, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { SAMPLES } from '../src/samples.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'dist');

const FILES = [
  'index.html', 'og.png', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png',
  'src/app.js', 'src/color.js', 'src/ramps.js', 'src/tokens.js', 'src/samples.js', 'src/styles.css',
  'vendor/palette-engine/src/color.js', 'vendor/palette-engine/src/ramps.js', 'vendor/palette-engine/src/photo.js', 'vendor/palette-engine/src/guard.js',
  'vendor/palette-engine/LICENSE', 'vendor/palette-engine/VERSION',
  // Cambric: its tokens with no hue, the parts bundle, the part scripts (vendor/cambric/js holds only the ones the
  // page loads; scripts/update-cambric.sh sees to that), Inter, icons, licences.
  'vendor/cambric-tokens.css', 'vendor/cambric-parts.css',
  ...(await readdir(join(root, 'vendor/cambric/js'))).filter((f) => f.endsWith('.js')).sort().map((f) => `vendor/cambric/js/${f}`),
  'vendor/cambric/fonts/Inter-Regular.woff2', 'vendor/cambric/fonts/Inter-Bold.woff2', 'vendor/cambric/fonts/OFL.txt',
  'vendor/cambric/icons.svg', 'vendor/cambric/icons/LICENSE', 'vendor/cambric/LICENSE', 'vendor/cambric/VERSION',
  'samples/CREDITS.md', ...SAMPLES.map((s) => s.name).flatMap((n) => [`samples/${n}.jpg`, `samples/${n}-thumb.jpg`]),
];

// The page and its scripts are revalidated on every visit, so a browser never runs a new app.js with an old
// ramps.js or engine file (that left the ramps blank in testing). The CSP repeats the page's own, plus frame-ancestors, which
// only works as a header.
const HEADERS = `/*
  Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/src/*
  Cache-Control: no-cache
/vendor/palette-engine/*
  Cache-Control: no-cache
/vendor/cambric*
  Cache-Control: no-cache
`;

await rm(out, { recursive: true, force: true });
for (const f of FILES) {
  await access(join(root, f)); // fail loudly if a listed file is missing
  await mkdir(join(out, f, '..'), { recursive: true });
  await cp(join(root, f), join(out, f));
}
await cp(join(root, 'LICENSE'), join(out, 'LICENSE.txt')); // linked from the footer
await writeFile(join(out, '_headers'), HEADERS);
await writeFile(join(out, '.assetsignore'), '_headers\n.assetsignore\n'); // upload exactly these files
console.log(`dist/: ${FILES.length} files, plus _headers`);
