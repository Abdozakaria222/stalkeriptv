/* AVPlay simulator for testing the app in a desktop browser (served as $WEBAPIS/webapis/webapis.js by mock-server.js).
 * Follows the state rules of Samsung's AVPlay reference and THROWS on a call made in the wrong state, so the tests catch
 * lifecycle mistakes (every violation is recorded in __sim.viol):
 *   open: NONE|IDLE -> IDLE   setBufferingParam: IDLE only, >= 4 s   prepareAsync: IDLE|READY -> READY (async)   play: READY|PAUSED -> PLAYING
 *   stop: any -> IDLE   close: any -> NONE   setListener / setDisplayRect / setDisplayMethod: IDLE|READY|PLAYING|PAUSED
 * Timing model (stated, not measured on a TV): open 15 ms, stop 20 ms, close 60 ms (synchronous, they block the page like on the TV);
 * prepare = HTTP request to the stream URL + initial buffer x 250 ms per buffered second (stream arrives at 4x real time);
 * AVPlay's own default when no valid buffer is set: 10 s; first picture 80 ms after play().
 * Seeking (Samsung's reference for seekTo / jumpForward: asynchronous, "other APIs are blocked until one callback fires";
 * in PLAYING "buffered data is flushed and buffering restarts"; pause() "fails with InvalidAccessError during async operations
 * such as seekTo"; setTimeoutForBuffering: onbufferingcomplete fires after it whatever was buffered, default 20 s):
 * a seek takes seekCfg.rtt ms for the server's answer plus the resume buffer refilled at seekCfg.rate x real time (capped by the
 * buffering timeout). Any other call made before it ends really blocks the page until it ends (busy wait, like the TV) and is
 * recorded in __sim.blocked and __sim.viol. One stale time update with the old position arrives 120 ms after the seek starts. */
(function () {
  var C = window.__simCfg || {};
  var FILL = C.fill || 250, OPEN = C.openCost || 15, CLOSE = C.closeCost || 60, STOP = C.stopCost || 20, FIRST = C.first || 80, DEF_BUF = 10;
  var sim = window.__sim = { log: [], viol: [], counts: {}, state: 'NONE', url: '', inst: 0, frames: [], buf: {}, rejected: 0, accepted: 0, errs: [] };
  var L = {}, timers = [], tick = 0, stalled = false, pos = 0, suspended = false, SK = null, skN = 0;
  sim.seekCfg = { rtt: C.seekRtt || 200, rate: C.seekRate || 4 }; sim.blocked = []; sim.seeks = []; sim.bufTimeout = 20;
  sim.video = { w: 1920, h: 1080 }; sim.rect = ''; sim.rects = []; sim.mode = ''; sim.uhdRects = false;
  /* what the viewer sees. A 2020 TV (TU7000, Tizen 5.5): LETTER_BOX in a window smaller than the screen shows no picture while the
   * sound plays (reported for UN55TU7000 in teng-lin/nsh-platform-tizen). sim.tizen9: LETTER_BOX set after a small rect puts the rect
   * back to the whole screen (reported for Tizen 9 in NuvioMedia/NuvioTVSmart #1914). Checked shortly after each change: an app that
   * leaves the picture like that is reported as a violation.
   * sim.uhdRects: the TV takes a rect of 3840x2160. The owner's TV does, and then shows the top left quarter of the picture at twice its
   * size (his photos of 2026-12-25): "cut". sim.plane4k: a TV that places 4K in 3840x2160 (his photo of 3.8.4: a quarter of the screen) */
  sim.tizen9 = !!C.tizen9; sim.plane4k = false;
  sim.shows = function () {
    if (sim.state !== 'PLAYING' && sim.state !== 'PAUSED' && sim.state !== 'READY') return 'nothing plays';
    if (sim.rect !== '0,0,1920,1080' && sim.rect !== '0,0,3840,2160' && /LETTER_BOX/.test(sim.mode)) return 'sound only (letter box in a small window)';
    var r = sim.rect.split(',').map(Number); if (r[0] >= 1920 && !sim.uhdRects) return 'off the screen';
    if (sim.plane4k && sim.video.w >= 2560) return r.map(function (v) { return v / 2; }).join(',');
    return r[0] + r[2] > 1920 || r[1] + r[3] > 1080 ? 'cut: ' + Math.round(192000 / r[2]) + '% of the width, enlarged' : sim.rect;
  };
  function look() { clearTimeout(look.t); look.t = setTimeout(function () { var w = sim.shows(); if (/sound only|off the|cut:/.test(w)) sim.viol.push({ fn: 'picture not ' + (/cut/.test(w) ? 'whole: ' : 'visible: ') + w + ' ' + sim.rect, state: sim.state, t: now() }); }, 60); }
  function now() { return performance.now(); }
  function busy(ms) { var e = now() + ms; while (now() < e) { /* the real calls are synchronous */ } }
  function rec(ev, x) { sim.log.push({ ev: ev, t: now(), url: sim.url, x: x }); sim.counts[ev] = (sim.counts[ev] || 0) + 1; if (sim.log.length > 4000) sim.log.splice(0, 1000); }
  function err(name, msg) { var e = new Error(name + ': ' + msg); e.name = name; return e; }
  function need(fn, ok) { if (ok.indexOf(sim.state) < 0) { sim.viol.push({ fn: fn, state: sim.state, t: now() }); throw err('InvalidStateError', fn + ' in ' + sim.state); } }
  function clearT() { timers.forEach(clearTimeout); timers = []; clearInterval(tick); tick = 0; stalled = false; }
  function later(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
  /* a call made while a seek is in flight waits for the seek to end (the TV blocks the page the same way) */
  function gate(fn) {
    if (!SK) return;
    var rem = Math.max(0, SK.end - now());
    sim.blocked.push({ fn: fn, ms: Math.round(rem), t: now() }); sim.viol.push({ fn: fn + ' during a seek (blocked ' + Math.round(rem) + ' ms)', state: sim.state, t: now() });
    busy(rem); finishSeek(SK.id);
  }
  function finishSeek(id) {
    if (!SK || SK.id !== id) return; var k = SK; SK = null;
    if (k.my === sim.inst) { pos = k.to; stalled = false; rec('seeked', k.to); if (sim.state === 'PLAYING') startTicks(k.my); }
    setTimeout(function () { if (k.my === sim.inst && L.onbufferingcomplete) L.onbufferingcomplete(); if (k.ok) k.ok(); }, 0);
  }
  sim.seeking = function () { return !!SK; };
  function isVod(u) { return /\/(vod|media|movie|series)/i.test(u) || /vod\d/.test(u); }
  function startTicks(my) {
    clearInterval(tick);
    tick = setInterval(function () { if (my !== sim.inst || stalled || suspended || sim.state !== 'PLAYING') return; pos += 500; if (L.oncurrentplaytime) L.oncurrentplaytime(pos); }, 500);
  }
  var av = {
    /* Samsung: a <video> and AVPlay cannot play at the same time - one that still has an address when AVPlay opens is a mistake of the app */
    open: function (u) { gate('open'); rec('open'); need('open', ['NONE', 'IDLE']); if (document.querySelector('video[src]')) sim.viol.push({ fn: 'open while a <video> is loaded', state: sim.state, t: now() }); busy(OPEN); sim.inst++; sim.state = 'IDLE'; sim.url = String(u); sim.buf = {}; L = {}; pos = 0; stalled = false; sim.bufTimeout = 20; },
    close: function () { gate('close'); rec('close'); busy(CLOSE); clearT(); sim.inst++; sim.state = 'NONE'; L = {}; },
    stop: function () { gate('stop'); rec('stop'); busy(STOP); clearT(); sim.inst++; if (sim.state !== 'NONE') sim.state = 'IDLE'; },
    getState: function () { gate('getState'); return sim.state; },
    setListener: function (o) { gate('setListener'); rec('setListener'); need('setListener', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); L = o || {}; },
    setBufferingParam: function (opt, unit, amt) { gate('setBufferingParam');
      rec('setBufferingParam', opt + '=' + amt); need('setBufferingParam', ['IDLE']);
      if (unit !== 'PLAYER_BUFFER_SIZE_IN_SECOND' || !(Number(amt) >= 4)) { sim.rejected++; throw err('InvalidValuesError', 'time buffer must be at least 4 seconds'); }
      sim.accepted++; sim.buf[opt === 'PLAYER_BUFFER_FOR_PLAY' ? 'play' : 'resume'] = Number(amt);
    },
    setTimeoutForBuffering: function (s) { gate('setTimeoutForBuffering'); rec('setTimeoutForBuffering', s); need('setTimeoutForBuffering', ['IDLE', 'READY', 'PLAYING', 'PAUSED']); if (Number(s) > 0) sim.bufTimeout = Number(s); },
    /* rects are 1920x1080-based (Samsung); sim.uhdRects = true lets a 4K-sized rect through, like a TV that takes it */
    setDisplayRect: function (x, y, w, h) { gate('setDisplayRect'); rec('setDisplayRect', [x, y, w, h].join(',')); need('setDisplayRect', ['IDLE', 'READY', 'PLAYING', 'PAUSED']);
      var W = sim.uhdRects ? 3840 : 1920, H = sim.uhdRects ? 2160 : 1080;
      if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > W || y + h > H) throw err('InvalidValuesError', 'rect out of the screen');
      sim.rect = [x, y, w, h].join(','); sim.rects.push(sim.rect); look(); },
    /* only the three modes Samsung documents; anything else is InvalidValuesError (Tizen 5.5) */
    setDisplayMethod: function (m) { gate('setDisplayMethod'); rec('setDisplayMethod', m); need('setDisplayMethod', ['IDLE', 'READY', 'PLAYING', 'PAUSED']);
      if (['PLAYER_DISPLAY_MODE_LETTER_BOX', 'PLAYER_DISPLAY_MODE_FULL_SCREEN', 'PLAYER_DISPLAY_MODE_AUTO_ASPECT_RATIO'].indexOf(m) < 0) { sim.viol.push({ fn: 'setDisplayMethod ' + m + ' (not a documented mode)', state: sim.state, t: now() }); throw err('InvalidValuesError', 'mode'); }
      sim.mode = m; if (sim.tizen9 && /LETTER_BOX/.test(m)) sim.rect = '0,0,1920,1080'; look(); },
    prepare: function () { gate('prepare'); rec('prepare-SYNC'); sim.viol.push({ fn: 'prepare (synchronous)', state: sim.state, t: now() }); need('prepare', ['IDLE', 'READY']); busy(1500); sim.state = 'READY'; },
    prepareAsync: function (ok, fail) { gate('prepareAsync');
      rec('prepareAsync'); need('prepareAsync', ['IDLE', 'READY']);
      var my = sim.inst, u = sim.url.replace(/^\w+\s+/, ''), secs = sim.buf.play || DEF_BUF;
      if (sim.failNext) { sim.failNext = false; later(function () { if (my === sim.inst) { rec('prepareError'); if (fail) fail('PLAYER_ERROR_CONNECTION_FAILED'); } }, 300); return; }
      fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).then(function () {
        if (my !== sim.inst) return;
        later(function () { if (my !== sim.inst) return; sim.state = 'READY'; rec('prepared', secs); if (ok) ok(); }, secs * FILL);
      }, function () { if (my !== sim.inst) return; rec('prepareError'); if (fail) fail('PLAYER_ERROR_CONNECTION_FAILED'); });
    },
    play: function () { gate('play');
      rec('play'); need('play', ['READY', 'PAUSED']); var my = sim.inst, was = sim.state; sim.state = 'PLAYING'; look();
      if (was === 'PAUSED') { startTicks(my); return; }
      later(function () { if (my !== sim.inst) return; sim.frames.push({ t: now(), url: sim.url }); rec('frame'); if (L.oncurrentplaytime) L.oncurrentplaytime(pos); startTicks(my); }, FIRST);
    },
    pause: function () { rec('pause'); if (SK) { sim.viol.push({ fn: 'pause during a seek (InvalidAccessError)', state: sim.state, t: now() }); throw err('InvalidAccessError', 'pause during seek'); } need('pause', ['READY', 'PLAYING', 'PAUSED']); sim.state = 'PAUSED'; },
    seekTo: function (ms, ok, fail) {
      rec('seekTo', ms); gate('seekTo'); need('seekTo', ['IDLE', 'READY', 'PLAYING', 'PAUSED']);
      var my = sim.inst, c = sim.seekCfg, refill = (sim.state === 'PLAYING' || sim.state === 'PAUSED') ? (sim.buf.resume || DEF_BUF) : (sim.buf.play || DEF_BUF);
      var dur = c.rtt + Math.min(refill * 1000 / c.rate, sim.bufTimeout * 1000), id = ++skN, playing = sim.state === 'PLAYING';
      SK = { id: id, to: Math.max(0, Number(ms) || 0), end: now() + dur, ok: ok, fail: fail, my: my }; sim.seeks.push({ to: SK.to, ms: Math.round(dur), cb: !!ok });
      if (playing) { stalled = true; later(function () { if (my === sim.inst && L.onbufferingstart) L.onbufferingstart(); }, 0); later(function () { if (my === sim.inst && SK && L.oncurrentplaytime) L.oncurrentplaytime(pos); }, 120); }
      setTimeout(function () { finishSeek(id); }, dur);   // a plain timer: stop() during the seek does not cancel it (it blocks until it ends)
    },
    getDuration: function () { gate('getDuration'); return isVod(sim.url) ? 3600000 : 0; },
    getCurrentTime: function () { gate('getCurrentTime'); return pos; },
    suspend: function () { gate('suspend'); rec('suspend'); need('suspend', ['READY', 'PLAYING', 'PAUSED']); suspended = true; },
    restore: function () { gate('restore'); rec('restore'); need('restore', ['NONE', 'PLAYING', 'PAUSED']); suspended = false; },
    getCurrentStreamInfo: function () { gate('getCurrentStreamInfo'); return [{ type: 'VIDEO', index: 0, extra_info: '{"fourCC":"H264","Width":"' + sim.video.w + '","Height":"' + sim.video.h + '","framerate":"25"}' }, { type: 'AUDIO', index: 1, extra_info: '{"fourCC":"AAC","channels":"2","sample_rate":"48000"}' }]; },
    getStreamingProperty: function () { gate('getStreamingProperty'); return '4500000'; },
    getTotalTrackInfo: function () { gate('getTotalTrackInfo'); return []; },
    setSelectTrack: function () { gate('setSelectTrack'); }, setSilentSubtitle: function () { gate('setSilentSubtitle'); }, setSubtitlePosition: function () { gate('setSubtitlePosition'); }, setSpeed: function () { gate('setSpeed'); }
  };
  /* fault injection used by the tests */
  sim.drop = function (afterMs) { rec('inject-drop'); stalled = true; if (L.onbufferingstart) L.onbufferingstart(); var my = sim.inst; later(function () { if (my === sim.inst && L.onerror) { sim.errs.push(now()); L.onerror('PLAYER_ERROR_CONNECTION_FAILED'); } }, afterMs || 2000); };
  sim.stall = function () { rec('inject-stall'); stalled = true; if (L.onbufferingstart) L.onbufferingstart(); };
  sim.end = function () { rec('inject-end'); stalled = true; if (L.onstreamcompleted) L.onstreamcompleted(); };
  sim.reset = function () { sim.log = []; sim.viol = []; sim.counts = {}; sim.frames = []; sim.rejected = 0; sim.accepted = 0; sim.blocked = []; sim.seeks = []; };
  sim.pos = function () { return pos; };
  window.webapis = { avplay: av };
})();
