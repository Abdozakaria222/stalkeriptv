/* The moving background of a title's page: a few short scenes of the film itself (for a series: of its first episode), silent and
 * dimmed under the page, or a slow slideshow of the title's wide pictures.
 *   - The scenes play in a <video> of their own: AVPlay has no mute (Tizen can only mute the whole TV), and Samsung says a <video>
 *     and AVPlay cannot play at the same time - so the <video> is removed before AVPlay opens anything: T.Scenes.free().
 *   - A YouTube trailer is not used: YouTube does not allow anything in front of its player, and this is a background.
 *   - It must never be in the way. It starts once the page has been open for a moment, shows 40 s in all, ends with the page, takes
 *     the account's connection only when one is free, is skipped for 4K, and gives way to the pictures for the rest of the run after
 *     3 films that did not start, one slow stop, or one title the server refused to play right after its scenes (twice: for good on
 *     that account). If the app died, or stopping a film froze it, twice while scenes were on, or none of the first 6 films played on
 *     this TV, the setting itself changes to pictures and a message says so.
 * On a phone's mobile data there are pictures only: 40 s of a film are too much of a data plan.
 * Setting Prefs.scenes: 'video' (the default), 'pics' or 'off' (the still picture). */
(function () {
'use strict';
var T = window.__tv, Store = T.Store, Prefs = T.Prefs, S = T.S, Player = T.Player, Diag = T.Diag;
var MODES = ['video', 'pics', 'off'];
if (MODES.indexOf(Prefs.scenes) < 0) Prefs.scenes = 'video';
var K = { idle: 1500, show: 10000, total: 40000, start: 15000, jump: 9000, fade: 900, gap: 400, pic: 7000, pics: 8 };   // ms (pics: how many at most)
var AT_FILM = [0.06, 0.14, 0.22, 0.3], AT_EP = [0.15, 0.35, 0.5, 0.65];                 // where the scenes are taken: a film's end is never shown
var N = Diag.scenes = { ok: 0, bad: 0, n: 0, first: 0, stop: 0, why: '' };             // films that played / did not, scenes, ms to the first picture, slowest stop
var C = { key: '', done: '', tok: 0, on: false, film: false, slid: false, v: null, it: null, inf: {}, seasons: [], ready: false, bad: false, any: false, ask: false, gone: 0, fails: 0, off: '', t: 0, wd: 0, pt: 0,
  queue: [], pics: [], want: 0, pi: 0, busy: false, deaf: {}, slots: null };
var sec = document.getElementById('s-detail'), layer = document.createElement('div');
layer.id = 'dscene'; layer.innerHTML = '<img alt=""><img alt=""><i></i>'; sec.parentNode.insertBefore(layer, sec);
var LOW = layer.children[0], TOP = layer.children[1];

/* The <video> lies under the two pictures, and those fade to show it: on the TV a video is a hole in the page and cannot fade itself. */
function paint() {
  layer.style.display = C.on && S.screen === 'detail' ? 'block' : 'none'; layer.className = C.film ? 'film' : '';
  document.body.classList.toggle('dv', C.on && (C.film || C.slid));
}
function toPics(msg) { Prefs.scenes = 'pics'; T.savePrefs(); setTimeout(function () { T.toast(T.t(msg), 7000); }, 5500); }   // after the "last run crashed" message, if any
/* how the TV takes it: [bad, clean stops since]. A crash or a frozen stop counts; twice, with fewer than 8 clean stops in between, and the setting becomes "pictures" */
function took(bad) {
  var a = Store.get('scBad', null) || [0, 0];
  if (!bad) { if (!a[0]) return; a = ++a[1] >= 8 ? [0, 0] : a; }
  else if (a[0] >= 1 && Prefs.scenes === 'video') { a = [0, 0]; toPics('scOff'); }
  else a = [a[0] + 1, 0];
  Store.set('scBad', a);
}
/* does this TV play films in a <video> at all: [one played, failed so far] */
function tried(ok) {
  var a = Store.get('scTry', null) || [0, 0]; if (a[0]) return;
  if (ok) a = [1, 0]; else if (++a[1] >= 6 && Prefs.scenes === 'video') { a = [0, 0]; toPics('scNone'); }
  Store.set('scTry', a);
}
function drop() {                                                                     // the <video> goes: its connection and the TV's decoder are free again
  var v = C.v, t0 = Date.now(), ms; clearTimeout(C.wd); C.film = false; if (!v) return; C.v = null;
  v.onloadedmetadata = v.ontimeupdate = v.onended = v.onerror = null;
  try { v.pause(); } catch (e) {} try { v.removeAttribute('src'); v.load(); } catch (e2) {} if (v.parentNode) v.parentNode.removeChild(v);
  C.gone = Date.now(); ms = C.gone - t0; if (ms > N.stop) N.stop = ms; Store.set('scRun', 0);
  if (ms > 1500) C.off = 'stop ' + ms + ' ms'; took(ms > 1500);
}
/* later: the next screen is drawn first (on a slow TV stopping a film may take a moment) */
function stop(later) {
  if (!C.on && !C.v) return; var v = C.v; C.tok++; C.on = C.slid = C.film = false; clearTimeout(C.t); clearInterval(C.pt); clearTimeout(C.wd); paint();
  if (later && v) setTimeout(function () { if (C.v === v) drop(); }, 30); else drop();
  C.queue = []; C.pics = []; [LOW, TOP].forEach(function (x) { x.onload = null; x.className = ''; x.removeAttribute('src'); });
}

/* ---- pictures: the provider's wide ones, a series' episode stills, then what the film databases have (posters.js). One is loaded
 * at a time, and only as many as are needed next ---- */
function more(tok) {
  if (tok !== C.tok || C.busy || C.pics.length >= C.want) return; var u = C.queue.shift(), h, im, tm, over = false; if (!u) return;
  h = T.hostName(u); if (C.deaf[h] > 1 || T.imDead(u)) { more(tok); return; }
  function end(ok, w) {
    if (over) return; over = true; clearTimeout(tm); im.onload = im.onerror = null; if (w) { C.deaf[h] = (C.deaf[h] || 0) + w; im.src = ''; } if (tok !== C.tok) return;
    C.busy = false; if (ok) { C.pics.push(u); if (C.pics.length === 2) slides(tok); } more(tok);
  }
  C.busy = true; u = T.imVia(u); im = new Image(); tm = setTimeout(function () { end(false, 2); }, 8000);
  im.onload = function () { end(im.naturalWidth >= 300 && im.naturalWidth > im.naturalHeight * 1.2, 0); }; im.onerror = function () { end(false, 1); }; im.src = u;
}
function gather(tok) {
  var it = C.it, inf = C.inf, eps = [], seen = {}, step, i;
  function add(u) { u = T.tmdbSize(T.imgFix(u), 'w1280'); if (u && !seen[u]) { seen[u] = 1; C.queue.push(u); } }
  function still(u) { u = T.tmdbSize(T.imgFix(u), 'w780'); if (u && !seen[u]) { seen[u] = 1; C.queue.push(u); } }
  C.queue = []; C.pics = []; C.busy = false; C.deaf = {}; C.want = 2;
  (inf.backs || []).slice(0, K.pics).forEach(add); add(inf.backdrop); add(it.backdrop);
  C.seasons.forEach(function (se) { se.eps.forEach(function (e) { if (e.img) eps.push(e.img); }); });
  step = Math.max(1, Math.floor(eps.length / K.pics)); for (i = 0; i < eps.length && i < step * K.pics; i += step) still(eps[i]);
  more(tok);
  if (T.Posters && T.Posters.on()) T.Posters.stills({ kind: it.kind, name: it.name, year: inf.year || it.year || '', oname: inf.oname || it.oname || '', imdb: inf.imdb || '', tmdb: inf.tmdb || '' }, C.seasons).then(function (l) {
    if (tok !== C.tok) return; l.forEach(function (u) { if (!seen[u]) { seen[u] = 1; C.queue.push(u); } }); more(tok);
  });
}
/* two pictures one over the other: the lower one stays, the upper one fades in over it or away from it */
function slides(tok) {
  function next() {
    if (tok !== C.tok) return; C.want = Math.min(K.pics, C.pics.length + 1); more(tok); if (C.film) return;    // the film is on top of them now
    var up = C.pi % 2 === 0, x = up ? TOP : LOW, u = C.pics[C.pi % C.pics.length]; C.pi++;
    function shown() { if (tok !== C.tok) return; x.onload = null; LOW.className = 'on'; TOP.className = up ? 'on' : ''; if (!C.slid) { C.slid = true; paint(); } }
    if (x.getAttribute('src') === u) shown(); else { x.onload = shown; x.src = u; }
  }
  C.pi = 0; clearInterval(C.pt); next(); C.pt = setInterval(next, K.pic);
}

/* ---- scenes ---- */
function firstEp() { var l = C.seasons, i; for (i = 0; i < l.length; i++) if (l[i].eps.length) return l[i].eps[0]; return null; }
/* connections of the account at this moment (the numbers from the login are old by now) */
T.Xtream.prototype.slots = function () {
  return this.req('', null, 8000).then(function (j) { var u = (j && j.user_info) || {}; return { max: Number(u.max_connections) || 0, active: Number(u.active_cons) || 0 }; });
};
/* accounts whose server refused to play a title right after its scenes: [times, when] */
function no(add) {
  var id = S.acc && S.acc.id, m = Store.get('scNo', null) || {}, x = m[id]; if (add && id) { m[id] = [x ? x[0] + 1 : 1, Date.now()]; Store.set('scNo', m); }
  return !!x && x[0] >= 2 && Date.now() - x[1] < 60 * 864e5;
}
/* it was the scenes' connection: none for the rest of this run, and after the second time none on this account */
function blame() { if (C.off !== 'refused') { C.off = N.why = 'refused'; no(true); } }
/* '' or the reason why no film is opened for this page */
function blocked() {
  var it = C.it, inf = C.inf, p = S.portal, q = C.slots, net = window.ANDROID_APP && navigator.connection;
  if (net && (net.type === 'cellular' || net.saveData)) return Promise.resolve('mobile data');
  if (C.off || no()) return Promise.resolve(C.off || 'refused');
  if (/\b(?:4k|uhd|2160p?|hdr)\b/i.test(it.name) || inf.vw >= 2560 || inf.kbps > 16000) return Promise.resolve('4K');
  if (it.kind === 'series' && !firstEp()) return Promise.resolve('no episode');
  if (!p || !p.slots) return Promise.resolve('');
  if (!q || q.p !== p || Date.now() - q.t > 30000) q = C.slots = { p: p, t: Date.now(), r: p.slots() };
  return q.r.then(function (x) {
    var mine = q.t - Math.max(Player.stoppedAt || 0, C.gone) < 120000 ? 1 : 0;           // the server may still be counting the stream this app has just closed
    return x.max > 0 && x.active - mine >= x.max ? 'connections ' + x.active + '/' + x.max : '';
  }, function () { C.slots = null; return 'server'; });
}
function film(tok) {
  C.bad = C.any = C.ask = false; var it = C.it, ep = it.kind === 'series' ? firstEp() : null;
  if (Player.active || Player._sk || Player._rel) { N.why = 'player'; return; }
  S.portal.vodLink(ep ? { kind: 'episode', id: ep.id, ext: ep.ext, cmd: it.cmd, ser: ep.ser } : { kind: 'movie', id: it.id, ext: it.ext || C.inf.ext || 'mp4', cmd: it.cmd }).then(function (url) {
    if (tok === C.tok && url && !Player.active) run(tok, T.vpnWrap(url), ep ? AT_EP : AT_FILM);
  }, function () { if (tok === C.tok) N.why = 'link'; });
}
function run(tok, url, marks) {
  var v = C.v = document.createElement('video'), t0 = Date.now(), at = [0], i = 0, asked = t0, shown = 0, late = 0, total = 0, last = -1, any = false, sized = Store.get('scW', 0), p;
  function live() { return C.v === v && tok === C.tok; }
  function wait(ms, why) { clearTimeout(C.wd); C.wd = setTimeout(function () { over(why); }, ms); }
  function over(why) {                                                                // all the scenes were shown, or something failed: back to the pictures
    if (!live()) return; clearTimeout(C.wd); C.done = C.key; v.ontimeupdate = v.onended = v.onerror = v.onloadedmetadata = null;
    if (any) { C.film = false; paint(); setTimeout(function () { if (C.v === v) drop(); }, K.fade); return; }
    C.bad = true; N.bad++; N.why = why; if (++C.fails >= 3) C.off = '3 ✗'; drop(); paint(); tried(false);
  }
  function jump(n) {
    i = n; shown = 0; last = -1; asked = Date.now(); if (at[n] > 1) { try { v.currentTime = at[n]; } catch (e) {} }
    wait(n ? K.jump : Math.max(5000, K.start - (asked - t0)), 'slow');
  }
  v.muted = v.defaultMuted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto';
  v.onerror = function () { over('error ' + (v.error ? v.error.code : '')); };
  v.onended = function () { over(''); };
  v.onloadedmetadata = function () { v.muted = true; var d = isFinite(v.duration) ? v.duration : 0; if (d > 400) at = marks.map(function (x) { return Math.round(d * x); }); jump(0); };
  v.ontimeupdate = function () {
    if (!live() || v.seeking || v.paused || shown < 0) return; var c = v.currentTime, n = Date.now();
    if (!shown) {                                                                     // a scene is shown only once its picture really moves
      if (c < at[i] - 12) { last = -1; return; } if (last < 0 || c <= last) { last = c; return; }       // still before the jump (a jump may land on a key frame a little earlier)
      if (v.videoWidth) { if (!sized) Store.set('scW', sized = 1); } else if (sized) { over('no picture'); return; }   // sound only; believed once this TV has told the size of a film
      shown = n; late = n - asked; N.n++; if (!any) { any = C.any = true; tried(true); N.ok++; N.why = ''; N.first = n - t0; C.fails = 0; }
      wait(K.show + 8000, 'stalled'); C.film = true; paint(); return;
    }
    if (n - shown < K.show) return; total += K.show; if (total >= K.total) { over(''); return; }
    if (late > 4000 || i + 1 >= at.length) { shown = n; wait(K.show + 8000, 'stalled'); return; }     // a slow server, or no other scene: this one goes on
    shown = -1; C.film = false; paint(); setTimeout(function () { if (live()) jump(i + 1); }, K.fade);
  };
  layer.insertBefore(v, layer.firstChild); Store.set('scRun', 1); wait(K.start, 'slow'); v.src = url;
  p = v.play(); if (p && p['catch']) p['catch'](function (e) { if (e && e.name === 'NotAllowedError') over('not allowed'); });
}

/* ---- the page ---- */
function keyOf(it, visit) { return (S.acc && S.acc.id) + ':' + it.kind + ':' + it.id + ':' + visit; }
function start() {
  if (Prefs.scenes === 'off' || document.hidden) return;
  var tok = ++C.tok, ask = Prefs.scenes === 'video' && C.done !== C.key ? blocked() : null;
  C.on = true; C.film = C.slid = false; clearTimeout(C.t); paint();
  C.t = setTimeout(function () {
    if (tok !== C.tok || S.screen !== 'detail') return; gather(tok);
    if (ask) ask.then(function (why) { if (tok !== C.tok) return; if (why) N.why = why; else film(tok); });
  }, K.idle);
}
document.addEventListener('visibilitychange', function () {
  if (document.hidden) stop(); else if (S.screen === 'detail' && C.ready && !C.on) start();
});
if (Store.get('scRun', 0)) { Store.set('scRun', 0); if (T.crashed) took(true); }    // the app died while a film was playing in the background
T.Scenes = {
  K: K, C: C, modes: MODES, stop: stop,
  /* the title's page was drawn. ready: its details are here; visit: changes each time a title is opened */
  page: function (it, inf, seasons, ready, visit) {
    var key = keyOf(it, visit); if (key !== C.key) { stop(); C.key = key; }
    C.it = it; C.inf = inf || {}; C.seasons = seasons || []; C.ready = !!ready;
    if (ready && !C.on && S.screen === 'detail') start();                                // the details can also arrive when the title is already playing
  },
  /* the title itself is about to play: resolves when the <video> has been gone long enough. Back on its page there are pictures only */
  free: function (it, visit) {
    C.done = keyOf(it, visit);
    return new Promise(function (r) {
      function gap() { var w = C.gone + K.gap - Date.now(); if (w > 0) setTimeout(r, w); else r(); }
      if (C.v) setTimeout(function () { stop(); gap(); }, 30); else gap();
    });
  },
  /* the title did not start (n: how many times it was tried again). When its scenes were on just before, the server may still be
   * counting their connection: gives the ms to wait before the next try, otherwise 0. started(): that try played */
  refused: function (n) {
    if (!C.gone || C.bad || Date.now() - C.gone > 20000 || n >= (C.any ? 2 : 1)) return 0;
    if (C.any) blame(); else C.ask = true; return n ? 6000 : 2500;                        // its scenes played, so the film is fine; or they were still loading: known if the next try plays
  },
  started: function () { if (C.ask) { C.ask = false; blame(); } },
  /* the setting was changed by hand: a new chance */
  set: function (m) { Prefs.scenes = m; T.savePrefs(); C.off = ''; C.fails = 0; ['scBad', 'scNo', 'scTry'].forEach(function (k) { Store.set(k, null); }); }
};
})();
