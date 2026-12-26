// Moving from the old app (3.8.0, its own id and a key of its own) to the new one, with the system's own file picker, the way the owner will do it.
// node drive.js android <out> <folder with old.apk and new.apk> ./move.js
'use strict';
var D = require('./drive.js'), say = D.say, sleep = D.sleep, ev = D.ev, tap = D.tap, shot = D.shot, path = require('path'), OLD = 'com.abdo.stalkertv', NEW = 'com.abdo.stalkertv3', DIR = process.argv[4];
D.setMode('tap');
function install(f) { try { say('install', f, D.adb('install', '-r', path.join(DIR, f)).toString().trim().split('\n').pop()); return true; } catch (e) { say('install', f, 'REFUSED', String(e.stderr || e.message).slice(0, 300)); return false; } }
function open(p) { D.sh('am start -W -n ' + p + '/com.abdo.stalkertv.MainActivity'); }
async function accounts() { return ev('JSON.stringify({n:window.__stalker.S.accounts.map(function(a){return a.name+"/"+a.type}),fav:Object.keys(window.__tv.Store.get("fav_a2",{})||{}).length,scr:window.__stalker.S.screen,ver:window.__tv.VER||"",last:window.__tv.Store.get("lastAcc",null)})'); }
(async function () {
  D.sh('rm -f /sdcard/Download/StalkerTV-backup*');
  /* ---- the old app with accounts in it ---- */
  install('old.apk'); open(OLD); await sleep(9000); await D.connect(OLD); await D.until('the old app is up', function () { return !!(window.__tv && window.__stalker); }, 40000);
  await ev(function (s) { localStorage.clear(); for (var k in s) localStorage.setItem(k, JSON.stringify(s[k])); return 1; }, (function () { var x = D.seed('', 'ar', '', ''); delete x.prefs.skin; return x; })());
  await sleep(9000); D.sh('am force-stop ' + OLD); await sleep(1500); open(OLD); await sleep(8000); await D.connect(OLD); await D.until('the old app is up again', function () { return !!(window.__tv && window.__stalker); }, 40000); await sleep(1500);
  say('OLD', await accounts()); await shot('move-1-old');
  /* ---- can the new one replace it? no: that is why it has an id of its own ---- */
  /* ---- save a backup: accounts screen, connection settings, save; then the system's picker ---- */
  await tap('#s-accounts [data-act="settings"]'); await sleep(1200); await shot('move-2-old-settings'); await tap('#s-form [data-act="bk-export"]'); await sleep(1200); await shot('move-3-old-save');
  await tap('#s-form [data-act="save"]'); await sleep(4000); await shot('move-4-picker'); if (!(await D.tapUi(/^save$/i, 30000))) await shot('move-4-NOT');
  await sleep(4000); say('files', D.sh('ls -la /sdcard/Download /sdcard/Documents 2>&1').replace(/\s+/g, ' ')); await shot('move-5-saved');
  /* ---- the new app beside it ---- */
  D.sh('input keyevent 3'); await sleep(1500); install('new.apk'); say('installed', D.sh('pm list packages | grep abdo').replace(/\s+/g, ' ')); open(NEW); await sleep(9000);
  await D.connect(NEW); await D.until('the new app is up', function () { return !!(window.__tv && window.__stalker); }, 40000); await sleep(1500); say('NEW', await accounts()); await shot('move-6-new');
  await tap('[data-act="restore"]'); await sleep(5000); await shot('move-7-picker');
  if (!(await D.tapUi(/^StalkerTV-backup/, 15000))) { await D.tapUi(/^(show roots|roots)$/i, 8000); await sleep(1500); await D.tapUi(/^downloads$/i, 8000); await sleep(2500); await shot('move-7b-picker'); await D.tapUi(/^StalkerTV-backup/, 15000); }
  await sleep(7000); await D.connect(NEW); await D.until('the accounts are here', function () { return !!(window.__stalker && window.__stalker.S.accounts.length >= 2); }, 25000); say('NEW', await accounts()); await shot('move-8-restored');
  /* ---- the old one goes, the new one is updated ---- */
  await sleep(8000); say('uninstall old:', D.sh('pm uninstall ' + OLD).trim()); install('new.apk'); open(NEW); await sleep(9000); await D.connect(NEW); await D.until('the new app is up', function () { return !!(window.__tv && window.__stalker); }, 40000); await sleep(1500); say('NEW', await accounts()); await shot('move-9-after');
  say('certificate', D.sh('dumpsys package ' + NEW + ' | grep -E "versionName|versionCode|signatures|pkgFlags" ').replace(/\s+/g, ' '));
  /* ---- and it plays ---- */
  await tap('[data-id="a2"]'); if (await D.scr('hub', 40000)) { await sleep(2500); await shot('move-10-hub'); await tap('[data-act="live"]'); await D.scr('browse'); await D.plays(60000); await sleep(4000); await shot('move-11-live'); }
  say('page errors', D.errors.length, D.errors); await sleep(500); process.exit(0);
})().catch(async function (e) { say('FAILED', String(e.stack || e)); await shot('move-FAILED').catch(function () {}); await sleep(500); process.exit(1); });
