Stalker TV - Android (phone / tablet / Android TV)
===================================================
This folder is a complete Android project. You do NOT need Android Studio: GitHub builds the APK for you.

The finished, signed app: StalkerTV.apk on the "apk-build" branch of github.com/Abdozakaria222/stalkeriptv.
It is called "Stalker TV 3" and installs beside an older Stalker TV (see "Signing" below); later versions install over it.

Option A - build your own copy on GitHub (no installs, ~5 minutes)
 1. Create a free account on github.com and make a NEW repository (private is fine).
 2. Upload everything in this folder to it (drag the files in, keep the ".github" folder).
 3. Open the "Actions" tab -> "Build APK" -> wait for the green check.
 4. Open the finished run -> "Artifacts" -> download StalkerTV-apk -> unzip -> StalkerTV-debug.apk.
 5. Copy it to the phone / TV box and install it (allow "install unknown apps").

Option B - Android Studio: open this folder, press Run (or Build > Build APK).

Remote / keyboard: arrows, OK, Back, color keys, channel +/-, 0-9 all work.
Phone: tap = OK, swipe = move, Back button = back.
Same features as the TV app (EPG, subtitles, quality, screen fit...). Playback uses ExoPlayer (HLS, TS, MP4, MKV).
Note: some audio formats (AC3/E-AC3) depend on the device's decoder.
Internet subtitles: Settings -> Subtitles -> Internet subtitles (OpenSubtitles) - enter your free API key from opensubtitles.com
(API Consumers -> New Consumer). Text from the phone (add an account, or type in a search / text box on a TV box): the QR code opens a small page
(GitHub Pages of this repo) that encrypts the text on the phone with this device's own key and writes it to phone.txt
(branch "phone"); the app reads and decrypts it within about 15 seconds. One-time: Settings -> Pages -> Branch: main, /docs.
An optional GitHub token saved in that page makes sending one tap. Settings can switch this back to ntfy.
Speed (3.7.0): the channel list of each account is saved on the device and shows at once on the next start (it refreshes itself
in the background, at most every 15 minutes; the Blue key in the list forces a full reload). Quick CH+/CH- presses open only the
channel you stop on. A live channel that drops, ends or freezes reconnects by itself (3 tries). Settings -> Playback ->
"Start with the last channel" opens the last account and channel straight away. Settings -> Performance diagnostics shows
opening times, stalls, reconnects, cache use and server request times (no links, passwords or MAC).
3.8.0: M3U / M3U8 playlists (a link, or a file from the phone with the system file picker), account options on Yellow
(test, refresh the list, edit, default, delete) with the last connection on every card, and Settings -> Backup (save /
restore everything, optionally with a password). The account screen's settings (gear) also has backup and restore.
Signing: from 3.11.3 on every APK has the same key, so a new version installs over the old one and keeps your data. APKs up to
3.8.0 each had their own random key, and Android lets no other APK replace such an app. So the new app has its own id
(com.abdo.stalkertv3, "Stalker TV 3") and installs beside the old one. Moving the accounts, once: old app (3.8.0) -> Settings -> Backup ->
Save a backup (choose Downloads); new app -> "Restore a backup" on its first screen; then uninstall the old app.
The key is app/signing/stalkertv.p12.enc, locked with the STK_KEY_PASS repository secret (Settings -> Secrets and variables -> Actions).
Without the secret GitHub builds the APK unsigned (branch apk-unsigned) and it is signed with the same key outside GitHub. Keep the
password somewhere safe: if it is lost, a new key and another new app id are needed.
3.8.1: shared player code from the TV fix: while the player is jumping in a movie no other player command is sent until
the jump has finished (on the Samsung TV that froze the app); the Android player already answered jumps at once.
3.8.2: posters and logos: provider addresses like //host/x.jpg or /images/x.jpg are fixed, and a picture that fails over
https is tried over http before the letter is shown.
3.8.3: posters are read from every field providers use; when a list has none, the visible titles take it from their details.
3.8.4: pictures load a few at a time per server with an 8 s limit; a server that never answers is skipped.
3.8.5: shared code from the TV screen-fit fix; on Android "zoom" stays.
3.8.6: pictures from a picture server that does not answer come through wsrv.nl, a free image cache (it gets only the
picture's address, never your account server or login); Settings can turn it off.
3.9.0: posters by title: when a movie or series has no picture, or its picture server does not answer, the poster is looked up by
name and year (Cinemeta, TVmaze, Wikipedia; TMDB with your own free key). Only the name and year are sent; Settings can turn it off.
3.9.1: a moving background on a movie's or series' page: its wide pictures one after another. Settings -> "Title page background"
can also show silent scenes from the film itself (they use data and one of the subscription's connections) or the still picture.
3.10.0: looks: Settings -> "Look of the app": Original (default), Night, Bars, Poster. Applied at once; accounts and favorites stay.
3.11.0: three more looks: Glass, Marble, Silk. Seven to choose from, with a large picture of each on that page.
3.11.1: shared code from a TV fix (the looks' backgrounds were hidden behind the player on Samsung TVs).
3.11.2: shared code from a TV fix (4K channels in full screen on Samsung TVs).
3.11.3: everything of the TV version, checked on a running Android. With a remote (TV box, receiver) the app looks as on the Samsung TV: key hints,
no round buttons; the remote's Menu key opens the playback options; the first touch of a finger brings the phone layout back. Film scenes play
behind a title's page by default (on mobile data: pictures). "Restore a backup" on the first screen of a new install.
