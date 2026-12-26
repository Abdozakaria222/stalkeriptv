// Drives the real app (Android web view or Windows WebView2) over the DevTools protocol and takes pictures of the real screen.
// node drive.js android|pc <out folder> <plan>      plan: a list like  glass:ar:full,silk:en:short,glass:ar:exo
'use strict';
var fs = require('fs'), cp = require('child_process'), path = require('path'), KIND = process.argv[2], OUT = process.argv[3], PLAN = process.argv[4].split(','), PORT = Number(process.env.SRV || 8799), PKG = 'com.abdo.stalkertv3';
fs.mkdirSync(OUT, { recursive: true });
var LOG = fs.createWriteStream(path.join(OUT, 'log.txt'), { flags: 'a' }), T0 = Date.now();
function say() { var s = '[' + ((Date.now() - T0) / 1000).toFixed(1) + '] ' + [].slice.call(arguments).map(function (x) { return typeof x === 'string' ? x : JSON.stringify(x); }).join(' '); console.log(s); LOG.write(s + '\n'); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function adb() { return cp.execFileSync('adb', [].slice.call(arguments), { maxBuffer: 2e8, timeout: 90000 }); }
function sh(x) { try { return adb('shell', x).toString(); } catch (e) { return 'ERR ' + String(e.message).slice(0, 200); } }

/* ---- the DevTools connection ---- */
var ws = null, seq = 0, wait = {}, errors = [], silent = 0;
async function connect(pkg) {
  var i, l, name, pid; if (pkg) PKG = pkg; silent = 0; if (ws) try { ws.close(); } catch (e) {}
  for (i = 0; i < 40; i++) {
    try {
      if (KIND === 'android') {
        pid = sh('pidof ' + PKG).trim().split(/\s+/)[0]; name = 'webview_devtools_remote_' + pid; if (!pid || sh('cat /proc/net/unix').indexOf('@' + name) < 0) throw new Error('no web view yet');
        adb('forward', 'tcp:9333', 'localabstract:' + name);
      }
      l = await (await fetch('http://127.0.0.1:' + (KIND === 'android' ? 9333 : 9222) + '/json')).json();
      l = l.filter(function (x) { return x.type === 'page' && x.webSocketDebuggerUrl; })[0]; if (l) break;
    } catch (e) { if (i % 8 === 7) say('waiting for the page:', String(e.message)); }
    await sleep(1500);
  }
  if (!l) throw new Error('the page did not appear');
  ws = new WebSocket(l.webSocketDebuggerUrl);
  await new Promise(function (r, j) { ws.onopen = r; ws.onerror = function (e) { j(new Error('socket ' + (e.message || ''))); }; });
  ws.onmessage = function (m) {
    var d = JSON.parse(m.data); if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; return; }
    if (d.method === 'Runtime.exceptionThrown') { var x = d.params.exceptionDetails; errors.push((x.exception && x.exception.description || x.text || '').slice(0, 400)); say('PAGE ERROR', errors[errors.length - 1]); }
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/favicon|404/.test(d.params.entry.text)) say('page log', d.params.entry.text.slice(0, 200), (d.params.entry.url || '').slice(0, 120));
  };
  await call('Runtime.enable'); await call('Log.enable'); await offset();
}
function call(m, p) { return new Promise(function (r) { var id = ++seq, t = setTimeout(function () { if (wait[id]) { delete wait[id]; r({ error: 'no answer: ' + m }); } }, 20000); wait[id] = function (d) { clearTimeout(t); r(d); }; try { ws.send(JSON.stringify({ id: id, method: m, params: p || {} })); } catch (e) { r({ error: String(e) }); } }); }
async function ev(f, a) { var x = typeof f === 'string' ? f : '(' + f + ')(' + (a === undefined ? '' : JSON.stringify(a)) + ')', d = await call('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (typeof d.error === 'string') { if (++silent >= 3) { silent = 0; throw new Error('the page does not answer; in front: ' + (KIND === 'android' ? sh('dumpsys window | grep -m1 mCurrentFocus').trim() : '')); } } else silent = 0; if (d.error || !d.result || d.result.exceptionDetails) { say('eval failed', String(x).slice(0, 90), d.error || (d.result && d.result.exceptionDetails && d.result.exceptionDetails.exception && d.result.exceptionDetails.exception.description || '').slice(0, 200)); return null; } return d.result.result.value; }

/* ---- hands: a remote, a finger, a keyboard ---- */
var KEY = { up: ['19', 38], down: ['20', 40], left: ['21', 37], right: ['22', 39], ok: ['23', 13], back: ['4', 27], yellow: ['185', 114], info: ['165', 73], menu: ['82', 0] };
async function key(k, n) {
  for (var i = 0; i < (n || 1); i++) {
    if (KIND === 'android') sh('input keyevent ' + KEY[k][0]);
    else { await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', windowsVirtualKeyCode: KEY[k][1], nativeVirtualKeyCode: KEY[k][1] }); await call('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: KEY[k][1], nativeVirtualKeyCode: KEY[k][1] }); }
    await sleep(120);
  }
}
/* a phone's camera takes a strip of the screen beside the page: where the page begins */
var OFF = 0;
async function offset() { if (KIND !== 'android') return; var z = (sh('wm size').match(/(\d+)x(\d+)/g) || ['0x0']).pop().split('x').map(Number), W = Math.max(z[0], z[1]), iw = await ev('Math.round(innerWidth*devicePixelRatio)'), r = sh('dumpsys window displays | grep -m1 -o "mCurrentRotation=[A-Z_0-9]*"').trim(); OFF = /ROTATION_90|=1$/.test(r) ? Math.max(0, W - iw) : 0; say('screen', z.join('x'), r, 'page', iw, 'px wide, begins at', OFF); }
function tapAt(x, y) { sh('input tap ' + (Math.round(x) + OFF) + ' ' + Math.round(y)); }
async function tap(sel, n) {
  var r = await ev(function (a) { var l = [].filter.call(document.querySelectorAll(a[0]), function (e) { var q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = q.width && x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y); return t && (t === e || e.contains(t) || t.contains(e)); }), e = l[a[1] || 0]; if (!e) return null; var q = e.getBoundingClientRect(), d = window.devicePixelRatio || 1; return [Math.round((q.left + q.width / 2) * d), Math.round((q.top + q.height / 2) * d)]; }, [sel, n || 0]);      // what a finger can reach
  if (!r) { say('nothing to tap:', sel); return false; } tapAt(r[0], r[1]); return true;
}
/* stand on a thing, then OK (with the keyboard) or tap it */
async function choose(sel, n) {
  if (KIND === 'android' && MODE === 'tap') return tap(sel, n);
  await ev(function (a) { window.__stalker.Nav.init(document.querySelector('.screen.on'), a); }, sel); await key('ok'); return true;
}
var MODE = process.env.INPUT_MODE || 'tap', shots = 0;
async function shot(name) {
  var f = path.join(OUT, name + '.png');
  try { if (KIND === 'android') fs.writeFileSync(f, adb('exec-out', 'screencap', '-p')); else cp.execFileSync('python', [path.join(__dirname, 'grab.py'), f], { timeout: 30000 }); shots++; } catch (e) { say('no picture', name, String(e.message).slice(0, 150)); }
  say('shot', name, await state());
}
function state() {
  return ev(function () {
    var T = window.__tv, P = T.Player, i = {}, d = document.documentElement; try { i = P.info() || {}; } catch (e) {}
    return { scr: T.S.screen, ch: T.S.playing && T.S.playing.name, cls: d.className, sc: Math.round(T.scale() * 1000) / 1000, win: [innerWidth, innerHeight, devicePixelRatio], rect: P.rect && [P.rect.x, P.rect.y, P.rect.w, P.rect.h].join(), st: P.st, first: !!P.firstAt, pos: Math.round(P.ms || 0), dur: P.dur,
      eng: i.engine, w: i.w, h: i.h, fps: i.fps, drop: i.dropped, shown: i.shown, aeng: window.__aeng, sen: T.Diag && T.Diag.scenes && JSON.stringify(T.Diag.scenes), menu: T.menu.open };
  });
}
async function until(what, f, ms, a) { var t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) { say('ok:', what, 'after', Date.now() - t, 'ms'); return true; } await sleep(300); } say('NOT:', what, 'within', ms, 'ms', await state()); return false; }
/* the app from the beginning, as after its icon is opened */
async function restart() { if (KIND !== 'android') return connect(); sh('am force-stop ' + PKG); await sleep(1500); say(sh('am start -W -n ' + PKG + '/com.abdo.stalkertv.MainActivity').replace(/\s+/g, ' ').slice(0, 200)); await sleep(6000); await connect(); await until('the app is up', function () { return !!(window.__tv && window.__tv.Skin); }, 40000); }
/* what the system shows (not the page): the bounds of the first thing whose text or id fits */
function ui(re) { var x = sh('uiautomator dump /sdcard/ui.xml >/dev/null; cat /sdcard/ui.xml'), m, r = /<node [^>]*>/g, n; while ((m = r.exec(x))) { n = m[0]; var t = (/ text="([^"]*)"/.exec(n) || [])[1] || '', d = (/content-desc="([^"]*)"/.exec(n) || [])[1] || '', id = (/resource-id="([^"]*)"/.exec(n) || [])[1] || '', b = /bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/.exec(n); if (b && (re.test(t) || re.test(d) || re.test(id))) return { text: t || d || id, x: Math.round((+b[1] + +b[3]) / 2), y: Math.round((+b[2] + +b[4]) / 2) }; } ui.last = x; return null; }
async function tapUi(re, ms) { var t = Date.now(), n; while (Date.now() - t < (ms || 20000)) { n = ui(re); if (n) { sh('input tap ' + n.x + ' ' + n.y); say('tapped', n.text, n.x + ',' + n.y); return true; } await sleep(700); } say('NOT on the screen:', String(re), (ui.last || '').replace(/<node [^>]* text="([^"]*)"[^>]*>/g, '[$1]').replace(/<[^>]*>/g, '').replace(/(\[\])+/g, '').slice(0, 600)); return false; }
function scr(x, ms) { return until('screen ' + x, function (x) { return window.__stalker.S.screen === x; }, ms || 15000, x); }
function plays(ms) { return until('it plays', function () { var P = window.__tv.Player; return !!P.firstAt && P.ms > 300; }, ms || 25000); }
async function toHub() { for (var i = 0; i < 10; i++) { if (await ev(function () { return window.__stalker.S.screen; }) === 'hub') return; await key('back'); await sleep(700); } }

/* ---- the invented account ---- */
function seed(skin, lang, eng, scenes) {
  var B = 'http://127.0.0.1:' + PORT + '/', P = B + 'pics/', now = Date.now(), H = [['m:5001', 'movie', '5001', 'الفنار الأخير', 'lighthouse', .39, 600000], ['s:8001', 'series', '8001', 'محطة 44', 'station', .62, 600000, { id: '8001105', season: 1, num: 5 }], ['m:5002', 'movie', '5002', 'قمر على السطوح', 'rooftops', .81, 600000], ['m:5006', 'movie', '5006', 'أثر على الرمل', 'dunes', .24, 600000], ['m:5004', 'movie', '5004', 'رفيق الحوت', 'whale', .12, 600000]].map(function (x) { return { key: x[0], kind: x[1], id: x[2], name: x[3], poster: P + 'p-' + x[4] + '.jpg', cmd: '', ext: 'mp4', t: Math.round(x[5] * x[6]), d: x[6], ep: x[7], at: now }; }), pos = {};
  H.forEach(function (h) { pos[h.kind === 'movie' ? h.key : 'e:' + h.ep.id] = [h.t, h.d]; });
  var pr = { posters: false, imgProxy: false, skin: skin }; if (scenes) pr.scenes = scenes;
  return { accounts: [{ id: 'a2', name: 'البيت', type: 'xtream', portal: B + 'xt', user: 'u1', pass: 'p1', fmt: 'ts' }, { id: 'a3', name: 'IPTV 2', type: 'stalker', portal: 'http://portal.example/c/', mac: '00:1A:79:12:34:56' }], lastAcc: 'a2', lang: lang, vpnMode: 'off', lastCh_a2: '1010', aengine: eng === 'exo' ? 'exo' : 'vlc', pcplayer: eng === 'ffmpeg' ? 'ffmpeg' : 'vlc', hist_a2: H, pos_a2: pos, fav_a2: { '1012': 1, '1009': 1, '1010': 1 }, prefs: pr };
}
async function start(skin, lang, eng, scenes) {
  await ev(function (s) { localStorage.clear(); for (var k in s) localStorage.setItem(k, JSON.stringify(s[k])); return 1; }, seed(skin, lang, eng, scenes));
  await ev('setTimeout(function(){location.reload();},50),1'); await sleep(2500);
  await until('the app is up', function () { return !!(window.__tv && window.__tv.Skin && window.__media); }, 20000);
}
/* a channel by its number, as with a remote: the digits, then the app goes there by itself */
async function number(n) {
  for (var c of String(n)) {
    if (KIND === 'android') sh('input keyevent ' + (7 + Number(c)));
    else { await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', windowsVirtualKeyCode: 48 + Number(c), nativeVirtualKeyCode: 48 + Number(c) }); await call('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: 48 + Number(c), nativeVirtualKeyCode: 48 + Number(c) }); }
    await sleep(80);
  }
  await until('channel ' + n, function (n) { var p = window.__tv.S.playing; return !!p && Number(p.num || p.number) === n; }, 9000, n); await sleep(300); return plays(30000);
}
module.exports = { say: say, sleep: sleep, adb: adb, sh: sh, connect: connect, ev: ev, key: key, tap: tap, choose: choose, shot: shot, state: state, until: until, scr: scr, plays: plays, toHub: toHub, start: start, number: number, errors: errors, setMode: function (m) { MODE = m; }, count: function () { return shots; }, KIND: KIND, OUT: OUT, PLAN: PLAN, PORT: PORT, call: call, restart: restart, tapAt: tapAt, tapUi: tapUi, ui: ui, seed: seed };
if (require.main === module) require(process.argv[5] || './plan.js');
