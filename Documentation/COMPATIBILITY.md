# Compatibility

Status words used here: **owner-verified** = used by the owner on a real device; **simulated** = passed the automated
tests in `tv/test` (desktop Chromium + AVPlay simulator + mock servers); **build only** = compiles / packages, never run;
**theoretical** = should work from the specifications, nobody has run it.

## Samsung Smart TV (Tizen web app)

`config.xml`: `required_version="4.0"`, privileges `internet` + `tv.inputdevice`, `<access origin="*">`, no CSP element,
app id `StalkerTv1.StalkerTV` (unchanged since the first release, so updates install over the old version and keep the data).
The code is plain ES5 and the CSS is built for Chrome 56, the oldest engine in the supported range.

| TV year | Tizen | Web engine | Install | Playback (AVPlay) | Status |
|---|---|---|---|---|---|
| 2015 / 2016 / 2017 | 2.3 / 2.4 / 3.0 | older than Chrome 56 | refused (`required_version` 4.0) | — | unsupported |
| 2018 | 4.0 | Chromium 56 | sideload, developer mode | HLS, MPEG-TS, MP4 / MKV (codecs per model) | theoretical |
| 2019 | 5.0 | Chromium 63 | sideload, developer mode | same | theoretical |
| 2020 (e.g. UA43TU7000) | 5.5 | Chromium 69 | sideload (Apps2Samsung / Tizen Studio) | same | owner-verified up to 3.6.2; 3.7.0 / 3.8.0 simulated |
| 2021 / 2022 | 6.0 / 6.5 | Chromium 76 / 85 | sideload, developer mode | same | theoretical |
| 2023+ | 7.0, 8.0, 9.0 | Chromium 94 / 108 / 120 | sideload needs a Samsung certificate made for that TV (DUID) | same | theoretical |

Sources: Samsung [General Specifications](https://developer.samsung.com/smarttv/develop/overview.html) (Tizen version per
year), [Retrieving Platform Information](https://developer.samsung.com/smarttv/develop/guides/fundamentals/retrieving-platform-information.html?device=signage)
(user agents / engine versions), [AVPlay API](https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html).

Runtime feature detection (no version checks):
- AVPlay present → AVPlay engine; otherwise HTML5 `<video>`. Per-stream fallback HTML5 → AVPlay is remembered.
- `getState()`, `performance.memory`, IndexedDB, WebCrypto: used when present, the app works without them
  (IndexedDB missing → lists load from the server as before; WebCrypto missing → backups cannot be password-locked).
- Buffer values follow Samsung's rule (≥ 4 s, set in IDLE); whether the TV accepted them shows in Settings → Diagnostics.

Known limits on the TV: no local files (M3U from a URL only, backups as QR codes); `#EXTVLCOPT` / `#KODIPROP` stream
headers and DRM in playlists are ignored; codecs depend on the TV model, not on the app.

## Android

| | |
|---|---|
| minSdk / targetSdk | 21 (Android 5.0) / 34 |
| Players | AndroidX Media3 ExoPlayer 1.4.1 (+HLS), libVLC 3.6.0; switchable in Settings |
| Input | touch (phones/tablets) or a remote (Android TV, boxes): the one used last decides the layout; the remote's Menu key opens the playback options |
| Files | system document picker (no storage permission); boxes without a picker: backups go to the app folder, M3U files cannot be picked |
| App id | `com.abdo.stalkertv3` from 3.11.3 on (installs beside the older `com.abdo.stalkertv`) |
| Signing | one fixed key from 3.11.3 on; every earlier APK had a different throw-away key |
| Status | owner-used up to 3.6.x; 3.11.3 used on Android 14 (phone) and Android 9 (box) in Google's emulator with both players, not on real hardware |

## Windows

| | |
|---|---|
| Runtime | Python 3.12 + pywebview, packaged with PyInstaller (`StalkerTV.exe`) |
| Players | VLC inside the window (bundled portable VLC) or ffmpeg |
| Install | `StalkerTV-PC-Setup.exe` (per user, no admin) or the portable zip |
| Data | app window: `profile` folder next to the exe; browser mode: your browser's storage for `http://127.0.0.1:8765` |
| Status | 3.11.3 used on a real Windows by CI (VLC and ffmpeg, all looks); every build also runs a self-test that plays a file through VLC |
