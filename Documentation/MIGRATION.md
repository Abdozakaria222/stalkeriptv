# Upgrades, data and backup

## What is stored, and where

| Data | Key / place | Kept on update | In a backup |
|---|---|---|---|
| Accounts (Stalker / Xtream / M3U) | `localStorage.accounts` | yes | yes |
| Live favourites, last channel per account | `fav_<account>`, `lastCh_<account>` | yes | yes (favourites merged on restore) |
| Movie/series favourites, history, resume positions | `favm_`, `hist_`, `pos_` + account | yes | yes |
| Settings, language, relay, XMLTV URL, player engine, subtitle service logins | `prefs`, `lang`, `relay`, `xmltv`, `engine`/`aengine`/`pcplayer`, `os*` … | yes | yes |
| Account status, default account | `accMeta`, `defAcc` | yes | default yes, status no |
| Channel lists, guide, playlist movies/series | IndexedDB `stalkertv` (`live:`, `epg:`, `m3uv:`) | yes (rebuilt if missing) | no (caches) |
| M3U playlist chosen as a file | IndexedDB `m3ufile:<account>` | yes | no (choose the file again on a new device) |
| Phone-mailbox key, crash notes, run state | `ghKey`, `crash`, `lastErr`, `run` | yes | no (belong to this device) |

## Upgrading without losing anything

- **TV**: install the new `.wgt` over the old one, signed with the same certificate (Apps2Samsung: the same certificate
  profile as last time). Never uninstall first: uninstalling deletes the app's data. The app id has never changed.
  If the installer reports *author certificate not match*, stop: the old app was signed with another certificate.
- **Android**: install the new APK over the old one (same package `com.abdo.stalkertv`, same signing key from CI).
- **Windows**: the installer keeps the `profile` folder; the zip version keeps it if you unpack over the old folder.
  Moving from the zip folder to the installed folder: save a backup in the old one and restore it in the new one
  (or copy the `profile` folder).

The data format did not change in 3.7.0 / 3.8.0 (only keys were added), so no migration step runs.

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
