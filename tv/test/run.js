/* Scenario runner: the same tests against any build (before / after), measured from outside the app.
 * usage: node run.js <unpacked build dir> <label> [out.json] [only=scenario1,scenario2]
 * needs: playwright (Chromium). Results are wall-clock times in a desktop Chromium with the mock server + AVPlay simulator,
 * so they compare builds fairly with each other; they are NOT TV numbers (the TV CPU is slower, real AVPlay/network differ). */
'use strict';
var path = require('path'), cp = require('child_process'), fs = require('fs');
var pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
var BUILD = path.resolve(process.argv[2]), LABEL = process.argv[3] || 'build', OUT = process.argv[4] || '', ONLY = (process.argv[5] || '').replace(/^only=/, '').split(',').filter(Boolean);
var PORT = 8700 + Math.floor(Math.random() * 200), BASE = 'http://127.0.0.1:' + PORT + '/';
var P2 = '.example:' + PORT + '/', PBASE = { cinemeta: 'http://cm' + P2 + 'cm', metahub: 'http://hub' + P2 + 'hub', tvmaze: 'http://tvm' + P2 + 'tvm', wiki: 'http://wiki' + P2 + 'wiki/{l}', wikidata: 'http://wd' + P2 + 'wd', tmdb: 'http://tmdb' + P2 + 'tmdb3', tmdbImg: 'http://tmdbimg' + P2 + 'tmdbimg/', eps: 'http://eps' + P2 + 'eps', dns: 'http://dns' + P2 + 'dns' };   // the film databases, played by the mock server
var FILM = process.env.STK_FILM || '/tmp/stk-film.webm';   // the moving background's test film (made on the first run, needs ffmpeg)
var R = { label: LABEL, scen: {}, errors: [], viol: [] };
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function get(p) { return new Promise(function (res, rej) { require('http').get(BASE + p, function (r) { var b = ''; r.on('data', function (d) { b += d; }); r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { res(b); } }); }).on('error', rej); }); }
function cfg(o) { return get('__cfg?' + Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&')); }
function want(n) { return !ONLY.length || ONLY.indexOf(n) >= 0; }

var ACCS = function () { return [
  { id: 'a1', name: 'Test Stalker', type: 'stalker', portal: BASE + 'stalker/c/', mac: '00:1A:79:12:34:56', sn: '', dev1: '', dev2: '' },
  { id: 'a2', name: 'Test Xtream', type: 'xtream', portal: BASE + 'xt', user: 'u1', pass: 'p1', fmt: 'ts' }]; };
function seedScript(extra) {
  var seed = { accounts: ACCS(), lastAcc: 'a1', lastCh_a1: '1005', lastCh_a2: '1005', lang: 'en', vpnMode: 'off' }, k;
  for (k in (extra || {})) seed[k] = extra[k];
  return '(' + function (seed) {
    try { if (!localStorage.getItem('__seeded')) { for (var k in seed) localStorage.setItem(k, JSON.stringify(seed[k])); localStorage.setItem('__seeded', '1'); } } catch (e) {}
    window.__keys = []; document.addEventListener('keydown', function (e) { window.__keys.push({ k: e.keyCode, t: performance.now() }); }, true);
    window.__simCfg = {};
  } + ')(' + JSON.stringify(seed) + ');window.__posterBase=' + JSON.stringify(PBASE) + ';';
}
async function newCtx(browser, extra) {
  var ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript(seedScript(extra));
  return ctx;
}
async function open(ctx) {
  var page = await ctx.newPage();
  page.on('pageerror', function (e) { R.errors.push(String(e && e.message || e).slice(0, 200)); });
  await page.goto(BASE + 'index.html');
  return page;
}
function scr(page) { return page.evaluate(function () { return window.__stalker && window.__stalker.S.screen; }); }
async function waitScr(page, names, ms) {
  names = [].concat(names); var t0 = Date.now();
  while (Date.now() - t0 < (ms || 15000)) { var s = await scr(page); if (names.indexOf(s) >= 0) return s; await sleep(25); }
  throw new Error('timeout waiting for screen ' + names.join('/') + ' (now ' + (await scr(page)) + ')');
}
function frames(page) { return page.evaluate(function () { return window.__sim.frames.slice(); }); }
async function waitFrame(page, after, ms, urlPart) {
  var t0 = Date.now();
  while (Date.now() - t0 < (ms || 15000)) {
    var f = await page.evaluate(function (a) { var l = window.__sim.frames; for (var i = 0; i < l.length; i++) if (l[i].t > a.after && (!a.u || l[i].url.indexOf(a.u) >= 0)) return l[i]; return null; }, { after: after, u: urlPart || '' });
    if (f) return f; await sleep(20);
  }
  return null;
}
async function press(page, key) { await page.keyboard.press(key); return page.evaluate(function () { var k = window.__keys; return k.length ? k[k.length - 1].t : performance.now(); }); }
function pnow(page) { return page.evaluate(function () { return performance.now(); }); }
function counts(page) { return page.evaluate(function () { return JSON.parse(JSON.stringify(window.__sim.counts)); }); }
async function viol(page, tag) { var v = await page.evaluate(function () { return window.__sim.viol.splice(0); }); v.forEach(function (x) { R.viol.push(tag + ': ' + x.fn + ' in ' + x.state); }); return v.length; }
async function heap(page) {
  var s = await page.context().newCDPSession(page);
  await s.send('HeapProfiler.collectGarbage'); await sleep(200); await s.send('HeapProfiler.collectGarbage');
  await s.send('Performance.enable'); var m = (await s.send('Performance.getMetrics')).metrics, o = {};
  m.forEach(function (x) { o[x.name] = x.value; }); await s.detach();
  return { heapMB: +(o.JSHeapUsedSize / 1048576).toFixed(1), nodes: o.Nodes, listeners: o.JSEventListeners };
}
function diff(a, b) { var o = {}, k; for (k in b) if ((b[k] || 0) - (a[k] || 0)) o[k] = (b[k] || 0) - (a[k] || 0); return o; }
function hidden(page, on) {
  return page.evaluate(function (on) { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return on; } }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return on ? 'hidden' : 'visible'; } }); document.dispatchEvent(new Event('visibilitychange')); }, on);
}
async function setPref(page, k, v) { await page.evaluate(function (a) { var p = JSON.parse(localStorage.getItem('prefs') || '{}'); p[a.k] = a.v; localStorage.setItem('prefs', JSON.stringify(p)); }, { k: k, v: v }); }

/* ---------- scenarios ---------- */
async function startup(browser, accIdx, n) {
  await cfg({ n: n, down: 0, dead: '' });
  var ctx = await newCtx(browser, { lastAcc: accIdx ? 'a2' : 'a1' }), out = {};
  for (var run = 0; run < 2; run++) {                                   // run 0 = first launch (empty cache), run 1 = second launch
    await get('__reset'); var page = await open(ctx);
    await waitScr(page, 'accounts');
    var tAcc = await press(page, 'Enter');                              // focus starts on the last used account
    await waitScr(page, 'hub', 20000); await sleep(50);
    var tLive = await press(page, 'Enter');                             // focus starts on the Live tile
    await waitScr(page, 'browse', 60000); var tList = await pnow(page);
    var f = await waitFrame(page, tLive, 30000);
    var st = await get('__stats');
    out[run ? 'warm' : 'cold'] = { accToFrame: f ? Math.round(f.t - tAcc) : null, liveToList: Math.round(tList - tLive), liveToFrame: f ? Math.round(f.t - tLive) : null,
      requests: Object.keys(st).reduce(function (a, k) { return a + (k === 'stream' ? 0 : st[k]); }, 0), listReq: (st['stalker:itv:get_all_channels'] || 0) + (st['xtream:get_live_streams'] || 0) };
    if (run === 1) out.mem = await heap(page);
    await sleep(3000);                                                  // a few seconds of watching before the app is closed
    await viol(page, 'startup'); await page.close();
  }
  await ctx.close(); return out;
}
async function autoStart(browser) {
  await cfg({ n: 3000, down: 0 });
  var ctx = await newCtx(browser, { prefs: { startLast: true } }), out = {};
  for (var run = 0; run < 2; run++) {
    var page = await open(ctx);
    var f = await waitFrame(page, 0, 30000), s = await scr(page);
    out[run ? 'warm' : 'cold'] = { launchToFrame: f ? Math.round(f.t) : null, screen: s };
    await sleep(3000); await viol(page, 'autostart'); await page.close();
  }
  await ctx.close(); return out;
}
/* opens account a1 and lands in the channel list with channel 1005 playing */
async function toLive(browser, n, extra) {
  await cfg({ n: n || 3000, down: 0, dead: '' });
  var ctx = await newCtx(browser, extra), page = await open(ctx);
  await waitScr(page, 'accounts'); await press(page, 'Enter'); await waitScr(page, 'hub', 20000); await sleep(300);
  var t = await press(page, 'Enter'); await waitScr(page, 'browse', 60000); await waitFrame(page, t, 30000); await sleep(400);
  return { ctx: ctx, page: page };
}
async function chanOpen(browser) {
  var x = await toLive(browser), page = x.page, res = [];
  for (var i = 0; i < 3; i++) {
    await press(page, 'ArrowDown'); await sleep(700);                   // like a person: look at the channel, then OK
    var c0 = await counts(page), t = await press(page, 'Enter'), f = await waitFrame(page, t, 15000), c1 = await counts(page);
    res.push({ ms: f ? Math.round(f.t - t) : null, calls: diff(c0, c1) });
    await sleep(500);
  }
  await viol(page, 'chanOpen'); await x.ctx.close();
  return { okToFrame: res.map(function (r) { return r.ms; }), calls: res[1].calls };
}
async function zapping(browser, xt) {
  var x = await toLive(browser, 3000, xt ? { lastAcc: 'a2' } : null), page = x.page, out = {};
  await press(page, 'ArrowLeft'); await waitScr(page, 'full'); await sleep(800);
  var single = [];
  for (var i = 0; i < 3; i++) {
    var c0 = await counts(page), t = await press(page, 'PageDown'), f = await waitFrame(page, t, 15000), c1 = await counts(page);
    single.push({ ms: f ? Math.round(f.t - t) : null, calls: diff(c0, c1) }); await sleep(1200);
  }
  out.chSwitch = single.map(function (r) { return r.ms; }); out.chSwitchCalls = single[1].calls;
  /* rapid zapping: 10 presses, 90 ms apart */
  await sleep(800);
  var startId = await page.evaluate(function () { return window.__stalker.S.playing.id; });
  var b0 = await counts(page), tFirst = await pnow(page), tLast = 0;
  for (var j = 0; j < 10; j++) { tLast = await press(page, 'ArrowDown'); await sleep(90); }
  var want = String(Number(startId) + 10), fz = await waitFrame(page, tLast, 15000, '/' + want + '.');
  await sleep(600); var b1 = await counts(page);
  var endId = await page.evaluate(function () { return window.__stalker.S.playing.id; });
  out.rapid = { presses: 10, lastPressToFrame: fz ? Math.round(fz.t - tLast) : null, burstToFrame: fz ? Math.round(fz.t - tFirst) : null, calls: diff(b0, b1), landedOn: endId, expected: want };
  await viol(page, 'zapping'); await x.ctx.close(); return out;
}
/* each fault in its own fresh session, so one recovery does not influence the next */
async function oneFault(browser, kind) {
  var x = await toLive(browser), page = x.page, r;
  await press(page, 'ArrowLeft'); await waitScr(page, 'full'); await sleep(1200);
  var t0 = await pnow(page), f;
  if (kind === 'drop') {          // server unreachable for 4 s, the player reports CONNECTION_FAILED after 1.5 s
    await cfg({ down: 1 }); await page.evaluate(function () { window.__sim.drop(1500); });
    setTimeout(function () { cfg({ down: 0 }); }, 4000);
    f = await waitFrame(page, t0, 25000); r = f ? Math.round(f.t - t0) : 'no recovery (25 s)';
  } else if (kind === 'end') {    // the server closes the live stream
    await page.evaluate(function () { window.__sim.end(); });
    f = await waitFrame(page, t0, 15000); r = f ? Math.round(f.t - t0) : 'no recovery (15 s)';
  } else {                        // the picture freezes: buffering forever, no error from the player
    await page.evaluate(function () { window.__sim.stall(); });
    f = await waitFrame(page, t0, 30000); r = f ? Math.round(f.t - t0) : 'no recovery (30 s)';
  }
  await cfg({ down: 0 }); await viol(page, 'fault-' + kind); await x.ctx.close(); return r;
}
async function faults(browser) {
  return { netDrop4s: await oneFault(browser, 'drop'), streamEnd: await oneFault(browser, 'end'), freeze: await oneFault(browser, 'stall') };
}
/* app sent to the background for 3 s and back (fresh session, so earlier faults do not interfere) */
async function background(browser) {
  var x = await toLive(browser), page = x.page;
  await press(page, 'ArrowLeft'); await waitScr(page, 'full'); await sleep(1500);
  var c0 = await counts(page); await hidden(page, true); await sleep(3000); var tv = await pnow(page); await hidden(page, false);
  var f = await waitFrame(page, tv, 15000); await sleep(1200); var p1 = await page.evaluate(function () { return webapis.avplay.getCurrentTime(); }); await sleep(1600);
  var p2 = await page.evaluate(function () { return webapis.avplay.getCurrentTime(); }), c1 = await counts(page);
  var out = { reopenedWithNewLink: !!f, returnToFrame: f ? Math.round(f.t - tv) : null, playingAfter: p2 > p1, calls: diff(c0, c1) };
  await viol(page, 'background'); await x.ctx.close(); return out;
}
async function epgTest(browser) {
  var x = await toLive(browser), page = x.page, out = {}, st;
  await sleep(1500); await get('__reset');
  for (var i = 0; i < 40; i++) { await press(page, 'ArrowDown'); await sleep(110); }
  await sleep(2500); st = await get('__stats'); out.scrollDown40 = st['stalker:itv:get_short_epg'] || 0;
  await get('__reset');
  for (i = 0; i < 40; i++) { await press(page, 'ArrowUp'); await sleep(110); }
  await sleep(2500); st = await get('__stats'); out.scrollBack40 = st['stalker:itv:get_short_epg'] || 0;
  /* second launch: how many guide requests before the list is usable */
  await x.page.close(); await get('__reset'); var p2 = await open(x.ctx);
  await waitScr(p2, 'accounts'); await press(p2, 'Enter'); await waitScr(p2, 'hub', 20000); await sleep(300); await press(p2, 'Enter'); await waitScr(p2, 'browse', 30000); await sleep(150);
  out.nowCardAtOpen = await p2.evaluate(function () { var n = document.querySelector('#now .nt'); return n ? 'filled' : 'waiting'; });
  await sleep(3000); st = await get('__stats'); out.relaunchEpgReq = st['stalker:itv:get_short_epg'] || 0;
  await viol(p2, 'epg'); await x.ctx.close(); return out;
}
async function bigList(browser) { var r = await startup(browser, 0, 20000); return r; }
async function vod(browser) {
  var x = await toLive(browser), page = x.page, out = { steps: [] };
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await sleep(300);
  await press(page, 'ArrowRight'); await sleep(150); await press(page, 'Enter'); await waitScr(page, 'lib', 8000); await sleep(1500);
  await press(page, 'ArrowRight'); await sleep(600); await press(page, 'Enter'); await waitScr(page, 'detail', 8000); await sleep(800);
  var c0 = await counts(page), t = await press(page, 'Enter'); await waitScr(page, 'vod', 8000);
  var f = await waitFrame(page, t, 20000); out.okToFrame = f ? Math.round(f.t - t) : null;
  await sleep(1200); await press(page, 'ArrowRight'); await sleep(1500); var c1 = await counts(page);
  out.calls = diff(c0, c1); var te = Date.now(); await press(page, 'Escape'); out.after = await waitScr(page, ['detail', 'hub'], 8000);
  for (var w = 0; w < 100; w++) { out.state = await page.evaluate(function () { return window.__sim.state; }); if (out.state === 'NONE') break; await sleep(100); }
  out.releasedMs = Date.now() - te;                         // 3.8.1: a Back during a seek releases AVPlay when the seek ends
  await viol(page, 'vod'); await x.ctx.close(); return out;
}
async function longRun(browser) {
  var x = await toLive(browser), page = x.page, out = {};
  await press(page, 'ArrowLeft'); await waitScr(page, 'full'); await sleep(1000);
  var m0 = await heap(page);
  for (var i = 0; i < 120; i++) { await press(page, i % 2 ? 'PageUp' : 'PageDown'); await sleep(i % 10 === 9 ? 1500 : 450); }
  await sleep(2500); var m1 = await heap(page);
  out.before = m0; out.after120zaps = m1; out.growthMB = +(m1.heapMB - m0.heapMB).toFixed(1); out.nodeGrowth = m1.nodes - m0.nodes;
  out.state = await page.evaluate(function () { return window.__sim.state; });
  await viol(page, 'longRun'); await x.ctx.close(); return out;
}
/* remote-control tour of every main screen: each step checks where the app ended up */
async function navTour(browser) {
  var x = await toLive(browser), page = x.page, steps = [], ok = true;
  function S_(f) { return page.evaluate(f); }
  async function step(key, expect, wait) { await press(page, key); await sleep(wait || 350); var s = await scr(page); var pass = [].concat(expect).indexOf(s) >= 0; if (!pass) ok = false; steps.push(key + '→' + s + (pass ? '' : ' ✗(want ' + expect + ')')); return s; }
  async function check(name, cond) { var v = await S_(cond); steps.push(name + '=' + v); return v; }
  async function focusAct(act, keys, max) { for (var i = 0; i < (max || 40); i++) { var a = await S_(function () { var n = window.__stalker.Nav.cur; return n && n.getAttribute('data-act'); }); if (a === act) return true; await press(page, keys[i % keys.length]); await sleep(90); } return false; }
  await step('ArrowDown', 'browse'); await step('ArrowUp', 'browse');
  await step('ArrowRight', 'browse'); if (await check('zone', function () { return window.__stalker.S.zone; }) !== 'cat') ok = false;
  await step('ArrowDown', 'browse', 400); await step('ArrowUp', 'browse', 400);
  if (await check('cat', function () { return window.__stalker.S.catIdx; }) !== 0) ok = false;
  await step('ArrowLeft', 'browse'); if (await check('zone', function () { return window.__stalker.S.zone; }) !== 'chan') ok = false;
  await step('ArrowLeft', 'full', 600); await step('ArrowUp', 'full', 1500); await step('KeyI', 'full');
  await step('Enter', 'browse', 500); await step('Enter', 'full', 700); await step('Escape', 'browse', 500);
  await step('PageDown', 'browse', 1500); await step('KeyG', 'browse'); if (await check('zone', function () { return window.__stalker.S.zone; }) !== 'search') ok = false;
  await step('ArrowDown', 'browse'); await step('Escape', 'hub', 700);
  await step('ArrowRight', 'hub'); await step('ArrowLeft', 'hub');
  if (!(await focusAct('settings', ['ArrowDown', 'ArrowDown', 'ArrowLeft'], 12))) { ok = false; steps.push('no settings chip'); }
  else {
    await step('Enter', 'settings', 600); await step('ArrowDown', 'settings'); await step('ArrowDown', 'settings'); await step('ArrowUp', 'settings');
    if (await focusAct('perfdiag', ['ArrowDown'], 45)) {
      await step('Enter', 'settings', 500); await check('diagPage', function () { return document.querySelector('#s-settings .rtitle').textContent.indexOf('📊') >= 0; });
      await step('ArrowDown', 'settings'); await step('Escape', 'settings', 500); await check('backToSettings', function () { var n = window.__stalker.Nav.cur; return n && n.getAttribute('data-act'); });
    } else steps.push('perfdiag: n/a');
    await step('Escape', 'hub', 600);
  }
  await step('Escape', 'accounts', 600); await step('ArrowRight', 'accounts'); await step('ArrowLeft', 'accounts');
  await viol(page, 'nav'); await x.ctx.close(); return { ok: ok, steps: steps.join('  ') };
}

/* ---------- 3.8: M3U playlists, account options, backup ---------- */
function navTo(page, sel) { return page.evaluate(function (q) { var r = document.querySelector('#s-' + window.__stalker.S.screen); var e = document.querySelector(q); if (!e) return false; window.__stalker.Nav.init(r, q); return true; }, sel); }
function txt(page, sel) { return page.evaluate(function (q) { var e = document.querySelector(q); return e ? e.textContent : null; }, sel); }
async function waitTxt(page, sel, re, ms) { var t0 = Date.now(), v = ''; while (Date.now() - t0 < (ms || 15000)) { v = await txt(page, sel); if (v && re.test(v)) return v; await sleep(50); } return 'TIMEOUT: ' + v; }
async function m3uFlow(browser) {
  var ok = await (async function () { var c = await newCtx(browser), p = await open(c); var has = await p.evaluate(function () { return !!(window.__tv && window.__tv.M3U); }); await c.close(); return has; })();
  if (!ok) return 'n/a (no M3U in this build)';
  await cfg({ n: 500, vod: 20, m3uOrder: 'fwd', m3uExtra: 0, down: 0 });
  var ctx = await newCtx(browser, { accounts: [], lastAcc: '' }), page = await open(ctx), out = {};
  await waitScr(page, 'accounts');
  await navTo(page, '.card.add'); await press(page, 'Enter'); await waitScr(page, 'form');
  await navTo(page, '[data-act="type"][data-v="m3u"]'); await press(page, 'Enter'); await sleep(200);
  out.formHasUrl = await page.evaluate(function () { return !!document.querySelector('#in-portal') && !document.querySelector('#in-mac'); });
  await page.evaluate(function (u) { document.querySelector('#in-name').value = 'My M3U'; document.querySelector('#in-portal').value = u; }, BASE + 'm3u/list.m3u');
  await navTo(page, '[data-act="test"]'); var t0 = Date.now(); await press(page, 'Enter');
  out.test = await waitTxt(page, '#fstatus', /✓|✗/, 20000); out.testMs = Date.now() - t0;
  await navTo(page, '[data-act="save"]'); await press(page, 'Enter'); await waitScr(page, 'accounts'); await sleep(200);
  out.card = await txt(page, '.card[data-act="open"] .tag');
  await navTo(page, '.card[data-act="open"]'); await press(page, 'Enter'); await waitScr(page, 'hub', 20000); await sleep(300);
  t0 = Date.now(); await press(page, 'Enter'); await waitScr(page, 'browse', 30000); out.liveListMs = Date.now() - t0;
  out.channels = await page.evaluate(function () { return window.__stalker.S.channels.length; });
  out.groups = await page.evaluate(function () { return window.__stalker.S.genres.length; });
  var tE = await press(page, 'Enter'); var f = await waitFrame(page, tE, 15000); out.okToFrame = f ? Math.round(f.t - tE) : null;
  out.guide = await (async function () { var t1 = Date.now(); while (Date.now() - t1 < 15000) { var g = await page.evaluate(function () { var S = window.__stalker.S, l = S.playing && S.epg[S.playing.id]; return l && l.length ? l[0].name : ''; }); if (g) return g; await sleep(200); } return 'none'; })();
  await press(page, 'ArrowDown'); await sleep(300); await press(page, 'F1'); await sleep(300);           // red = favourite
  var fav = await page.evaluate(function () { return Object.keys(window.__stalker.S.favs); });
  out.favId = fav[0] || null;
  /* the provider reorders the list and adds channels; "refresh" from the account options */
  await cfg({ m3uOrder: 'rev', m3uExtra: 3 });
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await press(page, 'Escape'); await waitScr(page, 'accounts', 8000); await sleep(200);
  await navTo(page, '.card[data-act="open"]'); await press(page, 'F3'); await waitScr(page, 'form'); await sleep(150);   // yellow = options
  out.menu = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#s-form .btn'), function (b) { return b.getAttribute('data-act'); }).join(','); });
  await navTo(page, '[data-act="am-refresh"]'); await press(page, 'Enter'); out.refresh = await waitTxt(page, '#fstatus', /✓|✗/, 20000);
  await navTo(page, '[data-act="am-test"]'); await press(page, 'Enter'); out.menuTest = await waitTxt(page, '#fstatus', /✓.*ms|✗/, 20000);
  await navTo(page, '[data-act="am-def"]'); await press(page, 'Enter'); await sleep(150);
  await press(page, 'Escape'); await waitScr(page, 'accounts'); out.defaultTag = await txt(page, '.card[data-act="open"] .tag'); out.status = await txt(page, '.card[data-act="open"] .st');
  await navTo(page, '.card[data-act="open"]'); await press(page, 'Enter'); await waitScr(page, 'hub', 20000); await sleep(300); await press(page, 'Enter'); await waitScr(page, 'browse', 30000); await sleep(400);
  out.afterRefresh = await page.evaluate(function (id) { var S = window.__stalker.S; return { channels: S.channels.length, favKept: !!S.favs[id] && S.channels.some(function (c) { return c.id === id; }) }; }, out.favId);
  /* movies and series from the playlist */
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await sleep(300);
  await press(page, 'ArrowRight'); await sleep(150); await press(page, 'Enter'); await waitScr(page, 'lib', 8000); await sleep(1200);
  out.movieCats = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#s-lib .row, #s-lib .cat, #s-lib .li'), function (e) { return e.textContent.trim(); }).slice(0, 6).join(' | '); });
  await press(page, 'ArrowRight'); await sleep(500); await press(page, 'Enter'); await waitScr(page, 'detail', 8000); await sleep(600);
  var tm = await press(page, 'Enter'); await waitScr(page, 'vod', 8000); f = await waitFrame(page, tm, 20000); out.movieToFrame = f ? Math.round(f.t - tm) : null;
  out.movieUrl = await page.evaluate(function () { return window.__sim.url.replace(/^.*\/movie\//, '/movie/'); });
  await press(page, 'Escape'); await sleep(800);
  await viol(page, 'm3u'); await ctx.close(); return out;
}
async function backupTest(browser) {
  var ok = await (async function () { var c = await newCtx(browser), p = await open(c); var has = await p.evaluate(function () { return !!(window.__tv && window.__tv.Backup); }); await c.close(); return has; })();
  if (!ok) return 'n/a (no backup in this build)';
  var ctx = await newCtx(browser, { fav_a1: { '1005': 1, '1010': 1 }, hist_a1: [{ id: 'm1' }] }), page = await open(ctx), out = {};
  await waitScr(page, 'accounts');
  var made = await page.evaluate(function () { return Promise.all([window.__tv.Backup.make(''), window.__tv.Backup.make('s3cret!')]); });
  out.plainHasData = /"accounts"/.test(made[0]); out.lockedHidesData = !/u1|00:1A:79/.test(made[1]) && /AES-GCM/.test(made[1]);
  out.wrongPass = await page.evaluate(function (x) { return window.__tv.Backup.read(x, 'nope').then(function () { return 'opened?!'; }, function (e) { return e.message; }); }, made[1]);
  out.rightPass = await page.evaluate(function (x) { return window.__tv.Backup.read(x, 's3cret!').then(function (d) { return Object.keys(d).length; }, function (e) { return 'ERR ' + e.message; }); }, made[1]);
  await ctx.close();
  /* restore into a TV that already has one of the two accounts + its own favourite */
  var ctx2 = await newCtx(browser, { accounts: [ACCS()[1]], fav_a2: { '77': 1 }, lastAcc: 'a2' }), p2 = await open(ctx2);
  await waitScr(p2, 'accounts');
  out.restore = await p2.evaluate(function (x) {
    return window.__tv.Backup.read(x, 's3cret!').then(function (d) {
      var added = window.__tv.Backup.apply(d), acc = JSON.parse(localStorage.getItem('accounts'));
      return { added: added, total: acc.length, favA1: JSON.parse(localStorage.getItem('fav_a1') || '{}'), favA2: JSON.parse(localStorage.getItem('fav_a2') || '{}') };
    });
  }, made[1]);
  await ctx2.close(); return out;
}

/* seeking a movie on a slow server. Samsung: while a seek runs, every other AVPlay call blocks until the seek's callback fires,
 * so the app must not touch AVPlay until then. The simulator blocks the page for real on such a call. Measured: the longest
 * time the page could not run (a 50 ms heartbeat), how long Back takes, where the movie lands, pause during a seek, and resuming
 * from the saved position. Server model for this test: 1.5 s to answer a seek, then 1.25x real time. */
async function vodSeek(browser) {
  var x = await toLive(browser), page = x.page, out = {};
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await sleep(300);
  await press(page, 'ArrowRight'); await sleep(150); await press(page, 'Enter'); await waitScr(page, 'lib', 8000); await sleep(1500);
  await press(page, 'ArrowRight'); await sleep(600); await press(page, 'Enter'); await waitScr(page, 'detail', 8000); await sleep(800);
  var t = await press(page, 'Enter'); await waitScr(page, 'vod', 8000); var f = await waitFrame(page, t, 20000); out.okToFrame = f ? Math.round(f.t - t) : null;
  await sleep(1500);
  await page.evaluate(function () {
    __sim.seekCfg = { rtt: 1500, rate: 1.25 }; __sim.blocked = []; __sim.seeks = [];
    window.__hb = { last: performance.now(), max: 0 }; clearInterval(window.__hbT);
    window.__hbT = setInterval(function () { var n = performance.now(), g = n - __hb.last; if (g > __hb.max) __hb.max = g; __hb.last = n; }, 50);
  });
  function st() { return page.evaluate(function () { var P = window.__tv.Player; return { scr: window.__stalker.S.screen, pos: __sim.pos(), seeking: __sim.seeking(), state: __sim.state, ms: P.ms, paused: !!P.paused,
    hb: Math.round(__hb.max), blocked: __sim.blocked.length, blockedMs: __sim.blocked.reduce(function (q, b) { return q + b.ms; }, 0), seeks: __sim.seeks.length }; }); }
  function hbReset() { return page.evaluate(function () { __hb.max = 0; __hb.last = performance.now(); __sim.blocked = []; __sim.seeks = []; }); }
  async function settle(max) {                               // until no seek has been running for 1.5 s (a queued follow-up seek may start)
    var t0 = Date.now(), quiet = 0;
    while (Date.now() - t0 < max) { var q = await st(); if (q.seeking) quiet = 0; else if (!quiet) quiet = Date.now(); else if (Date.now() - quiet > 1500) return quiet - t0; await sleep(100); }
    return -1;
  }
  function phase(s, extra) { var o = { mainThreadMaxMs: s.hb, blockedCalls: s.blocked, blockedMs: s.blockedMs, seeks: s.seeks }; for (var k in extra) o[k] = extra[k]; return o; }
  // A: 12 quick presses (+4 min), then 3 more while that seek is still running (+30 s)
  await hbReset(); var p0 = (await st()).ms, i;
  for (i = 0; i < 12; i++) { await press(page, 'ArrowRight'); await sleep(120); }
  await sleep(2200);
  for (i = 0; i < 3; i++) { await press(page, 'ArrowRight'); await sleep(120); }
  var landed = await settle(90000), sA = await st();
  out.A_jump = phase(sA, { landedAfterLastKeyMs: landed, wantSec: 270, gotSec: Math.round((sA.pos - p0) / 1000) });
  // B: OK (pause) while a seek runs
  await hbReset();
  for (i = 0; i < 3; i++) { await press(page, 'ArrowRight'); await sleep(120); }
  await sleep(1000); await press(page, 'Enter'); await settle(60000); var sB = await st();
  out.B_pauseDuringSeek = phase(sB, { player: sB.state, appPaused: sB.paused });
  await press(page, 'Enter'); await sleep(800); out.B_resumeAfter = (await st()).state;
  // C: Back while a seek runs, then open the movie again (Resume button)
  await hbReset();
  for (i = 0; i < 6; i++) { await press(page, 'ArrowRight'); await sleep(120); }
  await sleep(1100); var tb = Date.now(); await press(page, 'Escape');
  var after = await waitScr(page, ['detail', 'hub'], 60000), tBack = Date.now() - tb, tRel = -1;
  for (var w = 0; w < 600; w++) { var q = await st(); if (q.state === 'NONE' || q.state === 'IDLE') { tRel = Date.now() - tb; break; } await sleep(100); }
  var sC = await st(); out.C_backDuringSeek = phase(sC, { screen: after, backToScreenMs: tBack, backToReleasedMs: tRel });
  // D: resume from the saved position
  await hbReset(); await sleep(300);
  var saved = await page.evaluate(function () { var b = window.__stalker.Nav.cur; return b ? b.getAttribute('data-act') : ''; });
  var td = await press(page, 'Enter'); await waitScr(page, 'vod', 8000); var fd = await waitFrame(page, td, 60000); await settle(60000); var sD = await st();
  out.D_resume = phase(sD, { button: saved, toFrameMs: fd ? Math.round(fd.t - td) : null, atSec: Math.round(sD.pos / 1000) });
  // E: Back during a seek and straight away open it again: the new open has to wait for the seek without blocking anything
  await hbReset();
  for (i = 0; i < 6; i++) { await press(page, 'ArrowRight'); await sleep(120); }
  await sleep(1100); await press(page, 'Escape'); await waitScr(page, ['detail', 'hub'], 60000); await sleep(150);
  var te = await press(page, 'Enter'); await waitScr(page, 'vod', 60000); var fe = await waitFrame(page, te, 60000); await settle(60000); var sE = await st();
  out.E_reopenDuringSeek = phase(sE, { toFrameMs: fe ? Math.round(fe.t - te) : null, player: sE.state, atSec: Math.round(sE.pos / 1000) });
  await press(page, 'Escape'); await waitScr(page, ['detail', 'hub'], 60000);
  await viol(page, 'vodSeek'); await x.ctx.close(); return out;
}

/* movie posters in the forms providers send (see pic() in mock-server.js): every picture that can load must show; a dead one
 * leaves the letter; Diag counts each outcome. Plus what imgFix / imgTag make of each form. */
async function pictures(browser) {
  await cfg({ n: 300, down: 0, dead: '', pics: 1, vod: 40 });
  var ctx = await newCtx(browser, { accounts: [ACCS()[1]], lastAcc: 'a2' }), page = await open(ctx), out = {};
  await waitScr(page, 'accounts'); await press(page, 'Enter'); await waitScr(page, 'hub', 20000); await sleep(400);
  await press(page, 'ArrowRight'); await sleep(150); await press(page, 'Enter'); await waitScr(page, 'lib', 8000); await sleep(3500);
  out.lib = await page.evaluate(function () {
    var im = [].slice.call(document.querySelectorAll('#s-lib .gp img')), D = window.__tv.Diag.img;
    return { tiles: document.querySelectorAll('#s-lib .gc').length, imgs: im.length, shown: im.filter(function (x) { return x.complete && x.naturalWidth > 0; }).length,
      letterOnly: [].slice.call(document.querySelectorAll('#s-lib .gp')).filter(function (g) { return !g.querySelector('img'); }).length, ok: D.ok, viaHttp: D.alt, failed: D.bad, lastFailedFrom: D.last };
  });
  out.fix = await page.evaluate(function () { var T = window.__tv; return ['//h.tv/a.jpg', '/img/a.jpg', 'img/a.jpg', 'h.tv/a.jpg', ' https://h.tv/a.jpg ', ''].map(function (u) { return T.imgFix(u); }); });
  out.tag = await page.evaluate(function () { var T = window.__tv, d = document.createElement('div');
    return ['https://image.tmdb.org/t/p/w600_and_h900_bestv2/x.jpg', 'https://cdn.example/t/p/w600_and_h900_bestv2/x.jpg', 'http://h.tv/a|b.jpg', 'http://h.tv:80/a.jpg', 'http://h.tv:8080/a.jpg'].map(function (u) { d.innerHTML = T.imgTag(u, 'w500'); var i = d.firstChild; return i.getAttribute('data-src') + '  alt=' + (i.getAttribute('data-alt') || ''); }); });
  await sleep(3000);                                         // the failed one and the empty ones take their picture from the details
  out.after = await page.evaluate(function () { var im = [].slice.call(document.querySelectorAll('#s-lib .gp img')), D = window.__tv.Diag.img;
    return { shown: im.filter(function (x) { return x.complete && x.naturalWidth > 0; }).length, letterOnly: [].slice.call(document.querySelectorAll('#s-lib .gp')).filter(function (g) { return !g.querySelector('img'); }).length, fromDetails: D.det, failed: D.bad }; });
  out.diag = await page.evaluate(function () { var P = window.__tv.Diag.pics; return { listed: P.n, withPic: P.ok, by: P.by, emptyFields: P.empty }; });
  await viol(page, 'pictures'); await ctx.close();
  // Stalker: the picture is in "pic", a path on the portal (screenshot_uri empty)
  var c2 = await newCtx(browser, { accounts: [ACCS()[0]], lastAcc: 'a1' }), p2 = await open(c2);
  await waitScr(p2, 'accounts'); await press(p2, 'Enter'); await waitScr(p2, 'hub', 20000); await sleep(400);
  await press(p2, 'ArrowRight'); await sleep(150); await press(p2, 'Enter'); await waitScr(p2, 'lib', 8000); await sleep(1500);
  await press(p2, 'ArrowRight'); await sleep(2500);
  out.stalker = await p2.evaluate(function () { var im = [].slice.call(document.querySelectorAll('#s-lib .gp img')), P = window.__tv.Diag.pics;
    return { tiles: document.querySelectorAll('#s-lib .gc').length, shown: im.filter(function (x) { return x.complete && x.naturalWidth > 0; }).length, by: P.by, sample: im.length ? im[0].getAttribute('src').replace(/^https?:\/\/[^\/]+/, '') : '' }; });
  await viol(p2, 'pictures'); await c2.close();
  // a picture server that never answers (most posters), with the details (get_vod_info) on a working one
  await cfg({ pics: 2 }); await get('__reset');
  var c3 = await newCtx(browser, { accounts: [ACCS()[1]], lastAcc: 'a2' }), p3 = await open(c3);
  await waitScr(p3, 'accounts'); await press(p3, 'Enter'); await waitScr(p3, 'hub', 20000); await sleep(400);
  await press(p3, 'ArrowRight'); await sleep(150); await press(p3, 'Enter'); await waitScr(p3, 'lib', 8000);
  var t3 = Date.now(), seen = [];
  for (var w = 0; w < 6; w++) { await sleep(5000); seen.push(await p3.evaluate(function () { return [].slice.call(document.querySelectorAll('#s-lib .gp img')).filter(function (x) { return x.complete && x.naturalWidth > 0 && x.getAttribute('src'); }).length; })); }
  out.hang = await p3.evaluate(function () { var D = window.__tv.Diag.img, H = {}; Object.keys(D.hosts).forEach(function (k) { var q = D.hosts[k]; H[k.replace(/^https?:\/\//, '')] = [q.ok, q.slow, q.err, q.skip]; });
    return { tiles: document.querySelectorAll('#s-lib .gc').length, shown: [].slice.call(document.querySelectorAll('#s-lib .gp img')).filter(function (x) { return x.complete && x.naturalWidth > 0 && x.getAttribute('src'); }).length, timedOut: D.slow, fromDetails: D.det, hosts: H }; });
  out.hang.shownEvery5s = seen; var j = await get('__stats'); if (typeof j === 'string') j = JSON.parse(j); out.hang.server = { hangAsked: j.imghang || 0, hangCancelled: j['imghang:closed'] || 0 };
  await cfg({ pics: 0 });
  await viol(p3, 'pictures'); await c3.close(); return out;
}

/* the picture on Samsung's player: only documented display modes, the full-screen rect, "zoom" becomes "fill", the rect is
 * set again once the stream's real size is known, and the 4K fix (for a TV that takes a 3840x2160 rect) */
async function display(browser) {
  var x = await toLive(browser), page = x.page, out = {}, t, k, q;
  function sim() { return page.evaluate(function () { return { scr: window.__stalker.S.screen, rect: __sim.rect, mode: String(__sim.mode).replace('PLAYER_DISPLAY_MODE_', ''), shows: __sim.shows(), rects: __sim.rects.length, disp: window.__tv.Diag.disp }; }); }
  function brief(q) { return q.shows + ' ' + q.mode; }
  async function played(key) { var a = await press(page, key); await waitFrame(page, a, 15000); await sleep(900); return sim(); }
  // the channel list's small picture and full screen, there and back, for an HD and a 4K channel; also on a TV that puts the rect back to the whole screen when LETTER_BOX is set after it
  out.preview = await sim(); out.small = {};
  for (k of ['hd', '4k', '4k tizen9']) {
    await page.evaluate(function (k) { __sim.video = /4k/.test(k) ? { w: 3840, h: 2160 } : { w: 1920, h: 1080 }; __sim.tizen9 = /tizen9/.test(k); }, k);
    await press(page, 'ArrowDown'); q = [brief(await played('Enter'))];
    await press(page, 'Enter'); await sleep(700); q.push(brief(await sim())); await press(page, 'Escape'); await sleep(700); q.push(brief(await sim())); out.small[k] = q;
  }
  out.small.ratios = {}; for (k of ['auto', 'fill', 'zoom', '169', '43', '219']) { await page.evaluate(function (a) { var T = window.__tv; T.Prefs.aspect = a; T.Player.applyAspect(); }, k); await sleep(100); out.small.ratios[k] = brief(await sim()); }
  await page.evaluate(function () { window.__tv.Prefs.aspect = 'fit'; });
  out.small.shapes = {}; for (k of ['640x480', '1920x800', '720x576', '1440x1080', '3840x2160']) { await page.evaluate(function (k) { var q = k.split('x').map(Number); __sim.video = { w: q[0], h: q[1] }; window.__tv.Player._vsize(); }, k); await sleep(100); out.small.shapes[k] = brief(await sim()); }
  await page.evaluate(function () { __sim.tizen9 = false; });
  // PLAY/PAUSE on the list: the next way for this kind of channel (here 4K), then back to the first; "once" opens the channel again after full screen
  out.ways = []; for (k = 0; k < 5; k++) { var o0 = await page.evaluate(function () { return __sim.counts.open; }); q = await played('MediaPlayPause'); var w = { shows: brief(q), disp: q.disp, toast: await txt(page, '#toast'), opened: (await page.evaluate(function () { return __sim.counts.open; })) - o0 };
    await press(page, 'Enter'); await sleep(500); w.full = brief(await sim()); o0 = await page.evaluate(function () { return __sim.counts.open; }); await press(page, 'Escape'); await sleep(2600); w.back = brief(await sim()); w.openedAgain = (await page.evaluate(function () { return __sim.counts.open; })) - o0; out.ways.push(w); }
  out.saved = await page.evaluate(function () { return { uhd: localStorage.getItem('smU'), hd: localStorage.getItem('smH') }; });
  await page.evaluate(function () { __sim.video = { w: 1920, h: 1080 }; }); await press(page, 'ArrowDown'); await played('Enter');
  await press(page, 'Enter'); await sleep(1500); out.full = await sim();
  out.modes = {};
  for (k of ['fit', 'auto', 'fill', 'zoom', '169', '43', '219']) {
    await page.evaluate(function (a) { var T = window.__tv; T.Prefs.aspect = a; T.Player.applyAspect(); }, k); await sleep(80);
    q = await sim(); out.modes[k] = q.rect + ' ' + q.mode;
  }
  await page.evaluate(function () { var T = window.__tv; T.Prefs.aspect = 'fit'; __sim.video = { w: 3840, h: 2160 }; T.Player._vsize(); }); await sleep(80);
  out.full4k = brief(await sim()); out.shapes4k = {}; for (k of ['4096x2160', '3840x1600', '2880x2160']) { await page.evaluate(function (k) { var q = k.split('x').map(Number); __sim.video = { w: q[0], h: q[1] }; window.__tv.Player._vsize(); }, k); await sleep(80); out.shapes4k[k] = brief(await sim()); }
  // the owner's TV and his saved settings: it takes a rect of 3840x2160, and "fix 4K picture" is still on from an older version. A 4K channel opened in full screen, then from the list, then back
  await viol(page, 'display'); await page.evaluate(function () { __sim.uhdRects = true; __sim.video = { w: 3840, h: 2160 }; window.__tv.Prefs.uhdFix = true; });
  t = await press(page, 'ArrowUp'); await waitFrame(page, t, 15000); q = [brief(await sim())]; await sleep(900); q.push(brief(await sim())); await press(page, 'Escape'); await sleep(700); q.push(brief(await sim())); await press(page, 'Enter'); await sleep(700); q.push(brief(await sim())); out.owner = q;
  // a TV that places 4K in 3840x2160: the menu in full screen goes to the next way until the picture is whole; the next 4K channel is right at once, an HD one is not touched
  await page.evaluate(function () { __sim.plane4k = true; window.__tv.Player.applyAspect(); }); await sleep(100); q = [brief(await sim())]; await press(page, 'KeyY'); await sleep(250);
  if (await page.evaluate(function () { var M = window.__tv.menu, i = -1; M.items.forEach(function (x, k) { if (x.big) i = k; }); if (i < 0) return false; M.idx = i; return true; })) for (k = 0; k < 4; k++) { await press(page, 'Enter'); await sleep(120); q.push(brief(await sim())); if (/^0,0,1920,1080 /.test(q[q.length - 1])) break; }
  else q.push('no way in the menu'); out.plane4k = { ways: q, line: await page.evaluate(function () { var e = document.querySelector('#pmenu .pmi.focus'); return e && e.textContent; }), saved: await page.evaluate(function () { return localStorage.getItem('fuU'); }) };
  await press(page, 'Escape'); await sleep(200); t = await press(page, 'ArrowUp'); await waitFrame(page, t, 15000); await sleep(900); out.plane4k.nextChannel = brief(await sim()); await page.evaluate(function () { __sim.video = { w: 1920, h: 1080 }; }); t = await press(page, 'ArrowUp'); await waitFrame(page, t, 15000); await sleep(900); out.plane4k.hdChannel = brief(await sim());
  out.plane4k.menuOnHd = await page.evaluate(function () { return window.__tv.Player.uhd(); }); await page.evaluate(function () { localStorage.removeItem('fuU'); __sim.plane4k = false; __sim.uhdRects = false; });
  // a new channel: the rect is sent at open and again after the first picture
  var r0 = (await sim()).rects; t = await press(page, 'ArrowUp'); await waitFrame(page, t, 15000); await sleep(900);
  out.rectsPerTune = (await sim()).rects - r0;
  await viol(page, 'display'); await x.ctx.close(); return out;
}

/* the provider's picture server never answers the TV: the pictures come through the image cache (wsrv.nl, here the mock),
 * and the next time the app starts that server goes to the cache first */
async function picProxy(browser) {
  await cfg({ n: 300, down: 0, dead: '', pics: 3, vod: 40 }); await get('__reset');
  var ctx = await newCtx(browser, { accounts: [ACCS()[1]], lastAcc: 'a2', prefs: { posters: false } }), page = await open(ctx), out = {};
  async function toLib(p) {
    await p.evaluate(function (b) { window.__tv.imgProxyBase(b); }, BASE + 'wsrv/?url=');
    await waitScr(p, 'accounts'); await press(p, 'Enter'); await waitScr(p, 'hub', 20000); await sleep(400);
    await press(p, 'ArrowRight'); await sleep(150); await press(p, 'Enter'); await waitScr(p, 'lib', 8000);
  }
  function shown(p) { return p.evaluate(function () { return [].slice.call(document.querySelectorAll('#s-lib .gp img')).filter(function (x) { return x.complete && x.naturalWidth > 0 && x.getAttribute('src'); }).length; }); }
  async function watch(p) { var seen = []; for (var w = 0; w < 4; w++) { await sleep(3000); seen.push(await shown(p)); } return seen; }
  await toLib(page);
  out.first = { shownEvery3s: await watch(page) };
  var j = await get('__stats'); if (typeof j === 'string') j = JSON.parse(j);
  out.first.server = { hangAsked: j.imghang || 0, viaCache: j.wsrv || 0 };
  out.first.diag = await page.evaluate(function () { var D = window.__tv.Diag.img; return { ok: D.ok, alt: D.alt, failed: D.bad, timedOut: D.slow, fromDetails: D.det }; });
  out.first.saved = await page.evaluate(function () { return Object.keys(JSON.parse(localStorage.getItem('imgSlow') || '{}')); });
  await get('__reset');
  await page.reload(); await sleep(800); await toLib(page);
  out.next = { shownEvery3s: await watch(page) };
  j = await get('__stats'); if (typeof j === 'string') j = JSON.parse(j);
  out.next.server = { hangAsked: j.imghang || 0, viaCache: j.wsrv || 0 };
  out.next.diag = await page.evaluate(function () { var D = window.__tv.Diag.img; return { ok: D.ok, alt: D.alt, failed: D.bad, timedOut: D.slow, fromDetails: D.det }; });
  // which addresses may go to the image cache: a public picture server yes; the account's own server, a login, the account's
  // user name or password, or the home network never
  out.privacy = await page.evaluate(function (port) { var T = window.__tv; T.imgProxyBase('https://wsrv.nl/?url=');
    var S = window.__stalker.S, keep = S.acc; S.acc = { portal: 'http://my.portal.tv:8080/c/', user: 'secretuser', pass: 'Secr3tPw', mac: '00:1A:79:AB:CD:EF' };
    var r = {}; [['public', 'http://pics.example/a.jpg'], ['ownServer', 'http://my.portal.tv:8080/images/a.jpg'], ['login', 'http://h.tv/img.php?username=x&password=y'],
      ['userInPath', 'http://h.tv/secretuser/a.jpg'], ['passInPath', 'http://h.tv/i/secr3tpw.jpg'], ['macEncoded', 'http://h.tv/i.jpg?m=00%3A1A%3A79%3AAB%3ACD%3AEF'],
      ['homeNet', 'http://192.168.1.5/a.jpg'], ['userAtHost', 'http://a:b@h.tv/a.jpg']].forEach(function (c) {
      var d = document.createElement('div'); d.innerHTML = T.imgTag(c[1], 'w342'); var im = d.firstChild;
      r[c[0]] = ((im.getAttribute('data-src') || '') + '|' + (im.getAttribute('data-alt') || '')).indexOf('wsrv.nl') >= 0; });
    S.acc = keep; return r; }, 0);
  // the setting: hub → settings → "Pictures through wsrv.nl…" → OK turns it off, OK again on
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await sleep(300);
  await navTo(page, '#s-hub [data-act="settings"]'); await press(page, 'Enter'); await waitScr(page, 'settings', 8000); await sleep(300);
  out.setting = { row: await navTo(page, '#s-settings [data-act="imgProxy"]') };
  function pv() { return page.evaluate(function () { var e = document.querySelector('#s-settings [data-act="imgProxy"] .sv'); return [JSON.parse(localStorage.getItem('prefs') || '{}').imgProxy, e ? e.textContent : null]; }); }
  out.setting.before = await pv(); await press(page, 'Enter'); await sleep(300); out.setting.afterOk = await pv();
  await navTo(page, '#s-settings [data-act="imgProxy"]'); await press(page, 'Enter'); await sleep(300); out.setting.afterOk2 = await pv();
  await cfg({ pics: 0 });
  await viol(page, 'picProxy'); await ctx.close(); return out;
}

/* posters by the title's name (posters.js), as on the owner's TV: the provider's picture server never answers, and neither does the
 * image cache. The film databases are played by the mock server: they know "Story N" / "Hekaya N" / "Saga N" with their years. */
async function byName(browser) {
  var out = {}, KEY = '0123456789abcdef0123456789abcdef';
  async function lib(ctx, kind, prep) {
    var p = await open(ctx); if (prep) await prep(p);
    await waitScr(p, 'accounts'); await press(p, 'Enter'); await waitScr(p, 'hub', 20000); await sleep(400);
    for (var i = 0; i < (kind === 'series' ? 2 : 1); i++) { await press(p, 'ArrowRight'); await sleep(150); }
    await press(p, 'Enter'); await waitScr(p, 'lib', 8000);
    await p.evaluate(function (b) { window.__tv.imgProxyBase(b); }, 'http://wsrv.example:' + PORT + '/wsrv/?url='); return p;
  }
  function tiles(p) { return p.evaluate(function () { var g = [].slice.call(document.querySelectorAll('#s-lib .gc')); return { tiles: g.length, shown: g.filter(function (c) { var x = c.querySelector('.gp img'); return x && x.complete && x.naturalWidth > 0 && x.getAttribute('src'); }).length }; }); }
  async function watch(p, n, ms) { var seen = []; for (var i = 0; i < n; i++) { await sleep(ms); seen.push((await tiles(p)).shown); } return seen; }
  function letters(p) { return p.evaluate(function () { return [].slice.call(document.querySelectorAll('#s-lib .gc')).filter(function (c) { return !c.querySelector('.gp img'); }).map(function (c) { return c.querySelector('.gn').textContent; }); }); }
  async function stats() { var j = await get('__stats'); if (typeof j === 'string') j = JSON.parse(j); var o = {}; Object.keys(j).forEach(function (k) { if (/^(cm|hub|tvm|wiki|wd|tmdb|dns|imghang|imgslow|wsrv|img$)/.test(k)) o[k] = j[k]; }); await get('__reset'); return o; }
  function diag(p) { return p.evaluate(function () { var D = window.__tv.Diag; return { ok: D.img.ok, alt: D.img.alt, byName: D.img.name, failed: D.img.bad, hung: D.img.slow, find: D.find, probe: D.probe }; }); }
  var base = { accounts: [ACCS()[1]], lastAcc: 'a2' };
  // A: first start, nothing known yet
  await cfg({ n: 300, down: 0, dead: '', pics: 3, vod: 40, names: 1, wsrvHang: 1, cmHang: 0 }); await get('__reset');
  var ctx = await newCtx(browser, base), page = await lib(ctx, 'movie');
  out.first = { shownEvery2s: await watch(page, 7, 2000) }; await sleep(3000); out.first.end = await tiles(page); out.first.letters = await letters(page); out.first.server = await stats(); out.first.diag = await diag(page);
  await page.screenshot({ path: '/tmp/byname-lib.png' });
  // a title's page: its poster (bigger) and a wide background, both by name
  await press(page, 'ArrowRight'); await sleep(200); await press(page, 'Enter'); await waitScr(page, 'detail', 8000); await sleep(1800);
  out.detail = await page.evaluate(function () { function im(q) { var x = document.querySelector('#s-detail ' + q + ' img'); return x && x.naturalWidth > 0 ? x.getAttribute('src').replace(/^https?:\/\/[^\/]+/, '') : null; } return { title: document.querySelector('#s-detail h1').textContent, poster: im('.dposter'), back: im('.dback') }; });
  await press(page, 'Escape'); await waitScr(page, 'lib', 8000); await sleep(200); await press(page, 'Escape'); await sleep(200);
  // the diagnostics page: the pictures come first
  await press(page, 'Escape'); await waitScr(page, 'hub', 8000); await sleep(200);
  await navTo(page, '#s-hub [data-act="settings"]'); await press(page, 'Enter'); await waitScr(page, 'settings', 8000); await sleep(200);
  await navTo(page, '#s-settings [data-act="perfdiag"]'); await press(page, 'Enter'); await sleep(400);
  out.diagRows = await page.evaluate(function () { return [].slice.call(document.querySelectorAll('#s-settings .srow')).slice(0, 12).map(function (r) { return r.querySelector('.sl').textContent + ' = ' + r.querySelector('.sv').textContent; }); });
  await page.screenshot({ path: '/tmp/byname-diag.png' });
  // B: the next start - the dead server and the posters found are remembered
  await page.close(); await sleep(300); await get('__reset');
  page = await lib(ctx, 'movie'); out.next = { shownEvery500ms: await watch(page, 6, 500) }; out.next.server = await stats(); out.next.letters = await letters(page);
  await viol(page, 'byName'); await ctx.close();
  // B2: the first start after 3.8.6, which remembered the dead server by its address
  ctx = await newCtx(browser, { accounts: base.accounts, lastAcc: 'a2', imgSlow: (function () { var o = {}; o['http://pics.example:' + PORT] = Date.now(); return o; })() }); page = await lib(ctx, 'movie');
  out.upgrade = { shownEvery1s: await watch(page, 5, 1000), server: await stats() }; await ctx.close();
  // C: a provider without any picture address
  await cfg({ pics: 0 }); ctx = await newCtx(browser, base); page = await lib(ctx, 'movie');
  out.noPics = { shownEvery1s: await watch(page, 5, 1000), server: await stats() }; await ctx.close();
  // D: with the owner's TMDB key; then a wrong key
  ctx = await newCtx(browser, { accounts: base.accounts, lastAcc: 'a2', tmdbKey: KEY }); page = await lib(ctx, 'movie');
  out.tmdb = { shownEvery1s: await watch(page, 4, 1000), server: await stats() }; await ctx.close();
  ctx = await newCtx(browser, { accounts: base.accounts, lastAcc: 'a2', tmdbKey: KEY.replace(/0/g, 'f') }); page = await lib(ctx, 'movie');
  out.badKey = { shownEvery1s: await watch(page, 5, 1000), server: await stats() }; await ctx.close();
  // E: Cinemeta and its posters do not answer this TV either: Wikipedia
  await cfg({ cmHang: 1 }); ctx = await newCtx(browser, base); page = await lib(ctx, 'movie');
  out.cinemetaHangs = { shownEvery3s: await watch(page, 9, 3000), server: await stats(), diag: await diag(page) }; await ctx.close();
  // F: series (Cinemeta has none, TVmaze has them)
  await cfg({ cmHang: 0 }); ctx = await newCtx(browser, base); page = await lib(ctx, 'series');
  out.series = { shownEvery1s: await watch(page, 9, 1000), server: await stats() }; await ctx.close();
  // F2: a picture server that brings one picture in five and lets the others hang; then the next category
  await cfg({ pics: 5 }); ctx = await newCtx(browser, base); page = await lib(ctx, 'movie');
  out.shaky = { shownEvery2s: await watch(page, 9, 2000), server: await stats() };
  await press(page, 'ArrowDown'); await sleep(400); out.shaky.nextCategoryEvery1s = await watch(page, 6, 1000); out.shaky.nextServer = await stats(); out.shaky.diag = await diag(page); await ctx.close();
  // G: a slow picture server (8 s a picture), titles by name turned off: the background check finds out and the server is used again
  await cfg({ pics: 4 }); ctx = await newCtx(browser, base); page = await lib(ctx, 'movie', function (p) { return p.evaluate(function () { window.__tv.Prefs.posters = false; window.__tv.Prefs.imgProxy = false; }); });
  out.slowServer = { shownEvery5s: await watch(page, 10, 5000), server: await stats(), diag: await diag(page), remembered: await page.evaluate(function () { return [localStorage.getItem('imgSlow'), localStorage.getItem('imgVia')]; }) }; await ctx.close();
  // I: a TV that cannot make https connections to the film database and its pictures: both over http
  await cfg({ pics: 0 }); ctx = await newCtx(browser, base); await ctx.addInitScript('window.__posterBase.cinemeta = ' + JSON.stringify('https://127.0.0.1:' + PORT + '/cm') + '; window.__posterBase.metahub = ' + JSON.stringify('https://127.0.0.1:' + PORT + '/hub') + ';');
  page = await lib(ctx, 'movie'); out.noTls = { shownEvery1s: await watch(page, 6, 1000), server: await stats(), diag: await diag(page) }; await ctx.close();
  // H: the key form refuses nonsense, tests a key, saves it
  await cfg({ pics: 0 }); ctx = await newCtx(browser, base); page = await open(ctx); await waitScr(page, 'accounts'); await press(page, 'Enter'); await waitScr(page, 'hub', 20000); await sleep(300);
  await navTo(page, '#s-hub [data-act="settings"]'); await press(page, 'Enter'); await waitScr(page, 'settings', 8000); await sleep(200);
  await navTo(page, '#s-settings [data-act="tmdb"]'); await press(page, 'Enter'); await waitScr(page, 'form', 8000); await sleep(200);
  async function type(v) { await page.evaluate(function (x) { document.getElementById('in-tmdbKey').value = x; }, v); }
  async function act(a) { await navTo(page, '#s-form [data-act="' + a + '"]'); await press(page, 'Enter'); await sleep(700); return page.evaluate(function () { var e = document.getElementById('fstatus'); return [window.__stalker.S.screen, e ? e.textContent : '']; }); }
  out.key = {}; await type('abc'); out.key.nonsense = await act('save'); await type(KEY.replace(/0/g, 'f')); out.key.wrongTest = await act('test'); await type(KEY); out.key.goodTest = await act('test'); out.key.save = await act('save');
  out.key.row = await txt(page, '#s-settings [data-act="tmdb"] .sv');
  await cfg({ pics: 0, names: 0, wsrvHang: 0, cmHang: 0 });
  await viol(page, 'byName'); await ctx.close(); return out;
}

/* the moving background of a title's page (js/scenes.js): scenes from the film in a silent <video>, or a slideshow. What matters:
 * the <video> is gone and its connection closed before AVPlay opens, nothing is opened when the subscription is in use, and
 * whatever fails ends in pictures */
async function scenes(browser) {
  if (!fs.existsSync(FILM)) cp.execFileSync(path.join(__dirname, 'make-film.sh'), [FILM], { stdio: 'inherit' });
  var out = {}, base = { accounts: [ACCS()[1]], lastAcc: 'a2' }, DEF = { n: 300, down: 0, dead: '', vod: 40, names: 1, pics: 0, film: 1, rate: 600000, maxc: 1, act: 0, lag: 0, strict: 0, backs: 3 };
  async function film() { var j = await get('__film'); return typeof j === 'string' ? JSON.parse(j) : j; }
  async function reqs() { var j = await get('__stats'), o = {}; Object.keys(j).forEach(function (k) { if (/^(film|xtream:auth|xtream:get_vod_info|stalker:vod:create_link|eps|wide|hub:background|tmdb:|stream$)/.test(k)) o[k] = j[k]; }); await get('__reset'); return o; }
  function st(p) { return p.evaluate(function () { var T = window.__tv, C = T.Scenes.C, v = document.querySelector('#dscene video'); return { on: C.on, film: C.film, slid: C.slid, dv: document.body.classList.contains('dv'), video: !!v, at: v ? Math.round(v.currentTime) : null, muted: v ? v.muted : null, pics: C.pics.length, N: T.Diag.scenes }; }); }
  async function until(p, ms, f) { var t0 = Date.now(), s; while (Date.now() - t0 < ms) { s = await st(p); if (f(s)) { s.ms = Date.now() - t0; return s; } await sleep(50); } s = await st(p); s.ms = -1; return s; }
  async function start(conf, extra, fast) {                                          // to the library (movies)
    await cfg(Object.assign({}, DEF, conf || {})); await get('__film0'); await get('__reset');
    var ctx = await newCtx(browser, Object.assign({}, base, extra || {})), p = await open(ctx); await waitScr(p, 'accounts');
    if (fast !== false) await p.evaluate(function () { var K = window.__tv.Scenes.K; K.show = 2000; K.total = 8000; K.pic = 1500; K.start = 6000; });
    await press(p, 'Enter'); await waitScr(p, 'hub', 20000); await sleep(400); return { ctx: ctx, p: p };
  }
  async function lib(p, kind) { for (var i = 0; i < (kind === 'series' ? 2 : 1); i++) { await press(p, 'ArrowRight'); await sleep(150); } await press(p, 'Enter'); await waitScr(p, 'lib', 8000); await sleep(1500); await press(p, 'ArrowRight'); await sleep(300); }
  async function title(p, right) { for (var i = 0; i < (right || 0); i++) { await press(p, 'ArrowRight'); await sleep(120); } await get('__reset'); await press(p, 'Enter'); await waitScr(p, 'detail', 8000); }
  async function back(p) { await press(p, 'Escape'); await waitScr(p, 'lib', 8000); await sleep(250); }
  function reason(p) { return p.evaluate(function () { return window.__tv.Diag.scenes.why; }); }
  var x, p, s, t, f, l;

  // A: a movie: the scenes, then pictures; the keys while they play
  x = await start(); p = x.p; await lib(p); await title(p);
  s = await until(p, 12000, function (s) { return s.film; }); out.film = { firstPictureAfterPageMs: s.ms, state: s };
  await sleep(300); t = Date.now(); for (var i = 0; i < 10; i++) { await press(p, i % 2 ? 'ArrowLeft' : 'ArrowRight'); } out.film.tenKeysMs = Date.now() - t;
  await p.screenshot({ path: '/tmp/scenes-film.png' });
  s = await until(p, 40000, function (s) { return !s.video; }); out.film.over = { afterMs: s.ms, state: s }; await sleep(300); f = await film(); out.film.server = { openNow: f.now, startedAt: f.log.map(function (l) { return Math.round(l.from / 1000) + 'k'; }), kb: Math.round(f.bytes / 1024) }; out.film.requests = await reqs();
  await sleep(3500); s = await st(p); out.film.then = s; f = await film(); out.film.openedAgain = f.now;
  await p.screenshot({ path: '/tmp/scenes-pics.png' });

  // B: OK (play) while a scene is on: AVPlay may open only after the <video> is gone; then Back: pictures only
  await back(p); await title(p, 1); await until(p, 12000, function (s) { return s.film; }); await sleep(500); await get('__film0');
  l = await p.evaluate(function () { window.__sim.reset(); return performance.now(); }); t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000);
  f = await waitFrame(p, t, 20000); s = await p.evaluate(function (t) { var o = window.__sim.log.filter(function (e) { return e.ev === 'open' && e.t > t; })[0], C = window.__tv.Scenes.C; return { openMs: o ? Math.round(o.t - t) : null, video: !!document.querySelector('#dscene video'), goneBeforeOpenMs: o ? Math.round(o.t - (C.gone - (Date.now() - performance.now()))) : null, layer: getComputedStyle(document.getElementById('dscene')).display }; }, t);
  out.play = { okToPictureMs: f ? Math.round(f.t - t) : null, avplayOpenedAfterMs: s.openMs, videoGoneBeforeMs: s.goneBeforeOpenMs, videoLeft: s.video, layer: s.layer, filmConnections: (await film()).now };
  await sleep(1000); await press(p, 'Escape'); await waitScr(p, 'detail', 8000); s = await until(p, 5000, function (s) { return s.slid; }); await sleep(2500); s = await st(p); out.play.backOnPage = { pictures: s.slid, video: s.video, filmConnections: (await film()).now };

  // C: leaving at every moment: before it starts, while it loads, while it plays
  out.leave = []; l = [300, 1700, 2600, 4500];
  for (i = 0; i < l.length; i++) { await back(p); await get('__film0'); await title(p, 1); await sleep(l[i]); s = await st(p); t = Date.now(); await back(p); await sleep(250); f = await film(); out.leave.push({ afterMs: l[i], was: s.film ? 'film' : s.video ? 'loading' : 'waiting', video: (await st(p)).video, dv: (await st(p)).dv, open: f.now }); await title(p); }
  await viol(p, 'scenes'); await x.ctx.close();

  // D: the subscription is in use on another device; E: a 4K title; two connections, one in use
  x = await start({ act: 1 }); p = x.p; await lib(p); await title(p); await sleep(5000); s = await st(p); out.inUse = { why: await reason(p), pictures: s.slid, requests: await reqs(), filmRequests: (await film()).log.length };
  await cfg({ act: 1, maxc: 2 }); await p.evaluate(function () { window.__tv.Scenes.C.slots = null; }); await back(p); await title(p, 2); s = await until(p, 12000, function (s) { return s.film; }); out.oneOfTwo = { film: s.film, title: await txt(p, '#s-detail h1') };
  await cfg({ act: 0, maxc: 1 }); await back(p); await get('__film0'); await press(p, 'ArrowDown'); await sleep(200); await title(p); await sleep(4000); s = await st(p); out.uhd = { title: await txt(p, '#s-detail h1'), why: await reason(p), pictures: s.slid, filmRequests: (await film()).log.length }; await viol(p, 'scenes'); await x.ctx.close();

  // F: films that do not start: refused, never answering, not a film; after the third none is asked for in this run
  x = await start({ film: 2 }); p = x.p; await lib(p); out.fails = []; l = [2, 3, 4, 1];
  for (i = 0; i < l.length; i++) { await cfg({ film: l[i] }); if (i) await back(p); await get('__film0'); await title(p, i ? 1 : 0); s = await until(p, 12000, function (s) { return s.N.bad > i || s.film; }); await sleep(2500); s = await st(p); out.fails.push({ mode: l[i], why: await reason(p), video: s.video, pictures: s.slid, open: (await film()).now, off: await p.evaluate(function () { return window.__tv.Scenes.C.off; }) }); }
  // the next start on a TV where no film has played yet: after 6 failures in all the setting becomes pictures, and says so
  await cfg({ film: 2 }); await viol(p, 'scenes'); await p.close(); p = await open(x.ctx); await waitScr(p, 'accounts'); await press(p, 'Enter'); await waitScr(p, 'hub', 20000); await sleep(400); await lib(p);
  for (i = 0; i < 3; i++) { if (i) await back(p); await title(p, i ? 1 : 0); await until(p, 12000, function (s) { return s.N.bad > i; }); await sleep(300); }
  await sleep(6000); out.neverWorks = await p.evaluate(function () { var e = document.getElementById('toast'); return { failedThisRun: window.__tv.Diag.scenes.bad, setting: window.__tv.Prefs.scenes, toast: e.style.display === 'block' ? e.textContent : '' }; });
  await viol(p, 'scenes'); await x.ctx.close();

  // G: a server that notices a closed connection late and refuses the next one meanwhile: the player tries again by itself, and
  // no scenes are opened after that in this run (after the second time: never again on this account)
  x = await start(); p = x.p; await lib(p); await title(p); s = await until(p, 12000, function (s) { return s.film; }); await sleep(600);
  await cfg({ strict: 1, lag: 1500 }); t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000); f = await waitFrame(p, t, 20000);
  out.refusedOnce = { film: s.film, okToPictureMs: f ? Math.round(f.t - t) : null, refused: (await reqs())['film:403'] || 0 }; await cfg({ strict: 0 });
  await sleep(500); await press(p, 'Escape'); await waitScr(p, 'detail', 8000); await back(p); await title(p, 1); await sleep(4500); s = await st(p); out.refusedOnce.nextTitle = { video: s.video, film: s.film, pictures: s.slid, why: s.N.why, saved: await p.evaluate(function () { return JSON.parse(localStorage.getItem('scNo')); }) };
  // a title that cannot be played at all, right after its scenes: the error comes in the end
  await p.evaluate(function () { window.__tv.Scenes.set('video'); }); await back(p); await title(p, 1); s = await until(p, 12000, function (s) { return s.film; }); await cfg({ strict: 1, maxc: 0 }); t = Date.now(); await press(p, 'Enter'); await waitScr(p, 'vod', 8000);
  for (i = 0; i < 300; i++) { l = await p.evaluate(function () { var m = document.getElementById('stageMsg'); return m && m.className; }); if (/err/.test(l || '')) break; await sleep(50); } out.neverPlays = { film: s.film, errorAfterMs: Date.now() - t, stage: l, refused: (await reqs())['film:403'] || 0 };
  await viol(p, 'scenes'); await x.ctx.close();
  // OK while the scenes still load: a server that refuses at first (its fault is known once the next try plays), and a dead title (nothing is concluded)
  x = await start({ film: 3 }); p = x.p; await lib(p); await title(p); s = await until(p, 8000, function (s) { return s.video; }); await sleep(300); await cfg({ strict: 1, lag: 1500 }); t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000); f = await waitFrame(p, t, 20000);
  out.whileLoading = { video: s.video, okToPictureMs: f ? Math.round(f.t - t) : null, off: await p.evaluate(function () { return window.__tv.Scenes.C.off; }) }; await cfg({ strict: 0, lag: 0 }); await sleep(400); await press(p, 'Escape'); await waitScr(p, 'detail', 8000);
  await p.evaluate(function () { window.__tv.Scenes.set('video'); }); await cfg({ dead: 'vod5039' }); await back(p); await title(p, 1); s = await until(p, 8000, function (s) { return s.video; }); await sleep(300); t = Date.now(); await press(p, 'Enter'); await waitScr(p, 'vod', 8000);
  for (i = 0; i < 300; i++) { l = await p.evaluate(function () { var m = document.getElementById('stageMsg'); return m && m.className; }); if (/err/.test(l || '')) break; await sleep(50); } out.deadTitle = { title: await p.evaluate(function () { return window.__tv.vodCtx().name; }), video: s.video, errorAfterMs: Date.now() - t, stage: l, off: await p.evaluate(function () { return window.__tv.Scenes.C.off; }) }; await cfg({ dead: '', film: 1 });
  await press(p, 'Escape'); await waitScr(p, 'detail', 8000); await back(p); await title(p, 1); s = await until(p, 12000, function (s) { return s.film; }); out.deadTitle.nextTitleHasScenes = s.film; await viol(p, 'scenes'); await x.ctx.close();

  // OK pressed before the title's details are here: they arrive while it plays and must not bring the background back over the film
  x = await start(); p = x.p; await lib(p); await cfg({ rtt: 900 }); await press(p, 'ArrowRight'); await sleep(60); await press(p, 'Enter'); await waitScr(p, 'detail', 8000); await sleep(150); t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000);
  f = await waitFrame(p, t, 25000); out.quickOk = { played: !!f }; await sleep(4000); out.quickOk.after = await p.evaluate(function () { var T = window.__tv; return { screen: T.S.screen, on: T.Scenes.C.on, ready: T.Scenes.C.ready, layer: getComputedStyle(document.getElementById('dscene')).display, video: !!document.querySelector('#dscene video') }; });
  await press(p, 'Escape'); await waitScr(p, 'detail', 8000); s = await until(p, 6000, function (s) { return s.slid; }); out.quickOk.back = { pictures: s.slid, video: s.video }; await cfg({ rtt: 120 }); await viol(p, 'scenes');
  // a film resumed from the hub ("continue watching"), then Back: its page has the details and the moving pictures
  await press(p, 'Escape'); await waitScr(p, 'lib', 8000); await sleep(200); await press(p, 'Escape'); await sleep(300); if (await scr(p) === 'lib') await press(p, 'Escape'); await waitScr(p, 'hub', 8000); await sleep(400);
  await navTo(p, '#s-hub [data-act="resume"]'); out.resumed = { focus: await p.evaluate(function () { return window.__stalker.Nav.cur.getAttribute('data-act'); }) }; await press(p, 'Enter'); out.resumed.screen = await waitScr(p, ['vod', 'detail'], 8000); await sleep(3500); if (await scr(p) === 'vod') await press(p, 'Escape'); await waitScr(p, 'detail', 8000); s = await until(p, 6000, function (s) { return s.slid; });
  out.resumed.page = { pictures: s.slid, video: s.video, plot: await txt(p, '#s-detail .dplot') }; await viol(p, 'scenes'); await x.ctx.close();

  // H: the setting
  x = await start(); p = x.p; await navTo(p, '#s-hub [data-act="settings"]'); await press(p, 'Enter'); await waitScr(p, 'settings', 8000); await sleep(200); await navTo(p, '#s-settings [data-act="scenes"]');
  out.setting = { rows: [await txt(p, '#s-settings [data-act="scenes"] .sv')] }; for (i = 0; i < 2; i++) { await press(p, 'Enter'); await sleep(200); out.setting.rows.push(await txt(p, '#s-settings [data-act="scenes"] .sv')); }
  await press(p, 'Escape'); await waitScr(p, 'hub', 8000); await sleep(300); await lib(p); await title(p); await sleep(4000); s = await st(p); out.setting.off = { on: s.on, dv: s.dv, requests: await reqs(), film: (await film()).log.length };
  t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000); f = await waitFrame(p, t, 20000); out.setting.off.okToPictureMs = f ? Math.round(f.t - t) : null; await sleep(600); await press(p, 'Escape'); await waitScr(p, 'detail', 8000); await sleep(200);   // the same without scenes, to compare
  await p.evaluate(function () { window.__tv.Scenes.set('pics'); }); await back(p); await title(p, 1); await sleep(4000); s = await st(p); out.setting.pics = { slid: s.slid, video: s.video, requests: await reqs(), film: (await film()).log.length }; await x.ctx.close();

  // I: series: the first episode of the first season; its episode stills
  x = await start(); p = x.p; await lib(p, 'series'); await title(p); s = await until(p, 12000, function (s) { return s.film; }); await p.screenshot({ path: '/tmp/scenes-series.png' }); f = await film(); out.series = { film: s.film, at: s.at, episode: f.log[0] && f.log[0].id, requests: await reqs() };
  await press(p, 'ArrowDown'); await sleep(100); await press(p, 'ArrowRight'); await sleep(300); s = await st(p); out.series.otherSeason = { film: s.film, video: s.video, season: await p.evaluate(function () { var e = document.querySelector('#s-detail .schip.on'); return e && e.textContent; }) };
  // the app goes to the background and comes back
  await p.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return window.__hid; } }); window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300); s = await st(p); out.series.hidden = { video: s.video, on: s.on, open: (await film()).now };
  await p.evaluate(function () { window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); }); s = await until(p, 9000, function (s) { return s.film; }); out.series.shownAgain = s.film; await viol(p, 'scenes'); await x.ctx.close();

  // J: a Stalker portal
  x = await start({}, { accounts: [ACCS()[0]], lastAcc: 'a1' }); p = x.p; await lib(p); await title(p); s = await until(p, 12000, function (s) { return s.film || s.N.bad; }); out.stalker = { film: s.film, why: s.N.why, requests: await reqs() }; await viol(p, 'scenes'); await x.ctx.close();

  // K: the app died twice with scenes on: the setting becomes pictures, once it says so
  x = await start({}, { scRun: 1, scBad: [1, 0], run: { t: Date.now() - 60000, screen: 'detail' } }); p = x.p; await sleep(6500); out.crash = await p.evaluate(function () { var e = document.getElementById('toast'); return { setting: window.__tv.Prefs.scenes, saved: JSON.parse(localStorage.getItem('prefs') || '{}').scenes, toast: e.style.display === 'block' ? e.textContent : '' }; }); await x.ctx.close();

  // L: with the owner's TMDB key: TMDB's wide pictures too
  x = await start({ backs: 0, act: 1 }, { tmdbKey: '0123456789abcdef0123456789abcdef' }); p = x.p; await lib(p); await title(p); await sleep(7000); s = await st(p); out.tmdb = { slid: s.slid, pics: s.pics, requests: await reqs() }; await x.ctx.close();
  await cfg({ film: 0, names: 0, maxc: 1, act: 0, lag: 0, strict: 0, backs: 0 }); return out;
}

/* ---------- 3.10 and 3.11: the looks of the app ----------
 * chosen on their page with the arrows; then, in each look and both languages, every screen with real keys: the arrows go the way they
 * point, everything on the home screen can be reached, the live picture stands exactly in the place the page leaves open for it (and
 * nothing covers it, and a look's frame goes round it exactly), no text is cut or runs over another; the choice is kept after a restart, and the original look comes back whole */
async function skins(browser) {
  await cfg({ n: 300, down: 0, dead: '', vod: 40, pics: 1, backs: 2, names: 1, film: 1 });
  var AUD = '(' + require('./audit.js').toString() + ')()', out = { looks: {} }, now = Date.now(), ctx, p, i, k, v, o, t;
  var hist = [{ key: 'm:5040', kind: 'movie', id: '5040', name: 'EN - Movie 40 (2024) FHD', poster: '', cmd: '', ext: 'mp4', t: 600000, d: 6000000, at: now }, { key: 'm:5039', kind: 'movie', id: '5039', name: 'Movie 39', poster: '', cmd: '', ext: 'mp4', t: 900000, d: 6000000, at: now }];
  ctx = await newCtx(browser, { accounts: [ACCS()[1]], lastAcc: 'a2', lang: 'ar', hist_a2: hist, pos_a2: { 'm:5040': [600000, 6000000], 'm:5039': [900000, 6000000] }, fav_a2: { '1003': 1 }, prefs: { scenes: 'pics', posters: false } }); p = await open(ctx);
  function ev(f, a) { return p.evaluate(f, a); }
  function look() { return ev(function () { var T = window.__tv; return { id: T.skinId() || 'classic', cls: document.documentElement.className.split(' ').filter(function (x) { return /^sk/.test(x); }).join(' ') }; }); }
  function foc() { return ev(function () { var s = document.querySelector('.screen.on'), e = s && s.querySelector('.focus'), r = e && e.getBoundingClientRect(); return e ? { x: r.left + r.width / 2, y: r.top + r.height / 2, id: (e.getAttribute('data-act') || '') + ' ' + e.textContent.slice(0, 18) } : null; }); }
  async function arrow(key, n) {                                                       // the chosen thing moves to the side of the arrow (or stays, at an end)
    for (; n !== 0; n = (n || 1) - 1) { var a = await foc(), b; await press(p, key); await sleep(130); b = await foc(); o.arrows++; if (process.env.TRACE) console.log(key, JSON.stringify(b));
      if (a && b && Math.abs(a.x - b.x) > 2 && Math.abs(a.y - b.y) < 20 && (key === 'ArrowLeft') !== (b.x < a.x) && /Left|Right/.test(key)) o.wrongWay.push(key + ': ' + a.id + ' > ' + b.id); }
  }
  async function check(name) { await ev(function () { return document.fonts.ready; }); await sleep(150); v = await p.evaluate(AUD); if (v.length) o.texts[name] = v.slice(0, 4); v = await ground(); if (v.length) o.bare[name] = v; }
  function ground() {                                                                  // what is behind the page. On the TV the player's <object> is a hole over the whole screen: a ground that lies under it is black there (3.11.0)
    return ev(function () {
      function paints(e) { var c = getComputedStyle(e), a = /^rgba\(.*, ([\d.]+)\)$/.exec(c.backgroundColor); return !a || Number(a[1]) === 1 || c.backgroundImage !== 'none'; }
      var out = [], sc = window.__stalker.S.screen;
      if (sc !== 'browse' && sc !== 'full' && sc !== 'vod') [[4, 4], [1915, 4], [4, 1075], [1915, 1075]].forEach(function (q) {
        var l = document.elementsFromPoint(q[0], q[1]), i = l.indexOf(document.getElementById('avplayer')); if (i >= 0 && !l.slice(0, i).some(paints)) out.push('under the player at ' + q);
      });
      ['#bg', '#s-full .ibar', '#s-vod .vp', '#pmenu', '#fr i', '.dshade'].forEach(function (q) {                 // and a picture that does not come leaves a colour
        var e = [].filter.call(document.querySelectorAll(q), function (x) { return x.getBoundingClientRect().width > 0; })[0], c = e && getComputedStyle(e), a; if (!c || c.backgroundImage.indexOf('url(') < 0) return;
        a = /^rgba\(.*, ([\d.]+)\)$/.exec(c.backgroundColor); if (!/gradient\(/.test(c.backgroundImage) && a && Number(a[1]) < 1) out.push('nothing under the picture of ' + q);
      });
      return out;
    });
  }
  async function home() { for (var i = 0; i < 12; i++) { if (await scr(p) === 'hub') { await sleep(300); return; } await press(p, 'Escape'); await sleep(350); } }
  function spot() {                                                                     // the picture against the open place of the page
    return ev(function () {
      var P = window.__tv.PREV, r = window.__sim.rect.split(',').map(Number), a = [].slice.call(document.querySelectorAll('#fr i')).map(function (e) { return e.getBoundingClientRect(); }).filter(function (q) { return q.width; }), area = 0, hit = 0, over = {};
      a.forEach(function (q) { area += q.width * q.height; if (Math.min(q.right, r[0] + r[2]) - Math.max(q.left, r[0]) > .5 && Math.min(q.bottom, r[1] + r[3]) - Math.max(q.top, r[1]) > .5) hit++; });
      [.02, .5, .98].forEach(function (fx) { [.02, .5, .98].forEach(function (fy) { document.elementsFromPoint(r[0] + r[2] * fx, r[1] + r[3] * fy).forEach(function (e) { var c = getComputedStyle(e); if (e.id !== 'avplayer' && e.parentNode.className !== 'crs' && (!/, 0\)$/.test(c.backgroundColor) || c.backgroundImage !== 'none')) over[e.id || e.className || e.tagName] = 1; }); }); });
      return { rect: window.__sim.rect, isPrev: window.__sim.rect === [P.x, P.y, P.w, P.h].join(','), shows: window.__sim.shows() === window.__sim.rect, groundOk: a.length === 4 && !hit && Math.abs(area - (1920 * 1080 - r[2] * r[3])) <= 2 * 1920, coveredBy: Object.keys(over), frameOk: frame(r), cornersOk: corners(r) };
      function frame(r) {                                                              // what is drawn round the picture: its inner edge is the picture's edge
        var e = document.querySelector('#s-browse .bp'), c = e && getComputedStyle(e, ':before'), q, d; if (!c || c.content === 'none' || c.content === 'normal') return 'no frame'; q = e.getBoundingClientRect(); d = { glass: 2, marble: 0 }[window.__tv.skinId()]; if (d === undefined) d = parseFloat(c.borderTopWidth);
        return [q.left + parseFloat(c.left) + d, q.top + parseFloat(c.top) + d, parseFloat(c.width) - 2 * d, parseFloat(c.height) - 2 * d].every(function (v, i) { return Math.abs(v - r[i]) < .6; });
      }
      function corners(r) {                                                            // the round corners of the glass look: four small pieces of the ground, each in its corner
        var l = [].map.call(document.querySelectorAll('.crs i'), function (e) { return e.getBoundingClientRect(); }).filter(function (q) { return q.width; }); if (window.__tv.skinId() !== 'glass') return !l.length;
        return l.length === 4 && [[0, 0], [1, 0], [0, 1], [1, 1]].every(function (k) { return l.some(function (q) { return q.width === 40 && q.height === 40 && Math.abs(q.left - (k[0] ? r[0] + r[2] - 40 : r[0])) < .6 && Math.abs(q.top - (k[1] ? r[1] + r[3] - 40 : r[1])) < .6; }); });
      }
    });
  }
  async function pickLook(id) {                                                        // home > settings > look > its line in the list, all by arrows; the picture beside the list follows
    await home(); await navTo(p, '#s-hub [data-act="settings"]'); await press(p, 'Enter'); await waitScr(p, 'settings', 8000); await navTo(p, '#s-settings [data-act="skin"]'); await press(p, 'Enter'); await sleep(350);
    function line() { return ev(function () { var l = [].map.call(document.querySelectorAll('.skl .srow'), function (e) { return e.getAttribute('data-act'); }), m = document.querySelector('.skp img'), c = window.__stalker.Nav.cur.getAttribute('data-act'), on = document.querySelector('.skl .cur'); return { l: l, at: c, on: on && on.getAttribute('data-act'), pic: m.complete && m.naturalWidth > 1000 && m.src.indexOf('skin-' + c + '.jpg') > 0 }; }); }
    var q = await line(), pics = [q.pic], n = q.l.indexOf(id) - q.l.indexOf(q.at), starts = q.on === q.at; while (n) { await press(p, n > 0 ? 'ArrowDown' : 'ArrowUp'); n += n > 0 ? -1 : 1; await sleep(250); q = await line(); pics.push(q.pic); }
    await press(p, 'Enter'); await sleep(500); var l = await look(), sv = await ev(function () { return JSON.parse(localStorage.getItem('prefs') || '{}').skin; }), tick = (await line()).on;
    await press(p, 'Escape'); await sleep(300); var row = await txt(p, '#s-settings [data-act="skin"] .sv'); await home(); return { looks: q.l.length, startsAtTheChosen: starts, pictures: pics.every(Boolean), line: q.at === id, look: l.id === id, ticked: tick === id, saved: sv, row: row };
  }
  function reach() {                                                                    // from "Live TV", with arrows only
    return ev(function () {
      var N = window.__stalker.Nav, root = document.querySelector('#s-hub'), seen = {}, q = [], i, bad = [], K = window.__tv.Skin;
      function mid(e) { var r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
      function mv(d) {                                                                  // the way the page itself moves; it must go the way the arrow points, or stay
        var a = N.cur, x = mid(a), y; if (!K.move(d)) N.move(d); if (N.cur === a) return; y = mid(N.cur); if (K.mat() && (d === 'left' ? x[0] - y[0] : d === 'right' ? y[0] - x[0] : d === 'up' ? x[1] - y[1] : y[1] - x[1]) < 4) bad.push(id(a) + ' ' + d + ' ' + id(N.cur));
      }
      if (window.__tv.skinId() === 'silk') {                                            // its prints change with the section: to the last print and back, in each one
        var F = document.documentElement.dir === 'rtl' ? ['left', 'right'] : ['right', 'left'];
        ['live', 'movie', 'series', 'fav'].forEach(function (k) { N.init(root, '[data-act="' + k + '"]'); seen[k] = 1; for (i = 0; i < 4; i++) { mv(F[0]); seen[id(N.cur)] = 1; } if (document.querySelector('#slp .prt') && !/prt/.test(N.cur.className)) bad.push(k + ': no print'); for (i = 0; i < 4 && /prt/.test(N.cur.className); i++) mv(F[1]); if (N.cur.getAttribute('data-act') !== k) bad.push(k + ': back at ' + id(N.cur)); });
        mv('down'); for (i = 0; i < 3; i++) { seen[id(N.cur)] = 1; mv(F[0]); } N.init(root, '[data-act="live"]');
        return { missing: ['live', 'movie', 'series', 'fav', 'accounts', 'settings', 'vpn', 'resume:m:5040', 'chan:1003'].filter(function (k) { return !seen[k]; }).concat(bad), n: Object.keys(seen).length };
      }
      function id(e) { return e.getAttribute('data-act') + (e.getAttribute('data-key') ? ':' + e.getAttribute('data-key') : ''); }
      function go(e) { if (e.classList.contains('bc')) { var b = e; while (!b.classList.contains('bb')) b = b.parentNode; N.set(b); } N.set(e); }
      function add(e) { var k = id(e); if (!seen[k]) { seen[k] = 1; q.push(e); } } N.init(root, '[data-act="live"]'); add(N.cur);
      while (q.length) { var e = q.shift(); ['left', 'right', 'up', 'down'].forEach(function (d) { go(e); mv(d); add(N.cur); }); } N.init(root, '[data-act="live"]');
      var want = ['live', 'movie', 'series', 'fav', 'accounts', 'settings', 'vpn', 'resume:m:5040']; return { missing: want.filter(function (k) { return !seen[k]; }).concat(bad), n: Object.keys(seen).length };
    });
  }
  function cost() { return ev(function () { var t = performance.now(), i; for (i = 0; i < 60; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 40, which: 40, bubbles: true })); document.body.offsetHeight; } return +((performance.now() - t) / 60).toFixed(2); }); }
  async function tour(lang) {                                                          // every screen of the look that is on
    var F = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft', B = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', r, a; o = { arrows: 0, wrongWay: [], texts: {}, bare: {} };   // F: towards the list's side of the screen, B: towards the picture / the posters
    await home(); o.home = await reach(); await check('home'); for (a of ['movie', 'series', 'fav', 'accounts', 'settings', 'vpn', 'resume']) { if (a === 'resume' && (await look()).id === 'silk') await navTo(p, '#s-hub [data-act="movie"]'); await navTo(p, '#s-hub [data-act="' + a + '"]'); await sleep(200); await check('home ' + a); }
    // live: the small picture, the categories, the search, full screen and back
    await navTo(p, '#s-hub [data-act="live"]'); t = await press(p, 'Enter'); await waitScr(p, 'browse', 8000); await waitFrame(p, t, 15000); await sleep(1500); o.live = await spot(); await check('live');
    for (i = 0; i < 9; i++) { await press(p, 'ArrowDown'); await sleep(40); } await sleep(700); await check('live, further down'); await press(p, F); await sleep(200); r = [await ev(function () { return window.__stalker.S.zone; })]; await press(p, 'ArrowDown'); await sleep(200); await check('categories'); await press(p, B); await sleep(200); r.push(await ev(function () { return window.__stalker.S.zone; }));
    await press(p, 'KeyG'); await sleep(250); r.push(await ev(function () { return window.__stalker.S.zone; })); await check('search'); await press(p, 'ArrowDown'); await sleep(150); r.push(await ev(function () { return window.__stalker.S.zone; })); o.zones = r.join(' ');
    t = await press(p, 'Enter'); await waitFrame(p, t, 15000); await sleep(400); await press(p, B); await waitScr(p, 'full', 5000); await press(p, 'KeyI'); await sleep(400); o.full = await ev(function () { return window.__sim.rect; }); await check('full screen'); await press(p, 'KeyY'); await sleep(300); await check('playback options'); await press(p, 'Escape'); await sleep(250); await press(p, 'Escape'); await waitScr(p, 'browse', 5000); await sleep(700); o.back = await spot();
    // the library: categories > posters > a title > playing > back
    await home(); await navTo(p, '#s-hub [data-act="movie"]'); await press(p, 'Enter'); await waitScr(p, 'lib', 8000); await sleep(1500); await check('library'); await arrow('ArrowDown', 2); await arrow('ArrowUp', 2); await arrow(B, 3); await arrow('ArrowDown'); await arrow('ArrowUp'); await sleep(300); await check('library, a poster'); await arrow(F, 4); await arrow('ArrowUp', 2); await arrow(B); await sleep(1300); await arrow(F); await sleep(1300); await arrow('ArrowDown', 2); await sleep(400); await arrow(B);
    await press(p, 'Enter'); await waitScr(p, 'detail', 8000); await sleep(1500); await check('film'); await arrow(B, 2); await arrow(F, 2); t = await press(p, 'Enter'); await waitScr(p, 'vod', 8000); o.film = !!(await waitFrame(p, t, 15000)); await sleep(500); await press(p, 'KeyI'); await sleep(300); await check('film playing'); await press(p, 'Escape'); await sleep(200); if (await scr(p) === 'vod') await press(p, 'Escape'); await waitScr(p, 'detail', 8000);
    // a title with three buttons (resume, from the start, favourite): down, down, up, up, a row at a time where the look has rows
    await ev(function () { window.__media.openDetail({ kind: 'movie', id: '5040', name: 'EN - Movie 40 (2024) FHD', poster: '' }, { from: 'hub' }); }); await sleep(1500); await check('film, half seen'); r = [(await foc()).y]; for (a of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) { await press(p, a); await sleep(130); r.push((await foc()).y); }
    r = r.map(function (y) { return Math.round(y - r[0]); }); o.buttonRows = r.join(' '); a = (await look()).id; o.buttonRowsOk = r[4] === 0 && (a === 'bars' ? r[1] > 40 && r[2] > r[1] + 40 && r[3] === r[1] : /glass|marble|silk/.test(a) ? r[1] > 40 && r[2] === r[1] && r[3] === 0 : !r[1] && !r[2]);
    await home(); await navTo(p, '#s-hub [data-act="series"]'); await press(p, 'Enter'); await waitScr(p, 'lib', 8000); await p.waitForFunction(function () { return document.querySelectorAll('#s-lib .gc').length > 1; }, null, { timeout: 10000 }); await sleep(300); await arrow(B); await press(p, 'Enter'); await waitScr(p, 'detail', 8000); await sleep(1300); await check('series'); await arrow('ArrowDown'); await arrow(B); await arrow(F); await arrow('ArrowDown', 3); await sleep(200); await check('episodes');
    await home(); await navTo(p, '#s-hub [data-act="fav"]'); await press(p, 'Enter'); await waitScr(p, 'rows', 8000); await sleep(600); await check('favourites');
    await home(); await navTo(p, '#s-hub [data-act="settings"]'); await press(p, 'Enter'); await waitScr(p, 'settings', 8000); await sleep(250); await check('settings'); for (i = 0; i < 12; i++) await press(p, 'ArrowDown'); await sleep(350); o.settingsRow = await ev(function () { var r = window.__stalker.Nav.cur.getBoundingClientRect(), b = document.getElementById('sbox').getBoundingClientRect(); return r.top >= b.top + 50 && r.bottom <= b.bottom - (/glass|marble|silk/.test(window.__tv.skinId()) ? 70 : 0); }); await check('settings, further down'); await navTo(p, '#s-settings [data-act="skin"]'); await press(p, 'Enter'); await sleep(350); await check('looks'); await press(p, 'Escape'); await sleep(200);
    await home(); await press(p, 'Escape'); await waitScr(p, 'accounts', 8000); await sleep(200); await check('accounts'); await press(p, 'KeyY'); await sleep(300); await check('account options'); await press(p, 'Escape'); await sleep(250); await navTo(p, '#s-accounts [data-act="add"]'); await press(p, 'Enter'); await sleep(300); await check('account form'); await press(p, 'Escape'); await sleep(300);
    await navTo(p, '#s-accounts .card'); await press(p, 'Enter'); await waitScr(p, 'hub', 10000); await sleep(600); await viol(p, 'skins ' + lang); return o;
  }
  // an update from a version without looks: the original one stays until another is chosen
  await waitScr(p, 'accounts', 8000); await press(p, 'Enter'); await waitScr(p, 'hub', 10000); await sleep(600); out.afterUpdate = await look();
  await navTo(p, '#s-hub [data-act="live"]'); t = await press(p, 'Enter'); await waitScr(p, 'browse', 8000); await waitFrame(p, t, 15000); await sleep(700); out.classicRect = await ev(function () { return window.__sim.rect; }); out.keyMs = { classic: await cost() }; await sleep(600);
  for (k of (process.env.LOOKS || 'night bars poster glass marble silk').split(' ')) {
    v = await pickLook(k); out.looks[k] = { pick: v };
    out.looks[k].ar = await tour('ar'); await ev(function () { window.__tv.setLang('en'); }); await home(); await press(p, 'Escape'); await waitScr(p, 'accounts', 8000); await sleep(200); await navTo(p, '#s-accounts .card'); await press(p, 'Enter'); await waitScr(p, 'hub', 10000); await sleep(600);
    out.looks[k].en = await tour('en'); await ev(function () { window.__tv.setLang('ar'); }); await home(); await press(p, 'Escape'); await waitScr(p, 'accounts', 8000); await sleep(200); await navTo(p, '#s-accounts .card'); await press(p, 'Enter'); await waitScr(p, 'hub', 10000); await sleep(600);
    await navTo(p, '#s-hub [data-act="live"]'); t = await press(p, 'Enter'); await waitScr(p, 'browse', 8000); await waitFrame(p, t, 15000); await sleep(700); out.keyMs[k] = await cost(); await sleep(600);
  }
  // a restart keeps the look; an unknown name is the original look
  await p.reload(); await waitScr(p, 'accounts', 8000); await sleep(300); out.restart = await look(); await press(p, 'Enter'); await waitScr(p, 'hub', 10000); await sleep(600); out.classicAgain = await pickLook('classic');
  await navTo(p, '#s-hub [data-act="live"]'); t = await press(p, 'Enter'); await waitScr(p, 'browse', 8000); await waitFrame(p, t, 15000); await sleep(900); out.classicAgain.rect = await ev(function () { return window.__sim.rect; }); out.classicAgain.left = await ev(function () { return document.querySelectorAll('.lr,.htop,.dcol,.bk').length + ' ' + getComputedStyle(document.getElementById('fr')).display; });
  await home(); var m0 = await heap(p); for (i = 0; i < 14; i++) { await ev(function (x) { var T = window.__tv; T.Prefs.skin = x; T.applySkin(); T.Skin.fonts(); T.openHub(); }, ['night', 'bars', 'poster', 'glass', 'marble', 'silk', 'classic'][i % 7]); for (k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) await press(p, k); } await sleep(1500); var m1 = await heap(p); out.after14switches = { nodes: m1.nodes - m0.nodes, listeners: m1.listeners - m0.listeners, heapMB: +(m1.heapMB - m0.heapMB).toFixed(1) };
  await setPref(p, 'skin', 'other'); await p.reload(); await waitScr(p, 'accounts', 8000); out.unknown = await look(); await viol(p, 'skins'); await ctx.close(); await cfg({ pics: 0, backs: 0, names: 0, film: 0 }); return out;
}

(async function () {
  var srv = cp.spawn(process.execPath, [path.join(__dirname, 'mock-server.js'), BUILD, String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'], env: Object.assign({}, process.env, { STK_FILM: FILM }) });
  await new Promise(function (r) { srv.stdout.once('data', r); });
  var browser = await pw.chromium.launch({ args: ['--js-flags=--expose-gc', '--host-resolver-rules=MAP *.example 127.0.0.1'] });
  var list = [['startupStalker', function (b) { return startup(b, 0, 3000); }], ['startupXtream', function (b) { return startup(b, 1, 3000); }], ['autoStart', autoStart],
    ['chanOpen', chanOpen], ['zapping', function (b) { return zapping(b, false); }], ['zappingXtream', function (b) { return zapping(b, true); }], ['faults', faults], ['background', background],
    ['epg', epgTest], ['bigList20k', bigList], ['vod', vod], ['vodSeek', vodSeek], ['pictures', pictures], ['display', display], ['picProxy', picProxy], ['byName', byName], ['scenes', scenes], ['skins', skins], ['longRun', longRun], ['nav', navTour], ['m3u', m3uFlow], ['backup', backupTest]];
  for (var i = 0; i < list.length; i++) {
    if (!want(list[i][0])) continue;
    var t0 = Date.now();
    try { R.scen[list[i][0]] = await list[i][1](browser); } catch (e) { R.scen[list[i][0]] = { error: String(e.message || e).slice(0, 300) }; }
    console.log('[' + LABEL + '] ' + list[i][0] + ' (' + Math.round((Date.now() - t0) / 1000) + ' s): ' + JSON.stringify(R.scen[list[i][0]]));
  }
  console.log('[' + LABEL + '] page errors: ' + R.errors.length + (R.errors.length ? ' ' + JSON.stringify(R.errors.slice(0, 5)) : ''));
  console.log('[' + LABEL + '] AVPlay state violations: ' + R.viol.length + (R.viol.length ? ' ' + JSON.stringify(R.viol.slice(0, 12)) : ''));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
  await browser.close(); srv.kill();
})().catch(function (e) { console.error(e); process.exit(1); });
