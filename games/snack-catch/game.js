/* Snack Catch: a gentle orchard game. Slide Biscuit the bear and the basket under the falling fruit. */
(function () {
  var GOAL = 25, KINDS = ['apple', 'banana', 'berry', 'orange', 'grapes', 'melon'];
  function by(g) { return g.H - 112; }
  function fruit(g, x, y, k, kind, rot) {
    var c = g.ctx; c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(k, k);
    var leaf = function (lx, ly) { c.beginPath(); c.ellipse(lx, ly, 8, 4, -0.5, 0, g.TAU); c.fillStyle = '#3fae4a'; c.fill(); };
    if (kind === 'apple') { g.circle(-7, 2, 15, '#ff4d55'); g.circle(7, 2, 15, '#ff4d55'); g.line([[0, -10], [2, -20]], '#7a4a22', 4); leaf(10, -17); }
    else if (kind === 'orange') { g.circle(0, 0, 19, '#ff9a1f'); [[-8, 6], [6, 9], [9, -5], [-10, -6]].forEach(function (d) { g.circle(d[0], d[1], 1.4, '#d97400'); }); leaf(7, -18); }
    else if (kind === 'banana') { c.beginPath(); c.moveTo(-22, -10); c.quadraticCurveTo(0, 26, 24, -14); c.quadraticCurveTo(2, 6, -22, -10); c.fillStyle = '#ffdc3a'; c.fill(); c.strokeStyle = '#b98a10'; c.lineWidth = 3; c.stroke(); g.circle(-22, -10, 3, '#6b4a18'); g.circle(24, -14, 3, '#6b4a18'); }
    else if (kind === 'berry') { g.poly([[-17, -8], [0, -13], [17, -8], [12, 8], [0, 20], [-12, 8]], '#ff3f6c', '#ff3f6c', 6); [[-8, -3], [6, -2], [-2, 6], [8, 6], [0, 13]].forEach(function (d) { g.circle(d[0], d[1], 1.5, '#ffe58a'); }); leaf(-7, -14); leaf(8, -14); }
    else if (kind === 'grapes') { [[-10, -8], [2, -10], [12, -6], [-5, 3], [7, 3], [1, 13]].forEach(function (d) { g.circle(d[0], d[1], 8, '#9b5cf0', '#6a2fc0', 2); g.circle(d[0] - 3, d[1] - 3, 2, '#e3ccff'); }); g.line([[0, -14], [3, -23]], '#7a4a22', 4); leaf(11, -18); }
    else if (kind === 'melon') { c.beginPath(); c.arc(0, -6, 24, 0, Math.PI); c.closePath(); c.fillStyle = '#3fae4a'; c.fill(); c.beginPath(); c.arc(0, -6, 19, 0, Math.PI); c.closePath(); c.fillStyle = '#ff5a67'; c.fill(); [[-9, 0], [0, 6], [9, 0]].forEach(function (d) { g.circle(d[0], d[1], 2, '#3a1420'); }); }
    else if (kind === 'boot') { g.poly([[-12, -20], [6, -20], [6, 0], [22, 6], [22, 17], [-12, 17]], '#7a8a6a', '#4a543e', 4); g.rect(-13, 13, 36, 7, 3, '#40332a'); g.line([[-6, -12], [2, -6]], '#e8e0c0', 2); g.line([[2, -12], [-6, -6]], '#e8e0c0', 2); }
    if (kind !== 'boot' && kind !== 'banana') g.circle(-7, -5, 4, 'rgba(255,255,255,.55)');
    c.restore();
  }
  function bear(g, x, y, happy, sad) {
    var c = g.ctx, step = Math.sin(x / 11) * 4;
    c.beginPath(); c.ellipse(x, y + 72, 48, 9, 0, 0, g.TAU); c.fillStyle = 'rgba(20,70,30,.3)'; c.fill();
    g.circle(x - 16, y + 66 + Math.max(0, step), 11, '#9a5c30'); g.circle(x + 16, y + 66 + Math.max(0, -step), 11, '#9a5c30');
    g.rect(x - 26, y + 30, 52, 38, 20, '#b87440'); g.circle(x, y + 52, 15, '#eec28c');
    g.circle(x - 22, y + 4, 11, '#b87440'); g.circle(x + 22, y + 4, 11, '#b87440'); g.circle(x - 22, y + 4, 5, '#eec28c'); g.circle(x + 22, y + 4, 5, '#eec28c');
    g.circle(x, y + 24, 25, '#c98248');
    g.circle(x, y + 33, 11, '#f4d2a4'); g.circle(x, y + 29, 4.5, '#3a2016');
    if (happy > 0) { [-10, 10].forEach(function (d) { g.line([[x + d - 4, y + 21], [x + d, y + 17], [x + d + 4, y + 21]], '#3a2016', 3); }); }
    else { g.circle(x - 10, y + 19, 3.5, '#3a2016'); g.circle(x + 10, y + 19, 3.5, '#3a2016'); }
    c.beginPath(); if (sad > 0) c.arc(x, y + 42, 4, Math.PI, 0); else c.arc(x, y + 35, 5, 0, Math.PI); c.strokeStyle = '#3a2016'; c.lineWidth = 2; c.stroke();
    g.circle(x - 18, y + 29, 4, 'rgba(255,110,110,.5)'); g.circle(x + 18, y + 29, 4, 'rgba(255,110,110,.5)');
    /* basket held above the head */
    g.line([[x - 24, y + 42], [x - 36, y + 2]], '#b87440', 11); g.line([[x + 24, y + 42], [x + 36, y + 2]], '#b87440', 11);
    g.poly([[x - 45, y - 18], [x + 45, y - 18], [x + 33, y + 8], [x - 33, y + 8]], '#e0a04a', '#8a5418', 3);
    for (var i = -3; i <= 3; i++) g.line([[x + i * 12, y - 15], [x + i * 9, y + 6]], '#a86a22', 3);
    g.line([[x - 40, y - 6], [x + 40, y - 6]], '#a86a22', 3); g.rect(x - 48, y - 23, 96, 9, 5, '#f0bc66', '#8a5418', 2);
  }
  Arcade.game({
    id: 'snack-catch', title: 'Snack Catch', accent: '#ffcc33', label: 'Snacks', goal: GOAL, lives: 8, cap: 160,
    how: 'Slide your thumb to catch the fruit. Let the old boot fall!',
    init: function (g) { g.s = { x: 180, tx: 180, items: [], next: 0.4, last: 180, n: 0, happy: 0, sad: 0, pile: [] }; },
    update: function (g, dt) {
      var s = g.s, y = by(g); s.happy -= dt; s.sad -= dt;
      s.x += g.clamp(s.tx - s.x, -520 * dt, 520 * dt);
      if ((s.next -= dt) <= 0) {
        var boot = s.n > 4 && s.n % 7 === 5, x = g.rnd(48, 312);
        if (Math.abs(x - s.last) < 60) x = x < 180 ? x + 130 : x - 130;
        x = g.clamp(x, s.last - 190, s.last + 190); s.last = x; s.n++;
        s.items.push({ x: x, y: 112, kind: boot ? 'boot' : g.pick(KINDS), v: 135 + Math.min(45, g.score * 2), grow: 0.55, rot: 0 });
        s.next = 1.8 - Math.min(0.35, g.score * 0.015);
      }
      s.items.forEach(function (o) {
        if (o.grow > 0) { o.grow -= dt; return; }
        o.y += o.v * dt; o.rot = Math.sin(g.t * 4 + o.x) * 0.25;
        if (o.y > y - 30 && o.y < y + 4 && Math.abs(o.x - s.x) < 56) {
          o.dead = true;
          if (o.kind === 'boot') { s.sad = 1; g.hurt(o.x, y - 20); g.msg('Yuck, a boot!', 0.9); }
          else {
            s.happy = 0.6; s.pile.push(o.kind); if (s.pile.length > 4) s.pile.shift(); g.sfx([523, 587, 659, 784, 880][g.score % 5]); g.burst(o.x, y - 24, '#fff27a', 12); g.add(1, o.x, y - 40, '#fff');
            if (g.score % 8 === 0 && g.score < GOAL) g.msg(g.pick(['Yummy!', 'Great catching!', 'Tasty!']), 1);
            if (g.score >= GOAL) g.win('A full basket! Picnic time!');
          }
        } else if (o.y > g.H - 46) {
          o.dead = true;
          if (o.kind !== 'boot') { s.sad = 0.8; g.lives--; g.sfx('bad'); g.burst(o.x, g.H - 46, '#ffb0b0', 8); g.pop(o.x, g.H - 70, 'Oops', '#fff'); if (g.lives <= 0) g.end(false, 'Nice try! Have another go.'); }
          else g.burst(o.x, g.H - 46, '#c8b890', 6);
        }
      });
      s.items = s.items.filter(function (o) { return !o.dead; });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i;
      c.fillStyle = g.grad(0, H, '#6fd0ff', '#e4f8ff'); c.fillRect(-10, -10, 380, H + 20);
      g.glow('#fff3a0', 30); g.circle(300, H * 0.3, 30, '#ffe866'); g.glow();
      g.circle(292, H * 0.3 - 5, 3, '#7a5a10'); g.circle(310, H * 0.3 - 5, 3, '#7a5a10'); c.beginPath(); c.arc(301, H * 0.3 + 4, 9, 0.2, Math.PI - 0.2); c.strokeStyle = '#7a5a10'; c.lineWidth = 2.5; c.stroke();
      for (i = 0; i < 3; i++) { var x = (i * 170 + g.t * (6 + i * 3)) % 480 - 60, y = H * 0.27 + i * 74; g.circle(x, y, 17, '#fff'); g.circle(x + 20, y - 8, 22, '#fff'); g.circle(x + 44, y, 16, '#fff'); g.rect(x - 6, y, 58, 16, 8, '#fff'); }
      c.beginPath(); c.ellipse(60, H - 40, 210, 190, 0, 0, g.TAU); c.fillStyle = '#9bdc6a'; c.fill();
      c.beginPath(); c.ellipse(330, H - 30, 200, 150, 0, 0, g.TAU); c.fillStyle = '#7ecb55'; c.fill();
      /* little house on the hill */
      g.rect(34, H - 226, 42, 32, 3, '#fff1d6'); g.poly([[28, H - 224], [55, H - 248], [82, H - 224]], '#e8605a'); g.rect(50, H - 212, 11, 18, 3, '#8a5a3a');
      c.fillStyle = '#5cb840'; c.fillRect(-10, H - 62, 380, 80);
      for (i = 0; i < 24; i++) { var gx = i * 16 + 4; g.poly([[gx - 8, H - 60], [gx, H - 72 - i % 3 * 4], [gx + 8, H - 60]], '#5cb840'); }
      for (i = 0; i < 7; i++) { var fx = 20 + i * 54, fy = H - 34 + (i % 2) * 14; [0, 1, 2, 3, 4].forEach(function (p) { g.circle(fx + Math.cos(p * 1.256) * 5, fy + Math.sin(p * 1.256) * 5, 4, i % 2 ? '#fff' : '#ffb3d1'); }); g.circle(fx, fy, 3, '#ffd23a'); }
      /* butterfly */
      var bx = 180 + Math.sin(g.t * 0.6) * 150, byy = H * 0.52 + Math.sin(g.t * 2.1) * 28, f = Math.abs(Math.sin(g.t * 12)) * 8 + 2;
      g.circle(bx - f, byy, f * 0.8 + 1, '#ff8ad0'); g.circle(bx + f, byy, f * 0.8 + 1, '#ff8ad0'); g.rect(bx - 2, byy - 7, 4, 14, 2, '#5a3060');
      /* tree canopy across the top */
      g.rect(-10, -10, 26, H * 0.34, 8, '#8a5a34');
      for (i = 0; i < 10; i++) { var lx = i * 42 - 6, sw = Math.sin(g.t * 1.3 + i) * 2; g.circle(lx + sw, 62 + (i % 3) * 14, 40, '#3da548'); }
      for (i = 0; i < 9; i++) g.circle(i * 46 + 12, 44 + (i % 2) * 18, 30, '#52bd55');
      for (i = 0; i < 12; i++) g.circle((i * 67) % 360, 50 + (i * 29) % 52, 5, i % 2 ? '#ff6b6b' : '#ffd23a');
      s.items.forEach(function (o) {
        if (o.grow <= 0) { c.globalAlpha = 0.18; c.beginPath(); c.ellipse(o.x, H - 46, 10 + o.y / H * 14, 5, 0, 0, g.TAU); c.fillStyle = '#123c18'; c.fill(); c.globalAlpha = 1; }
        var k = o.grow > 0 ? 1.15 * (1 - o.grow) + 0.3 : 1.15;
        g.glow(o.kind === 'boot' ? null : '#fff', 10); fruit(g, o.x, o.y, k, o.kind, o.rot); g.glow();
      });
      s.pile.forEach(function (k, j) { fruit(g, s.x - 30 + j * 20, by(g) - 24 + (j % 2) * 5, 0.55, k); });
      bear(g, s.x, by(g), s.happy, s.sad);
      if (g.t < 3.5) g.text(180, H * 0.55, '◀  slide  ▶', 26, '#1d5c86');
    },
    down: function (g, p) { g.s.tx = g.clamp(p.x, 48, 312); },
    move: function (g, p) { if (p.down) g.s.tx = g.clamp(p.x, 48, 312); },
    bot: function (g, point) {
      var s = g.s, low = null;
      s.items.forEach(function (o) { if (o.kind !== 'boot' && o.y < by(g) + 4 && (!low || o.y > low.y)) low = o; });
      var x = low ? low.x : s.x;
      s.items.forEach(function (o) { if (o.kind === 'boot' && o.y > by(g) - 130 && Math.abs(o.x - x) < 62 && !(low && low.y > o.y)) x = o.x < 180 ? o.x + 80 : o.x - 80; });
      point('down', x, g.H - 60);
    }
  });
})();
