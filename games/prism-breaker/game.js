/* Prism Breaker: bat and ball against a living crystal wall that shifts, takes several hits and drops red shards. */
(function () {
  var TAU = Math.PI * 2, COLS = 8, BW = 40, BH = 20, LEFT = 20, GOAL = 800;
  var HUES = ['#ff4f81', '#ff9a3c', '#ffe14d', '#6bff9c', '#38e8ff', '#7d8bff', '#c96bff'];
  var MAP = ['...22...', '..1111..', '.211112.', '11122111', '1.1111.1', '33....33', '11111111'];
  function batY(g) { return g.H - 96; }
  function bricks() {
    var out = [];
    MAP.forEach(function (row, r) { for (var c = 0; c < COLS; c++) if (row[c] !== '.') { var hp = +row[c]; out.push({ c: c, r: r, hp: hp, max: hp, hit: 0 }); } });
    return out;
  }
  function bx(g, b) { var sway = b.r === 6 || b.r === 5 ? Math.sin(g.t * 1.1) * (b.r === 6 ? 18 : -14) : 0; return LEFT + b.c * BW + sway; }
  function by(b) { return 112 + b.r * (BH + 4); }
  function newBall(g) { g.s.balls = [{ x: g.s.x, y: batY(g) - 9, vx: 0, vy: 0, trail: [] }]; g.s.serve = 1.2; }
  function launch(g) { var s = g.s, a = g.rnd(-0.45, 0.45); s.balls.forEach(function (o) { o.vx = Math.sin(a) * s.speed; o.vy = -Math.cos(a) * s.speed; }); s.serve = 0; g.sfx('jump'); }
  Arcade.game({
    id: 'prism-breaker', title: 'Prism Breaker', accent: '#c96bff', label: 'Light', goal: GOAL, lives: 3, cap: 165,
    how: 'Drag to move the bat. Keep the ball alive and dodge the red shards.',
    init: function (g) { g.s = { x: 180, speed: 340, bricks: bricks(), drops: [], wide: 0, small: 0, combo: 0, serve: 0, balls: [], broke: 0, rage: 3, wave: 0 }; newBall(g); },
    update: function (g, dt) {
      var s = g.s, y = batY(g), half = (s.wide > 0 ? 50 : s.small > 0 ? 24 : 35);
      s.wide -= dt; s.small -= dt; s.speed = Math.min(455, s.speed + 2.2 * dt);
      s.bricks.forEach(function (b) { b.hit -= dt; });
      if (s.serve > 0) { s.serve -= dt; s.balls[0].x = s.x; s.balls[0].y = y - 9; if (s.serve <= 0) launch(g); }
      else {
        if ((s.rage -= dt) <= 0 && s.bricks.length) { var src = g.pick(s.bricks); s.drops.push({ x: bx(g, src) + BW / 2, y: by(src) + BH, v: 135, kind: 'shard', warn: 0.6 }); s.rage = g.rnd(2.2, 3.6); }
        s.balls.forEach(function (o) {
          var steps = 4, h = dt / steps;
          o.trail.push([o.x, o.y]); if (o.trail.length > 8) o.trail.shift();
          for (var k = 0; k < steps; k++) {
            o.x += o.vx * h; o.y += o.vy * h;
            if (o.x < 14) { o.x = 14; o.vx = Math.abs(o.vx); g.sfx(200); }
            if (o.x > 346) { o.x = 346; o.vx = -Math.abs(o.vx); g.sfx(200); }
            if (o.y < 76) { o.y = 76; o.vy = Math.abs(o.vy); g.sfx(220); }
            if (o.vy > 0 && o.y > y - 8 && o.y < y + 8 && Math.abs(o.x - s.x) < half + 7) {
              var a = g.clamp((o.x - s.x) / half, -1, 1) * 1.05; o.vx = Math.sin(a) * s.speed; o.vy = -Math.cos(a) * s.speed; o.y = y - 8; s.combo = 0; g.sfx(330); g.burst(o.x, y - 6, '#fff', 4);
            }
            for (var i = 0; i < s.bricks.length; i++) {
              var b = s.bricks[i], x0 = bx(g, b) + 1, y0 = by(b), x1 = x0 + BW - 2, y1 = y0 + BH;
              var nx = g.clamp(o.x, x0, x1), ny = g.clamp(o.y, y0, y1), dx = o.x - nx, dy = o.y - ny;
              if (dx * dx + dy * dy > 49) continue;
              if (Math.abs(dx) > Math.abs(dy)) { o.vx = Math.abs(o.vx) * (dx > 0 ? 1 : -1); o.x = nx + (dx > 0 ? 7.5 : -7.5); }
              else { o.vy = Math.abs(o.vy) * (dy > 0 ? 1 : -1) || -o.vy; o.y = ny + (dy > 0 ? 7.5 : -7.5); }
              b.hp--; b.hit = 0.12;
              var col = HUES[b.r];
              if (b.hp <= 0) {
                s.bricks.splice(i, 1); s.broke++; s.combo++;
                g.add(10 * b.max + Math.min(20, (s.combo - 1) * 5), x0 + BW / 2, y0, col); g.burst(x0 + BW / 2, y0 + 10, col, 12); g.shake(3); g.sfx(420 + Math.min(10, s.combo) * 60);
                if (s.broke % 7 === 0) s.drops.push({ x: x0 + BW / 2, y: y0, v: 110, kind: s.broke % 14 === 0 ? 'multi' : 'wide', warn: 0 });
              } else { g.sfx('tap'); g.burst(o.x, o.y, '#fff', 4); }
              break;
            }
          }
        });
        s.balls = s.balls.filter(function (o) { return o.y < g.H + 10; });
        if (!s.balls.length) { s.drops = []; s.wide = s.small = 0; s.combo = 0; g.hurt(s.x, y - 20); if (!g.over) newBall(g); }
      }
      s.drops.forEach(function (d) {
        if (d.warn > 0) { d.warn -= dt; return; }
        d.y += d.v * dt;
        if (d.y > y - 10 && d.y < y + 12 && Math.abs(d.x - s.x) < half + 8) {
          d.y = 9999;
          if (d.kind === 'shard') { s.small = 5; s.wide = 0; g.shake(9); g.sfx('hurt'); g.msg('Bat cracked!', 0.8); g.burst(d.x, y, '#ff3355', 14); }
          else if (d.kind === 'wide') { s.wide = 10; s.small = 0; g.sfx('coin'); g.msg('Wide bat', 0.8); }
          else { var o = s.balls[0]; if (o && !s.serve) { [-0.6, 0.6].forEach(function (a) { s.balls.push({ x: o.x, y: o.y, vx: Math.sin(a) * s.speed, vy: -Math.cos(a) * s.speed, trail: [] }); }); g.sfx('coin'); g.msg('Triple ball!', 0.8); } }
        }
      });
      s.drops = s.drops.filter(function (d) { return d.y < g.H; });
      if (!s.bricks.length && !g.over) { s.wave++; s.bricks = bricks(); s.speed = 360; s.drops = []; g.msg('The wall returns!', 1.5); newBall(g); }
      if (g.score >= GOAL) g.win('The prism is free!');
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, y = batY(g), half = (s.wide > 0 ? 50 : s.small > 0 ? 24 : 35), hz = H * 0.66;
      c.fillStyle = g.grad(0, hz, '#0b0526', '#3a0f58'); c.fillRect(0, 0, 360, hz);
      c.fillStyle = g.grad(hz, H, '#1a0836', '#07030f'); c.fillRect(0, hz, 360, H - hz);
      for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect((i * 101) % 360, (i * 67) % (hz - 80) + 60, 2, 2); }
      c.save(); c.beginPath(); c.rect(0, 0, 360, hz); c.clip(); g.circle(180, hz, 96, g.grad(hz - 96, hz, '#ffd34d', '#ff2e88'));
      c.fillStyle = '#3a0f58'; for (i = 0; i < 6; i++) c.fillRect(70, hz - 62 + i * 11, 220, 2 + i); c.restore();
      g.poly([[0, hz], [44, hz - 74], [96, hz - 20], [130, hz]], '#20093f', '#ff4fa0', 2); g.poly([[232, hz], [268, hz - 30], [316, hz - 86], [360, hz - 34], [360, hz]], '#20093f', '#38e8ff', 2);
      for (i = -7; i <= 7; i++) g.line([[180 + i * 16, hz], [180 + i * 90, H]], 'rgba(201,107,255,.35)', 1.5);
      for (i = 0; i < 9; i++) { var gy = hz + Math.pow((i + (g.t * 0.5) % 1) / 9, 2) * (H - hz); g.line([[0, gy], [360, gy]], 'rgba(201,107,255,.35)', 1.5); }
      g.glow('#38e8ff', 12); g.line([[5, H], [5, 70], [355, 70], [355, H]], '#38e8ff', 4); g.glow();
      s.bricks.forEach(function (b) {
        var x = bx(g, b) + 1.5, yy = by(b), col = HUES[b.r];
        g.rect(x, yy, BW - 3, BH, 4, b.hit > 0 ? '#fff' : col);
        g.poly([[x + 3, yy + 3], [x + BW - 7, yy + 3], [x + BW - 14, yy + 8], [x + 8, yy + 8]], 'rgba(255,255,255,.55)');
        g.rect(x + 2, yy + BH - 5, BW - 7, 3, 1, 'rgba(0,0,0,.25)');
        if (b.max > 1) { g.rect(x + 1, yy + 1, BW - 5, BH - 2, 3, null, '#fff', 2); for (var k = 0; k < b.hp; k++) g.circle(x + (BW - 3) / 2 + (k - (b.hp - 1) / 2) * 8, yy + 12, 2.5, '#14062a'); }
      });
      s.drops.forEach(function (d) {
        if (d.kind === 'shard') {
          if (d.warn > 0) { if (Math.floor(d.warn * 12) % 2) g.circle(d.x, d.y, 12, null, '#ff3355', 3); return; }
          g.glow('#ff3355', 12); g.poly([[d.x, d.y + 14], [d.x - 8, d.y - 4], [d.x - 2, d.y - 12], [d.x + 8, d.y - 3]], '#ff3355', '#fff', 1.5); g.glow();
        } else { g.glow('#6bff9c', 12); g.rect(d.x - 17, d.y - 9, 34, 18, 9, '#0d3b2a', '#6bff9c', 2); g.glow(); g.text(d.x, d.y + 1, d.kind === 'wide' ? '↔' : '×3', 14, '#6bff9c'); }
      });
      s.balls.forEach(function (o) {
        o.trail.forEach(function (p, k) { c.globalAlpha = k / 20; g.circle(p[0], p[1], 3 + k / 2, HUES[k % 7]); }); c.globalAlpha = 1;
        g.glow('#fff', 14); g.circle(o.x, o.y, 7, '#fff'); g.glow();
      });
      var bcol = s.small > 0 ? '#ff3355' : s.wide > 0 ? '#6bff9c' : '#38e8ff';
      g.glow(bcol, 16); g.rect(s.x - half, y, half * 2, 13, 6, bcol); g.glow();
      g.rect(s.x - half + 9, y + 3, half * 2 - 18, 4, 2, '#fff'); g.circle(s.x - half + 4, y + 6.5, 4, '#ff4fa0'); g.circle(s.x + half - 4, y + 6.5, 4, '#ff4fa0');
      if (s.serve > 0) g.text(180, y - 70, g.score ? 'Get ready…' : 'Drag to move', 20, '#fff');
    },
    down: function (g, p) { g.s.x = g.clamp(p.x, 40, 320); },
    move: function (g, p) { g.s.x = g.clamp(p.x, 40, 320); },
    bot: function (g, point) {
      var s = g.s, y = batY(g), low = null, tmin = 1e9;
      s.balls.forEach(function (o) { var t = o.vy > 0 ? (y - o.y) / o.vy : 3 + o.y / 1000; if (t >= -0.02 && t < tmin) { tmin = t; low = o; } });
      if (!low) return;
      var x = low.x + low.vx * Math.min(tmin, 3); if (low.vy > 0) { x = ((x - 14) % 664 + 664) % 664; x = x > 332 ? 664 - x : x; x += 14; } else x = low.x;
      var target = s.bricks.length ? bx(g, s.bricks[Math.floor(g.t / 3) % s.bricks.length]) + 20 : 180;
      x -= g.clamp((target - x) / 200, -0.7, 0.7) * 28;
      s.drops.forEach(function (d) { if (d.kind === 'shard' && d.y > y - 110 && d.y < y && Math.abs(d.x - x) < 44 && tmin > 0.45) x += d.x < x ? 55 : -55; });
      var nx = s.x + g.clamp(x - s.x, -22, 22);
      point('down', nx, y + 40);
    }
  });
})();
