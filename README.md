# Stalker TV

One IPTV app for three platforms, from one shared code base:

| Platform | What it is | Player | Build |
|---|---|---|---|
| Samsung Smart TV | Tizen web app (`.wgt`), Tizen 4.0 and newer | Samsung AVPlay (HTML5 `<video>` as fallback) | `bash tv/build-wgt.sh` (also GitHub Actions → `tv-build` branch) |
| Android (phone, tablet, Android TV, TV boxes) | Android app, the shared UI in a WebView + native players | AndroidX Media3 ExoPlayer or libVLC (switchable) | GitHub Actions `Build APK` → `apk-build` branch |
| Windows | Python launcher + local server, the shared UI in an app window or your browser | VLC inside the window, or ffmpeg | GitHub Actions `Build PC` → `pc-build` branch (zip + installer) |

The shared UI and all the IPTV logic live in `tv/js` and `tv/css` (plain ES5 so it runs on 2018+ Samsung TVs).
`tv/sync-shared.sh` copies them into the Android (`app/src/main/assets/www`) and Windows (`pc/app`) versions.

## Connection types

| Type | What you enter | Live TV | Movies / Series | Guide (EPG) |
|---|---|---|---|---|
| Stalker / Ministra portal | portal URL + MAC (optional serial / device ids) | ✓ | ✓ | portal guide, XMLTV fallback |
| Xtream Codes | server + username + password | ✓ (TS or HLS) | ✓ | `get_short_epg`, provider `xmltv.php`, or your XMLTV |
| M3U / M3U8 playlist | playlist URL, or a file on the device (Android, Windows) | ✓ | ✓ (from `/movie/`, `/series/`, video file links) | XMLTV from the playlist's `url-tvg`, or your own URL |

Accounts screen: Yellow (or Red / Info) on an account → Open, Test connection, Refresh the list, Edit, Set as default, Delete.
Each card shows the type, ★ for the default account and the last connection / list refresh.

## Looks

Settings → Look of the app: Original (default), Night, Bars, Poster, Glass, Marble, Silk. The choice is applied at once and kept with the settings.
Fonts: `tv/fonts` (SIL Open Font License, see `tv/fonts/OFL.txt`).

## Data and backup

- Accounts, favourites, history and settings: `localStorage` of the app (never sent anywhere).
- Channel lists and the guide are cached per account in IndexedDB (shown at once, refreshed in the background).
- Settings → Backup: one JSON file with everything (optionally AES-GCM encrypted with a password; PBKDF2-SHA256, 150 000 rounds).
  On the TV (no files) each account is shown as a QR code that "Add from phone" understands.
- Logs and diagnostics never contain passwords, tokens or MAC addresses.

## Outside services for posters

Used for a movie or series without a picture, or whose picture server does not answer, and for the wide pictures behind a
title's page. They can be turned off in Settings.

| Service | What it gets | When |
|---|---|---|
| Cinemeta + images.metahub.space, episodes.metahub.space (Stremio) | the title's name (IMDb id for the pictures; season and episode number for episode stills) | first, no key |
| [TVmaze](https://www.tvmaze.com) (data CC BY-SA) | the series' name | series Cinemeta does not have |
| Wikipedia, Wikidata | the title's name or TMDB id | Arabic titles; the rest as a last try |
| TMDB | the title's name, with your own free API key | only when you enter a key. This product uses the TMDB API but is not endorsed or certified by TMDB. |
| wsrv.nl | the picture's address (never one on the account's server or with a login in it) | last |
| dns.google | the host name of a picture server that stopped answering (never the account's server) | the check shown in the diagnostics |

## Repository

```
tv/            TV app = the shared code: js/, css/, fonts/, img/, config.xml, build-wgt.sh, test/ (AVPlay simulator, mock servers, scenarios)
app/           Android project (MainActivity.java: players, network bridge, file picker)
pc/            Windows version (StalkerTV.py + app/)        pc-ci/  CI helpers (installer.iss, test media)
docs/          GitHub Pages: the phone page used by "Add from phone"
Documentation/ COMPATIBILITY.md, TESTING.md, MIGRATION.md      PROJECT_STATUS.md  progress and decisions
```

See `tv/README.md` for building and signing the `.wgt`, and `Documentation/` for the compatibility matrix and test results.
