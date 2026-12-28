/* Balloon Parade: for little ones. Pip the clown asks for a color; pop only that one. Slow and gentle. */
(function () {
  var TAU = Math.PI * 2;
  var COL = [['RED', '#ff4d5e', 'heart'], ['BLUE', '#2f8cff', 'drop'], ['YELLOW', '#ffc81f', 'star'], ['GREEN', '#2fbf5a', 'square'], ['PURPLE', '#a55cf0', 'triangle']];
  function mark(g, kind, x, y, r) {
    var c = g.ctx, i, p = [], w = '#fff';
    if (kind === 'heart') { c.fillStyle = w; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.8, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.8, y - r * 0.2, x, y + r); c.fill(); }
    else if (kind === 'drop') { g.circle(x, y + r * 0.3, r * 0.7, w); g.poly([[x - r * 0.62, y], [x, y - r], [x + r * 0.62, y]], w); }
    else if (kind === 'star') { for (i = 0; i < 10; i++) { var a = i * TAU / 10 - 1.57, q = i % 2 ? r * 0.5 : r * 1.15; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } g.poly(p, w); }
    else if (kind === 'square') g.rect(x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5, 3, w);
    else g.poly([[x, y - r], [x + r, y + r * 0.7], [x - r, y + r * 0.7]], w);
  }
  function balloon(g, x, y, k, r, t) {
    var c = g.ctx;
    g.line([[x, y + r * 1.2], [x + Math.sin(t) * 6, y + r * 1.2 + 16], [x - Math.sin(t) * 4, y + r * 1.2 + 32]], 'rgba(80,60,90,.55)', 1.5);
    c.fillStyle = COL[k][1]; c.beginPath(); c.ellipse(x, y, r, r * 1.18, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.stroke();
    g.poly([[x - 6, y + r * 1.3], [x, y + r * 1.12], [x + 6, y + r * 1.3]], COL[k][1]);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - r * 0.45, y - r * 0.6, r * 0.2, r * 0.32, 0.6, 0, TAU); c.fill();
    mark(g, COL[k][2], x, y + 2, r * 0.38);
  }
  function ask(g) {
    var s = g.s, n; do { n = g.irnd(0, COL.length - 1); } while (n === s.want);
    s.want = n; s.got = 0; s.grace = 1.2; g.sfx(523 + n * 80);
  }
  function add(g, k, y) {
    var s = g.s, x, tries = 0;
    do { x = g.rnd(48, 312); tries++; } while (tries < 12 && s.b.some(function (o) { return Math.abs(o.x - x) < 68 && Math.abs(o.y - y) < 90; }));
    s.b.push({ x: x, y: y, k: k, v: g.rnd(52, 64), ph: g.rnd(TAU), shake: 0 });
  }
  Arcade.game({
    id: 'balloon-parade', title: 'Balloon Parade', accent: '#ff7ab8', label: 'Pops', goal: 30, lives: 8, time: 110,
    how: 'Tap the balloons in the color Pip asks for.',
    init: function (g) {
      g.s = { b: [], next: 0.2, n: 0, want: -1, got: 0, grace: 0, happy: 0, oops: 0 };
      ask(g); var s = g.s;
      [[s.want, 0.62], [(s.want + 1) % 5, 0.45], [(s.want + 2) % 5, 0.78]].forEach(function (a) { add(g, a[0], g.H * a[1]); });
    },
    update: function (g, dt) {
      var s = g.s;
      s.happy -= dt; s.oops -= dt; s.grace -= dt;
      if ((s.next -= dt) <= 0) {
        s.n++; var k = s.n % 2 ? s.want : (s.want + g.irnd(1, 4)) % 5;
        add(g, k, g.H - 110); s.next = 0.95;
      }
      s.b.forEach(function (o) { o.y -= o.v * dt; o.ph += dt * 2; o.shake -= dt; });
      s.b = s.b.filter(function (o) { return o.y > 60; });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, x;
      c.fillStyle = g.grad(0, H, '#7fd3ff', '#fff2cf'); c.fillRect(-10, -10, 380, H + 20);
      g.circle(312, 160, 34, '#ffe35a'); for (i = 0; i < 10; i++) { var a = i * TAU / 10 + g.t * 0.2; g.line([[312 + Math.cos(a) * 42, 160 + Math.sin(a) * 42], [312 + Math.cos(a) * 54, 160 + Math.sin(a) * 54]], '#ffe35a', 6); }
      g.circle(302, 154, 4, '#8a5a00'); g.circle(322, 154, 4, '#8a5a00'); c.strokeStyle = '#8a5a00'; c.lineWidth = 3; c.beginPath(); c.arc(312, 163, 11, 0.25, 2.9); c.stroke();
      [[40, 210], [190, 320], [330, 420]].forEach(function (p, n) { var cx = (p[0] + g.t * (8 + n * 4)) % 480 - 60; g.circle(cx, p[1], 22, '#fff'); g.circle(cx + 24, p[1] - 10, 28, '#fff'); g.circle(cx + 50, p[1], 20, '#fff'); g.rect(cx, p[1], 50, 20, 8, '#fff'); });
      g.circle(40, H + 90, 250, '#9be06a'); g.circle(350, H + 130, 260, '#7fd25c');
      var tx = 270, ty = H - 215;
      g.poly([[tx - 70, ty + 55], [tx, ty], [tx + 70, ty + 55]], '#ff6b7d'); g.rect(tx - 58, ty + 55, 116, 75, 0, '#fff3f0');
      for (i = -2; i <= 2; i += 2) g.rect(tx + i * 23 - 11, ty + 55, 22, 75, 0, '#ff9aa8');
      for (i = -1; i <= 1; i += 2) g.poly([[tx + i * 23, ty], [tx, ty], [tx + i * 34, ty + 55], [tx + i * 8, ty + 55]], '#fff3f0');
      g.line([[tx, ty], [tx, ty - 24]], '#8a4a5a', 3); g.poly([[tx, ty - 24], [tx + 24, ty - 18], [tx, ty - 12]], '#ffc81f');
      for (x = 0; x < 360; x += 30) g.poly([[x, 66 + Math.sin(x / 40) * 4], [x + 26, 66 + Math.sin((x + 26) / 40) * 4], [x + 13, 92]], COL[(x / 30) % 5][1]);
      g.line([[0, 66], [360, 66]], '#8a5a6a', 2);
      s.b.forEach(function (o) { balloon(g, o.x + Math.sin(o.ph) * 5 + (o.shake > 0 ? Math.sin(o.shake * 50) * 7 : 0), o.y, o.k, 31, o.ph); });
      /* Pip's stall: balloons float up from behind it */
      g.rect(-10, H - 146, 380, 160, 0, '#c9566e'); for (x = 0; x < 360; x += 40) g.rect(x, H - 146, 20, 160, 0, '#d9667c');
      g.rect(-10, H - 152, 380, 14, 6, '#ffd36b'); for (x = 12; x < 360; x += 28) g.circle(x, H - 145, 3, '#fff6d8');
      /* Pip and the speech bubble */
      var py = H - 72 - (s.happy > 0 ? Math.abs(Math.sin(s.happy * 14)) * 12 : 0);
      g.rect(34, py + 24, 62, 44, 20, '#35c4c4'); g.circle(65, py + 38, 5, '#ffe35a'); g.circle(65, py + 54, 5, '#ffe35a');
      [[28, -8], [34, -28], [26, 10], [102, -8], [96, -28], [104, 10]].forEach(function (p) { g.circle(p[0], py + p[1], 13, '#ff9a3d'); });
      g.circle(65, py - 4, 34, '#ffe3c8');
      g.poly([[45, py - 32], [65, py - 74], [85, py - 32]], '#a55cf0'); g.circle(65, py - 76, 8, '#ffe35a'); g.circle(65, py - 48, 4, '#fff');
      if (s.happy > 0) { c.strokeStyle = '#4a2a30'; c.lineWidth = 3.5; [52, 78].forEach(function (ex) { c.beginPath(); c.arc(ex, py - 8, 6, 3.5, 5.9); c.stroke(); }); }
      else { g.circle(52, py - 10, 5, '#4a2a30'); g.circle(78, py - 10, 5, '#4a2a30'); g.circle(54, py - 12, 1.8, '#fff'); g.circle(80, py - 12, 1.8, '#fff'); }
      g.circle(65, py + 2, 8, '#ff5a6e'); g.circle(43, py + 6, 6, 'rgba(255,110,130,.45)'); g.circle(87, py + 6, 6, 'rgba(255,110,130,.45)');
      c.strokeStyle = '#c23a55'; c.lineWidth = 4; c.beginPath(); c.arc(65, py + 9, 12, s.oops > 0 ? 3.7 : 0.3, s.oops > 0 ? 5.7 : 2.85); c.stroke();
      var by = H - 128;
      g.poly([[140, by + 54], [106, by + 86], [172, by + 78]], '#fff'); g.rect(128, by, 220, 90, 24, '#fff', COL[s.want][1], 6);
      balloon(g, 170, by + 36, s.want, 22, g.t * 2);
      g.text(268, by + 30, s.oops > 0 ? 'Try' : s.happy > 0 ? 'Yay! Pop' : 'Please pop', 17, '#5a3a50');
      g.text(268, by + 60, COL[s.want][0] + '!', 30, s.want === 2 ? '#c98a00' : COL[s.want][1]);
    },
    down: function (g, p) {
      var s = g.s, hit = -1, i;
      if (p.y > g.H - 150) return;
      for (i = s.b.length - 1; i >= 0; i--) if (Math.hypot((p.x - s.b[i].x), (p.y - s.b[i].y) / 1.15) < 42) { if (hit < 0 || s.b[i].k === s.want) hit = i; }
      if (hit < 0) return;
      var o = s.b[hit];
      if (o.k === s.want) {
        s.b.splice(hit, 1); s.happy = 0.6; s.oops = 0; s.got++;
        g.burst(o.x, o.y, COL[o.k][1], 24); g.burst(o.x, o.y, '#fff', 8); g.add(1, o.x, o.y, '#fff'); g.sfx(440 * Math.pow(2, (s.got % 6) / 6)); g.shake(3);
        if (g.score >= 30) g.win('What a wonderful parade!');
        else if (s.got >= 5) { ask(g); g.msg('New color!', 1); }
      } else {
        o.shake = 0.5; s.oops = 0.9;
        if (s.grace <= 0) { s.grace = 0.8; g.hurt(); }
        else g.sfx('tap');
      }
    },
    bot: function (g, point) {
      var s = g.s; if (s.wait > g.t) return;
      var o = s.b.filter(function (o) { return o.k === s.want && o.y < g.H - 185 && o.y > 100; }).sort(function (a, b) { return a.y - b.y; })[0];
      if (!o) return;
      s.wait = g.t + 0.9;
      point('down', o.x, o.y); point('up', o.x, o.y);
    }
  });
})();
