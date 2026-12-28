/* Marble Mansion: drag to tilt. Roll past pits, grab the key, reach the door. Five rooms. */
(function () {
  var TAU = Math.PI * 2, CW = 48, COLS = 7, ROWS = 9, R = 13;
  /* # wall, o pit, s start, k key, d door, * gem */
  var ROOMS = [
    { name: 'The Hall', map: ['...d...', '.......', '.#####.', '.....*.', '..k....', '####...', '*......', '.....o.', '...s...'], a: '#8a3b4c', b: '#7a3244' },
    { name: 'The Library', map: ['k..#..d', '.*.#...', '...#.#.', '.o...#.', '.###.#.', '...#...', '##.#o..', '*....#.', 's..#...'], a: '#2f6b52', b: '#285c47' },
    { name: 'The Kitchen', map: ['d....o*', '##.....', '.....##', '.o.o...', '.......', '##.#o..', 'k..#...', '.o...o.', '*..#..s'], a: '#d8cfae', b: '#8fb0b8' },
    { name: 'The Gallery', map: ['o..d..o', '.#...#.', '...o...', '.#####.', 'k..o..*', '.#.#.#.', '...#...', 'o#...#o', '*..s...'], a: '#3b4f8f', b: '#34467f' },
    { name: 'The Attic', map: ['k.o...d', '...#.##', 'o*.#...', '##.#.o.', '...#...', '.o.###.', '.......', '##.o.o.', 's....*.'], a: '#8a6436', b: '#7a572e' }
  ];
  function org(g) { var top = 70, bottom = g.H - 34, ch = Math.min(64, Math.floor((bottom - top) / ROWS)); return { x: (360 - CW * COLS) / 2, y: top + Math.floor((bottom - top - ch * ROWS) / 2), ch: ch }; }
  function cell(g, c, r) { var o = org(g); return { x: o.x + c * CW + CW / 2, y: o.y + r * o.ch + o.ch / 2 }; }
  function at(room, c, r) { return c < 0 || r < 0 || c >= COLS || r >= ROWS ? '#' : ROOMS[room].map[r][c]; }
  function load(g, n) {
    var s = g.s; s.room = n; s.gems = []; s.key = false; s.safe = 0;
    ROOMS[n].map.forEach(function (row, r) { for (var c = 0; c < COLS; c++) { var ch = row[c], p = cell(g, c, r); if (ch === 's') s.start = p; if (ch === 'k') s.keyAt = p; if (ch === 'd') s.door = p; if (ch === '*') s.gems.push(p); } });
    respawn(g); g.msg(ROOMS[n].name, 1.3);
  }
  function respawn(g) { var s = g.s; s.x = s.start.x; s.y = s.start.y; s.vx = s.vy = 0; s.fall = null; }
  function key(g, x, y, k) { g.glow('#ffe14d', 14); g.circle(x - 7 * k, y, 8 * k, null, '#ffd34d', 4 * k); g.line([[x, y], [x + 16 * k, y]], '#ffd34d', 4 * k); g.line([[x + 10 * k, y], [x + 10 * k, y + 7 * k]], '#ffd34d', 4 * k); g.line([[x + 15 * k, y], [x + 15 * k, y + 6 * k]], '#ffd34d', 4 * k); g.glow(); }
  Arcade.game({
    id: 'marble-mansion', title: 'Marble Mansion', accent: '#ffcf5c', label: 'Score', lives: 5, time: 150,
    how: 'Drag to tilt the floor. Get the key, then the door. Mind the pits!',
    init: function (g) { g.s = { tx: 0, ty: 0, joy: null, trail: [] }; load(g, 0); },
    update: function (g, dt) {
      var s = g.s, o = org(g); s.safe -= dt;
      if (s.fall) { if ((s.fall.t += dt) > 0.7) respawn(g); return; }
      for (var k = 0; k < 4; k++) {
        var h = dt / 4;
        s.vx += s.tx * 520 * h; s.vy += s.ty * 520 * h;
        var drag = Math.pow(s.tx || s.ty ? 0.12 : 0.015, h); s.vx *= drag; s.vy *= drag;
        var v = Math.hypot(s.vx, s.vy); if (v > 190) { s.vx *= 190 / v; s.vy *= 190 / v; }
        s.x += s.vx * h; s.y += s.vy * h;
        var cc = Math.floor((s.x - o.x) / CW), rr = Math.floor((s.y - o.y) / o.ch);
        for (var r = rr - 1; r <= rr + 1; r++) for (var c = cc - 1; c <= cc + 1; c++) {
          if (at(s.room, c, r) !== '#') continue;
          var x0 = o.x + c * CW, y0 = o.y + r * o.ch, nx = g.clamp(s.x, x0, x0 + CW), ny = g.clamp(s.y, y0, y0 + o.ch), dx = s.x - nx, dy = s.y - ny, d = Math.hypot(dx, dy);
          if (d >= R || d === 0) continue;
          dx /= d; dy /= d; s.x = nx + dx * R; s.y = ny + dy * R;
          var into = s.vx * dx + s.vy * dy; if (into < 0) { s.vx -= 1.35 * into * dx; s.vy -= 1.35 * into * dy; if (into < -90) g.sfx(140); }
        }
      }
      s.trail.push([s.x, s.y]); if (s.trail.length > 9) s.trail.shift();
      var pc = Math.floor((s.x - o.x) / CW), pr = Math.floor((s.y - o.y) / o.ch), here = cell(g, pc, pr);
      if (at(s.room, pc, pr) === 'o' && Math.hypot(s.x - here.x, s.y - here.y) < 16) { s.fall = { x: here.x, y: here.y, t: 0 }; s.trail = []; g.hurt(); g.sfx('bad'); g.msg('Down the pit!', 0.8); return; }
      s.gems = s.gems.filter(function (p) { if (Math.hypot(s.x - p.x, s.y - p.y) > 24) return true; g.add(50, p.x, p.y, '#7ff3ff'); g.sfx('coin'); g.burst(p.x, p.y, '#7ff3ff', 10); return false; });
      if (!s.key && Math.hypot(s.x - s.keyAt.x, s.y - s.keyAt.y) < 26) { s.key = true; g.add(50, s.x, s.y - 20, '#ffd34d'); g.sfx('good'); g.burst(s.x, s.y, '#ffd34d', 16); g.msg('Door unlocked!', 0.9); }
      if (Math.hypot(s.x - s.door.x, s.y - s.door.y) < 22 && s.key) {
        g.add(200, s.door.x, s.door.y, '#fff'); g.burst(s.door.x, s.door.y, '#ffcf5c', 26); g.sfx('good'); g.shake(5);
        if (s.room === ROOMS.length - 1) g.win('You escaped the mansion!'); else { s.trail = []; load(g, s.room + 1); }
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, o = org(g), room = ROOMS[s.room], r, col;
      c.fillStyle = '#1a0f26'; c.fillRect(0, 0, 360, H);
      g.rect(o.x - 8, o.y - 8, CW * COLS + 16, o.ch * ROWS + 16, 10, '#5a3418', '#d9a05b', 3);
      for (r = 0; r < ROWS; r++) for (col = 0; col < COLS; col++) {
        var x = o.x + col * CW, y = o.y + r * o.ch;
        c.fillStyle = (r + col) % 2 ? room.a : room.b; c.fillRect(x, y, CW, o.ch);
        g.line([[x + CW / 2, y + o.ch / 2 - 4], [x + CW / 2 + 4, y + o.ch / 2], [x + CW / 2, y + o.ch / 2 + 4], [x + CW / 2 - 4, y + o.ch / 2]], 'rgba(255,255,255,.16)', 1.5, true);
      }
      for (r = 0; r < ROWS; r++) for (col = 0; col < COLS; col++) {
        var ch = at(s.room, col, r), px = o.x + col * CW, py = o.y + r * o.ch, m = cell(g, col, r);
        if (ch === 'o') { g.circle(m.x, m.y, 20, '#c9975a'); g.circle(m.x, m.y, 17, '#0a0410'); g.circle(m.x, m.y + 4, 11, '#000'); }
        if (ch === '#') {
          g.rect(px, py + 5, CW, o.ch - 2, 5, 'rgba(0,0,0,.35)'); g.rect(px, py - 3, CW, o.ch, 5, '#a8682f', '#4a2a10', 2); g.rect(px + 5, py + 2, CW - 10, o.ch - 14, 3, '#c4833f');
          if (s.room === 1) for (var b = 0; b < 5; b++) g.rect(px + 7 + b * 7, py + 8, 6, o.ch - 26, 1, ['#e25555', '#4fa3e0', '#ffd34d', '#6cc46c', '#b57ae0'][(b + col + r) % 5]);
          else g.line([[px + 8, py + o.ch * 0.4], [px + CW - 8, py + o.ch * 0.4]], '#9a5f28', 2);
        }
      }
      g.text(180, H - 14, 'Room ' + (s.room + 1) + ' of 5 · ' + room.name, 13, '#d9b98a');
      var d = s.door;
      g.rect(d.x - 20, d.y - o.ch / 2 + 2, 40, o.ch - 4, 14, s.key ? '#fff1b8' : '#6b3d1c', '#ffd34d', 3);
      if (s.key) { g.glow('#ffe98a', 22); g.rect(d.x - 12, d.y - o.ch / 2 + 9, 24, o.ch - 14, 9, '#fffdf0'); g.glow(); g.text(d.x, d.y, 'GO', 14, '#7a4a00'); }
      else { g.rect(d.x - 7, d.y - 3, 14, 12, 3, '#ffd34d'); g.circle(d.x, d.y - 4, 5, null, '#ffd34d', 2.5); }
      if (!s.key) key(g, s.keyAt.x, s.keyAt.y + Math.sin(g.t * 4) * 3, 1.05);
      s.gems.forEach(function (p, i) { var q = 1 + Math.sin(g.t * 5 + i) * 0.1; g.glow('#7ff3ff', 10); g.poly([[p.x, p.y - 12 * q], [p.x + 10 * q, p.y - 2], [p.x, p.y + 12 * q], [p.x - 10 * q, p.y - 2]], '#53dff0', '#fff', 1.5); g.glow(); });
      if (s.fall) { var k = Math.max(0, 1 - s.fall.t / 0.45); g.circle(s.fall.x, s.fall.y, R * k, '#cfd8ee'); }
      else {
        s.trail.forEach(function (p, i) { g.circle(p[0], p[1], i * 0.9, 'rgba(255,255,255,.07)'); });
        g.circle(s.x + 3, s.y + 6, R, 'rgba(0,0,0,.35)');
        var gr = c.createRadialGradient(s.x - 5, s.y - 6, 1, s.x, s.y, R); gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#7fd0ff'); gr.addColorStop(1, '#2342a8');
        g.circle(s.x, s.y, R, gr, '#101a4a', 1.5);
      }
      if (s.joy) { g.circle(s.joy.x, s.joy.y, 36, 'rgba(255,255,255,.1)', 'rgba(255,255,255,.6)', 2); g.circle(s.joy.x + s.tx * 36, s.joy.y + s.ty * 36, 13, 'rgba(255,255,255,.75)'); }
      else if (g.t < 6) { g.rect(70, H - 90, 220, 34, 17, 'rgba(0,0,0,.75)'); g.text(180, H - 73, 'Drag anywhere to tilt', 17, '#fff'); }
    },
    down: function (g, p) { g.s.joy = { x: p.x, y: p.y }; g.s.tx = g.s.ty = 0; },
    move: function (g, p) {
      var s = g.s; if (!s.joy) return;
      var dx = p.x - s.joy.x, dy = p.y - s.joy.y, d = Math.hypot(dx, dy);
      if (d > 56) { s.joy.x += dx / d * (d - 56); s.joy.y += dy / d * (d - 56); dx *= 56 / d; dy *= 56 / d; d = 56; }
      var m = d < 6 ? 0 : d / 56; s.tx = d ? dx / d * m : 0; s.ty = d ? dy / d * m : 0;
    },
    up: function (g) { g.s.joy = null; g.s.tx = g.s.ty = 0; },
    bot: function (g, point) {
      var s = g.s, o = org(g); if (s.fall) { point('up', 180, 400); return; }
      var goal = s.key ? s.door : s.keyAt, gc = Math.floor((goal.x - o.x) / CW), gr = Math.floor((goal.y - o.y) / o.ch), c0 = Math.floor((s.x - o.x) / CW), r0 = Math.floor((s.y - o.y) / o.ch);
      var from = {}, q = [[gc, gr]]; from[gc + ',' + gr] = [gc, gr];
      while (q.length) { var n = q.shift(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var c = n[0] + d[0], r = n[1] + d[1], ch = at(s.room, c, r); if (ch === '#' || ch === 'o' || from[c + ',' + r]) return; from[c + ',' + r] = n; q.push([c, r]); }); }
      var nx = from[c0 + ',' + r0] || [gc, gr], t = cell(g, nx[0], nx[1]), here = cell(g, c0, r0);
      /* centre on the lane before turning the corner */
      if (nx[0] !== c0 && Math.abs(s.y - here.y) > 8) t = here; if (nx[1] !== r0 && Math.abs(s.x - here.x) > 8) t = here;
      var ax = (t.x - s.x) * 3 - s.vx, ay = (t.y - s.y) * 3 - s.vy, l = Math.hypot(ax, ay), m = Math.min(1, l / 150);
      point('down', 180, 400); if (l > 1) point('move', 180 + ax / l * m * 56, 400 + ay / l * m * 56);
    }
  });
})();
