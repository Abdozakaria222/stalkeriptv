// The Poster look's home screen took the whole emulator down (twice, Android 14 phone): which of its effects does it?
// node drive.js android <out> <variant> ./bisect.js
'use strict';
var D = require('./drive.js'), say = D.say, sleep = D.sleep, V = process.argv[4], cp = require('child_process');
var CSS = { plain: '', norot: '.hpi,.hwt,.hw0 b{transform:none!important}', nograd: '.pt,.ps,.btn,.lang,.dbtn{background:#5b1c18!important}', nobg: '#bg,body,html{background-image:none!important}', noshadow: '*{box-shadow:none!important;text-shadow:none!important}', nopics: '.hpi img{display:none!important}', nodash: '.pti{border:0!important}.pti:before,.pti:after{display:none!important}', nobold: '.hwl .hpt,.ptt b,.hbr,.hwt{font-family:sans-serif!important}' };
function mem() { try { return cp.execSync("ps -eo rss,args --sort=-rss | grep -m2 qemu | cut -c1-60").toString().trim().replace(/\s+/g, ' '); } catch (e) { return ''; } }
D.setMode('tap');
(async function () {
  await D.connect('com.abdo.stalkertv3'); await D.until('the app is up', function () { return !!(window.__tv && window.__tv.Skin); }, 40000); say('host', mem());
  await D.start('poster', 'ar', '', ''); await sleep(1500);
  await D.ev(function (c) { var s = document.createElement('style'); s.textContent = c; document.head.appendChild(s); return 1; }, CSS[V] || ''); await sleep(500); await D.shot('b-' + V + '-accounts'); say('host', mem());
  await D.tap('[data-id="a2"]'); for (var i = 0; i < 12; i++) { await sleep(1000); say(i, 'host', mem()); if (i === 1 || i === 5) say('page', await D.ev('window.__stalker.S.screen+" "+document.querySelectorAll("#s-hub img").length')); }
  await D.shot('b-' + V + '-hub'); say('=== ALIVE ' + V); await sleep(800); process.exit(0);
})().catch(async function (e) { say('=== DEAD ' + V, String(e.message).slice(0, 200), 'host', mem()); await sleep(800); process.exit(1); });
