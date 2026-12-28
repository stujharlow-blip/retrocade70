/* Dojo Duel: 1990s cartoon fighter. Hold to block, tap to strike while your rival is dizzy. Three rivals. */
(function () {
  var TAU = Math.PI * 2;
  var FOES = [
    { name: 'Bramble the Boar', hp: 14, wind: 0.8, rest: [0.25, 0.55], feint: 0.08, combo: 0.25, toss: 0.55, item: 'acorn', sky: ['#ffb36b', '#ff6f7d'] },
    { name: 'Professor Honk', hp: 19, wind: 0.7, rest: [0.2, 0.55], feint: 0.22, combo: 0.45, toss: 0.6, item: 'book', sky: ['#7fd4ff', '#c9b6ff'] },
    { name: 'Master Pebble', hp: 25, wind: 0.62, rest: [0.2, 0.55], feint: 0.28, combo: 0.6, toss: 0.65, item: 'pebble', sky: ['#3b2a78', '#c4518f'] }
  ];
  function next(g) {
    var s = g.s; s.i++; var f = FOES[s.i];
    s.hp = f.hp; s.st = 'intro'; s.tm = 1.1; s.chain = 0; s.shot = null; g.msg(f.name, 1.1);
  }
  function rest(g) {
    var s = g.s, f = FOES[s.i]; s.st = 'ready'; s.tm = g.rnd(f.rest[0], f.rest[1]);
    /* sometimes something comes flying while you catch your breath */
    if (!s.shot && g.rnd() < f.toss) { s.st = 'toss'; s.tm = 0.8; s.shot = { t: 0, dur: 0.75 }; g.sfx(520); }
  }
  function thrown(g, kind, x, y) {
    var c = g.ctx; c.save(); c.translate(x, y); c.rotate(-g.t * 12);
    g.glow('#fff3a0', 14);
    if (kind === 'acorn') { oval(c, 0, 3, 11, 13, '#c8863c'); g.rect(-12, -12, 24, 10, 5, '#6d4426'); g.line([[0, -11], [3, -17]], '#6d4426', 3); }
    else if (kind === 'book') { g.rect(-14, -11, 28, 22, 3, '#8a3ffc', '#2a1420', 3); g.rect(-9, -8, 20, 16, 1, '#fdf7ea'); }
    else { oval(c, 0, 0, 15, 12, '#8f9ab0'); oval(c, -4, -4, 6, 4, '#c5cedd'); }
    g.glow(); c.restore();
  }
  function oval(c, x, y, rx, ry, fill, rot) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); }
  function limb(g, pts, col, w) { g.line(pts, '#2a1420', w + 4); g.line(pts, col, w); }
  /* the hero: Tam, a red panda student */
  function hero(g, x, y, pose) {
    var c = g.ctx, bob = Math.sin(g.t * 6) * 2, hx = x, hy = y - 92 + bob;
    oval(c, x, y + 4, 46, 9, 'rgba(0,0,0,.25)');
    limb(g, [[x - 30, y - 30], [x - 52, y - 44 + bob], [x - 46, y - 76 + bob]], '#b8432a', 13);
    g.circle(x - 46, y - 76 + bob, 8, '#fff1dd');
    limb(g, [[x - 10, y - 38], [x - 26, y - 16], [x - 30, y]], '#3b2340', 15);
    limb(g, [[x + 10, y - 38], [x + 24, y - 20], [x + 26, y]], '#3b2340', 15);
    g.rect(x - 22, y - 74 + bob, 42, 44, 14, '#fdf7ea', '#2a1420', 3); g.rect(x - 22, y - 46 + bob, 42, 8, 2, '#2f7bff');
    oval(c, hx - 24, hy - 20, 11, 15, '#c9502e', -0.6); oval(c, hx + 22, hy - 22, 11, 15, '#c9502e', 0.6);
    oval(c, hx - 23, hy - 19, 5, 8, '#fff1dd', -0.6); oval(c, hx + 21, hy - 21, 5, 8, '#fff1dd', 0.6);
    oval(c, hx, hy, 30, 26, '#d9602f'); oval(c, hx + 8, hy + 10, 18, 13, '#fff1dd'); oval(c, hx - 12, hy - 8, 7, 5, '#fff1dd'); oval(c, hx + 15, hy - 9, 7, 5, '#fff1dd');
    g.rect(hx - 29, hy - 19, 58, 8, 3, '#2f7bff'); limb(g, [[hx - 28, hy - 15], [hx - 46, hy - 10 + bob * 2]], '#2f7bff', 5);
    if (pose === 'hurt') { g.text(hx + 1, hy + 1, '×', 17, '#2a1420'); g.text(hx + 19, hy + 1, '×', 17, '#2a1420'); } else { g.circle(hx + 1, hy, 4, '#2a1420'); g.circle(hx + 19, hy, 4, '#2a1420'); g.circle(hx + 2, hy - 1.5, 1.4, '#fff'); g.circle(hx + 20, hy - 1.5, 1.4, '#fff'); }
    g.circle(hx + 12, hy + 7, 4, '#2a1420');
    if (pose === 'strike') { limb(g, [[x + 4, y - 62], [x + 42, y - 62], [x + 82, y - 64]], '#d9602f', 14); g.circle(x + 86, y - 64, 12, '#fff1dd', '#2a1420', 3); }
    else if (pose === 'guard') {
      limb(g, [[x, y - 58], [x + 36, y - 50], [x + 36, y - 84]], '#d9602f', 14); g.circle(x + 36, y - 88, 11, '#fff1dd', '#2a1420', 3);
      g.glow('#6fe3ff', 20); c.strokeStyle = '#bff3ff'; c.lineWidth = 6; c.beginPath(); c.arc(x + 14, y - 70, 52, -0.95, 0.95); c.stroke(); g.glow();
    } else { limb(g, [[x + 6, y - 60], [x + 32, y - 48 + bob], [x + 40, y - 68 + bob]], '#d9602f', 13); g.circle(x + 40, y - 70 + bob, 10, '#fff1dd', '#2a1420', 3); }
  }
  function rival(g, i, x, y, st, k) {
    var c = g.ctx, bob = Math.sin(g.t * 5 + 1) * 3, lean = st === 'wind' || st === 'feint' ? 14 : st === 'swing' ? -44 : st === 'open' ? 12 : 0;
    var bx = x + lean, hx = bx - 6, hy = y - 108 + bob + (st === 'open' ? 12 : 0);
    oval(c, x, y + 4, 56, 10, 'rgba(0,0,0,.25)');
    var skin = ['#8d5a48', '#ffffff', '#6fae5c'][i], dark = ['#5c352b', '#d5d9e8', '#3f7a3a'][i];
    var leg = ['#5c352b', '#ff9a1f', '#3f7a3a'][i];
    limb(g, [[bx - 12, y - 38], [x - 28, y - 16], [x - 24, y]], leg, 15); limb(g, [[bx + 14, y - 38], [x + 30, y - 18], [x + 28, y]], leg, 15);
    if (i === 0) { oval(c, bx, y - 62 + bob, 40, 40, skin); g.rect(bx - 38, y - 52 + bob, 76, 13, 4, '#2b2b36'); }
    else if (i === 1) { oval(c, bx + 4, y - 58 + bob, 32, 36, skin); g.rect(bx - 26, y - 50 + bob, 60, 11, 4, '#8a3ffc'); limb(g, [[bx - 4, y - 78 + bob], [hx + 4, hy + 16]], skin, 20); }
    else { oval(c, bx + 12, y - 66 + bob, 44, 46, '#8c6b3f'); oval(c, bx + 18, y - 68 + bob, 30, 34, '#b08a52'); g.line([[bx + 18, y - 102], [bx + 18, y - 34]], '#8c6b3f', 3); g.line([[bx - 10, y - 68], [bx + 46, y - 68]], '#8c6b3f', 3); oval(c, bx - 8, y - 58 + bob, 26, 34, '#e8d9a0'); g.rect(bx - 34, y - 46 + bob, 52, 10, 3, '#d62f3f'); }
    if (i === 0) {
      g.poly([[hx - 30, hy - 12], [hx - 36, hy - 40], [hx - 10, hy - 24]], dark); g.poly([[hx + 30, hy - 12], [hx + 36, hy - 40], [hx + 10, hy - 24]], dark);
      oval(c, hx, hy, 33, 28, skin); oval(c, hx - 8, hy + 10, 20, 14, '#e09a8a'); g.circle(hx - 15, hy + 9, 4, '#5c2a24'); g.circle(hx - 2, hy + 9, 4, '#5c2a24');
      g.poly([[hx - 28, hy + 14], [hx - 34, hy - 1], [hx - 21, hy + 10]], '#fff8e0'); g.poly([[hx + 9, hy + 16], [hx + 18, hy + 1], [hx + 14, hy + 19]], '#fff8e0');
    } else if (i === 1) {
      oval(c, hx, hy, 24, 23, skin); g.poly([[hx - 18, hy - 2], [hx - 48, hy + 8], [hx - 18, hy + 16]], '#ff9a1f', '#7a3d00', 2); g.line([[hx - 20, hy + 7], [hx - 42, hy + 8]], '#7a3d00', 2);
      g.rect(hx - 18, hy - 36, 36, 9, 2, '#26223a'); g.poly([[hx - 26, hy - 35], [hx, hy - 46], [hx + 26, hy - 35], [hx, hy - 27]], '#26223a'); g.line([[hx + 14, hy - 36], [hx + 28, hy - 20]], '#ffd34d', 3);
    } else {
      oval(c, hx, hy, 29, 25, skin); oval(c, hx - 6, hy + 20, 12, 17, '#f4f4f4'); g.line([[hx - 26, hy - 14], [hx - 6, hy - 11]], '#f4f4f4', 6); g.line([[hx + 24, hy - 14], [hx + 4, hy - 11]], '#f4f4f4', 6);
    }
    var ex = hx - (i === 1 ? 6 : 12), ey = hy - 6, ink = '#20101c';
    if (st === 'open') { g.text(ex, ey, '×', 18, ink); g.text(ex + 18, ey, '×', 18, ink); for (var j = 0; j < 3; j++) { var a = g.t * 6 + j * 2.1; star(g, hx + Math.cos(a) * 34, hy - 36 + Math.sin(a) * 9, 7, '#ffe45e'); } }
    else { g.circle(ex, ey, 5.5, '#fff'); g.circle(ex + 17, ey, 5.5, '#fff'); g.circle(ex - 1, ey, 2.8, ink); g.circle(ex + 16, ey, 2.8, ink); g.line([[ex - 7, ey - 10], [ex + 5, ey - 6]], ink, 3); g.line([[ex + 24, ey - 10], [ex + 12, ey - 6]], ink, 3); }
    var fist = ['#e09a8a', '#ffffff', '#8fce77'][i], fx, fy;
    if (st === 'wind' || st === 'feint') { fx = bx + 46; fy = y - 100; g.glow('#ff3b3b', 16 + k * 14); }
    else if (st === 'swing') { fx = bx - 84; fy = y - 66; }
    else if (st === 'open') { fx = bx - 40; fy = y - 18; }
    else { fx = bx - 42; fy = y - 74 + bob; }
    limb(g, [[bx - 16, y - 68 + bob], [(bx + fx) / 2 - 6, (y - 56 + fy) / 2 + 8], [fx, fy]], skin, 15); g.circle(fx, fy, 14, fist, '#2a1420', 3); g.glow();
  }
  function star(g, x, y, r, col) { var p = [], i; for (i = 0; i < 10; i++) { var a = i * TAU / 10 - 1.57, q = i % 2 ? r * 0.45 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } g.poly(p, col); }
  Arcade.game({
    id: 'dojo-duel', title: 'Dojo Duel', accent: '#ff7a45', label: 'Score', lives: 5, cap: 165,
    how: 'Hold to block. When your rival is dizzy, tap to strike!',
    init: function (g) { g.s = { i: -1, pose: 0, poseT: 0, guard: 1, broke: 0, cool: 0, hits: 0, fx: null }; next(g); },
    update: function (g, dt) {
      var s = g.s, f = FOES[s.i], gy = g.H - 170;
      s.tm -= dt; s.cool -= dt; s.poseT -= dt; s.broke -= dt; if (s.fx) { s.fx.t -= dt; if (s.fx.t <= 0) s.fx = null; }
      var holding = g.pointer.down && g.pointer.dur > 0.02 || g.pointer.down;
      s.blocking = holding && s.broke <= 0 && s.poseT <= 0;
      if (s.blocking) { s.guard -= dt / 2.4; if (s.guard <= 0) { s.broke = 1.1; s.blocking = false; g.msg('Arms tired! Let go', 1); g.sfx('bad'); } }
      else s.guard = Math.min(1, s.guard + dt * 0.9);
      s.cheer = Math.max(0, (s.cheer || 0) - dt);
      if (s.shot && (s.shot.t += dt) >= s.shot.dur) {
        s.shot = null;
        if (s.blocking) { g.add(25, 150, gy - 100, '#9deaff'); g.burst(150, gy - 60, '#9deaff', 12); g.sfx('good'); s.fx = { x: 160, y: gy - 120, t: 0.3, text: 'CLINK!' }; }
        else { s.poseT = 0.35; s.pose = 'hurt'; s.fx = { x: 120, y: gy - 100, t: 0.35, text: 'BONK!' }; g.hurt(120, gy - 80); }
      }
      if (s.tm > 0) return;
      if (s.st === 'toss') { if (!s.shot) { s.st = 'ready'; s.tm = g.rnd(0.1, 0.3); } return; }
      if (s.st === 'intro') rest(g);
      else if (s.st === 'swing') { if (s.chain > 0) { s.chain--; s.st = 'wind'; s.tm = s.windFull = f.wind * 0.75; g.sfx(440); g.pop(286, gy - 205, 'Again!', '#ffd34d'); } else rest(g); }
      else if (s.st === 'ready') {
        if (g.rnd() < f.feint && !s.feinted) { s.st = 'feint'; s.tm = f.wind * 0.55; s.feinted = true; }
        else { s.st = 'wind'; s.tm = s.windFull = f.wind; s.feinted = false; s.chain = g.rnd() < f.combo ? (s.i === 2 && g.rnd() < 0.4 ? 2 : 1) : 0; g.sfx(330); }
      } else if (s.st === 'feint') { s.st = 'ready'; s.tm = 0.15; }
      else if (s.st === 'wind') {
        if (s.blocking && s.chain > 0) { s.st = 'swing'; s.tm = 0.25; s.guard = Math.min(1, s.guard + 0.2); s.fx = { x: 172, y: gy - 138, t: 0.3, text: 'CLANG!' }; g.add(50); g.burst(172, gy - 50, '#9deaff', 12); g.shake(4); g.sfx('good'); }
        else if (s.blocking) { s.st = 'open'; s.tm = 1.45; s.hits = 0; s.cheer = 0.6; s.guard = Math.min(1, s.guard + 0.35); s.fx = { x: 172, y: gy - 138, t: 0.55, text: 'BLOCK!' }; g.add(50); g.burst(172, gy - 30, '#9deaff', 18); g.shake(6); g.sfx('good'); }
        else { s.chain = 0; s.st = 'swing'; s.tm = 0.45; s.poseT = 0.45; s.pose = 'hurt'; s.fx = { x: 130, y: gy - 100, t: 0.4, text: 'BONK!' }; g.hurt(120, gy - 80); }
      } else if (s.st === 'open') rest(g);
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, f = FOES[s.i], gy = H - 170, i, x;
      c.fillStyle = g.grad(0, gy, f.sky[0], f.sky[1]); c.fillRect(-10, -10, 380, H + 20);
      g.circle(268, gy - 250, 46, s.i === 2 ? '#fdf6d8' : '#fff0a8');
      g.poly([[-20, gy - 40], [80, gy - 215], [190, gy - 40]], 'rgba(70,40,110,.38)'); g.poly([[110, gy - 40], [250, gy - 180], [390, gy - 40]], 'rgba(70,40,110,.52)');
      g.poly([[55, gy - 171], [80, gy - 215], [107, gy - 171], [92, gy - 180], [80, gy - 168], [68, gy - 180]], '#fff');
      [[30, 150, 1], [250, 210, 0.7], [150, 265, 0.85]].forEach(function (cl) { var cx = (cl[0] + g.t * 7 * cl[2]) % 460 - 60, cy = cl[1], k = cl[2], col = 'rgba(255,240,235,.5)'; g.circle(cx, cy, 16 * k, col); g.circle(cx + 20 * k, cy - 7 * k, 21 * k, col); g.circle(cx + 42 * k, cy, 15 * k, col); g.rect(cx, cy, 42 * k, 16 * k, 6, col); });
      /* kites, birds and (at night) fireworks fill the sky */
      if (s.i === 2) for (i = 0; i < 3; i++) { var ph = (g.t * 0.55 + i * 0.33) % 1, fx0 = 70 + i * 110, fy0 = 140 + (i % 2) * 70; for (var q = 0; q < 14; q++) { var an = q * TAU / 14; c.globalAlpha = 1 - ph; g.circle(fx0 + Math.cos(an) * ph * 62, fy0 + Math.sin(an) * ph * 62 + ph * ph * 22, 3, ['#ffe45e', '#ff7ad0', '#7ff3ff'][i]); } c.globalAlpha = 1; }
      else [[70, 170, '#e8405a', '#ffd34d'], [292, 205, '#2f7bff', '#fff1dd']].forEach(function (kt, n) { var kx = kt[0] + Math.sin(g.t * 1.3 + n * 2) * 22, ky = kt[1] + Math.sin(g.t * 2.1 + n) * 10; g.line([[kx, ky + 22], [kx + (n ? 20 : -20), gy - 100]], 'rgba(60,20,50,.35)', 1); g.poly([[kx, ky - 24], [kx + 18, ky], [kx, ky + 22], [kx - 18, ky]], kt[2], '#3a1c28', 2); g.poly([[kx, ky - 24], [kx + 18, ky], [kx, ky]], kt[3]); for (var q = 1; q < 5; q++) g.circle(kx + Math.sin(g.t * 6 + q) * 5, ky + 22 + q * 9, 3, q % 2 ? kt[3] : kt[2]); });
      for (i = 0; i < 4; i++) { var bx = (g.t * 34 + i * 26) % 440 - 40, by = 245 + (i % 2) * 14 + Math.sin(g.t + i) * 8, fl = Math.sin(g.t * 9 + i) * 5; g.line([[bx - 8, by - fl], [bx, by], [bx + 8, by - fl]], 'rgba(50,20,60,.7)', 2); }
      for (i = 0; i < 3; i++) { var py0 = gy - 92 - i * 36, w0 = 42 - i * 8; g.rect(188 - w0 / 2, py0 - 30, w0, 30, 0, '#7a2f48'); g.poly([[188 - w0, py0 - 24], [188 - w0 * 0.55, py0 - 38], [188 + w0 * 0.55, py0 - 38], [188 + w0, py0 - 24]], '#2f1f3d'); g.rect(183, py0 - 20, 10, 14, 4, '#ffd98a'); }
      g.line([[188, gy - 202], [188, gy - 220]], '#2f1f3d', 3);
      g.rect(-10, gy - 80, 380, 66, 0, '#5a2a3c'); for (x = 0; x < 360; x += 45) g.rect(x + 5, gy - 72, 35, 50, 3, '#f8e2bd');
      for (x = 0; x < 360; x += 45) { g.line([[x + 22, gy - 72], [x + 22, gy - 22]], '#8d5240', 2); g.line([[x + 5, gy - 47], [x + 40, gy - 47]], '#8d5240', 2); }
      g.poly([[-20, gy - 74], [10, gy - 100], [350, gy - 100], [380, gy - 74]], '#2f1f3d');
      [34, 326].forEach(function (lx, n) { var sw = Math.sin(g.t * 2 + n) * 4; g.line([[lx, gy - 190], [lx + sw, gy - 156]], '#3a1c28', 2); g.glow('#ff8a3d', 18); g.rect(lx + sw - 14, gy - 156, 28, 36, 13, '#ff5a36'); g.glow(); g.rect(lx + sw - 9, gy - 160, 18, 6, 2, '#3a1c28'); g.rect(lx + sw - 9, gy - 122, 18, 6, 2, '#3a1c28'); });
      /* students on the wall, hopping when you land a hit */
      for (i = 0; i < 7; i++) { var sx = 30 + i * 50, hop = s.cheer > 0 ? Math.abs(Math.sin(g.t * 11 + i)) * 12 : Math.sin(g.t * 3 + i) * 2, sy = gy - 104 - hop, col = ['#f2b48a', '#cfd8ff', '#ffd98a', '#a8e08a', '#ffb3d9', '#c9a2ff', '#9fe0ff'][i]; g.rect(sx - 10, sy + 6, 20, 16 + hop, 8, '#fdf7ea'); g.circle(sx - 9, sy - 10, 5, col); g.circle(sx + 9, sy - 10, 5, col); g.circle(sx, sy, 12, col); g.rect(sx - 12, sy - 7, 24, 4, 2, i % 2 ? '#e8405a' : '#2f7bff'); g.circle(sx - 4, sy, 1.8, '#2a1420'); g.circle(sx + 4, sy, 1.8, '#2a1420'); if (s.cheer > 0) { g.circle(sx, sy + 5, 3, '#2a1420'); g.line([[sx - 9, sy + 10], [sx - 17, sy - 4]], col, 4); g.line([[sx + 9, sy + 10], [sx + 17, sy - 4]], col, 4); } }
      g.rect(-10, gy - 82, 380, 6, 3, '#2f1f3d');
      c.fillStyle = g.grad(gy - 14, H, '#c98a52', '#6d3f26'); c.fillRect(-10, gy - 14, 380, H - gy + 24);
      for (i = -4; i <= 4; i++) g.line([[180 + i * 44, gy - 14], [180 + i * 110, H]], 'rgba(60,25,10,.35)', 2);
      for (i = 0; i < 4; i++) g.line([[0, gy + i * i * 14 + 8], [360, gy + i * i * 14 + 8]], 'rgba(60,25,10,.25)', 2);
      for (i = 0; i < 14; i++) { var px = (i * 83 + g.t * (18 + i % 5 * 6)) % 400 - 20, py = (i * 61 + g.t * (30 + i % 3 * 10)) % gy; c.fillStyle = 'rgba(255,205,225,.85)'; c.beginPath(); c.ellipse(px, py, 5, 3, g.t * 2 + i, 0, TAU); c.fill(); }
      /* ring mat, banners and drum */
      c.beginPath(); c.ellipse(180, gy + 28, 170, 34, 0, 0, TAU); c.fillStyle = 'rgba(190,40,60,.45)'; c.fill(); c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.stroke();
      [12, 348].forEach(function (bx0, n) { var sw = Math.sin(g.t * 2.4 + n * 2) * 4; g.line([[bx0, gy - 96], [bx0, gy + 14]], '#3a1c28', 4); g.poly([[bx0 - 11, gy - 96], [bx0 + 11, gy - 96], [bx0 + 11 + sw, gy - 36], [bx0 + sw, gy - 48], [bx0 - 11 + sw, gy - 36]], n ? '#2f7bff' : '#e8405a', '#3a1c28', 2); star(g, bx0 + sw * 0.4, gy - 72, 7, '#ffe45e'); });
      var k = s.st === 'wind' ? 1 - s.tm / s.windFull : 0;
      var lunge = s.poseT > 0 && s.pose === 'strike' ? 34 : s.poseT > 0 ? -16 : 0;
      [[96 + lunge, function (x) { hero(g, x, gy + 26, s.poseT > 0 ? s.pose : s.blocking ? 'guard' : 'idle'); }], [262 + (s.st === 'open' && s.poseT > 0 ? 10 : 0), function (x) { rival(g, s.i, x, gy + 26, s.st === 'toss' ? 'swing' : s.st, k); }]].forEach(function (d) {
        c.save(); c.translate(d[0], gy + 26); c.scale(1.18, 1.18); c.translate(-d[0], -(gy + 26)); d[1](d[0]); c.restore();
      });
      if (s.shot) { var u = s.shot.t / s.shot.dur, ix = 224 - u * 100, iy = gy - 70 - Math.sin(u * Math.PI) * 120; g.circle(ix + 16, iy - 4, 5, 'rgba(255,255,255,.35)'); g.circle(ix + 27, iy - 7, 3, 'rgba(255,255,255,.2)'); thrown(g, f.item, ix, iy); }
      if (s.st === 'wind' || s.st === 'feint') {
        var real = s.st === 'wind';
        g.circle(286, gy - 160, 25, real ? '#ff2f45' : '#ffd34d', '#fff', 4); g.text(286, gy - 159, real ? '!' : '?', 32, real ? '#fff' : '#5a3a00');
        if (real) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(286, gy - 160, 33, -1.57, -1.57 + TAU * (1 - k)); c.stroke(); }
      }
      if (s.fx) { star(g, s.fx.x, s.fx.y, 42, '#fff36b'); g.text(s.fx.x, s.fx.y, s.fx.text, 17, '#8a1c2c'); }
      /* rival health */
      g.text(180, 80, f.name + '  (' + (s.i + 1) + ' of 3)', 15, '#2a1024'); g.rect(70, 92, 220, 14, 7, 'rgba(30,10,30,.55)'); g.rect(72, 94, 216 * s.hp / f.hp, 10, 5, '#ffdf3d');
      var hint = s.st === 'open' ? 'TAP TAP to strike!' : s.st === 'wind' ? 'HOLD to block!' : s.st === 'toss' ? 'HOLD! Incoming!' : s.st === 'feint' ? 'Fake? Wait…' : 'Get ready…';
      g.rect(62, gy + 58, 236, 40, 20, s.st === 'open' ? '#ffdf3d' : s.st === 'wind' || s.st === 'toss' ? '#ff2f45' : 'rgba(30,10,30,.65)');
      g.text(180, gy + 79, hint, 19, s.st === 'open' ? '#4a2200' : '#fff');
      g.text(100, gy + 116, 'Guard', 13, '#ffe9cf'); g.rect(130, gy + 110, 140, 12, 6, 'rgba(0,0,0,.4)'); g.rect(132, gy + 112, 136 * Math.max(0, s.guard), 8, 4, s.broke > 0 ? '#ff5566' : '#6fe3ff');
    },
    up: function (g, p) {
      var s = g.s, f = FOES[s.i], gy = g.H - 170;
      if (p.dur > 0.25 || s.cool > 0 || s.st === 'intro') return;
      s.pose = 'strike'; s.poseT = 0.14; s.cool = 0.16;
      if (s.st === 'open') {
        s.hp--; s.hits++; s.cheer = 0.8; g.add(100, 230, gy - 150, '#fff'); if (s.hits > 1) g.pop(232, gy - 180, s.hits + ' HITS!', '#ffd34d'); g.burst(210, gy - 70, '#ffdf3d', 18); g.shake(8); g.sfx('boom'); s.fx = { x: 204, y: gy - 66, t: 0.22, text: ['POW!', 'WHAM!', 'BOP!', 'ZING!', 'KAPOW!'][(s.hits - 1) % 5] };
        if (s.hp <= 0) {
          g.add(500, 250, gy - 180, '#ffd34d'); g.burst(262, gy - 80, '#fff', 40);
          if (s.i === 2) { g.win('You are the dojo champion!'); return; }
          g.lives = Math.min(5, g.lives + 2); next(g);
        } else if (s.hits >= 5) { rest(g); }
      } else { s.cool = 0.5; g.sfx('bad'); g.pop(200, gy - 130, 'Guarded!', '#fff'); }
    },
    bot: function (g, point) {
      var s = g.s, p = g.pointer;
      if ((s.st === 'wind' && s.tm < s.windFull - 0.25) || (s.shot && s.shot.t > 0.35)) { if (!p.down) point('down', 180, 500); }
      else if (s.st === 'open') { if (p.down) point('up', 180, 500); else if (s.cool <= 0 && s.tm < 1.05) { point('down', 180, 500); point('up', 180, 500); } }
      else if (p.down && s.st !== 'wind' && !s.shot) point('up', 180, 500);
    }
  });
})();
