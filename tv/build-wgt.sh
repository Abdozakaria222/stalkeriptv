#!/usr/bin/env bash
# Stalker TV - Samsung Tizen (.wgt) build
#   tv/js/*.js  + tv/css/*.css  ->  js/all.js + css/all.css  ( + tv/fonts, tv/img )  ->  dist/StalkerTV-<version>.wgt
# Needs: node, esbuild (npm i -g esbuild), zip.   Optional: acorn (npm i -g acorn) for the strict ES5 check.
# The version comes from config.xml. The package is unsigned, exactly like the previous releases:
# sign it with your Samsung certificate (Tizen Studio / tizen package -t wgt -s <profile>) before installing.
set -euo pipefail
cd "$(dirname "$0")"
HERE="$(pwd)"
VER="$(sed -n 's/.*<widget[^>]*version="\([0-9.]*\)".*/\1/p' config.xml | head -1)"
[ -n "$VER" ] || { echo "no version in config.xml"; exit 1; }
ESBUILD="${ESBUILD:-$(command -v esbuild || echo /opt/npm-tools/node_modules/esbuild/bin/esbuild)}"
JS_ORDER="app qr subs media extras osubs epg data posters scenes skins"
CSS_ORDER="style luxe skins"
OUT="$HERE/dist"; STAGE="$(mktemp -d)"; trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$OUT" "$STAGE/js" "$STAGE/css"

# 1. strict ES5 syntax check of every source file (Tizen 4.0 / 5.5 web engines; no let/const/arrows/classes/template strings)
node "$HERE/tools/es5check.js" $(for f in $JS_ORDER; do echo "js/$f.js"; done)

# 2. bundle (same order and flags as every release so far)
for f in $JS_ORDER; do cat "js/$f.js"; done > "$STAGE/all.src.js"
for f in $CSS_ORDER; do cat "css/$f.css"; done > "$STAGE/all.src.css"
"$ESBUILD" "$STAGE/all.src.js" --minify --target=es5 --outfile="$STAGE/js/all.js" --log-level=warning
"$ESBUILD" "$STAGE/all.src.css" --minify --target=chrome56 --outfile="$STAGE/css/all.css" --log-level=warning
node "$HERE/tools/es5check.js" "$STAGE/js/all.js"

# 3. package: config.xml, index.html, icon.png, css/all.css, js/all.js, and the looks' fonts and pictures
cp config.xml index.html icon.png "$STAGE/"; cp -r fonts img "$STAGE/"
rm -f "$OUT/StalkerTV-$VER.wgt"
( cd "$STAGE" && zip -X -q -r "$OUT/StalkerTV-$VER.wgt" config.xml icon.png index.html css js fonts img -x "*.src.*" )
echo "built dist/StalkerTV-$VER.wgt ($(wc -c < "$OUT/StalkerTV-$VER.wgt") bytes)"
