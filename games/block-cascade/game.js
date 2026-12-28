/* Gem Cascade: swap-and-match-three against the clock. Six gem kinds; four in a row leaves a bomb gem. */
(function () {
  var TAU = Math.PI * 2, W = 7, R = 8, S = 48, X0 = (360 - W * S) / 2, GOAL = 4800;
  var COL = ['#ff4f6d', '#ff9f2e', '#ffe14a', '#46d97a', '#46b4ff', '#b47cff'];
  function top(g) { return 112 + Math.max(0, (g.H - 112 - R * S - 56) / 2); }
  function runs(b) {
    var out = [], x, y, i;
    function scan(n, get) { var s = 0; for (i = 1; i <= n; i++) if (i === n || !get(i) || !get(s) || get(i).k !== get(s).k) { if (i - s >= 3 && get(s)) { var r = []; for (var j = s; j < i; j++) r.push(get.at(j)); out.push(r); } s = i; } }
    for (y = 0; y < R; y++) { var row = function (i) { return b[y][i]; }; row.at = function (j) { return [j, y]; }; scan(W, row); }
    for (x = 0; x < W; x++) { var col = function (i) { return b[i][x]; }; col.at = function (j) { return [x, j]; }; scan(R, col); }
    return out;
  }
  function swap(b, a, c) { var t = b[a[1]][a[0]]; b[a[1]][a[0]] = b[c[1]][c[0]]; b[c[1]][c[0]] = t; }
  function moves(b) {
    var out = [];
    for (var y = 0; y < R; y++) for (var x = 0; x < W; x++) [[x + 1, y], [x, y + 1]].forEach(function (q) {
      if (q[0] >= W || q[1] >= R) return; var a = [x, y]; swap(b, a, q);
      var n = 0; runs(b).forEach(function (r) { n += r.length + (r.length > 3 ? 3 : 0); }); swap(b, a, q);
      if (n) out.push({ a: a, b: q, n: n });
    });
    return out;
  }
  function fresh(g) {
    var b;
    do { b = []; for (var y = 0; y < R; y++) { b.push([]); for (var x = 0; x < W; x++) { var k; do { k = g.irnd(0, 5); } while ((x > 1 && b[y][x - 1].k === k && b[y][x - 2].k === k) || (y > 1 && b[y - 1][x].k === k && b[y - 2][x].k === k)); b[y].push({ k: k, off: -(R * S) - (R - y) * 14, v: 0, bomb: false }); } } } while (!moves(b).length);
    return b;
  }
  function gem(g, k, x, y, r, bomb) {
    var c = g.ctx, i, pts = [], n;
    if (bomb) { g.glow('#fff', 16 + Math.sin(g.t * 8) * 6); }
    if (k === 0) n = [[0, -0.55], [0.5, -1], [1, -0.4], [0.75, 0.35], [0, 1], [-0.75, 0.35], [-1, -0.4], [-0.5, -1]];
    else if (k === 1) n = [[-0.5, -0.9], [0.5, -0.9], [1, 0], [0.5, 0.9], [-0.5, 0.9], [-1, 0]];
    else if (k === 2) { n = []; for (i = 0; i < 10; i++) { var a = i * TAU / 10 - 1.57, q = i % 2 ? 0.55 : 1.15; n.push([Math.cos(a) * q, Math.sin(a) * q]); } }
    else if (k === 3) n = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
    else if (k === 4) { n = []; for (i = 0; i < 16; i++) { a = i * TAU / 16; n.push([Math.cos(a) * 0.95, Math.sin(a) * 0.95]); } }
    else n = [[0, -1.1], [1.05, 0.75], [-1.05, 0.75]];
    n.forEach(function (p) { pts.push([x + p[0] * r, y + p[1] * r]); });
    g.poly(pts, COL[k], 'rgba(255,255,255,.65)', 2); g.glow();
    g.poly(n.map(function (p) { return [x + p[0] * r * 0.5, y + p[1] * r * 0.5]; }), 'rgba(255,255,255,.28)');
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.35, r * 0.2, r * 0.11, -0.7, 0, TAU); c.fill();
    if (bomb) { g.circle(x, y, r * 0.36, '#24103c', '#fff', 2); g.line([[x - 4, y], [x + 4, y]], '#fff', 2); g.line([[x, y - 4], [x, y + 4]], '#fff', 2); }
  }
  function attempt(g, a, b) {
    var s = g.s; if (s.busy) return;
    swap(s.b, a, b);
    var T = top(g), good = runs(s.b).length > 0;
    s.anim = { a: a, b: b, t: 0.16, back: !good }; s.busy = true; s.chain = 0; s.moved = b; s.sel = null; s.hintT = 0;
    g.sfx(good ? 'tap' : 'bad');
  }
  function clear(g) {
    var s = g.s, T = top(g), rr = runs(s.b);
    if (!rr.length) { s.busy = false; if (!moves(s.b).length) { s.b = fresh(g); s.busy = true; g.msg('Fresh gems!', 1.2); s.wait = 0.5; } return; }
    s.chain++;
    var gone = {}, keep = {}, total = 0;
    rr.forEach(function (r) {
      total += r.length === 3 ? 60 : r.length === 4 ? 140 : 260;
      r.forEach(function (p) { gone[p] = p; });
      if (r.length > 3) { var at = r.filter(function (p) { return s.moved && p[0] === s.moved[0] && p[1] === s.moved[1]; })[0] || r[1]; keep[at] = true; }
    });
    var queue = Object.keys(gone);
    for (var i = 0; i < queue.length; i++) {
      var p = gone[queue[i]], o = s.b[p[1]][p[0]];
      if (o && o.bomb) {
        o.bomb = false; g.sfx('boom'); g.shake(12); g.burst(X0 + (p[0] + 0.5) * S, T + (p[1] + 0.5) * S, '#fff', 30);
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var q = [p[0] + dx, p[1] + dy]; if (q[0] >= 0 && q[1] >= 0 && q[0] < W && q[1] < R && !gone[q]) { gone[q] = q; queue.push('' + q); total += 20; } }
      }
    }
    var cx = 0, cy = 0;
    queue.forEach(function (k) {
      var p = gone[k], o = s.b[p[1]][p[0]], x = X0 + (p[0] + 0.5) * S, y = T + (p[1] + 0.5) * S;
      cx += x; cy += y; g.burst(x, y, COL[o.k], 6);
      if (keep[k]) { o.bomb = true; } else s.b[p[1]][p[0]] = null;
    });
    g.add(total * s.chain, cx / queue.length, cy / queue.length, '#fff');
    g.sfx(392 * Math.pow(2, Math.min(s.chain, 8) / 6)); g.shake(2 + s.chain * 2);
    if (s.chain > 1) g.msg(['', '', 'Cascade!', 'Double cascade!', 'Gem storm!'][Math.min(4, s.chain)], 0.9);
    for (var x = 0; x < W; x++) {
      var col = []; for (var y = R - 1; y >= 0; y--) if (s.b[y][x]) col.push([s.b[y][x], y]);
      for (y = R - 1; y >= 0; y--) {
        var n = R - 1 - y;
        if (n < col.length) { col[n][0].off = (col[n][1] - y) * S; col[n][0].v = 0; s.b[y][x] = col[n][0]; }
        else s.b[y][x] = { k: g.irnd(0, 5), off: -(y + 1) * S - 20, v: 0, bomb: false };
      }
    }
    s.wait = 0.12;
    if (g.score >= GOAL) g.win('Treasure chest full!');
  }
  Arcade.game({
    id: 'block-cascade', title: 'Gem Cascade', accent: '#b47cff', label: 'Score', goal: GOAL, time: 100,
    how: 'Swipe a gem to swap. Line up three or more.',
    init: function (g) { g.s = { busy: true, wait: 0, anim: null, sel: null, chain: 0, hintT: 0, from: null }; g.s.b = fresh(g); },
    update: function (g, dt) {
      var s = g.s, moving = false;
      if (s.anim) {
        if ((s.anim.t -= dt) <= 0) {
          var a = s.anim; s.anim = null;
          if (a.back === true) { swap(s.b, a.a, a.b); s.anim = { a: a.a, b: a.b, t: 0.16, back: 'done' }; }
          else if (a.back === 'done') s.busy = false;
          else clear(g);
        }
        return;
      }
      s.b.forEach(function (row) { row.forEach(function (o) { if (o.off < 0) o.off = Math.min(0, o.off + (o.v += 2600 * dt) * dt); else if (o.off > 0) o.off = 0; if (o.off) moving = true; }); });
      if (s.busy) { if (!moving && (s.wait -= dt) <= 0) clear(g); }
      else s.hintT += dt;
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, T = top(g), x, y, i;
      c.fillStyle = g.grad(0, H, '#2a0f4e', '#0c0620'); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 5; i++) { c.strokeStyle = 'rgba(180,124,255,' + (0.16 - i * 0.025) + ')'; c.lineWidth = 16; c.beginPath(); c.arc(180, T + 110, 190 + i * 34, Math.PI, TAU); c.stroke(); }
      for (i = 0; i < 40; i++) { var tw = 0.5 + 0.5 * Math.sin(g.t * 2 + i); g.circle((i * 89) % 360, (i * 157 + g.t * 6) % H, 1 + tw * 1.6, 'rgba(255,230,255,' + (0.25 + tw * 0.4) + ')'); }
      /* progress bar */
      g.rect(30, T - 34, 300, 20, 10, 'rgba(0,0,0,.45)', '#ffd34d', 2);
      var f = Math.min(1, g.score / GOAL); if (f > 0.02) g.rect(33, T - 31, 294 * f, 14, 7, g.grad(T - 31, T - 17, '#fff0a0', '#ff9f2e'));
      g.text(180, T - 24, Math.floor(f * 100) + '% of treasure', 12, f > 0.55 ? '#3a1800' : '#fff');
      g.rect(X0 - 8, T - 8, W * S + 16, R * S + 16, 18, '#1a0b36', '#b47cff', 3);
      for (y = 0; y < R; y++) for (x = 0; x < W; x++) g.rect(X0 + x * S + 2, T + y * S + 2, S - 4, S - 4, 10, (x + y) % 2 ? '#2c1656' : '#341b64');
      c.save(); c.beginPath(); c.rect(X0 - 4, T - 4, W * S + 8, R * S + 8); c.clip();
      for (y = 0; y < R; y++) for (x = 0; x < W; x++) {
        var o = s.b[y][x]; if (!o) continue;
        var px = X0 + (x + 0.5) * S, py = T + (y + 0.5) * S + o.off, A = s.anim;
        if (A) { var k = A.t / 0.16; [[A.a, A.b], [A.b, A.a]].forEach(function (p) { if (p[0][0] === x && p[0][1] === y) { px += (p[1][0] - p[0][0]) * S * k; py += (p[1][1] - p[0][1]) * S * k; } }); }
        var sel = s.sel && s.sel[0] === x && s.sel[1] === y;
        if (sel) g.circle(px, py, 23, 'rgba(255,255,255,.28)', '#fff', 3);
        gem(g, o.k, px, py, sel ? 19 : 17, o.bomb);
      }
      c.restore();
      if (s.hintT > 5 && !s.busy) { var m = moves(s.b)[0]; if (m) [m.a, m.b].forEach(function (p) { g.circle(X0 + (p[0] + 0.5) * S, T + (p[1] + 0.5) * S, 21 + Math.sin(g.t * 9) * 3, null, '#fff', 2); }); }
      var by = T + R * S + 18;
      g.rect(30, by, 300, 10, 5, 'rgba(255,255,255,.15)'); g.rect(30, by, 300 * Math.max(0, g.time) / 100, 10, 5, g.time < 20 ? '#ff4f6d' : '#46d9c8');
      g.text(180, by + 24, g.time < 20 ? 'Hurry!' : 'Four in a row makes a bomb gem', 13, '#cdb8f0');
    },
    down: function (g, p) {
      var s = g.s, T = top(g), x = Math.floor((p.x - X0) / S), y = Math.floor((p.y - T) / S);
      s.from = null; if (x < 0 || y < 0 || x >= W || y >= R || s.busy) return;
      if (s.sel && Math.abs(s.sel[0] - x) + Math.abs(s.sel[1] - y) === 1) { attempt(g, s.sel, [x, y]); return; }
      s.sel = [x, y]; s.from = [x, y]; g.sfx('tap');
    },
    move: function (g, p) {
      var s = g.s; if (!p.down || !s.from || s.busy) return;
      var dx = p.x - p.sx, dy = p.y - p.sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      var a = s.from, b = Math.abs(dx) > Math.abs(dy) ? [a[0] + Math.sign(dx), a[1]] : [a[0], a[1] + Math.sign(dy)];
      s.from = null;
      if (b[0] >= 0 && b[1] >= 0 && b[0] < W && b[1] < R) attempt(g, a, b);
    },
    bot: function (g, point) {
      var s = g.s; if (s.busy || s.next > g.t) return;
      var m = moves(s.b).sort(function (a, b) { return b.n - a.n || b.a[1] - a.a[1]; })[0]; if (!m) return;
      s.next = g.t + 2;
      var T = top(g), x = X0 + (m.a[0] + 0.5) * S, y = T + (m.a[1] + 0.5) * S;
      s.sel = null;
      point('down', x, y); point('move', x + (m.b[0] - m.a[0]) * 30, y + (m.b[1] - m.a[1]) * 30); point('up', x, y);
    }
  });
})();
