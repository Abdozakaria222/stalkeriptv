// The app with invented content (names and pictures of our own) and real test streams: node server.js <port> <media folder> [web app folder]
'use strict';
var http = require('http'), fs = require('fs'), path = require('path'), url = require('url'), PORT = Number(process.argv[2]), MEDIA = path.resolve(process.argv[3]), APP = process.argv[4] ? path.resolve(process.argv[4]) : '', PICS = path.join(__dirname, 'pics'), B = 'http://127.0.0.1:' + PORT;
var CATS = ['أخبار', 'رياضة', 'أفلام', 'مسلسلات', 'وثائقي', 'أطفال', 'موسيقى', 'مطبخ', 'BEST SPORTS | 4K UHD'];
var CH = [['عام HD', 0, 'صباح الخير'], ['محلية HD', 0, 'من قلب المدينة'], ['أفلام زمان HD', 2, 'سهرة الجمعة'], ['وثائقي 2 HD', 4, 'أعماق البحر'], ['سينما 2 HD', 2, 'ظل الجبل'], ['رياضة 3 HD', 1, 'كرة يد'], ['مسلسلات 2 HD', 3, 'بيت العيلة'], ['مطبخ HD', 7, 'أكلة النهارده'], ['أخبار HD', 0, 'نشرة التاسعة'], ['وثائقي HD', 4, 'رحلة في الصحراء'], ['سينما 1 HD', 2, 'ليلة بيضا'], ['رياضة 1 4K', 1, 'استوديو المباراة', 'تحليل مباراة الليلة مع ضيوف الاستوديو، ولقطات من الملعب.'], ['رياضة 2 SD', 1, 'سباق الدراجات'], ['KIDS HD', 5, 'حكايات قبل النوم'], ['موسيقى HD', 6, 'سهرة طرب'], ['مسلسلات HD', 3, 'محطة 44'], ['أفلام FHD', 2, 'أثر على الرمل'], ['WORLD SPORTS PREMIUM 1 FHD', 8, 'Evening football: the long title of a programme that does not fit'], ['WORLD SPORTS PREMIUM 2 4K HDR', 8, 'Tennis'], ['NEWS 24', 0, 'Headlines']];
var NEXT = [['ملخص الأسبوع', 45], ['حديث الملاعب', 45], ['سهرة الليلة', 90], ['إعادة: استوديو المباراة', 60]];
var MOV = [['الفنار الأخير', 'lighthouse', '2025', '7.8', 'دراما، غموض', 'حارس فنار قديم يلتقط إشارة استغاثة من مركب غرقت قبل ثلاثين سنة.'], ['قمر على السطوح', 'rooftops', '2024', '7.1', 'كوميديا', 'سكان عمارة واحدة يتشاركوا طبق الدش الوحيد اللي شغال في ليلة النهائي.'], ['ظل الجبل', 'mountains', '2023', '6.9', 'مغامرة', 'رحلة ثلاثة أيام على طريق مهجور بين جبلين.'], ['رفيق الحوت', 'whale', '2025', '8.0', 'عائلي', 'غواصة شابة تتبع صوتاً لا يسمعه غيرها.'], ['مطر في آخر الشارع', 'rain', '2022', '7.4', 'رومانسي', 'لقاء واحد كل سنة في نفس الليلة الممطرة.'], ['أثر على الرمل', 'dunes', '2024', '6.8', 'غموض', 'ثلاثة رحالة وخريطة ناقصة.'], ['ليلة بيضا', 'cabin', '2021', '7.0', 'إثارة', 'كوخ وسط الثلج، وضيف ما حدش مستنيه.'], ['EN - The Long Road Back To The Harbour (2019) FHD', 'station', '2019', '6.2', 'Drama', 'A driver returns to the town he left as a child, and finds every light still on.']];
for (var k = 1; k <= 14; k++) MOV.push([['حكاية البحر', 'EN - Blue Window (2018) HD', 'باب السما', 'NF - Second Floor', 'الورشة', 'آخر أتوبيس', 'Paper Boats 2017'][k % 7] + (k > 7 ? ' 2' : ''), k % 3 ? '' : ['cabin', 'dunes', 'rain'][k % 9 / 3 | 0], String(2010 + k), '6.' + k % 9, 'دراما', '']);
var SER = [['محطة 44', 'station', '2024', '8.1', 'دراما، جريمة', 'محطة بنزين على طريق صحراوي، وكل ليلة زبون واحد بس.'], ['بيت العيلة', 'cabin', '2023', '7.2', 'اجتماعي', 'أربع إخوات وبيت واحد وقرار لازم يتاخد.'], ['TR - Harbour Lights S02', 'rain', '2022', '6.7', 'Drama', '']];
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
var LEN = { 'hd.ts': 150, 'uhd.ts': 120, 'sd.ts': 150 }, open = 0, most = 0, log = [];
function note(x) { log.push(Object.assign({ t: Date.now() }, x)); if (log.length > 4000) log.shift(); }
function b64(s) { return Buffer.from(s).toString('base64'); }
function epg(id) { var c = CH[(id - 1001) % CH.length], now = Math.floor(Date.now() / 1000), a = now - 46 * 60, out = [[c[2], 90, c[3] || '']].concat(NEXT), t = a; return out.map(function (x) { var o = { title: b64(x[0]), description: b64(x[2] || ''), start_timestamp: String(t), stop_timestamp: String(t + x[1] * 60) }; t += x[1] * 60; return o; }); }
function js(res, o) { setTimeout(function () { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); }, 25); }
function pic(k, n) { return n ? B + '/pics/' + k + '-' + n + '.jpg' : ''; }
function begin(req, res, what) { var done = false, me = { what: what, ua: String(req.headers['user-agent'] || '').slice(0, 60), range: req.headers.range || '', open: ++open }; most = Math.max(most, open); note(me); function end() { if (done) return; done = true; open--; note({ what: 'closed ' + what }); } res.on('close', end); return end; }
/* a channel: the file sent at its own speed, over and over, with 2 s ahead */
function live(req, res, f) {
  var p = path.join(MEDIA, f), size = fs.statSync(p).size, rate = size / LEN[f], fd = fs.openSync(p, 'r'), pos = 0, sent = 0, t0 = Date.now(), buf = Buffer.alloc(1 << 20), end = begin(req, res, 'live ' + f);
  res.writeHead(200, { 'Content-Type': 'video/mp2t', 'Access-Control-Allow-Origin': '*' }); if (req.method === 'HEAD') { fs.closeSync(fd); end(); return res.end(); }
  var t = setInterval(function () {
    var want = (Date.now() - t0) / 1000 * rate + rate * 2, n;
    while (sent < want) { if (res.writableLength > 8e6) return; n = fs.readSync(fd, buf, 0, Math.min(buf.length, Math.ceil(want - sent)), pos); if (!n) { pos = 0; continue; } res.write(Buffer.from(buf.slice(0, n))); pos += n; sent += n; }
  }, 60);
  res.on('close', function () { clearInterval(t); try { fs.closeSync(fd); } catch (e) {} });
}
function film(req, res, f) {
  var p = path.join(MEDIA, f), size = fs.statSync(p).size, r = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), a = r ? Number(r[1]) : 0, z = r && r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
  if (a >= size) { note({ what: '416 ' + f }); res.writeHead(416, { 'Content-Range': 'bytes */' + size }); return res.end(); }
  begin(req, res, 'film ' + f);
  res.writeHead(r ? 206 : 200, Object.assign({ 'Content-Type': f.slice(-3) === 'mp4' ? 'video/mp4' : 'video/x-matroska', 'Accept-Ranges': 'bytes', 'Content-Length': z - a + 1, 'Access-Control-Allow-Origin': '*' }, r ? { 'Content-Range': 'bytes ' + a + '-' + z + '/' + size } : {}));
  if (req.method === 'HEAD') return res.end(); var s = fs.createReadStream(p, { start: a, end: z }); s.on('error', function () {}); s.pipe(res); res.on('close', function () { s.destroy(); });
}
process.on('uncaughtException', function (e) { console.log('ERROR ' + (e && e.stack || e)); note({ what: 'ERROR ' + (e && e.message) }); });
http.createServer(function (req, res) {
  req.on('error', function () {}); res.on('error', function () {});
  var u = url.parse(req.url, true), p = decodeURIComponent(u.pathname), q = u.query, a = q.action || '', m, f;
  if (/player_api\.php$/.test(p)) {
    if (!a) return js(res, { user_info: { auth: 1, status: 'Active', exp_date: String(Math.floor(Date.now() / 1000) + 82 * 86400), max_connections: '2', active_cons: String(open), is_trial: '0' }, server_info: { url: '127.0.0.1', port: String(PORT) } });
    if (a === 'get_live_categories') return js(res, CATS.map(function (c, i) { return { category_id: String(i + 1), category_name: c }; }));
    if (a === 'get_live_streams') return js(res, Array.apply(null, Array(300)).map(function (x, i) { var c = CH[i % CH.length]; return { num: i + 1, name: c[0], stream_type: 'live', stream_id: 1001 + i, stream_icon: '', epg_channel_id: '', category_id: String(c[1] + 1) }; }));
    if (a === 'get_short_epg') return js(res, { epg_listings: epg(Number(q.stream_id)) });
    if (a === 'get_vod_categories') return js(res, ['دراما', 'كوميديا', 'مغامرات', 'عائلي', 'أفلام أجنبي مترجمة 2024'].map(function (c, i) { return { category_id: String(i + 1), category_name: c }; }));
    if (a === 'get_vod_streams') return js(res, MOV.map(function (x, i) { return { num: i + 1, name: x[0], stream_type: 'movie', stream_id: 5001 + i, stream_icon: pic('p', x[1]), rating: x[3], added: String(1700000000 - i), category_id: String(1 + i % 5), container_extension: 'mp4' }; }).filter(function (x) { return !q.category_id || x.category_id === q.category_id; }));
    if (a === 'get_vod_info') { m = MOV[Number(q.vod_id) - 5001]; return js(res, { info: { name: m[0], plot: m[5], movie_image: pic('p', m[1]), rating: m[3], releasedate: m[2] + '-01-01', genre: m[4], duration: '00:10:00', backdrop_path: m[1] ? [pic('w', m[1]), pic('w', 'rain')] : [] }, movie_data: { stream_id: Number(q.vod_id), name: m[0], container_extension: 'mp4' } }); }
    if (a === 'get_series_categories') return js(res, [{ category_id: '1', category_name: 'دراما' }, { category_id: '2', category_name: 'اجتماعي' }]);
    if (a === 'get_series') return js(res, SER.map(function (x, i) { return { num: i + 1, name: x[0], series_id: 8001 + i, cover: pic('p', x[1]), plot: x[5], genre: x[4], releaseDate: x[2] + '-01-01', rating: x[3], backdrop_path: [pic('w', x[1])], category_id: String(1 + i % 2), last_modified: String(1700000000 - i) }; }));
    if (a === 'get_series_info') { m = SER[Number(q.series_id) - 8001]; var ep = {}; [1, 2, 3].forEach(function (s) { ep[s] = []; for (var e = 1; e <= 9; e++) ep[s].push({ id: q.series_id + String(s * 100 + e), episode_num: e, title: ['الليلة الأولى', 'عربية زرقا', 'النور قطع', 'رقم غلط', 'آخر زبون', 'الباب التاني', 'رسالة قديمة', 'الطريق الفرعي', 'قبل الفجر'][e - 1], container_extension: 'mkv', info: { duration: '00:10:00', movie_image: pic('w', ['station', 'rain', 'dunes', 'cabin', 'rooftops'][e % 5]) } }); }); return js(res, { info: { name: m[0], plot: m[5], cover: pic('p', m[1]), releaseDate: m[2] + '-01-01', rating: m[3], genre: m[4], backdrop_path: [pic('w', m[1])] }, episodes: ep }); }
    return js(res, []);
  }
  if (p === '/__log') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ open: open, most: most, log: log })); }
  if (p === '/__clear') { log = []; most = open; return res.end('ok'); }
  if ((m = p.match(/^\/pics\/([\w-]+\.jpg)$/))) { f = path.join(PICS, m[1]); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=600' }); return res.end(fs.readFileSync(f)); }
  if ((m = p.match(/\/live\/[^/]+\/[^/]+\/(\d+)\.\w+$/))) { f = (Number(m[1]) - 1001) % CH.length; return live(req, res, f === 11 || f === 18 ? 'uhd.ts' : f === 12 ? 'sd.ts' : 'hd.ts'); }
  if ((m = p.match(/\/(movie|series)\/[^/]+\/[^/]+\/(\d+)\.(\w+)$/))) return film(req, res, m[3] === 'mp4' ? 'film.mp4' : 'film.mkv');
  if (!APP) { res.writeHead(404); return res.end('nf'); }
  f = path.join(APP, p === '/' ? 'index.html' : p); if (f.indexOf(APP) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(f));
}).listen(PORT, '127.0.0.1', function () { console.log('test server on ' + PORT); });
