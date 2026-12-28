/* Beat Lanes: a three-lane rhythm stage with its own tune, "Firefly Parade". Tap a lane as its note hits the line. */
(function () {
  var TAU = Math.PI * 2, BEAT = 60 / 104, LEAD = 1.9, COLS = ['#ff4fa0', '#ffd34d', '#38e8ff'];
  var N = { c: 261.6, d: 293.7, e: 329.6, g: 392, a: 440, C: 523.3, D: 587.3, E: 659.3, G: 784, A: 880 };
  /* each letter is one beat; two letters in brackets share a beat; '-' is a rest */
  var A = 'e-g-a-g-C-a-g---', B = 'e-g-a-C-D-C-a---', C = 'CaC-DCD-EDC-a-g-', D = 'g(ga)C-a-(gg)e-d-c---', E = 'E-(ED)C-D-(DC)a-G-E-C---', F = 'c-e-g-(aa)C-(CD)E-D-C---';
  var SONG = [['Verse', A], ['', B], ['Chorus', C], ['', A], ['Bridge', D], ['', B], ['Big finish', E], ['', F], ['', C], ['', 'E-D-C-a-C-------']];
  var BASS = [130.8, 110, 87.3, 98];
  function build() {
    var notes = [], bass = [], marks = [], t = LEAD + 0.4, last = 1;
    SONG.forEach(function (part) {
      if (part[0]) marks.push({ t: t - 0.8, name: part[0] });
      var str = part[1], beat = 0, i = 0;
      while (i < str.length) {
        var group = str[i] === '(' ? str.slice(i + 1, str.indexOf(')', i)) : str[i];
        i += str[i] === '(' ? group.length + 2 : 1;
        for (var k = 0; k < group.length; k++) {
          var hz = N[group[k]]; if (!hz) continue;
          var lane = hz < 370 ? 0 : hz < 620 ? 1 : 2;
          if (k) lane = last;
          last = lane; notes.push({ t: t + (beat + k / group.length) * BEAT, hz: hz, lane: lane, done: 0 });
        }
        beat++;
      }
      for (var b = 0; b < beat; b += 2) bass.push({ t: t + b * BEAT, hz: BASS[Math.floor(b / 4) % 4] * (b % 4 ? 1.5 : 1) });
      t += beat * BEAT;
    });
    return { notes: notes, bass: bass, marks: marks, end: t + 0.8 };
  }
  function line(g) { return g.H - 132; }
  function critter(g, x, y, col, t, hop, kind) {
    var c = g.ctx, j = Math.abs(Math.sin(t * Math.PI / BEAT + kind)) * hop;
    y -= j;
    if (kind === 0) { g.poly([[x - 17, y - 10], [x - 15, y - 30], [x - 4, y - 17]], col); g.poly([[x + 17, y - 10], [x + 15, y - 30], [x + 4, y - 17]], col); }
    if (kind === 1) { g.circle(x - 14, y - 17, 8, col); g.circle(x + 14, y - 17, 8, col); }
    if (kind === 2) { c.fillStyle = col; c.beginPath(); c.ellipse(x - 8, y - 26, 5, 15, -0.2, 0, TAU); c.ellipse(x + 8, y - 26, 5, 15, 0.2, 0, TAU); c.fill(); }
    g.circle(x, y, 20, col); g.circle(x - 7, y - 3, 3.5, '#1b0b30'); g.circle(x + 7, y - 3, 3.5, '#1b0b30'); g.circle(x, y + 8, 4, '#1b0b30');
    g.rect(x - 14, y + 16, 28, 16, 8, col);
  }
  Arcade.game({
    id: 'beat-lanes', title: 'Beat Lanes', accent: '#38e8ff', label: 'Score', cap: 140,
    how: 'Tap a lane when its note reaches the ring.',
    init: function (g) { g.s = build(); g.s.i = 0; g.s.bi = 0; g.s.mi = 0; g.s.st = 0; g.s.energy = 0.65; g.s.combo = 0; g.s.flash = [0, 0, 0]; g.s.word = null; g.s.hits = 0; },
    update: function (g, dt) {
      var s = g.s; s.st += dt;
      while (s.i < s.notes.length && s.notes[s.i].t <= s.st) { g.sfx(s.notes[s.i].hz); s.i++; }
      while (s.bi < s.bass.length && s.bass[s.bi].t <= s.st) { g.sfx(s.bass[s.bi].hz); s.bi++; }
      if (s.mi < s.marks.length && s.marks[s.mi].t <= s.st) { g.msg(s.marks[s.mi].name, 1); s.mi++; }
      for (var l = 0; l < 3; l++) s.flash[l] -= dt;
      if (s.word && (s.word.t -= dt) <= 0) s.word = null;
      s.notes.forEach(function (n) {
        if (!n.done && s.st - n.t > 0.2) { n.done = -1; s.combo = 0; s.energy -= 0.08; s.word = { text: 'Miss', color: '#ff8090', t: 0.45 }; }
      });
      if (s.energy <= 0) g.lose('The crowd went home. Watch the rings!');
      else if (s.st >= s.end) g.win('Encore! ' + s.hits + ' of ' + s.notes.length + ' notes.');
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, y = line(g), i, l, pulse = 1 - (s.st / BEAT) % 1;
      c.fillStyle = g.grad(0, H, '#12062e', '#3a0d52'); c.fillRect(-10, -10, 380, H + 20);
      for (i = 0; i < 4; i++) {
        var sx = 45 + i * 90, a = Math.sin(s.st * 0.9 + i * 1.7) * 90;
        g.poly([[sx - 6, 60], [sx + 6, 60], [sx + a + 55, y], [sx + a - 55, y]], ['rgba(255,79,160,.13)', 'rgba(255,211,77,.11)', 'rgba(56,232,255,.13)', 'rgba(170,110,255,.14)'][i]);
        g.circle(sx, 62, 9, '#d8d0ff');
      }
      for (i = 0; i < 18; i++) { var h = 14 + Math.abs(Math.sin(i * 2.3 + s.st * 3)) * 26 + pulse * 14; g.rect(i * 20 + 3, 200 - h, 14, h, 3, 'rgba(150,100,255,.3)'); }
      for (l = 0; l < 3; l++) {
        var x = 60 + l * 120;
        g.rect(x - 48, 66, 96, H - 66, 18, s.flash[l] > 0 ? 'rgba(255,255,255,.16)' : 'rgba(10,2,30,.45)');
        g.line([[x, 210], [x, y]], 'rgba(255,255,255,.1)', 3);
      }
      g.line([[8, y], [352, y]], 'rgba(255,255,255,.5)', 3);
      for (l = 0; l < 3; l++) { x = 60 + l * 120; g.glow(COLS[l], 14 + pulse * 12); g.circle(x, y, 33 + (s.flash[l] > 0 ? 5 : 0), s.flash[l] > 0 ? COLS[l] : 'rgba(0,0,0,.35)', COLS[l], 5); g.glow(); }
      s.notes.forEach(function (n) {
        if (n.done === 1) return;
        var k = 1 - (n.t - s.st) / LEAD; if (k < 0) return;
        var ny = 66 + k * (y - 66), nx = 60 + n.lane * 120; if (ny > H) return;
        g.glow(COLS[n.lane], 16); g.circle(nx, ny, 25, n.done < 0 ? '#655a80' : COLS[n.lane]); g.glow();
        g.circle(nx, ny, 17, null, '#fff', 3);
        g.circle(nx - 5, ny + 6, 5, '#fff'); g.line([[nx - 1, ny + 6], [nx - 1, ny - 9], [nx + 8, ny - 5]], '#fff', 3);
      });
      var hop = s.combo > 4 ? 12 : 4;
      for (i = 0; i < 3; i++) critter(g, 60 + i * 120, H - 56, COLS[(i + 1) % 3], s.st, hop, i);
      for (i = 0; i < 12; i++) { var cx = i * 33 + 6, cy = H - 14 - Math.abs(Math.sin(s.st * Math.PI / BEAT + i)) * hop * 0.6; g.circle(cx, cy, 15, '#0d0322'); g.line([[cx + 10, cy - 8], [cx + 14 + Math.sin(s.st * 5 + i) * 4, cy - 30]], COLS[i % 3], 3); }
      g.rect(-10, H - 12, 380, 30, 0, '#0d0322');
      g.text(34, 84, 'Crowd', 13, '#cfc4ff'); g.rect(64, 77, 232, 14, 7, 'rgba(0,0,0,.5)'); g.rect(66, 79, 228 * g.clamp(s.energy, 0, 1), 10, 5, s.energy < 0.3 ? '#ff5566' : '#7dff9a');
      g.rect(64, 96, 232 * Math.min(1, s.st / s.end), 3, 1, '#8a78d8');
      if (s.word) g.text(180, y - 66, s.word.text, 28, s.word.color);
      if (s.combo > 2) g.text(180, 122, s.combo + ' in a row', 20, '#fff');
    },
    down: function (g, p) {
      var s = g.s, l = g.clamp(Math.floor(p.x / 120), 0, 2), best = null;
      s.flash[l] = 0.13;
      s.notes.forEach(function (n) { if (!n.done && n.lane === l && Math.abs(n.t - s.st) < 0.2 && (!best || Math.abs(n.t - s.st) < Math.abs(best.t - s.st))) best = n; });
      if (!best) { s.energy -= 0.02; return; }
      var great = Math.abs(best.t - s.st) < 0.08;
      best.done = 1; s.hits++; s.combo++; s.energy = Math.min(1, s.energy + (great ? 0.05 : 0.035));
      g.score += (great ? 100 : 60) + Math.min(s.combo, 20) * 5;
      s.word = { text: great ? 'Perfect!' : 'Good', color: great ? '#fff36b' : '#9dffb0', t: 0.45 };
      g.burst(60 + l * 120, line(g), COLS[l], great ? 16 : 9);
    },
    bot: function (g, point) {
      var s = g.s, n = s.notes.filter(function (n) { return !n.done && n.t - s.st < 0.02; })[0];
      if (n) { point('down', 60 + n.lane * 120, line(g)); point('up', 60 + n.lane * 120, line(g)); }
    }
  });
})();
