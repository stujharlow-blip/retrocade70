/* Moonlight Mini Golf: six original night-garden holes. Drag back anywhere, aim, let go. */
(function () {
  var R = 7, CUP = 11, MAXV = 640, SHOTS = 26;
  /* walls: [x1,y1,x2,y2]; bumpers: [x,y,r]; ponds/sand: [x,y,rx,ry]; gate: sliding log [x,y,half,range,speed]; mill: turning sails [x,y,len,speed] */
  var HOLES = [
    { name: 'Lantern Lane', tee: [180, 530], cup: [180, 150], walls: [], bumps: [[180, 340, 24]] },
    { name: 'Old Windmill', tee: [180, 535], cup: [180, 135], walls: [[36, 300, 122, 300], [238, 300, 324, 300]], bumps: [[88, 190, 16], [272, 190, 16]], mill: [180, 300, 50, 1.25] },
    { name: 'Frog Pond', tee: [180, 535], cup: [180, 135], walls: [], bumps: [[70, 230, 16], [290, 230, 16]], pond: [[150, 330, 92, 44]] },
    { name: 'Mushroom Ring', tee: [180, 535], cup: [180, 210], walls: [], bumps: [[118, 210, 18], [180, 280, 18], [242, 210, 18], [135, 150, 15], [225, 150, 15]], sand: [[180, 400, 80, 30]] },
    { name: 'Rolling Log', tee: [180, 535], cup: [180, 140], walls: [[36, 320, 110, 320], [250, 320, 324, 320]], bumps: [], gate: [180, 320, 34, 36, 1.3] },
    { name: 'Moon Gate', tee: [80, 535], cup: [80, 150], walls: [[36, 390, 250, 390], [110, 260, 324, 260], [130, 90, 130, 190]], bumps: [[290, 325, 15]], sand: [[240, 160, 40, 34]] }
  ];
  var THEMES = [
    { sky: ['#0b1038', '#1c3a5c'], frame: ['#6d4a30', '#8b6240'], turf: ['#14603f', '#1f7a4c'], rail: '#c48d5c', light: 'rgba(255,190,90,.38)', lamps: [[60, 200], [300, 260], [60, 420], [300, 480]], flowers: ['#ff8ab8', '#ffd34d', '#c9a2ff'] },
    { sky: ['#1a0f3a', '#5a2f6a'], frame: ['#7a3b32', '#a4574a'], turf: ['#1b5f52', '#2a8064'], rail: '#e0d3b8', light: 'rgba(255,170,140,.3)', lamps: [[180, 250], [70, 520], [290, 520]], flowers: ['#ff6a5a', '#fff1a0', '#ff9ad5'] },
    { sky: ['#04182e', '#0f4a5c'], frame: ['#4d5a70', '#6c7a92'], turf: ['#115a52', '#1d7a5e'], rail: '#8fa3bd', light: 'rgba(120,220,255,.28)', lamps: [[60, 150], [300, 150], [180, 470]], flowers: ['#8ff0ff', '#ffb3d9', '#e8ffb0'] },
    { sky: ['#1d0a33', '#3f2260'], frame: ['#4a2f63', '#6a478a'], turf: ['#1d5048', '#356f4c'], rail: '#c49ae0', light: 'rgba(220,130,255,.3)', lamps: [[180, 210], [70, 400], [290, 400]], flowers: ['#e58aff', '#ff8ab8', '#8ff0ff'] },
    { sky: ['#0a1a2a', '#27465a'], frame: ['#54391f', '#7a5630'], turf: ['#2a6a33', '#3d8a3c'], rail: '#d9a86c', light: 'rgba(200,255,150,.26)', lamps: [[70, 180], [290, 450], [90, 480]], flowers: ['#ff9b3d', '#fff1a0', '#ffffff'] },
    { sky: ['#05061c', '#2a2766'], frame: ['#39406e', '#565f9c'], turf: ['#14485a', '#22706a'], rail: '#dfe6ff', light: 'rgba(170,190,255,.34)', lamps: [[80, 150], [290, 200], [180, 460]], flowers: ['#bcd0ff', '#ffd34d', '#ff9ad5'] }
  ];
  function hash(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
  function glow(c, x, y, r, col) { var gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function scale(g) { return Math.min(1, (g.H - 96) / 540); }
  function offs(g) { var k = scale(g); return { k: k, x: 180 - 180 * k, y: 62 + Math.max(0, (g.H - 92 - 540 * k) / 2) - 70 * k }; }
  function sails(h, t) { var m = h.mill, out = []; for (var j = 0; j < 2; j++) { var a = t * m[3] + j * Math.PI / 2; out.push([m[0] - Math.cos(a) * m[2], m[1] - Math.sin(a) * m[2], m[0] + Math.cos(a) * m[2], m[1] + Math.sin(a) * m[2]]); } return out; }
  function gateX(h, t) { return h.gate[0] + Math.sin(t * h.gate[4]) * h.gate[3]; }
  function segHit(b, x1, y1, x2, y2, pad, e) {
    var dx = x2 - x1, dy = y2 - y1, u = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy || 1)));
    var nx = b.x - x1 - dx * u, ny = b.y - y1 - dy * u, d = Math.hypot(nx, ny);
    if (d >= pad || d === 0) return false;
    nx /= d; ny /= d; b.x += nx * (pad - d); b.y += ny * (pad - d);
    var vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; return true; }
    return false;
  }
  function inside(p, x, y) { var dx = (x - p[0]) / p[2], dy = (y - p[1]) / p[3]; return dx * dx + dy * dy < 1; }
  /* one physics step; returns '' , 'wall', 'bump', 'sunk', 'water' or 'stop' */
  function step(h, b, dt, t) {
    var out = '';
    for (var i = 0; i < 4; i++) {
      var d = dt / 4, sp = Math.hypot(b.vx, b.vy), sand = h.sand && h.sand.some(function (p) { return inside(p, b.x, b.y); });
      var ns = Math.max(0, sp - (sand ? 620 + sp * 2 : 130 + sp * 0.55) * d);
      if (sp > 0) { b.vx *= ns / sp; b.vy *= ns / sp; }
      b.x += b.vx * d; b.y += b.vy * d;
      [[36, 80, 324, 80], [324, 80, 324, 600], [324, 600, 36, 600], [36, 600, 36, 80]].concat(h.walls).forEach(function (w) { if (segHit(b, w[0], w[1], w[2], w[3], R + 4, 0.75) && ns > 60) out = 'wall'; });
      if (h.gate) { var gx = gateX(h, t); if (segHit(b, gx - h.gate[2], h.gate[1], gx + h.gate[2], h.gate[1], R + 9, 0.7)) out = 'wall'; }
      if (h.mill) sails(h, t).forEach(function (w) { if (segHit(b, w[0], w[1], w[2], w[3], R + 3, 0.8)) out = 'wall'; });
      h.bumps.forEach(function (m) {
        var dx = b.x - m[0], dy = b.y - m[1], l = Math.hypot(dx, dy), min = m[2] + R;
        if (l < min && l > 0) { var nx = dx / l, ny = dy / l; b.x = m[0] + nx * min; b.y = m[1] + ny * min; var vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.vx *= 0.92; b.vy *= 0.92; out = 'bump'; } }
      });
      if (h.pond && h.pond.some(function (p) { return inside(p, b.x, b.y); })) return 'water';
      var cx = h.cup[0] - b.x, cy = h.cup[1] - b.y, cd = Math.hypot(cx, cy);
      if (cd < CUP + 3) { if (Math.hypot(b.vx, b.vy) < 330) return 'sunk'; }
      if (cd < 24 && cd > 0) { b.vx += cx / cd * 420 * d; b.vy += cy / cd * 420 * d; }
    }
    if (Math.hypot(b.vx, b.vy) < 9 && !(Math.hypot(h.cup[0] - b.x, h.cup[1] - b.y) < 24)) return 'stop';
    if (Math.hypot(b.vx, b.vy) < 5) return 'stop';
    return out;
  }
  function setHole(g, i) { var s = g.s, h = HOLES[i]; s.i = i; s.ball = { x: h.tee[0], y: h.tee[1], vx: 0, vy: 0 }; s.from = [h.tee[0], h.tee[1]]; s.moving = false; s.strokes = 0; s.done = 0; s.trail = []; g.msg('Hole ' + (i + 1) + ': ' + h.name, 1.4); }
  Arcade.game({
    id: 'mini-putt', title: 'Moonlight Mini Golf', accent: '#c9ff6b', label: 'Points', time: 150, cap: 165,
    how: 'Drag back, aim, let go. Sink all six holes with 26 shots.',
    init: function (g) { g.s = { left: SHOTS, aim: null, wt: 0 }; setHole(g, 0); },
    update: function (g, dt) {
      var s = g.s, h = HOLES[s.i], b = s.ball, o = offs(g);
      if (s.done > 0) { if ((s.done -= dt) <= 0) { if (s.i === 5) g.win('All six holes! ' + (SHOTS - s.left) + ' shots.'); else setHole(g, s.i + 1); } return; }
      if (!s.moving) { s.wt += dt; if (h.mill) sails(h, g.t).forEach(function (w) { segHit(b, w[0], w[1], w[2], w[3], R + 3, 0); }); if (h.gate) { var gx = gateX(h, g.t); segHit(b, gx - h.gate[2], h.gate[1], gx + h.gate[2], h.gate[1], R + 9, 0.7); } return; }
      var r = step(h, b, dt, g.t), px = o.x + b.x * o.k, py = o.y + b.y * o.k;
      s.trail.push([b.x, b.y]); if (s.trail.length > 12) s.trail.shift();
      if (r === 'wall') g.sfx(220);
      if (r === 'bump') { g.sfx('jump'); g.burst(px, py, '#ff9ad5', 8); g.shake(3); }
      if (r === 'water') { g.sfx('bad'); g.burst(px, py, '#7fd8ff', 24); g.msg('Splash!', 1); b.x = s.from[0]; b.y = s.from[1]; b.vx = b.vy = 0; s.moving = false; s.trail = []; }
      if (r === 'stop') { b.vx = b.vy = 0; s.moving = false; s.trail = []; s.wt = 0; }
      if (r === 'sunk') {
        var cx = o.x + h.cup[0] * o.k, cy = o.y + h.cup[1] * o.k, pts = Math.max(100, 600 - s.strokes * 100);
        s.moving = false; s.done = 1.5; s.trail = []; g.sfx('coin'); g.burst(cx, cy, '#ffe66b', 30); g.burst(cx, cy, '#c9ff6b', 20); g.add(pts, cx, cy - 20, '#ffe66b');
        g.msg(s.strokes === 1 ? 'Hole in one!' : s.strokes === 2 ? 'Superb!' : 'In the cup!', 1.3);
      } else if (!s.moving && s.left <= 0) g.lose('Out of shots on hole ' + (s.i + 1) + '.');
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, h = HOLES[s.i], o = offs(g), th = THEMES[s.i], i, j;
      c.fillStyle = g.grad(0, H, th.sky[0], th.sky[1]); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 50; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(g.t + i)); g.circle((i * 89) % 360, (i * 151) % H, 1 + (i % 7 === 0), '#fff'); } c.globalAlpha = 1;
      /* garden round the course: far hills, a moon, then trees and a cottage */
      glow(c, 300, 84, 60, 'rgba(255,240,190,.35)'); g.circle(300, 84, 19, '#fdf3c4'); g.circle(294, 79, 5, '#eadfa8'); g.circle(308, 91, 3, '#eadfa8');
      for (i = -1; i < 8; i++) g.circle(i * 58 + 10, 128, 40 + hash(i + s.i) * 18, '#0d2233');
      c.save(); c.translate(o.x, o.y); c.scale(o.k, o.k);
      g.glow('#000', 24); g.rect(20, 66, 320, 548, 26, th.frame[0]); g.glow(); g.rect(26, 72, 308, 536, 20, th.frame[1]);
      for (i = 0; i < 22; i++) { g.rect(22, 84 + i * 24, 12, 18, 4, 'rgba(255,255,255,' + (0.05 + hash(i) * 0.12) + ')'); g.rect(326, 92 + i * 23.4, 12, 18, 4, 'rgba(0,0,0,' + (0.08 + hash(i + 9) * 0.16) + ')'); }
      c.save(); c.beginPath(); c.rect(36, 80, 288, 520); c.clip();
      c.fillStyle = g.grad(80, 600, th.turf[0], th.turf[1]); c.fillRect(36, 80, 288, 520);
      for (i = -8; i < 14; i += 2) g.poly([[36, 80 + i * 44], [324, 80 + i * 44 + 90], [324, 124 + i * 44 + 90], [36, 124 + i * 44]], 'rgba(255,255,255,.05)');
      /* stepping path from tee to cup */
      for (i = 1; i < 11; i++) { var u = i / 11, px = h.tee[0] + (h.cup[0] - h.tee[0]) * u + Math.sin(u * 9 + s.i) * 34, py = h.tee[1] + (h.cup[1] - h.tee[1]) * u; c.beginPath(); c.ellipse(px, py, 17, 10, hash(i) - 0.5, 0, g.TAU); c.fillStyle = 'rgba(225,215,190,.16)'; c.fill(); }
      /* tufts and flowers */
      for (i = 0; i < 90; i++) { var tx = 40 + hash(i * 3.1 + s.i) * 280, ty = 86 + hash(i * 7.7 + s.i) * 508; g.line([[tx - 3, ty - 4], [tx, ty], [tx + 3, ty - 5]], 'rgba(190,255,180,.26)', 1.5); }
      for (i = 0; i < 26; i++) { var edge = i % 2 ? 44 + hash(i + s.i) * 16 : 316 - hash(i * 2 + s.i) * 16, fy = 94 + i * 19.5, col = th.flowers[i % 3]; g.circle(edge, fy + 4, 8, 'rgba(12,60,40,.75)'); for (j = 0; j < 5; j++) g.circle(edge + Math.cos(j * 1.256) * 4, fy + Math.sin(j * 1.256) * 4, 2.6, col); g.circle(edge, fy, 2, '#fff6b0'); }
      /* pools of lamp light */
      th.lamps.forEach(function (l, n) { glow(c, l[0], l[1], 74 + Math.sin(g.t * 3 + n) * 4, th.light); });
      /* tee mat */
      g.rect(h.tee[0] - 30, h.tee[1] - 16, 60, 34, 8, '#2b4a7a', '#9fc0ff', 2); for (i = -2; i <= 2; i++) g.circle(h.tee[0] + i * 11, h.tee[1] + 12, 1.8, '#cfe0ff');
      (h.sand || []).forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, g.TAU); c.fillStyle = '#e8c784'; c.fill(); c.strokeStyle = '#b8955a'; c.lineWidth = 4; c.stroke(); for (var j = 1; j < 4; j++) { c.beginPath(); c.ellipse(p[0], p[1], p[2] * j / 4, p[3] * j / 4, 0, 0.3, 2.8); c.strokeStyle = 'rgba(150,115,60,.55)'; c.lineWidth = 2; c.stroke(); } });
      (h.pond || []).forEach(function (p) {
        for (var j = 0; j < 20; j++) { var a = j * g.TAU / 20; g.circle(p[0] + Math.cos(a) * (p[2] + 3), p[1] + Math.sin(a) * (p[3] + 3), 7 + hash(j) * 3, j % 2 ? '#7d8aa0' : '#97a4b8'); }
        c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, g.TAU); c.fillStyle = g.grad(p[1] - p[3], p[1] + p[3], '#0f4a86', '#2c95c9'); c.fill();
        g.circle(p[0] - p[2] * 0.45, p[1] - p[3] * 0.3, 9, 'rgba(253,243,196,.8)');
        for (j = 0; j < 4; j++) { var u = (g.t * 0.5 + j / 4) % 1; c.beginPath(); c.ellipse(p[0] - 36 + j * 24, p[1] - 8 + (j % 2) * 16, 5 + u * 22, 2 + u * 7, 0, 0, g.TAU); c.strokeStyle = 'rgba(190,235,255,' + (0.7 * (1 - u)) + ')'; c.lineWidth = 2; c.stroke(); }
        [[-52, 16], [8, -24], [48, 8]].forEach(function (l, n) { var lx = p[0] + l[0], ly = p[1] + l[1] + Math.sin(g.t * 2 + n) * 2; c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, 13, 0.4, 6); c.closePath(); c.fillStyle = '#3fae5c'; c.fill(); if (n < 2) { g.circle(lx - 3, ly - 2, 5, '#ffb3d9'); g.circle(lx - 3, ly - 2, 2, '#fff1a0'); } });
        var fx = p[0] + 46, fr = p[1] + 2 - Math.max(0, Math.sin(g.t * 1.7) - 0.8) * 60; g.circle(fx, fr + 4, 12, '#2f9e52'); g.circle(fx, fr, 9, '#7fdc5a'); g.circle(fx - 5, fr - 7, 4.5, '#7fdc5a'); g.circle(fx + 5, fr - 7, 4.5, '#7fdc5a'); g.circle(fx - 5, fr - 8, 2, '#102a18'); g.circle(fx + 5, fr - 8, 2, '#102a18');
      });
      c.restore();
      var cup = h.cup, wave = Math.sin(g.t * 4) * 3;
      glow(c, cup[0], cup[1], 46, 'rgba(255,240,140,' + (0.35 + 0.1 * Math.sin(g.t * 3)) + ')'); g.circle(cup[0], cup[1], CUP + 2, '#e8f0d0'); g.circle(cup[0], cup[1], CUP, '#07120c');
      h.walls.forEach(function (w) { g.line([[w[0], w[1] + 4], [w[2], w[3] + 4]], 'rgba(0,0,0,.35)', 12); g.line([[w[0], w[1]], [w[2], w[3]]], th.rail, 11); g.line([[w[0], w[1] - 2], [w[2], w[3] - 2]], 'rgba(255,255,255,.45)', 3); g.circle(w[0], w[1], 6, th.frame[0]); g.circle(w[2], w[3], 6, th.frame[0]); });
      h.bumps.forEach(function (m, n) {
        var x = m[0], y = m[1], r = m[2]; g.circle(x + 3, y + 6, r, 'rgba(0,0,0,.3)');
        if (s.i === 0 || s.i === 5) { /* stone lantern */
          glow(c, x, y, r * 2.6, 'rgba(255,200,110,.45)'); g.circle(x, y, r, '#8b93a8', '#4b5268', 3); g.circle(x, y, r * 0.62, '#ffd98a'); g.line([[x - r * 0.6, y], [x + r * 0.6, y]], '#4b5268', 2.5); g.line([[x, y - r * 0.6], [x, y + r * 0.6]], '#4b5268', 2.5); g.circle(x, y, r * 0.2, '#fff8d8');
        } else { /* glowing toadstool */
          var cap = ['#f0517f', '#b866ff', '#ff8a3d', '#33c9c0'][(n + s.i) % 4];
          glow(c, x, y, r * 2.2, 'rgba(255,120,200,.3)'); g.circle(x, y, r, cap); g.circle(x, y, r * 0.8, 'rgba(255,255,255,.16)');
          [[-0.4, -0.3, 0.2], [0.35, -0.15, 0.16], [-0.05, 0.4, 0.18], [0.1, -0.55, 0.11]].forEach(function (d) { g.circle(x + d[0] * r, y + d[1] * r, d[2] * r, '#fff3f8'); });
        }
      });
      if (h.gate) { var gx = gateX(h, g.t), y = h.gate[1], w = h.gate[2]; g.line([[gx - w, y + 4], [gx + w, y + 4]], 'rgba(0,0,0,.3)', 20); g.line([[gx - w, y], [gx + w, y]], '#8a5530', 18); g.line([[gx - w + 4, y - 4], [gx + w - 4, y - 4]], '#b57a48', 4); g.circle(gx - w, y, 9, '#d9a86c', '#7a4c28', 2); g.circle(gx + w, y, 9, '#d9a86c', '#7a4c28', 2); }
      if (h.mill) {
        var mx = h.mill[0], my = h.mill[1];
        /* tower stands behind the sails (ball rolls under the eaves) */
        c.globalAlpha = 0.85; g.poly([[mx - 34, my - 6], [mx - 22, my - 76], [mx + 22, my - 76], [mx + 34, my - 6]], '#d9c6a0', '#6d5238', 3); g.poly([[mx - 30, my - 74], [mx, my - 104], [mx + 30, my - 74]], '#c0453f', '#6d2420', 3); c.globalAlpha = 1;
        g.rect(mx - 9, my - 62, 18, 20, 9, '#ffd98a', '#6d5238', 2);
        sails(h, g.t).forEach(function (w) {
          g.line([[w[0], w[1] + 6], [w[2], w[3] + 6]], 'rgba(0,0,0,.28)', 9); g.line([[w[0], w[1]], [w[2], w[3]]], '#8a5530', 7);
          [[w[0], w[1]], [w[2], w[3]]].forEach(function (e) { var dx = e[0] - mx, dy = e[1] - my, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 13, ny = dx / l * 13; g.poly([[mx + dx * 0.3, my + dy * 0.3], [e[0], e[1]], [e[0] + nx, e[1] + ny], [mx + dx * 0.3 + nx, my + dy * 0.3 + ny]], '#fff3da', '#8a5530', 2); });
        });
        g.circle(mx, my, 8, '#ffd34d', '#8a5530', 3);
      }
      /* flag */
      if (s.done <= 0) { g.line([[cup[0], cup[1]], [cup[0], cup[1] - 46]], '#f4f4ff', 3); g.poly([[cup[0], cup[1] - 46], [cup[0] + 28, cup[1] - 39 + wave], [cup[0], cup[1] - 30]], '#ffd34d'); g.text(cup[0] + 10, cup[1] - 38 + wave / 2, String(s.i + 1), 10, '#4a2a00'); }
      var b = s.ball;
      s.trail.forEach(function (p, j) { g.circle(p[0], p[1], 1 + j * 0.45, 'rgba(160,235,255,' + j / 22 + ')'); });
      if (s.done <= 0) {
        glow(c, b.x, b.y, 24, 'rgba(255,255,255,.4)'); g.circle(b.x + 3, b.y + 4, R, 'rgba(0,0,0,.35)'); g.circle(b.x, b.y, R, '#fff'); g.circle(b.x + 2, b.y + 2, 1.5, '#c8d0e0'); g.circle(b.x - 1, b.y + 3, 1.2, '#c8d0e0');
        if (!s.moving && !s.aim) g.circle(b.x, b.y, 13 + Math.sin(g.t * 5) * 3, null, '#fff', 2);
      } else { /* fireworks over the cup */
        var age = 1.5 - s.done; for (i = 0; i < 16; i++) { var an = i * g.TAU / 16; g.circle(cup[0] + Math.cos(an) * age * 70, cup[1] + Math.sin(an) * age * 70 + age * age * 18, Math.max(0, 3.5 - age * 2), ['#ffe66b', '#ff8ad0', '#8ff0ff'][i % 3]); }
      }
      if (s.aim && !s.moving && s.aim.pow > 0.04) {
        var a = s.aim.a, pw = s.aim.pow, col = pw < 0.45 ? '#c9ff6b' : pw < 0.75 ? '#ffd34d' : '#ff6a5a';
        for (i = 1; i <= 3 + pw * 8; i++) g.circle(b.x + Math.cos(a) * (8 + i * 15), b.y + Math.sin(a) * (8 + i * 15), Math.max(2, 5 - i * 0.3), col);
        g.line([[b.x, b.y], [b.x - Math.cos(a) * pw * 70, b.y - Math.sin(a) * pw * 70]], 'rgba(255,255,255,.5)', 4);
        g.circle(b.x, b.y, 16, null, col, 3);
      }
      /* lanterns on the frame */
      [[24, 120], [336, 120], [24, 340], [336, 340], [24, 560], [336, 560]].forEach(function (l, j) { glow(c, l[0], l[1], 24 + Math.sin(g.t * 3 + j) * 4, 'rgba(255,200,97,.7)'); g.circle(l[0], l[1], 8, '#ffd98a', '#5a3a20', 3); });
      /* strings of party bulbs */
      [[66, 20], [606, 14]].forEach(function (row, n) {
        var pts = []; for (i = 0; i <= 16; i++) pts.push([20 + i * 20, row[0] + Math.sin(i / 16 * Math.PI) * row[1]]);
        g.line(pts, 'rgba(10,10,20,.7)', 2);
        for (i = 1; i < 16; i += 2) { var col = ['#ff6fb8', '#ffd34d', '#6fe3ff', '#9dff7a'][(i + n) % 4], on = (Math.floor(g.t * 2) + i) % 4 !== 0; if (on) { c.globalAlpha = 0.3; g.circle(pts[i][0], pts[i][1] + 6, 10, col); c.globalAlpha = 1; } g.circle(pts[i][0], pts[i][1] + 6, 4.5, col); }
      });
      for (i = 0; i < 12; i++) { var fx = 40 + (i * 97) % 280 + Math.sin(g.t * 0.7 + i) * 24, fy = 110 + (i * 83) % 460 + Math.cos(g.t * 0.9 + i * 2) * 18; g.glow('#e8ff7a', 10); g.circle(fx, fy, 2, '#efffa0'); g.glow(); }
      g.rect(94, 576, 172, 22, 11, 'rgba(0,0,0,.6)'); g.text(180, 588, 'Hole ' + (s.i + 1) + '/6 · ' + s.left + ' shots left', 13, s.left < 6 ? '#ff9a8a' : '#fff');
      c.restore();
      /* hedges and pines in the foreground */
      var foot = o.y + 616 * o.k;
      for (i = 0; i < 12; i++) { var hx = i * 34 - 6, hy = Math.max(foot + 34, H - 26) + hash(i) * 10; g.circle(hx, hy + 14, 24 + hash(i + 3) * 8, '#0c2b24'); g.circle(hx - 6, hy + 6, 10, '#14402f'); if (i % 3 === 1) g.circle(hx + 4, hy, 3, th.flowers[i % 3]); }
      [[22, 1], [340, 0.85], [58, 0.6]].forEach(function (t) { var x = t[0], k = t[1], y = o.y + 70 * o.k; for (var n = 0; n < 3; n++) g.poly([[x - 24 * k + n * 4, y - n * 17 * k], [x, y - (32 + n * 19) * k], [x + 24 * k - n * 4, y - n * 17 * k]], '#123528'); });
      if (g.t < 5 && s.i === 0 && !s.moving) { g.rect(86, H - 30, 188, 28, 14, 'rgba(0,0,0,.7)'); g.text(180, H - 16, 'Pull back and let go', 16, '#fff'); }
    },
    down: function (g) { if (!g.s.moving) g.s.aim = { a: 0, pow: 0 }; },
    move: function (g, p) { if (g.s.aim && p.down) g.s.aim = { a: Math.atan2(-p.dy, -p.dx), pow: Math.min(1, Math.hypot(p.dx, p.dy) / 130) }; },
    up: function (g, p) {
      var s = g.s, a = s.aim; s.aim = null;
      if (!a || s.moving || s.done > 0 || a.pow < 0.08 || s.left <= 0) return;
      s.from = [s.ball.x, s.ball.y]; s.ball.vx = Math.cos(a.a) * a.pow * MAXV; s.ball.vy = Math.sin(a.a) * a.pow * MAXV; s.moving = true; s.strokes++; s.left--; g.sfx('tap');
    },
    /* the bot looks ahead with the same physics, waiting like a person thinking */
    bot: function (g, point) {
      var s = g.s, h = HOLES[s.i];
      if (s.moving || s.done > 0 || s.wt < 3) return;
      if (s.planFor !== s.i + ':' + s.left) {
        /* distance-to-cup map around walls */
        var C = 12, W2 = 30, map = {}, q = [], solid = function (x, y) {
          if (x < 40 || x > 320 || y < 84 || y > 596) return true;
          var t = { x: x, y: y, vx: 0, vy: 0 };
          if (h.walls.some(function (w) { return segHit(t, w[0], w[1], w[2], w[3], 10, 0); })) return true;
          if (h.bumps.some(function (m) { return Math.hypot(x - m[0], y - m[1]) < m[2] + 4; })) return true;
          return !!(h.pond && h.pond.some(function (p) { return inside(p, x, y); }));
        };
        var start = [Math.round(h.cup[0] / C), Math.round(h.cup[1] / C)]; map[start[0] + start[1] * 100] = 0; q.push(start);
        for (var n = 0; n < q.length; n++) [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(function (d) {
          var x = q[n][0] + d[0], y = q[n][1] + d[1], k = x + y * 100, nd = map[q[n][0] + q[n][1] * 100] + (d[0] && d[1] ? 1.41 : 1);
          if (x > 0 && x < W2 && y > 0 && y < 52 && !solid(x * C, y * C) && !(map[k] <= nd)) { map[k] = nd; q.push([x, y]); }
        });
        var best = null, bv = 1e9;
        for (var ai = 0; ai < 72; ai++) for (var pi = 2; pi <= 10; pi++) {
          var a = ai / 72 * g.TAU, pow = pi / 10, b = { x: s.ball.x, y: s.ball.y, vx: Math.cos(a) * pow * MAXV, vy: Math.sin(a) * pow * MAXV }, v = null, t = g.t;
          for (var k = 0; k < 200 && v === null; k++) {
            t += 1 / 30; var r = step(h, b, 1 / 30, t);
            if (r === 'sunk') v = -1000 + k; else if (r === 'water') v = 9999; else if (r === 'stop') break;
          }
          if (v === null) { var m = map[Math.round(b.x / C) + Math.round(b.y / C) * 100]; v = m == null ? 500 : m; }
          if (v < bv) { bv = v; best = { a: a, pow: pow }; }
        }
        s.plan = best; s.planFor = s.i + ':' + s.left;
      }
      var p = s.plan, x = 180 - Math.cos(p.a) * p.pow * 130, y = 400 - Math.sin(p.a) * p.pow * 130;
      point('down', 180, 400); point('move', x, y); point('up', x, y); s.wt = 0;
    }
  });
})();
