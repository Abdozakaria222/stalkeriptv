// Windows: the version he has (3.8.0, by its installer and by its zip) with accounts in it, then the new one over it. Are the accounts still there?
// node winup.js <old setup.exe> <new setup.exe> <old zip folder> <new zip folder> <out>
'use strict';
process.argv.splice(2, 0, 'pc', process.argv[6], 'x');      // what drive.js reads
var D = require('./drive.js'), say = D.say, sleep = D.sleep, ev = D.ev, cp = require('child_process'), fs = require('fs'), path = require('path'), http = require('http'), A = process.argv.slice(5), INST = path.join(process.env.LOCALAPPDATA, 'Programs', 'StalkerTV');
function grab(n) { try { cp.execFileSync('python', [path.join(__dirname, 'grab.py'), path.join(D.OUT, n + '.png')], { timeout: 30000 }); } catch (e) { say('no picture', n, String(e.message).slice(0, 150)); } }
function setup(f) { var t = Date.now(), r = cp.spawnSync(f, ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'], { timeout: 300000 }); say('setup', path.basename(f), 'exit', r.status, Math.round((Date.now() - t) / 1000) + ' s', fs.existsSync(path.join(INST, 'StalkerTV.exe'))); }
function open(dir) { var p = cp.spawn(path.join(dir, 'StalkerTV.exe'), [], { cwd: dir, detached: true, stdio: 'ignore', env: Object.assign({}, process.env, { PC_DEBUG_PORT: '9222' }) }); p.unref(); }
async function close() { cp.spawnSync('taskkill', ['/IM', 'StalkerTV.exe']); await sleep(5000); cp.spawnSync('taskkill', ['/IM', 'StalkerTV.exe', '/F', '/T']); await sleep(2500); say('left running:', (cp.spawnSync('tasklist').stdout.toString().match(/StalkerTV\.exe|msedgewebview2\.exe/g) || []).length); }
/* accounts into the old version's own browser data, from outside: the same address, the same folder, Edge without a window */
async function plant(dir) {
  var srv = http.createServer(function (q, r) { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<title>x</title>'); }); await new Promise(function (r) { srv.listen(8765, '127.0.0.1', r); });
  var edge = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].filter(fs.existsSync)[0], u = path.join(dir, 'profile', 'EBWebView'); say('data folder', u, fs.existsSync(u), 'edge', !!edge);
  var p = cp.spawn(edge, ['--headless=new', '--no-first-run', '--disable-sync', '--remote-debugging-port=9222', '--user-data-dir=' + u, 'http://127.0.0.1:8765/'], { stdio: 'ignore' }); await sleep(6000); await D.connect();
  var s = D.seed('', 'ar', '', ''); delete s.prefs.skin; await ev(function (s) { for (var k in s) localStorage.setItem(k, JSON.stringify(s[k])); return Object.keys(localStorage).length; }, s); await sleep(9000); await D.call('Browser.close'); await sleep(3000); try { p.kill(); } catch (e) {} srv.close(); srv.closeAllConnections && srv.closeAllConnections(); await sleep(1000);
}
async function accounts() { await D.until('the app is up', function () { return !!(window.__tv && window.__stalker); }, 40000); await sleep(1500); return ev('JSON.stringify({n:window.__stalker.S.accounts.map(function(a){return a.name+"/"+a.type}),fav:Object.keys(window.__tv.Store.get("fav_a2",{})||{}).length,scr:window.__stalker.S.screen,ver:window.__tv.VER||""})'); }
async function round(name, dir, put, renew) {
  say('=== ' + name); put(); open(dir); await sleep(16000); grab(name + '-1-old-empty'); await close(); await plant(dir); open(dir); await sleep(16000); grab(name + '-2-old'); await close();
  renew(); open(dir); await sleep(16000); await D.connect(); say(name.toUpperCase(), 'after the update:', await accounts()); grab(name + '-3-new');
  await D.ev(function () { window.__stalker.Nav.init(document.querySelector('.screen.on'), '[data-id="a2"]'); }); await D.key('ok'); if (await D.scr('hub', 30000)) { await sleep(2500); grab(name + '-4-hub'); } await close();
}
(async function () {
  await round('setup', INST, function () { setup(A[0]); }, function () { setup(A[1]); });
  await round('zip', A[2], function () {}, function () { cp.spawnSync('robocopy', [A[3], A[2], '/E'], { timeout: 300000 }); say('unpacked over it', fs.statSync(path.join(A[2], 'StalkerTV.exe')).size); });
  say('page errors', D.errors.length, D.errors); await sleep(500); process.exit(0);
})().catch(async function (e) { say('FAILED', String(e.stack || e)); grab('FAILED'); await sleep(500); process.exit(1); });
