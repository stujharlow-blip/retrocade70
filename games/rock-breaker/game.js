/* Rock Breaker: a little mining beetle in space. Hold to aim and fire; hold far away to fly there. */
(function () {
  var TAU = Math.PI * 2, R = [0, 14, 25, 42], PTS = [0, 50, 30, 20], GOAL = 3200;
  var TINT = ['', '#ffd34d', '#ff7ad9', '#6fe9ff'];
  function rock(g, x, y, size, vx, vy) {
    var pts = [], n = 9 + size * 2;
    for (var i = 0; i < n; i++) pts.push(R[size] * g.rnd(0.78, 1.15));
    g.s.rocks.push({ x: x, y: y, vx: vx, vy: vy, size: size, pts: pts, a: g.rnd(0, TAU), spin: g.rnd(-1.4, 1.4), hp: size === 3 ? 2 : 1, hit: 0 });
  }
  function spawn(g) {
    var s = g.s, side = g.irnd(0, 2), x = side === 0 ? -40 : side === 1 ? 400 : g.rnd(20, 340), y = side === 2 ? -40 : g.rnd(70, g.H * 0.7);
    var tx = g.rnd(80, 280), ty = g.rnd(g.H * 0.35, g.H * 0.75), d = Math.hypot(tx - x, ty - y) || 1, v = g.rnd(32, 55) + s.wave * 2;
    rock(g, x, y, 3, (tx - x) / d * v, (ty - y) / d * v); s.wave++;
  }
  function wrap(g, o, m) { if (o.x < -m) o.x = 360 + m; if (o.x > 360 + m) o.x = -m; if (o.y < -m) o.y = g.H + m; if (o.y > g.H + m) o.y = -m; }
  Arcade.game({
    id: 'rock-breaker', title: 'Rock Breaker', accent: '#6fe9ff', label: 'Ore', goal: GOAL, lives: 3, cap: 150,
    how: 'Hold to aim and blast. Hold farther from your ship to fly toward your thumb.',
    init: function (g) {
      g.s = { x: 180, y: g.H * 0.6, vx: 0, vy: 0, a: -Math.PI / 2, fire: 0, safe: 2.5, next: 0, shots: [], rocks: [], wave: 0, aim: null };
      spawn(g); spawn(g); g.s.next = 4;
    },
    update: function (g, dt) {
      var s = g.s, p = s.aim;
      s.safe -= dt; s.fire -= dt; s.thrust = false;
      if (p) {
        var want = Math.atan2(p.y - s.y, p.x - s.x), diff = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a));
        s.a += g.clamp(diff, -9 * dt, 9 * dt);
        if (Math.hypot(p.x - s.x, p.y - s.y) > 120) { s.vx += Math.cos(s.a) * 210 * dt; s.vy += Math.sin(s.a) * 210 * dt; s.thrust = true; }
        if (s.fire <= 0 && Math.abs(diff) < 0.5) { s.fire = 0.22; s.shots.push({ x: s.x + Math.cos(s.a) * 18, y: s.y + Math.sin(s.a) * 18, vx: Math.cos(s.a) * 480, vy: Math.sin(s.a) * 480, t: 0.75 }); g.sfx('shoot'); }
      }
      var drag = Math.pow(0.45, dt); s.vx *= drag; s.vy *= drag; var sp = Math.hypot(s.vx, s.vy); if (sp > 190) { s.vx *= 190 / sp; s.vy *= 190 / sp; }
      s.x += s.vx * dt; s.y += s.vy * dt; wrap(g, s, 12);
      if ((s.next -= dt) <= 0 || (s.rocks.length === 0 && s.next < 4)) { if (s.rocks.length < 9) spawn(g); s.next = 5.4; }
      s.shots.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; });
      var born = [];
      s.rocks.forEach(function (o) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.spin * dt; o.hit -= dt; wrap(g, o, R[o.size] + 8);
        s.shots.forEach(function (b) {
          if (o.dead || b.t <= 0 || Math.hypot(b.x - o.x, b.y - o.y) > R[o.size] + 4) return;
          b.t = 0; o.hit = 0.1;
          if (--o.hp > 0) { g.sfx('tap'); g.burst(b.x, b.y, '#fff', 4); return; }
          o.dead = true; g.add(PTS[o.size], o.x, o.y, TINT[o.size]); g.burst(o.x, o.y, TINT[o.size], 8 + o.size * 6); g.shake(o.size * 2); g.sfx('boom');
          if (o.size > 1) born.push(o);
        });
        if (!o.dead && s.safe <= 0 && Math.hypot(s.x - o.x, s.y - o.y) < R[o.size] * 0.85 + 9) { s.safe = 2.5; o.dead = true; g.burst(o.x, o.y, TINT[o.size], 14); g.hurt(s.x, s.y); g.msg('Shields recharging', 1); }
      });
      s.rocks = s.rocks.filter(function (o) { return !o.dead; });
      born.forEach(function (o) { var a = g.rnd(0, TAU); [1, -1].forEach(function (d) { var v = g.rnd(40, 70); rock(g, o.x, o.y, o.size - 1, o.vx * 0.4 + Math.cos(a) * v * d, o.vy * 0.4 + Math.sin(a) * v * d); }); });
      s.shots = s.shots.filter(function (b) { return b.t > 0; });
      if (g.score >= GOAL) g.win('Cargo hold full!');
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i;
      c.fillStyle = g.grad(0, H, '#05031a', '#1b0a35'); c.fillRect(0, 0, 360, H);
      [[70, 180, 150, 'rgba(90,60,220,.20)'], [300, H * 0.62, 190, 'rgba(220,50,150,.13)'], [120, H * 0.9, 140, 'rgba(40,180,220,.13)']].forEach(function (n) { var gr = c.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); gr.addColorStop(0, n[3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 360, H); });
      for (i = 0; i < 70; i++) { var tw = 0.35 + 0.5 * Math.abs(Math.sin(g.t * 1.5 + i)); c.fillStyle = 'rgba(255,255,255,' + tw.toFixed(2) + ')'; c.fillRect((i * 97 + 13) % 360, (i * 211 + 7) % H, i % 7 ? 2 : 3, i % 7 ? 2 : 3); }
      g.circle(296, 140, 34, '#43307a'); g.circle(286, 132, 8, '#372664'); g.circle(308, 154, 5, '#372664');
      c.save(); c.translate(296, 140); c.rotate(-0.35); c.scale(1, 0.25); g.circle(0, 0, 56, null, '#8a6fd8', 8); c.restore();
      s.rocks.forEach(function (o) {
        var pts = o.pts.map(function (r, k) { var a = o.a + k / o.pts.length * TAU; return [o.x + Math.cos(a) * r, o.y + Math.sin(a) * r]; });
        g.glow(TINT[o.size], 10); g.poly(pts, o.hit > 0 ? '#fff' : '#2a2148', TINT[o.size], 2.5); g.glow();
        for (var k = 0; k < pts.length; k += 3) g.line([pts[k], [o.x + Math.cos(o.a) * 4, o.y + Math.sin(o.a) * 4]], 'rgba(255,255,255,.16)', 1.5);
        var cx = o.x + Math.cos(o.a * 1 + 1) * R[o.size] * 0.3, cy = o.y + Math.sin(o.a + 1) * R[o.size] * 0.3, q = R[o.size] * 0.2;
        g.poly([[cx, cy - q * 1.5], [cx + q, cy], [cx, cy + q * 1.5], [cx - q, cy]], TINT[o.size]);
      });
      g.glow('#fff36b', 10); s.shots.forEach(function (b) { g.line([[b.x, b.y], [b.x - b.vx * 0.022, b.y - b.vy * 0.022]], '#fff36b', 4); }); g.glow();
      if (s.aim) { c.setLineDash([5, 8]); g.line([[s.x, s.y], [s.aim.x, s.aim.y]], 'rgba(111,233,255,.35)', 2); c.setLineDash([]); g.circle(s.aim.x, s.aim.y, 16, null, 'rgba(111,233,255,.8)', 2); }
      c.save(); c.translate(s.x, s.y); c.rotate(s.a);
      if (s.thrust) g.poly([[-13, -6], [-24 - Math.random() * 12, 0], [-13, 6]], '#ff9a3c', '#ffe36b', 2);
      [-1, 1].forEach(function (d) { g.line([[4, d * 9], [12, d * 17], [20, d * 12]], '#c9d4ff', 3); g.line([[-6, d * 10], [-12, d * 18]], '#c9d4ff', 3); });
      c.save(); c.scale(1.2, 1); g.circle(0, 0, 12.5, '#ff9a3c', '#fff', 2); c.restore();
      g.line([[-14, 0], [6, 0]], '#9a4b12', 2); g.circle(-6, -6, 2.5, '#9a4b12'); g.circle(-6, 6, 2.5, '#9a4b12'); g.circle(9, 0, 6.5, '#8ff6ff', '#fff', 1.5); g.circle(11, -2, 2, '#fff');
      c.restore();
      if (s.safe > 0) g.circle(s.x, s.y, 25, 'rgba(111,233,255,.12)', 'rgba(111,233,255,' + (0.4 + 0.3 * Math.sin(g.t * 14)).toFixed(2) + ')', 2.5);
      if (g.t < 5 && !s.aim) g.text(180, H - 60, 'Hold on a rock to blast it', 18, '#cfefff');
    },
    down: function (g, p) { g.s.aim = { x: p.x, y: p.y }; },
    move: function (g, p) { if (g.s.aim) g.s.aim = { x: p.x, y: p.y }; },
    up: function (g) { g.s.aim = null; },
    bot: function (g, point) {
      var s = g.s, best = null, bd = 1e9;
      s.rocks.forEach(function (o) { if (o.x < 0 || o.x > 360 || o.y < 0 || o.y > g.H) return; var d = Math.hypot(o.x - s.x, o.y - s.y) - R[o.size]; if (d < bd) { bd = d; best = o; } });
      if (!best) { point('up', s.x, s.y); return; }
      var d = Math.hypot(best.x - s.x, best.y - s.y), t = d / 480, ax = best.x + best.vx * t - s.x, ay = best.y + best.vy * t - s.y, l = Math.hypot(ax, ay) || 1, reach = Math.min(l, 115);
      point('down', s.x + ax / l * reach, s.y + ay / l * reach);
    }
  });
})();
