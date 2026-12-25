/* Runs in the page (run.js, scenario "skins"): which texts are cut at their box, run over each other or leave the screen. It goes by
 * the ink of the letters, not by their boxes: the dots of an Arabic letter can be cut while the box looks right.
 *   CUT  a one-line text whose letters are cut above or below      OVER two texts over each other      OUT outside the screen */
module.exports = function () {
  var cx = document.createElement('canvas').getContext('2d'), out = [], all = [], W = innerWidth, H = innerHeight;
  function vis(e) { for (var n = e; n && n !== document.documentElement; n = n.parentElement) { var s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < .05) return false; } return true; }
  function nm(e) { return (e.id ? '#' + e.id : '') + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().replace(/\s+/g, '.') : '') || e.tagName.toLowerCase(); }
  var w = document.createTreeWalker(document.getElementById('app') || document.body, NodeFilter.SHOW_TEXT), t;
  while ((t = w.nextNode())) {
    var s = t.nodeValue.trim(), e = t.parentElement; if (!s || !e || /^(SCRIPT|STYLE)$/.test(e.tagName) || !vis(e)) continue;
    var cs = getComputedStyle(e), r = document.createRange(), rot = false, n; r.selectNodeContents(t); if (cs.fontSize === '0px') continue;
    var rs = [].slice.call(r.getClientRects()).filter(function (q) { return q.width > 1; }); if (!rs.length) continue;
    for (n = e; n && n.id !== 'app'; n = n.parentElement) { var tr = getComputedStyle(n).transform; if (tr && tr !== 'none' && !/^matrix\(1, 0, 0, 1,/.test(tr)) rot = true; } if (rot) continue;
    cx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; var m = cx.measureText(s), lines = {};
    rs.forEach(function (q) { var k = Math.round(q.top); lines[k] = lines[k] || { l: q.left, r: q.right, t: q.top, b: q.bottom }; lines[k].l = Math.min(lines[k].l, q.left); lines[k].r = Math.max(lines[k].r, q.right); });
    Object.keys(lines).forEach(function (k) {
      var q = lines[k], base = q.t + (q.b - q.t) * m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), a = { e: e, s: s, l: q.l, r: q.r, t: base - m.actualBoundingBoxAscent, b: base + m.actualBoundingBoxDescent }, c = { l: 0, r: W, t: 0, b: H }, first = null, n;
      for (n = e; n && n !== document.documentElement; n = n.parentElement) {
        var g = getComputedStyle(n), b; if (g.overflow === 'visible' && g.overflowX === 'visible') continue;
        b = n.getBoundingClientRect(); if (!first) first = { n: n, t: b.top, b: b.bottom }; c.l = Math.max(c.l, b.left); c.r = Math.min(c.r, b.right); c.t = Math.max(c.t, b.top); c.b = Math.min(c.b, b.bottom);
      }
      if (a.b <= c.t + 2 || a.t >= c.b - 2 || a.r <= c.l + 2 || a.l >= c.r - 2) return;                 // not in view
      if (first && first.b - first.t < 260 && Object.keys(lines).length === 1 && (a.b > first.b + 1.5 || a.t < first.t - 1.5)) out.push('CUT ' + nm(e) + ' "' + s.slice(0, 30) + '" in ' + nm(first.n));
      a.l = Math.max(a.l, c.l); a.r = Math.min(a.r, c.r); a.t = Math.max(a.t, c.t); a.b = Math.min(a.b, c.b);
      if (a.l < -1 || a.r > W + 1 || a.t < -1 || a.b > H + 1) out.push('OUT ' + nm(e) + ' "' + s.slice(0, 30) + '"');
      all.push(a);
    });
  }
  for (var i = 0; i < all.length; i++) for (var j = i + 1; j < all.length; j++) {
    var a = all[i], b = all[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 6 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 5) out.push('OVER ' + nm(a.e) + ' "' + a.s.slice(0, 20) + '" x ' + nm(b.e) + ' "' + b.s.slice(0, 20) + '"');
  }
  return out;
};
