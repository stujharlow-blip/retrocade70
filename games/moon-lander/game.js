/* Soft Landing: hold to fire the engine; the lander leans toward your thumb. Five gentle touchdowns to win. */
(function () {
  var GRAV = 46, THRUST = 118, SAFE_V = 48, SAFE_H = 30, PADS = 5;
  var WIDTH = [96, 84, 72, 64, 56];
  var WORLDS = [
    { name: 'Sea of Calm', sky: ['#02030d', '#1a1140'], neb: 'rgba(90,70,220,.22)', neb2: 'rgba(200,80,160,.18)', planet: ['#3f8fe0', '#5fd08a'], hill: ['#2b2358', '#3b2f6c'], ground: '#6c6690', rim: '#d9d3f2', dust: '#cfc6e8', gem: ['#8ff0ff', '#c9a2ff'] },
    { name: 'Red Canyon', sky: ['#12040f', '#5a1c2c'], neb: 'rgba(255,120,60,.2)', neb2: 'rgba(255,60,90,.2)', planet: ['#e8a93a', '#f4cf7a'], hill: ['#5a2036', '#7a2c38'], ground: '#a94f3c', rim: '#ffb08a', dust: '#ffc0a0', gem: ['#ffd34d', '#ff8a5a'] },
    { name: 'Ice Ridge', sky: ['#02101f', '#14506a'], neb: 'rgba(60,255,200,.2)', neb2: 'rgba(80,160,255,.22)', planet: ['#c2577a', '#de7b93'], hill: ['#1d4a6a', '#2b6c8c'], ground: '#8fc4dc', rim: '#f0fdff', dust: '#e8fbff', gem: ['#ffffff', '#7ff3ff'] },
    { name: 'Crystal Flats', sky: ['#0a0220', '#3a1466'], neb: 'rgba(230,80,255,.24)', neb2: 'rgba(60,220,255,.18)', planet: ['#8a5ad8', '#ff9be6'], hill: ['#33165c', '#4a1f78'], ground: '#5a3f8c', rim: '#f0a8ff', dust: '#d9b6ff', gem: ['#ff6fd0', '#5dffb0'] },
    { name: 'Comet Harbor', sky: ['#020812', '#10382f'], neb: 'rgba(80,255,150,.18)', neb2: 'rgba(255,200,80,.14)', planet: ['#ff7a5a', '#ffd34d'], hill: ['#12352f', '#1c4a40'], ground: '#4a7a68', rim: '#baffd9', dust: '#c8ffe0', gem: ['#ffd34d', '#8ff0ff'] }
  ];
  function hash(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
  function level(g) {
    var s = g.s, n = s.n, w = WIDTH[n], floor = g.H - 56;
    var px = n % 2 ? g.rnd(40 + w / 2, 130) : g.rnd(230, 320 - w / 2), py = floor - g.rnd(0, 70 + n * 12);
    s.pad = { x: px, y: py, w: w, v: n >= 3 ? (n === 3 ? 18 : 28) : 0 };
    s.x = px < 180 ? g.rnd(250, 310) : g.rnd(50, 110); s.y = 170; s.vx = g.rnd(-12, 12); s.vy = 0; s.fuel = 100; s.state = 'fly'; s.wait = .7;
    s.ground = [];
    for (var x = 0; x <= 360; x += 24) s.ground.push([x, Math.min(g.H - 24, floor + g.rnd(-28, 22))]);
    /* star crystals hang along the glide path */
    s.gems = [1, 2, 3].map(function (k) { var u = k / 4; return [g.clamp(s.x + (px - s.x) * u + g.rnd(-26, 26), 24, 336), s.y + (py - s.y) * u + g.rnd(-20, 20), false]; });
  }
  function height(s, x) {
    var p = s.pad; if (Math.abs(x - p.x) <= p.w / 2) return p.y;
    var i = Math.max(0, Math.min(s.ground.length - 2, Math.floor(x / 24))), a = s.ground[i], b = s.ground[i + 1];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }
  function ship(g, x, y, lean, firing, fuel) {
    var c = g.ctx; c.save(); c.translate(x, y - 5); c.rotate(lean); c.scale(1.25, 1.25);
    if (firing) { var f = 18 + Math.sin(g.t * 60) * 6; g.glow('#ff9a2e', 18); g.poly([[-7, 9], [0, 12 + f], [7, 9]], '#ff8a1f'); g.glow(); g.poly([[-4, 9], [0, 9 + f * .6], [4, 9]], '#fff3a8'); }
    g.line([[-9, 6], [-17, 18]], '#cfd8ff', 3); g.line([[9, 6], [17, 18]], '#cfd8ff', 3); g.line([[-21, 18], [-13, 18]], '#ffd34d', 4); g.line([[13, 18], [21, 18]], '#ffd34d', 4);
    g.rect(-13, 1, 26, 11, 3, '#e8a93a', '#8a5a14', 2); g.circle(0, -7, 12, '#eef2ff', '#8f9ac9', 2); g.circle(0, -8, 6.5, '#2bd4ff'); g.circle(2, -10, 2, '#fff');
    g.line([[0, -19], [0, -26]], '#cfd8ff', 2); g.circle(0, -27, 2.8, Math.floor(g.t * 3) % 2 ? '#ff4d6d' : '#7a2233');
    c.restore();
  }
  function crash(g, why) { var s = g.s; s.state = 'crash'; s.wait = 1.4; g.burst(s.x, s.y, '#ffb347', 26); g.burst(s.x, s.y, '#cfd8ff', 14); g.msg(why, 1.2); g.hurt(s.x, s.y); }
  Arcade.game({
    id: 'moon-lander', title: 'Soft Landing', accent: '#38e8ff', label: 'Points', lives: 3,
    how: 'Hold to fire. The lander leans toward your thumb. Touch down slowly.',
    init: function (g) {
      var s = g.s = { n: 0 };
      s.stars = []; for (var i = 0; i < 80; i++) s.stars.push([g.rnd(0, 360), g.rnd(0, g.H - 120), g.rnd(.5, 1.6)]);
      level(g);
    },
    update: function (g, dt) {
      var s = g.s, p = s.pad, i = g.pointer;
      if (p.v) { p.x += p.v * dt; if (p.x > 352 - p.w / 2) p.v = -Math.abs(p.v); if (p.x < 8 + p.w / 2) p.v = Math.abs(p.v); }
      if (s.state !== 'fly') {
        if (s.state === 'down') s.x += p.v * dt;
        if ((s.wait -= dt) > 0) return;
        if (s.state === 'down') { if (s.n === PADS - 1) { g.win('Five soft landings. Ace pilot!'); return; } s.n++; }
        level(g); return;
      }
      if (s.wait > 0) { s.wait -= dt; return; }
      s.fire = i.down && s.fuel > 0; s.lean = 0;
      s.vy += GRAV * dt;
      if (s.fire) {
        var side = g.clamp((i.x - s.x) / 70, -1, 1); s.lean = side * .28;
        s.vy -= THRUST * dt; s.vx += side * 55 * dt; s.fuel = Math.max(0, s.fuel - 11 * dt);
        if ((s.hum = (s.hum || 0) - dt) <= 0) { g.sfx(70); s.hum = .12; }
      }
      s.vx *= 1 - .25 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      s.gems.forEach(function (m) { if (!m[2] && Math.hypot(m[0] - s.x, m[1] - (s.y - 6)) < 30) { m[2] = true; s.fuel = Math.min(100, s.fuel + 8); g.add(100, m[0], m[1], '#8ff0ff'); g.sfx('coin'); g.burst(m[0], m[1], '#8ff0ff', 12); } });
      if (s.fire) { var gy = height(s, s.x); s.puff = (s.puff || 0) - dt; if (gy - s.y < 90 && s.puff <= 0) { s.puff = 0.12; g.burst(s.x + g.rnd(-22, 22), gy - 3, WORLDS[s.n].dust, 3); } }
      if (s.x < 16) { s.x = 16; s.vx = Math.abs(s.vx) * .4; } if (s.x > 344) { s.x = 344; s.vx = -Math.abs(s.vx) * .4; }
      if (s.y < 150) { s.y = 150; s.vy = Math.max(0, s.vy); }
      var onPad = Math.abs(s.x - p.x) <= p.w / 2 - 8, floor = Math.min(height(s, s.x - 17), height(s, s.x), height(s, s.x + 17));
      if (s.y + 19 < floor) return;
      s.fire = false; s.lean = 0;
      if (!onPad) { crash(g, 'Missed the pad!'); return; }
      if (s.vy > SAFE_V) { crash(g, 'Too fast!'); return; }
      if (Math.abs(s.vx - p.v) > SAFE_H) { crash(g, 'Sliding sideways!'); return; }
      s.y = p.y - 19; s.state = 'down'; s.wait = 1.8;
      var soft = s.vy < 24, pts = 500 + Math.round(s.fuel) * 5 + (soft ? 250 : 0);
      g.add(pts, s.x, s.y - 40, '#8dffb0'); g.msg(soft ? 'Feather soft!' : 'Touchdown!', 1.3); g.sfx('good'); g.burst(s.x - 18, p.y, '#cfc6e8', 10); g.burst(s.x + 18, p.y, '#cfc6e8', 10);
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, p = s.pad, W = WORLDS[s.n], i, j;
      c.fillStyle = g.grad(0, H, W.sky[0], W.sky[1]); c.fillRect(0, 0, 360, H);
      [[70, 250, 190, W.neb], [300, H - 280, 180, W.neb2]].forEach(function (n) { var r = c.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); r.addColorStop(0, n[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 360, H); });
      s.stars.forEach(function (q) { c.globalAlpha = .4 + .5 * Math.abs(Math.sin(g.t + q[0])); g.circle(q[0], q[1], q[2], '#fff'); }); c.globalAlpha = 1;
      var sh = (g.t % 4) / .9; if (sh < 1) { var sx = 340 - sh * 260, sy = 140 + sh * 130; g.line([[sx + 46, sy - 23], [sx, sy]], 'rgba(255,255,255,.45)', 2); g.circle(sx, sy, 2.5, '#fff'); }
      /* a different planet hangs over every landing */
      var px = [278, 84, 270, 96, 190][s.n], py = [220, 250, 290, 215, 240][s.n], pr = [40, 58, 34, 70, 50][s.n];
      g.glow(W.planet[1], 30); g.circle(px, py, pr, W.planet[0]); g.glow();
      c.save(); c.beginPath(); c.arc(px, py, pr, 0, g.TAU); c.clip();
      for (i = 0; i < 6; i++) { c.beginPath(); c.ellipse(px + Math.sin(i * 2.3 + g.t * .12) * pr * .7, py - pr + i * pr * .38, pr * (.35 + (i % 3) * .2), pr * .1, .2, 0, g.TAU); c.fillStyle = W.planet[1]; c.fill(); }
      g.circle(px + pr * .45, py + pr * .25, pr, 'rgba(0,0,20,.32)'); c.restore();
      if (s.n % 2 === 0) { c.beginPath(); c.ellipse(px, py + 3, pr * 1.7, pr * .36, -.25, -.3, Math.PI + .3); c.strokeStyle = 'rgba(255,214,140,.8)'; c.lineWidth = 4; c.stroke(); }
      /* drifting satellite and boulders */
      var ox = (g.t * 14 + 40) % 460 - 50, oy = H * .5 + Math.sin(g.t * .6) * 14;
      g.rect(ox - 30, oy - 5, 18, 10, 2, '#3f6fd0', '#9fc0ff', 1); g.rect(ox + 12, oy - 5, 18, 10, 2, '#3f6fd0', '#9fc0ff', 1); g.line([[ox - 12, oy], [ox + 12, oy]], '#cfd8ff', 2); g.circle(ox, oy, 8, '#d9d3f2', '#6660a0', 2); g.circle(ox, oy, 2.5, Math.floor(g.t * 3) % 2 ? '#ff4d6d' : '#fff');
      for (i = 0; i < 5; i++) { var bx = (hash(i + s.n) * 420 + g.t * (3 + i)) % 420 - 30, by = 200 + hash(i * 3 + s.n) * (H - 460), br = 5 + hash(i + 9) * 9; g.circle(bx, by, br, W.hill[1]); g.circle(bx - br * .3, by - br * .3, br * .4, W.hill[0]); }
      [[W.hill[0], 205, 1.0, 46], [W.hill[1], 125, 2.3, 34]].forEach(function (L) { var pts = [[0, H]]; for (i = 0; i <= 12; i++) pts.push([i * 30, H - L[1] + Math.sin(i * 2.1 + L[2] + s.n) * L[3] + (i % 2) * 18]); pts.push([360, H]); g.poly(pts, L[0]); });
      /* far moon base: domes, windows, radio dish */
      var by0 = H - 112, bx0 = s.n % 2 ? 236 : 70;
      [[0, 24], [38, 17], [-32, 13]].forEach(function (d, k) { var x = bx0 + d[0]; c.beginPath(); c.arc(x, by0 + 10, d[1], Math.PI, g.TAU); c.fillStyle = 'rgba(170,200,255,.35)'; c.fill(); c.strokeStyle = '#aeb8e8'; c.lineWidth = 2; c.stroke(); g.rect(x - d[1] - 2, by0 + 9, d[1] * 2 + 4, 14, 3, '#4a4478'); for (j = -1; j <= 1; j++) g.rect(x + j * d[1] * .55 - 2.5, by0 + 13, 5, 5, 1, (j + k + Math.floor(g.t)) % 4 ? '#ffd98a' : '#8ff0ff'); });
      g.line([[bx0 + 62, by0 + 18], [bx0 + 62, by0 - 26]], '#aeb8e8', 3); g.circle(bx0 + 62, by0 - 30, 4, Math.floor(g.t * 2) % 2 ? '#ff4d6d' : '#8dffb0');
      var ground = s.ground.concat([[360, H], [0, H]]);
      g.glow(W.rim, 10); g.poly(ground, W.ground); g.line(s.ground, W.rim, 3); g.glow();
      for (i = 0; i < 9; i++) { c.beginPath(); c.ellipse(20 + i * 41 + (s.n * 17) % 30, H - 14 - (i % 3) * 5, 9 + i % 3 * 3, 3.5, 0, 0, g.TAU); c.fillStyle = 'rgba(0,0,20,.3)'; c.fill(); }
      s.ground.forEach(function (q, k) { if (k % 3 !== 1) return; var x = q[0], y = q[1] + 3; if (Math.abs(x - p.x) < p.w / 2 + 14) return; var col = W.gem[k % 2]; g.glow(col, 12); g.poly([[x - 9, y], [x - 5, y - 16], [x - 1, y]], col); g.poly([[x - 3, y], [x + 3, y - 24], [x + 9, y]], col); g.glow(); g.line([[x + 3, y - 20], [x + 2, y - 5]], 'rgba(255,255,255,.8)', 1.5); });
      /* rover trundling along */
      var rx = (g.t * 16) % 440 - 40, ry = height(s, g.clamp(rx, 0, 359)) - 9;
      if (Math.abs(rx - p.x) > p.w / 2 + 20) { g.rect(rx - 16, ry - 9, 32, 10, 3, '#e8a93a'); g.rect(rx - 6, ry - 17, 14, 9, 3, '#eef2ff'); g.line([[rx - 12, ry - 9], [rx - 15, ry - 22]], '#cfd8ff', 2); g.circle(rx - 15, ry - 23, 2.5, '#ff4d6d'); [-12, 0, 12].forEach(function (w) { g.circle(rx + w, ry + 3, 5, '#26223a', '#cfd8ff', 1.5); }); }
      /* floodlight over the pad */
      var fl = c.createLinearGradient(0, p.y - 150, 0, p.y); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, 'rgba(90,240,255,.22)'); c.fillStyle = fl; c.beginPath(); c.moveTo(p.x - p.w / 2, p.y); c.lineTo(p.x - p.w / 2 - 26, p.y - 150); c.lineTo(p.x + p.w / 2 + 26, p.y - 150); c.lineTo(p.x + p.w / 2, p.y); c.fill();
      /* pad on its tower */
      g.rect(p.x - p.w / 2 + 6, p.y + 6, p.w - 12, H - p.y, 0, '#2b2750');
      for (i = p.y + 8; i < H; i += 18) g.line([[p.x - p.w / 2 + 8, i], [p.x + p.w / 2 - 8, i + 14]], '#6660a0', 2);
      g.rect(p.x - p.w / 2, p.y, p.w, 9, 3, '#38e8ff');
      for (i = 0; i < p.w / 12; i++) g.rect(p.x - p.w / 2 + 3 + i * 12, p.y + 2, 6, 5, 1, '#12324a');
      var blink = Math.floor(g.t * 4) % 2;
      [-1, 1].forEach(function (d) { g.glow('#8dffb0', blink ? 14 : 0); g.circle(p.x + d * (p.w / 2 - 2), p.y - 4, 4, blink ? '#8dffb0' : '#2f7a55'); g.glow(); });
      if (p.v) g.text(p.x, p.y + 24, p.v > 0 ? '▶▶' : '◀◀', 13, '#ffd34d');
      if (s.state === 'fly' && Math.abs(s.x - p.x) < p.w) g.line([[s.x, s.y + 24], [s.x, Math.max(s.y + 24, height(s, s.x) - 2)]], 'rgba(255,255,255,.18)', 1);
      s.gems.forEach(function (m, k) { if (m[2]) return; var y = m[1] + Math.sin(g.t * 3 + k * 2) * 4, w = 4 + Math.abs(Math.cos(g.t * 3 + k)) * 6; g.glow('#8ff0ff', 16); g.poly([[m[0], y - 11], [m[0] + w, y], [m[0], y + 11], [m[0] - w, y]], '#bff6ff'); g.glow(); g.circle(m[0], y, 16 + Math.sin(g.t * 5 + k) * 2, null, 'rgba(143,240,255,.35)', 2); });
      /* astronaut waving you in */
      var ax = p.x + p.w / 2 - 12, hop = s.state === 'down' ? Math.abs(Math.sin(g.t * 9)) * 9 : 0, ay = p.y - hop;
      if (s.state !== 'down' || Math.abs(s.x - ax) > 24) { g.line([[ax - 3, ay - 8], [ax - 5, ay]], '#eef2ff', 4); g.line([[ax + 3, ay - 8], [ax + 5, ay]], '#eef2ff', 4); g.rect(ax - 6, ay - 20, 12, 13, 4, '#ff9a3d'); g.line([[ax + 4, ay - 17], [ax + 12, ay - 23 + Math.sin(g.t * 8) * 4]], '#eef2ff', 3.5); g.circle(ax, ay - 25, 7, '#eef2ff'); g.circle(ax + 1, ay - 25, 4, '#2bd4ff'); }
      if (s.state !== 'crash') ship(g, s.x, s.y, s.lean || 0, s.fire, s.fuel);
      /* dashboard */
      g.text(180, 100, W.name, 12, '#c9d4ff');
      var fast = s.vy > SAFE_V, side = Math.abs(s.vx - p.v) > SAFE_H;
      g.rect(10, 68, 112, 50, 10, 'rgba(10,14,40,.85)', fast ? '#ff4d6d' : '#8dffb0', 2);
      g.text(66, 82, 'FALL SPEED', 11, '#9fb0e8'); g.text(66, 103, fast ? 'TOO FAST' : 'SAFE', 18, fast ? '#ff4d6d' : '#8dffb0');
      if (side && s.state === 'fly') g.text(66, 130, 'drifting!', 12, '#ffd34d');
      g.rect(238, 68, 112, 50, 10, 'rgba(10,14,40,.85)', '#38e8ff', 2); g.text(294, 82, 'FUEL', 11, '#9fb0e8');
      g.rect(248, 95, 92, 14, 4, '#1c2250'); g.rect(248, 95, 92 * s.fuel / 100, 14, 4, s.fuel > 25 ? '#ffd34d' : '#ff4d6d');
      for (i = 0; i < PADS; i++) g.circle(152 + i * 14, 82, 5, i < s.n || (i === s.n && s.state === 'down') ? '#8dffb0' : 'rgba(255,255,255,.22)');
      if (s.n === 0 && s.state === 'fly' && !g.pointer.down && g.t < 8) g.text(180, H * .42, 'HOLD to fire', 22, '#fff');
    },
    bot: function (g, point) {
      var s = g.s, p = s.pad; if (s.state !== 'fly') { if (g.pointer.down) point('up', g.pointer.x, g.pointer.y); return; }
      var alt = p.y - s.y - 19, dx = p.x - s.x, over = Math.abs(dx) < p.w / 2 - 12;
      var want = g.clamp(alt * .45 + 14, 14, 62); if (!over && alt < 90) want = alt < 40 ? -40 : -5;
      var wantVx = g.clamp(dx * .6, -55, 55) + p.v;
      var fire = s.vy > want || (Math.abs(wantVx - s.vx) > 10 && s.vy > want - 22);
      var tx = s.x + g.clamp((wantVx - s.vx) * 4, -70, 70);
      if (fire) point(g.pointer.down ? 'move' : 'down', tx, 500);
      else if (g.pointer.down) point('up', tx, 500);
    }
  });
})();
