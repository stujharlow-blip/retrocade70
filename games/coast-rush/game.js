/* Coast Road Rush: 1990s seaside sprint in pseudo-3D. Thumb left/right steers; reach the lighthouse. */
(function () {
  var SEG = 150, FOCAL = 300, CAMH = 1000, ROADW = 520, N = 90, TOTAL = 1080, TOP = 2700;
  /* [segments, curve] */
  var PLAN = [[60, 0], [90, 4], [50, 0], [100, -5], [60, 0], [70, 6], [70, -6], [60, 0], [120, 3.5], [60, -4], [90, 0], [80, 5.5], [90, -4.5], [200, 0]];
  var curves = []; PLAN.forEach(function (p) { for (var i = 0; i < p[0]; i++) curves.push(p[1] * Math.sin(Math.min(1, Math.min(i, p[0] - i) / 18) * Math.PI / 2)); });
  function curve(i) { return curves[i] || 0; }
  function horizon(g) { return Math.round(g.H * 0.38); }
  function zPlayer(g) { return CAMH * FOCAL / (g.H - 96 - horizon(g)); }

  function car(g, x, y, k, body, dark, mine, lean) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(k, k); c.rotate(lean || 0);
    c.fillStyle = 'rgba(30,10,40,.35)'; c.beginPath(); c.ellipse(0, 2, 56, 10, 0, 0, g.TAU); c.fill();
    g.rect(-50, -16, 18, 18, 5, '#16111c'); g.rect(32, -16, 18, 18, 5, '#16111c');
    g.poly([[-52, -8], [-48, -34], [-30, -40], [30, -40], [48, -34], [52, -8]], body, dark, 3);
    g.rect(-46, -20, 92, 6, 3, dark);
    g.rect(-44, -33, 16, 9, 3, '#ffdf6e'); g.rect(28, -33, 16, 9, 3, '#ffdf6e'); g.rect(-13, -18, 26, 10, 2, '#fff');
    if (mine) {
      g.poly([[-30, -40], [-24, -54], [24, -54], [30, -40]], 'rgba(170,235,255,.45)', '#eafcff', 3);
      var w = Math.sin(g.t * 14) * 4;
      g.poly([[8, -55], [34, -62 + w], [30, -54 + w], [10, -48]], '#35e0c8');
      g.circle(2, -52, 11, '#f2b48a'); g.circle(2, -58, 11, '#5a2d1c'); g.circle(9, -52, 6, '#5a2d1c'); g.rect(-24, -46, 14, 8, 3, '#3a2438'); g.rect(12, -46, 14, 8, 3, '#3a2438');
    } else { g.poly([[-30, -40], [-22, -60], [22, -60], [30, -40]], body, dark, 3); g.poly([[-23, -43], [-18, -55], [18, -55], [23, -43]], '#233a66'); }
    c.restore();
  }
  function palm(g, x, y, k, flip) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(k * (flip ? -1 : 1), k);
    g.line([[0, 0], [8, -70], [22, -140]], '#8a5230', 18); g.line([[0, -10], [6, -66], [20, -134]], '#b8763e', 7);
    [[-90, -120], [-70, -175], [-5, -200], [75, -185], [100, -125]].forEach(function (t, i) {
      c.beginPath(); c.moveTo(22, -140); c.quadraticCurveTo((22 + t[0]) / 2, t[1] - 30, t[0], t[1]); c.quadraticCurveTo((22 + t[0]) / 2, t[1] + 4, 22, -140); c.fillStyle = i % 2 ? '#1f8a5a' : '#2fae62'; c.fill();
    });
    g.circle(16, -134, 9, '#7a4522'); g.circle(31, -133, 9, '#8d5228'); c.restore();
  }
  function prop(g, x, y, k, kind, side) {
    var c = g.ctx;
    if (kind === 0) return palm(g, x, y, k, side > 0);
    c.save(); c.translate(x, y); c.scale(k, k);
    if (kind === 1) { g.line([[0, 0], [0, -70]], '#fff', 6); g.poly([[-55, -62], [-30, -96], [0, -106], [30, -96], [55, -62]], '#ff5d73'); g.poly([[-18, -62], [-8, -100], [8, -100], [18, -62]], '#fff2d0'); }
    if (kind === 2) { g.poly([[-55, 0], [-40, -44], [-5, -60], [30, -38], [55, 0]], '#8d6a7c'); g.poly([[-40, -44], [-5, -60], [-12, -30], [-30, -10]], '#b38d92'); }
    if (kind === 3) { g.circle(-22, -18, 26, '#2c8f55'); g.circle(20, -22, 30, '#37a862'); g.circle(-24, -30, 6, '#ff7fbf'); g.circle(14, -40, 6, '#ffd34d'); g.circle(32, -14, 6, '#ff7fbf'); }
    if (kind === 4) { var bob = Math.sin(g.t * 2 + x) * 3; c.translate(0, bob); g.poly([[-50, -12], [50, -12], [32, 6], [-32, 6]], '#fff'); g.rect(-44, -12, 88, 6, 0, '#e8405a'); g.line([[0, -12], [0, -104]], '#6b4a3a', 5); g.poly([[4, -100], [50, -26], [4, -26]], '#fff7df'); g.poly([[-4, -88], [-38, -26], [-4, -26]], '#ffb347'); }
    c.restore();
  }
  function sign(g, x, y, k, dir) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(k, k);
    g.rect(-6, -60, 12, 60, 0, '#d8c8b8'); g.rect(-46, -122, 92, 68, 8, '#ffcf33', '#3a1f2e', 6);
    [-20, 10].forEach(function (o) { g.line([[o - 8 * dir, -106], [o + 10 * dir, -88], [o - 8 * dir, -70]], '#3a1f2e', 11); });
    c.restore();
  }
  function lighthouse(g, x, y, k) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(k, k);
    g.poly([[-90, 0], [-50, -34], [50, -34], [90, 0]], '#7d5a70');
    g.poly([[-32, -34], [-19, -210], [19, -210], [32, -34]], '#fff8ec', '#5a3550', 3);
    g.poly([[-29, -74], [-26, -110], [26, -110], [29, -74]], '#e8405a'); g.poly([[-24, -146], [-22, -178], [22, -178], [24, -146]], '#e8405a');
    g.rect(-28, -222, 56, 12, 3, '#3a2440'); g.glow('#fff3a0', 30); g.rect(-16, -250, 32, 28, 4, '#fff3a0'); g.glow();
    g.poly([[-24, -250], [0, -276], [24, -250]], '#e8405a');
    var a = Math.sin(g.t * 1.6) * 60; g.poly([[0, -238], [-160, -270 + a], [-160, -220 + a]], 'rgba(255,244,170,.22)'); g.poly([[0, -238], [160, -270 - a], [160, -220 - a]], 'rgba(255,244,170,.22)');
    c.restore();
  }

  Arcade.game({
    id: 'coast-rush', title: 'Coast Road Rush', accent: '#ffb347', label: 'Meters', lives: 4, time: 90, cap: 120,
    how: 'Hold and slide your thumb to steer. Reach the lighthouse before time runs out.',
    init: function (g) { g.s = { pos: 0, v: 900, px: 0, tx: null, cars: [], next: 26, safe: 0, bgx: 0, lean: 0, said: false }; },
    update: function (g, dt) {
      var s = g.s, zp = zPlayer(g), base = Math.floor((s.pos + zp) / SEG), cv = curve(base), off = Math.abs(s.px) > 1.08;
      var target = off ? 900 : TOP;
      s.v += g.clamp(target - s.v, -2600 * dt, 700 * dt);
      s.pos += s.v * dt;
      var before = s.px;
      if (s.tx != null) s.px += g.clamp(s.tx - s.px, -2 * dt, 2 * dt);
      s.px = g.clamp(s.px - cv * 0.085 * (s.v / TOP) * dt, -1.6, 1.6);
      s.lean += ((s.px - before) / dt * 0.035 - s.lean) * Math.min(1, dt * 8);
      s.bgx += cv * s.v / TOP * dt * 9;
      g.score = Math.floor(Math.min(TOTAL, s.pos / SEG) * 1.5);
      s.safe -= dt;
      var at = s.pos / SEG;
      if (at > s.next && s.next < TOTAL - 90) {
        var lanes = [-0.64, 0, 0.64], lane = g.rnd() < 0.45 ? lanes[g.clamp(Math.round(s.px / 0.64) + 1, 0, 2)] : g.pick(lanes);
        s.cars.push({ z: s.pos + zp + 70 * SEG, x: lane, v: 900, col: g.pick([['#3ea8ff', '#1c4f8f'], ['#ffd34d', '#a86b10'], ['#7be08a', '#22703c'], ['#c78bff', '#5a2f8a']]), done: false });
        s.next = at + g.rnd(24, 36);
      }
      s.cars.forEach(function (o) {
        o.z += o.v * dt; var rel = o.z - s.pos - zp;
        if (!o.done && rel < 90) {
          o.done = true;
          var gap = Math.abs(o.x - s.px);
          if (gap < 0.4 && s.safe <= 0) { s.safe = 1.6; s.v = 1000; o.z += 500; g.hurt(180, g.H - 130); g.msg('Bump!', 0.8); }
          else if (gap < 0.72) { g.sfx('coin'); g.pop(180, g.H - 180, 'Close!', '#fff3a0'); }
        }
      });
      s.cars = s.cars.filter(function (o) { return o.z > s.pos + 200; });
      if (off && Math.floor(g.t * 14) % 3 === 0) { g.burst(180 + s.px * 60 + (s.px > 0 ? 40 : -40), g.H - 96, s.px > 0 ? '#bfeaff' : '#d9a066', 2); g.shake(3); }
      if (!s.said && at > TOTAL - 140) { s.said = true; g.msg('Lighthouse ahead!', 1.5); }
      if (at >= TOTAL) { g.sfx('coin'); g.win('You made it to the lighthouse!'); }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, hz = horizon(g), zp = zPlayer(g), W = g.W, i;
      c.fillStyle = g.grad(0, hz, '#3b2a7a', '#ff9a6b'); c.fillRect(-10, -10, 380, hz + 10);
      var sx = ((250 - s.bgx) % 520 + 520) % 520 - 80;
      g.glow('#ffd27a', 40); g.circle(sx, hz - 46, 36, '#ffe08a'); g.glow();
      for (i = 0; i < 4; i++) { c.fillStyle = '#ff9a6b'; c.fillRect(sx - 40, hz - 40 + i * 9, 80, 2 + i); }
      for (i = 0; i < 5; i++) { var x = ((i * 130 - s.bgx * 0.6 + g.t * 3) % 560 + 560) % 560 - 100, y = 80 + (i * 37) % (hz - 160); c.fillStyle = 'rgba(255,214,200,.75)'; [[0, 0, 26, 8], [20, -6, 18, 11], [40, 0, 24, 7]].forEach(function (e) { c.beginPath(); c.ellipse(x + e[0], y + e[1], e[2], e[3], 0, 0, g.TAU); c.fill(); }); }
      for (i = -1; i < 4; i++) { var ix = i * 260 - ((s.bgx * 1.4) % 260); g.poly([[ix, hz], [ix + 45, hz - 34], [ix + 75, hz - 20], [ix + 105, hz - 48], [ix + 170, hz]], '#6a3f7e'); }
      var at = s.pos / SEG;
      if (TOTAL - at > 80) { var lk = 0.16 + 0.14 * at / TOTAL; lighthouse(g, g.clamp(292 - s.bgx * 0.3 % 60, 220, 330), hz + 2, lk); }
      c.fillStyle = '#46a04e'; c.fillRect(-10, hz, 380, H - hz + 10);

      var base = Math.floor(s.pos / SEG), frac = (s.pos % SEG) / SEG, camX = s.px * ROADW * 0.65, x = 0, dx = -curve(base) * frac, P = [];
      for (i = 0; i <= N; i++) {
        var z = Math.max(260, (i - frac) * SEG), k = FOCAL / z;
        P.push({ z: z, k: k, x: W / 2 + (x - camX) * k, y: hz + CAMH * k, w: ROADW * k });
        x += dx; dx += curve(base + i);
      }
      var far = P[N];
      c.fillStyle = '#1b84ba'; c.fillRect(far.x, hz, 390 - far.x, far.y - hz + 1);
      c.fillStyle = 'rgba(255,224,160,.55)'; for (i = 0; i < 7; i++) c.fillRect(far.x + 14 + (i * 47 + g.t * 12) % 180, hz + 3 + i * 3, 16, 1.5);
      for (i = 0; i < 16; i++) g.circle(far.x - 12 - ((i * 29 + s.bgx * 2) % 230 + 230) % 230, hz + 8 + (i % 3) * 5, 7 + i % 4 * 2, i % 2 ? '#2f8a50' : '#3b9a55');
      for (i = N - 1; i >= 0; i--) {
        var a = P[i], b = P[i + 1], n = base + i, alt = Math.floor(n / 3) % 2;
        if (a.y - b.y > 0.05) {
          var lip = 1.0;
          /* land on the left, sea on the right */
          g.poly([[-20, b.y - lip], [b.x - b.w, b.y - lip], [a.x - a.w, a.y], [-20, a.y]], alt ? '#4fae55' : '#46a04e');
          g.poly([[b.x + b.w, b.y - lip], [380, b.y - lip], [380, a.y], [a.x + a.w, a.y]], alt ? '#1f8fc4' : '#1b84ba');
          g.poly([[b.x + b.w, b.y - lip], [b.x + b.w * 1.5, b.y - lip], [a.x + a.w * 1.5, a.y], [a.x + a.w, a.y]], alt ? '#f4d28f' : '#e8c27e');
          if (Math.floor(n / 2) % 3 === 0) g.poly([[b.x + b.w * 1.5, b.y - lip], [b.x + b.w * 1.64, b.y - lip], [a.x + a.w * 1.64, a.y], [a.x + a.w * 1.5, a.y]], '#eafcff');
          g.poly([[b.x - b.w, b.y - lip], [b.x + b.w, b.y - lip], [a.x + a.w, a.y], [a.x - a.w, a.y]], alt ? '#57506a' : '#5d566f');
          [-1, 1].forEach(function (d) { g.poly([[b.x + d * b.w, b.y - lip], [b.x + d * b.w * 1.13, b.y - lip], [a.x + d * a.w * 1.13, a.y], [a.x + d * a.w, a.y]], alt ? '#fff4e6' : '#e8405a'); });
          if (alt) [-0.32, 0.32].forEach(function (d) { g.poly([[b.x + d * b.w - b.w * .016, b.y - lip], [b.x + d * b.w + b.w * .016, b.y - lip], [a.x + d * a.w + a.w * .016, a.y], [a.x + d * a.w - a.w * .016, a.y]], '#ffe9a8'); });
        }
        if (n === TOTAL) { g.rect(a.x - a.w, a.y - 300 * a.k * 2, a.w * 2, 130 * a.k, 2, '#fff', '#e8405a', 2); g.text(a.x, a.y - 300 * a.k * 2 + 65 * a.k, 'FINISH', 110 * a.k, '#e8405a'); [-1, 1].forEach(function (d) { g.rect(a.x + d * a.w - 14 * a.k, a.y - 600 * a.k, 28 * a.k, 600 * a.k, 0, '#fff'); }); }
        if (n === TOTAL + 14) lighthouse(g, a.x + a.w * 1.7, a.y, a.k * 3);
        if (i > 2) {
          var h = (n * 7919) % 101, pk = a.k * 2.1;
          if (n % 7 === 0) prop(g, a.x - a.w * (1.45 + (h % 5) * 0.14), a.y, pk, [0, 0, 3, 2, 0][h % 5], -1);
          if (n % 7 === 3) prop(g, a.x - a.w * (2.3 + (h % 7) * 0.22), a.y, pk * (0.8 + (h % 3) * 0.2), h % 3 ? 3 : 0, -1);
          if (n % 13 === 4) prop(g, a.x + a.w * 1.35, a.y, pk, [0, 1, 1, 2][h % 4], 1);
          if (n % 23 === 9) prop(g, a.x + a.w * (2.6 + (h % 3)), a.y, pk * 1.2, 4, 1);
          if (n % 8 === 2 && Math.abs(curve(n + 14)) > 2.5) { var d = curve(n + 14) > 0 ? 1 : -1; sign(g, a.x - d * a.w * 1.35, a.y, pk * 0.8, d); }
        }
        s.cars.forEach(function (o) {
          var rel = (o.z - s.pos) / SEG + frac;
          if (rel >= i && rel < i + 1 && rel > 2.4) { var f = rel - i, sc = a.k + (b.k - a.k) * f, cx = a.x + (b.x - a.x) * f + o.x * ROADW * sc, cy = a.y + (b.y - a.y) * f; car(g, cx, cy, sc * 2.9, o.col[0], o.col[1]); }
        });
      }
      g.rect(100, 66, 160, 8, 4, 'rgba(0,0,0,.45)'); g.rect(100, 66, Math.max(8, 160 * Math.min(1, at / TOTAL)), 8, 4, '#ffd34d');
      g.circle(100 + 160 * Math.min(1, at / TOTAL), 70, 7, '#ff4d5e', '#fff', 2); g.poly([[263, 78], [266, 58], [272, 58], [275, 78]], '#fff', '#e8405a', 2);
      var pk2 = FOCAL / zp;
      if (s.safe <= 0 || Math.floor(s.safe * 10) % 2) car(g, W / 2 + (s.px * ROADW - camX) * pk2, H - 92 + (Math.abs(s.px) > 1.08 ? Math.sin(g.t * 40) * 3 : 0), 1.12, '#ff4d5e', '#8f1c36', true, g.clamp(s.lean, -0.09, 0.09));
      if (g.t < 3.5) { g.text(180, H - 24, '◀  slide to steer  ▶', 17, '#fff'); }
    },
    down: function (g, p) { g.s.tx = g.clamp((p.x - 180) / 120, -1.25, 1.25); },
    move: function (g, p) { if (p.down) g.s.tx = g.clamp((p.x - 180) / 120, -1.25, 1.25); },
    up: function (g) { g.s.tx = null; },
    bot: function (g, point) {
      var s = g.s, zp = zPlayer(g), lanes = [-0.64, 0, 0.64], best = 0, bs = -1e9;
      lanes.forEach(function (l) {
        var v = -Math.abs(l - s.px) * 8;
        s.cars.forEach(function (o) { var rel = o.z - s.pos - zp; if (!o.done && Math.abs(o.x - l) < 0.45 && rel < 4200) v -= (4400 - rel) / 40; });
        if (v > bs) { bs = v; best = l; }
      });
      point('down', 180 + best * 120, g.H - 80);
    }
  });
})();
