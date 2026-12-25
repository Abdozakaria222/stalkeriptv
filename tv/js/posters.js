/* Posters by title. When a title has no picture, or its picture server does not answer, the poster is looked up by the title's
 * name and year in public movie databases - what paid IPTV apps do:
 *   TMDB                  only with the owner's own free key (Settings); knows Arabic titles best
 *   Cinemeta              Stremio's public title list (IMDb ids), no key; its posters come from images.metahub.space
 *   TVmaze                series, no key (its data is CC BY-SA: credited in Settings and in the docs)
 *   Wikipedia + Wikidata  Arabic titles, and a second chance for the others, no key
 * Only the name and the year are sent: never an address, an account or a login. A poster is taken only when the name is the
 * same (accents, "the", II / 2, part / chapter aside) and the year fits; otherwise the tile keeps its letter - no guessing.
 * What was found is kept 60 days in IndexedDB, "not found" 5 days. A source that does not answer is left alone for a while.
 * Also here: the background check of a picture server that stopped answering (T.Posters.probe). */
(function () {
'use strict';
var T = window.__tv, Store = T.Store, Prefs = T.Prefs, t = T.t, IDB = T.IDB, Diag = T.Diag;
var B = window.__posterBase || { cinemeta: 'https://v3-cinemeta.strem.io', metahub: 'https://images.metahub.space', tvmaze: 'https://api.tvmaze.com', wiki: 'https://{l}.wikipedia.org',
  wikidata: 'https://www.wikidata.org', tmdb: 'https://api.themoviedb.org/3', tmdbImg: 'https://image.tmdb.org/t/p/', eps: 'https://episodes.metahub.space', dns: 'https://dns.google/resolve' };   // tests point these at the mock server
var UAH = { 'Api-User-Agent': 'StalkerTV/' + T.VER + ' (https://github.com/Abdozakaria222/stalkeriptv)' };   // Wikimedia asks apps to say who they are
var enc = encodeURIComponent;

/* ---- names: "EN - Dune: Part Two (2024) 4K" -> what to search for, and the year ---- */
var KNOWN = /^(?:AR|EN|ENG|FR|DE|ES|TR|IN|HI|PT|NL|PL|RU|GR|SE|NO|DK|FI|RO|AL|BG|HU|CZ|UK|US|USA|CA|AU|BR|LAT|KU|KR|JP|CN|PK|IR|IL|EG|SA|AE|KSA|UAE|MA|DZ|TN|LB|SY|IQ|EX-?YU|MULTI|VIP|NF|NETFLIX|AMZN?|DSNP|DISNEY\+?|D\+|HBO|HMAX|ATV\+?|A\+|HULU|P\+|SHAHID|OSN\+?|WATCHIT|VIU|4K|8K|3D|UHD|FHD|HD|SD|SUBS?|DUB|TOP|NEW|VOD|KIDS)$/;
var SEPS = '\\u2022\\u258c\\u258e\\u2502\\u2503\\u2758\\u25ba\\u25b6\\u00bb\\u2605\\u2606\\u2726\\u272a\\u25c9\\u25cf|';
var RE_BR = /^\s*(?:\[[^\]]{1,20}\]|\{[^}]{1,20}\}|\|[^|]{1,18}\||\((?:[A-Z]{2,5}(?:[ \-](?:SUBS?|DUB))?|[48]K)\))\s*[:\-\u2013]?\s*/;
var RE_TAG = new RegExp('^\\s*[' + SEPS + ']*\\s*([A-Z0-9][A-Z0-9+]{0,8}(?:[ \\-](?:SUBS?|DUB|AR|EN|FR|TR|4K|HD|UHD|FHD|VIP|TOP|NEW|KIDS|YU))*)\\s*(?:[' + SEPS + ']+|:\\s|\\s[\\-\\u2013\\u2014~]+\\s)\\s*');
var RE_Q = /\b(?:[48]k|uhd|fhd|hdr(?:10)?\+?|dolby\s*(?:vision|atmos)|2160p|1440p|1080[pi]|720p|576p|480p|360p|hevc|avc|[xh]\.?26[45]|10\s?bit|multi[ -]?(?:subs?|audio)|dual[ -]?audio|vostfr|web-?dl|web-?rip|blu-?ray|br-?rip|bd-?rip|dvd-?rip|hd-?cam|hd-?ts|hd-?rip|dubbed|subbed|remastered)\b/gi;
var RE_END = /[\s\-\u2013|,]+(?:HD|SD|HQ|CAM|SUBS?|DUB|DUAL|MULTI|VF|VO|IMAX|TS|AR|EN|FR|US|UK|EXTENDED|UNCUT|3D)\s*$/;
var RE_PAR = /\b(?:subs?|dub|multi|audio|version|uncut|extended|director'?s?|imax|season|korean|arabic|english|french|turkish|hindi)\b/i;   // what a bracket holds when it is a tag
var RE_ARW = /(^|\s)(?:\u0645\u062a\u0631\u062c\u0645\u0629?|\u0645\u062f\u0628\u0644\u062c\u0629?|\u0643\u0627\u0645\u0644\u0629?|\u062d\u0635\u0631\u064a|[\u0627\u0623]\u0648\u0646 \u0644\u0627\u064a\u0646)(?=\s|$)/g;   // subtitled, dubbed, complete, exclusive, online
var AR_L = /[\u0621-\u064a]/;
function trim(s) { return String(s || '').replace(/\s{2,}/g, ' ').replace(/^[\s\-\u2013\u2014:|,.~\/]+|[\s\-\u2013\u2014:|,~\/]+$/g, ''); }
function yr(s) { var m = String(s == null ? '' : s).match(/(?:19|20)\d\d/); return m && Number(m[0]) <= new Date().getFullYear() + 1 ? m[0] : ''; }
function isTag(x) { var u = trim(x).toUpperCase(); return KNOWN.test(u) || KNOWN.test(u.split(/[ \-\/&]/)[0]) || RE_PAR.test(x) || !norm(String(x).replace(RE_Q, ' ')); }
function left(x) { return trim(String(x).replace(/[\(\[]\s*(?:19|20)\d\d[^\)\]]*[\)\]]|(?:19|20)\d\d\s*$/g, ' ')); }    // something besides the year
function clean(name, series) {
  var s = String(name || ''), y = '', i, m, out = [], cut = false, inner = [], bare = '', maxY = new Date().getFullYear() + 1, raw, z, full;
  s = s.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x660); }).replace(/_/g, ' ');
  if (!/\s/.test(s) && /\..*\./.test(s)) s = s.replace(/\./g, ' ');                    // "The.Matrix.1999.1080p"
  raw = s;
  for (i = 0; i < 5; i++) {                                                           // tags in front: [AR-SUB], |EN|, NF - , TR: ...
    m = s.match(RE_BR); if (m && /^\s*[\[{(|]\s*\d{3,4}\s*[\]})|]/.test(m[0])) m = null;
    if (m) z = m[0].replace(/[\[\]{}()|]/g, ' '); else { m = s.match(RE_TAG); if (!m || !/[A-Z]/.test(m[1])) break; z = m[1]; }
    if (!left(s.slice(m[0].length))) break;
    s = s.slice(m[0].length); if (!cut && isTag(z)) raw = s; else cut = true;           // an unknown one may be the title itself ("IT: Chapter Two", "[REC] 2"): asked in full as well
  }
  m = s.match(/^\s*[A-Za-z+][\w+ \-]{1,13}\|\s*(?=\S*[^\s\d]{2})/); if (m) { s = s.slice(m[0].length); cut = cut || (isTag(m[0].replace('|', '')) ? 2 : true); }   // "Kids | Bluey"
  m = s.match(/^\s*([A-Z0-9+]{2,8})[\-\u2013:](?=[^\s\d]{2})/); if (m && KNOWN.test(m[1])) { s = s.slice(m[0].length); cut = cut || 2; }   // "AR-Dune"
  function rest(x) {                                                                  // year, quality, season ... out of the way
    var yy = '', n, z, k;
    x = x.replace(RE_Q, ' ').replace(RE_ARW, ' ').replace(RE_ARW, ' ').replace(/[\[{][^\]}]*[\]}]/g, function (b) { var w = yr(b); if (w && /^[\[{]\s*\d{4}\s*[\]}]$/.test(b)) { yy = yy || w; } return ' '; });
    x = x.replace(/\(\s*((?:19|20)\d\d)(?:\s*[\-\u2013\/]\s*(?:\d{4})?)?\s*\)/g, function (b, w) { if (Number(w) <= maxY) { yy = w; return ' '; } return b; });
    x = x.replace(/\(([^()]*)\)/g, function (b, w, at) {
      if (at === 0 && /^\d+$/.test(w)) return ' ' + w + ' ';                           // "(500) Days of Summer"
      if (/^[A-Z0-9]{2,5}$/.test(trim(w)) || RE_PAR.test(w) || !/[^\s\d]/.test(w)) return ' '; inner.push(trim(w)); return ' ';
    });
    x = x.replace(/\u0631\u0645\u0636\u0627\u0646\s*((?:19|20)\d\d)/g, function (b, w) { yy = yy || w; return ' '; });   // "Ramadan 2022"
    for (k = 0; k < 4; k++) { z = x; if (/[a-z\u0600-\u06ff]/.test(x) || /[\-\u2013|,]\s*[A-Z0-9]+\s*$/.test(x)) x = x.replace(RE_END, ''); if (z === x) break; }   // not "THE LAST OF US"
    x = trim(x); if (!yy) { n = x.match(/^(.*\S)[\s\-\u2013|,.:\u2605]+((?:19|20)\d\d)\s*$/); if (n && Number(n[2]) <= maxY) { yy = n[2]; bare = trim(x); x = n[1]; } }
    x = x.replace(new RegExp('[' + SEPS + ']+', 'g'), ' ');
    if (series || /\bS\d{1,2}\s*E\d{1,4}\b/i.test(x)) x = x.replace(/\bS\d{1,2}(?:\s*E\d{1,4})?\b.*$/i, ' ').replace(/\b(?:season|saison|temporada)\s*\d+.*$/i, ' ')
      .replace(/(?:\u0627\u0644\u0645\u0648\u0633\u0645|\u0645\u0648\u0633\u0645|\u0627\u0644\u062c\u0632\u0621)\s+\S+/g, ' ').replace(/(^|\s)[\u062c\u0645]\s?\d{1,2}(?=\s|$)/g, ' ');
    return { s: trim(x), y: yy };
  }
  function add(q, y1) { q = trim(q); if (!q || !/[^\s\d]/.test(q) && !/\d/.test(q)) return; for (var j = 0; j < out.length; j++) if (norm(out[j].q) === norm(q) && out[j].y === y1) return; out.push({ q: q, y: y1, ar: AR_L.test(q) }); }
  function split(x, y1) {
    var a, l;
    if (AR_L.test(x) && /[A-Za-z\u00c0-\u024f]{2}/.test(x)) {                          // "The Crown - \u0627\u0644\u062a\u0627\u062c": each language on its own
      l = trim(x.replace(/[\u0600-\u06ff]+/g, ' ')); a = trim(x.replace(/[A-Za-z\u00c0-\u024f'\u2019&.]+/g, ' '));
      add(l, y1); a = arab(a); if (AR_L.test(a)) add(a, y1); return;
    }
    add(AR_L.test(x) ? arab(x) : x, y1);
  }
  function arab(x) {
    return trim(x.replace(/^\s*(?:\u0641\u064a\u0644\u0645|\u0641\u0644\u0645|\u0645\u0633\u0644\u0633\u0644|\u0628\u0631\u0646\u0627\u0645\u062c|\u0645\u0633\u0631\u062d\u064a\u0629|\u0627\u0646\u0645\u064a|\u0623\u0646\u0645\u064a|\u0643\u0631\u062a\u0648\u0646)(?:\s+(?=\S)|\s*$)/, ''));   // "film", "series" ... in front
  }
  if (cut) { full = rest(raw.replace(/^(\s*)[\[{(|]([^\]})|]*)[\]})|]/, '$1$2 ')); bare = ''; inner = []; }
  if (cut === true) split(full.s, full.y);                                            // the prefix may be part of the name: the whole name first
  m = rest(s); y = m.y; split(m.s, y);
  if (bare) split(bare, '');                                                          // "Wonder Woman 1984": the year may belong to the name
  if (series && /\s\d{1,2}$/.test(m.s)) split(m.s.replace(/\s\d{1,2}$/, ''), y);       // "Stranger Things 4"
  inner = inner.slice(0, 1); if (inner.length && inner[0].length > 2 && !/^(?:part|chapter|vol|season)/i.test(inner[0])) split(inner[0], y);   // "La Casa de Papel (Money Heist)"
  if (cut === 2) split(full.s, full.y);
  if (!out.length) { m = rest(raw.replace(/[\[\]{}|]/g, ' ')); split(m.s, m.y); }      // "[REC] (2007)"
  return out.slice(0, 4);
}
var ROM = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9' }, NUM = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  '\u0627\u0644\u0627\u0648\u0644': '1', '\u0627\u0644\u062b\u0627\u0646\u064a': '2', '\u0627\u0644\u062b\u0627\u0644\u062b': '3', '\u0627\u0644\u0631\u0627\u0628\u0639': '4', '\u0627\u0644\u062e\u0627\u0645\u0633': '5' };
var PART = /^(?:part|chapter|chapitre|volume|vol|\u0627\u0644\u062c\u0632\u0621|\u062c\u0632\u0621)$/;
/* one spelling for a name: small letters, no accents or punctuation, II = 2, "Part Two" = 2, the Arabic alef / ya / ta forms */
function norm(x) {
  var s = String(x || '').toLowerCase(), w, i, o = [];
  try { s = s.normalize('NFD'); } catch (e) {}
  s = s.replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064a')
    .replace(/\u00f8/g, 'o').replace(/\u00e6/g, 'ae').replace(/\u0153/g, 'oe').replace(/\u00df/g, 'ss').replace(/\u0142/g, 'l').replace(/\u0111/g, 'd').replace(/\u0131/g, 'i')
    .replace(/['\u2019\u2018`\u00b4\u00b7]/g, '').replace(/&/g, ' and ').replace(/[\u0000-\u002f\u003a-\u0060\u007b-\u00bf\u2000-\u2bff\u3000-\u303f\uff00-\uff0f\u060c\u061b\u061f]+/g, ' ');
  w = s.replace(/^\s+|\s+$/g, '').split(/\s+/);
  for (i = 0; i < w.length; i++) {
    if (i && ROM[w[i]]) w[i] = ROM[w[i]]; else if (i && PART.test(w[i - 1]) && NUM[w[i]]) w[i] = NUM[w[i]];
    if (/^\d+$/.test(w[i]) && o.length > 1 && PART.test(o[o.length - 1])) o.pop();       // "john wick chapter 4" = "john wick 4"
    o.push(w[i]);
  }
  return o.join(' ');
}
function noArt(n) { return n.replace(/^(?:the|a|an) /, ''); }
/* the entry that is this title: the same name (or, in the same year, a longer or shorter form of it); 0-1 year apart for a film,
 * inside its years for a series */
function pick(l, q, y, series) {
  var nq = norm(q), aq = noArt(nq), jq = nq.replace(/ /g, ''), best = null, bs = 0, same = 0, i, c, s, d, k, n, ns; y = Number(y) || 0;
  for (i = 0; i < l.length; i++) {
    c = l[i]; s = 0; ns = [c.n, c.n2];
    for (k = 0; k < 2; k++) {
      n = norm(ns[k]); if (!n) continue;
      s = Math.max(s, n === nq ? 60 : n.replace(/ /g, '') === jq ? 58 : noArt(n) === aq ? 50 : (n.indexOf(nq + ' ') === 0 && nq.length > 4 || nq.indexOf(n + ' ') === 0 && n.length > 4) ? 30 : 0);
    }
    if (!s) continue; c.s0 = s; if (s >= 58) same++;
    if (y && c.y) {
      d = series ? (y < c.y ? c.y - y : c.e && y > c.e ? y - c.e : 0) : Math.abs(y - c.y);
      if (d > 1 && !(series && s >= 58)) continue;
      if (s < 50 && d) continue;
      s += d === 0 ? 20 : d === 1 ? 10 : -30;
    } else if (s < 50) continue;                                                      // part of a name only counts with the right year
    if (s > bs) { bs = s; best = c; }
  }
  return best && (bs >= 50 || series && same === 1) ? best : null;                    // a series of that name with other years: only when it is the only one
}

/* ---- the sources ---- */
var SRC = {}, GAP = { tvmaze: 520, wiki: 260, wikidata: 260 };                        // TVmaze: about 20 calls in 10 s; Wikimedia: one after another
var PLAIN = /^(?:cinemeta|tvmaze)$/;                                                  // may be asked over http when https gets no answer (a TV that cannot check a certificate); never TMDB: its key
function srcOf(n) { return SRC[n] || (SRC[n] = { ok: 0, bad: 0, until: 0, next: 0, plain: 0 }); }
function fail(k) { var e = new Error(k); e.kind = k; return e; }
function ask(n, url, headers) {
  var s = srcOf(n), now = Date.now(), at = Math.max(now, s.next), first;
  if (s.until > now) return Promise.reject(fail('off'));
  s.next = at + (GAP[n] || 0);
  first = at > now ? new Promise(function (r) { setTimeout(r, at - now); }) : Promise.resolve();
  return first.then(function () {
    return new Promise(function (res, rej) {
      if (s.until > Date.now()) { rej(fail('off')); return; }
      if (s.plain) url = url.replace(/^https:/i, 'http:');
      var x = new XMLHttpRequest(), st = T.imStat(url), t0 = Date.now(), k;
      function lost(slow) {
        if (slow) st.slow++; else st.err++;
        if (!s.ok && PLAIN.test(n) && /^https:/i.test(url)) { s.plain = 1; ask(n, url, headers).then(res, rej); return; }
        if (!s.ok) s.plain = 0;
        s.bad++; if (s.bad >= 2) s.until = Date.now() + (s.ok ? 60000 : 300000);        // no answer twice in a row: leave it for a while
        rej(fail('net'));
      }
      st.n++; x.open('GET', url, true); x.timeout = 8000;
      for (k in headers) try { x.setRequestHeader(k, headers[k]); } catch (e) {}
      x.onload = function () {
        var j = null, ra;
        if (x.status === 200) { try { j = JSON.parse(x.responseText); } catch (e) {} }
        if (j || x.status === 404) { s.ok++; s.bad = 0; s.until = 0; st.ok++; st.ms += Date.now() - t0; res(j); return; }
        st.err++; ra = 0; try { ra = Number(x.getResponseHeader('Retry-After')) || 0; } catch (e2) {}
        s.until = Date.now() + (x.status === 401 ? 1800000 : x.status === 429 ? Math.max(ra * 1000, n === 'tvmaze' ? 12000 : 120000) : 60000);
        s.http = x.status; rej(fail('http'));
      };
      x.onerror = function () { lost(false); }; x.ontimeout = function () { lost(true); };
      x.send();
    });
  });
}
function hub(id, big) { return B.metahub + '/poster/' + (big ? 'medium' : 'small') + '/' + id + '/img'; }
function ttId(v) { var m = String(v == null ? '' : v).match(/\d{5,10}/); return m ? 'tt' + ('0000000' + m[0]).slice(-Math.max(7, m[0].length)) : ''; }
function endY(s) { var m = String(s || '').match(/(\d{4})\s*[\-\u2013]\s*(\d{4})?/); return m ? Number(m[2]) || 9999 : 0; }
function cinemeta(q, y, sr) {
  return ask('cinemeta', B.cinemeta + '/catalog/' + (sr ? 'series' : 'movie') + '/top/search=' + enc(q) + '.json').then(function (j) {
    var c = pick(((j && j.metas) || []).map(function (m) {
      return { n: m.name, y: Number(yr(m.releaseInfo || m.year)) || 0, e: sr ? endY(m.releaseInfo) || Number(yr(m.releaseInfo)) || 0 : 0, i: /^tt\d+$/.test(m.imdb_id || m.id) ? m.imdb_id || m.id : '', p: m.poster || '' };
    }).filter(function (m) { return m.i || m.p; }), q, y, sr);
    return c ? { s: 'Cinemeta', i: c.i, u: c.p && c.p.indexOf(B.metahub) !== 0 ? [c.p] : [] } : null;
  });
}
function tvmaze(q, y) {
  return ask('tvmaze', B.tvmaze + '/search/shows?q=' + enc(q)).then(function (j) {
    var c = pick((Array.isArray(j) ? j : []).map(function (r) { return (r && r.show) || {}; }).filter(function (s) { return s.name && (s.image || s.externals && s.externals.imdb); }).map(function (s) {
      return { n: s.name, y: Number(yr(s.premiered)) || 0, e: s.ended ? Number(yr(s.ended)) || 9999 : 9999, p: s.image && (s.image.medium || s.image.original) || '', i: ttId(s.externals && s.externals.imdb) };
    }), q, y, true);
    return c ? { s: 'TVmaze', i: c.i, u: c.p ? [c.p] : [], first: 1 } : null;
  });
}
function wiki(lang, q, y, sr) {
  var kind = lang === 'ar' ? (sr ? '\u0645\u0633\u0644\u0633\u0644' : '\u0641\u064a\u0644\u0645') : sr ? 'TV series' : 'film';
  return ask('wiki', B.wiki.replace('{l}', lang) + '/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=0&gsrlimit=6&gsrsearch=' + enc(q + ' ' + kind) +
    '&prop=pageimages%7Cpageprops%7Cdescription&piprop=thumbnail&pithumbsize=330&pilimit=6&pilicense=any&ppprop=wikibase_item', UAH).then(function (j) {
    var l = ((j && j.query && j.query.pages) || []).slice().sort(function (a, b) { return (a.index || 0) - (b.index || 0); }).map(function (p) {
      var par = (String(p.title).match(/\(([^)]*)\)\s*$/) || [])[1] || '', d = (p.description || '') + ' ' + par, film = /\b(?:film|movie)\b|\u0641\u064a\u0644\u0645|\u0641\u0644\u0645/i.test(d),
        tv = /\b(?:tv|television|series|serial|sitcom|anime|drama)\b|\u0645\u0633\u0644\u0633\u0644|\u0628\u0631\u0646\u0627\u0645\u062c/i.test(d);
      return { n: String(p.title).replace(/\s*\([^)]*\)\s*$/, ''), y: Number(yr(d)) || 0, e: sr ? 9999 : 0, ok: sr ? tv : film, th: p.thumbnail, w: p.pageprops && p.pageprops.wikibase_item };
    }).filter(function (p) { return p.ok && (p.w || p.th); }), c = pick(l, q, y, sr), th;
    if (!c) return null;
    th = c.th && c.th.source ? [c.th.source] : [];
    if (th.length && c.th.height > c.th.width || !c.w) return th.length ? { s: 'Wikipedia', i: '', u: th } : null;
    return imdbOf(c.w).then(function (v) { return v || th.length ? { s: 'Wikipedia', i: v, u: th } : null; }, function () { return th.length ? { s: 'Wikipedia', i: '', u: th } : null; });
  });
}
function imdbOf(q) {                                                                // Wikidata item -> IMDb id
  return ask('wikidata', B.wikidata + '/w/api.php?action=wbgetclaims&format=json&origin=*&property=P345&entity=' + enc(q), UAH).then(function (d) {
    var v = ''; try { v = d.claims.P345[0].mainsnak.datavalue.value; } catch (e) {} return /^tt\d+$/.test(v) ? v : '';
  });
}
function byTmdb(id, sr) {                                                           // the TMDB id from the title's details, without a key: Wikidata knows both ids
  return ask('wikidata', B.wikidata + '/w/api.php?action=query&format=json&origin=*&list=search&srlimit=1&srsearch=' + enc('haswbstatement:' + (sr ? 'P4983' : 'P4947') + '=' + id), UAH).then(function (j) {
    var q = j && j.query && j.query.search && j.query.search[0] && j.query.search[0].title; if (!/^Q\d+$/.test(q || '')) return null;
    return imdbOf(q).then(function (v) { return v ? { s: 'Wikidata', i: v, u: [] } : null; });
  });
}
function tkey() { return String(Store.get('tmdbKey', '') || '').replace(/\s+/g, ''); }
function tmdbGet(path, k) {
  k = k || tkey(); var jwt = /^eyJ/.test(k);                                           // the short API key goes in the address, the long access token in a header
  return ask('tmdb', B.tmdb + path + (jwt ? '' : (path.indexOf('?') < 0 ? '?' : '&') + 'api_key=' + enc(k)), jwt ? { Authorization: 'Bearer ' + k } : null);
}
function tmdb(q, y, sr, ar) {
  function go(year) {
    return tmdbGet('/search/' + (sr ? 'tv' : 'movie') + '?include_adult=false&language=' + (ar ? 'ar' : 'en-US') + (year ? '&year=' + year : '') + '&query=' + enc(q)).then(function (j) {
      var l = ((j && j.results) || []).filter(function (r) { return r.poster_path; }).map(function (r) {
        return { n: r.title || r.name, n2: r.original_title || r.original_name, y: Number(yr(r.release_date || r.first_air_date)) || 0, e: sr ? 9999 : 0, p: r.poster_path, b: r.backdrop_path || '', t: r.id };
      }), c = pick(l, q, y, sr);
      if (!c && l.length === 1 && y && l[0].y === Number(y)) c = l[0];                 // found under another of its names, in the right year
      return c ? { s: 'TMDB', p: c.p, b: c.b, t: c.t, u: [] } : null;
    });
  }
  if (sr || !y) return go('');
  return go(y).then(function (r) { return r || go(''); });
}
function tmdbId(id, sr) { return tmdbGet('/' + (sr ? 'tv' : 'movie') + '/' + id + '?language=en-US').then(function (j) { return j && j.poster_path ? { s: 'TMDB', p: j.poster_path, b: j.backdrop_path || '', t: id, u: [] } : null; }); }
/* the addresses of a found poster: for a tile, for the title page (big = 1) or for that page's background (big = 2: a wide picture
 * of the title first); servers known not to answer are left out */
function urls(r, big) {
  var l = [], h = r.i ? (big ? [hub(r.i, true), hub(r.i)] : [hub(r.i)]) : [];
  if (r.p) l.push(B.tmdbImg + (big ? 'w500' : 'w342') + r.p);
  l = r.first ? l.concat(r.u, h) : l.concat(h, r.u);
  if (big === 2) l = [r.b ? B.tmdbImg + 'w1280' + r.b : '', r.i ? B.metahub + '/background/medium/' + r.i + '/img' : ''].concat(l);
  l = l.filter(function (u) { if (!u) return false; if (!T.imDead(u)) return true; probe(T.hostName(u), u); return false; }).map(T.imVia); h = [];
  l.forEach(function (u) { h.push(u); if (/^https:/i.test(u)) h.push('http:' + u.slice(6)); });   // http right after, for a TV that refuses the server's certificate
  return h;
}

/* ---- one lookup: memory, disk, then the sources one after another; 4 titles at a time ---- */
var MEM = {}, PEND = {}, disk = null, saveT = 0, DAY = 864e5, RUN = 0, WAIT = [];
var F = Diag.find = { n: 0, hit: 0, none: 0, net: 0, by: {} };
function load() {
  if (!disk) disk = IDB.get('posters').then(function (d) { var m = d && d.v === 1 && d.m, k; if (m) for (k in m) if (m.hasOwnProperty(k) && !MEM[k]) MEM[k] = m[k]; });
  return disk;
}
function save() {
  clearTimeout(saveT); saveT = setTimeout(function () {
    var ks = Object.keys(MEM), m = {}; ks = ks.filter(function (k) { return !MEM[k].soft; });
    if (ks.length > 3000) ks.sort(function (a, b) { return MEM[b].t - MEM[a].t; }).splice(2600);
    ks.forEach(function (k) { m[k] = MEM[k]; }); IDB.set('posters', { v: 1, m: m });
  }, 4000);
}
function cached(k) { var e = MEM[k]; if (!e) return null; var age = Date.now() - e.t; return age >= 0 && age < (e.soft ? 180000 : e.r ? 60 * DAY : 5 * DAY) ? e : null; }
function pump() { while (RUN < 4 && WAIT.length) { RUN++; WAIT.shift()(); } }
var NO = {};                                                                         // asked in this run and not there: "source|kind|name|year"
function steps(it) {
  var sr = it.kind !== 'movie', qs = clean(it.name, sr), l = [], k = !!tkey(), y0 = yr(it.year), seen = {}, on;
  function step(src, q, y, s1, fn) {
    var n = src + '|' + (s1 ? 's' : 'm') + '|' + norm(q) + '|' + y;
    l.push(function () { return NO[n] ? Promise.resolve(null) : fn().then(function (r) { if (!r) NO[n] = 1; return r; }); });
  }
  on = it.oname ? clean(it.oname, sr) : [];
  on.forEach(function (o) { if (!qs.some(function (q) { return norm(q.q) === norm(o.q); })) qs.push(o); });   // the original name, when it is another one
  qs.forEach(function (q) { if (!q.y) q.y = y0; });
  if (it.imdb && ttId(it.imdb)) l.push(function () { return Promise.resolve({ s: 'IMDb', i: ttId(it.imdb), u: [] }); });
  if (it.tmdb) step(k ? 'tmdbid' : 'wdid', it.tmdb, '', sr, function () { return k ? tmdbId(it.tmdb, sr) : byTmdb(it.tmdb, sr); });
  qs = qs.filter(function (q) { var x = norm(q.q) + '|' + q.y; if (!norm(q.q) || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 5);
  if (k) qs.slice(0, 3).forEach(function (q) { step('tmdb', q.q, q.y, sr, function () { return tmdb(q.q, q.y, sr, q.ar); }); });
  qs.forEach(function (q, i) {
    if (q.ar) return; step('cinemeta', q.q, q.y, sr, function () { return cinemeta(q.q, q.y, sr); });
    if (sr && i < 2) step('tvmaze', q.q, q.y, sr, function () { return tvmaze(q.q, q.y); });
  });
  qs.filter(function (q) { return q.ar; }).slice(0, 2).forEach(function (q) { step('wiki', q.q, q.y, sr, function () { return wiki('ar', q.q, q.y, sr); }); });
  qs.filter(function (q) { return !q.ar; }).slice(0, 1).forEach(function (q) {
    if (q.y) step('cinemeta', q.q, q.y, !sr, function () { return cinemeta(q.q, q.y, !sr); });      // a mini-series listed as a film, or the other way round
    step('wiki', q.q, q.y, sr, function () { return wiki('en', q.q, q.y, sr); });
  });
  return { l: l, k: qs.length ? (sr ? 's' : 'm') + '|' + qs.map(function (q) { return norm(q.q) + '~' + q.y; }).join('/') + (it.imdb ? '|i' + it.imdb : '') + (it.tmdb ? '|t' + it.tmdb : '') : '' };
}
/* it: { kind, name, year, oname, imdb, tmdb, big, y1, o1 (year and original name before the details) }; alive(): false once its tile is gone. Gives { s: source, u: [addresses] } or null */
function find(it, alive) {
  var S0 = steps(it), k = S0.k;
  function out(r) { if (!r) return null; var u = urls(r, it.big); return u.length ? { s: r.s, u: u } : null; }
  if (!k) return Promise.resolve(null);
  return load().then(function () {
    var e = cached(k), o = e && out(e.r); if (o || e && !e.r || e && Date.now() - (e.no || 0) < 180000) return o;
    if (PEND[k]) { PEND[k].a.push(alive); return PEND[k].p.then(out); }
    var w = PEND[k] = { a: [alive], p: null }, p = w.p = new Promise(function (res) {
      WAIT.push(function () {
        function end(r, net, gone) {
          delete PEND[k]; RUN--;
          if (!gone) {
            if (!r && e && e.r) e.no = Date.now();                                     // found before, but its server does not answer now: kept
            else { MEM[k] = { t: Date.now(), r: r }; if (net) MEM[k].soft = 1; else save(); }
            if (r && it.o1 != null) MEM[steps({ kind: it.kind, name: it.name, year: it.y1, oname: it.o1 }).k] = MEM[k];   // found with the details' help: next time at once
          }
          res(r); setTimeout(pump, 0);
        }
        if (!w.a.some(function (f) { return !f || f(); })) { end(null, false, true); return; }        // every tile that asked is gone
        F.n++; var net = false;
        (function next() {
          var f = S0.l.shift();
          if (!f) { if (net) F.net++; else F.none++; end(null, net); return; }
          f().then(function (r) { if (r && urls(r, it.big).length) { F.hit++; F.by[r.s] = (F.by[r.s] || 0) + 1; end(r, false); } else { if (r) net = true; next(); } }, function () { net = true; next(); });
        })();
      });
      pump();
    });
    return p.then(out);
  });
}

/* wide pictures of a title for the moving background of its page (scenes.js): TMDB's own set (only with the key), a series'
 * episode stills and the title's background. Gives addresses; the caller drops those that do not load */
function stills(it, seasons) {
  return find(it).then(function () {
    var e = cached(steps(it).k), r = (e && e.r) || {}, sr = it.kind !== 'movie', id = it.tmdb || r.t || '', i = r.i || (it.imdb ? ttId(it.imdb) : ''), l = [];
    if (r.b) l.push(B.tmdbImg + 'w1280' + r.b);
    if (i) l.push(B.metahub + '/background/medium/' + i + '/img');
    if (i && sr && !r.b) (seasons || []).slice(0, 1).forEach(function (se) { se.eps.slice(0, 8).forEach(function (x) { if (x.num) l.push(B.eps + '/' + i + '/' + se.n + '/' + x.num + '/w780.jpg'); }); });
    if (!id || !tkey()) return l;
    return tmdbGet('/' + (sr ? 'tv' : 'movie') + '/' + id + '/images?include_image_language=null').then(function (j) {
      return ((j && j.backdrops) || []).filter(function (x) { return x.file_path && x.file_path !== r.b; }).slice(0, 8).map(function (x) { return B.tmdbImg + 'w1280' + x.file_path; }).concat(l);
    }, function () { return l; });
  }).then(function (l) { return l.map(T.imVia); }, function () { return []; });
}

/* ---- a picture server that stopped answering: asked once more in the background, with a long limit, over https and http. If a
 * picture does arrive, the server is used again (with the time it needs). Diag.probe keeps the result for the diagnostics page.
 * Only the server's name goes to the DNS check, and not when it is the account's own server. */
Diag.probe = {};
var PR = { q: [], on: false, seen: {} };
function getPic(url, ms) {
  return new Promise(function (res) {
    var x = new XMLHttpRequest(), t0 = Date.now(), done = false;
    function fin(o) { if (done) return; done = true; o.ms = Date.now() - t0; res(o); }
    try { x.open('GET', url, true); x.timeout = ms; try { x.responseType = 'arraybuffer'; } catch (e) {} } catch (e2) { fin({ e: 1 }); return; }
    x.onload = function () { var n = 0; try { n = x.response ? x.response.byteLength != null ? x.response.byteLength : x.response.length : 0; } catch (e) {} fin({ st: x.status, n: n }); };
    x.onerror = function () { fin({ e: 1 }); }; x.ontimeout = function () { fin({ slow: 1 }); };
    x.send();
  });
}
function secs(ms) { return ms < 1000 ? ms + ' ms' : (ms / 1000).toFixed(1) + ' s'; }
function said(o) { return o.slow ? '\u29d7 ' + secs(o.ms) : o.e ? '\u2717 ' + secs(o.ms) : o.st === 200 && o.n > 60 ? '\u2713 ' + Math.max(1, Math.round(o.n / 1024)) + ' KB ' + secs(o.ms) : 'HTTP ' + o.st + ' ' + secs(o.ms); }
function probe(h, url) {
  if (!h || !/^https?:/i.test(url) || PR.seen[h] && Date.now() - PR.seen[h].at < PR.seen[h].wait) return;
  PR.seen[h] = { at: Date.now(), wait: PR.seen[h] ? 1800000 : 300000, url: url }; PR.q.push(h); if (!PR.on) nextProbe();
}
function nextProbe() {
  if (!PR.q.length) { PR.on = false; return; } PR.on = true; setTimeout(probeOne, 3000);              // after the posters on screen
}
function probeOne() {
  var h = PR.q.shift(), url = PR.seen[h].url, d = Diag.probe[h] = { dns: '\u2026', https: '\u2026', http: '\u2026' }, m = url.match(/^(https?):\/\/([^\/?#]+)(.*)$/i), port = /:\d+$/.test(m[2]), one = m[1].toLowerCase(), two = one === 'https' ? 'http' : 'https', won = false;
  var dns = T.ownHost(h) ? Promise.resolve(d.dns = '-') : ask('dns', B.dns + '?type=A&name=' + enc(h)).then(function (j) {
    var a = ((j && j.Answer) || []).filter(function (x) { return /^\d+\.\d+\.\d+\.\d+$/.test(x.data); }); d.dns = a.length ? a[0].data : j && j.Status === 3 ? '\u2717 NXDOMAIN' : '\u2717';
  }, function () { d.dns = '?'; });
  function go(sc) {
    if (sc !== one && port && !/:(80|443)$/.test(m[2])) { d[sc] = '-'; return Promise.resolve(null); }      // another port: only the scheme it was given with
    return getPic(sc + '://' + (sc !== one ? m[2].replace(/:\d+$/, '') : m[2]) + m[3], 45000).then(function (o) { d[sc] = said(o); return o.st === 200 && o.n > 60 ? { sc: sc, ms: o.ms } : null; });
  }
  function got(r) { if (r && !won) { won = true; T.imRevive(h, r.sc, r.ms); } }         // the first that brings the picture
  Promise.all([go(one).then(got), go(two).then(got), dns]).then(nextProbe, nextProbe);
}

/* ---- the TMDB key page ---- */
function validKey(k) { return /^[0-9a-f]{32}$/i.test(k) || /^eyJ[\w\-]+\.[\w\-]+\.[\w\-]+$/.test(k); }
function forget() { Object.keys(MEM).forEach(function (k) { if (!MEM[k].r) delete MEM[k]; }); NO = {}; SRC.tmdb = null; save(); }   // titles not found so far are asked again
T.Posters = {
  on: function () { return Prefs.posters !== false; }, find: find, stills: stills, probe: probe, clean: clean, isTag: isTag, norm: norm, pick: pick, forget: forget, src: SRC, hasKey: function () { return !!tkey(); },
  keyForm: function (back) {
    T.showFields({
      title: 'TMDB', note: t('tmdbHelp'), fields: [['tmdbKey', t('tmdbKey'), 'API Key', Store.get('tmdbKey', '')]],
      save: function (v) { var k = v.tmdbKey.replace(/\s+/g, ''); if (k && !validKey(k)) return t('tmdbBad'); Store.set('tmdbKey', k); forget(); },
      test: function (v) {
        var k = v.tmdbKey.replace(/\s+/g, ''); if (!validKey(k)) return Promise.reject(new Error(t('tmdbBad'))); SRC.tmdb = null;
        return tmdbGet('/configuration', k).then(function (j) { if (!j) throw new Error(t('tmdbBad')); return t('tmdbOk'); }, function (e) { var bad = e && e.kind === 'http'; SRC.tmdb = null; throw new Error(t(bad ? 'tmdbBad' : 'errNet')); });
      },
      back: back
    });
  }
};
})();
