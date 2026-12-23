#!/usr/bin/env bash
# A 10 minute silent WebM test film for the "scenes" scenario (Playwright's Chromium plays no H.264). usage: make-film.sh <out.webm>
set -euo pipefail
OUT="${1:?output file}"
ffmpeg -hide_banner -loglevel error -y -f lavfi -i "testsrc2=size=320x180:rate=10:duration=600" -c:v libvpx -deadline realtime -cpu-used 8 -b:v 180k -g 20 -an "$OUT"
