#!/bin/sh
# Writes vendor/dos/components.css as a DOS bundle: only the parts this site's pages use, and the parts they need.
# Run with `npm run bundle-dos -- 2.8.0` after copying that release into vendor/dos/.
# The bundle tool reads the system's manifest.json and css/ from the release tag (exported to a temporary folder, so
# they don't sit in this repo) and scans only the files the site serves (index.html and src/, which build the start
# and result screens), so class names mentioned in the decision log or reviews don't add parts.
set -eu
version="${1:?give a DOS version, e.g. npm run bundle-dos -- 2.8.0}"
ds="${DS_GENERATOR:-$HOME/Projects/ds-generator}"
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/system" "$tmp/site"
git -C "$ds" archive "dos-$version" build/dos | tar -x -C "$tmp/system"
cp -R "$root/index.html" "$root/src" "$tmp/site/"
cd "$ds"
uv run generator/bundle.py "$tmp/system/build/dos" --scan "$tmp/site" -o "$root/vendor/dos/components.css"
