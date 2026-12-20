#!/bin/sh
# Copies one Cambric release into vendor/cambric/ untouched, then writes vendor/cambric-parts.css: only the parts this
# site's pages use, and the parts they need. Run with `npm run update-cambric -- 0.12.2`.
# The copy holds what a project takes from a release (tokens, the whole components.css and .js, each part's css/ and
# js/, fonts, icons, licences, VERSION and manifest.json), straight from the tag `cambric-<version>` in ds-generator,
# never from its working tree. The bundle scans only the files the site serves (index.html and src/), so class names
# in the decision log or reviews don't add parts. Then it writes the tokens with no hue (scripts/neutral-theme.mjs).
# Since Cambric 0.12.2 the scan finds the Colour tile (cb-colour..., part palette) by itself. The site ships the bundle, not the whole components.css.
set -eu
version="${1:?give a Cambric version, e.g. npm run update-cambric -- 0.12.2}"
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
rm -rf "$out"
mkdir -p "$out"
cp -R "$tmp/build/cambric/." "$out/"

mkdir -p "$tmp/site"
cp -R "$root/index.html" "$root/src" "$tmp/site/"
cd "$ds"
uv run generator/bundle.py "$out" --scan "$tmp/site" -o "$root/vendor/cambric-parts.css"
cd "$root"
node scripts/neutral-theme.mjs
