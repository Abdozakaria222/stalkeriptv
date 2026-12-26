# Project status

Last update: 2026-12-26 · version 3.11.3

## Decision (2026-12-07)

The "complete rebuild" brief assumed the source code was lost. It is not: this repository holds the full source of all
three builds, so nothing had to be decompiled. The owner chose to **evolve the existing app** instead of a native rewrite:
one shared ES5 code base (TV web app = Android WebView UI = Windows app window), platform-specific players and shells.
Reasons: every feature reaches the three platforms at once, no working feature is lost, and the Tizen app has to be a web
app anyway. A native Kotlin/Compose or C#/WPF rewrite stays possible later; the protocol logic (Stalker, Xtream, M3U,
XMLTV) is isolated enough to port.

## Phases

| # | Phase | State |
|---|---|---|
| 1-3 | Analysis of the three builds, feature inventory, recoverable data | done (source available; data kept in place) |
| 4 | Backup and migration strategy | done: backup/restore file (+ password), TV accounts as QR, installs keep the app id |
| 5 | Architecture | kept: shared core + platform shells (see README) |
| 6 | Connection modules: Xtream, Stalker, **M3U/M3U8** | done (M3U new in 3.8.0) |
| 7 | Unified content/data layer | done: one client interface (`connect, genres, channels, link, epg, vodCats, vodPage, vodInfo, seriesInfo, vodLink`) for the three types; IndexedDB caches |
| 8-10 | Android / Tizen / Windows apps | existing apps updated; Windows installer added |
| 11 | Players | AVPlay lifecycle work (3.7.0), ExoPlayer/libVLC, VLC/ffmpeg |
| 12 | UI and navigation | connection manager on the accounts screen; remote navigation re-tested |
| 13 | Tests and optimisation | TV: simulated; Android and Windows: run on emulators and a real Windows by CI (3.11.3, see Documentation/TESTING.md); the owner's own devices are his |
| 14 | Packages and documentation | 3.11.3 wgt, signed APK, Windows zip + installer, this documentation |

## Done in 3.11.3 (2026-12-26)

- "Now apply everything of the latest version to the Android and the PC version" (the owner; the last APK and PC package he had were 3.8.0).
  The shared code was in both already. What was missing: an APK that can be installed next to or over an older one, and a look at both on their own
  systems. Both now ran on GitHub's machines for the first time: Android 14 (a phone, by touch) and Android 9 (a TV box, by remote) in
  emulators, and a real Windows, each with a test server that sends real live channels (HD, 4K, 4:3) and films, with pictures of the
  screen in every look. What that showed is fixed:
  - Android: "Restore a backup" brought the data back but the app did not start again with it. A WebView without a WebViewClient refuses the
    page's own reload. It has one now, which lets only the app's own pages in, and starts the screen again when a weak box ends the page.
  - Android with a remote: the phone layout (round buttons, larger phone texts, no key hints) also showed on TV boxes that claim to have a
    touch screen. Now the hand used last decides: an arrow key gives the TV layout, a finger the phone layout. The remote's Menu key opens the
    playback options (most box remotes have no yellow key), and the first press after the start is no longer lost.
  - Android, original look: Android's own Arabic letters stand in lines 1.7 times their size, so in the channel list a programme ran into the next
    channel's name, on phones and on boxes. It uses Almarai now (already in the package), with a compact line height. Black instead of dark blue
    beside a picture that does not fill the screen.
  - Android and Windows: texts that speak of the Samsung TV say what is true for them. Names under the phone's posters no longer touch the picture.
  - Windows: the app's own server took 5 waiting connections, and Windows refuses the sixth, so a page could start without one of its files.
    It takes 128. The small picture has the round corners of Glass and leaves the small signs under it free.
- Android signing: every APK up to 3.8.0 had a throw-away key, and Android lets no other APK replace such an app. The new app has its own id
  (`com.abdo.stalkertv3`, "Stalker TV 3") and one fixed key, so it installs beside the old one and nothing is lost; from here on versions install over it.
  It is a release build (not debuggable). Steps in Documentation/MIGRATION.md.
- A new install shows "Restore a backup" beside "Add account" on its first screen (Android, Windows).
- Film scenes behind a title's page are the default on Android and Windows too; on mobile data Android shows the pictures.
- Found on the Android 9 box, whose browser engine is the TV's (Chromium 69), and fixed on the TV too: in the new looks a name inside a sentence of the
  home screen was written backwards ("DH" for HD, "vtpix" for xiptv). The isolation marks used there (U+2068) are unknown to that engine; embedding marks are not.
- Also on the TV: a long Latin name in the Arabic interface was cut at its beginning (info bar and film bar, favourites, "continue watching"), now at its end;
  the Save button of forms in Silk was stretched; "Add account" was hard to read when chosen in Glass, Marble and Silk.
- CI: without the `STK_KEY_PASS` secret the APK is built unsigned (branch `apk-unsigned`) instead of failing, and is signed with the same key outside GitHub.

## Done in 3.11.2 (2026-12-25)

- "The 4K channel zooms by itself" (the owner, with two photos): the TV showed the top left quarter of the picture at twice its size.
  That is what the setting "Fix 4K picture" (3.8.5, for the quarter-screen picture of 3.8.4) does on his TV: it sent the rect in
  3840x2160 as soon as the size of the video was known, 0.4 s after the first picture, and Samsung counts rects in 1920x1080. Whether
  the setting was on is not known from the photos; it is the only place in the app that doubles the rect.
- The setting is gone, and an old "on" is not looked at. A 4K picture in full screen is placed the way the small one is: FULL_SCREEN,
  then the rect in 1920x1080 (a film in another shape gets its own rect). After the first picture the rect is sent again, and when it is
  the same one, a slightly smaller one goes first, for a TV that skips an equal rect.
- For a TV that differs: playback options in full screen (yellow key) → "Another way to show it (1 of 4)", only while 4K plays. The menu
  stays open, so the picture beside it shows what each way does; the way is kept for 4K (`fuU`).
- Simulator: a TV that takes a 3840x2160 rect shows the picture cut, and that counts as a fault in every scenario. 3.11.1 with the old
  setting on fails it the way the owner described (whole at first, cut after the first picture); 3.11.2 passes.

## Done in 3.11.1 (2026-12-25)

- The owner's photo of Silk on his TV: the settings page was black with dark letters; the satin was not there. The cause: on a Samsung TV
  the player's `<object>` (`#avplayer`) covers the whole screen and is a hole, so whatever lies under it is not seen, and the page's
  background layer (`#bg`) lay under it. His older photos show the same in the original look: the library, which paints its own ground
  above the player, is navy there; the settings page, which only has `#bg`, is black.
- So 3.10.0 and 3.11.0 showed every look without its background on the TV, except on the live list and the title page: Glass without the
  Nile, Marble and Silk black, Poster without the rays. Now `html.sk #bg` lies above the player's object (`z-index:1`, still under
  everything else). `body.vid` hides it while a channel or a film plays, as before.
- The original look keeps the black the owner is used to: its navy `#bg` still lies under the player on the TV. One line would show it.
- The tests did not know about the hole. They do now: the pictures are taken with the player's object opaque, and `ground()` in
  `tv/test/run.js` fails when a page's ground lies under it (3.11.0 fails: Poster on 21 screens in each language).
- The backgrounds of Glass, Marble and Silk have colours under their pictures, taken from the pictures, so a picture that does not come
  leaves a readable page. The backgrounds are WebP now.

## Done in 3.11.0 (2026-12-25)

- Three more looks, asked for by the owner after he saw their pictures ("add the three and leave me free to choose among the six"):
  **Glass** (`glass`: frosted panes over the Nile at dusk), **Marble** (`marble`: green marble, brass, arches) and **Silk**
  (`silk`: pearl satin, ruqaa writing, a ribbon for what is chosen). With Original, Night, Bars and Poster there are seven. Nothing
  changes after an update until another look is chosen; the four earlier looks are the same pixel for pixel, apart from the page
  where the look is chosen.
- That page is a list now, with a large picture of the look you stand on beside it. OK applies it at once.
- The three share the pages of the live list, the title and the settings (`mat()` in `js/skins.js`) and differ in their home
  screens. Frames, plates and ribbons are 9-slice pictures (`border-image`), so they fit any size. Real blur does not exist on TVs
  before Chromium 76, so the glass shows a blurred copy of the wallpaper, or of the title's picture drawn small on a canvas.
- Their home screens have their own arrows (`move()` in `js/skins.js`): to what lies straight ahead, or nowhere. On a film's page,
  where a look has the buttons in rows (Bars too), up and down go between the rows.
- Settings: in these looks the row that does not fit whole fades away, and the chosen row stays clear of the edge.
- Checked in the browser engine of the owner's TV (Chromium 69, from Electron 4) and in Chromium 61, not only in a new one. Found
  there and fixed: the frame round the small picture was not drawn, and the ruqaa font's spaces were too wide.
- New fonts: Zain, Reem Kufi, Almarai, Aref Ruqaa, El Messiri (SIL Open Font License, `tv/fonts/OFL.txt`). The pictures are our own
  drawings. The `.wgt` grew from 1.1 MB to 2.7 MB.
- Windows version: `.webp` pictures are sent with their own type.

## Done in 3.10.0 (2026-12-25)

- Looks of the app, asked for by the owner after he saw three designs ("an option to change the skins"): Settings → Look of the
  app, four cards with a picture of each: **Original** (`classic`, the default, unchanged), **Night** (`night`), **Bars** (`bars`)
  and **Poster** (`poster`). OK applies it at once, on every screen, on the three platforms. It is `prefs.skin`, so it is kept on an
  update and in a backup. After an update nothing changes until another look is chosen.
- `tv/css/skins.css` holds the styles (everything under `html.sk`), `tv/js/skins.js` the markup that differs: the home screen, the
  live list, the title's page (names made to fit, without the "EN - ... FHD" around them) and the ground around the small picture.
  Ids, `data-act` values and keys are the same as in the original look, so the players, lists and timers did not change.
- The small live picture has its own place in each look (`SPOT` in `app.js`). The rect sent to the player and the open place in the
  page come from the same numbers. The 5 ways to place it (PLAY/PAUSE on the list) work as before.
- In Arabic the lists are on the right in the new looks, in English everything is mirrored, the arrows too.
- Fonts are in the package (`tv/fonts`, SIL Open Font License, `OFL.txt`): Alexandria, IBM Plex Sans Arabic, IBM Plex Mono, Lalezar,
  Vazirmatn. Pictures are our own drawings (`tv/img`). The `.wgt` grew from 0.13 MB to 1.1 MB.
- The home screen of the new looks uses the history, else the titles the library last showed as "recently added"
  (`new_movie_<account>`, `new_series_<account>`). It asks the server only for the wide picture of a title in the history.
- Also fixed: the English interface said "باقي" before the days left of the subscription.

## Done in 3.9.2 (2026-12-23)

- The small picture of the channel list was gone on the owner's TV: sound only (his photo, a 4K channel). A fault of 3.8.5,
  which changed "fit" to LETTER_BOX for both windows. Another developer reported the same on a TV of this series
  (UN55TU7000, Tizen 5.5): LETTER_BOX in a window smaller than the screen shows no picture while the sound plays
  (teng-lin/nsh-platform-tizen, pull request 1, `runtime/avplay.js`).
- The small window now uses FULL_SCREEN (it fills the window), set before the rect; full screen keeps LETTER_BOX, set after the
  rect. So LETTER_BOX never meets a small rect, also while switching. 4:3 (square pixels) and wide films keep their shape in the
  small window; 720x576 fills it, because its shape is not known.
- PLAY/PAUSE on the channel list goes to the next of 5 ways to place the small picture and keeps it, apart for 4K and other
  channels, because TVs differ and an app cannot see what the TV draws. Key hint on the list (Samsung TV only).
- "Fix 4K picture" now belongs to full screen only: in the small window its doubled position could be off the screen.
- Simulator: LETTER_BOX in a small window, or a rect off the screen, is reported as "picture not visible" in every scenario.
  3.9.1 fails that check, 3.9.2 passes.

## Done in 3.9.1 (2026-12-23)

- A moving background on a title's page (`tv/js/scenes.js`), asked for by the owner ("the trailer playing behind the page, even
  faint, or scenes instead of the picture"). On the Samsung TV the page shows scenes of the film itself, or of a series' first
  episode: 4 scenes of 10 s, silent and dimmed, 1.5 s after the title's details are here. Before, between and after them it
  shows the title's wide pictures, one every 7 s, when it has two or more.
- Why not the trailer: trailers are YouTube videos, and YouTube allows nothing in front of its player. Why not AVPlay: it has no
  mute (Tizen mutes the whole TV). So the scenes play in a muted HTML5 `<video>`; Samsung says a `<video>` and AVPlay cannot
  play at the same time, so it is removed and 400 ms pass before AVPlay opens anything.
- It gives way: no film is opened when the subscription's connections are all in use (asked from the server for each title),
  for 4K / HDR titles or above 16 Mbit/s, when the player is still busy, or after the title was played from its page. After 3
  films that did not start, a stop that took over 1.5 s, or a title refused right after its scenes, the rest of the run shows
  pictures. When the server refuses the title because it still counts the scenes' connection, the player tries again by itself
  (after 2.5 s, then 6 s); the second time that happens, scenes stay off for that account.
- The setting changes itself to pictures, with a message, when the app died or a stop froze it twice while scenes were on, or
  when none of the first 6 films played on that TV.
- Setting "Title page background": scenes from the film (the TV's default) / moving pictures (the default on Android and Windows) /
  still picture. Diagnostics row with films played / failed, time to the first scene, longest stop and the last reason.
- Pictures come from the provider's `backdrop_path` (all of them now, also when it is a text instead of a list), episode stills,
  TMDB (own key), metahub (background; episode stills of a series with an IMDb id).
- A movie resumed from the home screen: Back now shows its page with the plot and details.

## Done in 3.9.0 (2026-12-23)

- Posters by title (`tv/js/posters.js`). The owner's diagnostics on 3.8.6: the image cache did not bring the provider's
  pictures either (wsrv.nl: 0 loaded, 6 without an answer in 15 s; 152 pictures failed in all). So the app no longer depends
  on the provider's picture server: when a movie or series has no picture, or its picture server does not answer, the poster
  is looked up by the title's name and year, as paid IPTV apps do. Sources, in order: TMDB (only with the owner's own free
  key), Cinemeta (Stremio's public title list, IMDb ids; pictures from images.metahub.space), TVmaze (series), Wikipedia +
  Wikidata (Arabic titles, and a second chance for the rest). None but TMDB needs a key. Setting, on by default.
- The name is cleaned first (`EN - `, `|AR-SUB|`, `[4K]`, `S02`, `.1080p.WEB-DL`, "film" / "series" in Arabic ...). A poster is
  taken only when the name is the same and the year fits (a film: up to 1 year apart; a series: inside its years). No match
  means the tile keeps its letter: nothing is guessed.
- Titles not found by name ask the provider's details (`get_vod_info`), which may hold the original name, an IMDb id or a TMDB
  id; without a TMDB key, Wikidata turns the TMDB id into an IMDb id. What was found is kept 60 days (IndexedDB `posters`),
  "not found" 5 days.
- A provider's picture that is not there after 2.5 s no longer holds its tile: the title is looked up meanwhile, and the
  poster found takes over. A server that is late for more than about a quarter of its pictures goes after the posters found by
  name (remembered 2 days); one that never answered (remembered 7 days), or let 4 in a row hang (for this run), is not asked
  for tiles any more, http and https together.
- Such a server is asked in the background for one picture with a 45 s limit over https and http; if one arrives, it is used
  again with the time it needs. The diagnostics page shows the result (DNS, https, http), so one photo tells whether it is down.
- The title page: a bigger poster and a wide background by name when the provider's do not load.
- Only the title's name and year are sent to these sites, never an address, account or login. The DNS check of a picture server
  that stopped answering (dns.google) gets its host name, and is not made for the account's own server.
- Performance diagnostics: the picture numbers are grouped, come first when pictures failed, and the page shows the version.

## Done in 3.8.6 (2026-12-23)

- Posters through an image cache. The owner's diagnostics on 3.8.5: the provider's picture server (a host of its own, not
  the account server) answered none of the TV's requests (0 loaded, 5 no answer, 12 skipped), and the titles' details gave
  no other picture. Now, when a picture server does not answer the TV, the picture is asked from wsrv.nl, a free public
  image cache and resize service, which fetches it, makes it the tile's size and caches it. That server is remembered for
  7 days, so on the next start its pictures go to the cache first and show at once. The setting "Pictures through wsrv.nl
  when the server is slow" (on by default) turns this off.
- What the cache gets: only the picture's address. Never an address on the account's own server, one with a login, key,
  MAC, token or signature parameter, one holding the account's user name, password, MAC or serial, one on the home
  network, or one with a user name before the host.
- Each address now gets 6 s (15 s through the cache), and a picture server is skipped after 2 tries without an answer
  (was 8 s and 3). The cache is also tried over http as the last fallback.

## Done in 3.8.5 (2026-12-22)

- Screen fit on the Samsung TV. The owner saw a 4K channel in full screen drawn in the top-left quarter of the screen. Samsung
  documents three display modes only (LETTER_BOX, FULL_SCREEN, AUTO_ASPECT_RATIO); "zoom" used the undocumented
  CROPPED_FULL. Now: fit = LETTER_BOX (Samsung's documented way to fit), a separate "auto by the TV" = AUTO_ASPECT_RATIO,
  stretch and 16:9 / 4:3 / 21:9 = FULL_SCREEN in a computed rect. Samsung's player cannot crop for apps (setVideoRoi is
  signage only), so "zoom" is not offered on the TV and a saved "zoom" acts as stretch; Android and Windows keep it.
- The rect and mode are sent again once the stream plays (after the first picture, with its real size from
  getCurrentStreamInfo) and when AVPlay reports a resolution change.
- Setting "Fix small 4K picture" (off by default): for 4K video the rect is sent in 3840x2160; if the TV refuses it, the
  normal rect stays.
- Performance diagnostics: the display rect, mode, the video's size and whether the 4K fix applied.

## Done in 3.8.4 (2026-12-22)

- Picture loader. On the owner's TV most posters of one provider never loaded and never failed either (diagnostics:
  4 loaded, 0 failed, 19 443 of 20 287 titles listed with a `stream_icon`): requests to its picture server hung, and the
  fallbacks only started on an error. Now a picture gets its address only when a slot is free (3 per server, 6 in all, in
  screen order), each address gets 8 s and is then cancelled, and a server that has answered nothing after 3 tries is
  skipped, so the other addresses (https, the account's relay when one is set up, the title's details) are tried at once.
- Performance diagnostics: per picture server loaded / no answer / refused / skipped / average time; whether the account
  server is reached directly or through the relay.

## Done in 3.8.3 (2026-12-22)

- Posters: read from every field providers use (Xtream `stream_icon`, `cover`, `cover_big`, `movie_image`...; Stalker
  `screenshot_uri`, `pic`, `cover`...), then from any field whose value looks like a picture address. When a list entry has
  none, the visible titles (8 at a time, one request after another) and the focused one take it from the title's details
  (Xtream `get_vod_info`).
- A picture that fails every way (its address, the other scheme, the provider's size) is replaced by the poster from the
  title's details when there is one; the detail screen also falls back to the details' poster and backdrop.
- An http picture address without another port is also tried over https (a server that moved to https).
- Stalker genre: read from `genres_str` as well.
- Performance diagnostics: how many listed titles came with a picture and from which field, and the names of the picture
  fields of those that came without one.

## Done in 3.8.2 (2026-12-22)

- Posters, covers and channel logos: one helper builds every picture. It fixes the forms providers send (protocol-relative
  `//host/x.jpg`, a path on the server `/images/x.jpg`, `host/x.jpg` without a scheme, spaces around it; on the TV the first
  two resolved against the app package and never loaded), only resizes real TMDB addresses, and on an error tries the same
  address over http (a host the TV cannot reach over https), then the address as the provider gave it, before the letter.
- Performance diagnostics: pictures loaded, loaded over http, failed, and the host of the last one that failed.

## Done in 3.8.1 (2026-12-21)

- TV: jumping forward or back in a movie or an episode no longer freezes the app. Samsung's AVPlay reference says that
  while a seek runs "other APIs are blocked until one callback fires". The app still called AVPlay during seeks (the
  subtitle track list, pause, stop on Back, and an 8 s timer that sent the next seek anyway), so on a slow server the remote
  did nothing for as long as the server took. Now nothing touches AVPlay until the seek has ended: pause, Back, the next
  movie, subtitle and picture-size changes wait and run right after it. The remote keeps working and Back leaves at once.
- Jumps land where they were asked to: time updates that still carry the old position during a seek no longer pull the
  next target back.
- Resuming a movie where it was left uses an asynchronous seek (it was a synchronous one).
- Movies and series: resume buffer 8 s with fast start, 12 s without (was 15 / 30 s), since a seek has to refill it, and
  AVPlay's buffering timeout 10 s (default 20 s).
- Performance diagnostics: number of jumps, last and longest jump, commands that waited for a jump.

## Done in 3.8.0

- M3U / M3U8 accounts: URL (all platforms) or a local file (Android, Windows); time-sliced parser (120 000 entries tested),
  `#EXTM3U url-tvg`, `#EXTINF` tvg-id / tvg-name / tvg-logo / group-title / tvg-chno, `#EXTGRP`; live / movies / series
  (by `/movie/`, `/series/`, video extensions, `SxxEyy`); duplicates (same URL) skipped and counted; ids stay the same
  when the provider reorders the list, so favourites and history survive a refresh.
- Connection manager: type badge, default account (★), last connection / refresh / error on each card; options menu with
  test, refresh (without opening), edit, default, delete.
- Backup / restore (all keys except caches and device-only keys), optional password, merge on restore (no deletion).
- Credentials masked in Windows logs, crash notes and diagnostics.
- Fix: guide rows stayed empty for up to 10 minutes when the XMLTV file finished loading after the rows were drawn (3.7.0).
- Windows installer (Inno Setup, per user).
- Android: one fixed signing key in CI (`app/signing/stalkertv.p12.enc` + `STK_KEY_PASS` secret). Earlier builds each had a
  random debug key, so a new APK could not be installed over an old one.

## Open / next

- Platform-specific layouts (a desktop layout for mouse/keyboard, a phone layout beyond the current touch support).
- Custom channel order, playlist editing inside the app (today: edit the account, refresh).
- Secure storage of credentials at rest (Android Keystore / Windows DPAPI; Tizen web apps have no keystore).
- Windows: mouse support (today: keyboard only).
- `#EXTVLCOPT` / `#KODIPROP` headers (user-agent, referrer, DRM) are ignored; AVPlay has no per-stream header API we rely on.
- Real-device verification of everything marked "simulated" in Documentation/TESTING.md.
