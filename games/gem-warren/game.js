/* Gem Warren: 1980s maze chase. Swipe to steer your miner, clear two warrens, keep clear of the diggers. */
(function () {
  var TAU = Math.PI * 2, COLS = 9, ROWS = 13, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  var MAPS = [
    ['.........', '.##.#.##.', '.#..#..#.', '.#.###.#.', '....#....', '##.....##', '...#.#...', '.#.#.#.#.', '.#.....#.', '.###.###.', '.........', '.##.#.##.', '....#....'],
    ['....#....', '.##...##.', '....#....', '##.###.##', '.........', '.#.#.#.#.', '.#.....#.', '...###...', '##.....##', '...#.#...', '.#.....#.', '.##.#.##.', '.........']
  ];
  function wall(s, x, y) { return x < 0 || y < 0 || x >= COLS || y >= ROWS || s.map[y][x] === '#'; }
  function bfs(s, sx, sy, goal, avoid) {
    var q = [[sx, sy, -1]], seen = {}; seen[sx + ',' + sy] = 1;
    for (var i = 0; i < q.length; i++) {
      var n = q[i]; if (i && goal(n[0], n[1])) return n[2];
      for (var d = 0; d < 4; d++) {
        var x = n[0] + D[d][0], y = n[1] + D[d][1], k = x + ',' + y;
        if (seen[k] || wall(s, x, y) || (avoid && avoid(x, y))) continue;
        seen[k] = 1; q.push([x, y, n[2] < 0 ? d : n[2]]);
      }
    }
    return -1;
  }
  function actor(x, y) { return { x: x, y: y, d: -1, p: 0 }; }
  function pos(a) { return a.d < 0 ? [a.x, a.y] : [a.x + D[a.d][0] * a.p, a.y + D[a.d][1] * a.p]; }
  function places(g) {
    var s = g.s; s.me = actor(4, 10); s.want = -1;
    s.mobs = [[0, 0], [8, 0], [4, 4]].slice(0, s.level ? 3 : 2).map(function (p, i) { var m = actor(p[0], p[1]); m.home = p; m.wait = 1.6 + i * 1.5; m.daze = 0; m.c = i; return m; });
  }
  function load(g) {
    var s = g.s; s.map = MAPS[s.level].map(function (r) { return r.split(''); });
    s.gems = {}; s.left = 0;
    var seen = { '4,10': 1 }, q = [[4, 10]];
    for (var i = 0; i < q.length; i++) D.forEach(function (d) { var x = q[i][0] + d[0], y = q[i][1] + d[1], k = x + ',' + y; if (!seen[k] && !wall(s, x, y)) { seen[k] = 1; q.push([x, y]); } });
    q.forEach(function (p) { if (p[0] === 4 && p[1] === 10) return; s.gems[p] = 1; s.left++; });
    ['0,2', '8,2', '0,10', '8,10'].forEach(function (k) { if (s.gems[k]) s.gems[k] = 2; });
    places(g);
  }
  function geo(g) { var cell = Math.min(39, Math.floor((g.H - 106) / ROWS)); return { c: cell, x: (360 - cell * COLS) / 2, y: 70 + (g.H - 100 - cell * ROWS) / 2 }; }
  Arcade.game({
    id: 'gem-warren', title: 'Gem Warren', accent: '#ffb13b', label: 'Score', lives: 3, cap: 165,
    how: 'Swipe to steer. Grab every gem. Lanterns daze the diggers.',
    hud: function (g) { return '◆ ' + g.s.left; },
    init: function (g) { g.s = { level: 0, safe: 0 }; load(g); g.msg('Warren 1 of 2: swipe!', 1.6); },
    update: function (g, dt) {
      var s = g.s, me = s.me, G = geo(g);
      s.safe -= dt;
      function px(a) { var p = pos(a); return [G.x + (p[0] + 0.5) * G.c, G.y + (p[1] + 0.5) * G.c]; }
      /* the miner */
      var sp = 3.7 * dt;
      if (me.d >= 0 && s.want === (me.d + 2) % 4) { me.x += D[me.d][0]; me.y += D[me.d][1]; me.p = 1 - me.p; me.d = s.want; }
      if (me.d < 0 && s.want >= 0 && !wall(s, me.x + D[s.want][0], me.y + D[s.want][1])) { me.d = s.want; me.p = 0; }
      if (me.d >= 0) {
        me.p += sp;
        if (me.p >= 1) {
          me.x += D[me.d][0]; me.y += D[me.d][1]; me.p -= 1; me.face = me.d;
          var k = me.x + ',' + me.y, gem = s.gems[k];
          if (gem) {
            delete s.gems[k]; s.left--; var q = px(actor(me.x, me.y));
            if (gem === 2) { g.add(100, q[0], q[1], '#fff3a0'); g.burst(q[0], q[1], '#fff3a0', 26); g.sfx('good'); g.shake(4); s.mobs.forEach(function (m) { m.daze = 7; }); g.msg('Diggers dazed!', 1); }
            else { g.score += 10; g.burst(q[0], q[1], '#5ff5d0', 3); g.sfx('tap'); }
          }
          if (s.want >= 0 && !wall(s, me.x + D[s.want][0], me.y + D[s.want][1])) me.d = s.want;
          else if (wall(s, me.x + D[me.d][0], me.y + D[me.d][1])) { me.d = -1; me.p = 0; }
        }
      }
      if (me.d >= 0) me.face = me.d;
      if (!s.left) {
        g.add(500, 180, g.H / 2, '#ffd34d'); g.sfx('coin');
        if (s.level) { g.win('Both warrens cleared!'); return; }
        s.level = 1; load(g); g.msg('Warren 2 of 2', 1.6); return;
      }
      /* the diggers */
      s.mobs.forEach(function (m) {
        m.daze -= dt;
        if (m.wait > 0) { m.wait -= dt; return; }
        if (m.d < 0) {
          var opts = [0, 1, 2, 3].filter(function (d) { return !wall(s, m.x + D[d][0], m.y + D[d][1]); });
          var back = m.last >= 0 ? (m.last + 2) % 4 : -1; if (opts.length > 1) opts = opts.filter(function (d) { return d !== back; });
          var chase = bfs(s, m.x, m.y, function (x, y) { return x === me.x && y === me.y; });
          m.dig = false;
          if (m.daze > 0) m.d = opts.sort(function (a, b) { return Math.hypot(m.x + D[b][0] - me.x, m.y + D[b][1] - me.y) - Math.hypot(m.x + D[a][0] - me.x, m.y + D[a][1] - me.y); })[0];
          else if (g.rnd() < 0.04) {
            var soft = [0, 1, 2, 3].filter(function (d) { var x = m.x + D[d][0], y = m.y + D[d][1]; return wall(s, x, y) && x >= 0 && y >= 0 && x < COLS && y < ROWS; });
            if (soft.length) { m.d = g.pick(soft); m.dig = true; } else m.d = g.pick(opts);
          } else m.d = (chase >= 0 && g.rnd() < 0.3 + m.c * 0.12) ? chase : g.pick(opts);
          m.p = 0;
        }
        m.p += (m.daze > 0 ? 1.4 : m.dig ? 0.8 : 1.9 + s.level * 0.2) * dt;
        if (m.p >= 1) {
          m.x += D[m.d][0]; m.y += D[m.d][1]; m.last = m.d; m.d = -1; m.p = 0;
          if (s.map[m.y][m.x] === '#') { s.map[m.y][m.x] = '.'; var q = px(m); g.burst(q[0], q[1], '#a86a3d', 12); }
        }
      });
      var a = pos(me);
      s.mobs.forEach(function (m) {
        var b = pos(m); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.62) return;
        var q = px(m);
        if (m.daze > 0) { g.add(200, q[0], q[1], '#9ad0ff'); g.burst(q[0], q[1], '#9ad0ff', 16); g.sfx('coin'); m.x = m.home[0]; m.y = m.home[1]; m.d = -1; m.wait = 3; m.daze = 0; }
        else if (s.safe <= 0) { var w = px(me); s.safe = 2; g.hurt(w[0], w[1]); if (!g.over) { places(g); g.msg('Ouch! Swipe to go', 1.2); } }
      });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, G = geo(g), C = G.c, x, y, i;
      c.fillStyle = g.grad(0, H, '#3a1d0e', '#160a06'); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 70; i++) g.circle((i * 97) % 360, (i * 173) % H, 2 + i % 4, i % 3 ? 'rgba(160,96,50,.25)' : 'rgba(255,190,90,.14)');
      g.rect(G.x - 6, G.y - 6, C * COLS + 12, C * ROWS + 12, 12, '#24120a', '#ffb13b', 3);
      if (G.y > 100) g.text(180, G.y - 26, 'WARREN ' + (s.level + 1) + ' of 2', 17, '#ffd79a');
      var earth = s.level ? ['#2f6f5e', '#4fa98a', '#1f4f43'] : ['#8a4a26', '#c97a3c', '#613018'];
      for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) if (s.map[y][x] === '#') {
        var X = G.x + x * C, Y = G.y + y * C;
        g.rect(X + 1, Y + 1, C - 2, C - 2, 9, earth[0]); g.rect(X + 4, Y + 3, C - 8, 7, 3, earth[1]);
        g.circle(X + C * 0.3, Y + C * 0.66, 3, earth[2]); g.circle(X + C * 0.7, Y + C * 0.52, 2, earth[2]);
      }
      var cols = ['#5ff5d0', '#ff6fae', '#7db4ff'];
      Object.keys(s.gems).forEach(function (k) {
        var p = k.split(','), x = +p[0], y = +p[1], X = G.x + (x + 0.5) * C, Y = G.y + (y + 0.5) * C;
        if (s.gems[k] === 2) {
          g.glow('#ffe27a', 16 + Math.sin(g.t * 6) * 6); g.rect(X - 7, Y - 7, 14, 16, 4, '#ffe27a'); g.glow();
          g.rect(X - 9, Y - 11, 18, 5, 2, '#b07a20'); g.rect(X - 9, Y + 8, 18, 5, 2, '#b07a20'); g.circle(X, Y - 13, 4, null, '#b07a20', 2);
        } else {
          var col = cols[(x * 2 + y) % 3], r = 6;
          g.poly([[X - r, Y - 2], [X - 3, Y - r], [X + 3, Y - r], [X + r, Y - 2], [X, Y + r]], col);
          g.line([[X - 3, Y - 3], [X + 1, Y - 3]], '#fff', 2);
        }
      });
      s.mobs.forEach(function (m) {
        var p = pos(m), X = G.x + (p[0] + 0.5) * C, Y = G.y + (p[1] + 0.5) * C, daze = m.daze > 0 && !(m.daze < 1.5 && Math.floor(g.t * 8) % 2);
        var body = daze ? '#6f7fd8' : ['#d8475a', '#a455c9', '#c9702a'][m.c];
        g.circle(X - 9, Y + 12, 5, '#ffcfb0'); g.circle(X + 9, Y + 12, 5, '#ffcfb0');
        c.fillStyle = body; c.beginPath(); c.ellipse(X, Y + 1, 14, 15, 0, 0, TAU); c.fill();
        c.fillStyle = '#ffcfb0'; c.beginPath(); c.ellipse(X, Y + 5, 8, 6, 0, 0, TAU); c.fill(); g.circle(X, Y + 3, 3.5, '#ff7d9c');
        if (daze) { g.text(X - 5, Y - 5, '×', 12, '#fff'); g.text(X + 5, Y - 5, '×', 12, '#fff'); g.circle(X + Math.cos(g.t * 7) * 11, Y - 17, 2.5, '#ffe27a'); g.circle(X - Math.cos(g.t * 7) * 11, Y - 17, 2.5, '#ffe27a'); }
        else { g.circle(X - 5, Y - 5, 3.6, '#fff'); g.circle(X + 5, Y - 5, 3.6, '#fff'); g.circle(X - 5, Y - 4, 1.8, '#200'); g.circle(X + 5, Y - 4, 1.8, '#200'); g.line([[X - 9, Y - 11], [X - 2, Y - 8]], '#300', 2); g.line([[X + 9, Y - 11], [X + 2, Y - 8]], '#300', 2); }
        if (m.wait > 0) g.text(X, Y - 22, 'z', 14, '#fff');
      });
      var me = s.me, p = pos(me), X = G.x + (p[0] + 0.5) * C, Y = G.y + (p[1] + 0.5) * C, f = me.face == null ? 1 : me.face, step = me.d >= 0 ? Math.sin(g.t * 18) * 3 : 0;
      if (s.safe <= 0 || Math.floor(g.t * 10) % 2) {
        g.circle(X - 6, Y + 13 + step, 4.5, '#5a3418'); g.circle(X + 6, Y + 13 - step, 4.5, '#5a3418');
        g.rect(X - 10, Y, 20, 13, 6, '#2f8cff'); g.circle(X, Y - 3, 11, '#ffd9b3');
        c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(X, Y - 7, 12, Math.PI, TAU); c.fill(); g.rect(X - 14, Y - 8, 28, 4, 2, '#e8a800');
        g.glow('#fff6b0', 14); g.circle(X + D[f][0] * 6, Y - 13, 4, '#fffbe0'); g.glow();
        g.circle(X - 4 + D[f][0] * 2, Y - 1 + D[f][1] * 1.5, 2, '#1a0d05'); g.circle(X + 4 + D[f][0] * 2, Y - 1 + D[f][1] * 1.5, 2, '#1a0d05');
      }
    },
    move: function (g, p) {
      if (!p.down) return;
      var dx = p.x - p.sx, dy = p.y - p.sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      g.s.want = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
      p.sx = p.x; p.sy = p.y;
    },
    bot: function (g, point) {
      var s = g.s, me = s.me, x = me.d < 0 ? me.x : me.x + D[me.d][0], y = me.d < 0 ? me.y : me.y + D[me.d][1];
      function near(a, b, r) { return s.mobs.some(function (m) { var p = pos(m); return m.daze < 1 && m.wait < 0.6 && Math.abs(p[0] - a) + Math.abs(p[1] - b) < r; }); }
      var gem = function (a, b) { return s.gems[a + ',' + b]; };
      var d = bfs(s, x, y, gem, function (a, b) { return near(a, b, 2.4); });
      if (d < 0) d = bfs(s, x, y, gem, function (a, b) { return near(a, b, 1.3); });
      if (d < 0) {
        var best = -1;
        for (var i = 0; i < 4; i++) {
          var nx = x + D[i][0], ny = y + D[i][1]; if (wall(s, nx, ny)) continue;
          var v = Math.min.apply(null, s.mobs.map(function (m) { var p = pos(m); return Math.abs(p[0] - nx) + Math.abs(p[1] - ny); }));
          if (v > best) { best = v; d = i; }
        }
      }
      if (d >= 0 && d !== s.want) { point('down', 180, 400); point('move', 180 + D[d][0] * 30, 400 + D[d][1] * 30); point('up', 180 + D[d][0] * 30, 400 + D[d][1] * 30); }
    }
  });
})();
