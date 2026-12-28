/* Critter Peekaboo: friendly animals peek from garden stumps. Boop to say hi; let the sleepy bear sleep. */
(function () {
  var TAU = Math.PI * 2, KINDS = ['bunny', 'fox', 'chick', 'panda', 'mouse', 'frog'];
  var HI = ['Hi!', 'Hello!', 'Peekaboo!', 'Hee hee!', 'Yay!'];
  function hole(g, i) { var col = i % 3, row = Math.floor(i / 3), top = g.H * 0.36, gap = (g.H - top - 80) / 2; return { x: 66 + col * 114, y: top + row * gap + 14 }; }
  function eyes(g, happy, asleep, dx, y) {
    [-1, 1].forEach(function (d) {
      if (asleep || happy) { var c = g.ctx; c.beginPath(); c.arc(d * dx, y, 5, asleep ? 0.2 : Math.PI + 0.3, asleep ? Math.PI - 0.2 : TAU - 0.3); c.strokeStyle = '#2a1a14'; c.lineWidth = 3; c.stroke(); }
      else { g.circle(d * dx, y, 5.5, '#2a1a14'); g.circle(d * dx - 1.5, y - 2, 2, '#fff'); }
    });
  }
  function critter(g, kind, happy) {
    var c = g.ctx, body = { bunny: '#f4eefa', fox: '#ff9340', chick: '#ffe14d', panda: '#fff', mouse: '#b9b4cc', frog: '#7edb52', bear: '#b9845a' }[kind];
    function both(fn) { [-1, 1].forEach(fn); }
    if (kind === 'bunny') both(function (d) { c.save(); c.translate(d * 14, -36); c.rotate(d * 0.18); g.rect(-9, -30, 18, 44, 9, body, '#8b7ba8', 2); g.rect(-4, -23, 8, 30, 4, '#ffaac6'); c.restore(); });
    if (kind === 'fox') both(function (d) { g.poly([[d * 8, -26], [d * 32, -48], [d * 34, -14]], body, '#a6481a', 2); g.poly([[d * 17, -28], [d * 29, -40], [d * 29, -22]], '#4a2410'); });
    if (kind === 'panda') both(function (d) { g.circle(d * 25, -28, 13, '#2c2838'); });
    if (kind === 'mouse') both(function (d) { g.circle(d * 27, -28, 18, body, '#6e688a', 2); g.circle(d * 27, -28, 10, '#ffb3c4'); });
    if (kind === 'bear') both(function (d) { g.circle(d * 25, -28, 12, body, '#6d472c', 2); g.circle(d * 25, -28, 6, '#e0b48a'); });
    if (kind === 'frog') both(function (d) { g.circle(d * 18, -30, 14, body, '#3d8a26', 2); });
    if (kind === 'chick') { g.line([[0, -34], [-6, -46]], '#f0a800', 4); g.line([[0, -34], [5, -48]], '#f0a800', 4); }
    g.circle(0, 0, 36, body, 'rgba(60,30,30,.45)', 2.5);
    g.rect(-30, 14, 60, 40, 18, body);
    if (kind === 'fox') { g.poly([[-35, 6], [-4, 12], [0, 32], [-22, 28]], '#fff'); g.poly([[35, 6], [4, 12], [0, 32], [22, 28]], '#fff'); }
    if (kind === 'panda') both(function (d) { c.save(); c.translate(d * 14, -6); c.rotate(d * 0.5); c.scale(1, 1.3); g.circle(0, 0, 10, '#2c2838'); c.restore(); g.circle(d * 13, -7, 6.5, '#fff'); });
    eyes(g, happy, kind === 'bear', kind === 'frog' ? 18 : 13, kind === 'frog' ? -29 : -7);
    if (kind === 'chick') { g.poly([[-9, 4], [0, -1], [9, 4], [0, 12]], '#ff8c1a', '#b45c00', 1.5); }
    else if (kind === 'frog') { c.beginPath(); c.arc(0, -4, 17, 0.35, Math.PI - 0.35); c.strokeStyle = '#1f5e14'; c.lineWidth = 3; c.stroke(); }
    else { if (kind === 'bear') g.circle(0, 10, 14, '#ecd0ac'); g.circle(0, 4, 4.5, kind === 'bunny' || kind === 'mouse' ? '#ff7a9c' : '#2a1a14'); c.beginPath(); c.arc(-4, 10, 4, 0, Math.PI); c.arc(4, 10, 4, 0, Math.PI); c.strokeStyle = '#2a1a14'; c.lineWidth = 2; c.stroke(); }
    both(function (d) { g.circle(d * 23, 7, 6, 'rgba(255,110,140,.5)'); g.circle(d * 21, 30, 9, body, 'rgba(60,30,30,.45)', 2); });
  }
  function stumpFront(g, x, y) {
    g.poly([[x - 50, y], [x - 44, y + 46], [x - 54, y + 58], [x - 20, y + 52], [x, y + 60], [x + 22, y + 52], [x + 54, y + 58], [x + 44, y + 46], [x + 50, y]], '#9a6134', '#5c3517', 3);
    [-28, -6, 18, 34].forEach(function (d, i) { g.line([[x + d, y + 14 + i % 2 * 6], [x + d + 2, y + 44]], '#6e401f', 3); });
    var c = g.ctx; c.beginPath(); c.ellipse(x, y, 50, 14, 0, 0, Math.PI); c.strokeStyle = '#e6b778'; c.lineWidth = 8; c.stroke();
    g.circle(x - 38, y + 40, 8, '#4fb24a'); g.circle(x - 30, y + 46, 7, '#66c95a');
  }
  function boop(g, x, y) {
    var s = g.s;
    for (var i = 0; i < 9; i++) {
      var o = s.pops[i]; if (!o || o.gone > 0) continue;
      var h = hole(g, i);
      if (Math.abs(x - h.x) < 55 && y > h.y - 100 && y < h.y + 20 && o.up > 0.35) {
        o.gone = 0.5;
        if (o.kind === 'bear') { g.hurt(h.x, h.y - 40); g.msg('Shhh… let the bear sleep', 1.2); }
        else { g.add(1, h.x, h.y - 80, '#fff'); g.sfx(500 + g.irnd(0, 5) * 80); g.burst(h.x, h.y - 40, g.pick(['#ff7ac0', '#ffe14d', '#7fe0ff']), 14); g.pop(h.x, h.y - 55, g.pick(HI), '#fff36b'); if (g.score === 10 || g.score === 20) g.msg(g.score === 10 ? 'So many friends!' : 'Almost a party!', 1.2); if (g.score >= 30) g.win('Everyone said hello!'); }
        return;
      }
    }
  }
  Arcade.game({
    id: 'critter-peek', title: 'Critter Peekaboo', accent: '#ff8fc7', label: 'Hellos', goal: 30, lives: 5, time: 100,
    how: 'Tap the critters who peek out. Let the sleepy bear sleep.',
    init: function (g) { g.s = { pops: [], next: 0.5, count: 0 }; },
    update: function (g, dt) {
      var s = g.s, i;
      for (i = 0; i < 9; i++) {
        var o = s.pops[i]; if (!o) continue;
        o.t += dt;
        if (o.gone > 0) { o.gone -= dt; if (o.gone <= 0) s.pops[i] = null; continue; }
        o.up = Math.min(1, o.t * 4, Math.max(0, (o.stay - o.t) * 4));
        if (o.t >= o.stay) s.pops[i] = null;
      }
      if ((s.next -= dt) <= 0) {
        var free = []; for (i = 0; i < 9; i++) if (!s.pops[i]) free.push(i);
        if (free.length) {
          s.count++;
          var bear = s.count > 6 && s.count % 7 === 0;
          s.pops[g.pick(free)] = { kind: bear ? 'bear' : g.pick(KINDS), t: 0, up: 0, stay: bear ? 2.2 : 2.9 - Math.min(0.7, g.score * 0.025), gone: 0 };
        }
        s.next = 1.6 - Math.min(0.55, g.score * 0.02);
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, hz = H * 0.25;
      c.fillStyle = g.grad(0, hz, '#7fd2ff', '#d9f5ff'); c.fillRect(0, 0, 360, hz + 40);
      g.circle(312, 96, 26, '#ffe14d'); for (i = 0; i < 8; i++) { var a = i * TAU / 8 + g.t * 0.3; g.line([[312 + Math.cos(a) * 32, 96 + Math.sin(a) * 32], [312 + Math.cos(a) * 42, 96 + Math.sin(a) * 42]], '#ffe14d', 4); }
      [[40, 108, 1], [190, 84, 0.8]].forEach(function (k, n) { var x = (k[0] + g.t * (6 + n * 4)) % 440 - 40; [[0, 0, 18], [18, -8, 20], [38, 2, 15], [18, 6, 17]].forEach(function (p) { g.circle(x + p[0] * k[2], k[1] + p[1] * k[2], p[2] * k[2], '#fff'); }); });
      g.circle(60, hz + 90, 130, '#8fd96a'); g.circle(300, hz + 100, 140, '#7fce62');
      c.fillStyle = g.grad(hz + 30, H, '#6cc453', '#3f9a44'); c.fillRect(0, hz + 34, 360, H);
      for (i = 0; i < 12; i++) { var fx = i * 32 + 2; g.rect(fx, hz + 4, 14, 44, 6, '#fff4df'); } g.rect(0, hz + 16, 360, 7, 3, '#f1ddbb');
      for (i = 0; i < 40; i++) { var x = (i * 83 + 11) % 360, y = hz + 60 + (i * 137) % (H - hz - 70); g.line([[x - 4, y - 5], [x, y + 3], [x + 4, y - 6]], '#2f8a3c', 2); if (i % 3 === 0) { var col = ['#ff7ac0', '#fff36b', '#fff', '#c9a2ff'][i % 4]; for (var k = 0; k < 5; k++) g.circle(x + 12 + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, col); g.circle(x + 12, y, 3, '#ffb52e'); } }
      var bx = 180 + Math.sin(g.t * 0.7) * 130, by = hz + 4 + Math.sin(g.t * 2.3) * 16, fl = Math.abs(Math.sin(g.t * 12)) * 7 + 3;
      g.circle(bx - fl, by, 7, '#ff9bd0'); g.circle(bx + fl, by, 7, '#ff9bd0'); g.rect(bx - 2, by - 8, 4, 15, 2, '#5a3a6a');
      for (i = 0; i < 9; i++) {
        var h = hole(g, i), o = s.pops[i];
        c.beginPath(); c.ellipse(h.x, h.y, 50, 14, 0, 0, TAU); c.fillStyle = '#4a2a14'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#e6b778'; c.stroke();
        if (o) {
          var up = o.gone > 0 ? 1 : o.up;
          c.save(); c.beginPath(); c.rect(h.x - 60, h.y - 140, 120, 140); c.ellipse(h.x, h.y, 46, 11, 0, 0, Math.PI); c.clip();
          c.translate(h.x, h.y + 58 - up * 92 + (o.gone > 0 ? -Math.sin((0.5 - o.gone) * 14) * 6 : 0));
          critter(g, o.kind, o.gone > 0);
          c.restore();
          if (o.kind === 'bear' && o.gone <= 0 && up > 0.6) { g.text(h.x + 38, h.y - 68 - Math.sin(g.t * 3) * 4, 'z', 16, '#3b2a8a'); g.text(h.x + 49, h.y - 82 - Math.sin(g.t * 3 + 1) * 4, 'Z', 20, '#3b2a8a'); }
        }
        stumpFront(g, h.x, h.y);
      }
      if (g.score < 2) { g.rect(80, H - 62, 200, 34, 17, 'rgba(20,60,30,.75)'); g.text(180, H - 45, 'Tap to say hi!', 19, '#fff'); }
    },
    down: function (g, p) { boop(g, p.x, p.y); },
    bot: function (g, point) {
      var s = g.s;
      for (var i = 0; i < 9; i++) { var o = s.pops[i]; if (o && o.kind !== 'bear' && !o.gone && o.t > 0.55) { var h = hole(g, i); point('down', h.x, h.y - 35); point('up', h.x, h.y - 35); return; } }
    }
  });
})();
