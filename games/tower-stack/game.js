/* Sky Stacker: the crane swings a floor; one tap drops it. Overhang is sliced off. Reach 35 floors. */
(function () {
  var FH = 30, GOAL = 35, START = 150;
  var PAL = ['#ff6b6b', '#ff9f43', '#feca57', '#1dd1a1', '#48dbfb', '#5f7cff', '#c56cf0'];
  function mix(a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); function ch(s) { return Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t); } return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')'; }
  var SKY = [['#ff9a76', '#ffe0ac'], ['#7b5ea7', '#ff9a8b'], ['#2b3a82', '#8a6fc0'], ['#070b24', '#263066']];
  function block(g, x, y, w, col, n) {
    g.rect(x - w / 2, y, w, FH, 3, col);
    g.rect(x - w / 2, y, w, 5, 2, 'rgba(255,255,255,.45)'); g.rect(x - w / 2, y + FH - 5, w, 5, 0, 'rgba(0,0,0,.25)'); g.rect(x + w / 2 - 6, y, 6, FH, 2, 'rgba(0,0,0,.18)');
    var cnt = Math.floor((w - 8) / 18), x0 = x - (cnt * 18 - 8) / 2;
    for (var i = 0; i < cnt; i++) g.rect(x0 + i * 18, y + 9, 10, 13, 2, (i * 7 + n * 3) % 5 < 2 ? '#fff3a8' : '#24305e');
  }
  function fresh(g) { var s = g.s; var side = s.stack.length % 2 ? 1 : -1; s.cur = { x: 180 - side * 135, dir: side, wait: 0 }; }
  Arcade.game({
    id: 'tower-stack', title: 'Sky Stacker', accent: '#feca57', label: 'Floors', goal: GOAL, lives: 3,
    how: 'Tap to drop each floor. Line them up: perfect drops grow the tower back.',
    init: function (g) {
      var s = g.s = { stack: [{ x: 180, w: START }], cam: 0, streak: 0, cur: null, fall: [], flash: 0 };
      s.stars = []; for (var i = 0; i < 60; i++) s.stars.push([g.rnd(0, 360), g.rnd(0, g.H), g.rnd(.6, 1.8)]);
      s.town = []; for (i = 0; i < 12; i++) s.town.push([i * 32 - 8, g.rnd(60, 190), g.rnd(26, 40)]);
      fresh(g);
    },
    update: function (g, dt) {
      var s = g.s, n = s.stack.length - 1, top = s.stack[n], c = s.cur, v = 135 + Math.min(n, GOAL) * 3.2;
      s.flash = Math.max(0, s.flash - dt);
      s.fall = s.fall.filter(function (f) { f.vy += 700 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.a += f.va * dt; return f.y - s.cam < g.H + 80; });
      s.cam += (Math.min(0, g.H * .52 - (g.H - 90 - n * FH)) - s.cam) * Math.min(1, dt * 6);
      c.x += c.dir * v * dt; c.wait += dt;
      var lim = 180 - top.w / 2 - 4;
      if (c.x > 180 + lim) { c.x = 180 + lim; c.dir = -1; }
      if (c.x < 180 - lim) { c.x = 180 - lim; c.dir = 1; }
      if (c.wait > 7) { g.msg('Too slow!', 1); g.hurt(c.x, 140); fresh(g); }
    },
    down: function (g) {
      var s = g.s, n = s.stack.length - 1, top = s.stack[n], c = s.cur, y = g.H - 90 - (n + 1) * FH, sy = y + s.cam;
      if (c.wait < .18) return;
      var off = c.x - top.x, over = top.w - Math.abs(off), col = PAL[(n + 1) % PAL.length];
      if (over < 8) {
        s.fall.push({ x: c.x, y: y, w: top.w, col: col, n: n, vx: c.dir * 60, vy: 0, a: 0, va: c.dir * 3 }); s.streak = 0; g.msg('Missed!', .8); g.hurt(c.x, sy); fresh(g); return;
      }
      if (Math.abs(off) <= 7) {
        s.streak++; var w = s.streak >= 2 ? Math.min(START, top.w + 12) : top.w;
        s.stack.push({ x: top.x, w: w }); s.flash = .35; g.sfx(440 * Math.pow(2, Math.min(s.streak, 12) / 12)); g.shake(3);
        g.pop(top.x, sy - 8, s.streak >= 2 ? 'Perfect x' + s.streak : 'Perfect!', '#fff3a8'); g.burst(top.x - w / 2, sy + FH, '#fff3a8', 8); g.burst(top.x + w / 2, sy + FH, '#fff3a8', 8);
      } else {
        s.streak = 0; var sign = off > 0 ? 1 : -1, cut = Math.abs(off), nx = top.x + off / 2;
        s.stack.push({ x: nx, w: over });
        s.fall.push({ x: nx + sign * (over + cut) / 2, y: y, w: cut, col: col, n: n, vx: sign * 70, vy: 0, a: 0, va: sign * 4 });
        g.sfx('tap'); g.shake(4); g.burst(nx + sign * over / 2, sy + FH / 2, col, 10);
      }
      g.add(1);
      if (g.score >= GOAL) g.win('The tower touches the stars!');
      fresh(g);
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, n = s.stack.length - 1, i, p = Math.min(2.999, n / 11), k = Math.floor(p), f = p - k;
      c.fillStyle = g.grad(0, H, mix(SKY[k][0], SKY[k + 1][0], f), mix(SKY[k][1], SKY[k + 1][1], f)); c.fillRect(0, 0, 360, H);
      var dark = g.clamp((n - 12) / 14, 0, 1);
      s.stars.forEach(function (q) { c.globalAlpha = dark; g.circle(q[0], (q[1] - s.cam * .08) % H, q[2], '#fff'); }); c.globalAlpha = 1;
      if (dark > 0) { c.globalAlpha = dark; g.circle(300, 150, 24, '#f4f0d8'); g.circle(292, 143, 5, '#d8d2b4'); g.circle(308, 158, 3.5, '#d8d2b4'); c.globalAlpha = 1; }
      /* clouds */
      for (i = 0; i < 6; i++) { var cy = H - 330 - i * 190 - s.cam * .55, cx = ((i * 137 + g.t * (8 + i % 3 * 5)) % 460) - 50; if (cy > -40 && cy < H + 40) { c.globalAlpha = .5; g.circle(cx, cy, 17, '#fff'); g.circle(cx + 22, cy - 9, 22, '#fff'); g.circle(cx + 46, cy, 16, '#fff'); g.rect(cx, cy, 46, 16, 8, '#fff'); c.globalAlpha = 1; } }
      var ground = H - 60 + s.cam * .5;
      s.town.forEach(function (b, j) { g.rect(b[0], ground - b[1] * 1.15, b[2], b[1] * 1.15 + 200, 3, 'rgba(70,45,110,.55)'); for (var r = 0; r < b[1] / 28; r++) g.rect(b[0] + 7 + (r + j) % 2 * 9, ground - b[1] * 1.15 + 10 + r * 26, 6, 9, 1, 'rgba(255,230,140,.6)'); });
      c.save(); c.translate(0, s.cam);
      var base = H - 90;
      c.fillStyle = '#3d2c5c'; c.fillRect(0, base + FH, 360, 400); c.fillStyle = '#57407a'; c.fillRect(0, base + FH, 360, 8);
      [40, 320].forEach(function (tx) { g.rect(tx - 3, base + 8, 6, 24, 2, '#5a3b2e'); g.circle(tx, base + 2, 17, '#3f9e6a'); });
      for (i = 0; i <= n; i++) { var y = base - i * FH; if (y + s.cam < H + 40) block(g, s.stack[i].x, y, s.stack[i].w, i ? PAL[i % PAL.length] : '#8d86a8', i); }
      if (s.flash > 0) { var top = s.stack[n], e = (.35 - s.flash) * 60; g.rect(top.x - top.w / 2 - e, base - n * FH - e, top.w + e * 2, FH + e * 2, 6, null, 'rgba(255,255,255,' + s.flash * 2.5 + ')', 3); }
      var goalY = base - GOAL * FH; g.line([[0, goalY], [360, goalY]], '#fff3a8', 3); g.text(52, goalY - 12, 'GOAL', 16, '#fff3a8');
      s.fall.forEach(function (o) { c.save(); c.translate(o.x, o.y + FH / 2); c.rotate(o.a); block(g, 0, -FH / 2, o.w, o.col, o.n); c.restore(); });
      /* the swinging floor on its crane */
      var w = s.stack[n].w, cy2 = base - (n + 1) * FH - 3, hy = cy2 - 54;
      g.line([[s.cur.x, hy], [s.cur.x, -s.cam + 70]], '#2b2f4a', 3);
      g.line([[s.cur.x - w / 2 + 6, cy2], [s.cur.x, hy], [s.cur.x + w / 2 - 6, cy2]], '#2b2f4a', 2);
      g.circle(s.cur.x, hy, 7, '#feca57', '#2b2f4a', 3);
      block(g, s.cur.x, cy2, w, PAL[(n + 1) % PAL.length], n + 1);
      g.line([[s.stack[n].x, cy2 + FH + 3], [s.stack[n].x, cy2 + FH + 9]], 'rgba(255,255,255,.7)', 2);
      c.restore();
      g.rect(0, 66, 360, 10, 0, '#e8a93a'); for (i = 0; i < 360; i += 24) g.line([[i, 66], [i + 12, 76], [i + 24, 66]], '#8a5a14', 2);
      g.rect(s.cur.x - 16, 72, 32, 14, 4, '#feca57', '#8a5a14', 2);
    },
    bot: function (g, point) {
      var s = g.s, c = s.cur, top = s.stack[s.stack.length - 1];
      s.botT = (s.botT || 0) + 1 / 30; if (s.botT < 1) return;
      if (Math.abs(c.x - top.x) < 6 || (s.botT > 4 && Math.abs(c.x - top.x) < 14)) { s.botT = 0; point('down', 180, 400); point('up', 180, 400); }
    }
  });
})();
