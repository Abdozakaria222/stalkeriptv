/* Stalker TV — Samsung Tizen web app (Stalker / Ministra portal client) */
(function () {
'use strict';

/* ======================================================================
 * helpers / storage / i18n
 * ==================================================================== */
var $ = function (s, r) { return (r || document).querySelector(s); };
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function mkErr(c) { var e = new Error(c); e.code = c; return e; }
var Store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
/* IndexedDB key/value store for the big things (channel lists, guide) - localStorage stays small (accounts, settings).
 * Never blocks the app: if the database is missing or broken every call simply resolves to null. */
var IDB = {
  p: null,
  open: function () {
    if (this.p) return this.p;
    this.p = new Promise(function (res) {
      var idb = null, rq, done = false; function fin(v) { if (!done) { done = true; res(v); } }
      try { idb = window.indexedDB; } catch (e) {}
      if (!idb) { fin(null); return; }
      try { rq = idb.open('stalkertv', 1); } catch (e) { fin(null); return; }
      rq.onupgradeneeded = function () { try { rq.result.createObjectStore('kv'); } catch (e) {} };
      rq.onsuccess = function () { fin(rq.result); };
      rq.onerror = rq.onblocked = function () { fin(null); };
      setTimeout(function () { fin(null); }, 2500);
    });
    return this.p;
  },
  run: function (mode, fn) {
    return this.open().then(function (db) {
      return new Promise(function (res) {
        if (!db) { res(null); return; }
        try { var tx = db.transaction('kv', mode), rq = fn(tx.objectStore('kv')); rq.onsuccess = function () { res(rq.result == null ? null : rq.result); }; rq.onerror = function () { res(null); }; }
        catch (e) { res(null); }
      });
    });
  },
  get: function (k) { return this.run('readonly', function (s) { return s.get(k); }); },
  set: function (k, v) { return this.run('readwrite', function (s) { return s.put(v, k); }); },
  del: function (k) { return this.run('readwrite', function (s) { return s['delete'](k); }); }
};
/* passwords, tokens and MAC addresses never go into diagnostics or crash notes */
function mask(x) {
  return String(x == null ? '' : x).replace(/(\/(?:live|movie|series|timeshift)\/)[^\/\s]+\/[^\/\s]+\//gi, '$1***/***/')
    .replace(/((?:username|password|user|pass|pwd|token|play_token|mac|sn|auth)=)[^&\s"']+/gi, '$1***').replace(/\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g, '**:**:**:**:**:**');
}
var VER = '3.11.3';
/* diagnostics: timings and counters only. No URL, token, password or MAC is ever recorded here. */
var Diag = {
  boot: Date.now(), first: 0, tunes: 0, opens: 0, reconnects: 0, bufEv: 0, bufMs: 0, list: '-', listMs: 0, revalid: '-',
  hit: { list: 0, listMiss: 0, epg: 0, epgMiss: 0, link: 0, linkMiss: 0 }, req: [], err: [], cur: null, bufParam: '-',
  seeks: 0, seekLast: 0, seekMax: 0, seekFail: 0, deferred: 0, disp: '', img: { ok: 0, alt: 0, name: 0, bad: 0, last: '', det: 0, slow: 0, hosts: {} }, pics: { n: 0, ok: 0, by: {}, empty: '' },
  reqDone: function (name, ms, ok) { this.req.push({ n: name, ms: ms, ok: ok }); if (this.req.length > 20) this.req.shift(); },
  error: function (what) { this.err.push({ t: Date.now(), m: mask(String(what && (what.name || what.message) || what).replace(/https?:\/\/\S+/g, '[url]')).slice(0, 70) }); if (this.err.length > 10) this.err.shift(); },
  proto: function (u) {
    u = String(u || '').toLowerCase();
    if (/^(rtmp|rtsp|udp|rtp)/.test(u)) return u.split(':')[0].toUpperCase();
    if (/\.m3u8(\?|#|$)/.test(u)) return 'HLS'; if (/\.mpd(\?|#|$)/.test(u)) return 'DASH'; if (/\.ts(\?|#|$)/.test(u)) return 'MPEG-TS';
    var m = u.match(/\.(mp4|mkv|avi|mov|mpg|webm|flv)(\?|#|$)/); return m ? m[1].toUpperCase() : 'HTTP';
  }
};

var I18N = {
  ar: {
    unlimited: 'غير محدود', stNew: 'لسه ما اتفتحش', agoNow: 'دلوقتي', agoM: 'من %1 د', agoH: 'من %1 س', agoD: 'من %1 يوم', chs: 'قناة', stFail: 'فشل',
    amOpen: 'فتح', amTest: 'اختبار الاتصال', amRefresh: 'تحديث القائمة من السيرفر', amEdit: 'تعديل', amDef: '★ اجعله الافتراضي', amUndef: 'إلغاء الافتراضي', amDel: 'حذف', amDelSure: 'اضغط تاني للحذف',
    amNote: 'الافتراضي هو اللي بيبقى عليه التحديد أول ما التطبيق يفتح، وهو اللي «ابدأ بآخر قناة» بيفتحه.', refreshing: 'جاري تحديث القائمة…', refreshed: 'القائمة اتحدّثت', menuK: 'خيارات',
    app: 'Stalker TV', accounts: 'حساباتي', pick: 'اختر حساباً للبدء أو أضف حساباً جديداً', addAccount: 'إضافة حساب',
    editAccount: 'تعديل الحساب', newAccount: 'حساب جديد', name: 'اسم الحساب', portal: 'رابط البورتال (Host)', mac: 'عنوان MAC',
    advanced: 'إعدادات متقدمة', sn: 'الرقم التسلسلي (SN)', dev1: 'Device ID', dev2: 'Device ID 2', relay: 'رابط الريلاي (اختياري)',
    test: 'اختبار الاتصال', save: 'حفظ', cancel: 'إلغاء', del: 'حذف', delSure: 'اضغط مرة أخرى للتأكيد', lang: 'English', last: 'آخر استخدام',
    connecting: 'جاري الاتصال بالسيرفر…', loadingCh: 'جاري تحميل القنوات…', retry: 'إعادة المحاولة', back: 'رجوع',
    all: 'كل القنوات', favs: 'المفضلة', search: 'بحث', searchPh: 'ابحث عن قناة…', noCh: 'لا توجد قنوات هنا', noEpg: 'لا يوجد دليل برامج لهذه القناة',
    now: 'الآن', guide: 'الدليل', today: 'اليوم', toCats: 'التصنيفات', next: 'التالي', tuning: 'جاري فتح القناة…', buffering: 'تحميل البث…', playErr: 'تعذّر تشغيل هذه القناة', reconn: 'جاري إعادة الاتصال…', retryOk: 'اضغط OK للمحاولة مرة أخرى', smHint: 'ضبط الصورة', smWay: 'الصورة الصغيرة: طريقة %1 من %2. لو مش مظبوطة دوس \u200e▶❚❚\u200e تاني.', pickCh: 'اختر قناة للتشغيل',
    chan: 'قناة', open: 'فتح', edit: 'تعديل', play: 'تشغيل', full: 'ملء الشاشة', fav: 'مفضلة', accts: 'الحسابات', reload: 'تحديث', ch: 'القنوات',
    zap: 'تغيير القناة', list: 'القائمة', exit: 'خروج',
    errNet: 'تعذّر الوصول للسيرفر. تأكد من الرابط ومن اتصال الإنترنت.',
    errParse: 'رد غير متوقع من البورتال. تأكد من الرابط والـ MAC. ولو البيانات صحيحة فالشاشة غالباً بتمنع إرسال الـ MAC: شغّل الريلاي وحط عنوانه في إعدادات الاتصال.',
    errAuth: 'السيرفر رفض الحساب. تأكد أن الـ MAC مفعّل.', errEmpty: 'الحساب اتصل بنجاح لكن مفيش قنوات فيه.',
    badMac: 'عنوان MAC لازم يكون بالشكل 00:1A:79:XX:XX:XX', needPortal: 'اكتب رابط البورتال', okConn: 'تم الاتصال بنجاح', expires: 'ينتهي الاشتراك', saved: 'تم الحفظ', deleted: 'تم الحذف',
    testing: 'جاري الاختبار…',
    typeStalker: 'Stalker (MAC)', typeXtream: 'Xtream Codes', server: 'رابط السيرفر', user: 'اسم المستخدم', pass: 'كلمة المرور', fmt: 'صيغة البث',
    needServer: 'اكتب رابط السيرفر', needUser: 'اكتب اسم المستخدم وكلمة المرور', viaDirect: 'اتصال مباشر', viaRelay: 'عبر الريلاي',
    settings: 'إعدادات الاتصال', xmltvF: 'رابط دليل البرامج XMLTV (اختياري)', xmltvNote: 'لو القناة ما فيهاش دليل من السيرفر، التطبيق يستخدم رابط XMLTV زي الإنيجما. لازم ملف XML عادي (مش .gz). مع Xtream يستخدم دليل السيرفر تلقائياً.', relayGlobal: 'رابط الريلاي (لكل حسابات Stalker)', relayNote: 'الشاشات غالباً بتمنع إرسال الـ MAC من التطبيق. لو حصل كده، التطبيق بيستخدم الريلاي تلقائياً ويفتكر الطريقة اللي نجحت. حسابات Xtream مش محتاجة ريلاي.',
    relayOk: 'الريلاي شغّال', relayBad: 'مفيش رد من الريلاي. تأكد أنه شغّال وأن العنوان صح.', relaySet: 'إعداد الريلاي', status: 'الحالة', conns: 'اتصالات',
    badAuth: 'اسم المستخدم أو كلمة المرور غلط، أو الحساب موقوف.',
    errParseRelay: 'البورتال رفض الطلب حتى عبر الريلاي. راجع الرابط والـ MAC.'
  },
  en: {
    unlimited: 'Unlimited', stNew: 'Not opened yet', agoNow: 'just now', agoM: '%1 min ago', agoH: '%1 h ago', agoD: '%1 d ago', chs: 'channels', stFail: 'failed',
    amOpen: 'Open', amTest: 'Test connection', amRefresh: 'Refresh the list from the server', amEdit: 'Edit', amDef: '★ Set as default', amUndef: 'Remove default', amDel: 'Delete', amDelSure: 'Press again to delete',
    amNote: 'The default account is selected when the app opens, and "Start with the last channel" opens it.', refreshing: 'Refreshing the list…', refreshed: 'List refreshed', menuK: 'Options',
    app: 'Stalker TV', accounts: 'My accounts', pick: 'Pick an account to start, or add a new one', addAccount: 'Add account',
    editAccount: 'Edit account', newAccount: 'New account', name: 'Account name', portal: 'Portal URL (Host)', mac: 'MAC address',
    advanced: 'Advanced settings', sn: 'Serial number (SN)', dev1: 'Device ID', dev2: 'Device ID 2', relay: 'Relay URL (optional)',
    test: 'Test connection', save: 'Save', cancel: 'Cancel', del: 'Delete', delSure: 'Press again to confirm', lang: 'عربي', last: 'Last used',
    connecting: 'Connecting to server…', loadingCh: 'Loading channels…', retry: 'Retry', back: 'Back',
    all: 'All channels', favs: 'Favorites', search: 'Search', searchPh: 'Search channels…', noCh: 'No channels here', noEpg: 'No program guide for this channel',
    now: 'NOW', guide: 'Guide', today: 'Today', toCats: 'Categories', next: 'NEXT', tuning: 'Opening channel…', buffering: 'Buffering…', playErr: 'Could not play this channel', reconn: 'Reconnecting…', retryOk: 'Press OK to try again', smHint: 'Picture', smWay: 'Small picture: way %1 of %2. Not right? Press ▶❚❚ again.', pickCh: 'Pick a channel to play',
    chan: 'Channel', open: 'Open', edit: 'Edit', play: 'Play', full: 'Fullscreen', fav: 'Favorite', accts: 'Accounts', reload: 'Reload', ch: 'Channels',
    zap: 'Change channel', list: 'List', exit: 'Exit',
    errNet: 'Could not reach the server. Check the URL and your internet connection.',
    errParse: 'Unexpected reply from the portal. Check the URL and MAC. If they are right, the TV is probably blocking the MAC: run the relay and set its address in Connection settings.',
    errAuth: 'The server rejected this account. Make sure the MAC is active.', errEmpty: 'Connected, but this account has no channels.',
    badMac: 'MAC must look like 00:1A:79:XX:XX:XX', needPortal: 'Enter the portal URL', okConn: 'Connected successfully', expires: 'Subscription ends', saved: 'Saved', deleted: 'Deleted',
    testing: 'Testing…',
    typeStalker: 'Stalker (MAC)', typeXtream: 'Xtream Codes', server: 'Server URL', user: 'Username', pass: 'Password', fmt: 'Stream format',
    needServer: 'Enter the server URL', needUser: 'Enter username and password', viaDirect: 'Direct connection', viaRelay: 'Via relay',
    settings: 'Connection settings', xmltvF: 'XMLTV guide URL (optional)', xmltvNote: 'When the server has no guide for a channel the app falls back to an XMLTV file, like Enigma. It must be a plain .xml file (not .gz). Xtream uses the server guide automatically.', relayGlobal: 'Relay URL (for all Stalker accounts)', relayNote: 'TVs usually block apps from sending the MAC. When that happens the app switches to the relay automatically and remembers what worked. Xtream accounts do not need a relay.',
    relayOk: 'Relay is running', relayBad: 'No reply from the relay. Check it is running and the address is right.', relaySet: 'Relay setup', status: 'Status', conns: 'connections',
    badAuth: 'Wrong username or password, or the account is disabled.',
    errParseRelay: 'The portal rejected the request even through the relay. Check the URL and MAC.'
  }
};
var lang = Store.get('lang', 'ar');
function t(k) { var x = I18N[lang] && I18N[lang][k]; return x || x === '' ? x : I18N.ar[k] || k; }                // '' is a word a language does not need, not a missing one
function applyLang() { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; if (PREV) placePrev(); }

/* ======================================================================
 * scaling (TV runs at 1920x1080; scale only matters in a desktop browser)
 * ==================================================================== */
var app = $('#app'), SCALE = 1, CW = 1920;
/* phones wider than 16:9 (20:9 ...): the layout grows sideways to the whole screen instead of black side bars,
 * so the video in full screen also covers the whole phone and "stretch / zoom / 16:9" really change the picture */
function canvasW() {
  var W = window.innerWidth, H = window.innerHeight;
  return window.ANDROID_APP && H > 0 && W / H > 16 / 9 + 0.03 ? Math.min(2600, Math.round(1080 * W / H)) : 1920;
}
function fit() {
  var cw = canvasW();
  if (cw !== CW || !fit.done) {
    CW = cw; fit.done = true; var de = document.documentElement;
    de.style.setProperty('--cw', CW + 'px'); de.style.setProperty('--cx', (CW - 1920) + 'px'); de.classList.toggle('wide', CW > 1920);
    if (FULL) { FULL.w = CW; placePrev(); if (T && T.Skin) T.Skin.frame(); if (Player && Player.rect) Player.applyAspect(); }
  }
  var s = Math.min(window.innerWidth / CW, window.innerHeight / 1080);
  if (Math.abs(s - 1) < 0.001) { s = 1; app.style.left = '0'; app.style.top = '0'; }
  else { app.style.left = Math.round((window.innerWidth - CW * s) / 2) + 'px'; app.style.top = Math.round((window.innerHeight - 1080 * s) / 2) + 'px'; }
  SCALE = s; app.style.transform = s === 1 ? 'none' : 'scale(' + s + ')';
}
window.addEventListener('resize', fit); fit();
if (window.webapis && window.webapis.avplay) document.documentElement.classList.add('tv');

/* ======================================================================
 * Stalker portal client
 * ==================================================================== */
var UA = 'Mozilla/5.0 (QtEmbedded; U; Linux; C) AppleWebKit/533.3 (KHTML, like Gecko) MAG200 stbapp ver: 2 rev: 250 Safari/533.3';

function xhr(url, headers, timeout) {
  return new Promise(function (res, rej) {
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.timeout = timeout || 20000;
    for (var k in headers) { try { x.setRequestHeader(k, headers[k]); } catch (e) {} }
    x.onload = function () {
      if (x.status >= 200 && x.status < 300) res(x.responseText);
      else rej(mkErr(x.status === 401 || x.status === 403 ? 'auth' : 'net'));
    };
    x.onerror = x.ontimeout = function () { rej(mkErr('net')); };
    x.send();
  });
}
function normRelay(r) { r = String(r || '').trim(); if (!r) return ''; if (!/^https?:\/\//i.test(r)) r = 'http://' + r; return r.replace(/\/+$/, ''); }

function Portal(acc) { this.acc = acc; this.api = ''; this.token = ''; this.logoBase = ''; this.profile = null; this.via = 'direct'; }
Portal.prototype.candidates = function () {
  var p = String(this.acc.portal || '').trim();
  if (!/^https?:\/\//i.test(p)) p = 'http://' + p;
  p = p.replace(/\/+$/, '');
  var m = p.match(/^(https?:\/\/[^\/]+)(.*)$/i), origin = m[1], path = m[2] || '', c = [];
  var root = path.replace(/\/(c|portal\.php|server\/load\.php)$/i, '').replace(/\/+$/, '');
  var base = origin + root;
  if (/\.php$/i.test(path)) c.push(origin + path);
  if (/stalker_portal/i.test(root)) { c.push(base + '/server/load.php'); c.push(origin + '/portal.php'); }
  else { c.push(base + '/portal.php'); c.push(base + '/server/load.php'); c.push(base + '/stalker_portal/server/load.php'); }
  this.logoBase = (/stalker_portal/i.test(root) ? base : base + '/stalker_portal') + '/misc/logos/320/';
  this.root = base + '/';
  var seen = {}; return c.filter(function (u) { if (seen[u]) return false; seen[u] = 1; return true; });
};
Portal.prototype.headers = function (auth) {
  var h = { 'Cookie': 'mac=' + this.acc.mac + '; stb_lang=en; timezone=GMT', 'User-Agent': UA, 'X-User-Agent': 'Model: MAG250; Link: WiFi', 'Accept': '*/*' };
  if (auth && this.token) h['Authorization'] = 'Bearer ' + this.token;
  return h;
};
Portal.prototype.call = function (type, action, params, auth, timeout) {
  var q = 'type=' + type + '&action=' + action, k;
  for (k in (params || {})) q += '&' + k + '=' + encodeURIComponent(params[k]);
  q += '&JsHttpRequest=1-xml';
  var url = this.api + (this.api.indexOf('?') < 0 ? '?' : '&') + q;
  var hd = this.headers(auth), rel = (this.via === 'relay' || vpnMode() === 'always') ? this.relayUrl() : '';
  if (rel) { url = rel + '/?u=' + encodeURIComponent(url) + '&h=' + encodeURIComponent(JSON.stringify(hd)); hd = {}; }
  var t0 = Date.now(), nm = type + '.' + action + (rel ? ' (relay)' : '');
  return xhr(url, hd, timeout).then(function (txt) {
    Diag.reqDone(nm, Date.now() - t0, true);
    var j; try { j = JSON.parse(String(txt).replace(/^﻿/, '')); } catch (e) { throw mkErr('parse'); }
    if (!j || typeof j !== 'object') throw mkErr('parse');
    return j.js;
  }, function (e) { Diag.reqDone(nm, Date.now() - t0, false); throw e; });
};
var ERR_RANK = { net: 0, http: 0, parse: 1, auth: 2 };
function betterErr(a, b) { if (!a) return b; return (ERR_RANK[b.code] || 0) > (ERR_RANK[a.code] || 0) ? b : a; }
Portal.prototype.connectOnce = function () {
  var self = this, cands = this.candidates(), i = 0, lastErr = null, a = this.acc;
  function next() {
    if (i >= cands.length) return Promise.reject(lastErr || mkErr('net'));
    self.api = cands[i++];
    return self.call('stb', 'handshake', { token: '', prehash: '' }, false, 8000).then(function (js) {
      if (!js || !js.token) throw mkErr('parse');
      self.token = js.token;
      return self.call('stb', 'get_profile', {
        hd: 1, ver: 'ImageDescription: 0.2.18-r14-pub-250; ImageDate: Fri Jan 15 15:20:44 EET 2016; PORTAL version: 5.6.1; API Version: JS API version: 328; STB API version: 134; Player Engine version: 0x566',
        num_banks: 2, sn: a.sn || '', stb_type: 'MAG250', client_type: 'STB', image_version: 218, video_out: 'hdmi',
        device_id: a.dev1 || '', device_id2: a.dev2 || '', signature: '', auth_second_step: 1, hw_version: '1.7-BD-00', not_valid_token: 0,
        metrics: JSON.stringify({ mac: a.mac, sn: a.sn || '', type: 'STB', model: 'MAG250', uid: '' }), hw_version_2: '', api_signature: 262, prehash: ''
      }, true).catch(function () { return null; });
    }).then(function (profile) { self.profile = profile; return self; })
      .catch(function (e) { lastErr = betterErr(lastErr, e); return next(); });
  }
  return next();
};
function vpnMode() { var m = Store.get('vpnMode', 'auto'); return m === 'off' || m === 'always' ? m : 'auto'; }
function relayOf(acc) { if (vpnMode() === 'off') return ''; return normRelay((acc && acc.relay) || Store.get('relay', '')); }
function vpnWrap(url) {
  var rel = relayOf(S.acc || {});
  if (!rel || !Store.get('vpnVideo', false) || !/^https?:/i.test(url) || url.indexOf(rel + '/') === 0) return url;
  return rel + '/?u=' + encodeURIComponent(url) + '&h=' + encodeURIComponent('{}');
}
function connectModes(self) {
  var rel = relayOf(self.acc), modes = rel ? (vpnMode() === 'always' ? ['relay'] : self.acc.via === 'relay' ? ['relay', 'direct'] : ['direct', 'relay']) : ['direct'], i = 0, best = null;
  function nxt() {
    if (i >= modes.length) return Promise.reject(best || mkErr('net'));
    self.via = modes[i++];
    return self.connectOnce().then(function (r) {
      if (self.acc.via !== self.via) { self.acc.via = self.via; if (!self.acc._tmp) saveAccounts(); }
      return r;
    }, function (e) { best = betterErr(best, e); if (modes.length > 1 && best.code === 'parse') best.relayTried = true; return nxt(); });
  }
  return nxt();
}
Portal.prototype.relayUrl = function () { return relayOf(this.acc); };
Portal.prototype.connect = function () { return connectModes(this); };
Portal.prototype.accountInfo = function () {
  return this.call('account_info', 'get_main_info', {}, true).catch(function () { return null; });
};
Portal.prototype.genres = function () {
  return this.call('itv', 'get_genres', {}, true).then(function (js) {
    var out = []; (js || []).forEach(function (g) { if (g && g.id != null && String(g.id) !== '*') out.push({ id: String(g.id), title: g.title || g.name || String(g.id) }); }); return out;
  });
};
Portal.prototype.channels = function () {
  var self = this;
  return this.call('itv', 'get_all_channels', {}, true).then(function (js) {
    var d = js && (js.data || js);
    if (d && d.length) return d;
    return self.pagedChannels();
  }).catch(function (e) { if (e && e.code === 'auth') throw e; return self.pagedChannels(); });
};
Portal.prototype.pagedChannels = function () {
  var self = this, all = [];
  function page(p) {
    return self.call('itv', 'get_ordered_list', { genre: '*', force_ch_link_check: '', fav: 0, sortby: 'number', hd: 0, p: p }, true).then(function (js) {
      var d = (js && js.data) || [];
      all = all.concat(d);
      var total = js ? Number(js.total_items || 0) : 0;
      if (d.length && all.length < total && p < 300) return page(p + 1);
      return all;
    });
  }
  return page(1);
};
Portal.prototype.normalize = function (raw) {
  var self = this, out = [];
  raw.forEach(function (c, i) {
    if (!c || !c.name) return;
    var logo = c.logo || c.logo_url || '';
    if (logo && !/^(https?:)?\/\//i.test(logo)) logo = self.logoBase + logo.replace(/^\/+/, '');
    out.push({ id: String(c.id != null ? c.id : i), name: String(c.name).replace(/^\s+|\s+$/g, ''), number: Number(c.number) || (i + 1), cmd: c.cmd || '', epg: String(c.xmltv_id || ''), logo: logo, genre: String(c.tv_genre_id != null ? c.tv_genre_id : '') });
  });
  out.sort(function (a, b) { return a.number - b.number; });
  return out;
};
function cleanCmd(c) { return String(c || '').replace(/^\s+|\s+$/g, '').replace(/^(ffmpeg|ffrt\d*|auto|rtp)\s+/i, ''); }
Portal.prototype.link = function (ch) {
  return this.call('itv', 'create_link', { cmd: ch.cmd, series: '', forced_storage: 0, disable_ad: 0, download: 0, force_ch_link_check: 0 }, true)
    .then(function (js) { var c = js && js.cmd; return cleanCmd(c || ch.cmd); })
    .catch(function () { return cleanCmd(ch.cmd); });
};
Portal.prototype.epg = function (ch) {
  return this.call('itv', 'get_short_epg', { ch_id: ch.id, size: 3 }, true).then(function (js) {
    var arr = js && (js.data || js); if (!arr || !arr.length) return [];
    return arr.map(function (e) { return { name: e.name || '', start: Number(e.start_timestamp) || 0, stop: Number(e.stop_timestamp) || 0, desc: e.descr || e.description || '' }; });
  }).catch(function () { return []; });
};


/* ---------- Xtream Codes client ---------- */
function b64(x) {
  try { var bin = atob(String(x || '')), a = new Uint8Array(bin.length), i; for (i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new TextDecoder('utf-8').decode(a); }
  catch (e) { try { return decodeURIComponent(escape(atob(String(x || '')))); } catch (e2) { return String(x || ''); } }
}
function pad2(n) { return ('0' + n).slice(-2); }
function Xtream(acc) { this.acc = acc; this.base = ''; this.via = 'direct'; this.info = null; }
Xtream.prototype.relayUrl = function () { return relayOf(this.acc); };
Xtream.prototype.req = function (action, params, timeout) {
  var a = this.acc, q = 'username=' + encodeURIComponent(a.user) + '&password=' + encodeURIComponent(a.pass), k;
  if (action) q += '&action=' + action;
  for (k in (params || {})) q += '&' + k + '=' + encodeURIComponent(params[k]);
  var url = this.base + '/player_api.php?' + q, rel = (this.via === 'relay' || vpnMode() === 'always') ? this.relayUrl() : '';
  if (rel) url = rel + '/?u=' + encodeURIComponent(url) + '&h=' + encodeURIComponent('{}');
  var t0 = Date.now(), nm = (action || 'login') + (rel ? ' (relay)' : '');
  return xhr(url, {}, timeout || 30000).then(function (txt) {
    Diag.reqDone(nm, Date.now() - t0, true);
    var j; try { j = JSON.parse(String(txt).replace(/^﻿/, '')); } catch (e) { throw mkErr('parse'); } return j;
  }, function (e) { Diag.reqDone(nm, Date.now() - t0, false); throw e; });
};
Xtream.prototype.connectOnce = function () {
  var self = this, p = String(this.acc.portal || '').trim();
  if (!/^https?:\/\//i.test(p)) p = 'http://' + p;
  this.base = p.replace(/\/(player_api|get|panel_api|xmltv)\.php.*$/i, '').replace(/\/c\/?$/i, '').replace(/\/+$/, '');
  return this.req('', null, 10000).then(function (j) {
    var u = j && j.user_info;
    if (!u || String(u.auth) === '0' || String(u.status || '').toLowerCase() === 'disabled') { var e = mkErr('auth'); e.xt = true; throw e; }
    self.info = j; return self;
  });
};
Xtream.prototype.connect = function () { return connectModes(this); };
Xtream.prototype.accountInfo = function () {
  var u = this.info && this.info.user_info; if (!u) return Promise.resolve(null);
  var d = u.exp_date ? new Date(Number(u.exp_date) * 1000) : null;
  return Promise.resolve({ end_date: d ? d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) : '', exp: u.exp_date ? Number(u.exp_date) * 1000 : 0, unlimited: !u.exp_date || String(u.exp_date) === 'null',
    status: u.status, max: u.max_connections, active: u.active_cons, trial: String(u.is_trial) === '1' });
};
Xtream.prototype.genres = function () {
  return this.req('get_live_categories').then(function (arr) {
    var out = []; (Array.isArray(arr) ? arr : []).forEach(function (c) { if (c && c.category_id != null) out.push({ id: String(c.category_id), title: c.category_name || String(c.category_id) }); }); return out;
  });
};
Xtream.prototype.channels = function () { return this.req('get_live_streams', null, 90000).then(function (arr) { if (!Array.isArray(arr)) throw mkErr('parse'); return arr; }); };
Xtream.prototype.normalize = function (raw) {
  var out = [];
  (raw || []).forEach(function (c, i) {
    if (!c || !c.name) return;
    out.push({ id: String(c.stream_id), name: String(c.name).replace(/^\s+|\s+$/g, ''), number: Number(c.num) || (i + 1), cmd: String(c.stream_id), epg: String(c.epg_channel_id || ''),
      logo: String(c.stream_icon || '').replace(/^\s+|\s+$/g, ''), genre: String(c.category_id != null ? c.category_id : '') });
  });
  out.sort(function (a, b) { return a.number - b.number; });
  return out;
};
Xtream.prototype.link = function (ch) {
  var a = this.acc;
  return Promise.resolve(this.base + '/live/' + encodeURIComponent(a.user) + '/' + encodeURIComponent(a.pass) + '/' + ch.id + '.' + (a.fmt === 'm3u8' ? 'm3u8' : 'ts'));
};
Xtream.prototype.epg = function (ch) {
  return this.req('get_short_epg', { stream_id: ch.id, limit: 3 }).then(function (j) {
    return ((j && j.epg_listings) || []).map(function (e) { return { name: b64(e.title), start: Number(e.start_timestamp) || 0, stop: Number(e.stop_timestamp) || 0, desc: b64(e.description || '') }; });
  }).catch(function () { return []; });
};
function makeClient(acc) { return acc.type === 'm3u' && T.M3U ? new T.M3U(acc) : acc.type === 'xtream' ? new Xtream(acc) : new Portal(acc); }
function isStalker(acc) { return !!acc && acc.type !== 'xtream' && acc.type !== 'm3u'; }

/* ======================================================================
 * Player (Samsung AVPlay, with <video> fallback)
 * ==================================================================== */
var stage = $('#stage'), vid = $('#vid'), stageMsgEl = $('#stageMsg');
var PREV = { x: 970 + CW - 1920, y: 0, w: 950, h: 534 }, FULL = { x: 0, y: 0, w: CW, h: 1080 };

/* ---- user preferences (Netflix-style settings) ---- */
var Prefs = Store.get('prefs', null) || {};
(function (d) { for (var k in d) if (Prefs[k] === undefined) Prefs[k] = d[k]; })({ quality: 'auto', autonext: true, resume: true, fast: true, subs: true, subLang: 'ar', subBoth: false, subSize: 'm', aspect: 'fit', perf: true, startLast: false, imgProxy: true, posters: true, skin: 'classic' });
function savePrefs() { Store.set('prefs', Prefs); document.documentElement.classList.toggle('perf', !!Prefs.perf); }
document.documentElement.classList.toggle('perf', !!Prefs.perf);
/* ---- the look (Settings): 'classic' is the original one, the others are css/skins.css + js/skins.js. Here is only what must be known
 * before the first screen: the classes on <html> and where the small picture of the channel list is (x, y, w, h in Arabic, mirrored in
 * English; the classic look keeps its list on the left in both) ---- */
var SKINS = ['classic', 'night', 'bars', 'poster', 'glass', 'marble', 'silk'], SPOT = { night: [96, 150, 960, 540], bars: [64, 72, 992, 558], poster: [108, 84, 960, 540], glass: [64, 64, 1088, 612], marble: [96, 92, 1024, 576], silk: [100, 96, 1024, 576] };
function skinId() { return SKINS.indexOf(Prefs.skin) > 0 ? Prefs.skin : ''; }
function placePrev() {
  var p = SPOT[skinId()] || [970 + CW - 1920, 0, 950, 534];
  PREV.x = SPOT[skinId()] && lang !== 'ar' ? CW - p[0] - p[2] : p[0]; PREV.y = p[1]; PREV.w = p[2]; PREV.h = p[3];
}
function applySkin() {
  var c = document.documentElement.classList, id = skinId();
  SKINS.forEach(function (x) { c.toggle('sk-' + x, !!id && x === id); }); c.toggle('sk', !!id); placePrev();
}
applySkin();
function em(x) { return skinId() ? '' : x; }                                               // emoji in labels: only in the classic look
var ASPR = { fit: 0, fill: 0, zoom: 0, '169': 16 / 9, '43': 4 / 3, '219': 21 / 9 };
/* The small picture of the channel list on Samsung's player. Never LETTER_BOX there: a 2020 TV (TU7000, Tizen 5.5) then shows no
 * picture while the sound plays (3.8.5 - 3.9.1 did that). FULL_SCREEN fills the window. TVs still differ, mostly with 4K, and an app
 * cannot see what the TV draws: PLAY/PAUSE on the list goes to the next way and keeps it, apart for 4K and other channels.
 *   fill: FULL_SCREEN, then the rect            x2: the same, but in 3840x2160 for 4K once it plays
 *   once: the same, set only before the stream starts (it is opened again when the list comes back from full screen)
 *   auto: the rect, then AUTO_ASPECT_RATIO (as up to 3.8.4)      half: left and top halved (a 2017 4K TV doubles them) */
var SMALL = ['fill', 'x2', 'once', 'auto', 'half'];
/* A 4K picture in full screen on Samsung's player is placed the way the small one is: FULL_SCREEN, then the rect, in 1920x1080 as Samsung
 * documents. Until 3.11.1 it was LETTER_BOX like the others, and a setting ("fix 4K picture", prefs.uhdFix) sent the rect in 3840x2160 once
 * the channel played: on the owner's TV that is the top left quarter of the picture at twice its size. That setting is gone and an old "on" is
 * not looked at. For a TV that differs, the menu in full screen (yellow) goes to the next way and keeps it for 4K:
 *   fill: FULL_SCREEN, then the rect            box: the rect, then LETTER_BOX (3.9.2 - 3.11.1)
 *   x2: as fill, in 3840x2160 once it plays     auto: the rect, then AUTO_ASPECT_RATIO */
var BIG = ['fill', 'box', 'x2', 'auto'];

/* ---- HLS quality (variant playlists) ---- */
var Quality = {
  cache: {}, keys: [],
  isHls: function (u) { return /\.m3u8(\?|#|$)/i.test(u || ''); },
  parse: function (txt, base) {
    var lines = String(txt).split(/\r?\n/), out = [], i, j;
    for (i = 0; i < lines.length; i++) {
      if (lines[i].indexOf('#EXT-X-STREAM-INF') !== 0) continue;
      var bw = (lines[i].match(/BANDWIDTH=(\d+)/) || [0, 0])[1], res = lines[i].match(/RESOLUTION=(\d+)x(\d+)/), uri = '';
      for (j = i + 1; j < lines.length; j++) { var l = lines[j].replace(/^\s+|\s+$/g, ''); if (l && l.charAt(0) !== '#') { uri = l; break; } }
      if (!uri) continue;
      var u; try { u = new URL(uri, base).href; } catch (e) { u = uri; }
      out.push({ bw: Number(bw), w: res ? Number(res[1]) : 0, h: res ? Number(res[2]) : 0, url: u });
    }
    out.sort(function (a, b) { return b.bw - a.bw; });
    return out;
  },
  load: function (url) {
    var self = this;
    if (!this.isHls(url)) return Promise.resolve([]);
    if (this.cache[url]) return Promise.resolve(this.cache[url]);
    return xhr(url, {}, 8000).then(function (txt) { var v = self.parse(txt, url); if (!self.cache[url]) self.keys.push(url); self.cache[url] = v; while (self.keys.length > 20) delete self.cache[self.keys.shift()]; return v; }).catch(function () { return []; });
  },
  choose: function (vs, pref) {
    if (!vs.length || pref === 'auto') return null;
    var tgt = Number(pref), withH = vs.filter(function (v) { return v.h; });
    if (withH.length) { var cand = withH.filter(function (v) { return v.h <= tgt; }); return cand.length ? cand[0] : withH[withH.length - 1]; }
    return vs[tgt >= 1080 ? 0 : tgt >= 720 ? Math.floor((vs.length - 1) / 2) : vs.length - 1];
  },
  label: function (v) { return v.h ? v.h + 'p' : Math.round(v.bw / 1000) + ' kbps'; }
};

/* ---- Player (Samsung AVPlay, with <video> fallback) ---- */
var hasAV = !!(window.webapis && window.webapis.avplay);
function isTizenAV() { return hasAV && Player.av && !webapis.avplay.__info; }     // Samsung's own player (not the Android stand-in)
/* engine: HTML5 <video> first (falls back to AVPlay by itself when the TV cannot play a stream that way), or AVPlay only */
/* engine mode: 'avplay' (default: hardware plane, embedded subtitles, fastest zapping), 'auto' = AVPlay for live + HTML5 for movies, 'html5' = always <video> (Tizen exposes no embedded subtitles there) */
function engineMode() { if (window.ANDROID_APP) return 'avplay'; var m = Store.get('engine', window.__engineDefault || 'avplay'); return m === 'html5' || m === 'auto' ? m : 'avplay'; }
function engineIsAV(vod) { if (!hasAV) return false; var m = engineMode(); return m === 'avplay' || (m === 'auto' && !vod); }
function applyEngine(vod, off) { var on = engineIsAV(vod); Player.av = on; document.documentElement.classList.toggle('h5', hasAV && !on && !off); }
var Player = {
  av: hasAV, gen: 0, rect: PREV, active: false,
  h: null, url: '', master: '', variant: '', ms: 0, dur: 0, paused: false, onTime: null,
  _sk: 0, _skn: 0, _skp: null, _skTo: 0, _skAt: 0, _skCb: null, _rel: false, _openQ: null, _q: null, _trk: {}, _inf: null,
  /* AVPlay while a seek runs: Samsung's reference for seekTo says "other APIs are blocked until one callback fires", so any call
   * (pause, stop, the track list, subtitles, the picture size) froze the whole app until the server answered the seek, minutes on
   * a slow server. Nothing touches AVPlay until that callback: such calls wait here (the newest of each kind) and run right after. */
  seeking: function () { return !!this._sk && this.active; },   // a seek of what is playing now (a stopped one may still be running: see _rel)
  avDo: function (kind, fn) {
    if (!this._sk) { try { fn(); return true; } catch (e) { return false; } }
    (this._q || (this._q = {}))[kind] = fn; Diag.deferred++; return true;
  },
  setRect: function (r) {
    var back = r === PREV && this.rect !== PREV; this.rect = r;
    if (back && this.active && isTizenAV() && S.playing && this.small() === 'once') { tune(S.playing, true); return; }
    this.applyAspect();
  },
  /* is it a 4K channel: by the picture's size once it plays; before, by its size the last time or by its name */
  _big: {},
  uhd: function () { var c = S.playing || {}; return this.vw ? this.vw >= 2560 : this.opts && this.opts.vod ? false : this._big[c.id] !== undefined ? this._big[c.id] : /\b(?:4k|uhd|2160p?)\b/i.test(c.name || ''); },
  small: function () { return SMALL[Store.get(this.uhd() ? 'smU' : 'smH', 0)] || 'fill'; },
  big: function () { return BIG[Store.get('fuU', 0)] || 'fill'; },
  bigWay: function (next) { var n = Store.get('fuU', 0); if (next) { n = (n + 1) % BIG.length; Store.set('fuU', n); this.applyAspect(); } return [n + 1, BIG.length]; },
  vw: 0, vh: 0,
  /* the playing video's real size, known once it plays; the picture is set again with it (some TVs only place a 4K picture
   * right when the rect comes after the 4K decoder has started) */
  _vsize: function () {
    if (!this.av || this._sk || !this.active) return;
    var a = webapis.avplay, w = 0, h = 0;
    if (a.__info) { try { var j = a.__info() || {}; w = Number(j.w) || 0; h = Number(j.h) || 0; } catch (e0) {} }
    else try {
      (a.getCurrentStreamInfo() || []).forEach(function (x) {
        if (x.type !== 'VIDEO') return; var s = String(x.extra_info || ''), e = {};
        try { e = JSON.parse(s); } catch (e1) { e = {}; }
        w = Number(e.Width || e.width) || Number((s.match(/width"?\s*:\s*"?(\d+)/i) || [])[1]) || w;
        h = Number(e.Height || e.height) || Number((s.match(/height"?\s*:\s*"?(\d+)/i) || [])[1]) || h;
      });
    } catch (e2) {}
    if (w !== this.vw || h !== this.vh || !this._vsz) { this.vw = w; this.vh = h; this._vsz = 1; }
    if (w && S.playing && !(this.opts && this.opts.vod)) this._big[S.playing.id] = w >= 2560;
    this.applyAspect();
  },
  /* screen fit: fit / stretch / zoom(crop) / forced 16:9, 4:3, 21:9 — AVPlay display mode or <video> object-fit */
  /* the picture on Samsung's player: only the three display modes Samsung documents (LETTER_BOX, FULL_SCREEN,
   * AUTO_ASPECT_RATIO; the old "CROPPED_FULL" is not one of them), rects in 1920x1080 as documented. Samsung's player cannot
   * crop for apps (setVideoRoi is for signage only), so "zoom" becomes "fill" there. 4K in full screen: see BIG.
   * Order: FULL_SCREEN before the rect, LETTER_BOX after it - so LETTER_BOX never meets a small rect. */
  applyAspect: function () {
    var r = this.rect, a = Prefs.aspect || 'fit', tv = isTizenAV(), small = tv && r !== FULL, big = tv && !small && this.uhd(), way = small ? this.small() : big ? this.big() : '', x = r.x, y = r.y, w = r.w, h = r.h, fw, fh, ar, q;
    if (tv && a === 'zoom') a = 'fill';
    ar = ASPR[a];
    if (small && !ar && a !== 'fill' && this.vw && this.vh) { q = this.vw / this.vh; if (q > 1.9 || (q > 1.28 && q < 1.4 && this.vw !== 1440)) ar = q; }   // "fit" in the small window, which the TV itself would fill: only for shapes that are certain (720x576 can be 4:3 or 16:9)
    if (big && a === 'fit' && (way === 'fill' || way === 'x2') && this.vw && this.vh) { q = this.vw / this.vh; if (Math.abs(q - 16 / 9) > 0.02) ar = q; }   // a 4K film in its own shape, not stretched
    if (ar) { fw = Math.min(r.w, r.h * ar); fh = fw / ar; w = Math.round(fw); h = Math.round(fh); x = r.x + Math.round((r.w - w) / 2); y = r.y + Math.round((r.h - h) / 2); }
    if (this.av) {
      if (!this.active) return;
      var self = this, live = this.st !== 'IDLE', k = 1, m;
      if (way === 'once' && live) return;
      if (small) { m = way === 'auto' ? 'AUTO_ASPECT_RATIO' : 'FULL_SCREEN'; if (way === 'x2' && live && this.vw >= 2560) k = 2; if (way === 'half') { x = Math.round(x / 2); y = Math.round(y / 2); } }
      else { m = tv ? (a === 'auto' || (big && a === 'fit' && way === 'auto') ? 'AUTO_ASPECT_RATIO' : a === 'fit' && (!big || way === 'box') ? 'LETTER_BOX' : 'FULL_SCREEN') : (a === 'fill' || ar ? 'FULL_SCREEN' : a === 'zoom' ? 'CROPPED_FULL' : 'AUTO_ASPECT_RATIO'); if (big && way === 'x2' && live && this.vw >= 2560) k = 2; }
      this.avDo('aspect', function () {
        var av = webapis.avplay, how = '', at = [x, y, w, h, k].join(' ');
        function mode() { try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_' + m); } catch (e1) { if (small) return; m = 'LETTER_BOX'; try { av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e3) {} } }
        function place() {
          if (k > 1) { try { av.setDisplayRect(x * k, y * k, w * k, h * k); how = '×2'; } catch (e) { how = '×2 ✗'; } }
          if (how !== '×2') { try { av.setDisplayRect(x, y, w, h); } catch (e0) { how = '✗'; } }
        }
        if (tv && m === 'FULL_SCREEN') {
          mode(); if (big && live && self._sent === at) { try { av.setDisplayRect(x * k, y * k, w * k - 2, h * k - 2); } catch (e4) {} }   // the same rect as before the TV knew that the picture is 4K: it may skip an equal one, so it gets another one first
          place();
        } else { place(); mode(); }
        self._sent = at;
        Diag.disp = w + '×' + h + (x || y ? ' @' + x + ',' + y : '') + '  ·  ' + m + (self.vw ? '  ·  ' + self.vw + '×' + self.vh : '') + (how ? '  ·  ' + how : '') + (small ? '  ·  ' + (SMALL.indexOf(way) + 1) + '/' + SMALL.length : big ? '  ·  4K ' + (BIG.indexOf(way) + 1) + '/' + BIG.length : '');
      });
    } else {
      vid.style.objectFit = a === 'fill' || ar ? 'fill' : a === 'zoom' ? 'cover' : 'contain';
      vid.style.left = (x - r.x) + 'px'; vid.style.top = (y - r.y) + 'px'; vid.style.width = w + 'px'; vid.style.height = h + 'px';
    }
  },
  /* what is playing right now, for the "stream info" panel (best effort: each player tells what it knows) */
  info: function () {
    var o = { engine: '', w: 0, h: 0, vcodec: '', fps: 0, acodec: '', ach: 0, ahz: 0, kbps: 0, buf: -1, dropped: -1, shown: -1,
      live: !(this.opts && this.opts.vod), dur: this.dur || 0, pos: this.ms || 0, host: String(this.url || '').replace(/^(https?:\/\/[^\/?#]+).*$/i, '$1') }, k;
    var a = this.av && window.webapis && webapis.avplay;
    if (a && a.__info) { var j = {}; try { j = a.__info() || {}; } catch (e0) {} for (k in j) o[k] = j[k]; }
    else if (a && this._sk) { var c = this._inf || {}; for (k in c) if (k !== 'pos' && k !== 'dur' && k !== 'live' && k !== 'host') o[k] = c[k]; o.engine = 'AVPlay'; }   // seeking: what was known (asking now would block)
    else if (a) { this._inf = o;
      o.engine = 'AVPlay';
      try {
        (a.getCurrentStreamInfo() || []).forEach(function (x) {
          var e = {}, g = function (n) { for (var q in e) if (q.toLowerCase() === n) return e[q]; return ''; };
          try { e = JSON.parse(x.extra_info || '{}'); } catch (e1) {}
          if (x.type === 'VIDEO') { o.w = Number(g('width')) || o.w; o.h = Number(g('height')) || o.h; o.vcodec = g('fourcc') || o.vcodec; o.fps = Number(g('framerate') || g('fps')) || o.fps; if (Number(g('bit_rate'))) o.kbps = Math.round(Number(g('bit_rate')) / 1000); }
          else if (x.type === 'AUDIO') { o.acodec = g('fourcc') || o.acodec; o.ach = Number(g('channels')) || o.ach; o.ahz = Number(g('sample_rate')) || o.ahz; }
        });
      } catch (e2) {}
      try { var bw = Number(a.getStreamingProperty('CURRENT_BANDWIDTH')); if (bw > 0) o.kbps = Math.round(bw / 1000); } catch (e3) {}
    } else {
      o.engine = 'HTML5'; o.w = vid.videoWidth || 0; o.h = vid.videoHeight || 0;
      try { var b = vid.buffered; if (b && b.length) o.buf = Math.max(0, Math.round((b.end(b.length - 1) - vid.currentTime) * 1000)); } catch (e4) {}
      try { var pq = vid.getVideoPlaybackQuality && vid.getVideoPlaybackQuality(); if (pq) { o.dropped = pq.droppedVideoFrames; o.shown = pq.totalVideoFrames; } } catch (e5) {}
    }
    return o;
  },
  stop: function () {
    if (hasAV) document.documentElement.classList.remove('h5');   // page goes back to the light transparent layer over the AVPlay plane
    if (this.active || vid.getAttribute('src')) this.stoppedAt = Date.now();
    this.gen++; clearTimeout(this._wd); this._watch(false); this.active = false; this.onTime = null; this.onSub = null; this.paused = false; this._skp = null; this._skCb = null; this._q = null; this._openQ = null; this.firstAt = 0;
    if (this._sk) this._rel = true;                     // AVPlay is still seeking: stop + close it the moment the seek ends (now they would block the app until then)
    else if (this.av) this._release();
    if (!this.av) { vid.onplaying = vid.onwaiting = vid.onerror = vid.onloadedmetadata = vid.ontimeupdate = vid.onended = null; try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e3) {} }
  },
  /* AVPlay: stop + close only when there is something to close (the state is tracked here and, where the TV offers it, checked with getState) */
  st: 'NONE',
  _release: function () {
    var a = window.webapis && webapis.avplay; if (!a) return;
    if (this.st === 'NONE') { var real = 'NONE'; try { if (a.getState) real = a.getState() || 'NONE'; } catch (e) {} if (real === 'NONE') return; }
    try { a.stop(); } catch (e1) {} try { a.close(); } catch (e2) {}
    this.st = 'NONE'; this.suspended = false;
  },
  /* live playback health: a stream that keeps "buffering" or stops sending time updates for 15 s, or never gets ready in 25 s, is reported to h.onStall */
  _watch: function (on, h, gen) {
    clearInterval(this._wt); this._wt = 0; if (!on) return;
    var self = this, me; self._t0 = Date.now(); self.lastTick = 0; self.lastProg = 0; self.bufSince = 0;
    me = self._wt = setInterval(function () {
      if (gen !== self.gen || !h.onStall) { clearInterval(me); return; }
      if (self.paused || self.suspended || document.hidden) return;
      var n = Date.now(), why = '';
      if (self.st !== 'PLAYING' && self.st !== 'PAUSED') { if (n - self._t0 > 25000) why = 'start timeout'; }
      else if (self.bufSince && n - self.bufSince > 15000 && n - (self.lastProg || 0) > 15000) why = 'buffering 15 s';
      else if (!self.bufSince && self.lastTick && n - self.lastTick > 15000) why = 'no data 15 s';
      if (why) { clearInterval(me); h.onStall(why); }
    }, 2000);
  },
  play: function (url, h, opts) {
    this.opts = opts || {};
    opts = opts || {}; if (T.Scenes) T.Scenes.stop();
    var keepTime = opts.onTime || null, keepSub = opts.onSub || null;
    this.stop(); applyEngine(opts.vod);
    if (hasAV && !this.av && Store.get('h5fail_' + (opts.vod ? 'vod' : 'live'), 0) >= 1) { this.av = true; document.documentElement.classList.remove('h5'); }   // this kind of stream already failed in HTML5 on this TV
    this.onTime = keepTime; this.onSub = keepSub;
    var gen = this.gen, self = this;
    this.h = h; this.master = opts.master || url; this.ms = opts.startMs || 0; this.dur = 0; this.variant = opts.variant || '';
    h.onState('buffering');
    if (!opts.exact && Prefs.quality !== 'auto' && Quality.isHls(url)) {
      Quality.load(url).then(function (vs) {
        if (gen !== self.gen) return;
        var c = Quality.choose(vs, Prefs.quality); self.variant = c ? c.url : '';
        self._open(c ? c.url : url, h, opts, gen);
      });
      return;
    }
    this._open(url, h, opts, gen);
  },
  _open: function (url, h, opts, gen) {
    if (this.av && this._sk) { this._openQ = { url: url, h: h, opts: opts, gen: gen }; return; }   // the last movie is still seeking: open right after it
    var self = this; this.url = url; url = vpnWrap(url); this.vw = this.vh = 0; this._vsz = 0; this._sent = '';
    function ok() { return gen === self.gen; }
    function end() { if (!ok()) return; if (h.onEnd) h.onEnd(); else h.onError('ended'); }
    Diag.opens++; if (Diag.cur) { Diag.cur.tOpen = Date.now(); Diag.cur.proto = Diag.proto(this.url); }
    if (this.av) {
      try {
        var a = webapis.avplay, lastMs = -1;
        this._release();                                   // normally already NONE (stop() released it): never open on top of a live player
        a.open(url); this.st = 'IDLE'; this.active = true;
        // initial / after-stall buffer in seconds. Samsung: "The time buffer size must be at least 4 seconds" (IDLE state only); smaller values throw and the TV falls back to its default (10 s).
        // live: the minimum for a fast start, a little more for resuming after a stall. Movies / series: the resume buffer is also
        // what a seek has to refill before the picture moves again (AVPlay flushes on seek), so it stays moderate (it was 15 / 30 s),
        // and AVPlay's buffering timeout (default 20 s; Samsung recommends 3-10 s) ends a wait on a slow server after 10 s.
        var bp = opts.vod ? (Prefs.fast ? [4, 8] : [6, 12]) : (Prefs.fast ? [4, 6] : [6, 12]), bok = 0;
        try { a.setBufferingParam('PLAYER_BUFFER_FOR_PLAY', 'PLAYER_BUFFER_SIZE_IN_SECOND', bp[0]); bok++; } catch (e1) { Diag.error(e1); }
        try { a.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', bp[1]); bok++; } catch (e2) { Diag.error(e2); }
        if (opts.vod && a.setTimeoutForBuffering) { try { a.setTimeoutForBuffering(10); } catch (e4) { Diag.error(e4); } }
        Diag.bufParam = bp[0] + ' / ' + bp[1] + ' s' + (bok === 2 ? ' ✓' : ' ✗ (' + bok + '/2)');
        a.setListener({
          onbufferingstart: function () {                  // only a stall AFTER the first picture counts (the start's own buffering is not a stall)
            if (!ok()) return; if (self.firstAt && !self.bufSince) { self.bufSince = Date.now(); Diag.bufEv++; if (Diag.cur) Diag.cur.buf++; } h.onState('buffering');
          },
          onbufferingcomplete: function () { if (!ok()) return; if (self.bufSince) { var d = Date.now() - self.bufSince; Diag.bufMs += d; if (Diag.cur) Diag.cur.bufMs += d; } self.bufSince = 0; h.onState('playing'); },
          onstreamcompleted: end,
          onerror: function (e) { if (!ok()) return; Diag.error(e); h.onError(e); },
          oncurrentplaytime: function (ms) {
            if (!ok()) return; var n = Date.now(); self.lastTick = n; if (ms !== lastMs) self.lastProg = n;
            if (!self.firstAt) { self.firstAt = n; if (!Diag.first) Diag.first = n; if (Diag.cur && !Diag.cur.tFirst) Diag.cur.tFirst = n; setTimeout(function () { if (ok()) self._vsize(); }, 400); }
            if (self._sk) { lastMs = ms; return; }          // a seek is running: this is still the old position, the target stays on screen
            if (self.bufSince && lastMs >= 0 && ms !== lastMs) { Diag.bufMs += n - self.bufSince; if (Diag.cur) Diag.cur.bufMs += n - self.bufSince; self.bufSince = 0; h.onState('playing'); }   // time moves again: the stall is over even if the TV never said so
            lastMs = ms; self.ms = ms; if (self.onTime) self.onTime(ms);
          },
          onevent: function (type) { if (ok() && /RESOLUTION/i.test(String(type))) setTimeout(function () { if (ok()) self._vsize(); }, 300); }, onsubtitlechange: function (dur, text) { if (ok() && self.onSub) self.onSub(text, dur); }, ondrmevent: function () {}
        });
        self.applyAspect();                                 // display rect + display mode, once
        if (!opts.vod && h.onStall) self._watch(true, h, gen);
        a.prepareAsync(function () {
          if (!ok()) return;
          self.st = 'READY'; if (Diag.cur) Diag.cur.tReady = Date.now();
          try {
            self.dur = a.getDuration() || 0; a.play(); self.st = 'PLAYING';
            // continue where it was left: an asynchronous seek (the synchronous one froze the app until the server answered),
            // and onReady (it lists the subtitle tracks) only once it has landed
            if (opts.startMs > 5000) self.seek(opts.startMs, function () { if (ok()) { h.onState('playing'); if (h.onReady) h.onReady(); } });
            else { h.onState('playing'); if (h.onReady) h.onReady(); }
          } catch (e) { Diag.error(e); h.onError(e); }
        }, function (e) { if (ok()) { Diag.error(e); h.onError(e); } });
      } catch (e) { this.st = 'UNKNOWN'; Diag.error(e); h.onError(e); }
    } else {
      var kind = opts.vod ? 'vod' : 'live'; self._played = false; clearTimeout(self._wd);
      function toAV() {
        if (!ok() || !hasAV || opts._fb) return false; opts._fb = true; clearTimeout(self._wd);
        Store.set('h5fail_' + kind, Store.get('h5fail_' + kind, 0) + 1);
        vid.onplaying = vid.onwaiting = vid.onerror = vid.onloadedmetadata = vid.ontimeupdate = vid.onended = null; try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e3) {}
        self.av = true; document.documentElement.classList.remove('h5'); self._open(self.url, h, opts, gen); return true;
      }
      vid.onplaying = function () { if (ok()) { self._played = true; clearTimeout(self._wd); if (!self.firstAt) { self.firstAt = Date.now(); if (!Diag.first) Diag.first = self.firstAt; if (Diag.cur && !Diag.cur.tFirst) Diag.cur.tFirst = self.firstAt; } h.onState('playing'); } };
      vid.onwaiting = function () { if (ok()) h.onState('buffering'); };
      vid.onerror = function () { if (ok() && !toAV()) h.onError(vid.error); };
      if (hasAV) self._wd = setTimeout(function () { if (ok() && !self._played) toAV(); }, 9000);
      vid.onended = end;
      vid.onloadedmetadata = function () {
        if (!ok()) return; self.dur = (isFinite(vid.duration) ? vid.duration : 0) * 1000;
        if (opts.startMs > 5000) { try { vid.currentTime = opts.startMs / 1000; } catch (e) {} }
        self._hookTextTracks();
        if (h.onReady) h.onReady();
      };
      vid.ontimeupdate = function () { if (!ok()) return; self.ms = vid.currentTime * 1000; if (self.onTime) self.onTime(self.ms); };
      self.applyAspect(); vid.src = url; var p = vid.play(); if (p && p.catch) p.catch(function () {});
    }
  },
  pause: function () {
    this.paused = true; var self = this;
    if (this.av) this.avDo('pp', function () { if (self.st !== 'PLAYING' && self.st !== 'READY') return; webapis.avplay.pause(); self.st = 'PAUSED'; });   // during a seek: right after it
    else { try { vid.pause(); } catch (e2) {} }
  },
  resume: function () {
    this.paused = false; var self = this;
    if (this.av) this.avDo('pp', function () { if (self.st !== 'PAUSED' && self.st !== 'READY') return; webapis.avplay.play(); self.st = 'PLAYING'; });
    else { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
  },
  toggle: function () { if (this.paused) this.resume(); else this.pause(); return this.paused; },
  /* one seek at a time, and no other AVPlay call until its callback (see avDo). A target asked for meanwhile waits and is the next
   * seek; the old 8 s "give up" timer that sent the next seekTo anyway is gone (that call blocked the app until the first ended). */
  seek: function (ms, cb) {
    var max = this.dur ? this.dur - 1500 : ms; ms = Math.max(0, Math.min(ms, max)); this.ms = ms;
    if (!this.av) { try { vid.currentTime = ms / 1000; } catch (e2) {} if (cb) cb(); return; }
    var self = this, a = webapis.avplay; if (cb) self._skCb = cb;
    if (self._sk) { self._skp = ms; return; }
    if (!self.active) return;
    var tk = self._sk = ++self._skn; self._skAt = Date.now(); self._skTo = ms; Diag.seeks++;
    function done(ok) { if (self._sk === tk) self._seekEnd(ok); }
    if (self.h && self.h.onSeek) self.h.onSeek(true, ms);
    if (a.__info) setTimeout(function () { done(true); }, 4000);   // the Android stand-in answers at once; this only covers one that never does
    setTimeout(function () { if (self._sk === tk) { Diag.error('seek: no answer in 45 s'); done(false); } }, 45000);   // a TV that never answers: carry on rather than wait forever
    try { a.seekTo(ms, function () { done(true); }, function () { done(false); }); } catch (e) { Diag.error(e); done(false); }
  },
  _seekEnd: function (ok) {
    var d = Date.now() - this._skAt; Diag.seekLast = d; if (d > Diag.seekMax) Diag.seekMax = d; if (!ok) Diag.seekFail++;
    this._sk = 0;
    if (this._rel) { this._rel = false; this._release(); }
    var o = this._openQ; if (o) { this._openQ = null; if (o.gen === this.gen) this._open(o.url, o.h, o.opts, o.gen); return; }
    if (!this.active) { this._q = null; return; }
    if (this._skp != null) { var n = this._skp; this._skp = null; this.seek(n); if (this._sk) return; }
    var q = this._q, cb = this._skCb, k; this._q = null; this._skCb = null;
    if (q) for (k in q) if (q.hasOwnProperty(k)) { try { q[k](); } catch (e) {} }
    if (this.h && this.h.onSeek) this.h.onSeek(false, this.ms);
    if (cb) cb();
  },
  tracks: function (type) {
    var out = [];
    if (!this.av) {
      if (type === 'TEXT') { try { for (var q = 0; q < vid.textTracks.length; q++) out.push({ index: q, label: vid.textTracks[q].language || vid.textTracks[q].label || ('#' + (q + 1)) }); } catch (e) {} }
      return out;
    }
    if (this._sk) return (this._trk[type] || []).slice();   // seeking: the last list (asking AVPlay now would block)
    try {
      (webapis.avplay.getTotalTrackInfo() || []).forEach(function (x) {
        if (x.type !== type) return; var lg = ''; try { var ei = JSON.parse(x.extra_info || '{}'); lg = ei.language || ei.track_lang || ''; } catch (e) {}
        out.push({ index: x.index, label: lg || ('#' + (out.length + 1)) });
      });
    } catch (e) {}
    this._trk[type] = out.slice();
    return out;
  },
  selectTrack: function (type, idx) {
    if (!this.av) { if (type === 'TEXT') { try { for (var q = 0; q < vid.textTracks.length; q++) vid.textTracks[q].mode = q === idx ? 'hidden' : 'disabled'; } catch (e) {} this._hookTextTracks(idx); } return; }
    this.avDo('trk' + type, function () { webapis.avplay.setSelectTrack(type, idx); });
  },
  _hookTextTracks: function (only) {
    var self = this, gen = this.gen;
    try {
      for (var q = 0; q < vid.textTracks.length; q++) if (only == null || q === only) (function (tr) {
        tr.mode = 'hidden';
        tr.oncuechange = function () {
          if (gen !== self.gen || !self.onSub || tr.mode === 'disabled') return;
          var c = tr.activeCues, txt = '', d = 0; if (c && c.length) { txt = [].slice.call(c).map(function (x) { return x.text; }).join('\n'); d = (c[0].endTime - vid.currentTime) * 1000; }
          self.onSub(txt, d);
        };
      })(vid.textTracks[q]);
    } catch (e) {}
  },
  setVariant: function (url) {
    var h = this.h, master = this.master, ms = this.ms, ot = this.onTime;
    this.play(url || master, h, { startMs: ms, exact: true, master: master, variant: url || '', onTime: ot });
  }
};
/* pictures (posters, covers, logos). Providers give addresses like "//host/x.jpg" or "/images/x.jpg" (on the TV those resolve
 * against the app package, not the server), and some image hosts cannot be reached over https from an older TV (certificate or
 * cipher) while other apps show them over http. Each picture tries: its address (on TMDB a smaller size), the same over http,
 * the address as the provider gave it; then the first letter stays. Diag.img counts what happened. */
function imgFix(u) {
  u = String(u || '').replace(/^\s+|\s+$/g, ''); if (!u || /^data:image\//i.test(u)) return u;
  if (/^https?:\/\//i.test(u)) return u;
  if (u.indexOf('//') === 0) return 'http:' + u;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?\//i.test(u)) return 'http://' + u;          // "host/path" without a scheme
  var m = String(S.portal && (S.portal.root || S.portal.base) || S.acc && S.acc.portal || '').match(/^(https?:\/\/[^\/]+)/);
  return m ? m[1] + (u.charAt(0) === '/' ? '' : '/') + u : '';
}
function tmdbSize(u, w) { return w && /^https?:\/\/(image\.tmdb\.org|media\.themoviedb\.org)\//i.test(u) ? u.replace(/\/t\/p\/(?:original|w\d{3,4}(?:_and_h\d+_[a-z0-9]+)?)\//i, '/t/p/' + w + '/') : u; }
function imgRelay(u) { var rel = relayOf(S.acc || {}); return rel && /^https?:/i.test(u) && u.indexOf(rel + '/') !== 0 ? rel + '/?u=' + encodeURIComponent(u) + '&h=' + encodeURIComponent('{}') : ''; }
/* the image cache (wsrv.nl, a free public cache & resize service): it fetches the picture from the picture server, makes it
 * small and keeps it worldwide. Used when a picture server is slow or does not answer the TV (Prefs.imgProxy). It only ever gets
 * a picture's address, and never: one on the account's own server (that address stays private), one with a login, key, MAC or
 * the account's user name or password in it, or one on the home network. */
var IMG_PROXY = 'https://wsrv.nl/?url=';
function hostName(u) { var m = String(u || '').match(/^(?:[a-z]+:)?\/\/(?:[^@\/?#]*@)?([^\/?#:]+)/i); return m ? m[1].toLowerCase() : ''; }
function imPx(u) { return hostName(u) === hostName(IMG_PROXY); }
function ownHost(h) {                                                               // the account's own server
  var P = S.portal || {}; return [S.acc && S.acc.portal, P.base, P.root, P.srv].some(function (x) { return x && hostName(/^[a-z]+:\/\//i.test(x) ? x : 'http://' + x) === h; });
}
function imgProxy(u, w) {
  if (!Prefs.imgProxy || !/^https?:\/\//i.test(u) || imPx(u)) return '';
  var h = hostName(u), acc = S.acc || {}, low = u.toLowerCase(), i, v, ks = ['user', 'pass', 'mac', 'sn', 'dev1', 'dev2', 'login', 'password', 'token'];
  if (!h || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[)|\.local$/.test(h) || /@/.test(u.split(/[?#]/)[0])) return '';
  if (ownHost(h)) return '';
  if (/[?&;](username|password|user|pass|passwd|pwd|token|key|mac|auth|sn|serial|login|sig|signature)=/i.test(u)) return '';
  for (i = 0; i < ks.length; i++) { v = String(acc[ks[i]] || '').toLowerCase(); if (v.length >= 4 && (low.indexOf(v) >= 0 || low.indexOf(encodeURIComponent(v).toLowerCase()) >= 0)) return ''; }
  return IMG_PROXY + encodeURIComponent(u) + '&w=' + (String(w || '').replace(/\D/g, '') || '780') + '&q=80&maxage=30d';
}
/* ---- which picture servers answer this TV (by server name, http and https together) ----
 * One that let 2 pictures hang without ever answering is "dead": it is not asked again for tiles, in this run and in the next 7
 * days (the image cache: 3 hangs, 1 day). One that has answered before is given up, for this run, after 4 hangs in a row. In the
 * background T.Posters.probe asks it for one picture with a long limit; if that arrives the server is used again, over the
 * scheme that worked and with the time it needs. 8 refusals in a row rest it for a minute. One that is late for more than about
 * a quarter of its pictures is "shaky" (remembered 2 days): posters found by name go first, its own address after them. */
var IMD = {}, IMS = (function () { var a = Store.get('imgSlow', {}) || {}, o = {}, k; for (k in a) if (a.hasOwnProperty(k)) o[/^https?:/i.test(k) ? hostName(k) : k] = a[k]; return o; })(), IMV = Store.get('imgVia', {}) || {}, IML = Store.get('imgLate', {}) || {};
function imD(h) { return IMD[h] || (IMD[h] = { ok: 0, slow: 0, row: 0, cut: 0, err: 0, at: 0, wait: IMV[h] ? IMV[h][1] : 0 }); }
function imDead(u) {
  var h = hostName(u), d = IMD[h], px = imPx(u), a;
  if (d) { if (d.row >= (d.ok ? 4 : px ? 3 : 2)) return true; if (d.ok) return false; if (d.err >= 8 && Date.now() - d.at < 60000) return true; }
  a = IMS[h] ? Date.now() - IMS[h] : -1; return a >= 0 && a < (px ? 1 : 7) * 864e5;
}
function imShaky(u) {
  var h = hostName(u), d = IMD[h], a; if (d && d.slow + d.cut >= 2) return (d.slow + d.cut) * 3 > d.ok;
  a = IML[h] ? Date.now() - IML[h] : -1; return a >= 0 && a < 2 * 864e5 && !(d && d.ok >= 6);
}
function imNote(m, name, h, on) {                                                   // remember a server for the next start / forget it
  if (!m[h] && !on || m[h] && on && Date.now() - m[h] < 60000) return;
  if (on) m[h] = Date.now(); else delete m[h];
  var ks = Object.keys(m); if (ks.length > 40) { ks.sort(function (a, b) { return m[a] - m[b]; }); delete m[ks[0]]; }
  Store.set(name, m);
}
function imKeep(h, on) { imNote(IMS, 'imgSlow', h, on); }
function imLate(u) { if (!imPx(u)) imNote(IML, 'imgLate', hostName(u), imShaky(u)); }
function imRevive(h, scheme, ms) {                                                  // the background check got a picture after all
  var d = imD(h); d.ok = 1; d.slow = d.row = d.cut = d.err = 0; d.wait = Math.max(6000, Math.min(45000, Math.round(ms * 2)));
  imKeep(h, false); IMV[h] = [scheme, d.wait]; Store.set('imgVia', IMV); if (T.onImgAlive) try { T.onImgAlive(h); } catch (e) {}
}
/* it: the title behind the picture ({ kind, name, year, oname, imdb, tmdb, big, late, hold }). Then, when no address of the
 * provider works, or there is none, or its server is known not to answer, the poster is looked up by the title's name
 * (posters.js). late: addresses to try after that; hold: the title's details are asked next, so the slow image cache waits */
function imgTag(u, w, more, it) {
  var by = !!(it && it.name && (it.kind === 'movie' || it.kind === 'series') && T.Posters && T.Posters.on()), o = imgFix(u), list = [], late = [], i, x, a, m, r, px, h, via;
  function add(l, v) { if (v && list.indexOf(v) < 0 && late.indexOf(v) < 0) l.push(v); }
  function dead(v) { if (!imDead(v)) return false; imSt(imHost(v)).skip++; if (!imPx(v) && T.Posters) T.Posters.probe(hostName(v), v); return true; }
  if (/^data:/i.test(o)) add(list, o);
  else if (o) {
    a = tmdbSize(o, w); px = imgProxy(o, w); r = imgRelay(o);
    if (r && S.portal && S.portal.via === 'relay') add(list, r);                      // through the account's relay
    if (!dead(a)) {
      m = a.match(/^http:\/\/([^\/:?#]+)(?::80)?([\/?#].*)?$/i); via = IMV[hostName(a)];
      x = /^https:/i.test(a) ? 'http:' + a.slice(6) : m ? 'https://' + m[1] + (m[2] || '') : '';   // a server that moved to https (only without another port)
      if (via && x && a.toLowerCase().indexOf(via[0] + ':') !== 0) { add(list, x); add(list, a); } else { add(list, a); add(list, x); }
      add(list, o);
    }
    add(list, r);
  }
  for (i = 0; more && i < more.length; i++) { x = imgFix(more[i]); if (x && !imDead(x)) add(list, x); }   // e.g. the poster from the title's details
  for (i = 0; it && it.late && i < it.late.length; i++) { x = imgFix(it.late[i]); if (x && !imDead(x)) add(late, x); }
  if (px && !(by && it.hold) && !imDead(px)) { add(late, px); add(late, 'http:' + px.slice(6)); }   // the image cache; without https for a TV that cannot check its certificate
  if (!by) { list = list.concat(late); late = []; if (!list.length) return ''; } else if (list.length && imShaky(list[0])) { late = list.concat(late); list = []; }
  function at(n, l) { return l.length ? ' ' + n + '="' + esc(l.map(function (y) { return y.replace(/\|/g, '%7C'); }).join('|')) + '"' : ''; }
  return '<img decoding="async"' + (list.length ? ' data-src="' + esc(list.shift()) + '"' : '') + at('data-alt', list) + at('data-late', late) +
    (by ? ' data-t="' + esc(JSON.stringify({ kind: it.kind, name: it.name, year: it.year || '', oname: it.oname || '', imdb: it.imdb || '', tmdb: it.tmdb || '', big: it.big || 0, y1: it.y1, o1: it.o1 })) + '"' : '') + ' onload="__im(this,1)" onerror="__im(this)">';
}
/* The picture loader. A picture gets its address only when a slot is free: at most 3 at a time per server (6 for one that has
 * proved quick) and 6 in all, in the order they were put on screen. An address gets 6 s, 10 s on a server that has answered
 * before, 20 s through the image cache; then it is dropped (its request is cancelled, so a server that never answers cannot hold
 * every slot) and the next one is tried: the provider's addresses, then the poster found by the title's name, then the image
 * cache. A movie or series whose picture is not there after 2.5 s is looked up by name meanwhile; if it is found, that poster
 * takes over. Diag.img.hosts keeps the count per server. */
var IMQ = [], IMN = 0, IM_ALL = 6, IM_RACE = 2500;
function imMax(st) { return st.ok > 3 && st.ms / st.ok < 900 ? 6 : 3; }
function imWait(u, st) { var d = IMD[hostName(u)], v = IMV[hostName(u)]; return imPx(u) ? 20000 : d && d.wait || v && v[1] || (st.ok ? 10000 : 6000); }
function imHost(u) { var m = String(u || '').match(/^(https?:\/\/[^\/?#]+)/i); return m ? m[1].toLowerCase() : '?'; }
function imSt(h) { var H = Diag.img.hosts; return H[h] || (H[h] = { n: 0, run: 0, ok: 0, slow: 0, err: 0, skip: 0, ms: 0, pause: 0 }); }
function imList(im, n) { var v = im.getAttribute(n); return v ? v.split('|') : []; }
function imPut(im, n, l) { if (l.length) im.setAttribute(n, l.join('|')); else im.removeAttribute(n); }
function imQueue(im) {
  if (im.__q || !(im.getAttribute('data-src') || im.getAttribute('data-t'))) return; im.__q = 1; IMQ.push(im);
  if (im.getAttribute('data-src') && im.getAttribute('data-t')) im.__rt = setTimeout(function () { if (im.getAttribute('data-t') && !im.__done) imByName(im); }, IM_RACE);
}
function imKick() {
  var now = Date.now(), i = 0, wake = 0, im, u, st;
  while (i < IMQ.length) {
    im = IMQ[i]; u = im.getAttribute('data-src');
    if (!im.isConnected || !u && !im.getAttribute('data-t')) { IMQ.splice(i, 1); im.__q = 0; continue; }   // gone from the screen
    if (!u) { IMQ.splice(i, 1); im.__idle = 1; imByName(im); continue; }              // no address (left): the title's name
    st = imSt(imHost(u));
    if (imDead(u)) { IMQ.splice(i, 1); st.skip++; imNext(im); continue; }             // does not answer: next address at once
    if (IMN >= IM_ALL || st.run >= imMax(st) || st.pause > now) { if (st.pause > now) wake = wake ? Math.min(wake, st.pause) : st.pause; i++; continue; }
    IMQ.splice(i, 1); imStart(im, u, st);
  }
  clearTimeout(imKick.t); if (wake) imKick.t = setTimeout(imKick, wake - now + 20);
}
function imFront(im) { im.__q = 1; im.__idle = 0; if (IMQ.indexOf(im) < 0) IMQ.unshift(im); setTimeout(imKick, 0); }
function imStart(im, u, st) {
  im.removeAttribute('data-src'); im.__on = { st: st, t0: Date.now(), h: hostName(u), u: u, px: imPx(u) }; st.n++; st.run++; IMN++;
  im.__tm = setTimeout(function () {
    var o = imEnd(im), d; if (!o) return;
    o.st.slow++; o.st.pause = Date.now() + 1500; Diag.img.slow++; d = imD(o.h); d.slow++; d.row++; imLate(o.u);
    if (imDead(o.u)) { if (!d.ok) imKeep(o.h, true); if (!o.px && T.Posters) T.Posters.probe(o.h, o.u); }
    im.removeAttribute('src'); imNext(im, o.h);                                      // cancels the request that hangs
  }, imWait(u, st));
  im.setAttribute('src', u);
}
function imEnd(im) { var o = im.__on; if (!o) return null; im.__on = null; clearTimeout(im.__tm); o.st.run--; IMN--; setTimeout(imKick, 0); return o; }
window.__im = function (im, ok) {
  var o = imEnd(im), d, I = Diag.img; if (!o) return;                                 // an answer for an address already given up
  d = imD(o.h);
  if (ok) {
    im.__done = 1; clearTimeout(im.__rt); o.st.ok++; o.st.ms += Date.now() - o.t0; d.ok++; d.row = d.err = 0; if (d.ok === 1) imKeep(o.h, false); if (IML[o.h]) imLate(o.u);
    if (im.__by && im.__by.indexOf(o.u) >= 0) I.name++; else if (im.__f) I.alt++; else I.ok++;
    return;
  }
  o.st.err++; d.err++; d.at = Date.now(); imNext(im);
};
/* hung: a server that just let this picture hang - its other addresses (http instead of https ...) would only hang as well */
function imNext(im, hung) {
  var alt = imList(im, 'data-alt'), next = '';
  if (!im.__f) im.__f = imHost(im.getAttribute('src') || im.getAttribute('data-src') || hung && 'http://' + hung || '');
  while (alt.length && !next) { next = alt.shift(); if (hung && hostName(next) === hung) next = ''; }
  imPut(im, 'data-alt', alt); im.removeAttribute('data-src');
  if (next) im.setAttribute('data-src', next);
  if (next || im.getAttribute('data-t')) imFront(im); else if (im.__find) im.__idle = 1; else imFail(im);   // __find: the lookup by name is still going on
}
function imFail(im) {
  var I = Diag.img, box = im.parentNode; im.__q = 0; im.__done = 1; clearTimeout(im.__rt);
  if (im.__f) { I.bad++; I.last = im.__f; }
  if (box) box.removeChild(im);
  if (T.onImgDead) try { T.onImgDead(box); } catch (e) {}                            // the library asks the title's details for another picture
}
/* the poster by the title's name: asked when no address is left (__idle), or when the provider's picture is late. Found: it takes
 * over, the provider's addresses come after it. Not found: the provider's picture keeps its time, then the image cache. */
function imByName(im) {
  var it = null; try { it = JSON.parse(im.getAttribute('data-t')); } catch (e) {}
  im.removeAttribute('data-t'); im.__find = 1; clearTimeout(im.__rt);
  function go(r) {
    var late = imList(im, 'data-late'), alt = imList(im, 'data-alt'), u = im.getAttribute('data-src'), o, d;
    im.__find = 0; if (im.__done || !im.isConnected) return;
    im.removeAttribute('data-late');
    if (!r) {
      imPut(im, 'data-alt', alt = alt.concat(late)); if (!im.__idle) return;
      if (alt.length) { im.setAttribute('data-src', alt.shift()); imPut(im, 'data-alt', alt); imFront(im); } else imFail(im);
      return;
    }
    o = imEnd(im); if (o) {                                                           // the provider's request is still open: given up
      if (Date.now() - o.t0 >= 2000) { o.st.slow++; Diag.img.slow++; d = imD(o.h); d.cut++; imLate(o.u); }
      im.removeAttribute('src'); u = o.u;
    }
    im.__by = r.u; im.setAttribute('data-src', r.u[0]); imPut(im, 'data-alt', r.u.slice(1).concat(u ? [u] : [], alt, late)); imFront(im);
  }
  if (!it || !T.Posters) go(null); else T.Posters.find(it, function () { return im.isConnected && !im.__done; }).then(go, function () { go(null); });
}
if (window.MutationObserver) new MutationObserver(function (ms) {           // pictures put on screen anywhere join the queue
  var i, j, n, l;
  for (i = 0; i < ms.length; i++) for (j = 0; j < ms[i].addedNodes.length; j++) {
    n = ms[i].addedNodes[j]; if (n.nodeType !== 1) continue;
    if (n.tagName === 'IMG') imQueue(n); else if (n.querySelectorAll) { l = n.querySelectorAll('img[data-src],img[data-t]'); for (var k = 0; k < l.length; k++) imQueue(l[k]); }
  }
  imKick();
}).observe(document.documentElement, { childList: true, subtree: true });
function stageMsg(kind, text) {
  if (!kind) { stageMsgEl.innerHTML = ''; stageMsgEl.className = ''; return; }
  stageMsgEl.className = kind;
  stageMsgEl.innerHTML = (kind === 'load' ? '<div class="sp"></div>' : '') + '<div>' + esc(text).replace(/\n/g, '<br>') + '</div>';
}

/* ======================================================================
 * state
 * ==================================================================== */
var S = {
  screen: '', accounts: Store.get('accounts', []), last: Store.get('lastAcc', ''),
  acc: null, portal: null, channels: [], genres: [], cats: [], catIdx: 0, list: [], chIdx: 0, query: '', zone: 'chan',
  favs: {}, playing: null, epg: {}, epgOrd: [], loadTok: 0, numBuf: '', linkCache: {}
};
function saveAccounts() { Store.set('accounts', S.accounts); }

var SCREENS = ['accounts', 'form', 'loading', 'browse', 'full', 'hub', 'rows', 'lib', 'detail', 'settings', 'vod', 'qr'];
var FULLSCR = { full: 1, vod: 1 }, VIDSCR = { browse: 1, full: 1, vod: 1 };
function flushRun() { if (saveRun.n) { clearTimeout(saveRun.t); Store.set('run', { t: Date.now(), screen: saveRun.n }); saveRun.n = null; } }
function saveRun(name) { saveRun.n = name; clearTimeout(saveRun.t); saveRun.t = setTimeout(flushRun, 500); }
function go(name) {
  if (name !== 'detail' && T && T.Scenes) T.Scenes.stop(true);                            // the moving background belongs to the title's page only
  S.screen = name; saveRun(name);
  SCREENS.forEach(function (n) { var e = $('#s-' + n); if (e) e.classList.toggle('on', n === name); });
  var vis = !!VIDSCR[name];
  document.body.classList.toggle('vid', vis); document.body.classList.toggle('e2', name === 'browse'); document.body.setAttribute('data-s', name);
  if (T && T.Skin) T.Skin.screen(name);
  stage.style.display = vis ? 'block' : 'none';
  var r = FULLSCR[name] ? FULL : PREV;
  stage.className = FULLSCR[name] ? 'full' : '';
  stage.style.left = r.x + 'px'; stage.style.top = r.y + 'px'; stage.style.width = r.w + 'px'; stage.style.height = r.h + 'px';
  Player.setRect(r);
}
function toast(msg, ms) {
  var e = $('#toast'); e.textContent = msg; e.style.display = 'block'; e.style.bottom = S.screen === 'full' ? '340px' : ''; clearTimeout(toast.t);
  toast.t = setTimeout(function () { e.style.display = 'none'; }, ms || 2600);
}

/* ======================================================================
 * generic spatial navigation for static screens
 * ==================================================================== */
var Nav = {
  cur: null, root: null,
  list: function () { return [].slice.call(this.root.querySelectorAll('.f')); },
  set: function (e) { if (this.cur) this.cur.classList.remove('focus'); this.cur = e || null; if (e) e.classList.add('focus'); if (this.on) this.on(e); },   // on: js/skins.js
  init: function (root, pref) { this.root = root; var l = this.list(); this.set((pref && root.querySelector(pref)) || l[0]); },
  move: function (dir) {
    var c = this.cur; if (!c) { this.init(this.root); return; }
    var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bs = 1e9;
    this.list().forEach(function (e) {
      if (e === c) return;
      var q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, p, s;
      if (dir === 'left') { if (dx > -4) return; p = -dx; s = Math.abs(dy); }
      else if (dir === 'right') { if (dx < 4) return; p = dx; s = Math.abs(dy); }
      else if (dir === 'up') { if (dy > -4) return; p = -dy; s = Math.abs(dx); }
      else { if (dy < 4) return; p = dy; s = Math.abs(dx); }
      var score = p + s * 2.4; if (score < bs) { bs = score; best = e; }
    });
    if (best) this.set(best);
  }
};

/* ======================================================================
 * ACCOUNTS screen
 * ==================================================================== */
function hue(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360; return h; }
function maskMac(m) { return m.length >= 17 ? m.substr(0, 8) + ':••:••:' + m.substr(15, 2) : m; }
function shortHost(p) { return String(p).replace(/^https?:\/\//i, '').replace(/\/+$/, ''); }
function hintBar(items) {
  return '<div class="hint">' + items.map(function (i) { return '<span><b class="k ' + (i[0] || '') + '">' + (T && T.Skin && T.Skin.on() ? T.Skin.key(i[1]) : i[1]) + '</b>' + esc(i[2]) + '</span>'; }).join('') + '</div>';
}
function renderAccounts(prefId) {
  applyLang();
  var s = $('#s-accounts'), h = '';
  h += '<div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div>';
  h += '<div class="lang f" data-act="lang">' + em('🌐 ') + esc(t('lang')) + '</div><div class="lang set f" data-act="settings">' + em('⚙ ') + esc(t('relaySet')) + '</div><div class="lang qr f" data-act="qr">' + em('📱 ') + esc(t('qrAdd')) + '</div>';
  h += '<h1>' + esc(t('accounts')) + '</h1><div class="sub">' + esc(t('pick')) + '</div><div class="cards">';
  var def = Store.get('defAcc', '');
  S.accounts.forEach(function (a) {
    var hu = hue(a.name + (a.mac || a.user || a.portal || '')), st = accStatus(a);
    h += '<div class="card f" data-act="open" data-id="' + esc(a.id) + '">' +
      '<div class="art" style="background:linear-gradient(135deg,hsl(' + hu + ',72%,46%),hsl(' + ((hu + 55) % 360) + ',70%,28%))">' +
      '<span class="tag">' + typeName(a) + (a.id === def ? ' ★' : '') + '</span>' + (a.id === S.last ? '<span class="last">' + esc(t('last')) + '</span>' : '') + '<div class="ini">' + esc(a.name.charAt(0)) + '</div>' +
      '<span class="st ' + st.c + '">' + esc(st.x) + '</span></div>' +
      '<div class="info"><div class="nm">' + esc(a.name) + '</div><div class="hs">' + esc(a.type === 'm3u' && a.src === 'file' ? '📂 ' + (a.fileName || 'M3U') : shortHost(a.portal)) + '</div><div class="mc">' +
      esc(a.type === 'xtream' ? a.user : a.type === 'm3u' ? (a.epgUrl ? 'EPG ✓' : '') : maskMac(a.mac)) + '</div></div></div>';
  });
  h += '<div class="card add f" data-act="add"><div class="plus">+</div><div class="tx">' + esc(t('addAccount')) + '</div></div>';
  if (!S.accounts.length && T && T.Files && T.Files.canSave()) h += '<div class="card add f" data-act="restore"><div class="plus">↺</div><div class="tx">' + esc(t('bkImport')) + '</div></div>';   // a new install (Android, PC): bring everything from the old one
  h += '</div>';
  h += hintBar([['', 'OK', t('open')], ['y', '●', t('menuK')], ['', '⟲', t('exit')]]);
  s.innerHTML = h;
  var first = prefId || def || S.last;
  Nav.init(s, first && $('[data-id="' + first + '"]', s) ? '[data-id="' + first + '"]' : (S.accounts.length ? '.card' : '.card.add'));
}
function typeName(a) { return a.type === 'xtream' ? 'Xtream' : a.type === 'm3u' ? 'M3U' : 'Stalker'; }
function ago(ts) {
  var m = Math.round((Date.now() - ts) / 60000);
  return m < 1 ? t('agoNow') : m < 60 ? t('agoM').replace('%1', m) : m < 2880 ? t('agoH').replace('%1', Math.round(m / 60)) : t('agoD').replace('%1', Math.round(m / 1440));
}
function accStatus(a) {
  var m = AccMeta.get(a.id);
  if (m.err && (!m.ok || m.err > m.ok)) return { c: 'bad', x: '✗ ' + ago(m.err) };
  if (m.ok || m.ref) return { c: 'ok', x: '✓ ' + ago(Math.max(m.ok || 0, m.ref || 0)) + (m.n ? '  ·  ' + m.n + ' ' + t('chs') : '') };
  return { c: '', x: t('stNew') };
}

/* ---- account options (Yellow on an account): open, test, refresh the list, edit, default, delete ---- */
function showAccMenu(acc, pref) {
  F = { mode: 'acc', acc: acc, confirmDel: false }; go('form'); applyLang();
  var s = $('#s-form'), st = accStatus(acc), m = AccMeta.get(acc.id), def = Store.get('defAcc', '') === acc.id;
  var h = '<div class="panel"><h2>' + esc(acc.name) + ' <span class="amtype">' + typeName(acc) + '</span></h2><div class="note amst ' + st.c + '">' + esc(st.x) + (m.err && st.c === 'bad' && m.why ? '  —  ' + esc(m.why) : '') + '</div><div class="btns col">';
  h += '<div class="btn pri f" data-act="am-open">' + esc(t('amOpen')) + '</div><div class="btn f" data-act="am-test">' + esc(t('amTest')) + '</div>' +
    '<div class="btn f" data-act="am-refresh">' + esc(t('amRefresh')) + '</div><div class="btn f" data-act="am-edit">' + esc(t('amEdit')) + '</div>' +
    '<div class="btn f" data-act="am-def">' + esc(def ? t('amUndef') : t('amDef')) + '</div><div class="btn dan f" data-act="am-del">' + esc(t('amDel')) + '</div></div>' +
    '<div class="note">' + esc(t('amNote')) + '</div><div class="status" id="fstatus"></div></div>';
  s.innerHTML = h; Nav.init(s, pref ? '[data-act="' + pref + '"]' : '[data-act="am-open"]');
}
function deleteAccount(acc) {
  S.accounts = S.accounts.filter(function (a) { return a.id !== acc.id; }); saveAccounts(); Store.set('fav_' + acc.id, null); LiveCache.drop(acc); AccMeta.drop(acc.id);
  if (acc.type === 'm3u') { IDB.del('m3ufile:' + acc.id); IDB.del(LiveCache.key(acc).replace(/^live:/, 'm3uv:')); }
  if (Store.get('defAcc', '') === acc.id) Store.set('defAcc', '');
}
function testAccount(acc) {
  var ta = {}, k; for (k in acc) ta[k] = acc[k]; ta._tmp = true;
  var p = makeClient(ta), t0 = Date.now();
  return p.connect().then(function () { return p.accountInfo(); }).then(function (info) {
    var msg = t('okConn') + (acc.type === 'm3u' ? '' : ' (' + t(p.via === 'relay' ? 'viaRelay' : 'viaDirect') + ')') + ' · ' + (Date.now() - t0) + ' ms';
    if (acc.type === 'm3u' && p.stats) msg += '  ·  ' + p.stats() + (T.M3U.isXtreamLink(acc.portal) ? '\n' + t('m3uIsXt') : '');
    if (info && (info.end_date || info.exp)) msg += '  ·  ' + t('expires') + ': ' + (info.unlimited ? t('unlimited') : info.end_date || '');
    if (acc.id && !acc._new) AccMeta.set(acc.id, { ok: Date.now(), err: 0, why: '' });
    return msg;
  }, function (e) { if (acc.id && !acc._new) AccMeta.set(acc.id, { err: Date.now(), why: errText(e) }); throw e; });
}
/* the list again from the server, without opening the account */
function refreshAccount(acc) {
  var p = makeClient(acc);
  return p.connect().then(function () { return fetchLive(p); }).then(function (d) {
    LiveCache.put(acc, d); Store.set('liveChk_' + acc.id, Date.now()); AccMeta.set(acc.id, { ok: Date.now(), ref: Date.now(), n: d.channels.length, err: 0, why: '' });
    return d.channels.length;
  }, function (e) { AccMeta.set(acc.id, { err: Date.now(), why: errText(e) }); throw e; });
}
function accMenuAct(act) {
  var acc = F.acc;
  if (act === 'cancel') { showAccounts(acc.id); return; }
  if (act === 'am-open') { openAccount(acc); return; }
  if (act === 'am-edit') { showForm(acc); return; }
  if (act === 'am-def') { Store.set('defAcc', Store.get('defAcc', '') === acc.id ? '' : acc.id); showAccMenu(acc, 'am-def'); return; }
  if (act === 'am-del') {
    if (!F.confirmDel) { F.confirmDel = true; Nav.cur.textContent = t('amDelSure'); return; }
    deleteAccount(acc); showAccounts(); toast(t('deleted')); return;
  }
  if (act === 'am-test') {
    formStatus('', t('testing'));
    testAccount(acc).then(function (m) { if (S.screen === 'form' && F && F.acc === acc) { formStatus('ok', '✓ ' + m); var e = $('.amst'); if (e) { var st = accStatus(acc); e.className = 'note amst ' + st.c; e.textContent = st.x; } } },
      function (e) { if (S.screen === 'form' && F && F.acc === acc) formStatus('bad', '✗ ' + errText(e)); });
    return;
  }
  if (act === 'am-refresh') {
    formStatus('', t('refreshing'));
    refreshAccount(acc).then(function (n) { if (S.screen === 'form' && F && F.acc === acc) { formStatus('ok', '✓ ' + t('refreshed') + ' · ' + n + ' ' + t('chs')); showAccMenuStatus(acc); } },
      function (e) { if (S.screen === 'form' && F && F.acc === acc) formStatus('bad', '✗ ' + errText(e)); });
  }
}
function showAccMenuStatus(acc) { var e = $('.amst'); if (e) { var st = accStatus(acc); e.className = 'note amst ' + st.c; e.textContent = st.x; } }
function showAccounts(prefId) { go('accounts'); renderAccounts(prefId); }

/* ======================================================================
 * FORM screen
 * ==================================================================== */
var F = null;
function fmtMac(v) { var h = String(v).replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 12); return h.replace(/(.{2})(?=.)/g, '$1:'); }
function readForm() {
  if (!F) return;
  ['name', 'portal', 'mac', 'sn', 'dev1', 'dev2', 'relay', 'xmltv', 'user', 'pass', 'epgUrl'].forEach(function (k) { var i = $('#in-' + k); if (i) F.vals[k] = i.value; });
}
function showForm(acc) {
  var a = acc || {};
  F = { acc: acc || null, type: a.type === 'xtream' || a.type === 'm3u' ? a.type : 'stalker', adv: !!(a.sn || a.dev1 || a.dev2 || a.relay || a.fmt === 'm3u8' || a.epgUrl), confirmDel: false, file: null,
    vals: { name: a.name || '', portal: a.src === 'file' ? '' : (a.portal || ''), mac: a.mac || '00:1A:79:', sn: a.sn || '', dev1: a.dev1 || '', dev2: a.dev2 || '', relay: a.relay || '', user: a.user || '', pass: a.pass || '',
      fmt: a.fmt === 'm3u8' ? 'm3u8' : 'ts', epgUrl: a.epgUrl || '', src: a.src === 'file' ? 'file' : 'url', fileName: a.fileName || '' } };
  go('form'); renderForm();
}
function fld(id, label, w, ph) {
  return '<div class="fld' + (w ? ' w' : '') + '"><label>' + esc(label) + '</label><div class="inp f" data-act="input" data-in="' + id + '"><input id="in-' + id + '" type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(ph || '') + '" value="' + esc(F.vals[id]) + '"></div></div>';
}
function renderForm(prefSel) {
  applyLang();
  var s = $('#s-form'), xt = F.type === 'xtream', mu = F.type === 'm3u', h = '<div class="panel"><h2>' + esc(F.acc ? t('editAccount') : t('newAccount')) + '</h2>';
  function chip(v, label) { return '<div class="tchip f' + (F.type === v ? ' on' : '') + '" data-act="type" data-v="' + v + '">' + esc(label) + '</div>'; }
  h += '<div class="types">' + chip('stalker', t('typeStalker')) + chip('xtream', t('typeXtream')) + chip('m3u', t('typeM3u')) + '</div>';
  h += '<div class="fields">';
  if (xt) h += fld('name', t('name'), false, 'Home IPTV') + fld('portal', t('server'), false, 'http://example.com:8080') + fld('user', t('user'), false) + fld('pass', t('pass'), false);
  else if (mu) {
    h += fld('name', t('name'), false, 'Home IPTV');
    if (F.vals.src === 'file') h += '<div class="fld w"><label>' + esc(t('m3uFileOn')) + '</label><div class="inp f" data-act="pick">📂 ' + esc(F.vals.fileName || 'M3U') + '</div></div>';
    else h += fld('portal', t('m3uUrl'), true, 'http://example.com/playlist.m3u');
    if (T.Files && T.Files.canPick()) h += '<div class="fld w"><div class="inp f" data-act="' + (F.vals.src === 'file' ? 'useurl' : 'pick') + '">' + esc(F.vals.src === 'file' ? '🔗 ' + t('m3uUrl') : t('m3uFile')) + '</div></div>';
  }
  else h += fld('name', t('name'), false, 'Home IPTV') + fld('mac', t('mac'), false, '00:1A:79:XX:XX:XX') + fld('portal', t('portal'), true, 'http://example.com:8080/c/');
  h += '</div><div class="adv f" data-act="adv">' + (F.adv ? '▾ ' : '▸ ') + esc(t('advanced')) + '</div>';
  if (F.adv) {
    if (xt) h += '<div class="fields"><div class="fld"><label>' + esc(t('fmt')) + '</label><div class="inp f fmt" data-act="fmt">' + (F.vals.fmt === 'm3u8' ? 'HLS (m3u8)' : 'MPEG-TS (ts)') + '</div></div></div>';
    else if (mu) h += '<div class="fields">' + fld('epgUrl', t('epgUrl'), true, 'http://example.com/epg.xml.gz') + '</div>';
    else h += '<div class="fields">' + fld('sn', t('sn'), false) + fld('dev1', t('dev1'), false) + fld('dev2', t('dev2'), false) + fld('relay', t('relay'), false, 'http://192.168.1.10:8787') + '</div>';
  }
  h += '<div class="btns"><div class="btn pri f" data-act="save">' + esc(t('save')) + '</div><div class="btn f" data-act="test">' + esc(t('test')) + '</div><div class="btn f" data-act="cancel">' + esc(t('cancel')) + '</div>';
  if (F.acc) h += '<div class="btn dan f" data-act="del">' + esc(F.confirmDel ? t('delSure') : t('del')) + '</div>';
  h += '</div><div class="status" id="fstatus"></div></div>';
  s.innerHTML = h;
  var mi = $('#in-mac'); if (mi) mi.addEventListener('input', function () { mi.value = fmtMac(mi.value); });
  Nav.init(s, prefSel || '[data-in="name"]');
}
function showSettings(back) {
  F = { mode: 'settings', back: typeof back === 'function' ? back : null, vals: { relay: Store.get('relay', ''), xmltv: Store.get('xmltv', '') } }; go('form');
  var s = $('#s-form'); applyLang();
  s.innerHTML = '<div class="panel"><h2>' + esc(t('settings')) + '</h2><div class="fields">' + fld('relay', t('relayGlobal'), true, 'http://192.168.1.10:8787') + fld('xmltv', t('xmltvF'), true, 'http://example.com/epg.xml') + '</div>' +
    '<div class="note">' + esc(t('relayNote')) + '</div><div class="note">' + esc(t('xmltvNote')) + '</div><div class="btns"><div class="btn pri f" data-act="save">' + esc(t('save')) + '</div><div class="btn f" data-act="test">' + esc(t('test')) + '</div><div class="btn f" data-act="cancel">' + esc(t('cancel')) + '</div></div>' +
    (T.Backup ? '<div class="btns"><div class="btn f" data-act="bk-export">💾 ' + esc(T.Files.canSave() ? t('bkExport') : t('bkTv')) + '</div><div class="btn f" data-act="bk-import">♻ ' + esc(t('bkImport')) + '</div></div>' : '') + '<div class="status" id="fstatus"></div></div>';
  Nav.init(s, '[data-in="relay"]');
}
/* a small form of text fields (used for keys / logins of optional services): o = { title, fields: [[id, label, placeholder, value]], note, save(vals), test(vals) -> Promise<text>, back() } */
function showFields(o, prefSel) {
  F = { mode: 'fields', o: o, back: o.back, vals: {} };
  o.fields.forEach(function (f) { F.vals[f[0]] = f[3] == null ? '' : String(f[3]); });
  go('form'); applyLang();
  var s = $('#s-form'), h = '<div class="panel"><h2>' + esc(o.title) + '</h2><div class="fields">';
  o.fields.forEach(function (f) { h += fld(f[0], f[1], true, f[2]); });
  h += '</div>' + (o.note ? '<div class="note">' + esc(o.note) + '</div>' : '') + '<div class="btns"><div class="btn pri f" data-act="save">' + esc(t('save')) + '</div>' +
    (o.test ? '<div class="btn f" data-act="test">' + esc(t('test')) + '</div>' : '') + '<div class="btn f" data-act="cancel">' + esc(t('cancel')) + '</div></div><div class="status" id="fstatus"></div></div>';
  s.innerHTML = h; Nav.init(s, prefSel || '[data-in="' + o.fields[0][0] + '"]');
}
function fieldsAct(act) {
  var o = F.o, vals = {};
  if (act === 'input') { var i = $('#in-' + Nav.cur.getAttribute('data-in')); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } return; }
  if (act === 'cancel') { if (o.back) o.back(); else showAccounts(); return; }
  o.fields.forEach(function (f) { var i = $('#in-' + f[0]); vals[f[0]] = F.vals[f[0]] = i ? String(i.value).replace(/^\s+|\s+$/g, '') : ''; });
  if (act === 'save') {
    var bad = o.save ? o.save(vals) : null; if (typeof bad === 'string') { formStatus('bad', '✗ ' + bad); return; }   // save() may refuse with a reason
    if (o.back) o.back(); else showAccounts(); if (!o.quiet) toast(t('saved')); return;
  }
  if (act === 'test' && o.test) {
    formStatus('', t('testing'));
    o.test(vals).then(function (m) { if (S.screen === 'form' && F && F.o === o) formStatus('ok', '✓ ' + m); },
      function (e) { if (S.screen === 'form' && F && F.o === o) formStatus('bad', '✗ ' + ((e && e.message) || e || t('errNet'))); });
  }
}
function settingsAct(act) {
  if (act === 'bk-export' || act === 'bk-import') { var bk = F.back; T.Backup[act === 'bk-export' ? 'exportFile' : 'importFile'](function () { showSettings(bk); }); return; }
  if (act === 'input') { var i = $('#in-' + (Nav.cur.getAttribute('data-in') || 'relay')); if (i) i.focus(); return; }
  if (act === 'cancel') { if (F.back) F.back(); else showAccounts(); return; }
  readForm(); var v = normRelay(F.vals.relay);
  if (act === 'save') { Store.set('relay', v); var xo = Store.get('xmltv', ''), xn = String(F.vals.xmltv || '').replace(/^\s+|\s+$/g, ''); Store.set('xmltv', xn); if (xo !== xn && T.epgReset) T.epgReset(); if (F.back) F.back(); else showAccounts(); toast(t('saved')); return; }
  if (act === 'test') {
    if (!v) { formStatus('bad', t('relayBad')); return; }
    formStatus('', t('testing'));
    xhr(v + '/ping', {}, 6000).then(function () { if (S.screen === 'form') formStatus('ok', '✓ ' + t('relayOk')); }).catch(function () { if (S.screen === 'form') formStatus('bad', '✗ ' + t('relayBad')); });
  }
}
function validateForm() {
  readForm(); var v = F.vals, errs = null;
  v.mac = fmtMac(v.mac);
  if (F.type === 'm3u') return v.src === 'file' ? (F.file || (F.acc && F.acc.src === 'file') ? null : t('needM3u')) : (/\S/.test(v.portal) ? null : t('needM3u'));
  if (!String(v.portal).trim()) errs = F.type === 'xtream' ? t('needServer') : t('needPortal');
  else if (F.type === 'xtream') { if (!String(v.user).trim() || !String(v.pass).trim()) errs = t('needUser'); }
  else if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(v.mac)) errs = t('badMac');
  return errs;
}
function formStatus(cls, msg) { var e = $('#fstatus'); if (e) { e.className = 'status ' + (cls || ''); e.textContent = msg || ''; } }
function accountFromForm() {
  var v = F.vals;
  var base = { id: F.acc ? F.acc.id : 'a' + Date.now().toString(36), type: F.type, name: String(v.name).trim() || ('IPTV ' + (S.accounts.length + 1)), portal: String(v.portal).trim() };
  if (F.type === 'xtream') { base.user = String(v.user).trim(); base.pass = String(v.pass).trim(); base.fmt = v.fmt === 'm3u8' ? 'm3u8' : 'ts'; base.mac = ''; }
  else if (F.type === 'm3u') {
    base.mac = ''; base.src = v.src === 'file' ? 'file' : 'url'; base.epgUrl = String(v.epgUrl || '').trim();
    if (base.src === 'file') { base.portal = ''; base.fileName = F.file ? F.file.name : (v.fileName || ''); }
  }
  else { base.mac = v.mac; base.sn = String(v.sn).trim(); base.dev1 = String(v.dev1).trim(); base.dev2 = String(v.dev2).trim(); base.relay = String(v.relay).trim(); }
  return base;
}
function errText(e) {
  var c = e && e.code;
  return c === 'auth' ? (e.xt ? t('badAuth') : t('errAuth')) : c === 'parse' ? (e.relayTried ? t('errParseRelay') : t('errParse')) : c === 'empty' ? t('errEmpty') :
    c === 'm3u' ? t('m3uBad') : c === 'm3ufile' ? t('m3uNoFile') : t('errNet');
}
function formAct(act) {
  if (F.mode === 'settings') { settingsAct(act); return; }
  if (F.mode === 'fields') { fieldsAct(act); return; }
  if (F.mode === 'acc') { accMenuAct(act); return; }
  if (F.mode === 'qrbk') { if (T.qrbkAct) T.qrbkAct(act); return; }
  if (act === 'type') { var nv = Nav.cur.getAttribute('data-v'); if (nv !== F.type) { readForm(); F.type = nv; renderForm('[data-act="type"][data-v="' + nv + '"]'); } return; }
  if (act === 'fmt') { F.vals.fmt = F.vals.fmt === 'm3u8' ? 'ts' : 'm3u8'; Nav.cur.textContent = F.vals.fmt === 'm3u8' ? 'HLS (m3u8)' : 'MPEG-TS (ts)'; return; }
  if (act === 'useurl') { readForm(); F.vals.src = 'url'; F.file = null; renderForm('[data-in="portal"]'); return; }
  if (act === 'pick') {                                            // M3U from a file on this device (Android / PC)
    readForm(); var f0 = F;
    T.Files.pick().then(function (f) {
      if (F !== f0 || S.screen !== 'form') return;
      F.file = f; F.vals.src = 'file'; F.vals.fileName = f.name; if (!String(F.vals.name).trim()) F.vals.name = String(f.name).replace(/\.(m3u8?|txt)$/i, '');
      renderForm('[data-act="pick"]'); formStatus('ok', '✓ ' + f.name + ' · ' + Math.round(f.text.length / 1024) + ' KB');
    }, function (e) { if (String(e && e.message) !== 'cancel' && S.screen === 'form') formStatus('bad', '✗ ' + T.Files.why(e)); });
    return;
  }
  if (act === 'input') { var i = $('#in-' + Nav.cur.getAttribute('data-in')); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } return; }
  if (act === 'adv') { readForm(); F.adv = !F.adv; renderForm('[data-act="adv"]'); return; }
  if (act === 'cancel') { showAccounts(F.acc && F.acc.id); return; }
  if (act === 'del') {
    if (!F.confirmDel) { F.confirmDel = true; Nav.cur.textContent = t('delSure'); return; }
    S.accounts = S.accounts.filter(function (a) { return a.id !== F.acc.id; }); saveAccounts(); Store.set('fav_' + F.acc.id, null); LiveCache.drop(F.acc);
    showAccounts(); toast(t('deleted')); return;
  }
  var err = validateForm();
  if (err) { formStatus('bad', err); return; }
  if (act === 'save') {
    var acc = accountFromForm();
    if (F.acc && LiveCache.key(F.acc) !== LiveCache.key(acc)) LiveCache.drop(F.acc);      // other server / MAC / user: the saved list is not this account's any more
    if (acc.type === 'm3u' && F.file) { LiveCache.drop(acc); IDB.del(LiveCache.key(acc).replace(/^live:/, 'm3uv:')); IDB.set('m3ufile:' + acc.id, F.file.text); }   // a newly chosen file replaces the saved list
    if (F.acc) S.accounts = S.accounts.map(function (a) { return a.id === acc.id ? acc : a; }); else S.accounts.push(acc);
    saveAccounts(); showAccounts(acc.id); toast(t('saved')); return;
  }
  if (act === 'test') {
    formStatus('', t('testing'));
    var ta = accountFromForm(); ta._new = !F.acc; if (F.file) ta._text = F.file.text;
    if (ta.type === 'm3u' || !F.acc) {
      testAccount(ta).then(function (m) { if (S.screen === 'form') formStatus('ok', '✓ ' + m); }, function (e) { if (S.screen === 'form') formStatus('bad', '✗ ' + errText(e)); });
      return;
    }
    ta._tmp = true; var p = makeClient(ta);
    p.connect().then(function () { return p.accountInfo(); }).then(function (info) {
      var msg = '✓ ' + t('okConn') + ' (' + t(p.via === 'relay' ? 'viaRelay' : 'viaDirect') + ')';
      var exp = info && (info.end_date || info.expire_billing_date || info.phone); if (exp) msg += '  ·  ' + t('expires') + ': ' + exp;
      if (info && info.status) msg += '  ·  ' + info.status + (info.max ? ' · ' + info.max + ' ' + t('conns') : '');
      if (S.screen === 'form') formStatus('ok', msg);
    }).catch(function (e) { if (S.screen === 'form') formStatus('bad', '✗ ' + errText(e)); });
  }
}

/* ======================================================================
 * LOADING / connect flow
 * ==================================================================== */
function renderLoading(step, errMsg) {
  var s = $('#s-loading');
  s.innerHTML = '<div class="center"><div class="ring' + (errMsg ? ' stop' : '') + '"></div><div class="tt">' + esc(S.acc ? S.acc.name : '') + '</div><div class="st">' + esc(errMsg || step) + '</div>' +
    (errMsg ? '<div class="btns"><div class="btn pri f" data-act="retry">' + esc(t('retry')) + '</div><div class="btn f" data-act="back">' + esc(t('back')) + '</div></div>' : '') + '</div>';
  if (errMsg) Nav.init(s, '[data-act="retry"]');
}
function openAccount(acc, opt) {
  opt = opt || {};
  S.acc = acc; S.last = acc.id; Store.set('lastAcc', acc.id);
  var tok = ++S.loadTok, p = makeClient(acc); S.portal = p;
  S.channels = []; S.genres = []; S.liveLoaded = false; S.livePromise = null; S.epg = {}; S.epgOrd = []; S.playing = null; S.linkCache = {}; S.data = {};
  S.liveForce = !!opt.force; clearTimeout(revalidate.t);
  S.favs = Store.get('fav_' + acc.id, null) || {};
  go('loading'); renderLoading(t('connecting'));
  if (!opt.force) LiveCache.peek(acc); else { LiveCache.pk = ''; LiveCache.pp = null; }   // read the saved list from the TV's storage while we connect
  p.connect().then(function () {
    if (tok !== S.loadTok) return;
    AccMeta.set(acc.id, { ok: Date.now(), err: 0, why: '' });
    if (opt.resume) { S.pendingCh = Store.get('lastCh_' + acc.id, null); enterLive(); }    // "start with the last channel"
    else if (T.openHub) T.openHub(); else enterLive();
  }).catch(function (e) { AccMeta.set(acc.id, { err: Date.now(), why: errText(e) }); if (tok === S.loadTok && S.screen === 'loading') renderLoading('', errText(e)); });
}

/* ---- saved channel lists: one per account in IndexedDB. Shown at once on the next start, then refreshed quietly
 *      in the background (at most every 15 min); the screen only changes if the server's list really changed.
 *      Only the list is saved (names, numbers, logos, categories) - never stream data, never passwords. ---- */
/* per-account status for the accounts screen: last good connection, last failure, last list refresh, channel count */
var AccMeta = {
  all: function () { return Store.get('accMeta', {}) || {}; },
  get: function (id) { return this.all()[id] || {}; },
  set: function (id, o) { if (!id) return; var m = this.all(), x = m[id] || {}, k; for (k in o) x[k] = o[k]; m[id] = x; Store.set('accMeta', m); },
  drop: function (id) { var m = this.all(); delete m[id]; Store.set('accMeta', m); }
};
var LIVE_FRESH = 15 * 60000, LIVE_MAX_AGE = 7 * 86400000;
function hashStr(x) { var h = 5381, i; x = String(x); for (i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
var LiveCache = {
  pk: '', pp: null,
  key: function (acc) { return 'live:' + acc.id + ':' + hashStr([acc.type || '', acc.portal || '', acc.mac || '', acc.user || ''].join('|') + (acc.src === 'file' ? '|' + (acc.fileName || '') : '')); },
  peek: function (acc) { var k = this.key(acc); if (this.pk !== k || !this.pp) { this.pk = k; this.pp = IDB.get(k); } return this.pp; },
  put: function (acc, d) { var k = this.key(acc); this.pk = k; this.pp = Promise.resolve(d); return IDB.set(k, d); },
  drop: function (acc) { if (!acc) return; var k = this.key(acc); if (this.pk === k) { this.pk = ''; this.pp = null; } IDB.del(k); IDB.del(k.replace(/^live:/, 'epg:')); try { localStorage.removeItem('new_movie_' + acc.id); localStorage.removeItem('new_series_' + acc.id); localStorage.removeItem('liveChk_' + acc.id); } catch (e) {} }
};
function fetchLive(p) {
  return Promise.all([p.genres().catch(function () { return []; }), p.channels()]).then(function (r) {
    var chans = p.normalize(r[1] || []); if (!chans.length) throw mkErr('empty');
    return { v: 1, t: Date.now(), genres: r[0], channels: chans };
  });
}
function loadLive() {
  if (S.liveLoaded) return Promise.resolve();
  if (S.livePromise) return S.livePromise;
  var p = S.portal, acc = S.acc, force = S.liveForce, t0 = Date.now(); S.liveForce = false;
  var saved = force ? Promise.resolve(null) : Promise.race([LiveCache.peek(acc), new Promise(function (r) { setTimeout(function () { r(null); }, 1500); })]);   // a slow storage never holds the list back
  S.livePromise = saved.then(function (c) {
    if (S.acc !== acc) return;
    if (c && c.v === 1 && c.channels && c.channels.length && Date.now() - c.t < LIVE_MAX_AGE) {
      Diag.hit.list++; Diag.list = 'cache'; Diag.listMs = Date.now() - t0;
      S.genres = c.genres || []; S.channels = c.channels; S.liveLoaded = true;
      loadEpgCache(acc);
      if (Date.now() - Store.get('liveChk_' + acc.id, 0) > LIVE_FRESH) { clearTimeout(revalidate.t); revalidate.t = setTimeout(function () { revalidate(acc); }, 3000); }
      return;
    }
    Diag.hit.listMiss++; Diag.list = 'server';
    return fetchLive(p).then(function (d) {
      if (S.acc !== acc) return;
      Diag.listMs = Date.now() - t0;
      S.genres = d.genres; S.channels = d.channels; S.liveLoaded = true; Store.set('liveChk_' + acc.id, Date.now()); AccMeta.set(acc.id, { ref: Date.now(), n: d.channels.length, ok: Date.now() });
      loadEpgCache(acc);
      setTimeout(function () { if (S.acc === acc) LiveCache.put(acc, d); }, 1500);   // saved once the channel has started opening, not in the middle of loading the list
    });
  }).catch(function (e) { S.livePromise = null; throw e; });
  return S.livePromise;
}
function sameLive(d) {
  var a = S.channels, b = d.channels, i, x, y;
  if (a.length !== b.length || S.genres.length !== d.genres.length) return false;
  for (i = 0; i < S.genres.length; i++) if (S.genres[i].id !== d.genres[i].id || S.genres[i].title !== d.genres[i].title) return false;
  for (i = 0; i < a.length; i++) { x = a[i]; y = b[i]; if (x.id !== y.id || x.name !== y.name || x.number !== y.number || x.cmd !== y.cmd || x.logo !== y.logo || x.genre !== y.genre || x.epg !== y.epg) return false; }
  return true;
}
function revalidate(acc) {
  if (S.acc !== acc || !S.portal || revalidate.busy) return;
  revalidate.busy = true; var t0 = Date.now();
  fetchLive(S.portal).then(function (d) {
    revalidate.busy = false; if (S.acc !== acc) return;
    Store.set('liveChk_' + acc.id, Date.now()); AccMeta.set(acc.id, { ref: Date.now(), n: d.channels.length });
    if (sameLive(d)) { Diag.revalid = '✓  ' + (Date.now() - t0) + ' ms'; return; }
    Diag.revalid = '↻  ' + d.channels.length;
    applyFresh(d); setTimeout(function () { if (S.acc === acc) LiveCache.put(acc, d); }, 1500);
  }, function () { revalidate.busy = false; Diag.revalid = '✗'; });
}
/* a newer list arrived while the old one is on screen: swap it in, keeping the category, the focused channel and the playing channel */
function applyFresh(d) {
  var pl = S.playing, i, k;
  if (pl) for (i = 0; i < d.channels.length; i++) if (d.channels[i].id === pl.id) { for (k in d.channels[i]) pl[k] = d.channels[i][k]; d.channels[i] = pl; break; }
  S.genres = d.genres; S.channels = d.channels;
  if (chList && catList && (S.screen === 'browse' || S.screen === 'full')) {
    var cat = S.cats[S.catIdx], catId = cat && cat.id, fc = curCh(), focId = fc && fc.id, ci = 0, fi = 0;
    buildCats(); for (i = 0; i < S.cats.length; i++) if (S.cats[i].id === catId) ci = i;
    S.catIdx = ci; filterList(); for (i = 0; i < S.list.length; i++) if (S.list[i].id === focId) fi = i;
    catList.setItems(S.cats, ci); chList.setItems(S.list, fi); renderNone(); if (S.screen === 'browse') renderNow();
  }
  if (T.liveChanged) T.liveChanged();
}
function enterLive() {
  var tok = ++S.loadTok;
  if (S.liveLoaded) { startBrowse(); return; }
  go('loading'); renderLoading(t('loadingCh'));
  loadLive().then(function () { if (tok === S.loadTok) startBrowse(); }).catch(function (e) { if (S.acc) AccMeta.set(S.acc.id, { err: Date.now(), why: errText(e) }); if (tok === S.loadTok && S.screen === 'loading') renderLoading('', errText(e)); });
}

/* ======================================================================
 * virtualised list
 * ==================================================================== */
/* o (the other looks): foc = how much higher the selected row is, pin = rows kept above it, pick(row, item, distance to the selected row) */
function VList(box, rowH, vh, build, o) {
  this.box = box; this.rowH = rowH; this.vh = vh; this.build = build; this.items = []; this.focus = 0; this.scroll = 0; this.has = false; this.activeFn = null; this.rows = {};
  this.foc = o ? o.foc : 0; this.pin = o ? o.pin : -1; this.pick = o ? o.pick : null;
  box.innerHTML = '';
}
VList.prototype.clear = function () { for (var k in this.rows) this.box.removeChild(this.rows[k]); this.rows = {}; };
VList.prototype.setItems = function (items, focus) { this.clear(); this.items = items; this.focus = Math.max(0, Math.min(focus || 0, items.length - 1)); this.scroll = 0; this.fix(); this.render(); };
VList.prototype.max = function () { return Math.max(0, this.items.length * this.rowH + (this.items.length ? this.foc : 0) - this.vh); };
VList.prototype.fix = function () {
  if (this.pin >= 0) { this.scroll = Math.max(0, Math.min((this.focus - this.pin) * this.rowH, this.max())); return; }
  var top = this.focus * this.rowH, bot = top + this.rowH, max = this.max();
  if (top < this.scroll) this.scroll = top - this.rowH; else if (bot > this.scroll + this.vh) this.scroll = bot - this.vh + this.rowH;
  this.scroll = Math.max(0, Math.min(this.scroll, max));
};
VList.prototype.setFocus = function (i) { this.focus = Math.max(0, Math.min(i, this.items.length - 1)); this.fix(); this.render(); };
VList.prototype.rebuild = function (i) {
  var r = this.rows[i]; if (!r) return; var n = this.build(this.items[i], i); this.box.replaceChild(n, r); this.rows[i] = n; this.render();
};
VList.prototype.render = function () {
  var n = this.items.length, rh = this.rowH, first = Math.max(0, Math.floor(this.scroll / rh) - 2), last = Math.min(n - 1, Math.ceil((this.scroll + this.vh) / rh) + 2), k, i;
  for (k in this.rows) { if (Number(k) < first || Number(k) > last) { this.box.removeChild(this.rows[k]); delete this.rows[k]; } }
  for (i = first; i <= last; i++) {
    var r = this.rows[i];
    if (!r) { r = this.build(this.items[i], i); if (!this.pick) r.style.height = (rh - 6) + 'px'; this.box.appendChild(r); this.rows[i] = r; }
    if (this.pick) {
      var hh = i === this.focus ? rh + this.foc : rh, ds = Math.abs(i - this.focus);
      if (r.__h !== hh) { r.__h = hh; r.style.height = hh + 'px'; }
      if (r.__d !== ds) { r.__d = ds; this.pick(r, this.items[i], ds); }
    }
    var tf = 'translate3d(0,' + (i * rh - this.scroll + (i > this.focus ? this.foc : 0)) + 'px,0)';
    if (r.__t !== tf) { r.__t = tf; r.style.transform = tf; }
    var fc = this.has && i === this.focus; if (r.__f !== fc) { r.__f = fc; r.classList.toggle('focus', fc); }
    if (this.activeFn) { var ac = !!this.activeFn(this.items[i]); if (r.__a !== ac) { r.__a = ac; r.classList.toggle('active', ac); } }
  }
};

/* ======================================================================
 * BROWSE screen
 * ==================================================================== */
var chList, catList;
function isFav(c) { return !!S.favs[c.id]; }
function favCount() { var n = 0; S.channels.forEach(function (c) { if (S.favs[c.id]) n++; }); return n; }
function genreName(c) { for (var i = 0; i < S.genres.length; i++) if (S.genres[i].id === c.genre) return S.genres[i].title; return ''; }
function buildCats() {
  var cnt = {}; S.channels.forEach(function (c) { cnt[c.genre] = (cnt[c.genre] || 0) + 1; });
  S.cats = [{ id: 'all', title: t('all'), count: S.channels.length }, { id: 'fav', title: '★ ' + t('favs'), count: favCount() }];
  S.genres.forEach(function (g) { if (cnt[g.id]) S.cats.push({ id: g.id, title: g.title, count: cnt[g.id] }); });
}
function filterList() {
  var cat = S.cats[S.catIdx], q = S.query.toLowerCase();
  S.list = S.channels.filter(function (c) {
    if (q) return c.name.toLowerCase().indexOf(q) >= 0;
    if (cat.id === 'fav') return isFav(c);
    if (cat.id !== 'all') return c.genre === cat.id;
    return true;
  });
}
function logoHtml(c) {
  return '<span class="in">' + esc(c.name.charAt(0)) + '</span>' + imgTag(c.logo, '');
}
function evHtml(c) {
  var e = epgNow(c), cur = e && e.cur; if (!cur) return '';
  return (cur.start ? '<s>' + fmtTime(cur.start) + '</s>' : '') + '<span>' + esc(cur.name) + '</span>';
}
function pbPct(c) { var e = epgNow(c), cur = e && e.cur; if (!cur || !(cur.stop > cur.start)) return 0; return Math.max(0, Math.min(100, (Date.now() / 1000 - cur.start) / (cur.stop - cur.start) * 100)); }
function chRow(c) {
  var r = el('div', 'row ch');
  r.innerHTML = '<span class="num">' + c.number + '</span><span class="logo">' + logoHtml(c) + '</span><span class="meta"><b>' + esc(c.name) + '</b><em class="ev">' + evHtml(c) + '</em></span>' +
    '<span class="pb"><u style="width:' + pbPct(c).toFixed(0) + '%"></u></span><span class="star">' + (isFav(c) ? '★' : '') + '</span><span class="eq"><u></u><u></u><u></u></span>';
  if (!epgFresh(S.epg[c.id])) rowEpg(c, r);
  return r;
}
/* ---- programme guide cache: a channel's guide stays valid until its current programme ends (2 - 30 min),
 *      "no guide" is asked again after 10 min, at most 700 channels are kept in memory, and the guide of the
 *      channels you looked at is saved so it shows at once on the next start ---- */
var EPG_MAX = 700;
function epgExp(l) {
  var n = Date.now(), s = n / 1000, i, e;
  if (!l || !l.length) return n + 600000;
  for (i = 0; i < l.length; i++) { e = l[i]; if (e.start && e.stop && e.start <= s && s < e.stop) return Math.max(n + 120000, Math.min(e.stop * 1000, n + 1800000)); }
  return n + 300000;
}
function epgFresh(l) { return !!(l && l._x && Date.now() < l._x); }
function epgPut(id, l, quiet) {
  l._x = l._x || epgExp(l);
  if (!S.epg[id]) S.epgOrd.push(id);
  S.epg[id] = l;
  if (S.epgOrd.length > EPG_MAX) {
    var pid = S.playing && S.playing.id, drop = S.epgOrd.splice(0, S.epgOrd.length - EPG_MAX + 150), i;
    for (i = 0; i < drop.length; i++) { if (drop[i] === pid) S.epgOrd.push(pid); else delete S.epg[drop[i]]; }
  }
  if (!quiet) epgSaveSoon();
}
function epgSaveSoon() { if (!epgSaveSoon.t) epgSaveSoon.t = setTimeout(function () { epgSaveSoon.t = 0; epgSave(); }, 8000); }
function epgSave() {
  var acc = S.acc; if (!acc || !S.epgOrd) return;
  var out = {}, n = 0, s = Date.now() / 1000, ids = S.epgOrd, i, j, l, keep;
  for (i = ids.length - 1; i >= 0 && n < 400; i--) {
    l = S.epg[ids[i]]; if (!l || !l.length) continue; keep = [];
    for (j = 0; j < l.length && keep.length < 4; j++) if (l[j].stop > s) keep.push({ name: l[j].name, start: l[j].start, stop: l[j].stop, desc: String(l[j].desc || '').slice(0, 300) });
    if (keep.length) { out[ids[i]] = keep; n++; }
  }
  IDB.set(LiveCache.key(acc).replace(/^live:/, 'epg:'), { t: Date.now(), m: out });
}
function loadEpgCache(acc) {
  IDB.get(LiveCache.key(acc).replace(/^live:/, 'epg:')).then(function (d) {
    if (!d || !d.m || S.acc !== acc) return;
    var s = Date.now() / 1000, k, l, n = 0;
    for (k in d.m) { if (S.epg[k]) continue; l = (d.m[k] || []).filter(function (e) { return e.stop > s; }); if (!l.length) continue; l._t = d.t; epgPut(k, l, true); n++; }
    Diag.epgSaved = n;
    if (n && S.screen === 'browse') { renderNow(); if (chList) { chList.clear(); chList.render(); } }
  });
}
/* lazy per-row EPG: only visible rows, 3 at a time, stale rows skipped */
var epgQ = [], epgBusy = 0, epgInfl = {};
function epgFetch(ch, cb) {
  var have = S.epg[ch.id]; if (epgFresh(have)) { Diag.hit.epg++; cb(have); return; }
  if (epgInfl[ch.id]) { epgInfl[ch.id].push(cb); return; }
  epgInfl[ch.id] = [cb]; Diag.hit.epgMiss++;
  var done = function (l) { l = l || []; l._t = Date.now(); l._x = 0; epgPut(ch.id, l); var cbs = epgInfl[ch.id]; delete epgInfl[ch.id]; for (var i = 0; i < cbs.length; i++) cbs[i](l); };
  try { S.portal.epg(ch).then(function (l) { return (l && l.length) || !T.epgMore ? l : T.epgMore(ch); }).then(done, function () { done([]); }); } catch (e) { done([]); }
}
function rowEpg(c, r) {
  r.__c = c; epgQ.push(r); rowEpg.last = Date.now(); clearTimeout(rowEpg.t); rowEpg.t = setTimeout(pumpEpg, 180);
  if (epgQ.length > 60) epgQ = epgQ.filter(function (x) { return !!x.parentNode; });
}
function pumpEpg() {
  var quiet = Date.now() - (rowEpg.last || 0);
  if (quiet < 250) { clearTimeout(rowEpg.t); rowEpg.t = setTimeout(pumpEpg, 260 - quiet); return; }   // still scrolling: only the rows you stop on are asked for
  while (epgBusy < 3 && epgQ.length) {
    var r = epgQ.shift(); if (!r.parentNode || S.screen !== 'browse') continue;
    (function (r, c) { epgBusy++; epgFetch(c, function () { epgBusy--; var ev = r.parentNode && r.querySelector('.ev'); if (ev) { ev.innerHTML = evHtml(c); var pu = r.querySelector('.pb u'); if (pu) pu.style.width = pbPct(c).toFixed(0) + '%'; } pumpEpg(); }); })(r, r.__c);
  }
}
function catRow(c, i) {
  var r = el('div', 'row ct' + (i === S.catIdx ? ' on' : ''));
  r.innerHTML = '<span class="cname">' + esc(c.title) + '</span><span class="cnt">' + (c.id === 'fav' ? favCount() : c.count) + '</span>'; return r;
}
/* the other looks draw the live screen with their own pieces (same ids, same keys) */
function look() { return T.Skin && T.Skin.on() ? T.Skin.live() : null; }
function startBrowse() {
  S.query = '';
  var s = $('#s-browse'), K = look();
  s.innerHTML = K ? K.html() :
    '<div class="topbar"><div id="clock"></div><div id="datev"></div><div class="chip" id="accChip"></div><div class="brand"><span class="mark"></span><b>Stalker<span>TV</span></b></div></div>' +
    '<div class="lhdr"><span class="cattitle" id="cattitle"></span><span class="chcount" id="chcount"></span></div>' +
    '<div class="colL"><div class="now" id="now"></div></div>' +
    '<div class="colM"><div class="search" id="searchBox"><span class="ic">🔍</span><input id="q" type="text" autocomplete="off" placeholder="' + esc(t('searchPh')) + '"></div><div id="chBox"></div></div>' +
    '<div class="colR"><div id="catBox"></div></div>' +
    '<div class="keys">' +
    '<span><b class="k">OK</b>' + esc(t('play')) + '</span> ' +
    '<span><b class="k r">●</b>' + esc(t('fav')) + '</span> ' +
    '<span><b class="k g">●</b>' + esc(t('search')) + '</span> ' +
    '<span><b class="k y">●</b>' + esc(t('accts')) + '</span> ' +
    '<span><b class="k b">●</b>' + esc(t('reload')) + '</span> ' +
    (isTizenAV() ? '<span><b class="k">▶❚❚</b>' + esc(t('smHint')) + '</span> ' : '') +
    '<span class="kr">▸ ' + esc(t('toCats')) + '</span></div>';
  if (!K) $('#accChip').textContent = S.acc.name;
  go('browse');
  buildCats();
  catList = K ? new VList($('#catBox'), K.rh, K.cv, K.cat, K.co) : new VList($('#catBox'), 78, 810, catRow);
  catList.setItems(S.cats, 0);
  chList = K ? new VList($('#chBox'), K.rh, K.vh, K.row, K.o) : new VList($('#chBox'), 86, 840, chRow);
  chList.activeFn = function (c) { return S.playing && S.playing.id === c.id; };
  S.catIdx = 0; filterList(); chList.setItems(S.list, 0);
  $('#q').addEventListener('input', function () { S.query = this.value; filterList(); chList.setItems(S.list, 0); renderNone(); });
  setZone('chan'); renderNow(); renderNone(); clock();
  var pend = !!S.pendingCh, lastId = S.pendingCh || Store.get('lastCh_' + S.acc.id, null); S.pendingCh = null;
  if (lastId) { var idx = -1; S.list.forEach(function (c, i) { if (c.id === lastId) idx = i; }); if (idx >= 0) { chList.setFocus(idx); tune(S.list[idx], true); if (pend) goFull(); } }
}
function renderNone() {
  var old = $('#noneMsg'); if (old) old.parentNode.removeChild(old);
  if (!S.list.length) { var d = el('div', 'none', esc(t('noCh'))); d.id = 'noneMsg'; $('#chBox').appendChild(d); }
}
function setZone(z) {
  S.zone = z; document.body.classList.toggle('zcat', z === 'cat'); document.body.classList.toggle('zsr', z === 'search');
  if (chList) { chList.has = z === 'chan'; chList.render(); }
  if (catList) { catList.has = z === 'cat'; catList.render(); }
  var sb = $('#searchBox'); if (sb) { sb.classList.toggle('focus', z === 'search'); sb.classList.add('f'); }
  hdr();
}
function applyCat(i) {
  S.catIdx = i; S.query = ''; var q = $('#q'); if (q) q.value = '';
  filterList(); chList.setItems(S.list, 0); catList.setItems(S.cats, i); catList.setFocus(i); renderNone();
}
function curCh() { return S.list[chList.focus]; }
function hdr() { var a = $('#cattitle'), K = look(); if (!a) return; if (K) { K.head(a, $('#chcount')); return; } var ct = S.cats[S.catIdx]; a.textContent = S.query ? t('results') : ct ? ct.title : ''; $('#chcount').textContent = S.list.length ? (chList ? chList.focus + 1 : 1) + ' / ' + S.list.length : ''; }
function refreshCats() { buildCats(); catList.items = S.cats; catList.clear(); catList.render(); }
function toggleFav(c) {
  if (!c) return;
  if (S.favs[c.id]) delete S.favs[c.id]; else S.favs[c.id] = 1;
  Store.set('fav_' + S.acc.id, S.favs);
  var onFav = S.cats[S.catIdx].id === 'fav' && !S.query;
  if (onFav) { var f = chList.focus; filterList(); chList.setItems(S.list, Math.min(f, S.list.length - 1)); renderNone(); }
  else chList.rebuild(chList.focus);
  refreshCats(); toast((S.favs[c.id] ? '★ ' : '☆ ') + c.name, 1500);
}

/* now card + epg */
function fmtTime(ts) { var d = new Date(ts * 1000); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function epgNow(ch) {
  var list = S.epg[ch.id]; if (!list) return null; var n = Date.now() / 1000, cur = null, nxt = null;
  for (var i = 0; i < list.length; i++) { var e = list[i]; if (e.start && e.stop) { if (e.start <= n && n < e.stop) cur = e; else if (e.start > n && !nxt) nxt = e; } }
  if (!cur && list.length && !list[0].start) { cur = list[0]; nxt = list[1] || null; }
  return { cur: cur, nxt: nxt };
}
function epgHtml(ch) {
  var e = epgNow(ch), h = '';
  if (!e || (!e.cur && !e.nxt)) return '<div class="empty-epg">' + esc(S.epg[ch.id] ? t('noEpg') : '…') + '</div>';
  if (e.cur) {
    var pct = e.cur.stop > e.cur.start ? Math.max(0, Math.min(100, (Date.now() / 1000 - e.cur.start) / (e.cur.stop - e.cur.start) * 100)) : 0;
    h += '<div class="epg"><div class="l">' + esc(t('now')) + '</div><div class="t">' + esc(e.cur.name) + '</div>' +
      (e.cur.start ? '<div class="tm">' + fmtTime(e.cur.start) + ' – ' + fmtTime(e.cur.stop) + '</div><div class="bar"><u style="width:' + pct.toFixed(0) + '%"></u></div>' : '') + '</div>';
  }
  if (e.nxt) h += '<div class="epg"><div class="l">' + esc(t('next')) + '</div><div class="t">' + esc(e.nxt.name) + '</div><div class="tm">' + fmtTime(e.nxt.start) + '</div></div>';
  return h;
}
function epgUpcoming(ch, n) {
  var l = S.epg[ch.id] || [], now = Date.now() / 1000, out = [], i;
  for (i = 0; i < l.length && out.length < n; i++) if (l[i].start > now) out.push(l[i]);
  return out;
}
function renderNow() {
  var box = $('#now'); if (!box) return; hdr();
  var c = (S.screen === 'browse' && curCh()) || S.playing || curCh();
  if (!c) { box.innerHTML = '<div class="empty-epg">' + esc(t('pickCh')) + '</div>'; return; }
  var e = epgNow(c) || {}, cur = e.cur, now = Date.now() / 1000, h, K = look();
  if (K) K.now(box, c, cur, epgUpcoming(c, 3)); else {
  h = '<div class="nc nc1"><span class="lg">' + logoHtml(c) + '</span><div class="ni"><b>' + esc(c.name) + '</b><i>' + esc(genreName(c)) + ' · #' + esc(c.number) + '</i></div></div>';
  if (cur) {
    var span = cur.stop > cur.start, pct = span ? Math.max(0, Math.min(100, (now - cur.start) / (cur.stop - cur.start) * 100)) : 0, left = span ? Math.max(0, Math.ceil((cur.stop - now) / 60)) : 0;
    h += '<div class="nc nc2"><div class="nl">' + esc(t('now')) + '</div><div class="nt">' + esc(cur.name) + '</div>' +
      (cur.start ? '<div class="nr"><span>' + fmtTime(cur.start) + ' – ' + fmtTime(cur.stop) + '</span>' + (left ? '<span class="mn">+' + left + ' ' + esc(t('minWord')) + '</span>' : '') + '</div><div class="bar"><u style="width:' + pct.toFixed(0) + '%"></u></div>' : '') +
      (cur.desc ? '<p class="nd">' + esc(cur.desc) + '</p>' : '') + '</div>';
  } else h += '<div class="nc nc2"><div class="empty-epg">' + esc(S.epg[c.id] ? t('noEpg') : '…') + '</div></div>';
  var up = epgUpcoming(c, cur ? 3 : 4), i;
  if (cur || up.length) {
    h += '<div class="nc nc3"><div class="gh"><span>' + esc(t('guide')) + '</span><span>' + esc(t('today')) + '</span></div>';
    if (cur) h += '<div class="nu cur"><b>' + fmtTime(cur.start) + '</b><span>' + esc(cur.name) + '</span><i class="pgm"><u style="width:' + pct.toFixed(0) + '%"></u></i></div>';
    for (i = 0; i < up.length; i++) h += '<div class="nu"><b>' + fmtTime(up[i].start) + '</b><span>' + esc(up[i].name) + '</span></div>';
    h += '</div>';
  }
  box.innerHTML = h;
  }
  clearTimeout(renderNow.e);
  if (!epgFresh(S.epg[c.id])) renderNow.e = setTimeout(function () {                  // the focus has to rest a moment: no guide request for every row passed while scrolling
    if (c !== curCh() && c !== S.playing) return;
    epgFetch(c, function () { if (S.screen === 'browse' && (curCh() || {}).id === c.id) renderNow(); });
  }, S.screen === 'browse' && c !== S.playing ? 300 : 0);
  if (S.screen === 'full') renderOsd();
}
function loadEpg(ch) {
  epgFetch(ch, function () { if (S.playing && S.playing.id === ch.id) { renderNow(); if (S.screen === 'full' && $('#s-full').classList.contains('show')) renderOsd(); } });
}
function clock() {
  var c = $('#clock'); if (!c) return; var d = new Date(); c.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); var dv = $('#datev'); if (dv) dv.textContent = dateTxt();
  clearTimeout(clock.t); clock.t = setTimeout(clock, 20000);
}

/* tuning (link cache + prefetch => no waiting on create_link) */
function getLink(ch) {
  var c = S.linkCache[ch.id], n = Date.now(), k;
  if (c && n - c.t < 40000) { Diag.hit.link++; return c.p; }
  Diag.hit.linkMiss++;
  var p = S.portal.link(ch); S.linkCache[ch.id] = { t: n, p: p }; p.catch(function () { delete S.linkCache[ch.id]; });
  getLink.n = (getLink.n || 0) + 1; if (getLink.n % 25 === 0) for (k in S.linkCache) if (n - S.linkCache[k].t > 40000) delete S.linkCache[k];
  return p;
}
function schedulePrefetch() {
  clearTimeout(schedulePrefetch.t);
  schedulePrefetch.t = setTimeout(function () { var c = chList && curCh(); if (c && isStalker(S.acc)) getLink(c); }, 160);
}
function afterPaint(fn) { if (window.requestAnimationFrame) requestAnimationFrame(function () { setTimeout(fn, 0); }); else setTimeout(fn, 16); }
/* OK / number keys open a channel at once. CH+/CH- (and ▲▼ in full screen) show the new channel at once but only open
 * its stream when the presses stop for ZAP_MS: ten quick presses = one stream opened, not ten.
 * A live stream that fails, ends or freezes is reopened with a fresh link: 3 quick tries (1 s, 3 s, 6 s), then every 15 s
 * for about two more minutes while the channel stays on screen. A channel that never started gets one retry only. */
var ZAP_MS = 250, RETRY_MS = [1000, 3000, 6000], RETRY_SLOW = 15000, RETRY_MAX = 11;
function tune(ch, now, attempt) {
  attempt = attempt || 0;
  S.playing = ch; clearTimeout(tune.s); tune.s = setTimeout(function () { Store.set('lastCh_' + S.acc.id, ch.id); }, 600);
  if (!attempt) {
    tune.rc = 0; tune.played = false; tune.okAt = 0; tune.failed = false; Diag.tunes++;
    if (S.screen === 'full') S.listDirty = true; else { chList.render(); renderNow(); clearTimeout(tune.o); tune.o = setTimeout(function () { if (S.screen !== 'full' && S.playing === ch) renderOsd(); }, 700); }
  }
  clearTimeout(tune.t); clearTimeout(tune.pf);
  var gen0 = ++tune.n, rc = Diag.cur && attempt ? Diag.cur.rc : 0;
  Diag.cur = { name: ch.name, t0: Date.now(), buf: 0, bufMs: 0, rc: attempt ? Math.max(rc, attempt) : 0, proto: '' };
  stageMsg('load', attempt ? t('reconn') + ' (' + attempt + ')' : t('tuning'));
  if (now || attempt) { Player.stop(); start(); }
  else {
    if (!tune.freed) { tune.freed = true; afterPaint(function () { if (tune.freed) Player.stop(); }); }   // the old channel is left: free it (and its server connection) once, right after this key's screen update
    if (isStalker(S.acc)) tune.pf = setTimeout(function () { if (gen0 === tune.n) getLink(ch); }, 110);
    tune.t = setTimeout(start, ZAP_MS);
  }
  function start() {
    if (gen0 !== tune.n || S.playing !== ch) return;
    var dc = Diag.cur; tune.freed = false;
    getLink(ch).then(function (url) {
      if (gen0 !== tune.n || S.playing !== ch) return;
      if (dc) dc.tLink = Date.now();
      if (T.Subs) T.Subs.reset();
      Player.play(url, {
        onState: function (st) {
          if (gen0 !== tune.n) return;
          if (st === 'buffering') stageMsg('load', t('buffering'));
          else if (st === 'playing') { stageMsg(null); if (!tune.okAt) { tune.played = true; tune.okAt = Date.now(); } }
        },
        onReady: function () { if (gen0 === tune.n && T.Subs) T.Subs.ready(); },
        onError: function (e) { tuneFail(ch, gen0, e); },
        onStall: function (why) { tuneFail(ch, gen0, why); }
      }, { onSub: function (txt, d) { if (gen0 === tune.n && T.Subs) T.Subs.cue(txt, d); } });
    }, function (e) { tuneFail(ch, gen0, e || 'link'); });
    loadEpg(ch);
  }
}
tune.n = 0;
function tuneFail(ch, gen0, why) {
  if (gen0 !== tune.n || S.playing !== ch) return;
  Diag.error(why);
  if (tune.okAt && Date.now() - tune.okAt > 20000) tune.rc = 0;          // it played fine for a while: a fresh set of attempts
  var max = tune.played ? RETRY_MAX : 1;
  if (tune.rc < max) {
    var n = tune.rc++; Diag.reconnects++; tune.okAt = 0;
    delete S.linkCache[ch.id]; Player.stop();
    stageMsg('load', t('reconn') + ' (' + (n + 1) + ')');
    clearTimeout(tune.t); tune.t = setTimeout(function () { if (gen0 === tune.n && S.playing === ch) tune(ch, true, n + 1); }, n < RETRY_MS.length ? RETRY_MS[n] : RETRY_SLOW);
    return;
  }
  tune.failed = true; Player.stop();
  stageMsg('err', t('playErr') + '\n' + t('retryOk')); if (S.screen === 'full') showOsd(6000);
}

/* ---- fullscreen ---- */
var osdTimer;
/* quality ladder for the current stream: position 0 = Auto, then the HLS variants from best to worst */
function qState() {
  var vs = Quality.cache[Player.master || Player.url] || [], seen = {}, list = [], i;
  vs.forEach(function (v) { var lb = Quality.label(v); if (!seen[lb]) { seen[lb] = 1; list.push(v); } });
  var idx = 0, cur = Player.variant || ''; if (cur) for (i = 0; i < list.length; i++) if (list[i].url === cur) idx = i + 1;
  if (S.qPend != null) idx = S.qPend;
  return { list: list, idx: idx };
}
function qHtml(noArr) {
  var q = qState(), n = q.list.length, h = [7, 13, 19, 26], b = '', i, lb, bars, cls = '';
  function arr(c, x) { return noArr ? '' : '<span class="ar' + (x ? ' x' : '') + '">' + c + '</span>'; }
  if (!n) { lb = t('origQ'); bars = 4; cls = ' dim'; }
  else { bars = q.idx === 0 ? 4 : Math.ceil(4 * (n - (q.idx - 1)) / n); lb = q.idx === 0 ? 'AUTO' : Quality.label(q.list[q.idx - 1]); if (S.qPend != null) cls = ' chg'; }
  for (i = 0; i < 4; i++) b += '<b' + (i < bars ? ' class="on"' : '') + ' style="height:' + h[i] + 'px"></b>';
  return '<div class="ib-q' + cls + '">' + arr('‹', !n || q.idx >= n) + '<span class="bars">' + b + '</span><span class="ql">' + esc(lb) + '</span>' + arr('›', !n || q.idx === 0) + '</div>';
}
function clockTxt2() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function dateTxt() { if (T && T.Skin && T.Skin.on()) return T.Skin.date(new Date()); try { return new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
function osdBadges(c) {
  var v = $('#vid'), w = (v && v.videoWidth) || 0, hh = (v && v.videoHeight) || 0;
  var hd = /(^|[^a-z])(hd|fhd|uhd|4k)([^a-z]|$)/i.test(c.name) || hh >= 720, sub = !!(T.Subs && T.Subs.tracks && T.Subs.tracks.length);
  function b(on, x) { return '<b' + (on ? ' class="on"' : '') + '>' + x + '</b>'; }
  return '<div class="ib-badges">' + b(hd, 'HD') + (w ? b(true, w + '×' + hh) : '') + (w ? b(Math.abs(w / hh - 16 / 9) < .03, '16:9') : '') + b(sub, 'SUB') + '</div>';
}
function renderOsd() {
  var c = S.playing; if (!c) return; S.osdId = c.id; S.osdT = Date.now(); S.osdW = ($('#vid') || {}).videoWidth || 0; var s = $('#s-full'), e = epgNow(c), cur = e && e.cur, nxt = e && e.nxt, now = Date.now() / 1000;
  var span = cur && cur.stop > cur.start, pct = span ? Math.max(0, Math.min(100, (now - cur.start) / (cur.stop - cur.start) * 100)) : 0;
  var left = span ? Math.max(0, Math.ceil((cur.stop - now) / 60)) : 0, d = new Date(), C = 2 * Math.PI * 42;
  var nl = nxt && nxt.stop > nxt.start ? Math.round((nxt.stop - nxt.start) / 60) : 0;
  var au = T && T.Skin && T.Skin.on() ? ' dir="auto"' : '';                              // the looks: a long Latin title is cut at its end, not at its beginning
  s.innerHTML = osdBadges(c) + '<div class="ibar"><div class="ib-lg"><div class="lgb"><span class="li">' + esc(c.name.charAt(0)) + '</span>' + imgTag(c.logo, '') + '</div><span class="ib-no">' + esc(c.number) + '</span></div>' +
    '<div class="ib-mid"><div class="ib-top"><span class="live">LIVE</span><span class="chn">' + esc(c.name) + '</span>' + (genreName(c) ? '<span class="grp">' + esc(genreName(c)) + '</span>' : '') + (S.favs[c.id] ? '<span class="ib-fav">★</span>' : '') + '</div>' +
    '<div class="ib-title"' + au + '>' + (cur ? esc(cur.name) : '&nbsp;') + '</div>' +
    '<div class="ib-time">' + (cur && cur.start ? fmtTime(cur.start) + ' – ' + fmtTime(cur.stop) : '&nbsp;') + '</div>' +
    '<div class="ib-next">' + (nxt ? '<b>' + esc(t('next')) + '</b><span class="nx">' + (nxt.start ? fmtTime(nxt.start) + ' – ' + fmtTime(nxt.stop) : '') + '</span><span class="nt2"' + au + '>' + esc(nxt.name) + '</span>' + (nl ? '<span class="nm">' + nl + ' ' + esc(t('minWord')) + '</span>' : '') : '&nbsp;') + '</div></div>' +
    '<div class="ib-ring"><svg viewBox="0 0 100 100" width="150" height="150"><circle cx="50" cy="50" r="42" class="tr"/><circle cx="50" cy="50" r="42" class="fg" transform="rotate(-90 50 50)" stroke-dasharray="' + (C * pct / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg><span>' + (span ? '+' + left + ' ' + esc(t('minWord')) : '') + '</span></div>' +
    '<div class="ib-side"><div class="ib-clock">' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + '</div><div class="ib-date">' + esc(dateTxt()) + '</div>' + qHtml() + '</div></div>';
}
function showOsd(ms) {
  var s = $('#s-full'); if (!(S.osdCache && S.playing && S.osdId === S.playing.id && Date.now() - S.osdT < 15000 && S.osdW === (($('#vid') || {}).videoWidth || 0))) renderOsd(); s.classList.add('show'); clearTimeout(osdTimer); osdTimer = setTimeout(function () { s.classList.remove('show'); }, ms || 3200);
  clearTimeout(showOsd.q); showOsd.q = setTimeout(ensureQ, 500);
}
/* the variant list of an HLS stream is only fetched when needed (Auto mode never reads it) */
function ensureQ(cb) {
  var u = Player.master || Player.url, p0 = S.playing;
  if (!u || Quality.cache[u] || !Quality.isHls(u)) { if (cb) cb(); return; }
  if (!cb && !Player.firstAt) { clearTimeout(ensureQ.t); ensureQ.t = setTimeout(function () { if (S.playing === p0 && S.screen === 'full') ensureQ(); }, 1500); return; }   // let the stream start first
  Quality.load(u).then(function () { if (S.playing === p0 && S.screen === 'full' && $('#s-full').classList.contains('show')) renderOsd(); if (cb) cb(); });
}
/* ◄ lower / ► raise the quality while watching live (restarts the stream on the chosen variant; remembered as the default) */
function nearestQual(v, idx, n) {
  if (!v.h) return idx === 1 ? '1080' : idx === n ? '360' : '720';
  var best = '360'; ['360', '480', '720', '1080'].forEach(function (q) { if (Number(q) <= v.h) best = q; }); return best;
}
function qStep(dir) {
  var u0 = Player.master || Player.url; if (u0 && Quality.isHls(u0) && !Quality.cache[u0]) { ensureQ(function () { qStep(dir); }); return; }
  var q = qState(), n = q.list.length;
  if (!n) { showOsd(); toast(t('onlyOne'), 1800); return; }
  var ni = q.idx - dir; if (ni < 0 || ni > n) { showOsd(4000); toast(t(dir > 0 ? 'qTop' : 'qLow'), 1400); return; }
  S.qPend = ni; showOsd(4000);
  clearTimeout(qStep.t);
  qStep.t = setTimeout(function () {
    var url = ni ? q.list[ni - 1].url : '';
    Prefs.quality = ni ? nearestQual(q.list[ni - 1], ni, n) : 'auto'; savePrefs();
    S.qPend = null;
    if (S.playing && S.screen === 'full') { stageMsg('load', t('buffering')); Player.setVariant(url); showOsd(4000); }
  }, 450);
}
function goFull() { if (!S.playing) return; go('full'); S.osdCache = true; showOsd(); S.osdCache = false; }
function leaveFull() { go('browse'); setZone('chan'); if (S.listDirty) { S.listDirty = false; chList.render(); } setTimeout(renderNow, 0); }
function zap(delta) {
  if (!S.list.length) return;
  var i = chList.focus + delta; if (i < 0) i = S.list.length - 1; if (i >= S.list.length) i = 0;
  chList.setFocus(i); tune(S.list[i]); if (S.screen === 'full') showOsd();
}
function commitNumber() {
  var n = Number(S.numBuf); S.numBuf = ''; $('#numbox').style.display = 'none';
  var c = null; S.channels.forEach(function (x) { if (x.number === n) c = x; });
  if (!c) { toast('#' + n + ' ✗', 1500); return; }
  var idx = -1; S.list.forEach(function (x, i) { if (x.id === c.id) idx = i; });
  if (idx < 0) { applyCat(0); S.list.forEach(function (x, i) { if (x.id === c.id) idx = i; }); }
  chList.setFocus(idx); tune(c, true); if (S.screen === 'full') showOsd();
}
function numKey(d) {
  S.numBuf = (S.numBuf + d).slice(0, 4); var nb = $('#numbox'); nb.textContent = S.numBuf; nb.style.display = 'block';
  clearTimeout(numKey.t); numKey.t = setTimeout(commitNumber, 1600);
}

/* ---- browse key handling ---- */
function toHub() { Player.stop(); stageMsg(null); S.playing = null; if (T.openHub) T.openHub(); else showAccounts(S.acc.id); }
function soonNow() { clearTimeout(soonNow.t); soonNow.t = setTimeout(function () { if (S.screen === 'browse') { renderNow(); schedulePrefetch(); } }, 70); }
function browseKey(k) {
  var z = S.zone; if (T.Skin && T.Skin.flip('browse')) k = k === 'left' ? 'right' : k === 'right' ? 'left' : k;   // the other looks are mirrored in English
  if (k === 'back') { toHub(); return; }
  if (k === 'red') { toggleFav(z === 'chan' ? curCh() : null); return; }
  if (k === 'green') { setZone('search'); return; }
  if (k === 'yellow') { toHub(); return; }
  if (k === 'blue') { Player.stop(); openAccount(S.acc, { force: true }); return; }
  if (k === 'chup') { zap(-1); return; }
  if (k === 'chdown') { zap(1); return; }
  if (k === 'info') { return; }
  if (k === 'playpause' || k === 'play' || k === 'pause') { nextSmall(); return; }
  if (z === 'chan') {
    if (k === 'up') { if (chList.focus > 0) { chList.setFocus(chList.focus - 1); soonNow(); } else setZone('search'); }
    else if (k === 'down') { chList.setFocus(chList.focus + 1); soonNow(); }
    else if (k === 'right') setZone('cat');
    else if (k === 'left') { if (S.playing) goFull(); }
    else if (k === 'ok') { var c = curCh(); if (!c) return; if (S.playing && S.playing.id === c.id && !tune.failed) goFull(); else tune(c, true); }
  } else if (z === 'cat') {
    if (k === 'up') { if (S.catIdx > 0) applyCat(S.catIdx - 1); }
    else if (k === 'down') { if (S.catIdx < S.cats.length - 1) applyCat(S.catIdx + 1); }
    else if (k === 'left' || k === 'ok') setZone('chan');
  } else if (z === 'search') {
    if (k === 'down') setZone('chan');
    else if (k === 'right') setZone('cat');
    else if (k === 'ok') { $('#q').focus(); }
  }
}
/* the small picture is missing, cut or in the wrong place: the next way to place it, kept for channels like this one. The channel is
 * opened again, because a TV may take a way only before the stream starts */
function nextSmall() {
  if (!isTizenAV() || !S.playing) return;
  var f = Player.uhd() ? 'smU' : 'smH', n = (Store.get(f, 0) + 1) % SMALL.length; Store.set(f, n);
  toast(t('smWay').replace('%1', n + 1).replace('%2', SMALL.length), 7000);
  clearTimeout(nextSmall.t); nextSmall.t = setTimeout(function () { if (S.screen === 'browse' && S.playing) tune(S.playing, true); }, 450);
}
function fullKey(k) {
  if (k === 'back') { leaveFull(); return; }
  if (k === 'up' || k === 'chup') { zap(-1); return; }
  if (k === 'down' || k === 'chdown') { zap(1); return; }
  if (k === 'ok') { if (tune.failed && S.playing) { tune(S.playing, true); return; } leaveFull(); return; }
  if (k === 'left') { qStep(-1); return; }
  if (k === 'right') { qStep(1); return; }
  if (k === 'info') { showOsd(6000); return; }
  if (k === 'red') { toggleFav(curCh()); if (S.screen === 'full') showOsd(); return; }
  if (k === 'yellow') { if (T.openMenu) T.openMenu('live'); return; }
}

/* ======================================================================
 * keys
 * ==================================================================== */
var KEYS = { 13: 'ok', 37: 'left', 38: 'up', 39: 'right', 40: 'down', 10009: 'back', 27: 'back', 403: 'red', 404: 'green', 405: 'yellow', 406: 'blue',
  427: 'chup', 428: 'chdown', 33: 'chup', 34: 'chdown', 457: 'info', 73: 'info', 82: 'red', 71: 'green', 89: 'yellow', 66: 'blue', 10182: 'exit',
  8: 'back', 112: 'red', 113: 'green', 114: 'yellow', 115: 'blue', 32: 'playpause', 179: 'playpause', 415: 'play', 19: 'pause', 10252: 'playpause', 413: 'stop', 417: 'ff', 412: 'rw', 80: 'playpause' };
try {
  if (window.tizen && tizen.tvinputdevice) {
    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue', 'ChannelUp', 'ChannelDown', 'Info', 'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaStop', 'MediaFastForward', 'MediaRewind'].forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
  }
} catch (e) {}
function exitApp() { try { clearTimeout(saveRun.t); saveRun.n = null; Store.set('run', null); Player.stop(); tizen.application.getCurrentApplication().exit(); } catch (e) {} }

function handle(k) {
  var sc = S.screen;
  if (T.menu.open) { T.menu.key(k); return; }
  if (/^d\d$/.test(k)) { if (sc === 'browse' || sc === 'full') numKey(k.charAt(1)); return; }
  if (sc === 'browse') return browseKey(k);
  if (sc === 'full') return fullKey(k);
  if (T.keys[sc]) return T.keys[sc](k);
  if (k === 'exit') { exitApp(); return; }
  if (sc === 'accounts') {
    if (k === 'back') { exitApp(); return; }
    if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { Nav.move(k); return; }
    var c = Nav.cur; if (!c) return; var act = c.getAttribute('data-act'), id = c.getAttribute('data-id');
    if (k === 'ok') {
      if (act === 'add') showForm(null);
      else if (act === 'restore') T.Backup.importFile(function () { showAccounts(); });
      else if (act === 'settings') showSettings(null);
      else if (act === 'qr') { if (T.openQr) T.openQr(); }
      else if (act === 'lang') { lang = lang === 'ar' ? 'en' : 'ar'; Store.set('lang', lang); renderAccounts(); Nav.init($('#s-accounts'), '[data-act="lang"]'); }
      else if (act === 'open') openAccount(S.accounts.filter(function (a) { return a.id === id; })[0]);
    } else if ((k === 'yellow' || k === 'red' || k === 'info') && act === 'open') showAccMenu(S.accounts.filter(function (a) { return a.id === id; })[0]);
    return;
  }
  if (sc === 'form') {
    if (k === 'back') { formAct('cancel'); return; }
    if (k === 'left' || k === 'right' || k === 'up' || k === 'down') { F.confirmDel = false; Nav.move(k); return; }
    if (k === 'ok' && Nav.cur) formAct(Nav.cur.getAttribute('data-act'));
    return;
  }
  if (sc === 'loading') {
    if (k === 'back') { S.loadTok++; if (S.portal && S.portal.via && T.openHub && S.acc && S.hubOpened) T.openHub(); else showAccounts(S.acc && S.acc.id); return; }
    if (k === 'left' || k === 'right') Nav.move(k);
    if (k === 'ok' && Nav.cur) { var a = Nav.cur.getAttribute('data-act'); if (a === 'retry') openAccount(S.acc); else { S.loadTok++; showAccounts(S.acc.id); } }
  }
}
/* ---- TOUCH on the live-channels / full-screen screens (media screens are in media.js) ---- */
function tIdx(map, node) { for (var k in map) if (map[k] === node) return Number(k); return -1; }
function tUp(el, sel) { while (el && el.nodeType === 1) { if (el.matches && el.matches(sel)) return el; el = el.parentNode; } return null; }
function scrollLive(el, dx, dy, axis) {
  if (S.screen !== 'browse') return false;
  var list = tUp(el, '#catBox') ? catList : tUp(el, '#chBox') ? chList : null; if (!list) return false;
  if (axis !== 'y') return true;
  list.scroll = Math.max(0, Math.min(list.max(), list.scroll - dy)); list.render();
  return true;
}
function tapLive(el, x, y) {
  var sc = S.screen, n, i;
  if (sc === 'full') { var w0 = window.innerWidth || 1; if (x < w0 * 0.22 || x > w0 * 0.78) { leaveFull(); return true; } showOsd(6000); return true; }
  if (sc !== 'browse') return false;
  if ((n = tUp(el, '[data-cat]'))) { setZone('chan'); i = Number(n.getAttribute('data-cat')); if (i < 0) setZone('cat'); else if (i !== S.catIdx) applyCat(i); return true; }
  if ((n = tUp(el, '#catBox .row,#catBox .lr')) && (i = tIdx(catList.rows, n)) >= 0) { setZone('chan'); if (i !== S.catIdx) applyCat(i); return true; }
  if ((n = tUp(el, '#chBox .row,#chBox .lr')) && (i = tIdx(chList.rows, n)) >= 0) {
    setZone('chan'); chList.setFocus(i); soonNow(); var c = curCh(); if (!c) return true;
    if (S.playing && S.playing.id === c.id) goFull(); else tune(c, true); return true;
  }
  if (tUp(el, '.search') || tUp(el, '#q')) { setZone('search'); var q = $('#q'); if (q) q.focus(); return true; }
  var ar = app.getBoundingClientRect(), rx = (x - ar.left) / SCALE, ry = (y - ar.top) / SCALE;
  if (S.playing && rx > PREV.x && rx < PREV.x + PREV.w && ry > PREV.y && ry < PREV.y + PREV.h) { goFull(); return true; }
  return false;
}
function swipeLive(dir, steps, el) {
  var sc = S.screen, k;
  if (sc === 'full') { if (dir === 'up') zap(1); else if (dir === 'down') zap(-1); else leaveFull(); return true; }
  if (sc !== 'browse') return false;
  if (dir === 'left' || dir === 'right') return true;
  var list = tUp(el, '#catBox') ? catList : chList; if (list === catList) setZone('cat'); else setZone('chan');
  for (k = 0; k < steps; k++) { if (list === catList) { if (dir === 'up' && S.catIdx > 0) applyCat(S.catIdx - 1); else if (dir === 'down' && S.catIdx < S.cats.length - 1) applyCat(S.catIdx + 1); } else list.setFocus(list.focus + (dir === 'down' ? 1 : -1)); }
  if (list === chList) soonNow(); return true;
}

var lastRep = 0;
document.addEventListener('keydown', function (e) {
  var ae = document.activeElement, typing = ae && ae.tagName === 'INPUT', kc = e.keyCode, k = KEYS[kc];
  if (!k && ((kc >= 48 && kc <= 57) || (kc >= 96 && kc <= 105))) k = 'd' + (kc >= 96 ? kc - 96 : kc - 48);
  if (typing) {
    if (T.typing && T.typing(kc, ae)) { e.preventDefault(); return; }
    if (kc === 13) { ae.blur(); e.preventDefault(); if (S.screen === 'browse') setZone('chan'); return; }
    if (kc === 38 || kc === 40) { ae.blur(); e.preventDefault(); if (S.screen === 'browse') { setZone('chan'); } else handle(k); return; }
    if (kc === 10009 || kc === 27) { ae.blur(); e.preventDefault(); if (S.screen === 'browse') setZone('chan'); return; }
    return;
  }
  if (!k) return;
  e.preventDefault();
  if (e.repeat) { var nw = Date.now(); if (nw - lastRep < 70) return; lastRep = nw; }
  handle(k);
});
/* leaving the app: a LIVE channel on the TV is closed (frees the tuner/decoder and the provider's connection) and reopened
 * with a fresh link on return - Stalker links expire. Movies keep AVPlay's suspend / restore so they continue at the same second. */
var bgLive = null;
document.addEventListener('visibilitychange', function () {
  flushRun();
  if (document.hidden) { var rr = Store.get('run', null); if (rr) { rr.bg = 1; Store.set('run', rr); } }
  else { var r2 = Store.get('run', null); if (r2 && r2.bg) { delete r2.bg; Store.set('run', r2); } }
  if (!Player.av) return;
  if (document.hidden) {
    var live = S.playing && (S.screen === 'browse' || S.screen === 'full') && !(Player.opts && Player.opts.vod);
    if (live && !window.ANDROID_APP) { bgLive = S.playing; clearTimeout(tune.t); tune.n++; Player.stop(); }
    else if (Player.active) Player.avDo('vis', function () {   // during a seek: once it has ended, if the app is still in the background
      if (document.hidden && Player.active && (Player.st === 'PLAYING' || Player.st === 'PAUSED' || Player.st === 'READY')) { webapis.avplay.suspend(); Player.suspended = true; }
    });
  } else if (bgLive) {
    var c = bgLive; bgLive = null;
    if (S.playing === c && (S.screen === 'browse' || S.screen === 'full')) tune(c, true);
  } else if (Player.suspended) { Player.suspended = false; Player.avDo('vis', function () { webapis.avplay.restore(); }); }
});

/* ---- shared API for media.js ---- */
var T = window.__tv = {
  $: $, el: el, esc: esc, mkErr: mkErr, Store: Store, I18N: I18N, t: t, applyLang: applyLang, xhr: xhr, normRelay: normRelay, relayOf: relayOf, vpnMode: vpnMode,
  go: go, toast: toast, Nav: Nav, Player: Player, Prefs: Prefs, savePrefs: savePrefs, Quality: Quality, S: S, hintBar: hintBar, hue: hue,
  showAccounts: showAccounts, saveAccounts: saveAccounts, enterLive: enterLive, loadLive: loadLive, openAccount: openAccount, showRelay: showSettings, showFields: showFields,
  showForm: showForm, Portal: Portal, Xtream: Xtream, cleanCmd: cleanCmd, stageMsg: stageMsg, SCREENS: SCREENS, errText: errText,
  scale: function () { return SCALE; }, cw: function () { return CW; }, scrollLive: scrollLive, tapLive: tapLive, swipeLive: swipeLive, handleKey: handle, hasAV: hasAV, engineMode: engineMode, engineIsAV: engineIsAV, applyEngine: applyEngine, getLang: function () { return lang; }, setLang: function (l) { lang = l; Store.set('lang', l); applyLang(); },
  loadEpg: function (c) { loadEpg(c); }, keys: {}, menu: { open: false, key: function () {} }, openHub: null, openMenu: null, typing: null,
  SKINS: SKINS, skinId: skinId, applySkin: applySkin, PREV: PREV, em: em, focusAt: function () { return chList ? chList.focus : 0; },
  live: { ev: evHtml, isFav: isFav, favCount: favCount, rowEpg: rowEpg, epg: epgFetch, now: epgNow, pct: pbPct, fresh: epgFresh, hm: fmtTime, genre: genreName },
  epgRows: function () { if (S.screen === 'browse' && chList) { chList.clear(); chList.render(); renderNow(); } },
  VER: VER, Diag: Diag, IDB: IDB, LiveCache: LiveCache, liveChanged: null, AccMeta: AccMeta, hashStr: hashStr, mask: mask, makeClient: makeClient, fetchLive: fetchLive,
  setForm: function (f) { F = f; }
};

/* ---- boot (+ crash diagnostics: if the last run never exited cleanly, remember on which screen) ---- */
window.addEventListener('error', function (e) { try { Store.set('lastErr', { t: Date.now(), m: mask(String(e && e.message || '')).slice(0, 160), s: S.screen, l: (e && e.filename ? String(e.filename).split('/').pop() : '') + ':' + (e && e.lineno || 0) }); } catch (x) {} });
(function () {
  var r = Store.get('run', null);
  if (r && !r.bg) { Store.set('crash', { t: r.t, screen: r.screen }); T.crashed = r.screen; }
  Store.set('run', { t: Date.now(), screen: 'accounts' });
})();
applyLang();
T.qHtml = qHtml; T.dateTxt = dateTxt; T.clock2 = clockTxt2; T.imgTag = imgTag; T.imgFix = imgFix; T.isTizenAV = isTizenAV; T.imDead = imDead; T.imRevive = imRevive; T.hostName = hostName;
T.ownHost = ownHost; T.vpnWrap = vpnWrap; T.tmdbSize = tmdbSize; T.imStat = function (u) { return imSt(imHost(u)); };
T.imVia = function (u) { var v = IMV[hostName(u)]; return v && u.indexOf(v[0] + ':') !== 0 && !/^https?:\/\/[^\/]+:\d/i.test(u) ? v[0] + u.slice(u.indexOf(':')) : u; };   // over the scheme that worked
T.imgProxyBase = function (b) { if (b) IMG_PROXY = b; return IMG_PROXY; };   // tests point it at the mock server
/* "start with the last channel" (Settings): straight to the last account's last channel, unless the last run crashed */
var startId = Store.get('defAcc', '') || S.last, lastA = Prefs.startLast && !T.crashed && startId ? S.accounts.filter(function (a) { return a.id === startId; })[0] : null;
if (lastA) { go('loading'); renderLoading(t('connecting')); setTimeout(function () { openAccount(lastA, { resume: true }); }, 0); }
else showAccounts();
if (T.crashed) setTimeout(function () { toast(t('crashed') + ' (' + T.crashed + ')', 4500); }, 800);
window.__stalker = { S: S, Nav: Nav };
})();
