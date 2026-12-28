/* Neon Serpent: grow long on a glowing 1980s grid. Swipe to turn. Walls, blocks and your own tail bite. */
(function () {
  var COLS = 16, CS = 21, OX = 12, GOAL = 24, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function rows(g) { return g.s.rows; }
  function oy(g) { return 66 + Math.max(0, Math.floor((g.H - 96 - rows(g) * CS) / 2)); }
  function key(x, y) { return x + ',' + y; }
  function occupied(s, x, y, skipTail) {
    for (var i = 0; i < s.body.length - (skipTail ? 1 : 0); i++) if (s.body[i][0] === x && s.body[i][1] === y) return true;
    return s.blocks.some(function (b) { return b[0] === x && b[1] === y; });
  }
  function freeCell(g) {
    var s = g.s, x, y, n = 0, h;
    do { x = g.irnd(1, COLS - 2); y = g.irnd(1, s.rows - 2); h = s.body[0]; n++; }
    while (n < 300 && (occupied(s, x, y) || (s.food && s.food[0] === x && s.food[1] === y) || Math.abs(x - h[0]) + Math.abs(y - h[1]) < 5));
    return [x, y];
  }
  function spawn(g) {
    var s = g.s, y = Math.floor(s.rows / 2);
    s.body = [[4, y], [3, y], [2, y], [1, y]]; s.dir = 0; s.queue = []; s.wait = 1.1; s.acc = 0;
    s.blocks = s.blocks.filter(function (b) { return b[1] !== y; });
  }
  function turn(g, d) {
    var s = g.s, prev = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
    if (d !== prev && d !== (prev + 2) % 4 && s.queue.length < 3) { s.queue.push(d); s.wait = 0; g.sfx(420 + d * 60); }
  }
  Arcade.game({
    id: 'neon-serpent', title: 'Neon Serpent', accent: '#45ffb0', label: 'Orbs', goal: GOAL, lives: 3, cap: 160,
    how: 'Swipe to turn. Eat 24 orbs. Don’t touch walls, blocks or your tail.',
    init: function (g) { g.s = { rows: Math.floor((g.H - 100) / CS), blocks: [], grow: 0, ax: 0, ay: 0, food: null, flash: 0 }; spawn(g); g.s.food = freeCell(g); },
    update: function (g, dt) {
      var s = g.s; s.flash -= dt;
      if (s.wait > 0) { s.wait -= dt; return; }
      s.acc += dt * (6 + g.score * 0.12);
      while (s.acc >= 1 && !g.over) {
        s.acc -= 1;
        if (s.queue.length) s.dir = s.queue.shift();
        var h = s.body[0], nx = h[0] + D[s.dir][0], ny = h[1] + D[s.dir][1], eat = nx === s.food[0] && ny === s.food[1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= s.rows || occupied(s, nx, ny, !s.grow && !eat)) {
          g.hurt(OX + h[0] * CS + 10, oy(g) + h[1] * CS + 10); s.flash = 0.4;
          if (!g.over) { spawn(g); g.msg('Ouch! Try again', 1); }
          return;
        }
        s.body.unshift([nx, ny]);
        if (eat) {
          s.grow += 2; g.add(1, OX + nx * CS + 10, oy(g) + ny * CS, '#ff5fd0'); g.sfx('coin'); g.burst(OX + nx * CS + 10, oy(g) + ny * CS + 10, '#ff5fd0', 16);
          if (g.score >= GOAL) { g.win('A serpent of legend!'); return; }
          if (g.score % 4 === 0) { s.blocks.push(freeCell(g)); g.msg('New block!', 0.8); }
          s.food = freeCell(g);
        }
        if (s.grow > 0) s.grow--; else s.body.pop();
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, top = oy(g), w = COLS * CS, h = s.rows * CS, i;
      c.fillStyle = g.grad(0, H, '#12052e', '#030a1c'); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 50; i++) g.circle((i * 97) % 360, (i * 173 + g.t * (4 + i % 3 * 5)) % H, i % 7 ? 1 : 2, 'rgba(180,200,255,.45)');
      g.rect(OX, top, w, h, 4, '#06101f');
      c.save(); c.beginPath(); c.rect(OX, top, w, h); c.clip();
      var sy = top + h * 0.42, sg = c.createLinearGradient(0, sy - 80, 0, sy + 80); sg.addColorStop(0, 'rgba(255,200,80,.3)'); sg.addColorStop(1, 'rgba(255,60,190,.3)');
      g.circle(180, sy, 82, sg); for (i = 0; i < 6; i++) { c.fillStyle = '#06101f'; c.fillRect(90, sy + 8 + i * 13, 180, 2 + i); }
      g.poly([[OX, sy + 88], [70, sy + 40], [120, sy + 88], [180, sy + 62], [250, sy + 88], [300, sy + 34], [OX + w, sy + 88], [OX + w, top + h], [OX, top + h]], 'rgba(60,20,110,.45)', 'rgba(255,80,210,.45)', 2);
      for (i = 0; i < 9; i++) g.line([[180 + (i - 4) * 22, sy + 90], [180 + (i - 4) * 85, top + h]], 'rgba(255,80,210,.18)', 1.5);
      for (i = 0; i < 7; i++) { var ly = sy + 90 + Math.pow((i + (g.t * 0.6) % 1) / 7, 2) * (top + h - sy - 90); g.line([[OX, ly], [OX + w, ly]], 'rgba(255,80,210,.18)', 1.5); }
      c.restore();
      for (i = 0; i <= COLS; i++) { c.fillStyle = 'rgba(80,120,255,.16)'; c.fillRect(OX + i * CS, top, 1, h); }
      for (i = 0; i <= s.rows; i++) { c.fillStyle = 'rgba(80,120,255,.16)'; c.fillRect(OX, top + i * CS, w, 1); }
      var sweep = (g.t * 90) % (h + 80) - 40; c.fillStyle = 'rgba(90,200,255,.06)'; c.fillRect(OX, top + g.clamp(sweep, 0, h - 26), w, 26);
      g.glow(s.flash > 0 ? '#ff3355' : '#38a8ff', 16); g.rect(OX - 3, top - 3, w + 6, h + 6, 7, null, s.flash > 0 ? '#ff3355' : '#38a8ff', 4); g.glow();
      s.blocks.forEach(function (b) {
        var x = OX + b[0] * CS, y = top + b[1] * CS;
        g.glow('#ffb020', 10); g.rect(x + 2, y + 2, 17, 17, 3, '#5a2a00', '#ffb020', 2); g.glow(); g.line([[x + 6, y + 6], [x + 15, y + 15]], '#ffb020', 2); g.line([[x + 15, y + 6], [x + 6, y + 15]], '#ffb020', 2);
      });
      var fx = OX + s.food[0] * CS + 10.5, fy = top + s.food[1] * CS + 10.5, pu = Math.sin(g.t * 7);
      g.circle(fx, fy, 14 + pu * 3, null, 'rgba(255,95,208,.45)', 2);
      g.glow('#ff5fd0', 18); g.circle(fx, fy, 8 + pu, '#ff5fd0'); g.glow(); g.circle(fx - 2, fy - 3, 2.5, '#fff');
      var pts = s.body.map(function (b) { return [OX + b[0] * CS + 10.5, top + b[1] * CS + 10.5]; });
      g.glow('#45ffb0', 18); g.line(pts, '#0d8f6a', 17); g.glow(); g.line(pts, '#45ffb0', 11);
      for (i = 2; i < pts.length; i += 2) g.circle(pts[i][0], pts[i][1], 3.2, i % 4 ? '#ffe45c' : '#ff5fd0');
      var hd = pts[0], d = D[s.queue[0] != null ? s.queue[0] : s.dir], px = -d[1], py = d[0];
      if (Math.floor(g.t * 3) % 3 === 0) g.line([[hd[0] + d[0] * 11, hd[1] + d[1] * 11], [hd[0] + d[0] * 19, hd[1] + d[1] * 19]], '#ff5470', 2.5);
      g.glow('#45ffb0', 14); g.circle(hd[0], hd[1], 12, '#62ffc0'); g.glow();
      [1, -1].forEach(function (e) { g.circle(hd[0] + d[0] * 3 + px * 6 * e, hd[1] + d[1] * 3 + py * 6 * e, 4.2, '#fff'); g.circle(hd[0] + d[0] * 5 + px * 6 * e, hd[1] + d[1] * 5 + py * 6 * e, 2, '#08101c'); });
      if (s.wait > 0 && g.lives === 3 && g.score === 0) {
        var cy = top + h * 0.75; g.rect(70, cy - 30, 220, 60, 30, 'rgba(0,0,0,.6)', '#45ffb0', 2); g.text(180, cy, '◀ ▲ swipe ▼ ▶', 20, '#fff');
      }
    },
    down: function (g, p) { g.s.ax = p.x; g.s.ay = p.y; },
    move: function (g, p) {
      var s = g.s, dx = p.x - s.ax, dy = p.y - s.ay;
      if (!p.down || Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      turn(g, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3));
      s.ax = p.x; s.ay = p.y;
    },
    bot: function (g, point) {
      var s = g.s; if (s.queue.length) return;
      var h = s.body[0], blocked = {}, i;
      for (i = 0; i < s.body.length - 1; i++) blocked[key(s.body[i][0], s.body[i][1])] = 1;
      s.blocks.forEach(function (b) { blocked[key(b[0], b[1])] = 1; });
      function search(x, y) {
        if (x < 0 || y < 0 || x >= COLS || y >= s.rows || blocked[key(x, y)]) return null;
        var q = [[x, y, 1]], seen = {}, found = 999, n = 0; seen[key(x, y)] = 1;
        while (n < q.length) { var a = q[n++]; if (a[0] === s.food[0] && a[1] === s.food[1]) found = Math.min(found, a[2]);
          D.forEach(function (d) { var bx = a[0] + d[0], by = a[1] + d[1]; if (bx >= 0 && by >= 0 && bx < COLS && by < s.rows && !blocked[key(bx, by)] && !seen[key(bx, by)]) { seen[key(bx, by)] = 1; q.push([bx, by, a[2] + 1]); } }); }
        return { dist: found, room: q.length };
      }
      var best = s.dir, bv = -1e9;
      D.forEach(function (d, j) {
        if (j === (s.dir + 2) % 4) return;
        var r = search(h[0] + d[0], h[1] + d[1]); if (!r) return;
        var v = (r.room < s.body.length + 3 ? -5000 + r.room * 10 : 0) - r.dist + (j === s.dir ? 0.1 : 0);
        if (v > bv) { bv = v; best = j; }
      });
      if (best !== s.dir) { point('down', 180, 400); point('move', 180 + D[best][0] * 30, 400 + D[best][1] * 30); point('up', 180 + D[best][0] * 30, 400 + D[best][1] * 30); }
    }
  });
})();
