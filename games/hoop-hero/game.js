/* Hoop Hero: 1990s gym shootout. Swipe up from the ball; aim sets left/right, swipe length sets distance. */
(function () {
  var TAU = Math.PI * 2, IDEAL = 190;
  function ballStart(g) { return { x: 180, y: g.H - 120 }; }
  function hoopY(g) { return Math.round(g.H * 0.29); }
  function shoot(g, dx, dy) {
    var s = g.s; if (s.ball || g.over) return;
    if (dy > -40) return;
    var b = ballStart(g), len = Math.hypot(dx, dy), bx = b.x + s.ox;
    var tx = bx + dx / -dy * (b.y - hoopY(g)) * 0.7, err = g.clamp((len - IDEAL) / 80, -2, 2);
    s.ball = { t: 0, x0: bx, y0: b.y, tx: tx, ty: hoopY(g) - err * 42, err: err, spin: 0, res: null, x: bx, y: b.y, r: 34, vx: 0, vy: 0 };
    g.sfx('jump');
  }
  function drawBall(g, x, y, r, a, fire) {
    var c = g.ctx;
    if (fire) { for (var i = 3; i > 0; i--) g.circle(x + Math.sin(g.t * 30 + i) * 3, y + i * r * 0.45, r * (1 - i * 0.18), ['', '#ffd34d', '#ff8a2a', 'rgba(255,60,40,.6)'][i]); }
    g.circle(x, y, r, '#e8722a', '#5a2208', 2.5); g.circle(x - r * 0.3, y - r * 0.35, r * 0.35, 'rgba(255,220,160,.35)');
    c.save(); c.translate(x, y); c.rotate(a);
    g.line([[-r, 0], [r, 0]], '#5a2208', 2); g.line([[0, -r], [0, r]], '#5a2208', 2);
    [-1, 1].forEach(function (d) { c.beginPath(); c.arc(d * r * 1.35, 0, r, d > 0 ? 2.35 : -0.8, d > 0 ? 3.93 : 0.8); c.lineWidth = 2; c.strokeStyle = '#5a2208'; c.stroke(); });
    c.restore();
  }
  Arcade.game({
    id: 'hoop-hero', title: 'Hoop Hero', accent: '#ff9a3c', label: 'Points', goal: 30, time: 60,
    how: 'Swipe up from the ball toward the hoop. Sink 30 points before the buzzer.',
    init: function (g) { g.s = { hx: 180, ball: null, ox: 0, streak: 0, phase: 0, net: 0, cheer: 0, aim: null }; },
    update: function (g, dt) {
      var s = g.s, hy = hoopY(g);
      var amp = g.score < 6 ? 0 : g.score < 16 ? 55 : 90, speed = g.score < 16 ? 0.9 : 1.25;
      s.amp = s.amp || 0; s.amp += g.clamp(amp - s.amp, -30 * dt, 30 * dt);
      s.phase += speed * dt; s.hx = 180 + Math.sin(s.phase) * s.amp;
      s.net = Math.max(0, s.net - dt); s.cheer = Math.max(0, s.cheer - dt);
      var b = s.ball; if (!b) return;
      b.t += dt; b.spin -= dt * 9;
      var T = 0.75;
      if (b.res === null) {
        var p = Math.min(1, b.t / T);
        b.x = b.x0 + (b.tx - b.x0) * p; b.y = b.y0 + (b.ty - b.y0) * p - Math.sin(p * Math.PI) * 150; b.r = 34 - 15 * p;
        if (p >= 1) {
          var off = Math.abs(b.tx - s.hx), ae = Math.abs(b.err);
          if (off < 29 && ae < 0.75) {
            var swish = off < 11 && ae < 0.35; s.streak++;
            var pts = (swish ? 3 : 2) + (s.streak >= 3 ? 1 : 0);
            b.res = 'in'; b.x = s.hx; b.vx = 0; b.vy = 90; s.net = 0.5; s.cheer = 1;
            g.add(pts, s.hx + 50, hy - 20, '#ffd34d'); g.msg(s.streak >= 3 ? 'ON FIRE!' : swish ? 'SWISH!' : 'Bucket!', 0.8); g.sfx(swish ? 'coin' : 'good'); g.burst(s.hx, hy + 8, '#fff', swish ? 18 : 10);
          } else {
            s.streak = 0; var rim = off < 46 && ae < 1.3;
            b.res = 'out'; b.vx = (b.tx - s.hx) * 4 + (rim ? 0 : (b.tx - b.x0) * 0.6); b.vy = rim ? -170 : 60;
            if (rim) { g.shake(5); g.sfx(170); g.msg('Clank!', 0.6); } else g.msg(b.err < -1 ? 'Short! Swipe longer' : b.err > 1 ? 'Long! Swipe shorter' : 'Wide!', 0.8);
          }
          b.t = 0;
        }
      } else {
        b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.res === 'out') b.r = Math.max(10, b.r - dt * 10);
        if (b.t > 0.45) { s.ball = null; s.ox = g.score < 10 ? 0 : g.pick([-70, -35, 0, 35, 70]); }
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, hy = hoopY(g), floor = hy + 130, i, k;
      c.fillStyle = g.grad(0, floor, '#1d1450', '#3b2a80'); c.fillRect(0, 0, 360, floor);
      for (i = 0; i < 6; i++) { g.poly([[i * 72, 62], [i * 72 + 36, 62], [i * 72 + 5, floor - 90], [i * 72 - 25, floor - 90]], 'rgba(255,255,255,.035)'); }
      var bl = floor - 92;
      for (k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? '#2a1d63' : '#241956'; c.fillRect(0, bl + k * 23, 360, 23);
        for (i = 0; i < 16; i++) {
          var x = i * 24 + (k % 2 ? 12 : 0), y = bl + k * 23 + 9 - (s.cheer ? Math.abs(Math.sin(g.t * 14 + i + k)) * 7 : 0);
          var col = ['#ff5d8f', '#38e8ff', '#ffd34d', '#8cff6b', '#c58bff'][(i * 3 + k * 2) % 5];
          g.rect(x - 7, y + 4, 14, 12, 5, col); g.circle(x, y, 5.5, ['#f1c7a0', '#c98d63', '#8d5a3b', '#ffe0bd'][(i + k) % 4]);
          if (s.cheer && (i + k) % 3 === 0) g.line([[x - 7, y + 6], [x - 11, y - 6]], col, 3);
        }
      }
      c.fillStyle = g.grad(floor, H, '#b8692f', '#f0a955'); c.fillRect(0, floor, 360, H - floor);
      for (i = -8; i <= 8; i++) g.line([[180 + i * 26, floor], [180 + i * 80, H]], 'rgba(90,40,10,.28)', 2);
      g.line([[0, floor], [360, floor]], '#fff', 4);
      g.poly([[108, floor], [252, floor], [300, H - 190], [60, H - 190]], 'rgba(120,50,200,.35)', '#fff', 3);
      c.save(); c.translate(180, H - 190); c.scale(1, 0.42); g.circle(0, 0, 92, null, '#fff', 4); c.restore();
      var hx = s.hx;
      g.rect(176, hy + 20, 8, floor - hy - 20, 3, '#555a7a');
      g.rect(hx - 68, hy - 88, 136, 96, 8, 'rgba(225,245,255,.92)', '#ff3b6b', 5);
      g.rect(hx - 26, hy - 46, 52, 40, 2, null, '#ff3b6b', 4);
      var sec = Math.max(0, Math.ceil(g.time));
      g.rect(14, 70, 66, 40, 8, '#0c0826', '#ffd34d', 2); g.text(47, 91, (sec < 10 ? '0' : '') + sec, 26, sec <= 10 ? '#ff4d6d' : '#8cff6b');
      g.rect(280, 70, 66, 40, 8, '#0c0826', '#ffd34d', 2); g.text(313, 91, 'x' + s.streak, 24, s.streak >= 3 ? '#ff8a2a' : '#8a86b8');
      function rimHalf(front) { c.save(); c.translate(hx, hy + 6); c.beginPath(); c.ellipse(0, 0, 33, 9, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.strokeStyle = '#ff5a1f'; c.lineWidth = 6; c.stroke(); c.restore(); }
      var b = s.ball, behind = b && (b.res === 'in' || b.res === 'out');
      rimHalf(false);
      if (b && behind) drawBall(g, b.x, b.y, b.r, b.spin, s.streak >= 3);
      var stretch = s.net * 24;
      for (i = -3; i <= 3; i++) { g.line([[hx + i * 11, hy + 10], [hx + i * 6, hy + 46 + stretch]], '#fff', 2); g.line([[hx + i * 11, hy + 10], [hx + (i + 1.2) * 6, hy + 36 + stretch * 0.6]], 'rgba(255,255,255,.7)', 1.5); }
      g.line([[hx - 19, hy + 44 + stretch], [hx + 19, hy + 44 + stretch]], '#fff', 2);
      rimHalf(true);
      if (b && !behind) drawBall(g, b.x, b.y, b.r, b.spin, s.streak >= 3);
      if (!b) {
        var st = ballStart(g), sx = st.x + s.ox;
        c.save(); c.translate(sx, st.y + 38); c.scale(1, 0.3); g.circle(0, 0, 34, 'rgba(0,0,0,.3)'); c.restore();
        drawBall(g, sx, st.y + Math.sin(g.t * 4) * 2, 34, 0, s.streak >= 3);
        if (s.aim) { c.setLineDash([4, 9]); g.line([[sx, st.y], [sx + s.aim.dx, st.y + s.aim.dy]], 'rgba(255,255,255,.8)', 4); c.setLineDash([]); var good = Math.abs(Math.hypot(s.aim.dx, s.aim.dy) - IDEAL) < 40; g.circle(sx + s.aim.dx, st.y + s.aim.dy, 10, good ? '#8cff6b' : '#fff'); if (good) g.text(sx + s.aim.dx + 40, st.y + s.aim.dy, 'GOOD', 14, '#8cff6b'); }
        if (g.score === 0 && !s.aim) { var a = (g.t * 0.8) % 1; for (i = 0; i < 3; i++) g.line([[sx - 16, st.y - 60 - i * 34], [sx, st.y - 76 - i * 34], [sx + 16, st.y - 60 - i * 34]], 'rgba(255,255,255,' + (0.3 + 0.6 * Math.max(0, 1 - Math.abs(a * 4 - i - 0.5))).toFixed(2) + ')', 6); g.text(180, H - 50, 'SWIPE UP', 22, '#fff'); }
      }
    },
    down: function (g) { if (!g.s.ball) g.s.aim = { dx: 0, dy: 0 }; },
    move: function (g, p) { if (g.s.aim) g.s.aim = { dx: p.dx, dy: p.dy }; },
    up: function (g, p) { g.s.aim = null; shoot(g, p.dx, p.dy); },
    bot: function (g, point) {
      var s = g.s; if (s.ball) { s.botT = 0; return; }
      if ((s.botT = (s.botT || 0) + 1) < 20) return; s.botT = 0;
      var b = ballStart(g), bx = b.x + s.ox, up = b.y - hoopY(g);
      var amp = s.amp, speed = g.score < 16 ? 0.9 : 1.25, tx = 180 + Math.sin(s.phase + speed * 0.78) * amp, ang = Math.atan2(tx - bx, up * 0.7);
      var dx = Math.sin(ang) * IDEAL + g.rnd(-9, 9), dy = -Math.cos(ang) * IDEAL;
      point('down', bx, b.y); point('move', bx + dx / 2, b.y + dy / 2); point('up', bx + dx, b.y + dy);
    }
  });
})();
