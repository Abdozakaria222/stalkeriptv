/* Test server for the TV app (no real IPTV provider needed):
 *  - serves a built app folder (index.html, css/all.css, js/all.js) and maps $WEBAPIS/webapis/webapis.js to the AVPlay simulator
 *  - fake Stalker portal  : /stalker/portal.php?type=..&action=..
 *  - fake Xtream server   : /xt/player_api.php?username=..&password=..&action=..   + /xt/live/u/p/ID.ts
 *  - fake streams         : /stream/ID.ts (what create_link returns)
 *  Every reply waits like a real server would: network round trip + server work + transfer time (bytes / bandwidth).
 *  /__cfg?k=v sets the model, /__stats returns the request counters, /__reset clears them.
 * usage: node mock-server.js <appDir> <port> */
'use strict';
var http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
var APP = path.resolve(process.argv[2] || '.'), PORT = Number(process.argv[3] || 8765), SIM = path.join(__dirname, 'avplay-sim.js');
var CFG = { n: 3000, rtt: 120, bw: 2500000, down: 0, dead: '', vod: 40, m3uOrder: 'fwd', m3uExtra: 0, pics: 0, names: 0, cmHang: 0, wsrvHang: 0, film: 0, rate: 400000, maxc: 1, act: 0, lag: 0, strict: 0, backs: 0 };
/* pictures (pics=1): movie posters in the forms providers use. The newest movie has a dead address; then by turns an https address on this
 * plain-http port (the TLS handshake fails, like a host an older TV cannot reach over https; the same over http works), a
 * protocol-relative one, a path on the server, a normal http one. */
var PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
function pic(i) {
  if (!CFG.pics) return '';
  var h = '127.0.0.1:' + PORT;
  if (CFG.pics === 5) return 'http://shaky.example:' + PORT + (i % 5 === 0 ? '/img/m' : '/imghang/m') + i + '.png';   // answers one picture in five
  if (CFG.pics === 4) return 'http://slow.example:' + PORT + '/imgslow/m' + i + '.png';   // a picture server that needs 8 s for each picture
  if (CFG.pics === 3) return 'http://pics.example:' + PORT + '/imghang/m' + i + '.png';   // a public picture server that never answers (the test maps pics.example here)
  if (CFG.pics === 2) return i % 7 === 0 ? 'http://' + h + '/img/ok' + i + '.png' : 'http://localhost:' + PORT + '/imghang/m' + i + '.png';   // a picture server that never answers
  if (i === CFG.vod) return 'http://' + h + '/img404/m' + i + '.png';      // the newest movie: first in "recently added"
  if (i % 5 === 0) return '';                                              // no picture in the list, only in get_vod_info
  return ['https://' + h + '/img/t/p/w600_and_h900_bestv2/m' + i + '.png', '//' + h + '/img/m' + i + '.png', '/img/m' + i + '.png', 'http://' + h + '/img/m' + i + '.png'][i % 4];
}
/* names=1: titles as providers write them; the film databases below know "Story N" (1990 + N % 30), "Hekaya N" (Arabic) and "Saga N" */
function tyear(i) { return 1990 + i % 30; }
var AR_FILM = '\u0641\u064a\u0644\u0645', AR_TALE = '\u062d\u0643\u0627\u064a\u0629';
function vname(i) {
  if (!CFG.names) return 'Movie ' + i; var y = tyear(i);
  return ['EN - Story ' + i + ' (' + y + ')', '|AR-SUB| Story ' + i + ' ' + y + ' 4K', 'Story ' + i + ' (' + y + ')', AR_FILM + ' ' + AR_TALE + ' ' + i + ' (' + y + ')', 'NF - Story ' + i + ' (' + y + ') HD',
    'Unknown ' + i + ' (' + y + ')', 'Story ' + i + ' (' + (y - 9) + ')', 'Story.' + i + '.' + y + '.1080p.WEB-DL'][i % 8];
}
/* film=1: the links of movies and episodes are a real film (the file in $STK_FILM), sent at `rate` bytes/s with Range support, so
 * the background's <video> can play and seek it. film=2: 404, 3: never answers, 4: not a film. The page's <video> always sends a
 * Range header; the AVPlay simulator does not and gets the short stand-in. strict=1: a link opened while the account's
 * connections (maxc; lag = ms until the server notices that one was closed) are all taken is refused with 403. backs=N: N wide pictures per title. */
var FILM = process.env.STK_FILM || '', FC = { now: 0, max: 0, bytes: 0, log: [], shut: [] };
function taken() { var n = Date.now(); FC.shut = FC.shut.filter(function (t) { return n - t < CFG.lag; }); return CFG.act + FC.now + FC.shut.length; }
function film(req, res, id) {
  var r = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), size, from, to, fd, t, buf = Buffer.alloc(65536), done = false;
  if (CFG.strict && taken() >= CFG.maxc) { count('film:403'); res.writeHead(403); return res.end(); }
  if (!r) return stream('vod' + id, res);
  count('film:req');
  if (CFG.film === 2) { res.writeHead(404); return res.end('nf'); }
  if (CFG.film === 4) { res.writeHead(200, { 'Content-Type': 'video/mp4' }); return res.end(Buffer.alloc(50000, 0x41)); }
  FC.now++; FC.max = Math.max(FC.max, FC.now); FC.log.push({ id: id, from: Number(r[1]), t: Date.now() });
  function close() { if (done) return; done = true; clearInterval(t); if (fd) fs.closeSync(fd); FC.now--; FC.shut.push(Date.now()); }
  req.on('close', close); res.on('close', close);
  if (CFG.film === 3) return;
  size = fs.statSync(FILM).size; from = Number(r[1]); to = r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
  setTimeout(function () {
    if (done) return; fd = fs.openSync(FILM, 'r');
    res.writeHead(206, { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + from + '-' + to + '/' + size, 'Content-Length': to - from + 1 });
    t = setInterval(function () {
      if (res.writableNeedDrain) return; var n = Math.min(65536, Math.round(CFG.rate / 10), to - from + 1); if (n <= 0) { clearInterval(t); res.end(); return; }
      n = fs.readSync(fd, buf, 0, n, from); from += n; FC.bytes += n; res.write(Buffer.from(buf.slice(0, n)));
    }, 100);
  }, CFG.rtt + 60);
}
var HUES = [205, 28, 280, 140, 350, 60, 180, 100];
function wides(name) { var l = [], i; for (i = 1; i <= CFG.backs; i++) l.push('http://127.0.0.1:' + PORT + '/wide/' + name + '-' + i); return l; }
function wide(name, res) {                                                            // a wide picture (SVG: a real size without a file)
  var h = 0, i; for (i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997; h = HUES[h % 8];
  res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=600' });
  res.end('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h + ',70%,62%)"/><stop offset="1" stop-color="hsl(' + ((h + 60) % 360) + ',60%,22%)"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/><circle cx="' + (300 + h) + '" cy="300" r="170" fill="hsl(' + ((h + 180) % 360) + ',60%,70%)"/><text x="60" y="660" font-size="48" fill="#fff">' + name.replace(/[<&>]/g, '') + '</text></svg>');
}
function films(p, u, q, res) {   // the public film databases (Cinemeta, metahub, TVmaze, Wikipedia, Wikidata, TMDB, DNS over https)
  var m, n, y, l = [];
  function js(o, code) { setTimeout(function () { res.writeHead(code || 200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); }, CFG.rtt + 60); }
  if ((m = p.match(/^\/cm\/catalog\/(movie|series)\/top\/search=(.*)\.json$/))) {
    count('cm'); if (CFG.cmHang) return; n = Number((m[2].match(/^Story (\d+)$/i) || [])[1]);
    if (n && m[1] === 'movie') { y = tyear(n); l = [{ id: 'tt' + (2000000 + n), imdb_id: 'tt' + (2000000 + n), type: 'movie', name: 'Story ' + n + ' Returns', releaseInfo: String(y + 4), poster: 'http://hub.example:' + PORT + '/hub/poster/small/tt' + (2000000 + n) + '/img' },
      { id: 'tt' + (1000000 + n), imdb_id: 'tt' + (1000000 + n), type: 'movie', name: 'Story ' + n, releaseInfo: String(y), poster: 'http://hub.example:' + PORT + '/hub/poster/small/tt' + (1000000 + n) + '/img' }]; }
    return js({ metas: l });
  }
  if (/^\/hub\/background\/medium\/tt\d+\/img$/.test(p)) { count('hub:background'); if (CFG.film) return wide(p.split('/')[4], res); res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(PNG); return; }
  if ((m = p.match(/^\/hub\/poster\/(small|medium)\/tt(\d+)\/img$/))) { if (CFG.cmHang) return; count('hub:' + (Number(m[2]) >= 2000000 ? 'WRONG' : m[1])); res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); res.end(PNG); return; }
  if (p === '/tvm/search/shows') { count('tvm'); n = Number((String(q.q).match(/^Saga (\d+)$/) || [])[1]); return js(n ? [{ score: 0.9, show: { name: 'Saga ' + n, premiered: '2015-03-01', ended: null, image: { medium: 'http://hub.example:' + PORT + '/hub/tvm/' + n + '.png' }, externals: {} } }] : []); }
  if (/^\/hub\/tvm\//.test(p)) { count('hub:tvm'); res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(PNG); return; }
  if ((m = p.match(/^\/wiki\/(ar|en)\/w\/api\.php$/))) {
    count('wiki:' + m[1]); n = Number((String(q.gsrsearch).match(m[1] === 'ar' ? new RegExp(AR_TALE + ' (\\d+)') : /^Story (\d+) film/) || [])[1]);
    if (n) { y = tyear(n); l = [{ pageid: 9, title: (m[1] === 'ar' ? AR_TALE : 'Story') + ' ' + n, index: 2, description: 'novel', pageprops: { wikibase_item: 'Q1' } },
      { pageid: 7, title: (m[1] === 'ar' ? AR_TALE + ' ' + n + ' (' + AR_FILM + ')' : 'Story ' + n + ' (' + y + ' film)'), index: 1, description: m[1] === 'ar' ? AR_FILM + ' ' + y : y + ' film', pageprops: { wikibase_item: 'Q' + n } }];
      if (n % 16 === 3 || m[1] === 'en') l[1].thumbnail = { source: 'http://hub.example:' + PORT + '/hub/wiki/' + n + '.png', width: 220, height: 326 }; }
    return js(n ? { query: { pages: l } } : { batchcomplete: true });
  }
  if (/^\/hub\/wiki\//.test(p)) { count('hub:wiki'); res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(PNG); return; }
  if (p === '/wd/w/api.php' && q.list === 'search') { count('wd:find'); m = String(q.srsearch).match(/^haswbstatement:P4947=(\d+)$/); return js({ query: { search: m ? [{ title: 'Q' + (Number(m[1]) - 70000) }] : [] } }); }
  if (p === '/wd/w/api.php') { count('wd'); n = Number(String(q.entity).slice(1)); return js({ claims: { P345: [{ mainsnak: { datavalue: { value: 'tt' + (1000000 + n) } } }] } }); }
  if ((m = p.match(/^\/tmdb3\/(configuration|search\/(movie|tv))$/))) {
    count('tmdb:' + m[1]); if (q.api_key !== '0123456789abcdef0123456789abcdef') return js({ status_code: 7, status_message: 'Invalid API key' }, 401);
    if (m[1] === 'configuration') return js({ images: {} });
    n = Number((String(q.query).match(/(\d+)$/) || [])[1]); return js({ results: n && /Story|\u062d\u0643\u0627\u064a\u0629/.test(q.query) && !/Unknown/.test(q.query) ? [{ id: 40000 + n, title: String(q.query), release_date: tyear(n) + '-05-01', poster_path: '/s' + n + '.jpg' }] : [] });
  }
  if (/^\/eps\/tt\d+\/\d+\/\d+\/w780\.jpg$/.test(p)) { count('eps'); return wide(p.slice(5), res); }
  if ((m = p.match(/^\/tmdb3\/(movie|tv)\/(\d+)\/images$/))) { count('tmdb:images'); if (q.api_key !== '0123456789abcdef0123456789abcdef') return js({}, 401); for (n = 1; n <= 5; n++) l.push({ file_path: '/wide' + m[2] + '_' + n + '.jpg', width: 1920, height: 1080 }); return js({ id: Number(m[2]), backdrops: l }); }
  if (/^\/tmdbimg\/w1280\/wide/.test(p)) { count('tmdb:wide'); return wide(p.split('/').pop(), res); }
  if (/^\/tmdbimg\//.test(p)) { count('hub:tmdb'); res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(PNG); return; }
  if (p === '/dns') { count('dns'); return js({ Status: 0, Answer: [{ name: q.name, type: 1, data: '203.0.113.7' }] }); }
  res.writeHead(404); res.end('nf');
}
var STATS = {}, LOG = [];
function count(k) { STATS[k] = (STATS[k] || 0) + 1; }
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };

/* server-side work per action (ms) on top of the round trip: big lists take longer, like on real panels */
function work(a) {
  var n = CFG.n;
  return ({ handshake: 40, get_profile: 70, get_genres: 50, get_all_channels: 500 + n * 0.03, get_ordered_list: 120, create_link: 80, get_short_epg: 60, get_main_info: 60,
    get_categories: 60, get_epg_info: 300, xt_auth: 60, get_live_categories: 50, get_live_streams: 350 + n * 0.02, xt_short_epg: 50, stream: 40 })[a] || 50;
}
function send(res, code, body, type, act) {
  var buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  var wait = CFG.rtt + work(act) + Math.round(buf.length / CFG.bw * 1000);
  if (CFG.down) { setTimeout(function () { try { res.socket.destroy(); } catch (e) {} }, CFG.rtt); return; }   // network down: connection dies
  setTimeout(function () {
    res.writeHead(code, { 'Content-Type': type || 'application/json', 'Content-Length': buf.length, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    res.end(buf);
  }, wait);
}
var GEN = ['News', 'Sports', 'Movies', 'Kids', 'Music', 'Docs', 'Arabic', 'English', 'French', 'Religious', 'Series', 'Cooking'];
function chans(xt) {
  var out = [], i, g;
  for (i = 1; i <= CFG.n; i++) {
    g = (i % GEN.length) + 1;
    if (xt) out.push({ num: i, name: 'Channel ' + i + ' HD', stream_type: 'live', stream_id: 1000 + i, stream_icon: '', epg_channel_id: 'ch' + i + '.tv', added: '1700000000', category_id: String(g), tv_archive: 0 });
    else out.push({ id: String(1000 + i), name: 'Channel ' + i + ' HD', number: String(i), cmd: 'ffrt http://localhost/ch/' + (1000 + i) + '_', logo: '', tv_genre_id: String(g), xmltv_id: 'ch' + i + '.tv',
      censored: '0', hd: '1', fav: 0, archive: 0, status: 1, enable_tv_archive: 0, use_http_tmp_link: '0', load_balancing: 0 });
  }
  return out;
}
function epg(xt) {
  var now = Math.floor(Date.now() / 1000), s = now - (now % 1800), out = [], i;
  for (i = 0; i < 3; i++) {
    var st = s + i * 1800, nm = 'Show ' + (i + 1) + ' ' + new Date(st * 1000).toISOString().slice(11, 16);
    out.push(xt ? { title: Buffer.from(nm).toString('base64'), description: Buffer.from('About ' + nm).toString('base64'), start_timestamp: String(st), stop_timestamp: String(st + 1800) }
      : { name: nm, start_timestamp: st, stop_timestamp: st + 1800, descr: 'About ' + nm });
  }
  return out;
}
function vodItems(kind) {
  var out = [], i; for (i = 1; i <= CFG.vod; i++) out.push({ id: String(5000 + i), name: (kind === 'series' ? 'Series ' : 'Movie ') + i, cmd: '/media/' + (5000 + i) + '.mpg', screenshot_uri: '', pic: CFG.pics ? '/img/s' + i + '.png' : '', description: 'Plot ' + i, year: '2020', category_id: '1', series: kind === 'series' ? [1, 2, 3] : [] });
  return out;
}
function stalker(q, res) {
  var a = q.action, ty = q.type; count('stalker:' + ty + ':' + a);
  if (ty === 'stb' && a === 'handshake') return send(res, 200, { js: { token: 'TOKEN' + Date.now() } }, null, a);
  if (ty === 'stb' && a === 'get_profile') return send(res, 200, { js: { id: 1, name: 'test', status: 0 } }, null, a);
  if (ty === 'account_info') return send(res, 200, { js: { phone: '', end_date: '2027-12-31', tariff_plan: 'x' } }, null, a);
  if (ty === 'itv' && a === 'get_genres') return send(res, 200, { js: [{ id: '*', title: 'All' }].concat(GEN.map(function (g, i) { return { id: String(i + 1), title: g }; })) }, null, a);
  if (ty === 'itv' && a === 'get_all_channels') return send(res, 200, { js: { total_items: CFG.n, data: chans(false) } }, null, a);
  if (ty === 'itv' && a === 'create_link') { var id = String(q.cmd || '').replace(/\D+/g, ' ').trim().split(' ').pop(); return send(res, 200, { js: { cmd: 'ffmpeg http://127.0.0.1:' + PORT + '/stream/' + id + '.ts?play_token=' + Math.random().toString(36).slice(2) } }, null, a); }
  if (ty === 'itv' && a === 'get_short_epg') return send(res, 200, { js: epg(false) }, null, a);
  if (ty === 'itv' && a === 'get_epg_info') return send(res, 200, { js: { data: {} } }, null, a);
  if ((ty === 'vod' || ty === 'series') && a === 'get_categories') return send(res, 200, { js: [{ id: '*', title: 'All' }, { id: '1', title: 'Action' }, { id: '2', title: 'Drama' }] }, null, a);
  if ((ty === 'vod' || ty === 'series') && a === 'get_ordered_list') { var it = vodItems(ty); return send(res, 200, { js: { total_items: it.length, max_page_items: 14, data: it } }, null, a); }
  if (ty === 'vod' && a === 'create_link') return send(res, 200, { js: { cmd: 'ffmpeg http://127.0.0.1:' + PORT + '/stream/vod' + String(q.cmd || '').replace(/\D/g, '') + '.mp4?t=1' } }, null, a);
  return send(res, 200, { js: [] }, null, a);
}
function xtream(q, res) {
  var a = q.action || ''; count('xtream:' + (a || 'auth'));
  if (q.username !== 'u1' || q.password !== 'p1') return send(res, 200, { user_info: { auth: 0 } }, null, 'xt_auth');
  if (!a) return send(res, 200, { user_info: { auth: 1, status: 'Active', exp_date: '1830297600', max_connections: String(CFG.maxc), active_cons: String(taken()), is_trial: '0' }, server_info: { url: '127.0.0.1', port: String(PORT) } }, null, 'xt_auth');
  if (a === 'get_live_categories') return send(res, 200, GEN.map(function (g, i) { return { category_id: String(i + 1), category_name: g }; }), null, a);
  if (a === 'get_live_streams') return send(res, 200, chans(true), null, a);
  if (a === 'get_short_epg') return send(res, 200, { epg_listings: epg(true) }, null, 'xt_short_epg');
  if (a === 'get_simple_data_table') return send(res, 200, { epg_listings: [] }, null, a);
  if (a === 'get_vod_categories') return send(res, 200, [{ category_id: '1', category_name: 'Action', parent_id: 0 }, { category_id: '2', category_name: 'Drama', parent_id: 0 }], null, a);
  if (a === 'get_vod_streams') {
    var v = [], i; for (i = 1; i <= CFG.vod; i++) v.push({ num: i, name: vname(i), stream_type: 'movie', stream_id: 5000 + i, stream_icon: pic(i), rating: '6.5', added: String(1700000000 + i), category_id: String(1 + i % 2), container_extension: 'mp4' });
    if (q.category_id) v = v.filter(function (x) { return x.category_id === String(q.category_id); });
    return send(res, 200, v, null, a);
  }
  if (a === 'get_series_categories') return send(res, 200, CFG.names ? [{ category_id: '1', category_name: 'Drama', parent_id: 0 }] : [], null, a);
  if (a === 'get_series') { var sr = [], k; for (k = 1; CFG.names && k <= 12; k++) sr.push({ num: k, name: 'EN| Saga ' + k + ' S0' + (1 + k % 3), series_id: 8000 + k, cover: pic(k), category_id: '1', last_modified: String(1700000000 + k) }); return send(res, 200, sr, null, a); }
  if (a === 'get_series_info' && CFG.film) {
    var sn = Number(q.series_id) - 8000, ep = {}, x, y0; for (x = 1; x <= 2; x++) { ep[x] = []; for (y0 = 1; y0 <= 6; y0++) ep[x].push({ id: String(sn * 1000 + x * 100 + y0), episode_num: y0, title: 'Part ' + y0, container_extension: 'mkv', info: { duration: '00:45:00', movie_image: CFG.backs ? 'http://127.0.0.1:' + PORT + '/wide/still' + sn + '-' + x + '-' + y0 : '' } }); }
    return send(res, 200, { info: { name: 'Saga ' + sn, plot: 'A saga in two seasons. '.repeat(8), cover: '', releaseDate: '2015-03-01', backdrop_path: [] }, episodes: ep }, null, a);
  }
  if (a === 'get_vod_info') { var n = Number(q.vod_id) - 5000; return send(res, 200, { info: { name: vname(n), tmdb_id: CFG.names && n % 16 === 5 ? 70000 + n : '', plot: 'Plot ' + n, movie_image: CFG.names ? pic(n) : CFG.pics ? 'http://127.0.0.1:' + PORT + '/img/info' + n + '.png' : '', rating: '6.5', duration: '01:00:00', backdrop_path: wides('film' + n) }, movie_data: { stream_id: Number(q.vod_id), name: 'Movie ' + n, container_extension: 'mp4' } }, null, a); }
  return send(res, 200, [], null, a);
}
/* M3U playlist: live channels (with tvg-id / logo / group), movies, series episodes, a url-tvg guide; m3uOrder=rev reverses it */
function m3u() {
  var base = 'http://127.0.0.1:' + PORT, out = ['#EXTM3U url-tvg="' + base + '/m3u/epg.xml"'], live = [], i, g;
  for (i = 1; i <= CFG.n; i++) { g = GEN[i % GEN.length]; live.push('#EXTINF:-1 tvg-id="ch' + i + '.tv" tvg-name="Channel ' + i + ' HD" tvg-logo="" group-title="' + g + '",Channel ' + i + ' HD\n' + base + '/stream/' + (1000 + i) + '.ts'); }
  for (i = 1; i <= CFG.m3uExtra; i++) live.push('#EXTINF:-1 group-title="New",New ' + i + '\n' + base + '/stream/' + (9000 + i) + '.ts');
  if (CFG.m3uOrder === 'rev') live.reverse();
  out = out.concat(live);
  for (i = 1; i <= CFG.vod; i++) out.push('#EXTINF:-1 tvg-logo="" group-title="' + (i % 2 ? 'Action' : 'Drama') + '",Movie ' + i + ' (20' + (10 + i % 14) + ')\n' + base + '/movie/u/p/vod' + (5000 + i) + '.mp4');
  for (i = 1; i <= 6; i++) out.push('#EXTINF:-1 group-title="Series",Show A S01 E0' + i + '\n' + base + '/series/u/p/ep' + (7000 + i) + '.mp4');
  return out.join('\n') + '\n';
}
function xmltv() {
  var now = Math.floor(Date.now() / 1000), s0 = now - (now % 1800), out = ['<?xml version="1.0" encoding="UTF-8"?>', '<tv>'], i, k;
  function ts(x) { return new Date(x * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14) + ' +0000'; }
  for (i = 1; i <= Math.min(CFG.n, 60); i++) out.push('<channel id="ch' + i + '.tv"><display-name>Channel ' + i + ' HD</display-name></channel>');   // XMLTV: all channels first
  for (i = 1; i <= Math.min(CFG.n, 60); i++) for (k = -1; k < 4; k++) out.push('<programme start="' + ts(s0 + k * 1800) + '" stop="' + ts(s0 + (k + 1) * 1800) + '" channel="ch' + i + '.tv"><title>Guide show ' + (k + 2) + '</title><desc>From XMLTV</desc></programme>');
  out.push('</tv>'); return out.join('\n');
}
function stream(id, res) {
  count('stream');
  var dead = String(CFG.dead).split(',').filter(Boolean);
  if (dead.indexOf(String(id)) >= 0) return send(res, 404, 'gone', 'text/plain', 'stream');
  return send(res, 200, Buffer.alloc(188 * 20, 0x47), 'video/mp2t', 'stream');
}
http.createServer(function (req, res) {
  var u = url.parse(req.url, true), p = decodeURIComponent(u.pathname), q = u.query;
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST' }); return res.end(); }
  if (p === '/__cfg') { for (var k in q) CFG[k] = isNaN(Number(q[k])) ? q[k] : Number(q[k]); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(CFG)); }
  if (p === '/__stats') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(STATS)); }
  if (p === '/__reset') { STATS = {}; res.writeHead(200); return res.end('ok'); }
  if (/\/portal\.php$/.test(p) || /\/load\.php$/.test(p)) return stalker(q, res);
  if (/\/player_api\.php$/.test(p)) return xtream(q, res);
  if (p === '/__film') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ now: FC.now, max: FC.max, bytes: FC.bytes, log: FC.log })); }
  if (p === '/__film0') { FC.max = FC.now; FC.bytes = 0; FC.log = []; FC.shut = []; res.writeHead(200); return res.end('ok'); }
  if (/^\/wide\//.test(p)) { count('wide'); return wide(p.slice(6), res); }
  if (/^\/img\//.test(p) && !fs.existsSync(path.join(APP, p))) { count('img'); res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); return res.end(PNG); }
  if (/^\/img404\//.test(p)) { count('img404'); res.writeHead(404); return res.end('nf'); }
  if (/^\/(cm|hub|tvm|wiki|wd|tmdb3|tmdbimg|dns|eps)(\/|$)/.test(p)) return films(p, u, q, res);
  if (/^\/imgslow\//.test(p)) { count('imgslow'); var sl = setTimeout(function () { try { res.writeHead(200, { 'Content-Type': 'image/png', 'Access-Control-Allow-Origin': '*' }); res.end(PNG); count('imgslow:done'); } catch (e) {} }, 8000); req.on('close', function () { clearTimeout(sl); }); return; }
  if (/^\/wsrv\//.test(p)) { count('wsrv'); if (CFG.wsrvHang) return; res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); return res.end(PNG); }   // the image cache, standing in for wsrv.nl
  if (/^\/imghang\//.test(p)) { count('imghang'); var hg = setTimeout(function () { try { res.writeHead(504); res.end(); } catch (e) {} }, 90000); req.on('close', function () { clearTimeout(hg); count('imghang:closed'); }); return; }
  if (p === '/m3u/list.m3u') { count('m3u:list'); return send(res, 200, m3u(), 'audio/x-mpegurl', 'm3u'); }
  if (p === '/m3u/epg.xml') { count('m3u:epg'); return send(res, 200, xmltv(), 'text/xml', 'epg'); }
  var fm = CFG.film && (p.match(/^\/xt\/(?:movie|series)\/u1\/p1\/(\d+)\.\w+$/) || p.match(/^\/stream\/vod(\d+)\.\w+$/)); if (fm) return film(req, res, fm[1]);
  var m = p.match(/^\/stream\/([\w]+)\.\w+$/) || p.match(/^\/xt\/live\/[^\/]+\/[^\/]+\/(\d+)\.\w+$/) || p.match(/^\/(?:movie|series)\/[^\/]+\/[^\/]+\/(\w+)\.\w+$/); if (m) return stream(m[1], res);
  if (p.indexOf('$WEBAPIS/webapis/webapis.js') >= 0) { res.writeHead(200, { 'Content-Type': MIME['.js'] }); return res.end(fs.readFileSync(SIM)); }
  var f = path.join(APP, p === '/' ? 'index.html' : p);
  if (f.indexOf(APP) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(f));
}).listen(PORT, '127.0.0.1', function () { console.log('mock server on ' + PORT + ' serving ' + APP); });
