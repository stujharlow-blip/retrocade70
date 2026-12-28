/* Lightning Reflex: a 1990s reaction booth. Tap only when the gold bolt strikes. Sixteen strikes to beat the machine. */
(function () {
  var STRIKES = 16;
  var BOLT = [[14, -90], [-34, 8], [-6, 8], [-22, 90], [38, -20], [8, -20], [34, -90]];
  function limit(n) { return .6 - n * .011; }   /* seconds allowed: 600 ms down to about 435 ms */
  function wait(g) { var s = g.s; s.state = 'wait'; s.t = g.rnd(1.3, 3.4); s.kind = s.hits >= 3 && g.rnd() < Math.min(.5, .25 + s.hits * .02) && s.fakes < 2 ? g.pick(['rain', 'wind']) : 'bolt'; }
  function result(g, text, sub, color) { var s = g.s; s.state = 'result'; s.t = 1.25; s.text = text; s.sub = sub; s.color = color; }
  function arc(g, x0, y0, x1, y1, col, lw, seed) {
    var p = [[x0, y0]], i, n = 8;
    for (i = 1; i < n; i++) { var k = i / n, j = Math.sin(seed * 13 + i * 71.7) * 16; p.push([x0 + (x1 - x0) * k + j, y0 + (y1 - y0) * k + Math.cos(seed * 7 + i * 31.3) * 9]); }
    p.push([x1, y1]); g.line(p, col, lw);
  }
  Arcade.game({
    id: 'lightning-reflex', title: 'Lightning Reflex', accent: '#ffe23d', label: 'Points', lives: 3,
    how: 'Tap the instant the GOLD BOLT strikes. Ignore rain and wind.',
    init: function (g) { g.s = { hits: 0, total: 0, best: 0, fakes: 0, shown: 0 }; wait(g); g.s.t = 2.6; },
    update: function (g, dt) {
      var s = g.s; s.t -= dt;
      if (s.state === 'show') s.shown += dt;
      if (s.t > 0) return;
      if (s.state === 'wait') {
        s.state = 'show'; s.shown = 0; s.t = s.kind === 'bolt' ? limit(s.hits) : .8;
        if (s.kind === 'bolt') { g.sfx('shoot'); g.shake(8); } else g.sfx(s.kind === 'rain' ? 190 : 150);
      } else if (s.state === 'show') {
        if (s.kind === 'bolt') { result(g, 'TOO SLOW', 'over ' + Math.round(limit(s.hits) * 1000) + ' ms', '#ff7a7a'); g.hurt(180, g.H * .45); }
        else { s.fakes++; g.add(100); result(g, 'NICE HOLD', '+100', '#8dffb0'); g.sfx('good'); }
      } else {
        if (s.hits >= STRIKES) { g.win('Average ' + Math.round(s.total / s.hits) + ' ms · best ' + s.best + ' ms'); return; }
        wait(g);
      }
    },
    down: function (g) {
      var s = g.s, y = g.H * .43;
      if (s.state === 'wait') { if (g.t < .5) return; result(g, 'TOO SOON', 'wait for the gold bolt', '#ff7a7a'); g.hurt(180, y); }
      else if (s.state === 'show') {
        if (s.kind !== 'bolt') { result(g, 'FOOLED!', 'that was just ' + s.kind, '#ff7a7a'); g.hurt(180, y); return; }
        var ms = Math.max(1, Math.round(s.shown * 1000)), pts = 100 + Math.max(0, 600 - ms);
        s.hits++; s.fakes = 0; s.total += ms; if (!s.best || ms < s.best) s.best = ms;
        g.add(pts, 180, y - 120, '#ffe23d'); g.sfx('coin'); g.shake(6); g.burst(180, y, '#ffe23d', 30); g.burst(180, y, '#fff', 14);
        result(g, ms + ' ms', ms < 240 ? 'ELECTRIC!' : ms < 320 ? 'SHARP!' : 'GOT IT', '#ffe23d');
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, cy = g.H * .43, show = s.state === 'show', bolt = show && s.kind === 'bolt';
      c.fillStyle = g.grad(0, H, '#170a3a', '#07121f'); c.fillRect(0, 0, 360, H);
      /* 90s squiggle wallpaper and checker floor */
      for (i = 0; i < 26; i++) { var x = (i * 97) % 360, y = 70 + (i * 151) % (H - 200); if (i % 3 === 0) g.line([[x, y], [x + 7, y - 7], [x + 14, y], [x + 21, y - 7]], 'rgba(0,240,220,.28)', 3); else if (i % 3 === 1) g.poly([[x, y], [x + 11, y + 4], [x + 3, y + 13]], null, 'rgba(255,60,180,.3)', 2); else g.circle(x, y, 4, 'rgba(255,226,61,.25)'); }
      for (i = 0; i < 60; i++) { var col = i % 10, row = Math.floor(i / 10); if ((col + row) % 2) g.rect(col * 36, H - 120 + row * 20, 36, 20, 0, '#251650'); }
      /* booth */
      g.rect(30, cy - 160, 300, 320, 28, '#b01e74', '#ff5cc0', 4); g.rect(46, cy - 144, 268, 270, 18, '#0b0c2a', '#00e6d2', 4);
      for (i = 0; i < 12; i++) { var on = (Math.floor(g.t * 5) + i) % 3 === 0 || bolt; g.circle(52 + i * 23.3, cy + 143, 6, on ? '#ffe23d' : '#6b2a58'); }
      if (bolt) { c.fillStyle = 'rgba(255,230,80,.35)'; c.fillRect(48, cy - 142, 264, 266); }
      /* coils */
      [-1, 1].forEach(function (d) { var x = 180 + d * 104; g.rect(x - 13, cy + 30, 26, 90, 6, '#3b3f6e'); for (var k = 0; k < 6; k++) g.line([[x - 15, cy + 40 + k * 13], [x + 15, cy + 36 + k * 13]], '#e08a3c', 4); g.circle(x, cy + 18, 17, '#cfd6ff', '#7a86c9', 3); g.circle(x - 5, cy + 12, 5, '#fff'); });
      if (s.state === 'wait') {
        var k2 = Math.floor(g.t * 12);
        arc(g, 76, cy + 18, 96 + (k2 % 3) * 9, cy - 20 + (k2 % 5) * 8, 'rgba(120,170,255,.45)', 2, k2); arc(g, 284, cy + 18, 262 - (k2 % 4) * 7, cy + 60 - (k2 % 5) * 9, 'rgba(120,170,255,.45)', 2, k2 + 5);
        g.circle(180, cy - 10, 62 + Math.sin(g.t * 4) * 3, null, '#3d4585', 5); g.text(180, cy - 22, 'WAIT', 34, '#8f9be8'); g.text(180, cy + 12, 'for gold…', 16, '#8f9be8');
      } else if (bolt) {
        g.glow('#ffe23d', 30); arc(g, 76, cy + 18, 180, cy, '#fff7b0', 5, 3); arc(g, 284, cy + 18, 180, cy, '#fff7b0', 5, 9);
        c.save(); c.translate(180, cy - 10); c.scale(1.35, 1.35); g.poly(BOLT, '#ffe23d', '#fff', 5); c.restore(); g.glow();
        g.text(180, cy - 122, 'TAP!', 36, '#fff');
      } else if (show && s.kind === 'rain') {
        [[140, -50, 30], [180, -66, 40], [222, -48, 30]].forEach(function (p) { g.circle(p[0], cy + p[1], p[2], '#6f8fe0'); });
        for (i = 0; i < 9; i++) { var rx = 126 + i * 14, ry = cy + ((g.t * 260 + i * 37) % 90); g.line([[rx, ry - 6], [rx - 5, ry + 8]], '#57d2ff', 5); }
        g.text(180, cy + 108, 'RAIN', 24, '#57d2ff');
      } else if (show) {
        for (i = 0; i < 3; i++) { var yy = cy - 50 + i * 42, p = [], j; for (j = 0; j <= 10; j++) p.push([100 + j * 15 + i * 6, yy + Math.sin(j * .7 + g.t * 8) * 7]); p.push([262 + i * 6, yy - 16], [244 + i * 6, yy - 18]); g.line(p, '#7dffc4', 8); }
        g.text(180, cy + 108, 'WIND', 24, '#7dffc4');
      } else {
        g.glow(s.color, 14); g.text(180, cy - 24, s.text, s.text.length > 8 ? 36 : 46, s.color); g.glow(); g.text(180, cy + 24, s.sub, 18, '#fff');
      }
      /* progress meter */
      g.text(180, H - 150, 'STRIKES ' + s.hits + ' / ' + STRIKES, 17, '#fff');
      for (i = 0; i < STRIKES; i++) g.rect(30 + i * 19, H - 135, 15, 24, 4, i < s.hits ? 'hsl(' + (180 - i * 9) + ',95%,60%)' : '#1d1f48', '#4a4f8c', 1.5);
      g.rect(44, H - 96, 272, 58, 16, '#120c34', '#ff5cc0', 3);
      g.text(112, H - 79, 'BEST', 13, '#00e6d2'); g.text(112, H - 57, s.best ? s.best + ' ms' : '—', 21, '#fff');
      g.text(248, H - 79, 'LIMIT', 13, '#00e6d2'); g.text(248, H - 57, Math.round(limit(Math.min(s.hits, STRIKES - 1)) * 1000) + ' ms', 21, '#fff');
    },
    bot: function (g, point) {
      var s = g.s; if (s.state === 'show' && s.kind === 'bolt' && s.shown >= .27) { point('down', 180, 400); point('up', 180, 400); }
    }
  });
})();
