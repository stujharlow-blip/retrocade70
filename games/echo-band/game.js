/* Echo Band: four animal musicians play a tune; tap them back in the same order. */
(function () {
  var LEN = [2, 3, 3, 4, 4, 5, 5, 6, 6];
  var BAND = [
    { name: 'Bram', hz: 262, color: '#ff8a5c', dark: '#c9573a' },
    { name: 'Pip', hz: 330, color: '#7ed957', dark: '#3f9e3a' },
    { name: 'Dot', hz: 392, color: '#ffd34d', dark: '#d79a12' },
    { name: 'Luna', hz: 523, color: '#6cc6ff', dark: '#2d7fc4' }
  ];
  function seat(g, i) { var low = g.H - 40 - 128, high = low - 196; high = Math.max(high, 210); return { x: i % 2 ? 268 : 92, y: (i < 2 ? high : Math.max(low, high + 182)) }; }
  function note(g, x, y, col) { g.circle(x - 4, y + 7, 5, col); g.line([[x, y + 7], [x, y - 10], [x + 8, y - 5]], col, 3); }
  function eye(g, x, y, shut) { if (shut) g.line([[x - 5, y], [x, y - 4], [x + 5, y]], '#2a1b3d', 3); else { g.circle(x, y, 4.5, '#2a1b3d'); g.circle(x + 1.5, y - 1.6, 1.6, '#fff'); } }
  function mouth(g, x, y, sing) { if (sing) { g.circle(x, y + 2, 7, '#7a1f3d'); g.circle(x, y + 5, 3.5, '#ff7f9f'); } else g.line([[x - 6, y], [x, y + 4], [x + 6, y]], '#2a1b3d', 2.5); }
  function animal(g, i, sing) {
    var w = Math.sin(g.t * 3 + i) * 2;
    if (i === 0) { /* bear with a drum */
      g.circle(-25, -45 + w, 12, '#a9673d'); g.circle(25, -45 + w, 12, '#a9673d'); g.circle(-25, -45 + w, 6, '#e3a878'); g.circle(25, -45 + w, 6, '#e3a878');
      g.circle(0, -22 + w, 32, '#a9673d'); g.circle(0, -10 + w, 15, '#eccaa0'); g.circle(0, -16 + w, 5, '#3b2030');
      eye(g, -12, -29 + w, sing); eye(g, 12, -29 + w, sing); mouth(g, 0, -7 + w, sing);
      g.rect(-34, 12, 68, 36, 8, '#e8483f'); g.line([[-32, 14], [-18, 46], [-4, 14], [10, 46], [24, 14], [32, 40]], '#ffd34d', 2.5); g.rect(-37, 7, 74, 12, 6, '#fff3dc', '#c9573a', 2);
      var up = sing ? 0 : -12; [-1, 1].forEach(function (s) { g.line([[s * 44, -6 + up], [s * 16, 12 + up]], '#f2c98f', 5); g.circle(s * 16, 12 + up, 5, '#fff'); g.circle(s * 42, -4 + up, 9, '#a9673d'); });
    } else if (i === 1) { /* frog with a horn */
      g.circle(-17, -44 + w, 14, '#72cf4e'); g.circle(17, -44 + w, 14, '#72cf4e'); g.circle(0, -18 + w, 32, '#72cf4e');
      g.circle(-17, -46 + w, 9, '#fff'); g.circle(17, -46 + w, 9, '#fff'); eye(g, -17, -45 + w, sing); eye(g, 17, -45 + w, sing);
      g.circle(-21, -12 + w, sing ? 10 : 5, 'rgba(255,120,140,.55)'); g.circle(21, -12 + w, sing ? 10 : 5, 'rgba(255,120,140,.55)'); mouth(g, 0, -14 + w, sing);
      g.circle(0, 28, 26, '#72cf4e'); g.circle(0, 32, 16, '#e6ffb8');
      g.line([[0, -4], [12, 14], [30, 14]], '#ffc21f', 8); g.poly([[28, 10], [52, -4], [52, 34], [28, 18]], '#ffc21f', '#b87d00', 2); g.circle(12, 17, 8, '#3f9e3a');
    } else if (i === 2) { /* chick with a xylophone */
      g.line([[-6, -55 + w], [0, -45 + w], [3, -60 + w], [8, -46 + w]], '#ffb21f', 4); g.circle(0, -20 + w, 29, '#ffdf55');
      eye(g, -11, -28 + w, sing); eye(g, 11, -28 + w, sing); g.circle(-19, -16 + w, 5, 'rgba(255,110,90,.5)'); g.circle(19, -16 + w, 5, 'rgba(255,110,90,.5)');
      g.poly([[-9, -17 + w], [9, -17 + w], [0, sing ? -21 + w : -8 + w]], '#ff8c1a'); if (sing) g.poly([[-8, -12 + w], [8, -12 + w], [0, -1 + w]], '#e86f00');
      g.line([[-42, 18], [42, 22]], '#7a4a2c', 5); g.line([[-42, 44], [42, 36]], '#7a4a2c', 5);
      ['#ff5f6d', '#ff9f1c', '#8ad14f', '#3fc1e8', '#9b7bff'].forEach(function (col, k) { g.rect(-40 + k * 17, 12 + k * 1.4, 13, 38 - k * 4, 4, col); });
      var dy = sing ? 14 : 0; g.line([[-30, -6], [-18, 8 + dy]], '#f5e3c3', 4); g.circle(-18, 9 + dy, 6, '#ff5f6d'); g.circle(-30, -7, 8, '#ffc928');
      g.line([[30, -6], [20, 8]], '#f5e3c3', 4); g.circle(20, 9, 6, '#3fc1e8'); g.circle(30, -7, 8, '#ffc928');
    } else { /* bunny with a ukulele */
      [-1, 1].forEach(function (s) { c2(g, s * 14, -56 + w, s * .2 + (sing ? s * .15 : 0), 10, 27, '#eef4ff'); c2(g, s * 14, -56 + w, s * .2 + (sing ? s * .15 : 0), 4.5, 19, '#ffb3c8'); });
      g.circle(0, -17 + w, 28, '#eef4ff'); eye(g, -11, -23 + w, sing); eye(g, 11, -23 + w, sing); g.circle(0, -13 + w, 4, '#ff7f9f'); mouth(g, 0, -8 + w, sing);
      g.circle(0, 30, 24, '#eef4ff');
      g.line([[10, 24], [44, 2]], '#8a5227', 8); g.rect(38, -6, 14, 12, 3, '#6b3d1c'); g.circle(-8, 34, 19, '#e8903f'); g.circle(9, 25, 14, '#e8903f'); g.circle(-2, 31, 7, '#5a2f14');
      g.line([[-18, 41], [42, 3]], 'rgba(255,255,255,.8)', 1.2); g.circle(sing ? -6 : -14, sing ? 24 : 18, 8, '#eef4ff', '#b9c6e6');
    }
  }
  function c2(g, x, y, a, rx, ry, col) { var c = g.ctx; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, g.TAU); c.fillStyle = col; c.fill(); }
  function play(g, i) { var s = g.s; s.lit[i] = .42; g.sfx(BAND[i].hz); var p = seat(g, i); s.notes.push({ x: p.x + g.rnd(-25, 25), y: p.y - 60, t: 1, col: BAND[i].color }); }
  function listen(g, delay) { var s = g.s; s.state = 'listen'; s.at = 0; s.wait = delay; s.input = 0; }
  Arcade.game({
    id: 'echo-band', title: 'Echo Band', accent: '#ffd34d', label: 'Notes', lives: 5,
    how: 'Listen to the animal band, then tap them in the same order.',
    init: function (g) {
      var s = g.s = { round: 0, seq: [], lit: [0, 0, 0, 0], notes: [] };
      while (s.seq.length < LEN[0]) s.seq.push(g.irnd(0, 3));
      listen(g, 1.1);
    },
    update: function (g, dt) {
      var s = g.s, i;
      for (i = 0; i < 4; i++) s.lit[i] = Math.max(0, s.lit[i] - dt);
      s.notes = s.notes.filter(function (n) { n.t -= dt; n.y -= 45 * dt; n.x += Math.sin(n.t * 9) * .7; return n.t > 0; });
      if ((s.wait -= dt) > 0) return;
      if (s.state === 'listen') {
        if (s.at < s.seq.length) { play(g, s.seq[s.at++]); s.wait = Math.max(.6, .82 - s.round * .025); }
        else { s.state = 'you'; s.wait = 11; }
      } else if (s.state === 'you') { g.msg('Listen again!', 1.2); g.hurt(); listen(g, 1.4); }
      else if (s.state === 'cheer') {
        if (s.round === LEN.length - 1) { g.win('What a concert!'); return; }
        s.round++; if (LEN[s.round] === LEN[s.round - 1]) s.seq = [];
        while (s.seq.length < LEN[s.round]) s.seq.push(g.irnd(0, 3));
        listen(g, .5);
      }
    },
    down: function (g, p) {
      var s = g.s; if (s.state !== 'you') return;
      for (var i = 0; i < 4; i++) {
        var q = seat(g, i); if (Math.abs(p.x - q.x) > 84 || p.y < q.y - 84 || p.y > q.y + 90) continue;
        play(g, i);
        if (s.seq[s.input] === i) {
          s.input++; s.wait = 11; g.add(1);
          if (s.input === s.seq.length) { s.state = 'cheer'; s.wait = 1.2; g.sfx('good'); g.msg(g.pick(['Bravo!', 'Lovely!', 'Encore!']), 1); for (var k = 0; k < 4; k++) { var z = seat(g, k); g.burst(z.x, z.y - 30, BAND[k].color, 10); } }
        } else { g.hurt(q.x, q.y); g.msg('Oops! Listen again', 1.3); listen(g, 1.5); }
        return;
      }
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, i, x;
      c.fillStyle = g.grad(0, H, '#2a1454', '#7b2d6b'); c.fillRect(0, 0, 360, H);
      for (i = 0; i < 4; i++) { var q = seat(g, i), on = s.lit[i] > 0; g.poly([[180, -30], [q.x - 70, q.y + 66], [q.x + 70, q.y + 66]], on ? BAND[i].color + '55' : 'rgba(255,240,200,.05)'); }
      var floor = seat(g, 0).y - 20;
      c.fillStyle = g.grad(floor, H, '#a8653a', '#6b3a22'); c.fillRect(0, floor, 360, H - floor);
      for (x = -20; x < 380; x += 44) g.line([[180 + (x - 180) * .55, floor], [x, H]], 'rgba(0,0,0,.18)', 2);
      /* curtains and bunting */
      for (i = 0; i < 2; i++) { var m = i ? 360 : 0, d = i ? -1 : 1; g.poly([[m, 56], [m + d * 34, 56], [m + d * 14, floor], [m + d * 26, H], [m, H]], '#c8254a'); g.line([[m + d * 14, 60], [m + d * 6, floor]], '#8f1433', 5); g.circle(m + d * 14, floor, 6, '#ffd34d'); }
      for (x = 0; x <= 360; x += 30) g.poly([[x, 58], [x + 30, 58], [x + 15, 80 + (x % 60 ? 6 : 0)]], BAND[(x / 30) % 4].color);
      g.rect(0, 54, 360, 8, 0, '#8f1433');
      var say = s.state === 'you' ? 'Your turn!' : s.state === 'cheer' ? 'Yay!' : 'Listen…';
      g.rect(98, 92, 164, 40, 20, s.state === 'you' ? '#ffd34d' : '#fff3dc'); g.text(180, 113, say, 20, '#3b1c55');
      var n = s.seq.length;
      for (i = 0; i < n; i++) { x = 180 + (i - (n - 1) / 2) * 22; var got = s.state === 'you' ? i < s.input : s.state === 'cheer' ? true : i < s.at; g.circle(x, 148, 7, got ? (s.state === 'listen' ? '#fff' : '#7ed957') : 'rgba(255,255,255,.22)'); }
      for (i = 0; i < 4; i++) {
        var p = seat(g, i), lit = s.lit[i] > 0, k = lit ? Math.sin((.42 - s.lit[i]) / .42 * Math.PI) : 0;
        c.save(); c.translate(p.x, p.y);
        c.beginPath(); c.ellipse(0, 58, 70, 20, 0, 0, g.TAU); c.fillStyle = BAND[i].dark; c.fill();
        c.beginPath(); c.ellipse(0, 52, 70, 20, 0, 0, g.TAU); c.fillStyle = BAND[i].color; c.fill(); if (lit) { c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
        c.translate(0, -12 * k); c.scale(1 + .12 * k, 1 + .12 * k); if (lit) g.glow(BAND[i].color, 22);
        animal(g, i, lit); g.glow(); c.restore();
        g.text(p.x, p.y + 82, BAND[i].name, 14, '#ffe9c9');
      }
      s.notes.forEach(function (o) { c.globalAlpha = Math.min(1, o.t * 2); note(g, o.x, o.y, o.col); }); c.globalAlpha = 1;
    },
    bot: function (g, point) {
      var s = g.s; if (s.state !== 'you') { s.botT = 0; return; }
      s.botT = (s.botT || 0) + 1 / 30; if (s.botT < .8) return; s.botT = 0;
      var q = seat(g, s.seq[s.input]); point('down', q.x, q.y); point('up', q.x, q.y);
    }
  });
})();
