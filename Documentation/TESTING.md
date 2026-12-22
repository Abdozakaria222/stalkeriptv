# Testing matrix — 3.8.6

**Simulated** = passed in `tv/test/run.js` (desktop Chromium 1920×1080, `avplay-sim.js` which throws on any call made in a
state Samsung's AVPlay reference does not allow, `mock-server.js` Stalker / Xtream / M3U / XMLTV servers with 120 ms round
trips). **PC server** = the real `pc/StalkerTV.py` server with the shared UI in Chromium. **Build only** = CI built it.
**Not tested** = nobody ran it. Numbers are for comparing builds, not TV timings.

| Area | Test | Result | Status |
|---|---|---|---|
| Startup | Stalker account → first picture, first / second launch | 2.9 s / 1.9 s (3.6.2: 4.7 s / 4.6 s) | simulated |
| Startup | Xtream, first / second launch | 2.2 s / 1.5 s (3.6.2: 4.0 / 4.0 s) | simulated |
| Startup | "Start with the last channel", launch → picture | 2.9 s / 1.9 s | simulated |
| Live | OK on a channel → picture | 1.3 s (3.6.2: 2.9 s) | simulated |
| Live | CH+ → picture | 1.6 s Stalker / 1.5 s Xtream (3.6.2: 3.2 / 3.0 s) | simulated |
| Live | 10 quick CH+ presses (Xtream) | AVPlay opened and closed once (3.6.2: 10 opens, 20 stops, 20 closes) | simulated |
| Live | network down 4 s / stream ended / picture frozen | back after 7.9 s / 2.6 s / 17.7 s (3.6.2: no recovery) | simulated |
| Live | app to background and back | reopened with a fresh link, 1.3 s | simulated |
| Large list | 20 000 channels, second launch → list / → picture | 0.05 s / 1.9 s (3.6.2: 3.5 s / 7.1 s) | simulated |
| Guide | 40 rows down and back: requests; second launch | 27 (3.6.2: 35); 0 (3.6.2: 14) | simulated |
| Guide | XMLTV from the playlist's url-tvg | programme shown on the playing channel | simulated |
| AVPlay | calls made in a wrong state, all scenarios | 0 | simulated |
| Memory | 120 channel changes | +0.2 MB heap, 0 new DOM nodes | simulated |
| M3U | parser unit test (attributes, groups, duplicates, series, ids, HTML page refused) | 17 / 17 | `node tv/test/m3u-unit.js` |
| M3U | 120 000-entry playlist (13.3 MB) | parsed in 0.75 s in Node, time-sliced | unit |
| M3U | add from the form (URL), test, save, open, play, movies, series | all pass | simulated |
| M3U | provider reorders + adds channels, Refresh from the account options | 503 channels, favourite kept | simulated |
| M3U | playlist from a local file (file picker) | 300 channels, opens | PC server |
| Accounts | options menu: test, refresh, default ★, delete; status on cards | pass | simulated |
| Backup | plain / password file; wrong password refused; restore merges accounts and favourites | pass | simulated |
| Backup | save through the PC server into Downloads\StalkerTV, restore in an empty profile | pass | PC server |
| Remote | tour of accounts, hub, list, categories, search, full screen, info, settings, diagnostics | all keys land on the expected screen | simulated |
| Errors | JavaScript errors in all runs | 0 | simulated |
| Android | APK built by CI | contains the same shared UI files as the tested build | build only |
| TV | `.wgt` built by CI | identical, file by file, to the build tested above | build verified |
| Windows | CI self-test of the exe and of the source on Windows: VLC plays a test file inside the window, switches audio and subtitle tracks, seeks, pauses, resizes, stops | `SELFTEST OK` for both (`selftest-*.txt` on the `pc-build` branch) | build + CI self-test |
| Windows | installer | built by CI | build only |
| Real devices | Samsung UA43TU7000 (Tizen 5.5), Android phone / TV box, Windows PC | — | not tested by the developer |
| Real providers | Stalker portals, Xtream panels, M3U providers | — | not tested by the developer |

Unsupported: local M3U files on the TV (no file access), `#EXTVLCOPT` / `#KODIPROP` per-stream headers and DRM, TVs
older than 2018 (Tizen < 4.0).

## Jumping in a movie (3.8.1)

`vodSeek` in `tv/test/run.js`. Slow server model: 1.5 s to answer a seek, then 1.25× real time. The AVPlay simulator
follows Samsung's reference for seeks: while one runs, any other call blocks until the seek's callback fires (the simulator
really blocks the page), and pause() is refused. "Longest freeze" = the longest time the page could not run (50 ms heartbeat).

| Test | 3.8.0 | 3.8.1 | Status |
|---|---|---|---|
| 12 quick ▶ (+4 min), 3 more during the jump: longest freeze | 10.0 s | 0.05 s | simulated |
| … where it landed (asked: +270 s) | +33 s | +273 s (it plays on while the test checks) | simulated |
| … picture moving again after the last press | 24.9 s | 13.7 s | simulated |
| OK (pause) during a jump | screen says paused, movie keeps playing | paused | simulated |
| Back during a jump → previous screen | 12.9 s | 0.01 s (AVPlay is closed when the jump ends) | simulated |
| Resume a half-watched movie: longest freeze / first picture | 13.5 s / 14.9 s | 0.07 s / 1.5 s | simulated |
| Back during a jump and open it again at once: longest freeze / first picture | 13.5 s / 14.9 s | 0.1 s / 8.4 s (waits for the jump) | simulated |
| AVPlay calls made during a jump | 7 (6 froze the page, 1 pause refused) | 0 | simulated |
| Same on the Samsung UA43TU7000 | — | — | not tested by the developer |

## Pictures (3.8.2)

`pictures` in `tv/test/run.js`: an Xtream movie list whose posters come in the forms providers use (https on a host that
fails over https but works over http, protocol-relative, a path on the server, plain http, and one dead address).

| Test | Result | Status |
|---|---|---|
| Visible tiles with a picture | 14 of 15; the dead address keeps its letter | simulated |
| Loaded on the first try / over http after https failed / failed | 11 / 3 / 1 | simulated |
| `//h.tv/a.jpg`, `/img/a.jpg`, `h.tv/a.jpg`, `" https://h.tv/a.jpg "` | `http://h.tv/a.jpg`, server + `/img/a.jpg`, `http://h.tv/a.jpg`, trimmed | simulated |
| TMDB poster | asked as w500, then over http, then at the provider's size; other hosts are not resized | simulated |
| Xtream titles with no picture in the list (only in `get_vod_info`) | filled on screen from the details | simulated |
| A list picture that fails every way, with a working one in `get_vod_info` | replaced from the details: 15 of 15 tiles show a picture | simulated |
| `http://h.tv:80/a.jpg` / `http://h.tv:8080/a.jpg` | also tried as `https://h.tv/a.jpg` / not tried over https (another port) | simulated |
| Stalker posters in `pic` as a path on the portal | 15 of 15 shown | simulated |
| Diagnostics for that list | 33 of 40 listed with a picture (`stream_icon`); empty field named: `stream_icon` | simulated |
| Picture server that never answers (6 of 7 posters), details on a working server | 2 / 15 / 15 of 15 tiles with a picture after 5 / 10 / 15 s; the dead server got 3 requests, all cancelled after 6 s, then skipped (3.8.4: 2 / 8 / 15, 8 s) | simulated |
| The provider's posters on the Samsung UA43TU7000 | — | not tested by the developer |

## Pictures through the image cache (3.8.6)

`picProxy` in `tv/test/run.js`: every poster is on a public picture server that never answers (`pics.example`, mapped to
the mock server so it is not a home-network address); the mock server stands in for wsrv.nl.

| Test | Result | Status |
|---|---|---|
| First start: tiles with a picture after 3 / 6 / 9 / 12 s | 0 / 0 / 15 / 15 of 15, all through the cache; the dead server got 3 requests, all cancelled | simulated |
| The dead server remembered for the next start | yes | simulated |
| Next start: tiles with a picture after 3 s | 15 of 15 through the cache; the dead server got no request | simulated |
| Sent to the cache: public picture server / the account's own server / address with a login / with the account's user name / its password (other case) / its MAC (encoded) / home-network address / user name before the host | yes / no / no / no / no / no / no / no | simulated |
| Setting "Pictures through wsrv.nl when the server is slow": default / OK / OK again | on / off (saved) / on | simulated |
| wsrv.nl and the owner's picture server from the UA43TU7000 | — | not tested by the developer |

## Screen fit (3.8.5)

`display` in `tv/test/run.js`. The AVPlay simulator refuses display modes Samsung does not document and rects outside
1920x1080 (unless told the TV takes 4K rects).

| Test | Result | Status |
|---|---|---|
| Preview / full screen rect | 970,0,950,534 / 0,0,1920,1080 | simulated |
| fit / auto / fill / zoom / 16:9 / 4:3 / 21:9 | LETTER_BOX / AUTO_ASPECT_RATIO / FULL_SCREEN / FULL_SCREEN / full rect / 240,0,1440,1080 / 0,129,1920,823 | simulated |
| Undocumented display modes sent | 0 | simulated |
| Rect sent per channel change | 2 (at open, again after the first picture with the real size) | simulated |
| 4K fix on, TV refuses a 3840x2160 rect / takes it | normal rect kept / 0,0,3840,2160 | simulated |
| The quarter-screen 4K picture on the UA43TU7000 | — | not tested by the developer |
