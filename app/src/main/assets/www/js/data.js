/* Stalker TV — data layer additions (shared by the TV, Android and PC versions):
 *  1. M3U / M3U8 playlists: a URL on every platform, a file on the device on Android and PC
 *  2. files: pick a file / save a file (Android: the system file picker, PC: the browser picker + Downloads\StalkerTV)
 *  3. backup / restore: accounts, favourites, watch history and settings in one file, optionally locked with a password
 * Plain ES5 for the TV engines (Tizen 4.0+). */
(function () {
'use strict';
var T = window.__tv, Store = T.Store, S = T.S, t = T.t, IDB = T.IDB, esc = T.esc, toast = T.toast;

var AR = {
  typeM3u: 'M3U / M3U8', m3uUrl: 'رابط القائمة (m3u / m3u8)', m3uFile: '📂 اختيار ملف من الجهاز', m3uFileOn: 'الملف', epgUrl: 'رابط الدليل XMLTV (اختياري)',
  needM3u: 'اكتب رابط القائمة أو اختار ملف', m3uBad: 'ده مش ملف قائمة M3U', m3uNoFile: 'ملف القائمة مش محفوظ على الجهاز ده — اختاره تاني من «تعديل»',
  m3uStats: '%1 قناة · %2 فيلم · %3 مسلسل', m3uDup: '%1 مكرر اتشال', m3uIsXt: 'الرابط ده من سيرفر Xtream: نوع Xtream بيدّي أفلام ومسلسلات ودليل أكتر',
  m3uOther: 'بدون تصنيف', noPicker: 'الجهاز ده مفيهوش منتقي ملفات — استخدم رابط', fileBig: 'الملف كبير جداً (أكتر من 80 ميجا)', fileFail: 'معرفتش أقرا الملف',
  bkSec: 'النسخ الاحتياطي', bkExport: 'حفظ نسخة احتياطية', bkExportNote: 'الحسابات والمفضلة وسجل المشاهدة والإعدادات في ملف واحد. تقدر تقفله بباسورد.',
  bkImport: 'استرجاع نسخة احتياطية', bkImportNote: 'من ملف على الجهاز. الحسابات بتتضاف للموجود، ومفيش حاجة بتتمسح.',
  bkPass: 'باسورد للملف (اختياري — لو سبته فاضي الملف هيبقى مقروء)', bkPassIn: 'باسورد الملف', bkSaved: 'اتحفظت في', bkDone: 'اترجعت النسخة: %1 حساب جديد',
  bkBadPass: 'الباسورد غلط', bkBadFile: 'الملف ده مش نسخة احتياطية من Stalker TV', bkNoCrypto: 'القفل بباسورد مش متاح هنا — الملف هيتحفظ من غير قفل',
  bkTv: 'حساباتك كـ QR', bkTvNote: 'التلفزيون مفيهوش ملفات: كل حساب بيظهر QR، صوّره بالموبايل واحفظ النص. وعشان ترجّعه ابعته من «إضافة من الهاتف».',
  bkQrOf: 'حساب %1 من %2', bkQrNone: 'مفيش حسابات', bkPrivate: 'الكود فيه بيانات دخولك — متصوّروش قدام حد'
};
var EN = {
  typeM3u: 'M3U / M3U8', m3uUrl: 'Playlist URL (m3u / m3u8)', m3uFile: '📂 Choose a file on this device', m3uFileOn: 'File', epgUrl: 'Guide (XMLTV) URL (optional)',
  needM3u: 'Enter the playlist URL or choose a file', m3uBad: 'This is not an M3U playlist', m3uNoFile: 'The playlist file is not stored on this device — choose it again in Edit',
  m3uStats: '%1 channels · %2 movies · %3 series', m3uDup: '%1 duplicates skipped', m3uIsXt: 'This link is an Xtream server: the Xtream type gives more (movies, series, guide)',
  m3uOther: 'Other', noPicker: 'No file picker on this device — use a URL', fileBig: 'The file is too big (over 80 MB)', fileFail: 'Could not read the file',
  bkSec: 'Backup', bkExport: 'Save a backup', bkExportNote: 'Accounts, favourites, watch history and settings in one file. You can lock it with a password.',
  bkImport: 'Restore a backup', bkImportNote: 'From a file on this device. Accounts are added to the ones you have; nothing is deleted.',
  bkPass: 'Password for the file (optional — empty means readable)', bkPassIn: 'File password', bkSaved: 'Saved to', bkDone: 'Backup restored: %1 new accounts',
  bkBadPass: 'Wrong password', bkBadFile: 'This file is not a Stalker TV backup', bkNoCrypto: 'Password locking is not available here — the file is saved without it',
  bkTv: 'Your accounts as QR codes', bkTvNote: 'The TV has no files: each account is shown as a QR code, scan it with your phone and keep the text. To restore, send it from "Add from phone".',
  bkQrOf: 'Account %1 of %2', bkQrNone: 'No accounts', bkPrivate: 'The code holds your login — do not show it to anyone'
};
(function () { var k; for (k in AR) T.I18N.ar[k] = AR[k]; for (k in EN) T.I18N.en[k] = EN[k]; })();
function fmt(s) { var a = arguments; return String(s).replace(/%(\d)/g, function (m, i) { return a[Number(i)] != null ? a[Number(i)] : ''; }); }
function isPC() { return !!(window.PC && window.PC.pc); }

/* ======================================================================
 * files
 * ==================================================================== */
var Files = {
  cb: {},
  canPick: function () { return !!(window.AndroidFiles || isPC()); },
  canSave: function () { return !!(window.AndroidFiles || isPC()); },
  pick: function () {
    if (window.AndroidFiles) return new Promise(function (res, rej) { var id = window.AndroidFiles.open(); Files.cb[id] = { res: res, rej: rej }; });
    return new Promise(function (res, rej) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.style.display = 'none';
      inp.accept = '.m3u,.m3u8,.txt,.json,.stvbak,audio/x-mpegurl,application/x-mpegurl,application/json,text/plain';
      document.body.appendChild(inp);
      inp.onchange = function () {
        var f = inp.files && inp.files[0]; try { document.body.removeChild(inp); } catch (e) {}
        if (!f) { rej(new Error('cancel')); return; }
        if (f.size > 80 * 1048576) { rej(new Error('big')); return; }
        var r = new FileReader(); r.onload = function () { res({ name: f.name, text: String(r.result || '') }); }; r.onerror = function () { rej(new Error('read')); };
        r.readAsText(f);
      };
      inp.click();
    });
  },
  save: function (name, text) {
    if (window.AndroidFiles) return new Promise(function (res, rej) { var id = window.AndroidFiles.save(name, text); Files.cb[id] = { res: res, rej: rej }; });
    return new Promise(function (res, rej) {                       // PC: the app's own local server writes it into Downloads\StalkerTV
      var x = new XMLHttpRequest(); x.open('POST', '/api/save?name=' + encodeURIComponent(name), true); x.timeout = 20000;
      x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} if (x.status === 200 && j && j.path) res(j.path); else rej(new Error('HTTP ' + x.status)); };
      x.onerror = x.ontimeout = function () { rej(new Error('save')); };
      x.send(text);
    });
  },
  why: function (e) { var m = String(e && e.message || e || ''); return m === 'big' ? t('fileBig') : m === 'nopicker' ? t('noPicker') : t('fileFail'); }
};
window.__files = {                                                   // answers from the Android side
  picked: function (id, name) { var c = Files.cb[id]; delete Files.cb[id]; if (c) c.res({ name: name, text: window.AndroidFiles.body(id) }); },
  saved: function (id, where) { var c = Files.cb[id]; delete Files.cb[id]; if (c) c.res(where); },
  failed: function (id, why) { var c = Files.cb[id]; delete Files.cb[id]; if (c) c.rej(new Error(why || 'fail')); }
};

/* ======================================================================
 * M3U / M3U8 playlists
 * ==================================================================== */
var VODEXT = /\.(mp4|mkv|avi|mov|wmv|flv|webm|m4v|mpg|mpeg|divx)$/i;
var SE = /^(.*?)[\s._\-:|]*\bS(\d{1,2})[\s._\-]*E(\d{1,4})\b/i;
function trim(s) { return String(s).replace(/^\s+|\s+$/g, ''); }
function attrs(head) {
  var o = {}, re = /([A-Za-z0-9_-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s,"']+))/g, m;
  while ((m = re.exec(head))) o[m[1].toLowerCase()] = m[3] != null ? m[3] : m[4] != null ? m[4] : m[5];
  return o;
}
function splitInf(line) {                                            // '#EXTINF:-1 tvg-id="a" group-title="x, y",Name' -> [attributes, name]
  var q = false, i, c;
  for (i = 8; i < line.length; i++) { c = line.charCodeAt(i); if (c === 34) q = !q; else if (c === 44 && !q) return [line.slice(8, i), line.slice(i + 1)]; }
  return [line.slice(8), ''];
}
function kindOf(url, a, name) {
  var p = String(url).split('?')[0].toLowerCase(), ty = String(a['tvg-type'] || a.type || '').toLowerCase();
  if (ty === 'movie' || ty === 'movies' || ty === 'vod') return 'movie';
  if (ty === 'series' || ty === 'tvshow' || ty === 'episode') return 'series';
  if (p.indexOf('/series/') >= 0) return 'series';
  if (p.indexOf('/movie/') >= 0 || p.indexOf('/movies/') >= 0) return 'movie';
  if (VODEXT.test(p)) return SE.test(name) ? 'series' : 'movie';
  return 'live';
}
/* the whole playlist in small time slices (12 ms each), so a 100 000-line file never freezes the remote control.
 * Ids stay the same when the provider reorders or refreshes the list, so favourites and history survive. */
function parseM3U(text, onProgress) {
  return new Promise(function (resolve) {
    text = String(text || ''); if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var P = { tvg: '', n: 0, dup: 0, bad: !/#EXTM3U|#EXTINF/i.test(text.slice(0, 4096)) && !/^\s*(https?|rtmp|rtsp|udp|rtp):\/\//i.test(text),
      live: [], lgroups: [], movies: [], mcats: [], series: [], scats: [] };
    var pos = 0, n = text.length, inf = null, seen = {}, ids = {}, gmap = {}, smap = {}, num = 0;
    var other = t('m3uOther');
    function gid(kind, title, list) {
      var k = kind + '|' + title, g = gmap[k];
      if (!g) { g = gmap[k] = { id: kind.charAt(0) + T.hashStr(k), title: title }; list.push(g); }
      return g.id;
    }
    function uid(pfx, key) { var b = pfx + T.hashStr(key), c = ids[b] = (ids[b] || 0) + 1; return c > 1 ? b + '_' + c : b; }
    function add(head, nm, url) {
      var a = attrs(head || ''), name = trim(nm || a['tvg-name'] || '') || url.split('/').pop(), grp = trim(a['group-title'] || (inf && inf.grp) || '') || other;
      var logo = /^https?:\/\//i.test(a['tvg-logo'] || '') ? a['tvg-logo'] : '', kind = kindOf(url, a, name);
      if (seen[url]) { P.dup++; return; } seen[url] = 1; P.n++;
      if (kind === 'live') {
        num++;
        P.live.push({ id: uid('m', (a['tvg-id'] || name) + '|' + grp), name: name, number: Number(a['tvg-chno']) || num, cmd: url, epg: String(a['tvg-id'] || ''),
          logo: logo, genre: gid('live', grp, P.lgroups) });
      } else if (kind === 'movie') {
        var y = name.match(/\((19|20)\d\d\)/);
        P.movies.push({ kind: 'movie', id: uid('v', name + '|' + grp), name: name, poster: logo, cat: gid('movie', grp, P.mcats), rating: '', year: y ? y[0].slice(1, 5) : '', added: P.n, url: url,
          ext: (url.split('?')[0].match(/\.(\w{2,4})$/) || [0, 'mp4'])[1] });
      } else {
        var m = name.match(SE), title = m ? trim(m[1].replace(/[\s._\-:|]+$/, '')) || name : name, cat = gid('series', grp, P.scats), sk = title + '|' + grp, s = smap[sk];
        if (!s) { s = smap[sk] = { kind: 'series', id: uid('s', sk), name: title, poster: logo, cat: cat, rating: '', year: '', added: P.n, eps: [] }; P.series.push(s); }
        if (!s.poster && logo) s.poster = logo;
        s.eps.push({ id: 'e' + T.hashStr(url), s: m ? Number(m[2]) : 1, num: m ? Number(m[3]) : s.eps.length + 1, title: name, url: url,
          ext: (url.split('?')[0].match(/\.(\w{2,4})$/) || [0, 'mp4'])[1] });
      }
    }
    function slice() {
      var end = Date.now() + 12, nl, line;
      while (pos < n) {
        nl = text.indexOf('\n', pos); if (nl < 0) nl = n;
        line = text.slice(pos, nl); pos = nl + 1;
        if (line.charCodeAt(line.length - 1) === 13) line = line.slice(0, -1);
        line = trim(line);
        if (line) {
          if (line.charCodeAt(0) === 35) {                              // #...
            if (line.indexOf('#EXTINF') === 0) { var sp = splitInf(line); inf = { head: sp[0], name: sp[1], grp: '' }; }
            else if (line.indexOf('#EXTGRP:') === 0) { if (inf) inf.grp = trim(line.slice(8)); }
            else if (line.indexOf('#EXTM3U') === 0) { var h = attrs(line.slice(7)); P.tvg = h['url-tvg'] || h['x-tvg-url'] || h['tvg-url'] || ''; if (P.tvg.indexOf(',') > 0) P.tvg = P.tvg.split(',')[0]; }
          } else if (/^(https?|rtmp|rtmps|rtsp|udp|rtp|mms):\/\//i.test(line)) {
            add(inf ? inf.head : '', inf ? inf.name : '', line); inf = null;
          }
        }
        if (Date.now() > end) { if (onProgress) onProgress(pos / n); setTimeout(slice, 0); return; }
      }
      text = null; seen = null; gmap = null; smap = null; ids = null;
      P.live.sort(function (a, b) { return a.number - b.number; });
      P.series.forEach(function (s) { s.eps.sort(function (a, b) { return a.s - b.s || a.num - b.num; }); });
      resolve(P);
    }
    slice();
  });
}

function M3U(acc) { this.acc = acc; this.via = 'direct'; this.base = ''; this.root = acc.src === 'file' ? '' : (acc.portal || ''); this.tvgUrl = ''; this.P = null; this.V = null; this.t = 0; this.busy = null; this.urls = null; }
M3U.prototype.url = function () { var u = trim(this.acc.portal || ''); return /^[a-z]+:\/\//i.test(u) ? u : 'http://' + u; };
M3U.prototype.text = function () {
  var a = this.acc, t0 = Date.now();
  if (a._text) return Promise.resolve(a._text);                     // a file chosen in the form, not saved yet
  if (a.src === 'file') return IDB.get('m3ufile:' + a.id).then(function (x) { if (!x) throw T.mkErr('m3ufile'); return x; });
  return T.xhr(this.url(), {}, 180000).then(function (x) { T.Diag.reqDone('playlist', Date.now() - t0, true); return x; },
    function (e) { T.Diag.reqDone('playlist', Date.now() - t0, false); throw e; });
};
/* fresh = a list read within the last minute is fine (connect + list share one download) */
M3U.prototype.load = function (fresh) {
  var self = this;
  if (this.P && (!fresh || Date.now() - this.t < 60000)) return Promise.resolve(this.P);
  if (this.busy) return this.busy;
  this.busy = this.text().then(function (txt) { return parseM3U(txt); }).then(function (P) {
    self.busy = null;
    if (!P.n) throw T.mkErr(P.bad ? 'm3u' : 'empty');
    self.P = P; self.V = null; self.urls = null; self.t = Date.now(); self.tvgUrl = P.tvg;
    if (self.acc.id && !self.acc._tmp) {
      T.AccMeta.set(self.acc.id, { tvg: P.tvg || '', dup: P.dup });
      setTimeout(function () { IDB.set(self.vodKey(), { v: 1, t: Date.now(), tvg: P.tvg, movies: P.movies, mcats: P.mcats, series: P.series, scats: P.scats }); }, 2500);
    }
    return P;
  }, function (e) { self.busy = null; throw e; });
  return this.busy;
};
M3U.prototype.vodKey = function () { return T.LiveCache.key(this.acc).replace(/^live:/, 'm3uv:'); };
/* movies and series: this session's list, else the saved copy, else download */
M3U.prototype.vod = function () {
  var self = this;
  if (this.P) return Promise.resolve(this.P);
  if (this.V) return Promise.resolve(this.V);
  return IDB.get(this.vodKey()).then(function (d) { if (d && d.v === 1 && d.movies) { self.V = d; return d; } return self.load(false); });
};
M3U.prototype.urlOf = function (id) {
  var self = this;
  return this.vod().then(function (P) {
    if (!self.urls) { var u = {}; P.movies.forEach(function (m) { u[m.id] = m.url; }); P.series.forEach(function (s) { s.eps.forEach(function (e) { u[e.id] = e.url; }); }); self.urls = u; }
    return self.urls[id] || '';
  });
};
M3U.prototype.connect = function () {
  var self = this;
  if (this.acc._tmp) return this.load(true).then(function () { return self; });           // "Test" really downloads and reads it
  if (this.acc.src === 'file') return IDB.get('m3ufile:' + this.acc.id).then(function (x) { if (!x) throw T.mkErr('m3ufile'); return self; });
  return Promise.resolve(self);                                    // a URL list is downloaded when it is needed (the saved copy usually is enough)
};
M3U.prototype.relayUrl = function () { return ''; };
M3U.prototype.accountInfo = function () { return Promise.resolve(null); };
M3U.prototype.genres = function () { return this.load(true).then(function (P) { return P.lgroups; }); };
M3U.prototype.channels = function () { return this.load(true).then(function (P) { return P.live; }); };
M3U.prototype.normalize = function (raw) { return raw || []; };
M3U.prototype.link = function (ch) { return Promise.resolve(ch.cmd); };
M3U.prototype.epg = function () { return Promise.resolve([]); };       // the guide comes from XMLTV (the playlist's url-tvg, or your own URL)
M3U.prototype.vodCats = function (kind) { return this.vod().then(function (P) { return (kind === 'series' ? P.scats : P.mcats).slice(); }); };
M3U.prototype.vodPage = function (kind, cat, page, search, sort) {
  return this.vod().then(function (P) {
    var all = kind === 'series' ? P.series : P.movies, arr = all, PG = 120;
    if (search) { var q = String(search).toLowerCase(); arr = all.filter(function (x) { return x.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 200); return { items: arr, total: arr.length }; }
    if (cat && cat !== '*') arr = all.filter(function (x) { return x.cat === cat; });
    if (sort === 'name') { arr = arr.slice(); arr.sort(function (a, b) { var x = a.name.toLowerCase(), y = b.name.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }); }
    page = page || 1;
    return { items: arr.slice((page - 1) * PG, page * PG), total: arr.length };
  });
};
M3U.prototype.vodInfo = function (it) { return Promise.resolve({ poster: it.poster || '', year: it.year || '' }); };
M3U.prototype.seriesInfo = function (it) {
  var seasons = [], by = {};
  (it.eps || []).forEach(function (e) { var s = by[e.s]; if (!s) { s = by[e.s] = { n: e.s, eps: [] }; seasons.push(s); } s.eps.push({ id: e.id, num: e.num, title: e.title, ext: e.ext, dur: '', img: '', plot: '' }); });
  seasons.sort(function (a, b) { return a.n - b.n; });
  return Promise.resolve({ poster: it.poster || '', seasons: seasons });
};
M3U.prototype.vodLink = function (m) { return m.url ? Promise.resolve(m.url) : this.urlOf(m.id); };
M3U.prototype.stats = function () {
  var P = this.P; if (!P) return '';
  return fmt(t('m3uStats'), P.live.length, P.movies.length, P.series.length) + (P.dup ? '  ·  ' + fmt(t('m3uDup'), P.dup) : '');
};
M3U.isXtreamLink = function (u) { return /\/(get|player_api)\.php\?[^#]*username=[^&]+&password=/i.test(String(u || '')); };
T.M3U = M3U; T.parseM3U = parseM3U; T.Files = Files; T.fmt = fmt;

/* ======================================================================
 * backup / restore
 * ==================================================================== */
var SKIP = /^(run|crash|lastErr|liveChk_|h5fail_|osTok|osCache|__seeded|ghKey|restored|imgSlow|imgVia|imgLate|scRun|scBad|scNo|scTry|scW|smH|smU|fuU|finger|new_)/;
function backupData() {
  var d = {}, i, k;
  for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && !SKIP.test(k)) d[k] = localStorage.getItem(k); }
  return d;
}
function stamp() { var d = new Date(); return d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2); }
function b64(u8) { var s = '', i; for (i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function unb64(x) { var s = atob(x), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function utf8(x) { return new Uint8Array(unescape(encodeURIComponent(x)).split('').map(function (c) { return c.charCodeAt(0); })); }
function unutf8(u8) { var s = '', i; for (i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return decodeURIComponent(escape(s)); }
function subtle() { try { return window.crypto && window.crypto.subtle && window.crypto.getRandomValues ? window.crypto.subtle : null; } catch (e) { return null; } }
function keyFrom(pass, salt, iter) {
  var sc = subtle();
  return sc.importKey('raw', utf8(pass), { name: 'PBKDF2' }, false, ['deriveKey']).then(function (k) {
    return sc.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  });
}
function makeBackup(pass) {
  var body = { app: 'StalkerTV', kind: 'backup', v: 1, made: new Date().toISOString(), from: window.ANDROID_APP ? 'android' : isPC() ? 'pc' : 'tv', data: backupData() };
  if (!pass) return Promise.resolve(JSON.stringify(body, null, 1));
  var sc = subtle(); if (!sc) return Promise.reject(new Error('nocrypto'));
  var salt = window.crypto.getRandomValues(new Uint8Array(16)), iv = window.crypto.getRandomValues(new Uint8Array(12)), iter = 150000;
  return keyFrom(pass, salt, iter).then(function (k) { return sc.encrypt({ name: 'AES-GCM', iv: iv }, k, utf8(JSON.stringify(body.data))); }).then(function (ct) {
    return JSON.stringify({ app: 'StalkerTV', kind: 'backup', v: 1, made: body.made, from: body.from, enc: { alg: 'AES-GCM/PBKDF2-SHA256', iter: iter, salt: b64(salt), iv: b64(iv) }, data: b64(new Uint8Array(ct)) }, null, 1);
  });
}
function readBackup(text, pass) {
  var j; try { j = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { return Promise.reject(new Error('file')); }
  if (!j || j.app !== 'StalkerTV' || j.kind !== 'backup' || !j.data) return Promise.reject(new Error('file'));
  if (!j.enc) return Promise.resolve(j.data);
  if (!pass) return Promise.reject(new Error('pass'));
  var sc = subtle(); if (!sc) return Promise.reject(new Error('nocrypto'));
  return keyFrom(pass, unb64(j.enc.salt), Number(j.enc.iter) || 150000).then(function (k) { return sc.decrypt({ name: 'AES-GCM', iv: unb64(j.enc.iv) }, k, unb64(j.data)); })
    .then(function (pt) { return JSON.parse(unutf8(new Uint8Array(pt))); }, function () { throw new Error('badpass'); });
}
function sameAcc(a, b) {
  return a.type === b.type && String(a.portal || '').toLowerCase() === String(b.portal || '').toLowerCase() &&
    (a.type === 'xtream' ? a.user === b.user : a.type === 'm3u' ? (a.src || 'url') === (b.src || 'url') && (a.fileName || '') === (b.fileName || '') : String(a.mac || '').toUpperCase() === String(b.mac || '').toUpperCase());
}
/* nothing is deleted: accounts are added (same server + login = kept once), favourites are merged, the rest of the settings come from the backup */
function applyBackup(d) {
  var cur = Store.get('accounts', []) || [], add = [], idMap = {}, k, v;
  var old = []; try { old = JSON.parse(d.accounts || '[]') || []; } catch (e) {}
  old.forEach(function (a) {
    if (!a || !a.type && !a.portal) return;
    var hit = null; cur.forEach(function (c) { if (!hit && sameAcc(c, a)) hit = c; });
    if (hit) { idMap[a.id] = hit.id; return; }
    if (cur.some(function (c) { return c.id === a.id; })) a.id = 'a' + Date.now().toString(36) + add.length;
    idMap[a.id] = a.id; add.push(a);
  });
  for (k in d) {
    if (!Object.prototype.hasOwnProperty.call(d, k) || k === 'accounts' || k === 'accMeta') continue;
    v = d[k];
    var m = k.match(/^(fav_|favm_|lastCh_|hist_|pos_)(.+)$/);
    if (m) {
      var nk = m[1] + (idMap[m[2]] || m[2]);
      if (m[1] === 'fav_') { var a1 = Store.get(nk, null) || {}, a2 = {}; try { a2 = JSON.parse(v) || {}; } catch (e2) {} for (var f in a2) a1[f] = a2[f]; Store.set(nk, a1); }
      else if (localStorage.getItem(nk) == null) localStorage.setItem(nk, v);
      continue;
    }
    try { localStorage.setItem(k, v); } catch (e3) {}
  }
  Store.set('accounts', cur.concat(add));
  return add.length;
}
var BK = { back: null };
function bkBack(pref) { if (BK.back) BK.back(); else T.openSettings(pref); }
function exportBackup(back) {
  BK.back = typeof back === 'function' ? back : null;
  if (!Files.canSave()) { showTvQr(0); return; }
  T.showFields({
    title: t('bkExport'), fields: [['bkpass', t('bkPass'), '', '']], note: t('bkExportNote'),
    save: function (v) {
      var pass = v.bkpass || '';
      if (pass && !subtle()) { toast(t('bkNoCrypto'), 3500); pass = ''; }
      makeBackup(pass).then(function (txt) { return Files.save('StalkerTV-backup-' + stamp() + '.json', txt); })
        .then(function (where) { toast('✓ ' + t('bkSaved') + ': ' + where, 6000); }, function (e) { if (String(e && e.message) !== 'cancel') toast('✗ ' + Files.why(e), 4000); });
    },
    back: function () { bkBack('bkExport'); }, quiet: true
  });
}
function importBackup(back) {
  BK.back = typeof back === 'function' ? back : null;
  if (!Files.canPick()) { toast(t('bkTvNote'), 6000); return; }
  Files.pick().then(function (f) {
    function done(d) { var n = applyBackup(d); Store.set('restored', n); location.reload(); }
    readBackup(f.text, '').then(done, function (e) {
      if (e.message === 'pass') {
        T.showFields({ title: t('bkImport'), fields: [['bkpass', t('bkPassIn'), '', '']],
          save: function (v) { readBackup(f.text, v.bkpass).then(done, function (e2) { toast('✗ ' + (e2.message === 'badpass' ? t('bkBadPass') : t('bkBadFile')), 4000); }); },
          back: function () { bkBack('bkImport'); }, quiet: true });
      } else toast('✗ ' + t('bkBadFile'), 4000);
    });
  }, function (e) { if (String(e && e.message) !== 'cancel') toast('✗ ' + Files.why(e), 4000); });
}
/* the TV has no files: one QR code per account, in the same text format "Add from phone" understands */
function accLine(a) {
  if (a.type === 'xtream') return (a.name ? 'name: ' + a.name + '\n' : '') + 'server: ' + a.portal + '\nuser: ' + a.user + '\npass: ' + a.pass;
  if (a.type === 'm3u') return a.src === 'file' ? '' : (a.name ? 'name: ' + a.name + '\n' : '') + 'm3u: ' + a.portal;
  return (a.name ? 'name: ' + a.name + '\n' : '') + 'portal: ' + a.portal + '\nmac: ' + a.mac;
}
var QRV = { i: 0 };
function showTvQr(i) {
  var list = (S.accounts || []).filter(function (a) { return !!accLine(a); }), s = T.$('#s-form');
  QRV.i = Math.max(0, Math.min(i || 0, list.length - 1)); T.go('form');
  var F = { mode: 'qrbk' }; T.setForm(F);
  var a = list[QRV.i], svg = '';
  if (a) { try { svg = window.QRCode.svg(accLine(a), 340); } catch (e) { svg = ''; } }
  s.innerHTML = '<div class="panel"><h2>' + esc(t('bkTv')) + '</h2>' + (a ? '<div class="note">' + esc(fmt(t('bkQrOf'), QRV.i + 1, list.length) + ' — ' + a.name) + '</div><div class="bkqr" style="display:inline-block;line-height:0;border-radius:12px;overflow:hidden;margin:6px 0 4px">' + svg + '</div>' : '<div class="note">' + esc(t('bkQrNone')) + '</div>') +
    '<div class="note">' + esc(t('bkPrivate')) + '</div><div class="note">' + esc(t('bkTvNote')) + '</div><div class="btns">' +
    (list.length > 1 ? '<div class="btn f" data-act="qprev">◀</div><div class="btn f" data-act="qnext">▶</div>' : '') + '<div class="btn pri f" data-act="cancel">' + esc(t('back')) + '</div></div></div>';
  T.Nav.init(s, list.length > 1 ? '[data-act="qnext"]' : '[data-act="cancel"]');
}
T.qrbkAct = function (act) {
  if (act === 'qnext') showTvQr(QRV.i + 1); else if (act === 'qprev') showTvQr(QRV.i - 1); else bkBack('bkExport');
};
T.Backup = { exportFile: exportBackup, importFile: importBackup, make: makeBackup, read: readBackup, apply: applyBackup, data: backupData };

if (S.screen === 'accounts' && !S.accounts.length && Files.canSave()) T.showAccounts();      // again, now with "restore a backup"
/* a restore reloads the app; say what came back */
(function () { var n = Store.get('restored', null); if (n != null) { Store.set('restored', null); setTimeout(function () { toast('✓ ' + fmt(t('bkDone'), n), 4500); }, 900); } })();
})();
