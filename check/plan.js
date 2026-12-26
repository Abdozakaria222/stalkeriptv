// what is done with the app; see drive.js
'use strict';
var D = require('./drive.js'), say = D.say, sleep = D.sleep, ev = D.ev, key = D.key, tap = D.tap, choose = D.choose, shot = D.shot, scr = D.scr, plays = D.plays;
/* the live list with its small picture, then full screen, the menu, and channels of other sizes */
async function liveTour(n, long) {
  await choose('[data-act="live"]'); await scr('browse'); await plays(); await sleep(2500); await shot(n + '-live-hd');
  if (long) { await D.number(12); await sleep(3500); await shot(n + '-live-4k'); await D.number(13); await sleep(2500); await shot(n + '-live-sd'); await D.number(10); await sleep(2500); }
  if (D.KIND === 'android' && MODE() === 'tap') { var r = await ev(function () { var P = window.__tv.PREV, k = window.__tv.scale(), a = document.getElementById('app').getBoundingClientRect(), d = devicePixelRatio; return [Math.round((a.left + (P.x + P.w / 2) * k) * d), Math.round((a.top + (P.y + P.h / 2) * k) * d)]; }); D.tapAt(r[0], r[1]); } else await key('ok');
  await scr('full'); await sleep(1800); await shot(n + '-full-hd'); await sleep(6500); await shot(n + '-full-hd-bare');
  if (long) { await D.number(12); await sleep(9000); await shot(n + '-full-4k'); await D.number(13); await sleep(8500); await shot(n + '-full-sd'); }
  if (MODE() === 'tap') { var c = await ev('[innerWidth*devicePixelRatio/2,innerHeight*devicePixelRatio/2]'); D.tapAt(c[0], c[1]); await sleep(900); await tap('#tmenu'); } else await key(D.KIND === 'android' ? 'menu' : 'yellow');
  await sleep(1200); await shot(n + '-menu'); await key('back'); await sleep(600); await D.toHub();
}
/* the library, a film's page with its moving background, the film, a jump, a series */
async function filmTour(n, long) {
  await choose('[data-act="movie"]'); await scr('lib'); await sleep(2200); await shot(n + '-lib');
  if (MODE() === 'tap') await tap('.gc', 0); else { await key((await ev('window.__tv.getLang()')) === 'ar' && (await ev('!!window.__tv.skinId()')) ? 'left' : 'right'); await sleep(500); await key('ok'); }
  await scr('detail'); await sleep(1300); await shot(n + '-film-0');
  await D.until('scenes or pictures', function () { return document.body.classList.contains('dv'); }, 20000); await sleep(1800); await shot(n + '-film');
  if (long) { await sleep(10500); await shot(n + '-film-2nd'); say('server', await srv()); }
  if (MODE() === 'tap') await tap('.dbtn', 0); else await key('ok');
  await scr('vod'); await plays(30000); await sleep(2500); await key('info'); await sleep(700); await shot(n + '-vod');
  if (long) {
    var a = await ev('window.__tv.Player.ms');
    if (MODE() === 'tap') { var c2 = await ev('[innerWidth*devicePixelRatio/2,innerHeight*devicePixelRatio/3]'); D.tapAt(c2[0], c2[1]); await sleep(700); if (!(await ev('document.querySelector("#s-vod").classList.contains("show")'))) await key('info'); await sleep(500); await tap('#s-vod .vbar'); } else await key('right', 3);
    await sleep(6500); var b = await ev('window.__tv.Player.ms'); say('jump: from', a, 'to', b); await shot(n + '-vod-jump');
    say('tracks', await ev('JSON.stringify([window.__tv.Player.tracks("AUDIO"),window.__tv.Player.tracks("TEXT")])')); say('server', await srv());
    await key('back'); await sleep(700); await scr('detail', 6000); await sleep(1500); await shot(n + '-film-back');
  }
  await D.toHub();
  if (long) {
    await choose('[data-act="series"]'); await scr('lib'); await sleep(1800); if (MODE() === 'tap') await tap('.gc', 0); else { await key((await ev('window.__tv.getLang()')) === 'ar' && (await ev('!!window.__tv.skinId()')) ? 'left' : 'right'); await sleep(500); await key('ok'); }
    await scr('detail'); await D.until('scenes or pictures', function () { return document.body.classList.contains('dv'); }, 20000); await sleep(2500); await shot(n + '-series');
    if (MODE() === 'tap') await tap('.ep', 1); else { await key('down', 3); await key('ok'); }
    await scr('vod'); await plays(30000); await sleep(3500); await shot(n + '-episode'); say('tracks', await ev('JSON.stringify([window.__tv.Player.tracks("AUDIO"),window.__tv.Player.tracks("TEXT")])')); await D.toHub();
  }
}
async function restTour(n) {
  await choose('[data-act="settings"]'); await scr('settings'); await sleep(900); await shot(n + '-settings');
  await ev('window.__tv.openSettings("skin")'); await sleep(400); if (MODE() === 'tap') await tap('[data-act="skin"]'); else await key('ok'); await sleep(1500); await shot(n + '-looks'); await key('back'); await sleep(400); await D.toHub();
}
async function srv() { try { var j = await (await fetch('http://127.0.0.1:' + D.PORT + '/__log')).json(), l = j.log.slice(-14).map(function (x) { return x.what + (x.range ? ' ' + x.range : '') + (x.open ? ' [' + x.open + ']' : ''); }); return { open: j.open, most: j.most, last: l }; } catch (e) { return String(e.message); } }
var mode = process.env.INPUT_MODE || (D.KIND === 'pc' ? 'key' : 'tap'); function MODE() { return mode; } D.setMode(mode);
(async function () {
  await D.connect(); await D.until('the app is up', function () { return !!(window.__tv && window.__tv.Skin); }, 40000);
  say('version', await ev('window.__tv.VER'), 'agent', await ev('navigator.userAgent'), 'connection', await ev('navigator.connection?(navigator.connection.type+" "+navigator.connection.effectiveType):"-"'));
  if (D.KIND === 'pc') { say('pc', await ev('JSON.stringify(window.PC)')); await key('back'); await call11(); }
  for (var x of D.PLAN) {
    var q = x.split(':'), skin = q[0], lang = q[1] || 'ar', how = q[2] || 'short', eng = q[3] || '', n = skin + '-' + lang + (eng ? '-' + eng : ''), t = Date.now(); say('=== ' + x);
    try {
      await fetch('http://127.0.0.1:' + D.PORT + '/__clear').catch(function () {});
      await D.start(skin, lang, eng, q[4] || ''); await sleep(700); if (D.KIND === 'android' && MODE() === 'key' && D.PLAN.indexOf(x) > 0) { await key('up'); await sleep(200); } if (how !== 'live') await shot(n + '-accounts');
      await choose('[data-id="a2"]'); if (!(await scr('hub', 40000))) { await shot(n + '-NOT-OPEN'); say('server', await srv()); throw new Error('the account did not open'); } await sleep(2500); if (how !== 'live') await shot(n + '-hub');
      await liveTour(n, how === 'full' || how === 'live'); if (how !== 'live') { await filmTour(n, how === 'full'); await restTour(n); }
    } catch (e) { say('STOPPED', String(e.stack || e).slice(0, 500)); try { if (D.KIND === 'android') say('in front:', D.sh('dumpsys window | grep -m1 mCurrentFocus').trim()); await D.restart(); } catch (e2) { say('no restart', String(e2.message)); } }
    say('=== done', x, Math.round((Date.now() - t) / 1000), 's');
    if (process.env.BRANCH && process.env.TOKEN) try { say(require('child_process').execFileSync('bash', [require('path').join(__dirname, 'partial.sh'), D.OUT, process.env.BRANCH], { timeout: 120000 }).toString().trim()); } catch (e3) { say('not published', String(e3.message).slice(0, 100)); }
  }
  say('page errors', D.errors.length, D.errors); say('pictures', D.count()); process.exit(0);
})().catch(function (e) { say('FAILED', String(e.stack || e)); process.exit(1); });
async function call11() { await ev('window.pywebview&&window.pywebview.api&&window.pywebview.api.toggle_fullscreen?(window.pywebview.api.toggle_fullscreen(),1):0'); await sleep(2500); say('window', await ev('innerWidth+"x"+innerHeight+" @"+devicePixelRatio')); }
