/* unit test of the M3U parser (tv/js/data.js) in Node: node m3u-unit.js */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
function hashStr(x) { var h = 5381, i; x = String(x); for (i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
var store = {}, win = {
  __tv: { Store: { get: function (k, d) { return k in store ? store[k] : d; }, set: function (k, v) { store[k] = v; } }, S: {}, t: function (k) { return k; }, IDB: { get: function () { return Promise.resolve(null); }, set: function () {} },
    esc: String, toast: function () {}, I18N: { ar: {}, en: {} }, hashStr: hashStr, mkErr: function (c) { var e = new Error(c); e.code = c; return e; }, AccMeta: { set: function () {} }, LiveCache: { key: function () { return 'live:x'; } } },
  setTimeout: setTimeout, localStorage: { length: 0 }, location: {}, document: {}
};
win.window = win;
vm.createContext(win);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/data.js'), 'utf8'), win);
var parse = win.__tv.parseM3U, ok = 0, bad = 0;
function check(name, cond) { if (cond) ok++; else { bad++; console.log('FAIL', name); } }
var pl = [
  '﻿#EXTM3U url-tvg="http://epg.example/guide.xml.gz,http://other/epg.xml" x-tvg-url="http://ignored"',
  '#EXTINF:-1 tvg-id="bbc1.uk" tvg-name="BBC One" tvg-logo="http://l/bbc.png" group-title="UK, News",BBC One HD',
  'http://s/live/u/p/1.ts',
  '#EXTINF:-1 tvg-id="" tvg-logo="logo.png" group-title="Sport",beIN 1',
  '#EXTVLCOPT:http-user-agent=VLC',
  'http://s/live/u/p/2.m3u8',
  '#EXTINF:-1 group-title="Sport",beIN 1',            // same name + group, other URL -> kept with its own id
  'http://s/live/u/p/3.ts',
  '#EXTINF:-1 group-title="Sport",Dup',
  'http://s/live/u/p/2.m3u8',                        // same URL again -> skipped
  '#EXTINF:-1,No group',
  '#EXTGRP:Music',
  'rtmp://s/live/4',
  '#EXTINF:-1 tvg-chno="77" group-title="Kids",Cartoon',
  'http://s/c/77',
  '#EXTINF:-1 group-title="Movies 2023",Dune (2021)',
  'http://s/movie/u/p/900.mkv',
  '#EXTINF:-1 tvg-logo="http://l/got.jpg" group-title="Series EN",Game of Thrones S01 E02',
  'http://s/series/u/p/1002.mp4',
  '#EXTINF:-1 group-title="Series EN",Game of Thrones S01 E01',
  'http://s/series/u/p/1001.mp4',
  '#EXTINF:-1 group-title="Series EN",Game of Thrones S02E01',
  'http://s/series/u/p/2001.mkv',
  '#EXTINF:-1 group-title="Local",Home video',
  'http://nas/videos/trip.mp4',
  'http://bare/stream/no-extinf.ts',
  ''].join('\r\n');
parse(pl).then(function (P) {
  check('url-tvg first of list', P.tvg === 'http://epg.example/guide.xml.gz');
  check('total', P.n === 11 && P.dup === 1);
  check('live count', P.live.length === 6);
  var bbc = P.live.filter(function (c) { return c.name === 'BBC One HD'; })[0];
  check('attrs', bbc && bbc.epg === 'bbc1.uk' && bbc.logo === 'http://l/bbc.png' && bbc.cmd === 'http://s/live/u/p/1.ts');
  check('group with comma', P.lgroups.some(function (g) { return g.title === 'UK, News'; }));
  check('relative logo dropped', P.live.filter(function (c) { return c.name === 'beIN 1'; })[0].logo === '');
  var b1 = P.live.filter(function (c) { return c.name === 'beIN 1'; });
  check('same name kept twice, different ids', b1.length === 2 && b1[0].id !== b1[1].id);
  check('EXTGRP', P.live.filter(function (c) { return c.name === 'No group'; })[0].genre === P.lgroups.filter(function (g) { return g.title === 'Music'; })[0].id);
  check('tvg-chno', P.live.filter(function (c) { return c.name === 'Cartoon'; })[0].number === 77);
  check('bare URL kept', P.live.some(function (c) { return c.cmd === 'http://bare/stream/no-extinf.ts' && c.name === 'no-extinf.ts'; }));
  check('movies', P.movies.length === 2 && P.movies[0].name === 'Dune (2021)' && P.movies[0].year === '2021' && P.movies[0].ext === 'mkv');
  check('series grouped', P.series.length === 1 && P.series[0].name === 'Game of Thrones' && P.series[0].eps.length === 3);
  check('episodes sorted', P.series[0].eps[0].num === 1 && P.series[0].eps[0].s === 1 && P.series[0].eps[2].s === 2);
  check('series poster', P.series[0].poster === 'http://l/got.jpg');
  // ids stay when the list is reordered / grows
  var pl2 = pl.split('\r\n'); var moved = pl2.splice(1, 2); pl2 = pl2.concat(moved).concat(['#EXTINF:-1 group-title="New",New channel', 'http://s/live/u/p/99.ts']);
  return parse(pl2.join('\n')).then(function (P2) {
    var a = {}, same = 0; P.live.forEach(function (c) { a[c.name + '|' + c.cmd] = c.id; });
    P2.live.forEach(function (c) { if (a[c.name + '|' + c.cmd] === c.id) same++; });
    check('ids stable after reorder', same === P.live.length);
    return parse('<html><body>404 Not Found</body></html>').then(function (P3) { check('html is not a playlist', P3.bad && P3.n === 0); });
  });
}).then(function () {
  // a big list: 120 000 entries
  var L = ['#EXTM3U'], i; for (i = 0; i < 120000; i++) { L.push('#EXTINF:-1 tvg-id="c' + i + '" tvg-logo="http://l/' + i + '.png" group-title="G' + (i % 40) + '",Channel ' + i); L.push('http://s/live/u/p/' + i + '.ts'); }
  var txt = L.join('\n'), t0 = Date.now();
  return parse(txt).then(function (P) { var ms = Date.now() - t0; check('120k entries', P.live.length === 120000 && P.lgroups.length === 40); console.log('120k entries (' + (txt.length / 1048576).toFixed(1) + ' MB) parsed in ' + ms + ' ms (Node, time-sliced)'); });
}).then(function () { console.log('M3U parser: ' + ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0); });
