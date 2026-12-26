#!/usr/bin/env bash
# inside the emulator action: run-bisect.sh <apk> <media> <out> <variant>
set -u
APK=$1; MEDIA=$2; OUT=$3; V=$4; export INPUT_MODE=tap; mkdir -p "$OUT"
adb wait-for-device; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put global hide_error_dialogs 1
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
for i in $(seq 1 20); do l=$(adb shell cat /proc/loadavg | cut -d' ' -f1); awk "BEGIN{exit !($l<2.5)}" && break; sleep 4; done
node "$(dirname "$0")/server.js" 8799 "$MEDIA" > "$OUT/server.txt" 2>&1 & SRV=$!
adb reverse tcp:8799 tcp:8799; adb install -r -g "$APK"; adb logcat -c; (adb logcat -v time > "$OUT/logcat.txt" 2>&1 &)
adb shell am start -W -n com.abdo.stalkertv3/com.abdo.stalkertv.MainActivity; sleep 8
timeout 300 node "$(dirname "$0")/drive.js" android "$OUT" "$V" ./bisect.js
tail -c 60000 "$OUT/logcat.txt" > "$OUT/logcat-end.txt"; rm -f "$OUT/logcat.txt"; ls -laR /tmp/android-runner/*.db 2>/dev/null | head -40 > "$OUT/crashdb.txt"; cp $(find /tmp/android-runner -name "*.dmp" -size -30M 2>/dev/null | head -2) "$OUT/" 2>/dev/null; dmesg 2>/dev/null | tail -5 > "$OUT/dmesg.txt" || sudo dmesg | tail -20 > "$OUT/dmesg.txt"
kill $SRV 2>/dev/null; exit 0
