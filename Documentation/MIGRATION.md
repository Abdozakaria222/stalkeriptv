# Upgrades, data and backup

## What is stored, and where

| Data | Key / place | Kept on update | In a backup |
|---|---|---|---|
| Accounts (Stalker / Xtream / M3U) | `localStorage.accounts` | yes | yes |
| Live favourites, last channel per account | `fav_<account>`, `lastCh_<account>` | yes | yes (favourites merged on restore) |
| Movie/series favourites, history, resume positions | `favm_`, `hist_`, `pos_` + account | yes | yes |
| Settings (with the chosen look), language, relay, XMLTV URL, player engine, subtitle service logins, TMDB key | `prefs`, `lang`, `relay`, `xmltv`, `engine`/`aengine`/`pcplayer`, `os*`, `tmdbKey` … | yes | yes |
| Account status, default account | `accMeta`, `defAcc` | yes | default yes, status no |
| Channel lists, guide, playlist movies/series | IndexedDB `stalkertv` (`live:`, `epg:`, `m3uv:`) | yes (rebuilt if missing) | no (caches) |
| Newest titles for the home screen of the new looks | `new_movie_`, `new_series_` + account | yes | no (cache) |
| Posters found by title | IndexedDB `stalkertv` (`posters`) | yes (looked up again if missing) | no (cache) |
| Picture servers that do not answer / need more time | `imgSlow`, `imgVia` | yes (7 days) | no (belong to this device) |
| How the moving background behaves on this device | `scRun`, `scBad`, `scNo`, `scTry`, `scW` | yes | no (belong to this device) |
| How the small picture, and 4K in full screen, is placed on this TV; finger or remote (Android) | `smH`, `smU`, `fuU`; `finger` | yes | no (belong to this device) |
| M3U playlist chosen as a file | IndexedDB `m3ufile:<account>` | yes | no (choose the file again on a new device) |
| Phone-mailbox key, crash notes, run state | `ghKey`, `crash`, `lastErr`, `run` | yes | no (belong to this device) |

## Upgrading without losing anything

- **TV**: install the new `.wgt` over the old one, signed with the same certificate (Apps2Samsung: the same certificate
  profile as last time). Never uninstall first: uninstalling deletes the app's data. The app id has never changed.
  If the installer reports *author certificate not match*, stop: the old app was signed with another certificate.
- **Android**: up to 3.8.0 every APK was signed with its own throw-away key, so Android refuses to install any other APK over
  it, and uninstalling first deletes its data. From 3.11.3 on the app has an id of its own (`com.abdo.stalkertv3`, "Stalker TV 3")
  and one fixed key (SHA-256 `64:F0:18:DC:…:A3:3B`), so it installs **beside** the old app and later versions install over it.
  Moving to it happens once, and nothing is lost on the way:
  1. install the new APK; the old app stays as it is;
  2. old app (3.8.0): Settings → Backup → Save a backup, in a folder you choose (Downloads). Older versions have no backup: open
     Edit on each account to see its data;
  3. new app: "Restore a backup" on its first screen (it is there while no account is added; later it is under accounts screen → ⚙ and
     Settings → Backup), and choose that file;
  4. when the accounts are there, uninstall the old app.
  The key is `app/signing/stalkertv.p12.enc`, unlocked by the `STK_KEY_PASS` repository secret. Without the secret GitHub builds the APK
  unsigned (branch `apk-unsigned`), and it is signed with the same key elsewhere; the signed one is on the `apk-build` branch.
- **Windows**: your data is the `profile` folder next to `StalkerTV.exe`. Unpacking a new zip over the old folder keeps
  it, and so does installing a new version with the installer over an earlier install.
  Moving from the zip folder to the installer (installed to `%LOCALAPPDATA%\Programs\StalkerTV`): from 3.8.0 on, save a
  backup in the old folder and restore it in the installed app. Coming from 3.7.0 or older (no backup button yet): close
  the app, install, then copy the old `profile` folder into the install folder before the first start.
  The installer is not code-signed, so Windows SmartScreen may warn: *More info → Run anyway*.

The data format has not changed since 3.7.0 (only keys were added), so no migration step runs.

## Backup and restore

- Settings → Backup → **Save a backup** (Android, Windows): `StalkerTV-backup-YYYYMMDD-HHMM.json`.
  Optional password: AES-GCM-256, key from PBKDF2-SHA256 (150 000 rounds, random salt); without it the file is readable
  JSON and contains your logins, so keep it private.
- **Restore a backup** (also on the accounts screen → ⚙): accounts are added (an account with the same server and login
  is kept once), favourites are merged, other settings come from the backup. Nothing is deleted. The app reloads.
- **TV**: no files on the TV, so "Your accounts as QR codes" shows one QR per account in the text format that
  "Add from phone" understands (`server / user / pass`, `portal / mac`, `m3u: URL`). Scan and keep the text; to restore,
  send it from the phone page. File playlists cannot be shown this way.
- Manual import: any account can also be typed on the phone page or entered in the form.
