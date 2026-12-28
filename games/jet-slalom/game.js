/* Splash Slalom: behind-the-rider 90s jet ski slalom. Arrow on each buoy says which side to pass. */
(function () {
  var TAU = Math.PI * 2, GOAL = 45, FAR = 2.4;
  function horizon(g) { return Math.round(g.H * 0.3); }
  function nearY(g) { return g.H - 110; }
  /* z: 0 at the rider, 1 one "screen" ahead */
  function proj(g, x, z) { var k = 1 / (1 + z * 2.6), h = horizon(g); return { x: 180 + x * k, y: h + (nearY(g) - h) * k, k: k }; }
  function buoy(g, x, y, k, side, done, t) {
    var c = g.ctx, col = side < 0 ? '#ffd21f' : '#ff3d8b'; c.save(); c.translate(x, y + Math.sin(t * 5 + side) * 3 * k); c.scale(k, k);
    g.circle(0, 2, 26, 'rgba(255,255,255,.45)');
    g.poly([[-22, 0], [-13, -52], [13, -52], [22, 0]], col, '#4a1230', 3); g.rect(-17, -34, 34, 12, 2, '#fff'); g.circle(0, -56, 10, col, '#4a1230', 3);
    g.line([[0, -64], [0, -76]], '#4a1230', 4);
    if (!done) { var zoom = Math.max(1, 0.62 / k); c.translate(0, -76); c.scale(zoom, zoom); c.translate(0, 76); g.rect(-34, -122, 68, 44, 12, '#fff', col, 6); g.poly([[side * 26, -100], [side * 2, -116], [side * 2, -107], [-side * 24, -107], [-side * 24, -93], [side * 2, -93], [side * 2, -84]], '#1a1440'); }
    else g.text(0, -100, done > 0 ? '✓' : '✗', 44, done > 0 ? '#3dff8a' : '#ff3355');
    c.restore();
  }
  function rider(g, x, y, lean, t) {
    var c = g.ctx, i; c.save(); c.translate(x, y);
    for (i = 0; i < 9; i++) { var p = (t * 3 + i / 9) % 1; g.circle((i % 2 ? 1 : -1) * (16 + p * 34) - lean * p * 30, 14 + p * 56, 9 * (1 - p) + 3, 'rgba(255,255,255,' + (0.85 - p * 0.8).toFixed(2) + ')'); }
    c.rotate(lean * 0.3);
    g.poly([[-30, 18], [-33, -6], [-18, -34], [0, -46], [18, -34], [33, -6], [30, 18]], '#18d6c8', '#0a4a63', 3);
    g.poly([[-20, 12], [-12, -28], [0, -36], [12, -28], [20, 12]], '#fff'); g.poly([[-30, 2], [-12, 8], [-13, 16], [-30, 14]], '#ff3d8b'); g.poly([[30, 2], [12, 8], [13, 16], [30, 14]], '#ff3d8b');
    g.line([[-9, -4], [-18, 10]], '#2b2360', 11); g.line([[9, -4], [18, 10]], '#2b2360', 11);
    g.rect(-14, -36, 28, 36, 12, '#ff9a1f', '#8a4200', 2.5); g.rect(-14, -24, 28, 8, 2, '#8a2be2');
    g.line([[-12, -28], [-24, -32], [-20, -44]], '#f2b98a', 7); g.line([[12, -28], [24, -32], [20, -44]], '#f2b98a', 7);
    g.line([[-24, -44], [24, -44]], '#1a1440', 5);
    g.poly([[-6, -52], [-24 - lean * 8, -46 + Math.sin(t * 20) * 4], [-20 - lean * 8, -58]], '#ff3d8b');
    g.circle(0, -50, 14, '#8a2be2', '#3b0d70', 2.5); g.rect(-13, -55, 26, 5, 2, '#ffd21f');
    c.restore();
  }
  Arcade.game({
    id: 'jet-slalom', title: 'Splash Slalom', accent: '#18e0d0', label: 'Buoys', goal: GOAL, lives: 5, cap: 150,
    how: 'Drag to steer. Pass each buoy on the side its arrow points.',
    init: function (g) { g.s = { x: 0, tx: 0, lean: 0, buoys: [], rings: [], next: 0.2, n: 0, dist: 0, speed: 0.9, safe: 0, hit: 0 }; },
    update: function (g, dt) {
      var s = g.s;
      s.speed = Math.min(1.45, 0.9 + g.score * 0.015);
      var old = s.x; s.x += g.clamp((s.tx - s.x) * Math.min(1, dt * 7), -340 * dt, 340 * dt);
      s.lean += (g.clamp((s.x - old) / dt / 180, -1, 1) - s.lean) * Math.min(1, dt * 10);
      s.dist += s.speed * dt; s.safe -= dt;
      if ((s.next -= s.speed * dt) <= 0) {
        var side = s.n % 2 ? 1 : -1; if (s.n > 10 && g.rnd() < 0.2) side = -side;
        var bx = side * g.rnd(20, 70);
        s.buoys.push({ x: bx, z: FAR, side: side, done: 0 }); s.n++; s.next = 1.6;
        if (s.n % 4 === 0) s.rings.push({ x: g.rnd(-100, 100), z: FAR + 0.62, got: false });
      }
      s.rings.forEach(function (r) { var was = r.z; r.z -= s.speed * dt; if (was > 0 && r.z <= 0 && Math.abs(r.x - s.x) < 40) { r.got = true; g.add(2, 180 + s.x, nearY(g) - 80, '#ffe14d'); g.sfx('coin'); g.burst(180 + s.x, nearY(g) - 30, '#ffe14d', 14); } });
      s.buoys.forEach(function (b) {
        var was = b.z; b.z -= s.speed * dt;
        if (was > 0 && b.z <= 0) {
          var rel = (s.x - b.x) * b.side;
          if (rel > 26) { b.done = 1; g.add(1, 180 + s.x, nearY(g) - 90, '#3dff8a'); g.sfx(520 + (s.n % 6) * 60); g.burst(180 + b.x, nearY(g), '#fff', 10); }
          else { b.done = -1; g.hurt(180 + s.x, nearY(g) - 30); g.msg(Math.abs(rel) <= 26 ? 'Bonk!' : 'Wrong side! Follow the arrow', 0.9); }
          if (g.score >= GOAL) g.win('First to the lighthouse!');
        }
      });
      s.buoys = s.buoys.filter(function (b) { return b.z > -0.2; }); s.rings = s.rings.filter(function (r) { return r.z > -0.2 && !r.got; });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, h = horizon(g), i;
      c.fillStyle = g.grad(0, h, '#3b1b8f', '#ff8a5c'); c.fillRect(0, 0, 360, h);
      g.circle(180, h, 58, g.grad(h - 58, h, '#fff36b', '#ff7a3d'));
      for (i = 0; i < 3; i++) g.rect(100 + i * 8, h - 30 + i * 10, 160 - i * 16, 3 + i, 1, '#ff8a5c');
      function isle(x, w) { g.poly([[x - w, h], [x - w * 0.5, h - 18], [x + w * 0.2, h - 26], [x + w, h]], '#3a1668'); g.line([[x, h - 20], [x + 4, h - 44], [x + 10, h - 58]], '#3a1668', 4); for (var k = 0; k < 5; k++) { var a = Math.PI + k * 0.75; g.line([[x + 10, h - 58], [x + 10 + Math.cos(a) * 14, h - 60 + Math.sin(a) * 9], [x + 10 + Math.cos(a) * 24, h - 54 + Math.sin(a) * 6]], '#3a1668', 4); } }
      isle(48, 56); isle(300, 42);
      g.rect(236, h - 46, 9, 46, 2, '#fff'); g.rect(236, h - 32, 9, 9, 0, '#ff3d5a'); g.circle(240, h - 50, 5, '#fff36b');
      c.fillStyle = g.grad(h, H, '#0f6fa8', '#12c4c4'); c.fillRect(0, h, 360, H - h);
      for (i = 0; i < 9; i++) g.line([[180 - 4 + Math.sin(g.t * 3 + i) * 6 - i * 3, h + 6 + i * 9], [184 + i * 3 + Math.sin(g.t * 3 + i) * 6, h + 6 + i * 9]], 'rgba(255,220,120,.6)', 3);
      for (i = 0; i < 16; i++) {
        var z = ((i * 0.22 - s.dist) % 3.52 + 3.52) % 3.52 - 0.25, p = proj(g, 0, z);
        for (var k = -3; k <= 3; k++) { var wx = 180 + (k * 120 + (i % 2) * 60 - s.x * 0.3) * p.k; g.line([[wx - 26 * p.k, p.y], [wx, p.y - 7 * p.k], [wx + 26 * p.k, p.y]], 'rgba(255,255,255,.45)', Math.max(1, 4 * p.k)); }
      }
      var items = s.buoys.map(function (b) { return { z: b.z, b: b }; }).concat(s.rings.map(function (r) { return { z: r.z, r: r }; })).sort(function (a, b) { return b.z - a.z; });
      var drawn = false;
      function me() { drawn = true; if (s.safe <= 0 || Math.floor(s.safe * 10) % 2) rider(g, 180 + s.x, nearY(g), s.lean, g.t); }
      items.forEach(function (it) {
        if (it.z < -0.02 && !drawn) me();
        var o = it.b || it.r, p = proj(g, o.x, o.z);
        if (it.b) buoy(g, p.x, p.y, p.k, o.side, o.done, g.t);
        else { c.save(); c.translate(p.x, p.y - 34 * p.k); c.scale(p.k * Math.abs(Math.cos(g.t * 3)) + 0.05, p.k); g.glow('#ffe14d', 14); g.circle(0, 0, 26, null, '#ffe14d', 9); g.glow(); c.restore(); }
      });
      if (!drawn) me();
      if (s.n <= 2) { g.rect(48, H - 58, 264, 32, 16, 'rgba(20,10,60,.7)'); g.text(180, H - 42, 'Drag: go where the arrow says', 16, '#fff'); }
    },
    down: function (g, p) { g.s.tx = g.clamp(p.x - 180, -140, 140); },
    move: function (g, p) { g.s.tx = g.clamp(p.x - 180, -140, 140); },
    bot: function (g, point) {
      var s = g.s, next = null;
      s.buoys.forEach(function (b) { if (!b.done && b.z > 0 && (!next || b.z < next.z)) next = b; });
      var x = next ? next.x + next.side * 56 : 0;
      s.rings.forEach(function (r) { if (next && r.z > 0 && r.z < next.z - 0.3) x = r.x; });
      point('down', 180 + x, nearY(g));
    }
  });
})();
