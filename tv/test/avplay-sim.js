/* AVPlay simulator for testing the app in a desktop browser (served as $WEBAPIS/webapis/webapis.js by mock-server.js).
 * Follows the state rules of Samsung's AVPlay reference and THROWS on a call made in the wrong state, so the tests catch
 * lifecycle mistakes (every violation is recorded in __sim.viol):
 *   open: NONE|IDLE -> IDLE   setBufferingParam: IDLE only, >= 4 s   prepareAsync: IDLE|READY -> READY (async)   play: READY|PAUSED -> PLAYING
 *   stop: any -> IDLE   close: any -> NONE   setListener / setDisplayRect / setDisplayMethod: IDLE|READY|PLAYING|PAUSED
 * Timing model (stated, not measured on a TV): open 15 ms, stop 20 ms, close 60 ms (synchronous, they block the page like on the TV);
 * prepare = HTTP request to the stream URL + initial buffer x 250 ms per buffered second (stream arrives at 4x real time);
 * AVPlay's own default when no valid buffer is set: 10 s; first picture 80 ms after play(). */
(function () {
  var C = window.__simCfg || {};
  var FILL = C.fill || 250, OPEN = C.openCost || 15, CLOSE = C.closeCost || 60, STOP = C.stopCost || 20, FIRST = C.first || 80, DEF_BUF = 10;
  var sim = window.__sim = { log: [], viol: [], counts: {}, state: 'NONE', url: '', inst: 0, frames: [], buf: {}, rejected: 0, accepted: 0, errs: [] };
  var L = {}, timers = [], tick = 0, stalled = false, pos = 0, suspended = false;
  function now() { return performance.now(); }
  function busy(ms) { var e = now() + ms; while (now() < e) { /* the real calls are synchronous */ } }
  function rec(ev, x) { sim.log.push({ ev: ev, t: now(), url: sim.url, x: x }); sim.counts[ev] = (sim.counts[ev] || 0) + 1; if (sim.log.length > 4000) sim.log.splice(0, 1000); }
  function err(name, msg) { var e = new Error(name + ': ' + msg); e.name = name; return e; }
  function need(fn, ok) { if (ok.indexOf(sim.state) < 0) { sim.viol.push({ fn: fn, state: sim.state, t: now() }); throw err('InvalidStateError', fn + ' in ' + sim.state); } }
  function clearT() { timers.forEach(clearTimeout); timers = []; clearInterval(tick); tick = 0; stalled = false; }
  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  function isVod(u) { return /\/(vod|media|movie|series)/i.test(u) || /vod\d/.test(u); }
  function startTicks(my) {
    clearInterval(tick);
    tick = setInterval(function () { if (my !== sim.inst || stalled || suspended || sim.state !== 'PLAYING') return; pos += 500; if (L.oncurrentplaytime) L.oncurrentplaytime(pos); }, 500);
  }
  var av = {
    open: function (u) { rec('open'); need('open', ['NONE', 'IDLE']); busy(OPEN); sim.inst++; sim.state = 'IDLE'; sim.url = String(u); sim.buf = {}; L = {}; pos = 0; stalled = false; },
    close: function () { rec('close'); busy(CLOSE); clearT(); sim.inst++; sim.state = 'NONE'; L = {}; },
    stop: function () { rec('stop'); busy(STOP); clearT(); sim.inst++; if (sim.state !== 'NONE') sim.state = 'IDLE'; },
    getState: function () { return sim.state; },
    setListener: function (o) { rec('setListener'); need('setListener', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); L = o || {}; },
    setBufferingParam: function (opt, unit, amt) {
      rec('setBufferingParam', opt + '=' + amt); need('setBufferingParam', ['IDLE']);
      if (unit !== 'PLAYER_BUFFER_SIZE_IN_SECOND' || !(Number(amt) >= 4)) { sim.rejected++; throw err('InvalidValuesError', 'time buffer must be at least 4 seconds'); }
      sim.accepted++; sim.buf[opt === 'PLAYER_BUFFER_FOR_PLAY' ? 'play' : 'resume'] = Number(amt);
    },
    setTimeoutForBuffering: function (s) { rec('setTimeoutForBuffering', s); need('setTimeoutForBuffering', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); },
    setDisplayRect: function () { rec('setDisplayRect'); need('setDisplayRect', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); },
    setDisplayMethod: function () { rec('setDisplayMethod'); need('setDisplayMethod', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); },
    prepare: function () { rec('prepare-SYNC'); sim.viol.push({ fn: 'prepare (synchronous)', state: sim.state, t: now() }); need('prepare', ['IDLE', 'READY']); busy(1500); sim.state = 'READY'; },
    prepareAsync: function (ok, fail) {
      rec('prepareAsync'); need('prepareAsync', ['IDLE', 'READY']);
      var my = sim.inst, u = sim.url.replace(/^\w+\s+/, ''), secs = sim.buf.play || DEF_BUF;
      if (sim.failNext) { sim.failNext = false; later(function () { if (my === sim.inst) { rec('prepareError'); if (fail) fail('PLAYER_ERROR_CONNECTION_FAILED'); } }, 300); return; }
      fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(function () {
        if (my !== sim.inst) return;
        later(function () { if (my !== sim.inst) return; sim.state = 'READY'; rec('prepared', secs); if (ok) ok(); }, secs * FILL);
      }, function () { if (my !== sim.inst) return; rec('prepareError'); if (fail) fail('PLAYER_ERROR_CONNECTION_FAILED'); });
    },
    play: function () {
      rec('play'); need('play', ['READY', 'PAUSED']); var my = sim.inst, was = sim.state; sim.state = 'PLAYING';
      if (was === 'PAUSED') { startTicks(my); return; }
      later(function () { if (my !== sim.inst) return; sim.frames.push({ t: now(), url: sim.url }); rec('frame'); if (L.oncurrentplaytime) L.oncurrentplaytime(pos); startTicks(my); }, FIRST);
    },
    pause: function () { rec('pause'); need('pause', ['READY', 'PLAYING', 'PAUSED']); sim.state = 'PAUSED'; },
    seekTo: function (ms, ok) { rec('seekTo'); need('seekTo', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); var my = sim.inst; later(function () { if (my === sim.inst) { pos = ms; if (ok) ok(); } }, 200); },
    getDuration: function () { return isVod(sim.url) ? 3600000 : 0; },
    getCurrentTime: function () { return pos; },
    suspend: function () { rec('suspend'); need('suspend', ['READY', 'PLAYING', 'PAUSED']); suspended = true; },
    restore: function () { rec('restore'); need('restore', ['NONE', 'PLAYING', 'PAUSED']); suspended = false; },
    getCurrentStreamInfo: function () { return [{ type: 'VIDEO', index: 0, extra_info: '{"fourCC":"H264","Width":"1920","Height":"1080","framerate":"25"}' }, { type: 'AUDIO', index: 1, extra_info: '{"fourCC":"AAC","channels":"2","sample_rate":"48000"}' }]; },
    getStreamingProperty: function () { return '4500000'; },
    getTotalTrackInfo: function () { return []; },
    setSelectTrack: function () {}, setSilentSubtitle: function () {}, setSubtitlePosition: function () {}, setSpeed: function () {}
  };
  /* fault injection used by the tests */
  sim.drop = function (afterMs) { rec('inject-drop'); stalled = true; if (L.onbufferingstart) L.onbufferingstart(); var my = sim.inst; later(function () { if (my === sim.inst && L.onerror) { sim.errs.push(now()); L.onerror('PLAYER_ERROR_CONNECTION_FAILED'); } }, afterMs || 2000); };
  sim.stall = function () { rec('inject-stall'); stalled = true; if (L.onbufferingstart) L.onbufferingstart(); };
  sim.end = function () { rec('inject-end'); stalled = true; if (L.onstreamcompleted) L.onstreamcompleted(); };
  sim.reset = function () { sim.log = []; sim.viol = []; sim.counts = {}; sim.frames = []; sim.rejected = 0; sim.accepted = 0; };
  window.webapis = { avplay: av };
})();
