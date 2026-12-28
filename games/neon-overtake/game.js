/* Neon Overtake: 1980s top-down night racer. Drag to steer; pass close for bonus; crash three times and you're out. */
(function () {
  var L = 60, R = 300, COLORS = ['#38e8ff', '#ffd34d', '#8cff6b', '#c58bff', '#ff9a3d'];
  var ZONES = [
    { at: 0, name: 'Downtown', road: '#181133', side: '#0a0620', edge: '#ff4fa0' },
    { at: 500, name: 'Harbor Bridge', road: '#141c3a', side: '#06243f', edge: '#38e8ff' },
    { at: 1000, name: 'Glow Tunnel', road: '#171020', side: '#140a1c', edge: '#ffb347' },
    { at: 1500, name: 'City Lights', road: '#1c1038', side: '#150932', edge: '#c58bff' }
  ];
  function hash(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
  function zoneAt(m) { var z = 0; while (z < ZONES.length - 1 && m >= ZONES[z + 1].at) z++; return z; }
  function beam(c, x, y, len, w, col) { var gr = c.createLinearGradient(0, y, 0, y - len); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - w, y - len); c.lineTo(x + w, y - len); c.lineTo(x + 8, y); c.fill(); }
  function car(g, x, y, body, lights, type) {
    var c = g.ctx;
    /* reflection on the wet road */
    var gr = c.createLinearGradient(0, y + 24, 0, y + 80); gr.addColorStop(0, body); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.25; c.fillStyle = gr; c.fillRect(x - 12, y + 26, 24, 52); c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + 3, y + 5, 20, 32, 0, 0, g.TAU); c.fill();
    c.fillStyle = '#06040c'; [[-19, -20], [14, -20], [-19, 10], [14, 10]].forEach(function (w) { c.fillRect(x + w[0], y + w[1], 5, 13); });
    if (type === 'truck') {
      g.rect(x - 15, y - 44, 30, 22, 7, body); g.rect(x - 11, y - 40, 22, 8, 3, '#10142c');
      g.glow(body, 10); g.rect(x - 17, y - 20, 34, 62, 4, '#dfe6ff', body, 3); g.glow();
      for (var i = 0; i < 3; i++) g.line([[x - 12, y - 10 + i * 18], [x + 12, y - 10 + i * 18]], body, 4);
      g.rect(x - 15, y + 39, 8, 4, 1, '#ff3355'); g.rect(x + 7, y + 39, 8, 4, 1, '#ff3355');
      return;
    }
    g.glow(body, 14); g.poly([[x - 13, y + 26], [x - 17, y + 8], [x - 11, y - 22], [x - 5, y - 30], [x + 5, y - 30], [x + 11, y - 22], [x + 17, y + 8], [x + 13, y + 26]], body); g.glow();
    g.poly([[x - 9, y - 8], [x - 6, y - 17], [x + 6, y - 17], [x + 9, y - 8]], '#10142c');
    g.rect(x - 8, y + 4, 16, 10, 3, '#10142c');
    g.line([[x - 6, y - 26], [x - 9, y - 12]], 'rgba(255,255,255,.7)', 2);
    g.line([[x - 13, y + 20], [x + 13, y + 20]], 'rgba(0,0,0,.45)', 4);
    g.rect(x - 11, y + (lights === 'tail' ? 22 : -27), 7, 4, 1, lights === 'tail' ? '#ff3355' : '#fff7c2'); g.rect(x + 4, y + (lights === 'tail' ? 22 : -27), 7, 4, 1, lights === 'tail' ? '#ff3355' : '#fff7c2');
  }
  function roadside(g, c, s, z, left) {
    var H = g.H, i, y, x = left ? 0 : 304, per = 96;
    var scroll = s.dist % per, base = Math.floor(s.dist / per);
    for (i = -1; i * per < H + per; i++) {
      y = i * per + scroll - per; var id = base - i + (left ? 0 : 500), h = hash(id), col = COLORS[id % 5 < 0 ? 0 : id % 5];
      if (z === 1) { /* water, bridge posts, boats */
        for (var w = 0; w < 4; w++) { var wx = x + 6 + hash(id + w) * 36, wy = y + w * 24 + Math.sin(g.t * 2 + w + id) * 3; g.line([[wx, wy], [wx + 14, wy]], 'rgba(120,220,255,.35)', 2); }
        if (h > 0.55) { g.poly([[x + 14, y + 20], [x + 40, y + 20], [x + 34, y + 62], [x + 27, y + 72], [x + 20, y + 62]], '#dfe6ff'); g.rect(x + 20, y + 32, 14, 16, 3, col); }
        var px = left ? 46 : 310; g.rect(px - 3, y + 40, 6, 30, 2, '#8a9ac8'); g.glow('#38e8ff', 12); g.circle(px, y + 40, 4, '#dff8ff'); g.glow();
      } else if (z === 2) { /* tunnel walls with light strips */
        g.rect(x, y, 56, 90, 0, i % 2 ? '#241430' : '#2b1a36');
        g.glow('#ffb347', 14); g.rect(left ? 40 : 310, y + 20, 10, 44, 5, '#ffd98a'); g.glow();
        for (var k = 0; k < 3; k++) g.line([[x + (left ? 4 : 20), y + 18 + k * 24], [x + (left ? 30 : 52), y + 18 + k * 24]], 'rgba(255,255,255,.08)', 3);
      } else { /* rooftops with lit windows and neon signs */
        var wd = 40 + h * 8, bx = left ? 2 : 358 - wd;
        g.rect(bx + 4, y + 8, wd, 82, 4, 'rgba(0,0,0,.45)'); g.rect(bx, y + 2, wd, 82, 4, ['#1f1354', '#2a1060', '#142258'][Math.abs(id) % 3], col, 1.5);
        for (var r = 0; r < 4; r++) for (var q = 0; q < 3; q++) if (hash(id * 9 + r * 4 + q) > 0.45) g.rect(bx + 6 + q * 12, y + 10 + r * 16, 6, 7, 1, hash(id + r + q) > 0.5 ? '#ffd34d' : '#38e8ff');
        if (h > 0.6) { g.glow(col, 14); g.rect(left ? bx + wd - 8 : bx - 4, y + 16, 12, 46, 3, '#0d0722', col, 2); for (var d = 0; d < 4; d++) g.circle(left ? bx + wd - 2 : bx + 2, y + 24 + d * 10, 2.5, (Math.floor(g.t * 4) + d) % 4 ? col : '#fff'); g.glow(); }
      }
    }
  }
  Arcade.game({
    id: 'neon-overtake', title: 'Neon Overtake', accent: '#ff4fa0', label: 'Meters', goal: 2000, lives: 3, cap: 150,
    how: 'Drag to steer. Pass close for a bonus. Three crashes and you’re out.',
    init: function (g) { g.s = { x: 150, tx: 150, v: 330, dist: 0, road: 0, cars: [], stars: [], star: 2, next: 0.6, safe: 0, combo: 0, comboT: 0, zone: 0, flash: 0 }; },
    update: function (g, dt) {
      var s = g.s, y = g.H - 110;
      s.v = Math.min(560, s.v + 7 * dt); s.road = (s.road + s.v * dt) % 80; s.dist += s.v * dt;
      s.x += g.clamp(s.tx - s.x, -330 * dt, 330 * dt);
      g.score += s.v * dt / 14; s.safe -= dt; s.flash -= dt;
      if ((s.comboT -= dt) <= 0) s.combo = 0;
      var z = zoneAt(g.score); if (z !== s.zone) { s.zone = z; s.flash = 0.5; g.msg(ZONES[z].name, 1.3); g.sfx('good'); }
      if ((s.next -= dt) <= 0) {
        var lane = g.rnd() < 0.4 ? g.clamp(Math.floor((s.x - L) / 60), 0, 3) : g.irnd(0, 3);
        var truck = g.rnd() < 0.18;
        var o = { x: L + 30 + lane * 60, y: -60, v: g.rnd(90, 170), color: g.pick(COLORS), passed: false, type: truck ? 'truck' : 'car', to: null, blink: 0 };
        if (!truck && g.score > 400 && g.rnd() < 0.22) { o.to = o.x + (lane === 0 ? 60 : lane === 3 ? -60 : g.rnd() < 0.5 ? 60 : -60); o.blink = 0.55; }
        s.cars.push(o);
        s.next = g.rnd(0.42, 0.82) * 420 / s.v;
      }
      if ((s.star -= dt) <= 0) { s.star = g.rnd(2.2, 3.6); var sl = L + 30 + g.irnd(0, 3) * 60; for (var i = 0; i < 3; i++) s.stars.push({ x: sl, y: -40 - i * 44 }); }
      s.cars.forEach(function (o) {
        o.y += (s.v - o.v) * dt;
        /* lane changers signal first, and settle well before they reach you */
        if (o.to != null) { if (o.blink > 0) o.blink -= dt; else if (o.y < y - 170) o.x += g.clamp(o.to - o.x, -140 * dt, 140 * dt); if (o.x === o.to || o.y >= y - 170) o.to = null; }
        var len = o.type === 'truck' ? 66 : 52;
        if (s.safe <= 0 && Math.abs(o.x - s.x) < 29 && Math.abs(o.y - y) < len) { s.safe = 1.4; s.v = 280; s.combo = 0; g.hurt(s.x, y - 20); g.burst(o.x, o.y, o.color, 18); o.y = g.H + 99; }
        if (!o.passed && o.y > y + 40) { o.passed = true; if (Math.abs(o.x - s.x) < 46) { s.combo = Math.min(5, s.combo + 1); s.comboT = 3; g.add(50, s.x, y - 40, '#ffd34d'); g.sfx('coin'); if (s.combo > 1) g.pop(s.x, y - 66, 'Close x' + s.combo, '#ff8ad0'); g.burst((o.x + s.x) / 2, y + 10, o.color, 8); } }
      });
      s.stars = s.stars.filter(function (p) {
        p.y += s.v * 0.75 * dt;
        if (Math.abs(p.x - s.x) < 24 && Math.abs(p.y - y) < 30) { g.add(10, p.x, p.y, '#8ff0ff'); g.sfx('tap'); g.burst(p.x, p.y, '#8ff0ff', 6); return false; }
        return p.y < g.H + 30;
      });
      s.cars = s.cars.filter(function (o) { return o.y < g.H + 80; });
      if (g.score >= 2000) g.win('You reached the city!');
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, y, z = s.zone, Z = ZONES[z], me = H - 110;
      c.fillStyle = Z.side; c.fillRect(-10, -10, 380, H + 20);
      roadside(g, c, s, z, true); roadside(g, c, s, z, false);
      c.fillStyle = Z.road; c.fillRect(L, 0, R - L, H);
      /* wet shine and pools of streetlight */
      var shine = c.createLinearGradient(L, 0, R, 0); shine.addColorStop(0, 'rgba(255,80,170,.16)'); shine.addColorStop(0.3, 'rgba(0,0,0,0)'); shine.addColorStop(0.7, 'rgba(0,0,0,0)'); shine.addColorStop(1, 'rgba(60,220,255,.16)'); c.fillStyle = shine; c.fillRect(L, 0, R - L, H);
      for (i = -1; i < H / 240 + 1; i++) {
        y = i * 240 + s.dist % 240;
        [L + 4, R - 4].forEach(function (lx) { var r = c.createRadialGradient(lx, y, 0, lx, y, 90); r.addColorStop(0, 'rgba(255,225,170,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(L, y - 90, R - L, 180); });
      }
      c.fillStyle = 'rgba(255,255,255,.5)'; for (i = 1; i < 4; i++) for (y = s.road - 80; y < H; y += 80) c.fillRect(L + i * 60 - 2, y, 4, 36);
      for (i = 0; i < 16; i++) { var sx = L + 8 + hash(i) * (R - L - 16), sy = (hash(i + 40) * H + s.dist * 1.6) % H; c.fillStyle = 'rgba(190,220,255,.14)'; c.fillRect(sx, sy, 1.5, 26 + (s.v - 280) / 8); }
      g.glow(Z.edge, 16); c.fillStyle = Z.edge; c.fillRect(L - 4, 0, 4, H); c.fillRect(R, 0, 4, H); g.glow();
      for (y = s.dist % 40 - 40; y < H; y += 40) { c.fillStyle = '#fff'; c.fillRect(L - 4, y, 4, 8); c.fillRect(R, y, 4, 8); }
      s.cars.forEach(function (o) { beam(c, o.x, o.y - 26, 70, 22, 'rgba(255,240,200,.14)'); });
      if (s.safe <= 0 || Math.floor(s.safe * 10) % 2) beam(c, s.x, me - 26, 190, 44, 'rgba(255,245,200,.32)');
      s.stars.forEach(function (p) { var w = Math.abs(Math.sin(g.t * 5 + p.y / 40)) * 6 + 3; g.glow('#8ff0ff', 12); g.poly([[p.x, p.y - 10], [p.x + w, p.y], [p.x, p.y + 10], [p.x - w, p.y]], '#dffcff'); g.glow(); });
      s.cars.forEach(function (o) {
        car(g, o.x, o.y, o.color, 'tail', o.type);
        if (o.to != null && Math.floor(g.t * 8) % 2) { var d = o.to > o.x ? 1 : -1; g.glow('#ffb020', 14); g.circle(o.x + d * 17, o.y + 22, 5, '#ffc43d'); g.circle(o.x + d * 17, o.y - 18, 5, '#ffc43d'); g.glow(); }
      });
      if (s.safe <= 0 || Math.floor(s.safe * 10) % 2) {
        var f = 8 + Math.sin(g.t * 40) * 4 + (s.v - 280) / 20; g.glow('#38e8ff', 14); g.poly([[s.x - 9, me + 26], [s.x - 5, me + 26 + f], [s.x - 2, me + 26]], '#9ff4ff'); g.poly([[s.x + 2, me + 26], [s.x + 5, me + 26 + f], [s.x + 9, me + 26]], '#9ff4ff'); g.glow();
        car(g, s.x, me, '#ff2e63', 'head'); g.line([[s.x - 3, me - 28], [s.x - 3, me + 22]], '#fff', 2); g.line([[s.x + 3, me - 28], [s.x + 3, me + 22]], '#fff', 2);
      }
      /* overhead gantry signs sweep past */
      var gy = (s.dist % 1100) - 80;
      if (gy < H + 60) { g.rect(L - 14, gy - 26, 6, 52, 2, '#8a86b8'); g.rect(R + 8, gy - 26, 6, 52, 2, '#8a86b8'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(L, gy + 22, R - L, 14); g.glow(Z.edge, 14); g.rect(L - 14, gy - 16, R - L + 28, 28, 8, 'rgba(12,8,34,.92)', Z.edge, 3); g.glow(); g.text(180, gy - 2, Z.name.toUpperCase() + '  ▲', 15, '#fff'); }
      if (g.score > 1850) { var fy = me - (2000 - g.score) * 3.4; for (i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#fff' : '#111'; c.fillRect(L + i * 10, fy, 10, 10); c.fillStyle = i % 2 ? '#111' : '#fff'; c.fillRect(L + i * 10, fy + 10, 10, 10); } }
      if (s.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + s.flash * 0.5 + ')'; c.fillRect(0, 0, 360, H); }
      g.rect(100, 68, 160, 8, 4, 'rgba(0,0,0,.55)'); g.rect(100, 68, 160 * Math.min(1, g.score / 2000), 8, 4, '#ff4fa0');
      for (i = 1; i < 4; i++) g.rect(100 + i * 40, 66, 2, 12, 0, '#fff');
    },
    down: function (g, p) { g.s.tx = g.clamp(p.x, L + 18, R - 18); },
    move: function (g, p) { g.s.tx = g.clamp(p.x, L + 18, R - 18); },
    bot: function (g, point) {
      var s = g.s, y = g.H - 110, best = s.x, bs = -1e9;
      function danger(x) { var clear = 700; s.cars.forEach(function (o) { var len = o.type === 'truck' ? 70 : 55; if ((Math.abs(o.x - x) < 31 || (o.to != null && Math.abs(o.to - x) < 31)) && o.y < y + len) clear = Math.min(clear, Math.max(0, y - len - o.y)); }); return clear; }
      [90, 150, 210, 270].forEach(function (x) {
        var v = danger(x) - Math.abs(x - s.x) * 0.6;
        [90, 150, 210, 270].forEach(function (m) { if (m > Math.min(x, s.x) - 1 && m < Math.max(x, s.x) + 1 && m !== s.x && danger(m) < 40) v -= 900; });
        if (v > bs) { bs = v; best = x; }
      });
      point('down', best, y);
    }
  });
})();
