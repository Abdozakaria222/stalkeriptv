#!/usr/bin/env bash
# inside the emulator action: run-android.sh <apk> <media> <out> <tap|key> <plan>
set -u
APK=$1; MEDIA=$2; OUT=$3; export INPUT_MODE=$4; PLAN=$5; mkdir -p "$OUT"
adb wait-for-device
adb shell getprop ro.build.version.release; adb shell getprop ro.product.cpu.abilist; adb shell wm size; adb shell wm density
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put global hide_error_dialogs 1
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
adb shell dumpsys package com.google.android.webview | grep -m1 versionName; adb shell dumpsys package com.android.webview | grep -m1 versionName
# the system is still busy with itself after its first start
for i in $(seq 1 30); do l=$(adb shell cat /proc/loadavg | cut -d' ' -f1); echo "load $l"; awk "BEGIN{exit !($l<2.5)}" && break; sleep 4; done
node "$(dirname "$0")/server.js" 8799 "$MEDIA" > "$OUT/server.txt" 2>&1 &
SRV=$!
adb reverse tcp:8799 tcp:8799
adb install -r -g "$APK" || { echo "install failed"; exit 1; }
adb logcat -c; (adb logcat -v time > "$OUT/logcat.txt" 2>&1 &)
adb shell am start -W -n com.abdo.stalkertv3/com.abdo.stalkertv.MainActivity
sleep 8
adb shell dumpsys window | grep -m2 -E "mCurrentFocus|mFocusedApp"
timeout ${LIMIT:-2400} node "$(dirname "$0")/drive.js" android "$OUT" "$PLAN"
adb shell dumpsys meminfo com.abdo.stalkertv3 | head -40 > "$OUT/memory.txt"
adb shell am force-stop com.abdo.stalkertv3
grep -E "FATAL EXCEPTION|AndroidRuntime: |ANR in|Fatal signal" "$OUT/logcat.txt" | head -20 > "$OUT/crashes.txt"; echo "crashes:"; cat "$OUT/crashes.txt"
grep -E "stalkertv|chromium|VLC|ExoPlayer|MediaCodec" "$OUT/logcat.txt" | tail -c 900000 > "$OUT/app-log.txt"; rm -f "$OUT/logcat.txt"
kill $SRV 2>/dev/null; exit 0
