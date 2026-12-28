/* Silver Comet: a pocket pinball table. Hold the left or right half to raise that flipper. */
(function () {
  var R = 9, GOAL = 12000, GRAV = 620, FL = 60, FR = 7;
  var BUMPS = [[108, 205, 23], [232, 205, 23], [170, 278, 23]], STARS = [[108, 108], [170, 88], [232, 108]];
  var SLINGS = [[[56, 432], [56, 488], [92, 532]], [[284, 432], [284, 488], [248, 532]]];
  var WALLS = [];
  (function () {
    var i, a, p = [[14, 640], [14, 180]];
    for (i = 1; i <= 16; i++) { a = Math.PI + i / 16 * Math.PI; p.push([184 + Math.cos(a) * 170, 180 + Math.sin(a) * 170]); }
    p.push([354, 640]);
    for (i = 1; i < p.length; i++) WALLS.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]]);
    WALLS.push([326, 640, 326, 196], [14, 500, 101, 585], [326, 500, 239, 585], [14, 205, 42, 240], [42, 240, 14, 254]);
  })();
  function view(g) { var k = Math.min(1, (g.H - 90) / 650); return { k: k, x: 180 - 184 * k, y: 60 + Math.max(0, (g.H - 90 - 650 * k) / 2) }; }
  function seg(b, x1, y1, x2, y2, pad, e, kick, sv) {
    var dx = x2 - x1, dy = y2 - y1, u = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy || 1)));
    var nx = b.x - x1 - dx * u, ny = b.y - y1 - dy * u, d = Math.hypot(nx, ny);
    if (d >= pad || d === 0) return 0;
    nx /= d; ny /= d; b.x += nx * (pad - d); b.y += ny * (pad - d);
    var wx = 0, wy = 0; if (sv) { var w = sv(u); wx = w[0]; wy = w[1]; }
    var vn = (b.vx - wx) * nx + (b.vy - wy) * ny;
    if (vn >= 0) return 0;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
    if (kick && vn < -60) { b.vx += nx * kick; b.vy += ny * kick; }
    return -vn;
  }
  function flipper(s, side) {
    var f = s.fl[side], px = side ? 239 : 101, a = side ? Math.PI - f.a : f.a;
    return { px: px, py: 587, tx: px + Math.cos(a) * FL, ty: 587 + Math.sin(a) * FL };
  }
  function newBall(g) { var s = g.s; s.ball = { x: 340, y: 610, vx: 0, vy: 0 }; s.wait = 0.9; s.gate = false; s.trail = []; s.still = 0; }
  Arcade.game({
    id: 'silver-comet', title: 'Silver Comet', accent: '#ffb02e', label: 'Score', goal: GOAL, lives: 3, cap: 160,
    how: 'Hold the left or right side of the screen to flip. Light all three stars.',
    init: function (g) { g.s = { fl: [{ a: 0.5, on: false, w: 0 }, { a: 0.5, on: false, w: 0 }], lit: [0, 0, 0], flash: [0, 0, 0], sling: [0, 0], mult: 1, save: 0, side: null }; newBall(g); },
    update: function (g, dt) {
      var s = g.s, b = s.ball, v = view(g), i;
      s.flash = s.flash.map(function (t) { return t - dt; }); s.sling = s.sling.map(function (t) { return t - dt; });
      function sx(x) { return v.x + x * v.k; } function sy(y) { return v.y + y * v.k; }
      function score(n, x, y, col) { g.add(n * s.mult, sx(x), sy(y), col); if (g.score >= GOAL) g.win('Comet champion!'); }
      var waiting = s.wait > 0;
      if (waiting && (s.wait -= dt) <= 0) { b.vx = 0; b.vy = -g.rnd(1010, 1080); s.save = s.used ? 0 : 6; g.sfx('jump'); }
      var N = 10, d = dt / N;
      for (var n = 0; n < N; n++) {
        s.fl.forEach(function (f) { var t = f.on ? -0.5 : 0.5, old = f.a; f.a += Math.max(-13 * d, Math.min(13 * d, t - f.a)); f.w = (f.a - old) / d; });
        if (s.wait > 0 || g.over) continue;
        b.vy += GRAV * d; var sp = Math.hypot(b.vx, b.vy); if (sp > 1100) { b.vx *= 1100 / sp; b.vy *= 1100 / sp; }
        b.x += b.vx * d; b.y += b.vy * d;
        if (!s.gate && b.x < 312) s.gate = true;
        for (i = 0; i < WALLS.length; i++) { var w = WALLS[i]; var hit = seg(b, w[0], w[1], w[2], w[3], R + 2, 0.45); if (hit > 220) g.sfx(160); }
        if (s.gate) seg(b, 326, 196, 354, 160, R + 2, 0.5);
        SLINGS.forEach(function (t, k) {
          if (seg(b, t[0][0], t[0][1], t[2][0], t[2][1], R + 3, 0.3, 260)) { s.sling[k] = 0.18; g.sfx('tap'); score(50, b.x, b.y, '#7ff0ff'); }
          seg(b, t[0][0], t[0][1], t[1][0], t[1][1], R + 3, 0.5); seg(b, t[1][0], t[1][1], t[2][0], t[2][1], R + 3, 0.5);
        });
        BUMPS.forEach(function (m, k) {
          var dx = b.x - m[0], dy = b.y - m[1], l = Math.hypot(dx, dy);
          if (l < m[2] + R && l > 0) {
            var nx = dx / l, ny = dy / l, vn = b.vx * nx + b.vy * ny, out = Math.max(330, -vn * 0.9);
            b.x = m[0] + nx * (m[2] + R); b.y = m[1] + ny * (m[2] + R); b.vx += (out - vn) * nx; b.vy += (out - vn) * ny;
            s.flash[k] = 0.2; g.shake(3); g.sfx(440 + k * 110); g.burst(sx(m[0] + nx * m[2]), sy(m[1] + ny * m[2]), '#ffe27a', 6); score(150, m[0], m[1] - 26, '#ffe27a');
          }
        });
        STARS.forEach(function (st, k) {
          if (!s.lit[k] && Math.hypot(b.x - st[0], b.y - st[1]) < 17 + R) {
            s.lit[k] = 1; g.sfx('coin'); g.burst(sx(st[0]), sy(st[1]), '#ff7ad9', 14); score(500, st[0], st[1], '#ff9ae4');
            if (s.lit[0] && s.lit[1] && s.lit[2]) { score(1500, 170, 150, '#fff'); s.mult = Math.min(3, s.mult + 1); s.lit = [0, 0, 0]; g.msg('All stars! x' + s.mult, 1.3); g.shake(8); }
          }
        });
        [0, 1].forEach(function (side) {
          var f = flipper(s, side), om = s.fl[side].w;
          seg(b, f.px, f.py, f.tx, f.ty, R + FR, 0.25, 0, function (u) {
            var rx = (f.tx - f.px) * u, ry = (f.ty - f.py) * u, o = side ? -om : om;
            return [-o * ry, o * rx];
          });
        });
      }
      s.save -= dt;
      if (s.wait > 0 || g.over) return;
      if (b.x > 326 && b.y > 560 && b.vy > 0) { s.wait = 0.5; b.x = 340; b.y = 610; }
      if (Math.hypot(b.vx, b.vy) < 25) { if ((s.still += dt) > 1.2) { b.vx = (b.x < 170 ? 1 : -1) * 180; b.vy = -260; s.still = 0; } } else s.still = 0;
      s.trail.push([b.x, b.y]); if (s.trail.length > 9) s.trail.shift();
      if (b.y > 665) {
        if (s.save > 0) { s.used = true; g.msg('Ball saved!', 1); g.sfx('good'); newBall(g); }
        else { s.mult = 1; s.used = false; g.hurt(sx(170), sy(625)); if (!g.over) { newBall(g); g.msg(g.lives === 1 ? 'Last ball!' : 'Next ball', 1); } }
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, v = view(g), i;
      c.fillStyle = g.grad(0, H, '#1a0630', '#060218'); c.fillRect(-10, -10, 380, H + 20);
      c.save(); c.translate(v.x, v.y); c.scale(v.k, v.k);
      var table = function () { c.beginPath(); c.moveTo(14, 645); c.lineTo(14, 180); c.arc(184, 180, 170, Math.PI, 0); c.lineTo(354, 645); c.closePath(); };
      table(); c.fillStyle = g.grad(0, 645, '#2a1566', '#0c0a2c'); c.fill();
      c.save(); table(); c.clip();
      for (i = 0; i < 46; i++) { c.globalAlpha = 0.3 + 0.35 * Math.sin(g.t * 2 + i); g.circle(20 + (i * 97) % 320, 20 + (i * 139) % 600, 1.3, '#fff'); } c.globalAlpha = 1;
      /* painted comet and planet */
      var cg = c.createLinearGradient(60, 460, 250, 330); cg.addColorStop(0, 'rgba(90,200,255,0)'); cg.addColorStop(1, 'rgba(150,225,255,.55)');
      g.poly([[50, 470], [232, 318], [258, 350]], cg); g.circle(248, 332, 21, 'rgba(230,245,255,.65)'); g.circle(248, 332, 12, 'rgba(255,255,255,.75)');
      g.circle(80, 345, 30, 'rgba(255,120,170,.3)'); c.beginPath(); c.ellipse(80, 345, 50, 10, -0.35, 0, g.TAU); c.strokeStyle = 'rgba(255,190,120,.45)'; c.lineWidth = 4; c.stroke();
      g.text(170, 390, 'SILVER', 30, 'rgba(255,255,255,.2)'); g.text(170, 420, 'COMET', 30, 'rgba(255,255,255,.2)');
      if (s.mult > 1) g.text(170, 460, 'x' + s.mult, 34, '#ffd34d');
      c.restore();
      WALLS.forEach(function (w) { g.line([[w[0], w[1]], [w[2], w[3]]], '#8d6bff', 8); });
      WALLS.forEach(function (w) { g.line([[w[0], w[1]], [w[2], w[3]]], '#e8dcff', 2); });
      if (s.gate) g.line([[326, 196], [354, 160]], '#ff7ad9', 4);
      for (i = 0; i < 12; i++) { var a = Math.PI + (i + 0.5) / 12 * Math.PI, on = (Math.floor(g.t * 6) + i) % 3 === 0; g.circle(184 + Math.cos(a) * 158, 180 + Math.sin(a) * 158, 3, on ? '#fff3a0' : '#6a4a80'); }
      STARS.forEach(function (st, k) {
        var pts = [], j; for (j = 0; j < 10; j++) { var an = j / 10 * g.TAU - Math.PI / 2, r = j % 2 ? 7 : 16; pts.push([st[0] + Math.cos(an) * r, st[1] + Math.sin(an) * r]); }
        g.circle(st[0], st[1], 21, null, s.lit[k] ? '#ff7ad9' : 'rgba(255,255,255,.3)', 2);
        if (s.lit[k]) g.glow('#ff7ad9', 18); g.poly(pts, s.lit[k] ? '#ff9ae4' : '#4a2a70', '#ffc8f0', 2); g.glow();
      });
      BUMPS.forEach(function (m, k) {
        var on = s.flash[k] > 0, r = m[2] + (on ? 3 : 0);
        g.glow(on ? '#fff3a0' : '#ff8a2e', on ? 30 : 12); g.circle(m[0], m[1], r, on ? '#fff3a0' : '#ff8a2e'); g.glow();
        g.circle(m[0], m[1], r - 6, '#3a1550'); g.circle(m[0], m[1], r - 10, on ? '#fff' : '#ffb02e'); g.text(m[0], m[1], '150', 10, '#3a1550');
      });
      SLINGS.forEach(function (t, k) { var on = s.sling[k] > 0; g.poly(t, on ? '#bff8ff' : '#1f6f9a', '#7ff0ff', 4); g.line([t[0], t[2]], on ? '#fff' : '#ff5fa0', 5); });
      [0, 1].forEach(function (side) {
        var f = flipper(s, side);
        g.glow(s.fl[side].on ? '#fff' : '#ff3d6e', 12); g.line([[f.px, f.py], [f.tx, f.ty]], '#ff3d6e', FR * 2 + 2); g.glow(); g.line([[f.px, f.py - 2], [f.tx, f.ty - 2]], '#ffb3c8', 4); g.circle(f.px, f.py, 6, '#fff');
      });
      if (s.save > 0 && s.wait <= 0) g.text(170, 636, 'BALL SAVE', 14, Math.floor(g.t * 5) % 2 ? '#7ff0ff' : '#fff');
      s.trail.forEach(function (p, j) { g.circle(p[0], p[1], 2 + j * 0.7, 'rgba(150,220,255,' + j / 24 + ')'); });
      var b = s.ball, gr = c.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, R); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#c3cde0'); gr.addColorStop(1, '#5d6788');
      g.glow('#bfe8ff', 10); g.circle(b.x, b.y, R, gr); g.glow();
      if (g.t < 5) [[80, 'HOLD LEFT'], [260, 'HOLD RIGHT']].forEach(function (h) { g.rect(h[0] - 56, 512, 112, 30, 15, 'rgba(0,0,0,.7)', '#fff', 1); g.text(h[0], 527, h[1], 14, '#fff'); });
      c.restore();
    },
    down: function (g, p) { var side = p.x < 180 ? 0 : 1; g.s.side = side; g.s.fl[side].on = true; g.sfx('tap'); },
    up: function (g) { g.s.fl[0].on = g.s.fl[1].on = false; g.s.side = null; },
    /* flips when the ball comes down onto a flipper, with human-like reaction and imperfect timing */
    bot: function (g, point) {
      var s = g.s, b = s.ball;
      if (s.side != null) { if ((s.hold -= 1 / 30) <= 0) point('up', s.side ? 270 : 90, 500); return; }
      if (s.wait > 0 || b.y < 540 || b.y > 625 || b.vy < -40) return;
      var side = b.x < 170 ? 0 : 1, rel = side ? 239 - b.x : b.x - 101;
      if (rel > 16 && rel < 76) { point('down', side ? 270 : 90, 500); s.hold = 0.25; }
    }
  });
})();
