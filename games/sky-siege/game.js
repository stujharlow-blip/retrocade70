/* Sky Siege: 1990s vertical space shooter. Drag to fly (you fire while touching). Six squadrons and their outriders, then the Jelly Queen. */
(function () {
  var TAU = Math.PI * 2;
  var WAVES = [
    { rows: ['.ppp.', 'ppppp', 'ppppp'], name: 'Scout Wing', rocks: 0, darts: 4 },
    { rows: ['p.p.p', 'ppppp', 'ppppp'], name: 'Night Swarm', rocks: 0, darts: 6 },
    { rows: ['s.s.s', 'ppppp', 'ppppp'], name: 'Saucer Parade', rocks: 2, darts: 6 },
    { rows: ['c.c.c', 'ppppp', 'ps.sp'], name: 'Shell Guard', rocks: 3, darts: 6 },
    { rows: ['s.c.s', 'ppppp', 'pcpcp', '.ppp.'], name: 'Meteor Run', rocks: 6, darts: 4 },
    { rows: ['.ccc.', 'cscsc', 'ppppp', 'ppppp'], name: 'Royal Escort', rocks: 2, darts: 8 }
  ];
  function spawn(g) {
    var s = g.s; s.wave++;
    if (s.wave >= WAVES.length) { s.boss = { x: 180, y: -90, hp: 150, max: 150, t: 0, hit: 0, add: 3 }; g.msg('The Jelly Queen!', 1.8); return; }
    g.msg(WAVES[s.wave].name, 1.4);
    s.darts = WAVES[s.wave].darts; s.rocks = WAVES[s.wave].rocks; s.side = 1.6; s.rockT = 1;
    WAVES[s.wave].rows.forEach(function (row, r) {
      for (var i = 0; i < 5; i++) if (row[i] !== '.') s.foes.push({ kind: row[i], hp: row[i] === 'c' ? 3 : row[i] === 's' ? 2 : 1, sx: 60 + i * 60, sy: 108 + r * 40, x: i < 3 ? -30 : 390, y: 60 + r * 20, delay: r * 0.2 + i * 0.06, dive: 0, hit: 0, ph: g.rnd(TAU) });
    });
  }
  function shot(g, x, y, speed, spread) {
    var s = g.s, a = Math.atan2(s.y - y, s.x - x) + (spread || 0);
    s.bad.push({ x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  }
  function hash(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
  function blast(g, x, y, col, r) { g.s.rings.push({ x: x, y: y, t: 0, r: r, col: col }); g.burst(x, y, col, 14); g.burst(x, y, '#fff3a8', 6); }
  function drop(g, x, y) { var s = g.s; s.kills++; if (s.kills % 9 === 4) s.drops.push({ x: x, y: y, k: s.kills % 18 === 4 ? 'T' : 'S' }); }
  function rock(g, a) {
    var c = g.ctx, i, p = []; for (i = 0; i < 9; i++) { var an = a.a + i * TAU / 9, q = a.r * (0.78 + hash(a.seed + i) * 0.34); p.push([a.x + Math.cos(an) * q, a.y + Math.sin(an) * q]); }
    g.poly(p, a.hit > 0 ? '#fff' : '#8a6f8f', '#4a3560', 3); g.circle(a.x - a.r * 0.3, a.y - a.r * 0.25, a.r * 0.22, '#6a5075'); g.circle(a.x + a.r * 0.3, a.y + a.r * 0.2, a.r * 0.15, '#6a5075');
  }
  function ship(g, x, y, flame) {
    var c = g.ctx;
    g.glow('#37e6ff', 16); g.poly([[x - 6, y + 14], [x, y + 24 + flame], [x + 6, y + 14]], '#7ff3ff'); g.glow();
    g.poly([[x, y - 24], [x + 7, y - 6], [x + 22, y + 12], [x + 7, y + 8], [x + 6, y + 15], [x - 6, y + 15], [x - 7, y + 8], [x - 22, y + 12], [x - 7, y - 6]], '#e8ecff', '#4a57a8', 2);
    g.poly([[x - 22, y + 12], [x - 12, y], [x - 9, y + 9]], '#ff5d73'); g.poly([[x + 22, y + 12], [x + 12, y], [x + 9, y + 9]], '#ff5d73');
    c.fillStyle = '#2a8cff'; c.beginPath(); c.ellipse(x, y - 4, 4.5, 9, 0, 0, TAU); c.fill();
    g.circle(x - 1.5, y - 8, 1.8, '#fff');
  }
  function foe(g, f) {
    var c = g.ctx, x = f.x, y = f.y, w = Math.sin(g.t * 9 + f.ph) * 4, flash = f.hit > 0;
    if (f.kind === 'd') {
      var dc = flash ? '#fff' : '#5dffb0', d = f.vx > 0 ? 1 : -1;
      g.glow('#5dffb0', 12); g.poly([[x + d * 17, y], [x - d * 10, y - 12], [x - d * 3, y], [x - d * 10, y + 12]], dc, '#0f6a4a', 2); g.glow();
      g.line([[x - d * 8, y], [x - d * (24 + w), y]], 'rgba(150,255,210,.6)', 3); g.circle(x + d * 4, y, 3.5, '#10304a');
    } else if (f.kind === 's') {
      g.glow('#ffd34d', 10); c.fillStyle = flash ? '#fff' : '#b9c4ee'; c.beginPath(); c.ellipse(x, y + 3, 21, 8, 0, 0, TAU); c.fill(); g.glow();
      c.fillStyle = flash ? '#fff' : '#3fe0ff'; c.beginPath(); c.ellipse(x, y, 10, 11, 0, Math.PI, TAU); c.fill();
      g.circle(x - 3, y - 4, 2, '#10304a'); g.circle(x + 4, y - 4, 2, '#10304a');
      for (var j = -2; j <= 2; j++) g.circle(x + j * 8, y + 4, 2.4, (Math.floor(g.t * 8) + j + 8) % 3 ? '#ff57c2' : '#fff1a0');
    } else if (f.kind === 'p') {
      var col = flash ? '#fff' : '#ff57c2';
      g.poly([[x - 8, y - 2], [x - 20, y - 8 + w], [x - 16, y + 9 + w]], '#7b4dff'); g.poly([[x + 8, y - 2], [x + 20, y - 8 + w], [x + 16, y + 9 + w]], '#7b4dff');
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 12, 13, 0, 0, TAU); c.fill();
      g.circle(x, y - 2, 6, '#fff'); g.circle(x, y, 3, '#1b1040');
      g.line([[x - 5, y - 11], [x - 9, y - 18]], col, 2); g.line([[x + 5, y - 11], [x + 9, y - 18]], col, 2); g.circle(x - 9, y - 18, 2.5, '#ffd34d'); g.circle(x + 9, y - 18, 2.5, '#ffd34d');
    } else {
      var b = flash ? '#fff' : ['#ff6a3d', '#ff9b3d', '#3fd67a'][3 - f.hp] || '#3fd67a';
      for (var k = -1; k <= 1; k += 2) { g.line([[x + k * 12, y + 4], [x + k * 21, y + 10 + w * k], [x + k * 18, y + 17]], b, 3); g.circle(x + k * 19, y - 7 - w * 0.6, 6, b); g.poly([[x + k * 19, y - 7], [x + k * 16, y - 16], [x + k * 22, y - 15]], '#1a0c33'); }
      g.poly([[x - 16, y], [x - 9, y - 11], [x + 9, y - 11], [x + 16, y], [x + 9, y + 11], [x - 9, y + 11]], b, '#7a1f10', 2);
      g.circle(x - 5, y - 1, 3.5, '#fff'); g.circle(x + 5, y - 1, 3.5, '#fff'); g.circle(x - 5, y, 1.8, '#000'); g.circle(x + 5, y, 1.8, '#000');
    }
  }
  function queen(g, b) {
    var c = g.ctx, x = b.x, y = b.y, i, t = g.t;
    for (i = -3; i <= 3; i++) g.line([[x + i * 17, y + 14], [x + i * 19 + Math.sin(t * 4 + i) * 8, y + 36], [x + i * 18 + Math.sin(t * 4 + i + 1.5) * 10, y + 56]], i % 2 ? '#c75bff' : '#ff6fd0', 5);
    g.glow('#c75bff', 24); c.fillStyle = b.hit > 0 && Math.floor(g.t * 10) % 3 === 0 ? '#ffd6f6' : g.grad(y - 50, y + 20, '#ff9be6', '#7a2fd0');
    c.beginPath(); c.ellipse(x, y + 14, 66, 62, 0, Math.PI, TAU); c.closePath(); c.fill(); g.glow();
    for (i = -2; i <= 2; i++) g.circle(x + i * 25, y + 13, 9, '#a345e8');
    g.poly([[x - 22, y - 44], [x - 26, y - 66], [x - 11, y - 54], [x, y - 70], [x + 11, y - 54], [x + 26, y - 66], [x + 22, y - 44]], '#ffd34d', '#b5720a', 2);
    g.circle(x - 20, y - 14, 11, '#fff'); g.circle(x + 20, y - 14, 11, '#fff');
    var ex = g.clamp((g.s.x - x) / 30, -4, 4); g.circle(x - 20 + ex, y - 12, 5, '#2a0b52'); g.circle(x + 20 + ex, y - 12, 5, '#2a0b52');
    g.line([[x - 32, y - 30], [x - 12, y - 24]], '#3b0f66', 4); g.line([[x + 32, y - 30], [x + 12, y - 24]], '#3b0f66', 4);
    g.rect(70, 66, 220, 9, 4, 'rgba(255,255,255,.18)'); g.rect(70, 66, 220 * Math.max(0, b.hp) / b.max, 9, 4, '#ff6fd0');
  }
  Arcade.game({
    id: 'sky-siege', title: 'Sky Siege', accent: '#37e6ff', label: 'Score', lives: 4, cap: 160,
    how: 'Drag to fly. You fire while your thumb is down.',
    init: function (g) {
      var s = g.s = { rings: [], drops: [], rocksOn: [], darts: 0, rocks: 0, side: 2, rockT: 1, triple: 0, shield: 0, kills: 0, flip: 1, x: 180, y: g.H - 100, tx: 180, ty: g.H - 100, ax: 180, ay: g.H - 100, gun: 0, shots: [], bad: [], foes: [], wave: -1, boss: null, safe: 0, fire: 2.2, dive: 3.5, gap: 0.3, stars: [] };
      for (var i = 0; i < 90; i++) s.stars.push({ x: g.rnd(360), y: g.rnd(g.H), z: i % 3 });
    },
    update: function (g, dt) {
      var s = g.s, H = g.H, b = s.boss;
      s.stars.forEach(function (p) { p.y += (25 + p.z * 55) * dt; if (p.y > H) p.y -= H; });
      s.x += g.clamp(s.tx - s.x, -430 * dt, 430 * dt); s.y += g.clamp(s.ty - s.y, -430 * dt, 430 * dt);
      s.safe -= dt; s.triple -= dt; s.shield -= dt;
      s.rings = s.rings.filter(function (r) { r.t += dt; return r.t < 0.35; });
      if (s.wave >= 0 && !b) {
        /* outriders sweep in from the sides while the squadron holds */
        if (s.darts > 0 && (s.side -= dt) <= 0) { s.flip = -s.flip; var dy = g.rnd(H * 0.34, H * 0.48); for (var n = 0; n < 2 && s.darts > 0; n++, s.darts--) s.foes.push({ kind: 'd', hp: 1, x: s.flip > 0 ? -20 - n * 40 : 380 + n * 40, y: dy + n * 6, base: dy + n * 6, vx: s.flip * 120, delay: 0, dive: 0, hit: 0, ph: n }); s.side = 2.4; }
        if (s.rocks > 0 && (s.rockT -= dt) <= 0) { s.rocks--; s.rocksOn.push({ x: g.rnd(40, 320), y: -30, vx: g.rnd(-25, 25), vy: g.rnd(80, 130), r: g.rnd(15, 26), a: 0, seed: g.irnd(1, 99), hp: 4, hit: 0 }); s.rockT = 1.2; }
      }
      s.rocksOn = s.rocksOn.filter(function (a) {
        a.x += a.vx * dt; a.y += a.vy * dt; a.a += dt; a.hit -= dt;
        if (s.safe <= 0 && Math.hypot(a.x - s.x, a.y - s.y) < a.r + 9) { s.safe = 1.6; if (s.shield > 0) s.shield = 0; else g.hurt(s.x, s.y); blast(g, a.x, a.y, '#c9a8d8', a.r * 2); return false; }
        return a.hp > 0 && a.y < H + 30;
      });
      s.drops = s.drops.filter(function (d) {
        d.y += 95 * dt; d.x += g.clamp(s.x - d.x, -60 * dt, 60 * dt);
        if (Math.hypot(d.x - s.x, d.y - s.y) < 30) { if (d.k === 'T') { s.triple = 9; g.msg('Triple fire!', 1); } else { s.shield = 8; g.msg('Shield up!', 1); } g.add(100, d.x, d.y, '#8ff0ff'); g.sfx('coin'); return false; }
        return d.y < H + 20;
      });
      if ((s.gun -= dt) <= 0 && g.pointer.down) {
        s.gun = 0.18; g.sfx('shoot');
        if (s.triple > 0) [-1, 1].forEach(function (d) { s.shots.push({ x: s.x + d * 14, y: s.y - 6, vx: d * 120 }); });
        var double = s.wave >= 1;
        (double ? [-8, 8] : [0]).forEach(function (o) { s.shots.push({ x: s.x + o, y: s.y - 20 }); });
      }
      s.shots.forEach(function (o) { o.y -= 560 * dt; o.x += (o.vx || 0) * dt; });
      if (!s.foes.length && !b && (s.gap -= dt) <= 0) { spawn(g); s.gap = 0.35; s.fire = 1.8; s.dive = 3; }
      var sway = Math.sin(g.t * 0.9) * 26;
      s.foes.forEach(function (f) {
        f.hit -= dt;
        if (f.delay > 0) { f.delay -= dt; return; }
        if (f.kind === 'd') { f.x += f.vx * dt; f.y = f.base + Math.sin(f.x / 34 + f.ph) * 24; if ((f.vx > 0 && f.x > 400) || (f.vx < 0 && f.x < -40)) f.gone = true; }
        else if (f.dive === 1) {
          f.y += (150 + s.wave * 18) * dt; f.x += g.clamp(f.tx - f.x, -95 * dt, 95 * dt);
          if (f.y > H + 30) { f.dive = 0; f.y = -30; }
        } else { f.x += g.clamp(f.sx + sway - f.x, -240 * dt, 240 * dt); f.y += g.clamp(f.sy - f.y, -150 * dt, 150 * dt); }
      });
      s.foes = s.foes.filter(function (f) { return !f.gone; });
      var ready = s.foes.filter(function (f) { return f.delay <= 0 && !f.dive && f.kind !== 'd' && Math.abs(f.y - f.sy) < 2; });
      if (ready.length && (s.fire -= dt) <= 0) { var f = g.pick(ready); shot(g, f.x, f.y + 12, 165 + s.wave * 9, g.rnd(-0.08, 0.08)); if (f.kind === 's') shot(g, f.x, f.y + 12, 140, 0.35); s.fire = g.rnd(0.7, 1.2) - s.wave * 0.05; }
      if (ready.length && (s.dive -= dt) <= 0) { var d = g.pick(ready); d.dive = 1; d.tx = s.x; s.dive = g.rnd(1.7, 2.8) - s.wave * 0.13; }
      if (b) {
        if (b.y >= 150 && (b.add -= dt) <= 0) { b.add = 4; s.flip = -s.flip; for (var m = 0; m < 3; m++) s.foes.push({ kind: 'd', hp: 1, x: s.flip > 0 ? -20 - m * 36 : 380 + m * 36, y: 250, base: 250, vx: s.flip * 120, delay: 0, dive: 0, hit: 0, ph: m }); }
        b.t += dt; b.hit -= dt; b.y = Math.min(150, b.y + 90 * dt); b.x = 180 + Math.sin(b.t * 0.8) * 100;
        if (b.y >= 150 && (s.fire -= dt) <= 0) {
          var angry = b.hp < b.max / 2;
          (angry ? [-0.45, 0, 0.45] : [-0.28, 0.28]).forEach(function (a) { shot(g, b.x, b.y + 30, 160, a); });
          s.fire = angry ? 1.15 : 1.0;
        }
      }
      s.shots = s.shots.filter(function (o) {
        if (b && b.y >= 150 && Math.abs(o.x - b.x) < 62 && o.y < b.y + 12 && o.y > b.y - 50) {
          b.hp--; b.hit = 0.05; g.score += 10;
          if (b.hp <= 0) { g.burst(b.x, b.y - 20, '#ff9be6', 60); g.burst(b.x, b.y, '#ffd34d', 40); g.shake(16); g.sfx('boom'); g.add(1000, b.x, b.y, '#ffd34d'); s.boss = null; s.bad = []; g.win('The sky is yours, captain!'); }
          return false;
        }
        for (var j = 0; j < s.rocksOn.length; j++) { var a = s.rocksOn[j]; if (a.hp > 0 && Math.hypot(o.x - a.x, o.y - a.y) < a.r) { a.hit = 0.06; if (--a.hp <= 0) { blast(g, a.x, a.y, '#c9a8d8', a.r * 2.4); g.add(150, a.x, a.y, '#fff'); g.sfx('boom'); drop(g, a.x, a.y); } return false; } }
        for (var i = 0; i < s.foes.length; i++) {
          var f = s.foes[i];
          if (f.delay <= 0 && Math.abs(o.x - f.x) < 18 && Math.abs(o.y - f.y) < 17) {
            f.hp--; f.hit = 0.07;
            if (f.hp <= 0) { s.foes.splice(i, 1); blast(g, f.x, f.y, { p: '#ff57c2', c: '#ff9b3d', d: '#5dffb0', s: '#ffd34d' }[f.kind], f.kind === 'c' ? 46 : 32); drop(g, f.x, f.y); g.add({ p: 100, c: 250, d: 150, s: 200 }[f.kind], f.x, f.y, '#fff'); g.sfx('boom'); g.shake(3); }
            return false;
          }
        }
        return o.y > -20;
      });
      s.bad = s.bad.filter(function (o) {
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (s.shield > 0 && Math.hypot(o.x - s.x, o.y - s.y) < 30) { g.burst(o.x, o.y, '#8ff0ff', 6); return false; }
        if (s.safe <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 13) { s.safe = 1.6; g.hurt(s.x, s.y); return false; }
        return o.y < H + 10 && o.x > -10 && o.x < 370;
      });
      if (s.safe <= 0 && s.foes.some(function (f) { return f.delay <= 0 && Math.hypot(f.x - s.x, f.y - s.y) < 24; })) { s.safe = 1.6; if (s.shield > 0) s.shield = 0; else g.hurt(s.x, s.y); }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H;
      c.fillStyle = g.grad(0, H, '#070424', '#2a0f55'); c.fillRect(-10, -10, 380, H + 20);
      [[70, 190, 150, 'rgba(255,60,170,.16)'], [310, H * 0.62, 170, 'rgba(40,180,255,.15)']].forEach(function (n) {
        var r = c.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); r.addColorStop(0, n[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 360, H);
      });
      for (var n = 0; n < 12; n++) { var nx = hash(n) * 360, ny = (hash(n + 20) * H + g.t * 14) % (H + 120) - 60, q = c.createRadialGradient(nx, ny, 0, nx, ny, 60 + hash(n + 5) * 40); q.addColorStop(0, ['rgba(120,70,220,.2)', 'rgba(230,80,170,.14)', 'rgba(50,190,220,.13)'][n % 3]); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(nx - 100, ny - 100, 200, 200); }
      var my = (g.t * 5 + H * 0.45) % (H + 200) - 100; g.circle(46, my, 22, '#4fb5c8'); g.circle(40, my - 6, 14, '#7fd6e0'); g.circle(86, my - 24, 6, '#c9b6ff');
      s.stars.forEach(function (p) { c.fillStyle = ['#6a6ab0', '#aab4ff', '#fff'][p.z]; c.fillRect(p.x, p.y, p.z + 1, p.z === 2 ? 6 : p.z + 1); });
      var py = (g.t * 9 + 120) % (H + 240) - 120;
      g.circle(300, py, 46, '#e0784a'); g.circle(286, py - 14, 12, '#c45c38'); g.circle(316, py + 16, 8, '#c45c38');
      c.strokeStyle = '#ffd79a'; c.lineWidth = 5; c.beginPath(); c.ellipse(300, py, 74, 17, -0.3, -0.25, Math.PI + 0.25); c.stroke();
      /* drifting space-station debris and a passing comet */
      for (n = 0; n < 7; n++) { var rx = hash(n + 60) * 360, ry = (hash(n + 70) * H + g.t * (34 + n * 5)) % (H + 80) - 40; c.save(); c.translate(rx, ry); c.rotate(g.t * 0.3 + n); c.globalAlpha = 0.35; g.rect(-9, -5, 18, 10, 2, '#6a5aa8'); g.rect(-20, -2, 9, 4, 1, '#3a6ab0'); g.rect(11, -2, 9, 4, 1, '#3a6ab0'); c.restore(); }
      var ct = (g.t % 5) / 1.4; if (ct < 1) { var cx = 380 - ct * 440, cy = 120 + ct * 260; g.line([[cx + 60, cy - 36], [cx, cy]], 'rgba(160,220,255,.35)', 3); g.circle(cx, cy, 3, '#fff'); }
      s.rocksOn.forEach(function (a) { rock(g, a); });
      s.drops.forEach(function (d) { var col = d.k === 'T' ? '#ffd34d' : '#8ff0ff'; g.glow(col, 18); g.circle(d.x, d.y, 13 + Math.sin(g.t * 8) * 2, 'rgba(20,10,60,.85)', col, 3); g.glow(); g.text(d.x, d.y + 1, d.k === 'T' ? '⋔' : '◎', 16, col); });
      s.shots.forEach(function (o) { g.glow('#37e6ff', 10); g.rect(o.x - 2, o.y - 8, 4, 15, 2, '#c9fbff'); g.glow(); });
      s.foes.forEach(function (f) { if (f.delay <= 0) foe(g, f); });
      if (s.boss) queen(g, s.boss);
      s.rings.forEach(function (r) { var u = r.t / 0.35; c.globalAlpha = 1 - u; g.circle(r.x, r.y, r.r * u + 4, null, r.col, 4); g.circle(r.x, r.y, (1 - u) * r.r * 0.45, '#fff8d0'); c.globalAlpha = 1; });
      s.bad.forEach(function (o) { g.glow('#ffb020', 12); g.circle(o.x, o.y, 6, '#ffb020'); g.glow(); g.circle(o.x, o.y, 3, '#fff6c8'); });
      if (s.safe <= 0 || Math.floor(s.safe * 10) % 2) ship(g, s.x, s.y, Math.random() * 7);
      if (s.safe > 0) g.circle(s.x, s.y, 29, null, 'rgba(120,230,255,.5)', 2);
      if (s.shield > 0 && (s.shield > 2 || Math.floor(g.t * 8) % 2)) { g.glow('#8ff0ff', 16); g.circle(s.x, s.y, 32, 'rgba(140,240,255,.14)', '#8ff0ff', 3); g.glow(); }
      if (s.wave >= 0 && s.wave < WAVES.length) for (n = 0; n <= WAVES.length; n++) g.circle(132 + n * 16, 76, n === WAVES.length ? 6 : 4, n < s.wave ? '#37e6ff' : n === s.wave ? '#fff' : 'rgba(255,255,255,.22)');
      if (!g.pointer.down && !g.over) g.text(180, H - 40, 'Hold and drag to fly and fire', 15, '#aab4ff');
    },
    down: function (g) { g.s.ax = g.s.x; g.s.ay = g.s.y; },
    move: function (g, p) { if (!p.down) return; var s = g.s; s.tx = g.clamp(s.ax + p.dx * 1.3, 24, 336); s.ty = g.clamp(s.ay + p.dy * 1.3, g.H * 0.5, g.H - 56); },
    bot: function (g, point) {
      var s = g.s, p = g.pointer, H = g.H;
      if (!p.down) { point('down', 180, H - 100); return; }
      var goalX = s.x, t = s.drops[0] || s.boss || s.foes.filter(function (f) { return f.delay <= 0 && f.x > 10 && f.x < 350; }).sort(function (a, b) { return b.y - a.y; })[0];
      if (t) goalX = t.x;
      var y = H - 90, best = s.x, bs = -1e9;
      for (var x = 30; x <= 330; x += 20) {
        var v = -Math.abs(x - goalX) - Math.abs(x - s.x) * 0.3;
        s.bad.forEach(function (o) { for (var k = 0; k < 0.8; k += 0.1) if (Math.hypot(o.x + o.vx * k - x, o.y + o.vy * k - y) < 28) { v -= 600 * (1 - k); break; } });
        s.rocksOn.forEach(function (a) { if (Math.abs(a.x - x) < a.r + 22 && a.y > y - 170 && a.y < y + 30) v -= 500; });
        s.foes.forEach(function (f) { if (f.dive && Math.abs(f.x - x) < 40 && f.y > y - 180 && f.y < y + 20) v -= 500; });
        if (v > bs) { bs = v; best = x; }
      }
      point('move', p.sx + (best - s.ax) / 1.3, p.sy + (y - s.ay) / 1.3);
    }
  });
})();
