# Testing matrix — 3.11.3

**Simulated** = passed in `tv/test/run.js` (desktop Chromium 1920×1080, `avplay-sim.js` which throws on any call made in a
state Samsung's AVPlay reference does not allow, `mock-server.js` Stalker / Xtream / M3U / XMLTV servers with 120 ms round
trips). **PC server** = the real `pc/StalkerTV.py` server with the shared UI in Chromium. **Build only** = CI built it.
**Not tested** = nobody ran it. Numbers are for comparing builds, not TV timings. **Emulator** = the app installed and used on a running
Android (Google's system images on GitHub's machines); **real Windows** = the packaged program on a GitHub Windows machine. Both play real
streams from a test server; nobody's account or provider was used.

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
| Android | the app on Android 14 (phone) and Android 9 (TV box) | see "Android and Windows on running systems" | emulator |
| TV | `.wgt` built by CI | identical, file by file, to the build tested above | build verified |
| Windows | CI self-test of the exe and of the source on Windows: VLC plays a test file inside the window, switches audio and subtitle tracks, seeks, pauses, resizes, stops | `SELFTEST OK` for both (`selftest-*.txt` on the `pc-build` branch) | build + CI self-test |
| Windows | the program used on a real Windows; installer and zip over the real 3.8.0 | see "Android and Windows on running systems" | real Windows |
| Real devices | the owner's Samsung UA43TU7000 (Tizen 5.5), Android phone / TV box / receiver, Windows PC | — | not tested by the developer |
| Real providers | Stalker portals, Xtream panels, M3U providers | — | not tested by the developer |

Unsupported: local M3U files on the TV (no file access), `#EXTVLCOPT` / `#KODIPROP` per-stream headers and DRM, TVs
older than 2018 (Tizen < 4.0).

## Android and Windows on running systems (3.11.3)

Until 3.11.2 both were only built. For 3.11.3 the finished app was installed, used and photographed on GitHub's machines: **Android 14** (Google's emulator,
phone 2400x1080, by touch), **Android 9** (emulator, 1920x1080, by a remote's keys; its browser engine, Chromium 69, is the one in the owner's TV) and a **real
Windows** (Server 2025, 1920x1080, by keyboard). A server on the same machine played a provider: Xtream lists, live channels as endless MPEG-TS (1080p25, 2160p15, 720x576
4:3), a 10-minute film and an episode with two sound tracks and two subtitles. The test pictures have a red line on their very edge and named corners, so a cut, a zoom or a
wrong shape shows at once.

| Test | Android 14 phone | Android 9 box | Windows |
|---|---|---|---|
| Starts; accounts, home, channel list, full screen, menu, library, film page, film, settings, looks | all pages, no crash, no page error | the same | the same |
| Looks gone through | all seven | all seven | all seven |
| Players | ExoPlayer and VLC | ExoPlayer and VLC | VLC in the window and ffmpeg |
| Small picture in its place in the list; HD, 4K, 4:3 whole there and in full screen | yes, with both players | yes, with both players | yes, with both players |
| Silent film scenes behind the title page, then the pictures; the film's connection is closed before the film plays | yes | yes | yes |
| Resume at 3:54, jump to another place, back to the page | lands there; the page offers the new place | the same | the same |
| Episode: sound tracks and subtitles found, Arabic subtitle chosen by itself | yes | yes | yes |
| Hand: touch / remote (first press after the start, Menu key, arrows) / keyboard | yes | yes | yes |
| Memory after the whole tour | — | 130 MB | — |

| Test | Result | Status |
|---|---|---|
| Android: the real 3.8.0 APK with two accounts → Save a backup (system file picker, Downloads) → the signed 3.11.3 installed beside it → Restore a backup → 3.8.0 uninstalled → 3.11.3 installed over itself | accounts, favourites and last account there after each step; then a live channel plays | emulator (Android 14, with the 64-bit ARM libraries of the released APK) |
| Windows: the real 3.8.0 with two accounts, by its installer and by its zip; then 3.11.3 over it the same way | accounts, favourites and last account there after both updates; the account opens | real Windows |
| Android: the original look's channel list; "last channel: ... HD" on the new looks' home screens | name and programme in their own row; letters in the right order | emulator (pictures looked at one by one) |
| Long Latin names in the Arabic interface: info bar, film bar, favourites, "continue watching" | cut at the end | seen in Chromium 69 (the TV's engine) and in a new one |
| The Poster look's home screen with the emulator's older software graphics (SwiftShader OpenGL ES) | ended the whole emulator, twice; with its other graphics (SwANGLE) the look works, and without its gradients or its shadows the older one draws it too, so it is taken for a fault of that driver | emulator only; a phone has a driver of its own |
| Signature of the APK | v1 + v2 + v3, SHA-256 `64:F0:18:DC:…:A3:3B`, not debuggable | checked with Google's apksigner |
| Hardware decoders, sound, HDMI, real remotes, weak boxes, real providers, Android 5 to 8 and 15+ | — | not tested by the developer |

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
| TMDB poster | asked as w342 for tiles (w500 on the title page), then over http, then at the provider's size; other hosts are not resized | simulated |
| Xtream titles with no picture in the list (only in `get_vod_info`) | filled on screen from the details | simulated |
| A list picture that fails every way, with a working one in `get_vod_info` | replaced from the details: 15 of 15 tiles show a picture | simulated |
| `http://h.tv:80/a.jpg` / `http://h.tv:8080/a.jpg` | also tried as `https://h.tv/a.jpg` / not tried over https (another port) | simulated |
| Stalker posters in `pic` as a path on the portal | 15 of 15 shown | simulated |
| Diagnostics for that list | 33 of 40 listed with a picture (`stream_icon`); empty field named: `stream_icon` | simulated |
| Picture server that never answers (6 of 7 posters), details on a working server | 2 / 15 / 15 of 15 tiles with a picture after 5 / 10 / 15 s; the dead server got 3 requests, all cancelled after 6 s, then skipped (3.8.4: 2 / 8 / 15, 8 s) | simulated |
| The provider's posters on the Samsung UA43TU7000 | — | not tested by the developer |

## Moving background of a title's page (3.9.1)

`scenes` in `tv/test/run.js`. The mock server serves a real 10-minute film (WebM made by `tv/test/make-film.sh`, because
Playwright's Chromium plays no H.264) at a limited speed with Range support and counts its open connections; the AVPlay
simulator reports an error of the app when AVPlay opens while a `<video>` still has an address. Scenes are 2 s long here
instead of 10.

| Test | Result | Status |
|---|---|---|
| Page opened → first moving scene | 2.7 s (1.5 s of it is the wait); muted; 4 scenes, then the pictures; connection closed, not opened again | simulated |
| Ten key presses while a scene plays | 40 ms in all | simulated |
| OK (play) during a scene | `<video>` gone 0.4 s before AVPlay opens, first picture after 1.7 s (1.3 s with scenes off); no connection left | simulated |
| Back from the film | pictures only, no film opened | simulated |
| Leaving the page before / while loading / while playing | no `<video>`, no open connection | simulated |
| Subscription in use (1 of 1) / 1 of 2 in use | no film request, pictures / scenes | simulated |
| 4K title | no film request, pictures | simulated |
| Film refused / never answers / not a film | pictures each time; after the third none is asked for in this run | simulated |
| 6 films, none played, over two starts | setting changed to pictures, message shown | simulated |
| Server that still counts the closed connection and refuses the title | plays by itself 4.3 s after OK; no scenes in the rest of the run | simulated |
| Server that refuses it for good | error message after 9.2 s (3 tries) | simulated |
| OK while the scenes still load: server refuses at first / title is dead | plays by itself after 4.3 s, no scenes afterwards / error after 3.4 s (2 tries), scenes stay on for other titles | simulated |
| OK pressed before the details arrive | they do not bring the background over the playing film | simulated |
| Series | first episode; goes on when the season changes; stops when the app is hidden, starts again after | simulated |
| Stalker portal | plays through `create_link` | simulated |
| App died twice with scenes on | setting changed to pictures, message shown | simulated |
| Setting: scenes / pictures / off | off: no request, still picture; pictures: no film request | simulated |
| Windows version (`pc/StalkerTV.py` server): pictures (default), scenes when chosen | both work, 0 page errors | PC server |
| How a `<video>` behaves on the UA43TU7000 (format support, dimming, silence, time to stop), and with a real provider | — | not tested by the developer |

## Posters by title (3.9.0)

`byName` in `tv/test/run.js`: 40 movies named the way providers write them (`EN - Story 40 (2000)`, `|AR-SUB| Story 33 1993 4K`,
`Story.39.1999.1080p.WEB-DL`, an Arabic name with "film" in front ...). Neither the provider's picture server nor the image
cache answers, as on the owner's TV. The film databases are played by the mock server in the formats of the real ones
(Cinemeta and TVmaze from public samples, Wikipedia / Wikidata / TMDB from their documentation). Of the 15 tiles on screen 12 can
be found: 9 on Cinemeta, 2 Arabic ones on Wikipedia (one through Wikidata's IMDb id), 1 only through the TMDB id in the
title's details; 2 have another year in the database and 1 is unknown, so those three must keep their letter.

| Test | Result | Status |
|---|---|---|
| First start, server not known yet: tiles with a poster after 2 / 4 / 6 / 12 s | 0 / 10 / 11 / 12 of 15 | simulated |
| The three titles without a right match | keep their letter; no wrong poster asked | simulated |
| Next start: after 0.5 s | 12 of 15, no lookup (kept in IndexedDB) | simulated |
| First start after 3.8.6 (which remembered the dead server): after 1 / 2 / 4 s | 6 / 11 / 12 of 15 | simulated |
| Provider without any picture address: after 1 / 2 / 4 s | 6 / 11 / 12 of 15 | simulated |
| Title page | bigger poster and a wide background, both by name | simulated |
| With a TMDB key / with a wrong key | TMDB first, 11 of 15 after 2 s / refused (the 4 lookups under way), then the others, 11 of 15 after 2 s | simulated |
| Cinemeta and its picture server do not answer: after 9 / 12 / 18 s | 1 / 9 / 10 of 15, from Wikipedia | simulated |
| Cinemeta refuses https (certificate): after 1 / 2 / 4 s | 6 / 11 / 12 of 15 over http; the TMDB key is never sent over http | simulated |
| Series found only on TVmaze: after 1 / 3 / 7 s | 1 / 5 / 12 of 12 (kept under its limit of about 20 calls in 10 s) | simulated |
| Server that answers one picture in five: after 2 / 4 s, then the next category after 1 s | 1 / 11, then 13 of 15 | simulated |
| Server that needs 8 s for each picture, titles by name off | found out in the background, used again with a 16 s limit; 12 of 15 after 50 s | simulated |
| TMDB key form: nonsense / wrong key / right key | refused / "not right" / "works", saved, shown as •••• + last 4 | simulated |
| Names: 90 typical provider names cleaned; same name, sequel, other year, remake, series years | as expected (`T.Posters.clean`, `T.Posters.pick`) | simulated |
| Windows version (`pc/StalkerTV.py` server) | 11 of 15 after 5 s, 0 page errors | PC server |
| The real Cinemeta, TVmaze, Wikipedia, Wikidata and TMDB, and the UA43TU7000 | — | not tested by the developer |

## Pictures through the image cache (3.8.6)

`picProxy` in `tv/test/run.js` (posters by title off, they would come first): every poster is on a public picture server that never answers (`pics.example`, mapped to
the mock server so it is not a home-network address); the mock server stands in for wsrv.nl.

| Test | Result | Status |
|---|---|---|
| First start: tiles with a picture after 3 / 6 / 9 / 12 s | 0 / 0 / 15 / 15 of 15, all through the cache; the dead server got 3 requests, all cancelled, and 1 from the background check | simulated |
| The dead server remembered for the next start | yes | simulated |
| Next start: tiles with a picture after 3 s | 15 of 15 through the cache; the dead server got only the background check | simulated |
| Sent to the cache: public picture server / the account's own server / address with a login / with the account's user name / its password (other case) / its MAC (encoded) / home-network address / user name before the host | yes / no / no / no / no / no / no / no | simulated |
| Setting "Pictures through wsrv.nl when the server is slow": default / OK / OK again | on / off (saved) / on | simulated |
| wsrv.nl and the owner's picture server from the UA43TU7000 | — | not tested by the developer |

## 4K in full screen (3.11.2)

`display` in `tv/test/run.js`. The simulated TV takes a rect of 3840x2160 and then shows the top left quarter of the picture, as in the
owner's photos; a second kind of TV places 4K in 3840x2160 (the quarter-screen picture of his photo of 3.8.4).

| Test | Result | Status |
|---|---|---|
| 3.11.1 with "Fix 4K picture" on: a 4K channel opened in full screen | whole, then cut (50% of the width) after the first picture: fault reproduced | simulated |
| 3.11.2, the same TV and saved settings: opened in full screen / after the first picture / list / full screen again | whole in all four | simulated |
| A TV that places 4K in 3840x2160: the new line of the playback options | whole on the third way; kept; the next 4K channel is whole, an HD channel is not touched | simulated |
| 4K films in other shapes (4096x2160, 3840x1600, 4:3) | their own shape, not stretched | simulated |
| HD and SD channels | LETTER_BOX as before | simulated |
| 4K on the UA43TU7000 with 3.11.2 | — | not tested by the developer |

## Backgrounds of the looks on the TV (3.11.1)

On a Samsung TV the player's `<object>` is a hole over the whole screen. The test pictures now have it opaque and black outside the
channel and film pages, which gives the owner's photo of 3.11.0 (Silk, settings) exactly.

| Test | Result | Status |
|---|---|---|
| 3.11.0 with the hole: Silk, settings page | black with dark letters, as in the owner's photo (fault reproduced) | compared with the photo, Chromium 69 |
| 3.11.1 with the hole: home, settings, accounts, library, favourites, title pages of each look | every look has its background | compared by eye |
| The ground of each page lies above the player; 3.11.0 in the same check | yes, six looks in two languages / fails (Poster: 21 screens in each language) | simulated |
| Glass, Marble and Silk when their background pictures do not come | colours of the same picture, everything readable | compared by eye, Chromium 69 too |
| The original look | the same as before on the TV (black behind the home and settings pages) | compared by eye |
| 3.11.1 on the UA43TU7000 | — | not tested by the developer |

## Seven looks (3.11.0)

`skins` in `tv/test/run.js` goes through the six looks with real key presses, each in Arabic and in English. `tv/test/audit.js` looks
at the letters themselves on every screen. The TV's engine: the same pages in Chromium 69 (Electron 4), which is the version in
Tizen 5.5, with a stand-in for the player.

| Test | Result | Status |
|---|---|---|
| Update from a version without looks | the original look | simulated |
| Original, Night, Bars, Poster against 3.10.0: 39 screens each in Arabic and in English | same pixels, except the page where the look is chosen (and QR codes, port numbers, the spinner) | compared |
| Choosing each look with the arrows on the list; the large picture beside it follows; restart; an unknown name in the settings | applied at once, ticked and kept; unknown = original | simulated |
| Home screens: everything can be reached with the arrows; in Glass, Marble and Silk they go the way they point or stay | yes / yes | simulated |
| Silk: from the open section to its prints and back | back on the same section | simulated |
| Film page: down and up between the rows of buttons; a series: buttons > seasons > episodes and back | a row at a time, in every look | simulated |
| Small picture: rect sent to the player = the open place in the page, nothing over it, also after full screen | yes, each look and language | simulated |
| Small picture: the inner edge of the frame round it = the picture's edge; the round corners of Glass | exact (4 and 12 px off in English before the fix) | simulated |
| Settings: the chosen row stays clear of the edge and of the fade | yes | simulated |
| Cut or overlapping texts, 28 screens per look and language | 0 | simulated |
| Long names, 10 accounts, an account with nothing in it, a phone of 2400x1080 | what does not fit ends with "…"; nothing runs over another text | simulated |
| JavaScript errors, AVPlay calls in a wrong state | 0 / 0 | simulated |
| 14 changes of the look with key presses: DOM nodes, listeners, memory | +16 / +0 / +0.2 MB | simulated |
| One step down in the channel list (script + layout, desktop) | original 0.5 ms, the others 0.6 - 1.3 ms | simulated |
| Glass, Marble, Silk in Chromium 69: 13 screens each in Arabic and in English | no errors; same layout as in a new Chromium | compared by eye |
| ... the place of the small picture is see-through there | all of it (Marble's brass edge covers 3 px on purpose) | measured |
| Glass, Marble, Silk in Chromium 61: 12 screens each in Arabic | no errors | compared by eye |
| Chromium 56 (Tizen 4) | the old engine did not start on the developer's machine | not tested |
| Stalker and M3U accounts: home, live, a film, a series | pass in the three new looks | simulated |
| Android page with a finger: every tile of the home screen, channels, categories, search, small picture, library, playing, settings, all seven looks | pass in Glass, Marble and Silk, Arabic and English | Android page in Chromium with a stand-in for the native player |
| Windows: the real `pc/StalkerTV.py` server, seven looks, 71 fonts and pictures | all load | PC server (on Linux) |
| The looks on the UA43TU7000 (for Android and Windows see 3.11.3) | the owner's photo of 3.11.0 showed no background, see 3.11.1 | not tested by the developer |

## Looks of the app (3.10.0)

`skins` in `tv/test/run.js`: each look, in Arabic and in English, with real key presses. `tv/test/audit.js` looks at the letters
themselves on every screen: cut above or below, over another text, outside the screen.

| Test | Result | Status |
|---|---|---|
| Update from a version without looks | the original look, small picture at 970,0,950,534 as in 3.9.2 | simulated |
| The original look, 37 screens in two languages, with and without history, against 3.9.2 | same pixels, except the new row in Settings and the corrected English subscription text | compared |
| Choosing a look with the arrows on its page; restart; an unknown name in the settings | applied at once and kept; unknown = original | simulated |
| Home screen: everything can be reached with the arrows | yes, in each look | simulated |
| Arrows left / right in the library and on a title's page move to that side | 31 presses per look and language, 0 wrong | simulated |
| Small picture: rect sent to the player = the open place in the page, nothing over it, also after full screen | yes, in each look and language | simulated |
| Cut or overlapping texts, 26 screens per look and language | 0 | simulated |
| JavaScript errors, AVPlay calls in a wrong state | 0 / 0 | simulated |
| 12 changes of the look: DOM nodes, listeners, memory | +0 / +0 / +0 MB | simulated |
| One step down in the channel list (script + layout, desktop) | original 0.3 - 0.5 ms, new looks 0.5 - 1.3 ms | simulated |
| Android page with a finger: account, channels, categories, search, small picture, library, playing, look | all pass in each look | Android page in Chromium with a stand-in for the native player |
| The looks on the UA43TU7000, on a phone and on Windows | — | not tested by the developer |

## Small picture of the channel list (3.9.2)

`display` in `tv/test/run.js`. The simulator follows what was reported for UN55TU7000 (Tizen 5.5): LETTER_BOX in a window
smaller than the screen = sound only. It also has a Tizen 9 mode (LETTER_BOX set after a small rect puts the rect back to the
whole screen).

| Test | Result | Status |
|---|---|---|
| 3.9.1 in this simulator | small picture not visible (fault reproduced) | simulated |
| HD and 4K channel: list → full screen → list, also in Tizen 9 mode | 970,0,950,534 → 0,0,1920,1080 → 970,0,950,534, always visible | simulated |
| Aspect settings in the small window | FULL_SCREEN in the window or in a computed rect inside it | simulated |
| 640x480 / 1920x800 / 720x576 in the small window | 4:3 / 2.4:1 inside it / fills it | simulated |
| PLAY/PAUSE on the list, 5 times | the 5 ways one after another, then the first again; saved for 4K channels apart | simulated |
| "Fix 4K picture" on | small window unchanged | simulated |
| The small picture on the UA43TU7000 | — | not tested by the developer |

## Screen fit (3.8.5)

`display` in `tv/test/run.js`. The AVPlay simulator refuses display modes Samsung does not document and rects outside
1920x1080 (unless told the TV takes 4K rects).

| Test | Result | Status |
|---|---|---|
| Preview / full screen rect | 970,0,950,534 / 0,0,1920,1080 | simulated |
| Full screen: fit / auto / fill / zoom / 16:9 / 4:3 / 21:9 | LETTER_BOX / AUTO_ASPECT_RATIO / FULL_SCREEN / FULL_SCREEN / full rect / 240,0,1440,1080 / 0,129,1920,823 | simulated |
| Undocumented display modes sent | 0 | simulated |
| Rect sent per channel change | 2 (at open, again after the first picture with the real size) | simulated |
| 4K fix on, TV refuses a 3840x2160 rect / takes it (the setting is gone since 3.11.2) | normal rect kept / 0,0,3840,2160 | simulated |
| The quarter-screen 4K picture on the UA43TU7000 | — | not tested by the developer |
