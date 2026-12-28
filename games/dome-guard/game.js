/* Dome Guard: meteors rain on the little domed cities of a far moon. Tap the sky to burst them. */
(function () {
  var GOAL = 45, XS = [42, 112, 248, 318];
  function ground(g) { return g.H - 78; }
  function mpos(m) { return { x: m.x0 + (m.x1 - m.x0) * m.p, y: m.y0 + (m.y1 - m.y0) * m.p }; }
  function fire(g, x, y) {
    var s = g.s; if (s.cool > 0) return;
    y = Math.min(y, ground(g) - 60); s.cool = 0.22;
    var gx = 180, gy = ground(g) - 30, d = Math.hypot(x - gx, y - gy);
    s.shots.push({ x: x, y: y, t: 0, dur: d / 850 }); s.aim = Math.atan2(y - gy, x - gx); g.sfx('shoot');
  }
  Arcade.game({
    id: 'dome-guard', title: 'Dome Guard', accent: '#5ee6ff', label: 'Meteors', goal: GOAL, lives: 4, cap: 150,
    how: 'Tap just ahead of a falling meteor to burst it. Save the domes.',
    init: function (g) { g.s = { rocks: [], shots: [], booms: [], domes: [true, true, true, true], next: 0.3, cool: 0, aim: -Math.PI / 2, sent: 0 }; },
    update: function (g, dt) {
      var s = g.s, gy = ground(g); s.cool -= dt;
      if ((s.next -= dt) <= 0) {
        var alive = [0, 1, 2, 3].filter(function (i) { return s.domes[i]; }), i = g.pick(alive), y0 = 50;
        var big = s.sent > 8 && g.rnd() < 0.18;
        s.rocks.push({ x0: g.rnd(20, 340), y0: y0, x1: XS[i] + g.rnd(-12, 12), y1: gy - 24, p: 0, dur: g.rnd(5.2, 6.4) - Math.min(1.8, s.sent * 0.04), dome: i, r: big ? 12 : 8, big: big });
        s.sent++; s.next = Math.max(0.75, 1.7 - s.sent * 0.022) * g.rnd(0.8, 1.2);
        if (s.sent === 16) g.msg('Faster now!', 1); if (s.sent === 32) g.msg('Meteor storm!', 1);
      }
      s.shots.forEach(function (o) { o.t += dt; if (o.t >= o.dur && !o.done) { o.done = true; s.booms.push({ x: o.x, y: o.y, t: 0 }); g.sfx('boom'); g.shake(3); } });
      s.shots = s.shots.filter(function (o) { return !o.done; });
      s.booms.forEach(function (b) { b.t += dt; b.r = b.t < 0.25 ? 46 * b.t / 0.25 : b.t < 0.65 ? 46 : 46 * (1 - (b.t - 0.65) / 0.25); });
      s.booms = s.booms.filter(function (b) { return b.t < 0.9; });
      s.rocks.forEach(function (m) {
        m.p += dt / m.dur; var q = mpos(m);
        if (s.booms.some(function (b) { return g.dist(b.x, b.y, q.x, q.y) < b.r + m.r; })) {
          m.dead = true; g.burst(q.x, q.y, '#ffb347', 16); g.sfx('coin'); g.add(1, q.x, q.y, '#fff3a0');
          if (g.score >= GOAL) g.win('The cities are safe!');
        } else if (m.p >= 1) {
          m.dead = true; g.burst(q.x, q.y, '#ff7a3d', 24); g.shake(12);
          if (s.domes[m.dome]) { s.domes[m.dome] = false; g.hurt(q.x, q.y); g.msg('A dome is down!', 1); }
        }
      });
      s.rocks = s.rocks.filter(function (m) { return !m.dead; });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, gy = ground(g), i;
      c.fillStyle = g.grad(0, gy, '#04031a', '#2a1457'); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 70; i++) { c.globalAlpha = 0.35 + 0.35 * Math.sin(g.t * 2 + i); g.circle((i * 101 + 13) % 360, (i * 211) % (gy - 40), i % 9 ? 1.1 : 2, '#fff'); } c.globalAlpha = 1;
      g.circle(286, 150, 44, '#c9774f'); g.circle(274, 138, 44, 'rgba(255,190,140,.25)'); c.beginPath(); c.ellipse(286, 150, 76, 14, -0.3, 0, g.TAU); c.strokeStyle = 'rgba(255,215,170,.7)'; c.lineWidth = 4; c.stroke();
      g.poly([[-10, gy - 30], [40, gy - 92], [85, gy - 45], [150, gy - 110], [210, gy - 50], [280, gy - 100], [370, gy - 40], [370, gy + 10], [-10, gy + 10]], '#22124a');
      g.poly([[-10, gy - 10], [70, gy - 50], [140, gy - 15], [250, gy - 58], [370, gy - 16], [370, gy + 10], [-10, gy + 10]], '#371a62');
      c.fillStyle = g.grad(gy - 6, H, '#7a4a9c', '#2c1546'); c.fillRect(-10, gy - 4, 380, H - gy + 20);
      for (i = 0; i < 9; i++) { c.beginPath(); c.ellipse((i * 83) % 360, gy + 20 + (i * 29) % 50, 14 + i % 3 * 7, 4 + i % 3 * 2, 0, 0, g.TAU); c.fillStyle = 'rgba(30,8,50,.4)'; c.fill(); }
      XS.forEach(function (x, k) {
        var up = s.domes[k];
        if (up) {
          [[-21, 20, '#ffcf6b'], [-7, 29, '#7fe0ff'], [8, 17, '#ff8fc7']].forEach(function (b, j) {
            g.rect(x + b[0], gy - b[1], 14, b[1], 3, b[2]);
            for (var w = 0; w < Math.floor(b[1] / 9); w++) g.rect(x + b[0] + 4, gy - b[1] + 4 + w * 9, 6, 4, 1, (w + j + k + Math.floor(g.t)) % 4 ? '#2b1a50' : '#fff7c2');
          });
          g.glow('#5ee6ff', 12); c.beginPath(); c.arc(x, gy, 33, Math.PI, 0); c.fillStyle = 'rgba(120,230,255,.2)'; c.fill(); c.strokeStyle = '#8ff0ff'; c.lineWidth = 3; c.stroke(); g.glow();
          c.beginPath(); c.arc(x, gy, 26, Math.PI * 1.15, Math.PI * 1.45); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.stroke();
        } else {
          g.poly([[x - 34, gy], [x - 30, gy - 16], [x - 18, gy - 6], [x - 8, gy - 14], [x + 6, gy - 4], [x + 24, gy - 18], [x + 34, gy]], '#241238');
          for (var p = 0; p < 3; p++) { var u = (g.t * 0.5 + p / 3) % 1; g.circle(x + Math.sin(u * 6 + p) * 6, gy - 14 - u * 40, 5 + u * 8, 'rgba(180,160,200,' + (0.4 * (1 - u)) + ')'); }
        }
        g.rect(x - 35, gy - 3, 70, 8, 4, '#b48ad8');
      });
      c.save(); c.translate(180, gy - 26); c.rotate(s.aim); g.rect(0, -6, 30, 12, 5, '#dfe8ff', '#4a5aa8', 2); g.rect(26, -8, 8, 16, 3, '#ff5fa0'); c.restore();
      g.poly([[158, gy + 2], [166, gy - 26], [194, gy - 26], [202, gy + 2]], '#8fa0e8', '#3d4a9a', 2); g.circle(180, gy - 26, 12, '#cfd9ff', '#3d4a9a', 2); g.circle(180, gy - 26, 5, s.cool > 0 ? '#ff5fa0' : '#5ee6ff');
      s.shots.forEach(function (o) {
        var u = o.t / o.dur, x = 180 + (o.x - 180) * u, y = gy - 30 + (o.y - gy + 30) * u;
        g.line([[180, gy - 30], [x, y]], 'rgba(94,230,255,.35)', 2); g.glow('#5ee6ff', 12); g.circle(x, y, 4, '#fff'); g.glow();
        g.line([[o.x - 7, o.y - 7], [o.x + 7, o.y + 7]], '#5ee6ff', 2); g.line([[o.x + 7, o.y - 7], [o.x - 7, o.y + 7]], '#5ee6ff', 2);
      });
      s.rocks.forEach(function (m) {
        var q = mpos(m), dx = m.x1 - m.x0, dy = m.y1 - m.y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
        var tl = c.createLinearGradient(q.x, q.y, q.x - ux * 80, q.y - uy * 80); tl.addColorStop(0, 'rgba(255,170,60,.9)'); tl.addColorStop(1, 'rgba(255,60,120,0)');
        g.poly([[q.x - uy * m.r, q.y + ux * m.r], [q.x + uy * m.r, q.y - ux * m.r], [q.x - ux * 80, q.y - uy * 80]], tl);
        g.glow('#ff9a3d', 16); g.circle(q.x, q.y, m.r + 2, '#ffb347'); g.glow(); g.circle(q.x, q.y, m.r - 1, m.big ? '#9c4a58' : '#8a5a4a'); g.circle(q.x - 2, q.y - 2, m.r * 0.3, '#5c342c'); g.circle(q.x + 3, q.y + 2, m.r * 0.2, '#5c342c');
      });
      s.booms.forEach(function (b) { g.glow('#5ee6ff', 24); g.circle(b.x, b.y, b.r, 'rgba(94,230,255,.3)', '#bff8ff', 3); g.glow(); g.circle(b.x, b.y, b.r * 0.55, 'rgba(255,255,255,.55)'); g.circle(b.x, b.y, b.r * 0.75, null, '#ff8fd0', 2); });
      if (g.t < 4) g.text(180, H * 0.55, 'Tap the sky!', 24, '#fff');
    },
    down: function (g, p) { fire(g, p.x, p.y); },
    bot: function (g, point) {
      var s = g.s; if (s.cool > 0 || (s.think = (s.think || 0) + 1) % 8) return;
      var list = s.rocks.filter(function (m) { return m.p > 0.25 && !(m.tried > g.t); }).sort(function (a, b) { return b.p - a.p; });
      if (!list.length) return;
      var m = list[0], x = 0, y = 0, lead = 0.4;
      for (var i = 0; i < 4; i++) { var q = mpos({ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, p: Math.min(1, m.p + lead / m.dur) }); x = q.x; y = q.y; lead = Math.hypot(x - 180, y - ground(g) + 30) / 850 + 0.2; }
      m.tried = g.t + 1.1;
      point('down', x, y); point('up', x, y);
    }
  });
})();
