/* Rooftop Ronin: a cat swordsman taps left or right to bonk wind-up goblins back off the roof. No blood, just springs. */
(function () {
  var TAU = Math.PI * 2, GOAL = 55, REACH = 82, CX = 180;
  function ground(g) { return g.H - 165; }
  function strike(g, side) {
    var s = g.s; if (s.stun > 0 || s.swing > 0.1) return;
    s.face = side; s.swing = 0.22;
    var hit = null, near = 1e9;
    s.foes.forEach(function (f) { var d = (f.x - CX) * side; if (d > 0 && d < REACH + 12 && d < near && f.back <= 0) { near = d; hit = f; } });
    if (!hit) { s.stun = 0.45; s.combo = 0; g.sfx('bad'); g.pop(CX + side * 70, ground(g) - 90, 'Miss!', '#ff9aa6'); return; }
    var y = ground(g) - 34;
    g.burst(CX + side * 46, y, '#ffe14d', 10); g.shake(4);
    if (--hit.hp > 0) { hit.back = 0.35; g.sfx(180); g.pop(hit.x, y - 50, 'Clang!', '#cfe8ff'); return; }
    s.foes.splice(s.foes.indexOf(hit), 1); s.combo++;
    s.flying.push({ x: hit.x, y: y, vx: side * 300, vy: -320, a: 0, type: hit.type });
    g.add(1, hit.x, y - 40, '#fff36b'); g.sfx(360 + Math.min(12, s.combo) * 50); g.burst(hit.x, y, '#8fe8ff', 8);
    if (s.combo % 10 === 0) g.msg(s.combo + ' in a row!', 0.9);
    if (g.score >= GOAL) g.win('The rooftops are safe!');
  }
  function goblin(g, type, t, dir) {
    var c = g.ctx, col = type === 2 ? '#8f9bc4' : type === 1 ? '#ff9a3c' : '#7ed957', step = Math.sin(t * 14) * 7;
    g.line([[-8, 16], [-10 + step, 34]], '#3a2a55', 8); g.line([[8, 16], [10 - step, 34]], '#3a2a55', 8);
    g.circle(-18 * dir, 2, 5, '#ffd34d'); g.line([[-18 * dir, 2], [-30 * dir, 2]], '#ffd34d', 4); c.save(); c.translate(-32 * dir, 2); c.rotate(t * 6); g.rect(-3, -11, 6, 22, 3, '#ffd34d'); c.restore();
    g.rect(-18, -18, 36, 38, 13, col, '#2a1a44', 3);
    g.circle(-8 + dir * 4, -5, 7, '#fff', '#2a1a44', 2); g.circle(10 + dir * 4, -5, 7, '#fff', '#2a1a44', 2); g.circle(-8 + dir * 6, -5, 3, '#2a1a44'); g.circle(10 + dir * 6, -5, 3, '#2a1a44');
    g.line([[-9, 9], [-3, 6], [3, 10], [9, 7]], '#2a1a44', 2.5);
    if (type === 2) { g.poly([[-21, -15], [0, -34], [21, -15]], '#d7def5', '#2a1a44', 3); g.circle(0, -36, 4, '#ff4d6d'); }
    else { g.line([[0, -18], [0, -28]], '#2a1a44', 3); g.circle(0, -30, 5, type ? '#38e8ff' : '#ff5d8f'); }
    if (type === 1) g.line([[-18, -10], [18, -12]], '#e02f5b', 6);
  }
  function ronin(g, x, y, face, swing, stun, t) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(face, 1);
    var wave = Math.sin(t * 5) * 5;
    g.poly([[-8, -46], [-48, -52 + wave], [-42, -38 + wave], [-60, -34 - wave], [-10, -34]], '#e8334f');
    g.line([[-10, -10], [-16, 0]], '#1f1a3d', 11); g.line([[10, -10], [18, 0]], '#1f1a3d', 11);
    g.poly([[-20, -6], [-15, -42], [15, -42], [22, -6]], '#3550c8', '#161044', 3); g.line([[-12, -40], [8, -22]], '#fff', 4); g.rect(-17, -22, 34, 7, 2, '#161044');
    g.poly([[-22, -62], [-18, -90], [-3, -76]], '#f6f0ff', '#54407a', 2.5); g.poly([[22, -62], [20, -90], [4, -76]], '#f6f0ff', '#54407a', 2.5);
    g.circle(0, -60, 22, '#f6f0ff', '#54407a', 2.5); g.rect(-22, -72, 44, 8, 3, '#e8334f');
    if (stun > 0) { g.line([[1, -61], [8, -55]], '#222', 3); g.line([[8, -61], [1, -55]], '#222', 3); g.line([[12, -61], [19, -55]], '#222', 3); g.line([[19, -61], [12, -55]], '#222', 3); }
    else { g.circle(5, -57, 4, '#222'); g.circle(16, -57, 4, '#222'); g.line([[0, -65], [9, -62]], '#222', 3); g.line([[20, -65], [13, -62]], '#222', 3); }
    g.poly([[9, -50], [14, -50], [11.5, -47]], '#ff7a9c');
    var a = swing > 0 ? -1.9 + (1 - swing / 0.22) * 2.5 : -1.1;
    c.translate(14, -30); if (swing > 0) { c.beginPath(); c.arc(0, 0, 60, -1.9, a); c.strokeStyle = 'rgba(190,240,255,.75)'; c.lineWidth = 16; c.stroke(); }
    c.rotate(a); g.line([[0, 0], [14, 0]], '#4a2410', 8); g.line([[15, -9], [15, 9]], '#ffd34d', 4); g.line([[18, 0], [66, -3]], '#e9f6ff', 6); g.circle(0, 0, 7, '#f6f0ff');
    c.restore();
  }
  Arcade.game({
    id: 'rooftop-ronin', title: 'Rooftop Ronin', accent: '#ff6b81', label: 'Bonked', goal: GOAL, lives: 4, cap: 150,
    how: 'Tap left or right to strike when a goblin steps into your ring.',
    init: function (g) { g.s = { foes: [], flying: [], next: 1, face: 1, swing: 0, stun: 0, combo: 0, n: 0, safe: 0 }; },
    update: function (g, dt) {
      var s = g.s; s.swing -= dt; s.stun -= dt;
      if ((s.next -= dt) <= 0) {
        var side = g.pick([-1, 1]); s.n++;
        var type = s.n > 24 && s.n % 7 === 0 ? 2 : s.n > 12 && s.n % 4 === 0 ? 1 : 0;
        s.foes.push({ x: CX + side * 215, type: type, hp: type === 2 ? 2 : 1, v: (type === 1 ? 135 : type === 2 ? 75 : 92) + Math.min(45, s.n), back: 0, side: side });
        s.next = Math.max(0.68, 1.45 - s.n * 0.017) * g.rnd(0.85, 1.15);
      }
      s.foes.slice().forEach(function (f) {
        if (f.back > 0) { f.back -= dt; f.x += f.side * 140 * dt; return; }
        f.x -= f.side * f.v * dt;
        if ((f.x - CX) * f.side < 30) { s.foes.splice(s.foes.indexOf(f), 1); s.combo = 0; g.hurt(CX, ground(g) - 40); s.stun = 0.3; }
      });
      s.flying.forEach(function (f) { f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += dt * 12; });
      s.flying = s.flying.filter(function (f) { return f.y < g.H + 40 && f.x > -60 && f.x < 420; });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, y = ground(g), i, k;
      c.fillStyle = g.grad(0, y, '#141046', '#5b2a86'); c.fillRect(0, 0, 360, H);
      g.glow('#fff3c4', 30); g.circle(262, 172, 56, '#fff3c4'); g.glow(); g.circle(244, 158, 9, '#f2dfa4'); g.circle(280, 190, 13, '#f2dfa4'); g.circle(284, 150, 6, '#f2dfa4');
      for (i = 0; i < 36; i++) { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect((i * 113) % 360, (i * 59) % (y - 160) + 60, 2, 2); }
      function pagoda(x, base, w, col) { for (var t = 0; t < 4; t++) { var ww = w - t * 11, yy = base - t * 40; g.rect(x - ww * 0.32, yy - 36, ww * 0.64, 36, 0, col); g.poly([[x - ww * 0.7, yy - 30], [x - ww * 0.35, yy - 46], [x + ww * 0.35, yy - 46], [x + ww * 0.7, yy - 30]], col); g.rect(x - 5, yy - 24, 10, 12, 2, '#ffd36b'); } }
      pagoda(56, y - 20, 90, '#2c1a63'); pagoda(318, y + 6, 72, '#24144f');
      for (i = 0; i < 9; i++) { var bw = 42, bh = 40 + (i * 37) % 70; g.rect(i * 41 - 4, y - bh, bw, bh + 40, 0, '#1d1145'); for (k = 0; k < 3; k++) if ((i + k) % 2) g.rect(i * 41 + 8 + (k % 2) * 16, y - bh + 12 + k * 17, 7, 9, 1, '#ffb45c'); }
      [[44, 0], [120, 1], [240, 2], [316, 3]].forEach(function (l) { var lx = l[0] + Math.sin(g.t * 1.6 + l[1]) * 5, ly = y - 232 + (l[1] % 3 ? 14 : 0); g.line([[l[0], ly - 40], [lx, ly - 14]], '#8a6fd8', 2); g.glow('#ff6b4a', 16); g.circle(lx, ly, 14, '#ff6b4a'); g.glow(); g.rect(lx - 8, ly - 17, 16, 5, 2, '#3a1a10'); g.rect(lx - 8, ly + 12, 16, 5, 2, '#3a1a10'); });
      c.fillStyle = '#2b2f63'; c.fillRect(0, y + 34, 360, H - y - 34);
      for (k = 0; k < 9; k++) for (i = -1; i < 11; i++) { var tx = i * 40 + (k % 2) * 20, ty = y + 44 + k * 22; c.beginPath(); c.arc(tx, ty, 20, 0, Math.PI); c.fillStyle = k % 2 ? '#353b7a' : '#3d448a'; c.fill(); c.strokeStyle = '#1b1d48'; c.lineWidth = 2; c.stroke(); }
      g.rect(-4, y + 30, 368, 14, 5, '#c0455f', '#661b33', 2);
      [-1, 1].forEach(function (d) {
        var ready = s.foes.some(function (f) { var q = (f.x - CX) * d; return q > 0 && q < REACH && f.back <= 0; });
        c.save(); c.translate(CX + d * 56, y + 34); c.scale(1, 0.35); g.circle(0, 0, 30, ready ? 'rgba(255,240,90,.55)' : null, ready ? '#fff36b' : 'rgba(255,255,255,.45)', ready ? 8 : 4); c.restore();
        g.line([[CX + d * 148, H - 76], [CX + d * 164, H - 62], [CX + d * 148, H - 48]], ready ? '#fff36b' : 'rgba(255,255,255,.55)', 7);
        g.text(CX + d * 110, H - 62, 'TAP', 18, ready ? '#fff36b' : 'rgba(255,255,255,.55)');
      });
      s.foes.forEach(function (f) { c.save(); c.translate(f.x, y + (f.back > 0 ? -Math.sin(f.back / 0.35 * Math.PI) * 30 : -Math.abs(Math.sin(g.t * 9 + f.x * 0.05)) * 6)); goblin(g, f.type, g.t, -f.side); c.restore(); });
      s.flying.forEach(function (f) { c.save(); c.translate(f.x, f.y); c.rotate(f.a); goblin(g, f.type, g.t, 1); c.restore(); });
      ronin(g, CX, y + 34, s.face, Math.max(0, s.swing), s.stun, g.t);
      if (s.combo >= 3) g.text(180, 96, 'Combo x' + s.combo, 20, '#fff36b');
    },
    down: function (g, p) { strike(g, p.x < CX ? -1 : 1); },
    bot: function (g, point) {
      var s = g.s; if (s.stun > 0 || s.swing > 0.05) return;
      var best = null, bd = 1e9;
      s.foes.forEach(function (f) { var d = Math.abs(f.x - CX); if (f.back <= 0 && d < bd) { bd = d; best = f; } });
      if (best && bd < REACH - 8) { var x = CX + best.side * 100; point('down', x, 500); point('up', x, 500); }
    }
  });
})();
