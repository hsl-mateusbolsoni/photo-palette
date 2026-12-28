#!/bin/sh
# Takes one Cambric release and keeps only what this project reads. Run with `npm run update-cambric -- 0.13.3`.
# The release is taken from the tag `cambric-<version>` in ds-generator (never its working tree) into a temporary
# folder, not into the project. There the bundle tool scans the files the site serves (index.html and src/) and writes
# vendor/cambric-parts.css: only the parts the page uses, and the parts they need. vendor/cambric/ then gets, each
# untouched: VERSION, LICENSE, tokens.css (scripts/neutral-theme.mjs reads it), icons.svg and icons/LICENSE,
# manifest.json, fonts/, and from js/ only the part scripts index.html loads. The site build ships whatever is in js/.
# Nothing in the project changes until every piece is ready; then the folder is swapped in and the no-hue tokens are
# written (scripts/neutral-theme.mjs).
set -eu
version="${1:?give a Cambric version, e.g. npm run update-cambric -- 0.13.3}"
ds="${DS_GENERATOR:-$HOME/Projects/ds-generator}"
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/vendor/cambric"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

paths="tokens.css components.css components.js css js fonts icons.svg icons/LICENSE LICENSE VERSION manifest.json"
prefixed=""
for p in $paths; do prefixed="$prefixed build/cambric/$p"; done
# shellcheck disable=SC2086
git -C "$ds" archive "cambric-$version" $prefixed | tar -x -C "$tmp"
release="$tmp/build/cambric"

mkdir -p "$tmp/site"
cp -R "$root/index.html" "$root/src" "$tmp/site/"
(cd "$ds" && uv run generator/bundle.py "$release" --scan "$tmp/site" -o "$tmp/cambric-parts.css")
test -s "$tmp/cambric-parts.css" || { echo "the bundle is empty: nothing changed" >&2; exit 1; }

# The part scripts the page loads, read from index.html itself. The bundle tool's "scripts:" line names every script
# the bundled parts have; the page loads only those whose behaviour it uses.
scripts="$(grep -o 'src="vendor/cambric/js/[a-z0-9-]*\.js"' "$root/index.html" | sed 's|.*/js/||; s|"$||' | sort -u)"
test -n "$scripts" || { echo "index.html loads no Cambric script: nothing changed" >&2; exit 1; }

keep="$tmp/keep"
mkdir -p "$keep/js" "$keep/icons"
for f in VERSION LICENSE tokens.css icons.svg icons/LICENSE manifest.json; do cp "$release/$f" "$keep/$f"; done
cp -R "$release/fonts" "$keep/fonts"
for s in $scripts; do
  test -f "$release/js/$s" || { echo "Cambric $version has no js/$s, which index.html loads: nothing changed" >&2; exit 1; }
  cp "$release/js/$s" "$keep/js/$s"
done

rm -rf "$out"
mv "$keep" "$out"
cp "$tmp/cambric-parts.css" "$root/vendor/cambric-parts.css"
echo "vendor/cambric: $(find "$out" -type f | wc -l | tr -d ' ') files, scripts: $(echo $scripts | tr '\n' ' ')"
cd "$root"
node scripts/neutral-theme.mjs
