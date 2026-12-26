#!/usr/bin/env bash
# Copies the shared app code from tv/ to the Android and PC versions (they run the very same files).
# Platform-only files (android-shim.js, android-post.js, touch.js, fonts-android/, pc-pre.js, pc-post.js, index.html) are not touched.
set -euo pipefail
cd "$(dirname "$0")/.."
for f in app qr subs media extras osubs epg data posters scenes skins; do
  cp "tv/js/$f.js" "app/src/main/assets/www/js/$f.js"
  cp "tv/js/$f.js" "pc/app/js/$f.js"
done
for f in style luxe skins; do
  cp "tv/css/$f.css" "app/src/main/assets/www/css/$f.css"
  cp "tv/css/$f.css" "pc/app/css/$f.css"
done
for d in fonts img; do
  rm -rf "app/src/main/assets/www/$d" "pc/app/$d"; cp -r "tv/$d" "app/src/main/assets/www/$d"; cp -r "tv/$d" "pc/app/$d"
done
echo "shared files copied to app/src/main/assets/www and pc/app"
