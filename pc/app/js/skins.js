/* The other looks of the app (Settings > Look). 'classic', the original one, is not here: without a look this file only listens.
 *   night   a dark room: black, large type, and only the chosen thing is lit
 *   bars    the TV test card: every section has its own colour and keeps it on all its screens
 *   poster  old cinema: posters on the wall, tickets as buttons
 *   glass   frosted glass over the Nile at dusk; what you choose is a clear white slab
 *   marble  a cinema palace of the thirties: green marble, inlaid brass, arches; what you choose is a brass plate
 *   silk    pearl satin and ruqaa writing; what you choose is a satin ribbon
 * css/skins.css holds the styles. Here is what needs other markup than the classic look: the home screen, the live list, the title's
 * page (names that are made to fit, without the "EN - ... FHD" around them) and the frame around the small live picture.
 * The ids, data-act values and keys are the same as in the classic look, so the rest of the app works without knowing about looks.
 * In Arabic the lists are on the right, in English everything is mirrored. */
(function () {
'use strict';
var T = window.__tv, M = T.M, S = T.S, Store = T.Store, Nav = T.Nav, L = T.live, esc = T.esc, el = T.el, t = T.t, $ = T.$, html = document.documentElement;
(function () {
  var AR = {
    skin: 'شكل البرنامج', skinNote: 'سبع أشكال للبرنامج كله. تقدر تبدّل بينهم في أي وقت، وحساباتك ومفضلتك زي ما هي.', skinPick: 'اختيار',
    sk_classic: 'الأصلي', sk_night: 'ليل', sk_bars: 'أشرطة', sk_poster: 'أفيش', sk_glass: 'زجاج', sk_marble: 'رخام', sk_silk: 'حرير',
    skd_classic: 'الكحلي والسماوي', skd_night: 'أسود هادي، واللي واقف عليه بينوّر', skd_bars: 'لون ثابت لكل قسم', skd_poster: 'أفيشات سينما وتذاكر',
    skd_glass: 'النيل وقت الغروب ورا زجاج', skd_marble: 'رخام أخضر ونحاس زي سينمات زمان', skd_silk: 'ساتان لؤلؤي وخط رقعة',
    chT: 'القنوات', newT: 'وصل جديد', favT: 'في المفضلة', until: 'لحد %1',
    ofN: '%1 من %2', left: 'فاضل %1', stopped: 'وقفت عند «%1»', lastChn: 'آخر قناة: %1', resumeAt: 'استكمال من %1', catsT: 'التصنيفات', hubEmpty: 'أهلاً بك', hubEmpty2: 'اللي هتتفرج عليه هيتعلّق هنا',
    acOf: 'حساب %1', setIn: ['الصورة والصوت', 'الترجمة', 'شكل البرنامج', 'النسخة الاحتياطية']
  }, EN = {
    skin: 'Look', skinNote: 'Seven looks for the whole app. Change it whenever you like; your accounts and favorites stay as they are.', skinPick: 'Choose',
    sk_classic: 'Original', sk_night: 'Night', sk_bars: 'Bars', sk_poster: 'Poster', sk_glass: 'Glass', sk_marble: 'Marble', sk_silk: 'Silk',
    skd_classic: 'Navy and cyan', skd_night: 'Quiet black; what you choose lights up', skd_bars: 'One colour for each section', skd_poster: 'Cinema posters and tickets',
    skd_glass: 'The Nile at dusk behind glass', skd_marble: 'Green marble and brass arches', skd_silk: 'Pearl satin and handwriting',
    chT: 'Channels', newT: 'New', favT: 'In your favorites', until: 'Until %1',
    ofN: '%1 of %2', left: '%1 left', stopped: 'You stopped at “%1”', lastChn: 'Last channel: %1', resumeAt: 'Resume at %1', catsT: 'Categories', hubEmpty: 'Welcome', hubEmpty2: 'What you watch will hang here',
    acOf: 'Account %1', setIn: ['Picture and sound', 'Subtitles', 'Look of the app', 'Backup']
  }, k;
  for (k in AR) T.I18N.ar[k] = AR[k]; for (k in EN) T.I18N.en[k] = EN[k];
})();
function id() { return T.skinId(); }
function on() { return !!id(); }
function mat() { return id() === 'glass' || id() === 'marble' || id() === 'silk'; }           // the three made of a material share their pages
function ar() { return T.getLang() === 'ar'; }
function f1(k, a, b) { return String(t(k)).replace('%1', function () { return a; }).replace('%2', function () { return b; }); }
function cut(s, n) { s = String(s); if (s.length <= n) return s; var i = s.lastIndexOf(' ', n); return s.slice(0, i > n * .6 ? i : n) + '\u2026'; }     // by hand: in a line of two directions the browser drops the beginning of the name
/* a name inside a sentence keeps its own direction. By embedding, not with the newer isolates (U+2068): the browser of the TV (Chromium 69) does not know those and
 * wrote "beIN SPORTS 1 HD" backwards after an Arabic word */
function iso(x) { var m = /[A-Za-z\u00c0-\u024f]|[\u0590-\u08ff\ufb1d-\ufdfc\ufe70-\ufefc]/.exec(x); return (m && m[0] > '\u058f' ? '\u202b' : '\u202a') + x + '\u202c'; }
function and(l) { return l.filter(Boolean).join(ar() ? '، ' : ', '); }

/* ---- icons (24 x 24 strokes; the look's own line style is in the css) ---- */
var P = {
  tv: '<path d="M8 2.5l4 4 4-4"/><rect x="2.5" y="6.5" width="19" height="13"/><path d="M8 22.5h8"/>',
  film: '<rect x="3" y="3" width="18" height="18"/><path d="M8 3v18M16 3v18M3 8h5M3 16h5M16 8h5M16 16h5"/>',
  series: '<path d="M7 2.5h10M5 6.5h14"/><rect x="3" y="10.5" width="18" height="11"/><path d="M10.5 13.5v5l4-2.5z"/>',
  heart: '<path d="M12 20.5l-8.2-8.2a5 5 0 0 1 7.1-7.1l1.1 1.1 1.1-1.1a5 5 0 0 1 7.1 7.1z"/>',
  gear: '<path d="M2.5 6h9M17.5 6h4M2.5 12h2M10.5 12h11M2.5 18h10M18.5 18h3"/><circle cx="14.5" cy="6" r="2.6"/><circle cx="7.5" cy="12" r="2.6"/><circle cx="15.5" cy="18" r="2.6"/>',
  swap: '<path d="M4 8.5h15M14.5 4l4.5 4.5-4.5 4.5M20 15.5H5M9.5 11L5 15.5 9.5 20"/>',
  shield: '<path d="M12 2.8L20 6v6c0 4.6-3.2 7.8-8 9.4-4.8-1.6-8-4.8-8-9.4V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>', back: '<path d="M9 5l-5 5 5 5"/><path d="M4 10h10a5.5 5.5 0 0 1 0 11h-3"/>', search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  restart: '<path d="M4.5 4.5v5h5"/><path d="M4.9 9.5A8 8 0 1 1 4 13"/>', pp: '<path d="M3.5 5v14l9-7zM16 5v14M20.5 5v14"/>',
  star: '<path d="M12 3l2.7 5.9 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.7l6.3-.8z"/>'
};
function ic(n, size, full) { return '<svg class="si" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="' + (full ? 'currentColor' : 'none') + '" stroke="currentColor" aria-hidden="true">' + P[n] + '</svg>'; }
var KEY = { '⟲': 'back', '▶❚❚': 'pp' };
function key(x) { return KEY[x] ? ic(KEY[x], 30) : x; }
function keys(l) { return '<div class="keys">' + l.map(function (x) { return '<span class="kk"><b class="k ' + x[0] + '">' + key(x[1]) + '</b>' + esc(x[2]) + '</span>'; }).join('') + '</div>'; }

/* ---- words: times and counts as they are said ---- */
function dur(min) {
  var h = Math.floor(min / 60), m = Math.round(min % 60), a = [];
  if (!ar()) return (h ? h + ' h' : '') + (h && m ? ' ' : '') + (m || !h ? m + ' min' : '');
  if (h) a.push(h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? h + ' ساعات' : h + ' ساعة');
  if (m || !h) a.push(m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m > 2 && m <= 10 ? m + ' دقايق' : m + ' دقيقة');
  return a.join(' و');
}
var WORD = { ch: ['قناة', 'قناتين', 'قنوات', 'channel'], cat: ['قسم', 'قسمين', 'أقسام', 'category'], item: ['عنصر', 'عنصرين', 'عناصر', 'item'], movie: ['فيلم', 'فيلمين', 'أفلام', 'movie'], series: ['مسلسل', 'مسلسلين', 'مسلسلات', 'series'] };
function cnt(n, w) {
  w = WORD[w]; if (!ar()) return n + ' ' + (n === 1 || w[3] === 'series' ? w[3] : w[3] === 'category' ? 'categories' : w[3] + 's');
  return n === 1 ? w[0] : n === 2 ? w[1] : n + ' ' + (n % 100 > 2 && n % 100 < 11 ? w[2] : w[0]);
}
function part(d, o) { try { return d.toLocaleDateString(ar() ? 'ar-EG-u-nu-latn' : 'en-GB', o); } catch (e) { return ''; } }
function date(d) { return part(d, { weekday: 'long' }) + ' ' + part(d, { day: 'numeric' }) + ' ' + part(d, { month: 'long' }); }

/* ---- big type that fits: the width of a text in em, measured once per text and font ---- */
var cx = document.createElement('canvas').getContext('2d'), EM = {}, EMN = 0, FONT = { night: '700 100px Alexandria', bars: "700 100px 'IBM Plex Sans Arabic'", poster: '400 100px Lalezar', glass: '800 100px Zain', marble: "600 100px 'Reem Kufi'", silk: "700 100px 'Aref Ruqaa'" }, ELM = "700 100px 'El Messiri'";
function wid(s, f) { f = f || FONT[id()]; var k = f + s; if (EM[k] === undefined) { if (++EMN > 600) { EM = {}; EMN = 0; } cx.font = f; EM[k] = cx.measureText(s).width / 100; } return EM[k]; }
function one(s, w, max, min, f) { return Math.max(min, Math.min(max, Math.floor(w / Math.max(0.1, wid(s, f))))); }        // size for one line
function lines(s, em) { var a = String(s).split(/\s+/), n = 1, x = 0, sp = wid('a a') - wid('aa'), i, q; for (i = 0; i < a.length; i++) { q = wid(a[i]); if (x && x + sp + q > em) { n++; x = q; } else x += (x ? sp : 0) + q; if (q > em) n += 9; } return n; }
function many(s, w, max, min, n) { var p; for (p = max; p > min; p -= 4) if (lines(s, w / p) <= n) return p; return min; }                   // size for up to n lines

/* ---- a title without what providers write around it: "NF - Story 36 (1996) HD" -> "Story 36" + NF, 1996, HD. Only when all the rest is
 * language, quality or year; otherwise the name stays whole ---- */
function name(n, series) {
  n = String(n); var c = T.Posters.clean(n, series), q = c && c[0] && c[0].q, i = q ? n.indexOf(q) : -1, tags, k; if (i < 0 || q === n) return { t: n, tags: [] };
  tags = (n.slice(0, i) + ' ' + n.slice(i + q.length)).split(/[\s\[\](){}|\-\u2013\u2014:\u2022,._\u200e\u200f]+/).filter(Boolean);
  for (k = 0; k < tags.length; k++) if (!/^(19|20)\d\d$/.test(tags[k]) && !T.Posters.isTag(tags[k])) return { t: n, tags: [] };
  return { t: q, tags: tags };
}
function meta(l) {                                                                    // the small line of a title's page
  return l.map(function (x) {
    var r = /^★ /.test(x); return '<span' + (r ? ' class="mrt"' : '') + '>' + (r ? ic('star', 30, 1) + esc(x.slice(2)) : esc(len(x))) + '</span>';
  }).join('');
}
function len(x) { var m = String(x || '').match(/^(?:(\d+):)?(\d{1,2}):(\d\d)$/); return m ? dur((Number(m[1]) || 0) * 60 + Number(m[2])) : String(x || ''); }
function btn(x, fav) {
  var l = x.l.replace(/^[▶↺♥♡]\s*/, ''), a = x.a; if (a === 'resume') l = f1('resumeAt', l.split(' ').pop()); else if (a === 'playep' && l.indexOf(t('resume')) !== 0) l = t('play') + ' ' + l;
  return '<i class="bi">' + ic(a === 'fav' ? 'heart' : /^↺/.test(x.l) ? 'restart' : 'play', 38, a === 'fav' ? fav : !/^↺/.test(x.l)) + '</i><span>' + esc(l) + '</span>';
}

/* ======================================================================
 * the title's page: the name made to fit, the text and the episodes in one column
 * ==================================================================== */
var DW = { night: [1060, 148, 60, 96, 56], bars: [652, 150, 56, 92, 48], poster: [1180, 290, 110, 190, 84], glass: [752, 132, 58, 80, 44], marble: [700, 148, 60, 86, 46], silk: [740, 188, 72, 112, 54] };                     // width, one line max / two lines min, for a series max / min
function title(s, it) {
  var ser = it.kind === 'series', h = s.querySelector('h1'), d = DW[id()], x = h.textContent, col = el('div', 'dcol'), px, two = false, w = id() === 'poster' && ser ? 900 : d[0], max = ser ? d[3] : d[1], min = ser ? d[4] : d[2];
  html.setAttribute('data-dk', ser ? 'series' : 'movie');
  if (id() === 'bars') { px = many(x, w, max, min, 2); if (px === min) px = Math.max(ser ? 40 : 46, many(x, w, min, 40, 3)); }
  else { px = one(x, w, max, 40); if (px < min * 1.45) { px = many(x, w, Math.round(max * 0.62), min, 2); two = lines(x, w / px) > 1; } }
  h.style.fontSize = px + 'px'; h.classList.toggle('two', two);
  [].slice.call(s.querySelectorAll('.dinfo,.dseas,.deps')).forEach(function (n) { col.appendChild(n); }); s.insertBefore(col, s.querySelector('.hint'));
  if (id() === 'glass') { var c = el('canvas', 'fz'); c.width = 160; c.height = 90; col.insertBefore(c, col.firstChild); c.style.left = -col.offsetLeft + 'px'; c.style.top = -col.offsetTop + 'px'; c.style.width = T.cw() + 'px'; }
}
/* glass over a picture: the picture itself, drawn tiny and softened step by step, lies in the panel where the panel is (the TV's browser
 * has no backdrop filter, and a blur filter is slow there) */
function frost(im) {
  var c = $('#s-detail .fz'), W = T.cw(), w = im.naturalWidth, h = im.naturalHeight, k, g, i, a = [[16, 9], [40, 23], [80, 45], [160, 90]], t = frost.c = frost.c || [], src = im, r; if (!c || !w || id() !== 'glass') return;
  g = c.getContext('2d'); if (w < h * 1.1) { g.clearRect(0, 0, 160, 90); return; } k = Math.max(W / w, 1080 / h); r = [(w - W / k) / 2, (h - 1080 / k) / 2, W / k, 1080 / k];
  try { for (i = 0; i < a.length; i++) { if (i === 3) { g.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, 160, 90); break; } t[i] = t[i] || el('canvas'); t[i].width = a[i][0]; t[i].height = a[i][1]; t[i].getContext('2d').drawImage(src, r[0], r[1], r[2], r[3], 0, 0, a[i][0], a[i][1]); src = t[i]; r = [0, 0, a[i][0], a[i][1]]; } } catch (e) {}
}
document.getElementById('s-detail').addEventListener('load', function (e) {          // only a poster was found for the wide picture: shown upright, not blown up
  var im = e.target, b = im.parentNode; if (on() && b && /\bdback\b/.test(b.className)) { b.classList.toggle('port', im.naturalWidth < im.naturalHeight * 1.1); b.classList.add('got'); frost(im); }
}, true);
document.addEventListener('load', function (e) { if (on() && e.target.parentNode && e.target.parentNode.id === 'dscene') frost(e.target); }, true);   // the pictures of the moving background

/* ======================================================================
 * the live list
 * ==================================================================== */
var GEO = {                                                                          // row height, height of the list, extra height of the chosen channel / category, rows above it
  night: { rh: 72, vh: 778, cv: 764, foc: 130, cf: 44, pin: 3, w: 566, max: 88, min: 32 },
  bars: { rh: 84, vh: 744, cv: 700, foc: 72, cf: 28, pin: 3, w: 540, max: 60, min: 34 },
  poster: { rh: 80, vh: 746, cv: 680, foc: 106, cf: 40, pin: 3, w: 490, max: 80, min: 34 },
  glass: { rh: 84, vh: 744, cv: 692, foc: 72, cf: 20, pin: 3, w: 470, max: 46, min: 30 },
  marble: { rh: 90, vh: 690, cv: 650, foc: 60, cf: 20, pin: 2, w: 480, max: 44, min: 28 },
  silk: { rh: 88, vh: 764, cv: 724, foc: 60, cf: 20, pin: 3, w: 470, max: 48, min: 30 }
};
function wide() { return T.cw() - 1920; }                                             // phones wider than 16:9 give the list the extra width
function pick(r, c, ds) {
  var d = Math.min(3, ds), G = GEO[id()], b; if (r.__k === d) return; r.classList.remove('d' + r.__k); r.classList.add('d' + d);
  if (d === 0 || r.__k === 0) { b = r.querySelector('b'); if (b) b.style.fontSize = d ? '' : one(b.textContent, G.w + wide(), r.__cat && !mat() ? Math.round(G.max * 0.72) : G.max, G.min, id() === 'silk' ? ELM : '') + 'px'; }
  r.__k = d;
}
function row(c) {
  var r = el('div', 'lr'); r.innerHTML = '<span class="ln">' + esc(c.number) + '</span><span class="lt"><b dir="auto">' + esc(c.name) + '</b><em class="ev" dir="auto">' + L.ev(c) + '</em>' + (mat() ? '<i class="pb"><u style="width:' + L.pct(c).toFixed(0) + '%"></u></i>' : '') + '</span><span class="lf">' + (L.isFav(c) ? ic('heart', 26, 1) : '') + '</span>';
  if (!L.fresh(S.epg[c.id])) L.rowEpg(c, r); return r;
}
function cat(c, i) {
  var r = el('div', 'lr lc' + (i === S.catIdx ? ' on' : '')); r.__cat = 1;
  r.innerHTML = '<span class="lt"><b dir="auto">' + esc(String(c.title).replace(/^★ /, '')) + '</b></span><span class="lq">' + (c.id === 'fav' ? L.favCount() : c.count) + '</span>'; return r;
}
function head(a, n) {                                                                 // the category, the next two, and "12 of 300"
  var i = S.catIdx, c = S.cats[i], h, tot = S.list.length, at = $('#chBox') && S.zone !== 'cat' ? T.focusAt() + 1 : 0, few = id() === 'bars', j;
  function tab(x, j, cls) { return '<span class="tb ' + cls + '" data-cat="' + j + '" dir="auto">' + esc(x) + '</span>'; }
  function nm(j) { return String(S.cats[j].title).replace(/^★ /, ''); }
  if (S.zone === 'cat') h = tab(t('catsT'), -1, 'on');
  else if (S.query) h = tab(t('results') + ': ' + S.query, -1, 'on');
  else h = c ? tab(nm(i), -1, 'on') + (S.cats[i + 1] ? tab(nm(i + 1), i + 1, '') : '') + (S.cats[i + 2] ? tab(nm(i + 2), i + 2, '') : '') : '';
  if (mat() && c && S.zone !== 'cat' && !S.query) for (j = i + 3; j < i + 6 && S.cats[j]; j++) h += tab(nm(j), j, '');
  if (a.__h !== h) { a.__h = h; a.innerHTML = h; while (a.children.length > 1 && a.scrollWidth > a.clientWidth + 2) a.removeChild(a.lastChild); }   // only whole names of the next categories
  n.textContent = S.zone === 'cat' ? (few ? i + 1 + '/' + S.cats.length : f1('ofN', i + 1, S.cats.length)) : tot ? (few ? at + '/' + tot : f1('ofN', at, tot)) : '';
}
function hm(x) { return L.hm(x); }
function now(box, c, cur, up) {
  var n = Date.now() / 1000, span = cur && cur.stop > cur.start, pct = span ? Math.max(0, Math.min(100, (n - cur.start) / (cur.stop - cur.start) * 100)) : 0, left = span ? Math.max(1, Math.ceil((cur.stop - n) / 60)) : 0, h = '', logo = c.logo ? T.imgTag(c.logo, '') : '', x = cur ? cur.name : c.name, i, l, w, tot, px;
  var line = '<div class="np"' + (span ? '' : ' style="visibility:hidden"') + '><u style="width:' + pct.toFixed(1) + '%"></u></div>', G = { night: [660, 56, 34], bars: [660, 56, 34], poster: [640, 92, 44], glass: [760, 64, 36], marble: [740, 62, 36], silk: [740, 74, 40] }[id()];
  px = one(x, G[0], cur && cur.desc && cur.desc.length > 75 ? Math.min(G[1], 72) : G[1], G[2]);
  h = '<div class="nh">' + (logo ? '<span class="ng">' + logo + '</span>' : '') + '<b class="nt" dir="auto" style="font-size:' + px + 'px">' + esc(x) + '</b><span class="nm">' + esc(left ? f1('left', dur(left)) : cur ? '' : L.genre(c)) + '</span></div>';
  if (id() === 'night') h = line + h; else if (id() === 'poster' || mat()) h += line;
  if (cur && cur.desc) h += '<p class="nd" dir="auto">' + esc(cur.desc) + '</p>';
  else if (!cur) h += '<p class="nd">' + esc(S.epg[c.id] ? t('noEpg') : '…') + '</p>';
  if (id() === 'bars' && span) {                                                      // the evening as blocks, as wide as they are long; the red line is now
    l = [cur].concat(up.filter(function (e) { return e.stop > e.start; }).slice(0, 2)); w = l.map(function (e) { return Math.max(38, Math.min(150, (e.stop - e.start) / 60)); }); tot = w.reduce(function (a, b) { return a + b; }, 0);
    h += '<div class="tl">' + l.map(function (e, j) { return '<div class="tb1' + (j ? '' : ' on') + '" style="flex-grow:' + (w[j] / tot * 100).toFixed(1) + '"><i>' + hm(e.start) + '</i><b dir="auto">' + esc(e.name) + '</b>' + (j ? '' : '<u style="width:' + pct.toFixed(1) + '%"></u>') + '</div>'; }).join('') + '</div>';
  } else if (up.length) { h += '<div class="nn">'; for (i = 0; i < Math.min(2, up.length); i++) h += '<div class="n1"><i>' + (up[i].start ? hm(up[i].start) : '') + '</i><b dir="auto">' + esc(up[i].name) + '</b></div>'; h += '</div>'; }
  box.innerHTML = h;
}
function livePage() {
  var K = keys([['', 'OK', t('play')], ['r', '●', t('fav')], ['g', '●', t('search')], ['y', '●', t('accts')], ['b', '●', t('reload')]].concat(T.isTizenAV() ? [['', '▶❚❚', t('smHint')]] : []).concat([['', '⟲', t('back')]])), SB = '<div class="search sbx" id="searchBox"><span class="ic">' + ic('search', 34) + '</span><input id="q" type="text" autocomplete="off" placeholder="' + esc(t('searchPh')) + '"></div>', BX = '<div class="bx"><div id="chBox"></div><div id="catBox" style="height:' + GEO[id()].cv + 'px"></div></div>';
  if (mat()) return '<div class="bk"><div class="bl"><div class="bh"><b class="blt">' + esc(t('chT')) + '</b><span class="bcn" id="chcount"></span><span class="sic search">' + ic('search', 34) + '</span><b id="clock" dir="ltr"></b></div><div class="tabs" id="cattitle"></div>' + SB + BX + '</div><div class="bp"><div class="now" id="now"></div></div></div><div class="crs"><i></i><i></i><i></i><i></i></div><span id="datev"></span>' + K;
  return '<div class="bk"><div class="bl"><div class="bh"><div class="tabs" id="cattitle"></div><span class="bcn" id="chcount"></span><span class="sic search">' + ic('search', 34) + '</span></div>' +
    SB + BX + '</div>' +
    '<div class="bp"><div class="bt"><span id="datev"></span><b id="clock"></b></div><div class="now" id="now"></div></div></div>' +
    K;
}
function live() {
  var G = GEO[id()]; return { html: livePage, row: row, cat: cat, now: now, head: head, rh: G.rh, vh: G.vh, cv: G.cv, o: { foc: G.foc, pin: G.pin, pick: pick }, co: { foc: G.cf, pin: G.pin, pick: pick } };
}

/* the page around the small picture. The picture itself is under the page and the page leaves its place open, so the ground is
 * four pieces around that place */
var fr = el('div', '', '<i></i><i></i><i></i><i></i>'), strip = el('div', '', ['live', 'movie', 'series', 'fav', 'acc', 'set', 'vpn'].map(function (x) { return '<i class="s-' + x + '"></i>'; }).join(''));
fr.id = 'fr'; strip.id = 'strip'; $('#app').insertBefore(fr, $('#stage')); $('#app').insertBefore(strip, $('#s-accounts'));
function frame() {
  var p = T.PREV, W = T.cw(), m = mat(), fl = m && id() !== 'marble' && !ar(), h = m ? Math.max(1080, Math.round(W * 9 / 16)) : 1080, y0 = (h - 1080) / 2, x = fl ? W - p.x - p.w : p.x, R = 40, cr = $('#s-browse .crs'),
    b = [[0, 0, W, p.y], [0, p.y + p.h, W, 1080 - p.y - p.h], [0, p.y - 1, x, p.h + 2], [x + p.w, p.y - 1, W - x - p.w, p.h + 2]];   // 1 px over the others: no thin lines when the page is scaled
  function put(n, r) { var s = n.style; s.left = r[0] + 'px'; s.top = r[1] + 'px'; s.width = r[2] + 'px'; s.height = r[3] + 'px'; s.backgroundPosition = -r[0] + 'px ' + (-r[1] - y0) + 'px'; s.backgroundSize = W + 'px ' + h + 'px'; }
  [].slice.call(fr.children).forEach(function (n, i) { put(n, b[i]); }); fr.style.width = W + 'px'; fr.style.transform = fl ? 'scaleX(-1)' : '';       // in English the ground is mirrored like the page
  if (cr && id() === 'glass') { cr.style.transform = fr.style.transform; [].slice.call(cr.children).forEach(function (n, i) { put(n, [i % 2 ? x + p.w - R : x, i < 2 ? p.y : p.y + p.h - R, R, R]); }); }   // the picture's round corners: four small pieces of the ground over it
}
/* which section the screen belongs to: its colour in the bars look */
function screen(n) {
  if (!on()) return;
  var k = n === 'browse' || n === 'full' ? 'live' : n === 'lib' ? M.L.kind : n === 'detail' ? (M.Dt.it || {}).kind : n === 'vod' ? ((M.V.ctx || {}).item || {}).kind : n === 'rows' ? 'fav' : n === 'settings' ? (M.St.vpn ? 'vpn' : 'set') : n === 'hub' ? 'hub' : 'acc';
  html.setAttribute('data-sec', k || 'live'); if (n === 'browse') frame();
}

/* ======================================================================
 * the home screen
 * ==================================================================== */
var SEC = [['live', 'hubLive', 'tv'], ['movie', 'hubMovies', 'film'], ['series', 'hubSeries', 'series'], ['fav', 'hubFavs', 'heart'], ['accounts', 'switchAcc', 'swap'], ['settings', 'settingsT', 'gear'], ['vpn', '', 'shield']];
function lab(x) { return x[1] ? t(x[1]) : 'VPN'; }
var H = { news: {}, wide: {} };
function news() {                                                                     // what the library last showed as "recently added" (nothing is asked from the server here)
  var a = Store.get('new_movie_' + S.acc.id, null) || [], b = Store.get('new_series_' + S.acc.id, null) || [], l = [], i; for (i = 0; i < 8; i++) { if (a[i]) l.push(a[i]); if (b[i] && i < 3) l.push(b[i]); }
  l.forEach(function (x) { H.news[x.kind + ':' + x.id] = x; }); return l;
}
function item(k) { return H.news[k]; }
function pcard(x, resume) {
  var pg = resume && x.d ? Math.min(100, Math.round(x.t / x.d * 100)) : 0;
  return '<div class="hp f" data-act="' + (resume ? 'resume' : 'title') + '" data-key="' + esc(resume ? x.key : x.kind + ':' + x.id) + '"><div class="hpi"><span class="hpt" dir="auto">' + esc(name(x.name, x.kind === 'series').t) + '</span>' + T.imgTag(x.poster, 'w342', null, M.picInfo(x)) + '</div>' + (resume ? '<div class="hpb"><u style="width:' + pg + '%"></u></div>' : '') + '</div>';
}
function wall(hist, n) {
  var l = hist.slice(0, n), w = l.length ? [] : news().slice(0, n), h = l.map(function (x) { return pcard(x, 1); }).join('') + w.map(function (x) { return pcard(x, 0); }).join('');
  return h ? '<div class="hw"><div class="hwt">' + esc(t(l.length ? 'continueW' : 'added')) + '</div><div class="hwl">' + h + '</div></div>' : '';
}
function lastOf(kind) { var l = M.Hist.all(), i; for (i = 0; i < l.length; i++) if (l[i].kind === kind) return l[i]; return null; }
function leftOf(e) { return e && e.d > e.t ? f1('left', dur(Math.max(1, Math.round((e.d - e.t) / 60000)))) : ''; }
function epOf(e) { return e && e.ep ? t('season') + ' ' + e.ep.season + ' ' + t('episode') + ' ' + e.ep.num : ''; }
function nameOf(e) { return name(e.name, e.kind === 'series').t; }
function lastCh() { var i = Store.get('lastCh_' + S.acc.id, null), k; if (i != null) for (k = 0; k < S.channels.length; k++) if (S.channels[k].id === i) return S.channels[k]; return null; }
function counts() {
  if (S.screen !== 'hub') return; var d = S.data || {}, c = lastCh(), n = M.Fav.count(), max = id() === 'night' ? 40 : 24;
  function put(k, a) { var e = $('#hs-' + k), h = a.filter(Boolean).map(function (x) { return '<span dir="auto">' + esc(x) + '</span>'; }).join(''); if (e && e.__h !== h) { e.__h = h; e.innerHTML = h; } }
  function kind(k) { var e = lastOf(k), q = d[k]; return e ? [f1('stopped', iso(cut(nameOf(e), max))), k === 'series' ? epOf(e) : leftOf(e)] : [q && q.ready && q.cats ? cnt(q.cats.length, 'cat') : '']; }
  if (mat()) { matCounts(put); return; }
  put('live', [S.liveLoaded ? cnt(S.channels.length, 'ch') : '', c ? f1('lastChn', iso(cut(c.name, max))) : '']); put('movie', kind('movie')); put('series', kind('series')); put('fav', [n ? cnt(n, 'item') : '']);
  if (id() === 'bars') bigs(); else if (id() === 'poster' && Nav.cur && Nav.cur.classList.contains('pt')) ticket(Nav.cur);
}
function sub(end, days, ds, txt) {                                                    // the subscription, short
  var l = days == null ? (end === 'u' ? t('subUnlimited') : '') : days < 0 ? t('subT') + ' ' + t('subEnded') : days === 0 ? t('subToday') : (ar() ? t('subLeft') + ' ' : '') + txt(days);
  if (id() !== 'bars') return l;
  return and([f1('acOf', iso(S.acc.name)), l + (l && days > 0 ? ' ' + t('subUntil') + ' ' + part(end, { day: 'numeric', month: 'long', year: 'numeric' }) : '')]);
}
function top(info) { return '<div class="htop"><b class="hbr" dir="ltr">Stalker TV</b><div class="hin">' + info + '<span id="hdate"></span><b class="hck" id="hclock"></b></div></div>'; }

/* a wide picture of a title: the one kept with the history, the title's details, then the film databases. The first that loads and is wide */
function widePic(e, cb) {
  var k = e.key, l = [], step = 0, tok = H.tok; if (H.wide[k] !== undefined) { cb(H.wide[k]); return; } if (e.bg) l.push(e.bg);
  function end(u) { H.wide[k] = u; if (tok === H.tok) cb(u); }
  function next() {
    if (tok !== H.tok) return; var u = l.shift(), im, tm; if (!u) { more(); return; }
    u = T.imVia(T.tmdbSize(T.imgFix(u), 'w1280')); if (!u || T.imDead(u)) { next(); return; }
    im = new Image(); function got(ok) { clearTimeout(tm); im.onload = im.onerror = null; if (ok) end(u); else next(); }
    tm = setTimeout(function () { im.src = ''; got(false); }, 9000); im.onload = function () { got(im.naturalWidth > im.naturalHeight * 1.2 && im.naturalWidth > 300); }; im.onerror = function () { got(false); }; im.src = u;
  }
  function more() {
    var it = { kind: e.kind, id: e.id, name: e.name, poster: e.poster, cmd: e.cmd, ext: e.ext, eps: e.eps || [] }; step++;
    if (step === 1) { M.info(it).then(function (i) { l = (i && i.backs ? i.backs.slice(0, 2) : []).concat(i && i.backdrop ? [i.backdrop] : []).filter(function (x) { return x !== e.bg; }); next(); }, next); return; }
    if (step === 2 && T.Posters.on()) { T.Posters.stills({ kind: e.kind, name: e.name, year: '', oname: '', imdb: '', tmdb: '' }, []).then(function (x) { l = x.slice(0, 2); next(); }, next); return; }
    end('');
  }
  next();
}
function nightHub(hist) {
  function big(x) { return '<div class="hx f" data-act="' + x[0] + '"><b>' + esc(lab(x)) + '</b><div class="hxs" id="hs-' + x[0] + '"></div></div>'; }
  return '<div class="hpic" id="hpic"><img alt="" src="img/night.jpg"></div><div class="hsh"></div>' + top('<span>' + esc(S.acc.name) + '</span><span class="hubsub" id="hsub"></span>') + '<div class="hix">' + SEC.slice(0, 4).map(big).join('') + '</div>' +
    '<div class="hlo">' + [SEC[5], SEC[4], SEC[6]].map(function (x) { return '<div class="hly f" data-act="' + x[0] + '">' + esc(lab(x)) + '</div>'; }).join('') + '</div>' + wall(hist, 4);
}
function barsHub() {
  function bar(x) {
    var k = x[0], c = { accounts: 'acc', settings: 'set' }[k] || k;
    return '<div class="bb f s-' + c + '" data-act="' + k + '"><div class="bbi">' + ic(x[2], 84) + '<span>' + esc(lab(x)).replace(' ', '<br>') + '</span></div><div class="bbo"><div class="bbh"><b>' + esc(lab(x)) + '</b>' + ic(x[2], 112) + '</div><div class="bbx" id="hb-' + k + '"></div></div></div>';
  }
  return '<div class="bbs">' + SEC.map(bar).join('') + '</div><div class="bbl">' + ['vpn', '', 'acc', '', 'series', '', 'live'].map(function (x, i) { return '<i class="' + (x ? 's-' + x : '') + '" data-n="' + i + '"></i>'; }).join('') + '</div>' +
    '<div class="bft"><div class="bfa"><b dir="ltr">Stalker TV</b><span class="hubsub" id="hsub">' + esc(f1('acOf', iso(S.acc.name))) + '</span></div>' + keys([['', 'OK', t('open')], ['', '⟲', t('back')]]) + '<div class="bfc"><b class="hck" id="hclock"></b><span id="hdate"></span></div></div>';
}
/* what an opened bar shows */
function bigs() {
  var d = S.data || {}, c = lastCh(), v = {}, m = M.Fav.items('movie').length, s = M.Fav.items('series').length, f = M.Fav.count() - m - s;
  function num(n, w, x) { return n ? '<div class="bn"><b>' + n + '</b><span>' + esc(ar() && n < 3 ? WORD[w][0] : cnt(n, w).replace(/^\d+ /, '')) + '</span></div>' + (x ? '<p dir="auto">' + esc(x) + '</p>' : '') : ''; }
  function show(k) {
    var e = lastOf(k), q = d[k]; if (!e) return num(q && q.ready && q.cats ? q.cats.length : 0, 'cat', '');
    return '<div class="bc" data-act="resume" data-key="' + esc(e.key) + '"><div class="bcp"><span class="hpt" dir="auto">' + esc(nameOf(e)) + '</span><img alt="" class="bcw"></div><div class="hpb"><u style="width:' + (e.d ? Math.min(100, Math.round(e.t / e.d * 100)) : 0) + '%"></u></div><div class="bct"><b dir="auto">' + esc(nameOf(e)) + '</b><span>' + esc(k === 'series' ? epOf(e) : leftOf(e)) + '</span></div></div>';
  }
  v.live = num(S.liveLoaded ? S.channels.length : 0, 'ch', c ? f1('lastChn', iso(c.name)) : ''); v.movie = show('movie'); v.series = show('series');
  v.fav = num(M.Fav.count(), 'item', and([f ? cnt(f, 'ch') : '', m ? cnt(m, 'movie') : '', s ? cnt(s, 'series') : ''])) || '<p>' + esc(t('empty')) + '</p>';
  v.accounts = '<ul>' + S.accounts.slice(0, 6).map(function (a) { return '<li class="' + (a.id === S.acc.id ? 'on' : '') + '" dir="auto">' + esc(a.name) + '</li>'; }).join('') + '</ul>';
  v.settings = '<ul>' + t('setIn').map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; v.vpn = '<p>' + esc(M.vpnLabel()) + '</p>';
  Object.keys(v).forEach(function (k) { var e = $('#hb-' + k); if (e && e.__h !== v[k]) { e.__h = v[k]; e.innerHTML = v[k]; } }); openBar(Nav.cur);
}
function openBar(e) {                                                                 // only the open bar's card can be reached with the arrows
  var b = e, bt; while (b && !(b.classList && b.classList.contains('bb'))) b = b.parentNode;
  [].slice.call(document.querySelectorAll('#s-hub .bb')).forEach(function (n) {
    var o = n === b, c = n.querySelector('.bc'), im, h; n.classList.toggle('open', o); if (!c) return; if (c !== e) c.classList.toggle('f', o); im = c.querySelector('.bcw');
    if (o && im && !im.__a) { im.__a = 1; h = M.Hist.find(c.getAttribute('data-key')); if (h) widePic(h, function (u) { if (u) { im.src = u; im.classList.add('on'); } else if (h.poster) { im.src = T.imgFix(h.poster); im.classList.add('on', 'up'); } }); }
  });
  if (b && (bt = b.querySelector('.bbh b'))) bt.style.fontSize = one(bt.textContent, 530, 148, 56) + 'px';
  [].slice.call(document.querySelectorAll('#s-hub .bbl i')).forEach(function (n, i) { n.classList.toggle('open', !!b && b.parentNode.children[i] === b); });
}
function posterHub(hist) {
  function tk(x) { return '<div class="pt f" data-act="' + x[0] + '"><span class="pti">' + ic(x[2], 56) + '</span><span class="ptt"><b>' + esc(lab(x)) + '</b><span class="hxs" id="hs-' + x[0] + '"></span></span></div>'; }
  function sm(x) { return '<div class="ps f" data-act="' + x[0] + '">' + ic(x[2], 32) + '<span>' + esc(lab(x)) + '</span></div>'; }
  return top('<span>' + esc(f1('acOf', iso(S.acc.name))) + '</span><span class="hubsub" id="hsub"></span>') + (wall(hist, 5) || '<div class="hw0"><b>' + esc(t('hubEmpty')) + '</b><span>' + esc(t('hubEmpty2')) + '</span></div>') +
    '<div class="ptk">' + SEC.slice(0, 4).map(tk).join('') + '<div class="pss">' + [SEC[5], SEC[4], SEC[6]].map(sm).join('') + '</div></div>' + keys([['', 'OK', t('open')], ['', '⟲', t('back')]]);
}
/* ---- the home screens of glass, marble and silk ---- */
function sec(x) { return x[0] === 'live' ? t('chT') : lab(x); }
function at(a, y, w, h) { return ' style="' + (ar() ? 'right:' : 'left:') + a + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"'; }
function small(c) { return '<div class="hlo">' + [SEC[5], SEC[4], SEC[6]].map(function (x) { return '<div class="hly f" data-act="' + x[0] + '">' + (c ? ic(x[2], c) : '') + '<span>' + esc(lab(x)) + '</span></div>'; }).join('') + '</div>'; }
function pc(e) { return e && e.d ? Math.min(100, Math.round(e.t / e.d * 100)) : 0; }
/* what a section says about itself: what was last there, and how much is left of it or how much the section has */
function facts(k) {
  var e, c, q = (S.data || {})[k], n;
  if (k === 'live') { c = lastCh(); n = S.liveLoaded ? cnt(S.channels.length, 'ch') : ''; return c ? [c.name, n] : [n, '']; }
  if (k === 'fav') { n = M.Fav.count(); return [n ? cnt(n, 'item') : t('empty'), '']; }
  e = lastOf(k); return e ? [nameOf(e), k === 'series' ? epOf(e) : leftOf(e)] : [q && q.ready && q.cats ? cnt(q.cats.length, 'cat') : '', ''];
}
/* one title for a section's tile: a new one, or one that is not under "continue watching" already */
function showcase(k) {
  var h = M.Hist.all(), top = h.slice(0, 2).map(function (e) { return e.kind + ':' + e.id; }), mine = h.filter(kind), q;
  function kind(x) { return x.kind === k; } function other(l) { return l.filter(function (x) { return kind(x) && top.indexOf(k + ':' + x.id) < 0; })[0]; }
  if ((q = other(news()))) return { x: q, w: t('newT') }; if ((q = other(mine))) return { x: q, e: q }; if ((q = other(M.Fav.items(k)))) return { x: q, w: t('favT') };
  return mine[0] ? { x: mine[0], e: mine[0] } : null;
}
function pic(x) { return '<span class="hpt" dir="auto">' + esc(name(x.name, x.kind === 'series').t) + '</span>' + T.imgTag(x.poster, 'w342', null, M.picInfo(x)); }
function chNow(c) {                                                                    // what is on now on the last channel. Asked from the server once, when the home screen has been open for a moment
  var e = L.now(c); if (!L.fresh(S.epg[c.id]) && H.epg !== c.id && S.portal) { H.epg = c.id; setTimeout(function () { if (S.screen === 'hub' && on()) L.epg(c, function () { if (S.screen === 'hub') counts(); }); }, 1200); }
  return e && e.cur;
}
function matCounts(put) {
  var v = {}, c, e, w; if (id() === 'silk') { silkSay(); return; }
  if (id() === 'marble') { c = lastCh(); put('live', [S.liveLoaded ? cnt(S.channels.length, 'ch') : '']); ['movie', 'series'].forEach(function (k) { var q = (S.data || {})[k]; put(k, [q && q.ready && q.cats ? cnt(q.cats.length, 'cat') : '']); }); put('fav', [M.Fav.count() ? cnt(M.Fav.count(), 'item') : '']); return; }
  c = S.liveLoaded ? lastCh() : null; e = c && chNow(c); w = e && e.stop > e.start;
  v.live = c ? '<div class="gno">' + esc(c.number) + '</div><b class="gnm" dir="auto" style="font-size:' + one(c.name, 450, 52, 30) + 'px">' + esc(c.name) + '</b><p dir="auto">' + esc(e ? e.name : L.genre(c)) + '</p>' + (w ? '<div class="gbr"><u style="width:' + L.pct(c).toFixed(0) + '%"></u></div><div class="gtm"><span>' + esc(f1('left', dur(Math.max(1, Math.ceil((e.stop - Date.now() / 1000) / 60))))) + '</span><span>' + esc(f1('until', L.hm(e.stop))) + '</span></div>' : '') :
    S.liveLoaded ? '<div class="gno">' + S.channels.length + '</div><b class="gnm">' + esc(cnt(S.channels.length, 'ch').replace(/^\d+ /, '')) + '</b>' : '';
  ['movie', 'series'].forEach(function (k) {
    var q = showcase(k), n = q && name(q.x.name, k === 'series').t, a = facts(k); v[k] = q ? '<div class="gpo">' + pic(q.x) + '</div><div class="gtx"><p dir="auto">' + esc(cut(n, 40)) + '</p>' + (q.e ? '<div class="gbr"><u style="width:' + pc(q.e) + '%"></u></div>' : '') + '<span>' + esc(q.e ? (k === 'series' ? epOf(q.e) : leftOf(q.e)) : q.w) + '</span></div>' : '<div class="gtx"><p>' + esc(a[0]) + '</p></div>';
  });
  e = []; S.channels.forEach(function (x) { if (e.length < 4 && S.favs[x.id]) e.push('<li><i>' + esc(x.number) + '</i><span dir="auto">' + esc(x.name) + '</span></li>'); });
  M.Fav.items('movie').concat(M.Fav.items('series')).forEach(function (x) { if (e.length < 4) e.push('<li><i>' + ic(x.kind === 'movie' ? 'film' : 'series', 28) + '</i><span dir="auto">' + esc(name(x.name, x.kind === 'series').t) + '</span></li>'); });
  v.fav = e.length ? '<ul>' + e.join('') + '</ul>' : '<p>' + esc(t('empty')) + '</p>';
  Object.keys(v).forEach(function (k) { var n = $('#hb-' + k); if (n && n.__h !== v[k]) { n.__h = v[k]; n.innerHTML = v[k]; n.parentNode.classList.toggle('bare', !/gpo|gno|<ul/.test(v[k])); } });
}
function glassHub(hist) {
  function tile(x, a, y, w, h, c) { return '<div class="gl f ' + c + '" data-act="' + x[0] + '"' + at(a, y, w, h) + '><div class="ghd"><b>' + esc(sec(x)) + '</b>' + ic(x[2], 46) + '</div><div class="gbd" id="hb-' + x[0] + '"></div></div>'; }
  function pill(x, i, h) { return '<div class="gl gpl f" data-act="' + x[0] + '"' + at(64 + i * 373, 904, 350, 112) + '>' + ic(x[2], 40) + '<span class="gpt"><b>' + esc(lab(x)) + '</b><i>' + h + '</i></span></div>'; }
  var l = hist.slice(0, 2), n = l.length ? [] : news().slice(0, 2), h = l.map(function (x) { return pcard(x, 1); }).join('') + n.map(function (x) { return pcard(x, 0); }).join('');
  return '<div class="gck"><b class="hck" id="hclock" dir="ltr"></b><span id="hdate"></span></div>' + tile(SEC[0], 64, 64, 536, 536, 'glv') + tile(SEC[1], 624, 64, 536, 256, 'gpp') + tile(SEC[2], 624, 344, 536, 256, 'gpp') + tile(SEC[3], 64, 624, h ? 536 : 1096, 256, 'gfv') +
    (h ? '<div class="gl gct"' + at(624, 624, 536, 256) + '><b class="ght">' + esc(t(l.length ? 'continueW' : 'added')) + '</b><div class="hwl">' + h + '</div></div>' : '') +
    pill(SEC[5], 0, esc(t('skin') + ': ' + t('sk_glass'))) + pill(SEC[4], 1, '<span class="hubsub" id="hsub"></span> <span dir="auto">' + esc(S.acc.name) + '</span>') + pill(SEC[6], 2, esc(M.vpnLabel()));
}
function glassAlign() {                                                                 // every pane shows the softened wallpaper where the pane is (in English the wallpaper is mirrored)
  var W = T.cw(), h = Math.max(1080, Math.round(W * 9 / 16)), y0 = (h - 1080) / 2;
  [].slice.call(document.querySelectorAll('#s-hub .gl')).forEach(function (n) { var s = n.style; s.setProperty('--fx', -(ar() ? n.offsetLeft : W - n.offsetLeft - n.offsetWidth) + 'px'); s.setProperty('--fy', (-n.offsetTop - y0) + 'px'); s.setProperty('--fw', W + 'px ' + h + 'px'); });
}
function marbleHub(hist) {
  var e = hist[0], x = e || news()[0], n = x && name(x.name, x.kind === 'series').t;
  function dr(q, i) { return '<div class="md md' + i + ' f" data-act="' + q[0] + '"><i class="mdp"></i>' + ic(q[2], 84) + '<b>' + esc(sec(q)) + '</b><div class="hxs" id="hs-' + q[0] + '"></div></div>'; }
  var w = e && H.wide[e.key];                                                          // a wide picture without words, when there is one (hub() looks for it); until then the poster
  return '<div class="mpc" id="hpic"><img alt="" class="' + (!w && x && x.poster ? 'up' : '') + '" src="' + esc(w || (x && x.poster ? T.imgFix(x.poster) : 'img/nile.webp')) + '"></div><div class="mwl"></div>' + SEC.slice(0, 4).map(dr).join('') +
    (x ? '<div class="mnc f" data-act="' + (e ? 'resume' : 'title') + '" data-key="' + esc(e ? e.key : x.kind + ':' + x.id) + '"><div class="mnp"><b dir="auto" style="font-size:' + one(n, 520, 54, 30) + 'px">' + esc(cut(n, 44)) + '</b>' + (e ? '<div class="gbr"><u style="width:' + pc(e) + '%"></u></div>' : '') + '<span>' + esc(e ? (e.kind === 'series' ? epOf(e) : leftOf(e)) : t('newT')) + '</span></div></div>' :
      '<div class="mnc"><div class="mnp"><b style="font-size:54px">' + esc(t('hubEmpty')) + '</b><span>' + esc(t('hubEmpty2')) + '</span></div></div>') +
    '<div class="mft">' + small(34) + '<div class="mfc"><span dir="auto">' + esc(cut(S.acc.name, 24)) + '</span><span class="hubsub" id="hsub"></span><span id="hdate"></span><b class="hck" id="hclock" dir="ltr"></b></div></div>';
}
function silkHub() {
  H.sec = ''; return '<div class="shd"><b class="hck" id="hclock" dir="ltr"></b><span id="hdate"></span><span dir="auto">' + esc(cut(S.acc.name, 24)) + '</span><span class="hubsub" id="hsub"></span></div><div class="slp" id="slp"></div><div class="slw">' +
    SEC.slice(0, 4).map(function (x) { return '<div class="sw f" data-act="' + x[0] + '"><b>' + esc(sec(x)) + '</b><div class="swr"><i></i><span class="s1" dir="auto"></span><span class="s2"></span></div></div>'; }).join('') + '</div>' + small(0);
}
/* silk: the chosen section grows, three of its titles (or channels) lie beside it as prints, and the ribbon says where you stopped */
function prints(k) {
  var l = [], b = $('#slp'), h, keys = {}; if (!b) return;
  function put(a, f) { a.forEach(function (x) { var q = l.length < 3 && x && f(x); if (q && !keys[q.id]) { keys[q.id] = 1; l.push(q); } }); }
  function was(x) { return { id: x.kind + ':' + x.id, a: 'resume', k: x.key, h: pic(x), n: nameOf(x), d: x.kind === 'series' ? epOf(x) : leftOf(x) }; }
  function tit(w) { return function (x) { H.news[x.kind + ':' + x.id] = H.news[x.kind + ':' + x.id] || x; return { id: x.kind + ':' + x.id, a: 'title', k: x.kind + ':' + x.id, h: pic(x), n: name(x.name, x.kind === 'series').t, d: w }; }; }
  function chn(c) { return { id: 'c' + c.id, a: 'chan', k: c.id, c: 1, h: '<span class="hpt" dir="auto">' + esc(c.name) + '</span>' + (c.logo ? T.imgTag(c.logo, '') : ''), n: c.name, d: String(c.number) }; }
  function mine(x) { return x.kind === k; } function fav(c) { return S.favs[c.id]; }
  if (k === 'live') { if (S.liveLoaded) { put([lastCh()], chn); put(S.channels.filter(fav), chn); put(S.channels.slice(0, 6), chn); } }
  else if (k === 'fav') { put(M.Fav.items('movie').concat(M.Fav.items('series')), tit('')); put(S.channels.filter(fav), chn); }
  else { put(M.Hist.all().filter(mine), was); put(news().filter(mine), tit(t('newT'))); put(M.Fav.items(k), tit(t('favT'))); }
  h = l.map(function (x, i) { return '<div class="prt pr' + i + (x.c ? ' ch' : '') + ' f" data-act="' + x.a + '" data-key="' + esc(x.k) + '" data-n="' + esc(x.n) + '" data-d="' + esc(x.d) + '"><div class="pri">' + x.h + '</div></div>'; }).join('') || '<div class="sl0"><b>' + esc(t('hubEmpty')) + '</b><span>' + esc(t('hubEmpty2')) + '</span></div>';
  if (b.__h !== h) { b.__h = h; b.innerHTML = h; }
}
function silkSay(e) {
  e = e || Nav.cur; var w = document.querySelectorAll('#s-hub .sw'), o = null, p = e && /\bprt\b/.test(e.className), a, i, k; if (!w.length) return;
  for (i = 0; i < w.length; i++) if (w[i] === e || (w[i].getAttribute('data-act') === H.sec && !o)) o = w[i]; if (e && /\bsw\b/.test(e.className)) o = e; o = o || w[0]; k = o.getAttribute('data-act');
  [].slice.call(w).forEach(function (n) { var b = n.querySelector('b'); n.classList.toggle('open', n === o); b.style.fontSize = n === o ? one(b.textContent, 660, 264, 110) + 'px' : ''; });
  if (H.sec !== k || !p) { H.sec = k; prints(k); }
  a = p ? [e.getAttribute('data-n'), e.getAttribute('data-d')] : facts(k); i = o.querySelector('.swr'); i.querySelector('.s1').textContent = a[0]; i.querySelector('.s1').style.fontSize = one(a[0] || ' ', a[1] ? 420 : 640, 50, 28) + 'px'; i.querySelector('.s2').textContent = a[1];
}
/* the arrows on the home screens of glass, marble and silk: to what lies straight ahead, or nowhere (never round a corner) */
function silkStep(d, c) {                                                              // undefined: as on the other two
  var F = ar() ? 'left' : 'right', l = [].slice.call(document.querySelectorAll('#slp .prt')), i;
  function x(e) { var q = e.getBoundingClientRect(); return (q.left + q.right) / 2 * (F === 'left' ? -1 : 1); } l.sort(function (a, b) { return x(a) - x(b); });      // from the names outwards
  if (/\bsw\b/.test(c.className)) { if (d === F) return l[0]; if (d === 'left' || d === 'right') return null; return d === 'down' && c.getAttribute('data-act') === 'fav' ? $('#s-hub .hly') : undefined; }
  i = l.indexOf(c); if (i < 0) return undefined;
  return d === F ? l[i + 1] : d === 'left' || d === 'right' ? l[i - 1] || $('#s-hub .sw.open') : d === 'down' ? $('#s-hub .hly:last-child') : null;       // back to the section they belong to
}
function move(d) {
  var c = Nav.cur, r, b, bs = 1e9, v = d === 'up' || d === 'down'; if (!mat() || S.screen !== 'hub' || !c) return false;
  if (id() === 'silk' && (b = silkStep(d, c)) !== undefined) { if (b) Nav.set(b); return true; }
  r = c.getBoundingClientRect();
  Nav.list().forEach(function (e) {
    var q = e.getBoundingClientRect(), far = d === 'left' ? r.left - q.right : d === 'right' ? q.left - r.right : d === 'up' ? r.top - q.bottom : q.top - r.bottom,
      side = v ? Math.min(r.right, q.right) - Math.max(r.left, q.left) : Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top), off = v ? q.left + q.right - r.left - r.right : q.top + q.bottom - r.top - r.bottom;
    if (e === c || far < -8 || (side <= 0 && !v)) return; far += side > 0 ? Math.abs(off) * .15 : 2000 - side; if (far < bs - 1) { bs = far; b = e; }
  });
  if (b) Nav.set(b); return true;
}
function tick() {
  if (S.screen !== 'hub' || !on()) return; var c = $('#hclock'), d = $('#hdate'); if (c) c.textContent = M.clock(); if (d) { var x = new Date(), h = '<i>' + esc(part(x, { weekday: 'long' })) + '</i> <i>' + esc(part(x, { day: 'numeric' }) + ' ' + part(x, { month: 'long' })) + '</i>'; if (d.__h !== h) { d.__h = h; d.innerHTML = h; } }
  clearTimeout(tick.t); tick.t = setTimeout(tick, 20000);
}
function hub(s, pref) {
  var hist = M.Hist.all().slice(0, 5); H.tok = (H.tok || 0) + 1; s.className = s.className.replace(/ ?h-\w+/g, '') + ' h-' + id();
  s.innerHTML = { night: nightHub, bars: barsHub, poster: posterHub, glass: glassHub, marble: marbleHub, silk: silkHub }[id()](hist); if (id() === 'bars') bigs(); else if (id() === 'glass') glassAlign();
  Nav.init(s, pref || '[data-act="live"]'); tick();
  if (hist[0] && (id() === 'night' || id() === 'marble')) widePic(hist[0], function (u) { var b = $('#hpic img'); if (u && b) { b.className = ''; b.src = u; } });
}
function ticket(e) { var i = e.querySelector('.hxs'), b = e.querySelector('b'); if (!i) return; i.classList.remove('tight'); if (i.offsetHeight + b.offsetHeight > 262 && parseFloat(b.style.fontSize) > 58) b.style.fontSize = '58px'; if (i.offsetHeight + b.offsetHeight > 262) i.classList.add('tight'); }   // long lines may take two rows while there is room
function accounts(e) {                                                                // many accounts: the rows below come up with the arrows
  var s = $('#s-accounts'), c = s.querySelector('.cards'), y; if (!c) return; s.classList.toggle('many', c.children.length > 4); if (e.parentNode !== c) return;
  y = e.offsetTop - 12; if (y < c.scrollTop) c.scrollTop = y; else if (e.offsetTop + e.offsetHeight + 12 > c.scrollTop + c.clientHeight) c.scrollTop = e.offsetTop + e.offsetHeight + 12 - c.clientHeight;
}
Nav.on = function (e) {                                                                // the chosen entry of the home screen grows
  if (!on() || !e) return; if (S.screen === 'accounts') accounts(e); if (S.screen !== 'hub') return; var b;
  if (id() === 'bars') { openBar(e); return; } if (id() === 'silk') { silkSay(e); return; } if (mat()) return;
  if (Nav.big && Nav.big !== e) { b = Nav.big.querySelector('b'); if (b) b.style.fontSize = ''; } Nav.big = e; b = /\b(hx|pt)\b/.test(e.className) && e.querySelector('b'); if (!b) return;
  var x = b.textContent, px = id() === 'night' ? one(x, 960, 176, 90) : one(x, 292, 104, 36); if (id() === 'poster' && px < 64 && /\s/.test(x)) px = many(x, 292, 72, 40, 2);
  b.style.fontSize = px + 'px'; if (id() === 'poster') ticket(e);
};

/* ---- the look's fonts are in the app; texts are measured again once they are there ---- */
var FL = { night: ['200', '300', '700', 'Alexandria'], bars: ['500', '700', 'IBM Plex Sans Arabic'], poster: ['400', 'Lalezar'], glass: ['300', '400', '800', 'Zain'], marble: ['600', 'Reem Kufi'], silk: ['700', 'Aref Ruqaa'] };
function fonts() {
  var l = FL[id()], n = id(); if (!l || !document.fonts || !document.fonts.load || fonts[n]) return; fonts[n] = 1;
  Promise.all(l.slice(0, -1).map(function (w) { return document.fonts.load(w + " 40px '" + l[l.length - 1] + "'", 'أبجد Abc 12'); }).concat(n === 'marble' ? [document.fonts.load("400 40px Almarai", 'أبجد Abc 12'), document.fonts.load("700 40px Almarai", 'أبجد Abc 12')] : n === 'silk' ? [document.fonts.load("500 40px 'El Messiri'", 'أبجد Abc 12'), document.fonts.load("700 40px 'El Messiri'", 'أبجد Abc 12')] : [])).then(function () {
    EM = {}; EMN = 0; if (id() !== n) return; if (S.screen === 'hub') { if (Nav.cur) Nav.on(Nav.cur); } else if (S.screen === 'browse') T.epgRows();
  }, function () {});
}
T.Skin = {
  on: on, flip: function (scr) { return on() && (scr === 'lib' ? ar() : !ar()); }, screen: screen, frame: frame, key: key, ic: ic, live: live, hub: hub, counts: counts, sub: sub, item: item, date: date, name: name, meta: meta, btn: btn, len: len, title: title,
  epView: function () { var b = document.querySelector('#s-detail .deps'); return b && b.clientHeight || 372; }, fonts: fonts, dur: dur, cnt: cnt, wide: widePic, mat: mat, move: move
};
fonts();
if (on()) { if (S.screen === 'accounts') T.showAccounts(); else screen(S.screen); }     // the first screen was drawn before this file was read
})();
