/* Penalty King: swipe from the ball to shoot past a big-gloved otter-bot keeper. */
(function () {
  var TAU = Math.PI * 2, GOAL = 16, FLY = 0.62;
  function dims(g) { var line = Math.round(g.H * 0.46); return { line: line, l: 34, r: 326, top: line - 130, spot: g.H - 130 }; }
  function newKick(g) { var s = g.s; s.state = 'aim'; s.clock = 6; s.ball = null; s.kx = 180; s.dive = null; s.star = s.kicks % 3 === 2 ? { x: g.pick([66, 294]), y: dims(g).top + g.pick([30, 80]) } : null; }
  function shoot(g, dx, dy) {
    var s = g.s, d = dims(g); if (s.state !== 'aim' || dy > -40) return;
    var tx = 180 + dx / -dy * (d.spot - d.line) * 0.85, len = Math.hypot(dx, dy), h = (len - 60) * 0.75;
    s.ball = { t: 0, tx: tx, ty: d.line - Math.max(10, h) };
    /* keeper reads the shot only some of the time, more often as your tally grows */
    var read = g.rnd() < 0.08 + Math.min(1, g.score / GOAL) * 0.16, wrong = [80, 180, 280].filter(function (x) { return Math.abs(x - tx) > 80; });
    var guess = read ? tx + g.rnd(-22, 22) : g.pick(wrong) + g.rnd(-12, 12);
    s.dive = { x0: s.kx, x: g.clamp(guess, 70, 290), y: g.rnd(0, 1) };
    s.state = 'fly'; s.kicks++; g.sfx('shoot');
  }
  function result(g) {
    var s = g.s, d = dims(g), b = s.ball, post = Math.abs(b.tx - d.l) < 9 || Math.abs(b.tx - d.r) < 9 || Math.abs(b.ty - d.top) < 9 && b.tx > d.l && b.tx < d.r;
    var saved = Math.abs(b.tx - s.kx) < 40 && b.ty > d.line - 92;
    s.state = 'done'; s.wait = 2.2;
    if (post) { b.vx = b.tx < 180 ? 70 : -70; b.vy = 80; g.shake(8); g.sfx(160); g.msg('Off the post!', 1); g.hurt(); }
    else if (b.tx < d.l || b.tx > d.r || b.ty < d.top) { b.vx = (b.tx - 180) * 0.6; b.vy = -60; g.msg(b.ty < d.top ? 'Over the bar! Swipe shorter' : 'Wide!', 1.1); g.hurt(); }
    else if (saved) { b.vx = (b.tx - s.kx) * 5; b.vy = 140; g.shake(5); g.msg('Saved!', 1); g.hurt(b.tx, b.ty); }
    else {
      b.vx = 0; b.vy = 70; b.in = true; var n = 1;
      if (s.star && Math.hypot(b.tx - s.star.x, b.ty - s.star.y) < 34) { n = 3; s.star = null; }
      g.add(n, b.tx, b.ty - 20, '#ffe14d'); g.msg(n > 1 ? 'STAR SHOT! +3' : g.pick(['GOAL!', 'What a strike!', 'Top class!']), 1); g.sfx('good'); g.burst(b.tx, b.ty, '#fff', 20); g.burst(b.tx, b.ty, '#ffd34d', 14); s.cheer = 1.6; g.shake(4);
      if (g.score >= GOAL) g.win('Crowned Penalty King!');
    }
  }
  function ball(g, x, y, r, a) {
    var c = g.ctx; g.circle(x, y, r, '#fff', '#22263a', 2); c.save(); c.translate(x, y); c.rotate(a);
    var p = []; for (var i = 0; i < 5; i++) p.push([Math.cos(i * TAU / 5) * r * 0.42, Math.sin(i * TAU / 5) * r * 0.42]); g.poly(p, '#22263a');
    for (i = 0; i < 5; i++) { g.line([p[i], [p[i][0] * 2.3, p[i][1] * 2.3]], '#22263a', 2); g.circle(Math.cos(i * TAU / 5 + 0.63) * r * 0.82, Math.sin(i * TAU / 5 + 0.63) * r * 0.82, r * 0.14, '#22263a'); }
    c.restore();
  }
  function keeper(g, x, y, lean, t, happy) {
    var c = g.ctx; c.save(); c.translate(x, y); c.rotate(lean);
    g.line([[-12, -26], [-18, -2]], '#22263a', 11); g.line([[12, -26], [18, -2]], '#22263a', 11); g.rect(-27, -6, 17, 9, 4, '#ffd34d'); g.rect(10, -6, 17, 9, 4, '#ffd34d');
    var up = Math.abs(lean) > 0.2 ? -86 : -46 + Math.sin(t * 6) * 4;
    [-1, 1].forEach(function (d) { g.line([[d * 18, -54], [d * 38, up]], '#8f5a38', 10); g.circle(d * 40, up - 2, 12, '#3df08a', '#10613a', 3); });
    g.rect(-22, -66, 44, 44, 13, '#a43ee0', '#4a1470', 2.5); g.text(0, -44, '1', 22, '#fff');
    g.circle(-16, -90, 7, '#8f5a38'); g.circle(16, -90, 7, '#8f5a38'); g.circle(0, -80, 19, '#8f5a38', '#4d2c16', 2.5); g.circle(0, -73, 11, '#e8c49a');
    g.circle(-7, -84, 3.5, '#111'); g.circle(7, -84, 3.5, '#111'); g.circle(0, -76, 3.5, '#111');
    c.beginPath(); c.arc(0, happy ? -72 : -66, 5, happy ? 0.2 : Math.PI + 0.3, happy ? Math.PI - 0.2 : TAU - 0.3); c.strokeStyle = '#4d2c16'; c.lineWidth = 2; c.stroke();
    c.restore();
  }
  Arcade.game({
    id: 'penalty-king', title: 'Penalty King', accent: '#3df08a', label: 'Goals', goal: GOAL, lives: 5, cap: 170,
    how: 'Swipe from the ball to shoot. Aim where the keeper isn’t.',
    init: function (g) { g.s = { kicks: 0, cheer: 0, aim: null }; newKick(g); },
    update: function (g, dt) {
      var s = g.s, d = dims(g); s.cheer -= dt;
      if (s.state === 'aim') {
        s.kx = 180 + Math.sin(g.t * (1.5 + Math.min(1.1, g.score * 0.09))) * (60 + Math.min(40, g.score * 4));
        if ((s.clock -= dt) <= 0) { s.state = 'done'; s.wait = 1; g.msg('Too slow! Shoot sooner', 1); g.hurt(); }
      } else if (s.state === 'fly') {
        s.ball.t += dt; var p = Math.min(1, s.ball.t / FLY), q = g.clamp((p - 0.15) / 0.7, 0, 1);
        s.kx = s.dive.x0 + (s.dive.x - s.dive.x0) * q;
        if (p >= 1) result(g);
      } else {
        var b = s.ball; if (b) { b.vy += (b.in ? 260 : 420) * dt; b.tx += b.vx * dt; b.ty += b.vy * dt; if (b.in && b.ty > d.line - 10) { b.ty = d.line - 10; b.vy = 0; } }
        if ((s.wait -= dt) <= 0) newKick(g);
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, d = dims(g), i, k;
      c.fillStyle = g.grad(0, d.line, '#0b1540', '#2b3f8f'); c.fillRect(0, 0, 360, d.line);
      [30, 330].forEach(function (x) { g.line([[x, d.top - 20], [x, 96]], '#8b93b8', 4); g.glow('#fff', 24); for (var n = 0; n < 6; n++) g.circle(x - 14 + (n % 3) * 14, 84 + Math.floor(n / 3) * 11, 5, '#fffbe0'); g.glow(); });
      var st = d.line - 100;
      for (k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#1b2458' : '#232e6b'; c.fillRect(0, st + k * 15 - 20, 360, 15); for (i = 0; i < 26; i++) { var x = i * 14 + (k % 2) * 7, y = st + k * 15 - 13 - (s.cheer > 0 ? Math.abs(Math.sin(g.t * 13 + i * 2 + k)) * 6 : 0); g.circle(x, y, 4.5, ['#ff5d6c', '#ffd34d', '#fff', '#38e8ff', '#3df08a'][(i * 7 + k * 3) % 5]); } }
      g.rect(0, d.line - 30, 360, 22, 0, '#e8395a'); for (i = 0; i < 3; i++) g.text(60 + i * 120, d.line - 19, ['★ GO GO ★', 'HiP CUP', '★ GOAL ★'][i], 13, '#fff');
      c.fillStyle = '#2f9e47'; c.fillRect(0, d.line - 8, 360, H - d.line + 8);
      for (i = 0; i < 9; i++) if (i % 2) { var y0 = d.line - 8 + i * i * 5, y1 = d.line - 8 + (i + 1) * (i + 1) * 5; c.fillStyle = '#38ad50'; c.fillRect(0, y0, 360, y1 - y0); }
      g.line([[0, d.line], [360, d.line]], '#fff', 4); g.line([[58, d.line], [20, d.line + 90], [340, d.line + 90], [302, d.line]], 'rgba(255,255,255,.8)', 3); g.circle(180, d.spot + 18, 6, '#fff');
      g.rect(d.l, d.top, d.r - d.l, d.line - d.top, 0, 'rgba(10,20,60,.35)');
      for (i = d.l + 16; i < d.r; i += 16) g.line([[i, d.top], [i, d.line - 4]], 'rgba(255,255,255,.28)', 1); for (i = d.top + 16; i < d.line; i += 16) g.line([[d.l, i], [d.r, i]], 'rgba(255,255,255,.28)', 1);
      g.line([[d.l, d.line], [d.l, d.top], [d.r, d.top], [d.r, d.line]], '#fff', 8);
      if (s.star) { var pts = []; for (i = 0; i < 10; i++) { var a = i * TAU / 10 - Math.PI / 2, rr = i % 2 ? 9 : 20 + Math.sin(g.t * 6) * 2; pts.push([s.star.x + Math.cos(a) * rr, s.star.y + Math.sin(a) * rr]); } g.glow('#ffe14d', 14); g.poly(pts, '#ffe14d', '#b8860b', 2); g.glow(); g.text(s.star.x, s.star.y + 1, '3', 13, '#7a4a00'); }
      var lean = s.state !== 'aim' && s.dive ? g.clamp((s.dive.x - s.dive.x0) / 110, -1, 1) * 0.9 * Math.min(1, s.ball ? s.ball.t / FLY : 0) : 0;
      var b = s.ball, inNet = b && s.state === 'done' && b.in;
      if (inNet) ball(g, b.tx, b.ty, 15, g.t * 3);
      keeper(g, s.kx, d.line - (Math.abs(lean) > 0.2 ? 18 : 0), lean, g.t, s.state === 'done' && b && !b.in);
      if (b && !inNet) {
        if (s.state === 'fly') { var p = Math.min(1, b.t / FLY), px = 180 + (b.tx - 180) * p, py = d.spot + (b.ty - d.spot) * p - Math.sin(p * Math.PI) * 30; ball(g, px, py, 28 - 13 * p, p * 12); }
        else ball(g, b.tx, b.ty, 15, g.t * 6);
      }
      if (s.state === 'aim') {
        c.save(); c.translate(180, d.spot + 24); c.scale(1, 0.3); g.circle(0, 0, 30, 'rgba(0,0,0,.3)'); c.restore();
        ball(g, 180, d.spot, 28, 0);
        g.rect(100, H - 66, 160, 10, 5, 'rgba(0,0,0,.4)'); g.rect(100, H - 66, 160 * Math.max(0, s.clock / 6), 10, 5, s.clock < 2 ? '#ff5d6c' : '#ffe14d');
        g.text(180, H - 42, s.kicks ? 'Shot clock' : 'SWIPE the ball at the goal', s.kicks ? 13 : 18, '#fff');
        if (s.aim && s.aim.dy < -20) { var tx = 180 + s.aim.dx / -s.aim.dy * (d.spot - d.line) * 0.85, ty = d.line - Math.max(10, (Math.hypot(s.aim.dx, s.aim.dy) - 60) * 0.75); c.setLineDash([4, 10]); g.line([[180, d.spot], [180 + (tx - 180) * 0.55, d.spot + (ty - d.spot) * 0.55]], '#fff', 4); c.setLineDash([]); if (ty < d.top) g.text(180, d.spot - 50, 'Too high!', 16, '#ff9aa6'); }
      }
    },
    down: function (g) { g.s.aim = { dx: 0, dy: 0 }; },
    move: function (g, p) { if (g.s.aim) g.s.aim = { dx: p.dx, dy: p.dy }; },
    up: function (g, p) { g.s.aim = null; shoot(g, p.dx, p.dy); },
    bot: function (g, point) {
      var s = g.s, d = dims(g); if (s.state !== 'aim') { s.botT = 0; return; }
      if ((s.botT = (s.botT || 0) + 1) < 40) return; s.botT = 0;
      var tx = s.star ? s.star.x : s.kx > 180 ? 68 : 292, ty = s.star ? s.star.y : d.line - 70, len = (d.line - ty) / 0.75 + 60;
      var ang = Math.atan2(tx - 180, (d.spot - d.line) * 0.85), x = 180 + Math.sin(ang) * len, y = d.spot - Math.cos(ang) * len;
      point('down', 180, d.spot); point('move', (180 + x) / 2, (d.spot + y) / 2); point('up', x, y);
    }
  });
})();
