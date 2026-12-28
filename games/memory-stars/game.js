/* Star Match: a gentle twin-finding game. Peek, then tap two cards. Three skies of 4, 6 and 8 pairs. */
(function () {
  var ROUNDS = [[2, 4], [3, 4], [4, 4]];
  var TINT = ['#ffd34d', '#8fd8ff', '#ff9db5', '#9be37a', '#c9a6ff', '#ffb066', '#7fe6d0', '#ff8a80'];
  function eyes(g, x, y, d, r) {
    [-d, d].forEach(function (o) { g.circle(x + o, y, r, '#2b2352'); g.circle(x + o + r * .3, y - r * .35, r * .35, '#fff'); });
  }
  function smile(g, x, y, r) { var c = g.ctx; c.beginPath(); c.arc(x, y, r, .2, Math.PI - .2); c.strokeStyle = '#2b2352'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke(); }
  function cheeks(g, x, y, d) { g.circle(x - d, y, 3.6, 'rgba(255,90,130,.45)'); g.circle(x + d, y, 3.6, 'rgba(255,90,130,.45)'); }
  function star(g, x, y, r, fill, rot) {
    var p = [], i, a, q;
    for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5 + (rot || 0); q = i % 2 ? r * .5 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    g.poly(p, fill, fill, r * .16);
  }
  /* eight little friends, each drawn in a 64 x 64 box around 0,0 */
  var PALS = [
    function (g) { star(g, 0, 2, 29, '#ffc928'); eyes(g, 0, 1, 7, 3.4); smile(g, 0, 7, 5); cheeks(g, 0, 7, 12); },
    function (g) { /* jellyfish */ var c = g.ctx, i; for (i = -2; i <= 2; i++) g.line([[i * 8, 6], [i * 9 + 3, 16], [i * 8, 27]], '#3f9fe0', 4); c.beginPath(); c.arc(0, 2, 23, Math.PI, 0); c.quadraticCurveTo(0, 18, -23, 2); c.fillStyle = '#5fc4ff'; c.fill(); eyes(g, 0, -4, 8, 3.4); smile(g, 0, 1, 5); },
    function (g) { /* cat */ g.poly([[-22, -6], [-22, -27], [-6, -17]], '#ff7f9f'); g.poly([[22, -6], [22, -27], [6, -17]], '#ff7f9f'); g.circle(0, 2, 23, '#ff9db5'); eyes(g, 0, -2, 9, 3.6); g.poly([[-3, 6], [3, 6], [0, 10]], '#c2416b'); smile(g, -4, 9, 4); smile(g, 4, 9, 4); [-1, 1].forEach(function (s) { g.line([[s * 14, 7], [s * 29, 4]], '#a33b60', 1.5); g.line([[s * 14, 11], [s * 28, 13]], '#a33b60', 1.5); }); },
    function (g) { /* frog */ g.circle(-12, -13, 11, '#6fcf4f'); g.circle(12, -13, 11, '#6fcf4f'); g.circle(0, 5, 23, '#6fcf4f'); g.circle(-12, -14, 7, '#fff'); g.circle(12, -14, 7, '#fff'); eyes(g, 0, -13, 12, 3.6); smile(g, 0, 3, 13); cheeks(g, 0, 8, 17); },
    function (g) { /* mushroom */ var c = g.ctx; g.rect(-12, -2, 24, 29, 9, '#ffe9c9'); c.beginPath(); c.arc(0, 2, 28, Math.PI, 0); c.closePath(); c.fillStyle = '#a870e8'; c.fill(); g.circle(-13, -11, 5, '#fff'); g.circle(5, -18, 4, '#fff'); g.circle(16, -7, 4, '#fff'); eyes(g, 0, 11, 6, 3); smile(g, 0, 15, 4); },
    function (g) { /* fish */ g.poly([[12, 2], [29, -14], [29, 18]], '#e8701c'); g.circle(-4, 2, 21, '#ff9a3c'); g.line([[0, -15], [6, 2], [0, 19]], '#fff', 5); eyes(g, -13, -3, 4, 3.4); smile(g, -13, 6, 5); g.circle(20, -22, 3, null, '#4aa9e0', 1.5); },
    function (g) { /* turtle */ g.circle(-18, 17, 7, '#3fae8f'); g.circle(12, 19, 7, '#3fae8f'); g.circle(5, 2, 22, '#2f8f76'); g.circle(5, 2, 14, '#55c9a5'); g.line([[5, -12], [5, 16]], '#2f8f76', 2); g.line([[-9, 2], [19, 2]], '#2f8f76', 2); g.circle(-17, -6, 13, '#7fe0bd'); eyes(g, -18, -9, 5, 3); smile(g, -18, -3, 4); },
    function (g) { /* ladybug */ g.line([[-8, -20], [-14, -29]], '#2b2352', 2.5); g.line([[8, -20], [14, -29]], '#2b2352', 2.5); g.circle(-14, -29, 3, '#2b2352'); g.circle(14, -29, 3, '#2b2352'); g.circle(0, 3, 24, '#ff5a52'); g.line([[0, -2], [0, 27]], '#2b2352', 2.5); [[-12, 8], [12, 8], [-8, 19], [9, 19]].forEach(function (p) { g.circle(p[0], p[1], 4, '#2b2352'); }); g.circle(0, -9, 14, '#ffd9b0'); eyes(g, 0, -11, 5, 3); smile(g, 0, -6, 4); }
  ];
  function deal(g) {
    var s = g.s, cols = ROUNDS[s.round][0], rows = ROUNDS[s.round][1], n = cols * rows / 2, ids = [], i, j, t;
    var pool = [0, 1, 2, 3, 4, 5, 6, 7];
    for (i = pool.length - 1; i > 0; i--) { j = g.irnd(0, i); t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    for (i = 0; i < n; i++) ids.push(pool[i], pool[i]);
    for (i = ids.length - 1; i > 0; i--) { j = g.irnd(0, i); t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    var top = 118, bot = g.H - 40, gap = 9;
    var w = Math.min((336 - gap * (cols - 1)) / cols, 104), h = Math.min((bot - top - gap * (rows - 1)) / rows, w * 1.3);
    var x0 = 180 - (cols * w + (cols - 1) * gap) / 2, y0 = top + (bot - top - rows * h - (rows - 1) * gap) / 2;
    s.cards = ids.map(function (id, k) { return { id: id, x: x0 + (k % cols) * (w + gap), y: y0 + Math.floor(k / cols) * (h + gap), w: w, h: h, f: 0, up: false, done: false, pop: 0 }; });
    s.open = []; s.peek = 1.8 + s.round * .5; s.wait = 0; s.next = 0; s.left = n;
  }
  Arcade.game({
    id: 'memory-stars', title: 'Star Match', accent: '#ffd34d', label: 'Stars', time: 165,
    how: 'Peek, then tap two cards to find the twins.',
    init: function (g) {
      g.s = { round: 0, streak: 0 };
      g.s.sky = []; for (var i = 0; i < 50; i++) g.s.sky.push([g.rnd(0, 360), g.rnd(0, g.H - 90), g.rnd(.7, 2.2), g.rnd(0, 6)]);
      deal(g);
    },
    update: function (g, dt) {
      var s = g.s;
      s.peek -= dt;
      if (s.wait > 0 && (s.wait -= dt) <= 0) { s.open.forEach(function (c) { c.up = false; }); s.open = []; }
      s.cards.forEach(function (c) { var t = (c.up || c.done || s.peek > 0) ? 1 : 0; c.f += g.clamp(t - c.f, -dt * 6, dt * 6); c.pop = Math.max(0, c.pop - dt * 2); });
      if (s.next > 0 && (s.next -= dt) <= 0) {
        if (s.round === 2) { g.add(Math.ceil(g.time) * 2); g.win('You found every twin!'); }
        else { s.round++; deal(g); g.msg('Bigger sky!', 1.2); }
      }
    },
    down: function (g, p) {
      var s = g.s; if (s.peek > 0 || s.next > 0) return;
      for (var i = 0; i < s.cards.length; i++) {
        var c = s.cards[i];
        if (p.x < c.x - 4 || p.x > c.x + c.w + 4 || p.y < c.y - 4 || p.y > c.y + c.h + 4 || c.done) continue;
        if (s.wait > 0) { s.open.forEach(function (o) { o.up = false; }); s.open = []; s.wait = 0; }
        if (c.up) return;
        c.up = true; s.open.push(c); g.sfx(520 + c.id * 45);
        if (s.open.length === 2) {
          var a = s.open[0];
          if (a.id === c.id) {
            a.done = c.done = true; a.pop = c.pop = 1; s.streak++; s.left--; s.open = [];
            g.add(100 + (s.streak - 1) * 20, c.x + c.w / 2, c.y, '#ffd34d'); g.sfx('good');
            [a, c].forEach(function (o) { g.burst(o.x + o.w / 2, o.y + o.h / 2, TINT[o.id], 14); });
            if (!s.left) { s.next = 1.3; g.sfx('win'); g.msg(g.pick(['Wonderful!', 'Super!', 'Hooray!']), 1.2); }
          } else { s.streak = 0; s.wait = 1.1; }
        }
        return;
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H;
      c.fillStyle = g.grad(0, H, '#141a52', '#5b3f9e'); c.fillRect(0, 0, 360, H);
      s.sky.forEach(function (p) { c.globalAlpha = .45 + .45 * Math.sin(g.t * 2 + p[3]); g.circle(p[0], p[1], p[2], '#fff7c2'); }); c.globalAlpha = 1;
      g.circle(322, 92, 22, '#fff0b3'); g.circle(312, 86, 19, '#1c2060');
      g.circle(60, H + 70, 150, '#2f2a72'); g.circle(310, H + 90, 170, '#3a2f80'); g.circle(190, H + 130, 160, '#26205e');
      var head = s.peek > 0 ? 'Look closely…' : 'Find the twins!';
      g.rect(88, 72, 184, 32, 16, 'rgba(255,255,255,.14)'); g.text(180, 89, head, 17, '#fff7c2');
      for (var i = 0; i < 3; i++) star(g, 30 + i * 18, 88, 8, i < s.round || (i === s.round && !s.left) ? '#ffd34d' : 'rgba(255,255,255,.25)');
      s.cards.forEach(function (k) {
        var sx = Math.max(.06, Math.abs(Math.cos(k.f * Math.PI))), face = k.f > .5, sc = 1 + Math.sin(k.pop * Math.PI) * .1;
        c.save(); c.translate(k.x + k.w / 2, k.y + k.h / 2); c.scale(sx * sc, sc);
        g.rect(-k.w / 2, -k.h / 2 + 4, k.w, k.h, 12, 'rgba(0,0,0,.3)');
        if (face) {
          g.rect(-k.w / 2, -k.h / 2, k.w, k.h, 12, k.done ? '#fff3bd' : '#fffaf0', TINT[k.id], 4);
          g.circle(0, 0, Math.min(k.w, k.h) * .42, TINT[k.id] + '33');
          var z = Math.min(k.w, k.h) / 70; c.scale(z, z); if (k.done) c.rotate(Math.sin(g.t * 3 + k.x) * .08); PALS[k.id](g);
        } else {
          g.rect(-k.w / 2, -k.h / 2, k.w, k.h, 12, '#3553c9', '#a9c0ff', 3);
          g.rect(-k.w / 2 + 7, -k.h / 2 + 7, k.w - 14, k.h - 14, 8, null, 'rgba(255,255,255,.25)', 2);
          star(g, 0, 0, Math.min(k.w, k.h) * .24, '#ffd34d', Math.sin(g.t + k.x + k.y) * .12);
          g.circle(-k.w * .24, -k.h * .26, 2.5, '#fff'); g.circle(k.w * .25, k.h * .24, 2, '#fff');
        }
        c.restore();
      });
    },
    bot: function (g, point) {
      var s = g.s; if (s.peek > 0 || s.next > 0 || s.wait > 0) return;
      s.botT = (s.botT || 0) + 1 / 30; if (s.botT < 1.35) return; s.botT = 0;
      var want = s.open.length ? s.open[0] : null;
      var c = s.cards.filter(function (k) { return !k.done && k !== want && (!want || k.id === want.id); })[0];
      if (c) { point('down', c.x + c.w / 2, c.y + c.h / 2); point('up', c.x + c.w / 2, c.y + c.h / 2); }
    }
  });
})();
