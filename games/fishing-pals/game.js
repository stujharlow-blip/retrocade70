/* Fishing Pals: hold a thumb in the lake and the hook swims there. Every fish is a friend; reel in 26 friends. */
(function () {
  var SEA = 190, GOAL = 26;
  var KINDS = [
    { body: '#ff9a3c', fin: '#e2641a', name: 'orange' },
    { body: '#ff7fb0', fin: '#d9478a', name: 'pink' },
    { body: '#b98cff', fin: '#7d55d6', name: 'purple' },
    { body: '#ffe14d', fin: '#e0a500', name: 'yellow' }
  ];
  function fish(g, x, y, dir, k, r, t, happy) {
    var c = g.ctx, K = KINDS[k], w = Math.sin(t * 9) * r * .18;
    c.save(); c.translate(x, y); c.scale(dir, 1);
    g.poly([[-r * .8, 0], [-r * 1.55, -r * .7 + w], [-r * 1.3, w * .5], [-r * 1.55, r * .7 + w]], K.fin, K.fin, 3);
    g.poly([[-r * .3, -r * .6], [r * .1, -r * 1.15], [r * .45, -r * .55]], K.fin, K.fin, 3);
    c.beginPath(); c.ellipse(0, 0, r, r * .76, 0, 0, g.TAU); c.fillStyle = K.body; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(20,30,70,.35)'; c.stroke();
    if (k === 1) [[-.3, -.2], [-.05, .3], [-.55, .2]].forEach(function (p) { g.circle(p[0] * r, p[1] * r, r * .12, '#ffd3e4'); });
    if (k === 2) [-.45, -.1].forEach(function (p) { g.line([[p * r, -r * .62], [p * r + 4, 0], [p * r, r * .62]], '#e2d0ff', 4); });
    if (k === 0) g.line([[-.1 * r, -r * .7], [.06 * r, 0], [-.1 * r, r * .7]], '#fff', 5);
    g.circle(r * .48, -r * .18, r * .27, '#fff'); g.circle(r * .54, -r * .16, r * .15, '#1d2450'); g.circle(r * .59, -r * .22, r * .055, '#fff');
    g.circle(r * .35, r * .22, r * .12, 'rgba(255,70,110,.4)');
    g.line(happy ? [[r * .55, r * .2], [r * .72, r * .36], [r * .9, r * .14]] : [[r * .62, r * .28], [r * .86, r * .2]], '#1d2450', 2);
    c.restore();
  }
  function boot(g, x, y) { g.poly([[x - 13, y - 18], [x + 3, y - 18], [x + 4, y], [x + 18, y + 4], [x + 18, y + 14], [x - 13, y + 14]], '#8a6a4a', '#5c432d', 3); g.line([[x - 13, y + 9], [x + 18, y + 9]], '#5c432d', 3); g.line([[x - 9, y - 9], [x, y - 7]], '#f2ddb8', 2); }
  function spawn(g, k, anywhere) {
    var dir = g.rnd() < .5 ? 1 : -1, y = g.rnd(SEA + 70, g.H - 90);
    return { k: k, dir: dir, x: anywhere ? g.rnd(20, 340) : (dir > 0 ? -35 : 395), y: y, y0: y, v: g.rnd(32, 68), ph: g.rnd(0, 6) };
  }
  Arcade.game({
    id: 'fishing-pals', title: 'Fishing Pals', accent: '#5fe0c8', label: 'Friends', time: 150,
    how: 'Hold your thumb in the water and the hook goes there. Say hello to the fish!',
    init: function (g) {
      var s = g.s = { hx: 180, hy: SEA - 24, fish: [], boots: [], got: null, want: 0, in: 0, bucket: [] };
      for (var i = 0; i < 7; i++) s.fish.push(spawn(g, i % 4, true));
      s.boots.push({ x: 60, y: SEA + 180, dir: 1 }); s.want = g.irnd(0, 3);
    },
    update: function (g, dt) {
      var s = g.s, p = g.pointer;
      s.fish.forEach(function (f) { f.x += f.dir * f.v * dt; f.ph += dt; f.y = f.y0 + Math.sin(f.ph * 2) * 10; });
      s.fish = s.fish.filter(function (f) { return f.x > -50 && f.x < 410; });
      while (s.fish.length < 7) s.fish.push(spawn(g, s.fish.some(function (f) { return f.k === s.want; }) ? g.irnd(0, 3) : s.want));
      s.boots.forEach(function (b) { b.x += b.dir * 24 * dt; if (b.x > 335) b.dir = -1; if (b.x < 25) b.dir = 1; });
      if (s.got) { /* reeling up */
        var tx = 180, ty = SEA - 40;
        s.hx += g.clamp(tx - s.hx, -140 * dt, 140 * dt); s.hy += g.clamp(ty - s.hy, -160 * dt, 160 * dt);
        if (Math.abs(s.hx - tx) < 3 && Math.abs(s.hy - ty) < 3) {
          if (s.got === 'boot') { g.msg('An old boot! Tee-hee', 1.1); g.sfx('tap'); }
          else {
            var bonus = s.got.k === s.want;
            g.add(1, 180, SEA - 70, '#fff'); s.bucket.push(s.got.k); g.sfx(bonus ? 'coin' : 'good'); g.burst(180, SEA - 40, KINDS[s.got.k].body, bonus ? 24 : 12);
            if (bonus) { g.add(1, 215, SEA - 60, '#ffd34d'); g.msg('Bubble friend! +2', 1); s.want = (s.want + g.irnd(1, 3)) % 4; }
            if (g.score >= GOAL) g.win('So many fishy friends!');
          }
          s.got = null;
        }
        return;
      }
      var gx = p.down ? g.clamp(p.x, 14, 346) : 180, gy = p.down ? g.clamp(p.y - 34, SEA + 16, g.H - 60) : SEA - 24;
      s.hx += g.clamp(gx - s.hx, -210 * dt, 210 * dt); s.hy += g.clamp(gy - s.hy, -240 * dt, 240 * dt);
      if (s.hy < SEA + 20) return;
      for (var i = 0; i < s.fish.length; i++) if (g.dist(s.hx, s.hy + 6, s.fish[i].x, s.fish[i].y) < 23) { s.got = s.fish[i]; s.fish.splice(i, 1); g.sfx('jump'); g.burst(s.hx, s.hy, '#cff8ff', 8); return; }
      s.boots.forEach(function (b) { if (!s.got && g.dist(s.hx, s.hy, b.x, b.y) < 22) { s.got = 'boot'; b.x = b.dir > 0 ? 25 : 335; b.y = g.rnd(SEA + 90, g.H - 100); } });
    },
    draw: function (g, c) {
      var s = g.s, H = g.H, t = g.t, i, x;
      c.fillStyle = g.grad(0, SEA, '#8fd8ff', '#ffe9c2'); c.fillRect(0, 0, 360, SEA);
      g.circle(310, 92, 24, '#ffdb4d'); [[60, 90], [220, 76]].forEach(function (p, k) { var cx = (p[0] + t * (4 + k * 3)) % 420 - 30; g.circle(cx, p[1], 14, '#fff'); g.circle(cx + 17, p[1] - 7, 18, '#fff'); g.circle(cx + 36, p[1], 13, '#fff'); });
      g.circle(40, SEA + 40, 90, '#8fd07a'); g.circle(330, SEA + 55, 105, '#76bf6c'); g.circle(170, SEA + 80, 100, '#a5dc85');
      c.fillStyle = g.grad(SEA, H, '#35bfd8', '#123a78'); c.fillRect(0, SEA, 360, H - SEA);
      for (i = 0; i < 4; i++) g.poly([[40 + i * 100, SEA], [70 + i * 100, SEA], [20 + i * 100 + Math.sin(t + i) * 18, H]], 'rgba(255,255,255,.05)');
      /* lake bed */
      g.circle(40, H + 30, 75, '#d9b879'); g.circle(180, H + 62, 105, '#e8cb8e'); g.circle(330, H + 26, 80, '#d9b879');
      [20, 52, 300, 338].forEach(function (wx, k) { var p = [], j; for (j = 0; j < 5; j++) p.push([wx + Math.sin(t * 1.6 + j + k) * j * 2.5, H - 24 - j * 19]); g.line(p, k % 2 ? '#2f9e6a' : '#47b86f', 8); });
      g.circle(100, H - 30, 14, '#ff8a80'); g.circle(118, H - 24, 10, '#ffb3a7'); g.circle(250, H - 26, 12, '#8d86c9');
      for (i = 0; i < 9; i++) { var by = H - ((t * 28 + i * 97) % (H - SEA)); g.circle((i * 83) % 360 + Math.sin(by / 20) * 5, by, 2 + i % 3, null, 'rgba(255,255,255,.45)', 1.5); }
      s.fish.forEach(function (f) { fish(g, f.x, f.y, f.dir, f.k, 19, f.ph, false); });
      s.boots.forEach(function (b) { boot(g, b.x, b.y); });
      /* the boat and its otter */
      var bob = Math.sin(t * 2) * 3;
      c.save(); c.translate(100, SEA + bob);
      g.circle(0, -36, 19, '#a0673f'); g.circle(-14, -50, 6, '#a0673f'); g.circle(14, -50, 6, '#a0673f'); g.circle(0, -30, 11, '#f0d2a8'); g.circle(-7, -40, 2.8, '#2a1b3d'); g.circle(7, -40, 2.8, '#2a1b3d'); g.circle(0, -34, 3.5, '#3b2030'); g.line([[-5, -27], [0, -24], [5, -27]], '#3b2030', 2);
      g.poly([[-20, -50], [-12, -65], [12, -65], [20, -50]], '#ffd34d', '#d79a12', 2);
      g.poly([[-52, -14], [52, -14], [34, 12], [-34, 12]], '#e8483f', '#a5262d', 3); g.line([[-46, -5], [46, -5]], '#fff3dc', 4);
      c.restore();
      g.line([[118, SEA - 22 + bob], [180, SEA - 70]], '#7a4a2c', 5);
      g.line([[180, SEA - 70], [s.hx, s.hy - 8]], 'rgba(255,255,255,.9)', 1.5);
      for (x = 0; x < 360; x += 36) g.circle(x + 18 + Math.sin(t * 2) * 6, SEA + 3, 12, 'rgba(255,255,255,.22)');
      if (s.got === 'boot') boot(g, s.hx, s.hy + 20);
      else if (s.got) fish(g, s.hx, s.hy + 18, 1, s.got.k, 19, t * 2, true);
      g.circle(s.hx, s.hy - 10, 6, '#ff4d5e', '#fff', 2); g.line([[s.hx, s.hy - 4], [s.hx, s.hy + 8], [s.hx - 4, s.hy + 12], [s.hx - 8, s.hy + 7]], '#f4f7ff', 3);
      if (!s.got && g.pointer.down) g.circle(s.hx, s.hy + 4, 22, null, 'rgba(255,255,255,.3)', 2);
      /* the wish bubble */
      g.rect(246, 118, 102, 54, 18, '#fff'); g.circle(236, 172, 5, '#fff'); fish(g, 305, 145, 1, s.want, 15, t, true); g.text(264, 145, '+2', 17, '#d9478a');
      /* friends aboard */
      g.rect(8, H - 26, 344, 22, 11, 'rgba(12,30,80,.75)');
      for (i = 0; i < GOAL; i++) { var px = 19 + i * 12.9; if (i < s.bucket.length) { g.circle(px, H - 15, 5, KINDS[s.bucket[i]].body); g.circle(px + 1.5, H - 16, 1.3, '#1d2450'); } else g.circle(px, H - 15, 3, 'rgba(255,255,255,.25)'); }
    },
    bot: function (g, point) {
      var s = g.s; s.botT = (s.botT || 0) + 1 / 30;
      if (s.got) { if (g.pointer.down) point('up', g.pointer.x, g.pointer.y); s.botT = 0; return; }
      if (s.botT < .7) return;
      var best = null, bd = 1e9;
      s.fish.forEach(function (f) { if (f.x < 30 || f.x > 330) return; var d = g.dist(s.hx, s.hy, f.x, f.y) - (f.k === s.want ? 60 : 0); if (d < bd) { bd = d; best = f; } });
      if (best) point(g.pointer.down ? 'move' : 'down', best.x + best.dir * best.v * .15, best.y + 28);
    }
  });
})();
