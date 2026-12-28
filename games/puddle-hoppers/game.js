/* Puddle Hoppers: tap to hop when a lily pad floats in front of the little frog. */
(function () {
  var GAP = 112, TAU = Math.PI * 2, REACH = 50, SPAN = 230;
  function baseY(g) { return g.H - 150; }
  function row(g, n) {
    if (!g.s.rows[n]) g.s.rows[n] = { off: g.rnd(0, SPAN), v: (n % 2 ? 1 : -1) * g.rnd(58, 82 + Math.min(20, n)), fly: n % 4 === 2 ? 1 : 0, hue: g.pick(['#ff8fc7', '#ffe36b', '#ffffff', '#c9a2ff']) };
    return g.s.rows[n];
  }
  function padXs(r) { var out = [], x = (r.off % SPAN + SPAN) % SPAN - SPAN; for (; x < 360 + 60; x += SPAN) out.push(x); return out; }
  function pad(g, x, y, flower, squash) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(1 + squash * 0.12, 0.58 - squash * 0.05);
    g.circle(0, 12, 47, 'rgba(6,50,70,.35)');
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 46, -1.25, -1.9 + TAU); c.closePath(); c.fillStyle = '#2f9e54'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8fe07a'; c.stroke();
    for (var i = 0; i < 7; i++) g.line([[0, 0], [Math.cos(i * 0.8 + 0.2) * 36, Math.sin(i * 0.8 + 0.2) * 36]], '#57bd66', 3);
    c.restore();
    if (flower) { for (var k = 0; k < 6; k++) g.circle(x - 30 + Math.cos(k) * 7, y - 10 + Math.sin(k) * 5, 6, flower); g.circle(x - 30, y - 10, 4.5, '#ffb52e'); }
  }
  function frog(g, x, y, s, air, happy) {
    var c = g.ctx; c.save(); c.translate(x, y); c.scale(s, s);
    var leg = air ? 16 : 0;
    [-1, 1].forEach(function (d) {
      g.line([[d * 14, 6], [d * 30, 12 + leg * 0.4], [d * 18, 22 + leg]], '#4cbf3a', 10);
      g.circle(d * 18, 23 + leg, 6, '#86e05a');
    });
    g.circle(0, 0, 23, '#66d444', '#2c8a2c', 3); g.circle(0, 7, 14, '#d8f79a');
    [-1, 1].forEach(function (d) {
      g.circle(d * 13, -19, 11, '#66d444', '#2c8a2c', 3); g.circle(d * 13, -19, 7.5, '#fff'); g.circle(d * 12, -20, 4, '#14233a'); g.circle(d * 10.5, -21.5, 1.5, '#fff');
      g.circle(d * 15, -3, 4, 'rgba(255,120,140,.75)');
    });
    c.beginPath(); c.arc(0, -6, 8, 0.2, Math.PI - 0.2); c.strokeStyle = '#14521f'; c.lineWidth = 2.5; c.stroke();
    if (happy) g.circle(0, 1, 3, '#e0446a');
    c.restore();
  }
  function dragonfly(g, x, y, t) {
    var w = Math.sin(t * 40) * 3;
    g.circle(x - 8, y - 5 + w, 6, 'rgba(255,255,255,.75)'); g.circle(x + 8, y - 5 - w, 6, 'rgba(255,255,255,.75)');
    g.circle(x, y, 5, '#5b3fd1'); g.circle(x, y + 7, 3.5, '#7b5cff'); g.circle(x, y - 5, 4, '#32266b');
  }
  function tap(g) {
    var s = g.s; if (s.jump || s.wait > 0) return;
    var n = s.n + 1, r = row(g, n), hit = null;
    padXs(r).forEach(function (x) { if (Math.abs(x - s.x) < REACH) hit = x; });
    s.jump = { t: 0, ok: hit !== null, to: hit !== null ? hit : s.x, from: s.x }; g.sfx('jump');
  }
  Arcade.game({
    id: 'puddle-hoppers', title: 'Puddle Hoppers', accent: '#8cff6b', label: 'Points', goal: 44, lives: 5, time: 130,
    how: 'Tap to hop when a lily pad floats in front of your frog.',
    init: function (g) { g.s = { n: 0, x: 180, rows: {}, jump: null, wait: 0, cam: 0, splash: null, happy: 0 }; },
    update: function (g, dt) {
      var s = g.s, i;
      for (i = s.n + 1; i < s.n + 8; i++) { var r = row(g, i); r.off += r.v * dt; }
      s.cam += (s.n - s.cam) * Math.min(1, dt * 6); s.happy -= dt;
      if (s.wait > 0) s.wait -= dt;
      if (s.splash && (s.splash.t += dt) > 0.8) s.splash = null;
      var j = s.jump; if (!j) return;
      j.t += dt / 0.36;
      if (j.ok) { var rr = row(g, s.n + 1); j.to += rr.v * dt; }
      if (j.t >= 1) {
        s.jump = null;
        var y = baseY(g) - (s.n + 1 - s.cam) * GAP;
        if (j.ok) {
          s.n += 1; s.x = g.clamp(j.to, 46, 314); var here = row(g, s.n); here.parked = j.to; s.happy = 0.6;
          g.add(1, s.x, y - 30, '#fff'); g.sfx(420 + (s.n % 8) * 60); g.burst(s.x, y + 6, '#bff4ff', 6);
          if (here.fly) { here.fly = 0; g.add(2, s.x + 30, y - 40, '#ffe36b'); g.sfx('coin'); }
          if (s.n % 10 === 0) g.msg('Great hopping!', 1);
          if (g.score >= 44) g.win('You reached the frog party!');
        } else {
          s.splash = { x: s.x, t: 0 }; s.wait = 0.8; g.burst(s.x, y + 10, '#aee9ff', 18); g.hurt(); g.msg('Splash!', 0.8);
        }
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, t = g.t, i, base = baseY(g), scroll = s.cam * GAP;
      c.fillStyle = g.grad(0, H, '#1f7fb0', '#35b9c4'); c.fillRect(0, 0, 360, H);
      for (i = 0; i < 26; i++) {
        var wx = (i * 137) % 360, wy = ((i * 89 + scroll * 0.6) % (H + 40)) - 20, w = 14 + (i % 4) * 7 + Math.sin(t * 2 + i) * 4;
        g.line([[wx - w, wy], [wx, wy - 3], [wx + w, wy]], 'rgba(220,250,255,.28)', 2.5);
      }
      for (i = 0; i < 5; i++) { var fx = (i * 97 + t * 14 * (i % 2 ? 1 : -1) + 3600) % 420 - 30, fy = (i * 173 + scroll * 0.35) % H; g.circle(fx, fy, 7, 'rgba(10,60,90,.35)'); g.poly([[fx - (i % 2 ? 6 : -6), fy], [fx - (i % 2 ? 17 : -17), fy - 6], [fx - (i % 2 ? 17 : -17), fy + 6]], 'rgba(10,60,90,.35)'); }
      for (i = -1; i < 8; i++) {
        var by = ((i * 130 + scroll) % 1040 + 1040) % 1040 - 80;
        [[6, 1], [354, -1]].forEach(function (side) {
          var x = side[0], d = side[1];
          g.circle(x - d * 14, by, 34, '#2b8a4b'); g.circle(x, by + 40, 24, '#3fa85a');
          for (var k = 0; k < 3; k++) { var tx = x + d * (8 + k * 8), sway = Math.sin(t * 1.5 + k + i) * 3; g.line([[x + d * k * 4, by + 30], [tx + sway, by - 30 - k * 9]], '#66b84a', 3); g.rect(tx + sway - 4, by - 46 - k * 9, 8, 20, 4, '#8a5a2c'); }
        });
      }
      for (i = Math.min(s.n + 6, s.n + 6); i >= Math.max(1, s.n - 2); i--) {
        var r = row(g, i), y = base - (i - s.cam) * GAP;
        if (y < -40 || y > H + 40) continue;
        if (i <= s.n) pad(g, i === s.n ? s.x : g.clamp(r.parked, 46, 314), y + 10, r.hue, i === s.n && s.happy > 0.4 ? 1 : 0);
        else padXs(r).forEach(function (x, k) {
          var bob = Math.sin(t * 3 + i + k) * 2;
          pad(g, x, y + 10 + bob, k % 2 ? r.hue : null, 0);
          if (r.fly && k === 0) dragonfly(g, x + 4, y - 14 + Math.sin(t * 5) * 4, t);
        });
      }
      if (s.n - s.cam < 3) { var sy = base + 10 + s.cam * GAP; if (s.n === 0 || sy < H + 40) pad(g, s.n === 0 ? s.x : 180, sy, '#ffffff', 0); }
      var ny = base - (s.n + 1 - s.cam) * GAP;
      var ready = !s.jump && s.wait <= 0 && padXs(row(g, s.n + 1)).some(function (x) { return Math.abs(x - s.x) < REACH - 8; });
      c.setLineDash([8, 8]); g.circle(s.x, ny + 8, 34, ready ? 'rgba(255,255,160,.22)' : null, ready ? '#fff36b' : 'rgba(255,255,255,.55)', ready ? 5 : 3); c.setLineDash([]);
      var fy2 = base - (s.n - s.cam) * GAP, j = s.jump;
      if (j) { var p = Math.min(1, j.t); fy2 -= GAP * p; var arc = Math.sin(p * Math.PI) * 40; g.circle(j.from + (j.to - j.from) * p, fy2 + 14, 16 - arc * 0.15, 'rgba(0,40,60,.25)'); frog(g, j.from + (j.to - j.from) * p, fy2 - arc - 4, 1.05 + arc / 160, true, true); }
      else if (s.wait > 0) { var sp = s.splash; if (sp) for (i = 1; i < 4; i++) { c.globalAlpha = Math.max(0, 1 - sp.t / 0.8); g.circle(sp.x, ny + 10, sp.t * 50 * i, null, '#e9fbff', 3); c.globalAlpha = 1; } }
      else frog(g, s.x, fy2 - 6 + Math.sin(t * 3) * 1.5, 1.05, false, s.happy > 0);
      if (ready && s.n < 3) { g.text(180, fy2 + 62, 'TAP!', 30, '#fff36b'); }
      else if (s.n < 1) g.text(180, fy2 + 62, 'Wait for a pad…', 18, '#fff');
    },
    down: function (g) { tap(g); },
    bot: function (g, point) {
      var s = g.s; if (s.jump || s.wait > 0) return;
      if (padXs(row(g, s.n + 1)).some(function (x) { return Math.abs(x - s.x) < 18; })) { if ((s.botT = (s.botT || 0) + 1) > 6) { s.botT = 0; point('down', 180, 500); point('up', 180, 500); } }
      else s.botT = 5;
    }
  });
})();
