/* Starlite Pool: five colors and the star ball. Pull back to shoot. Table units: 44 x 88. */
'use strict';
(() => {
  const W = 44, H = 88, R = 2, RAIL = 4.6, VMAX = 215, SLIDE = 95, ROLL = 12, EB = .95, EC = .76, CG = 4.95, MG = 3.75, CHALK = 6;
  const COLORS = ['#f6f1e3', '#f5b81c', '#1f6fe0', '#e0362c', '#7b3fbf', '#1f9d57', '#15131f']; // 0 cue, 6 star
  const POCKETS = [[-.5, -.5, 3.65], [W + .5, -.5, 3.65], [-1.9, H / 2, 3.3], [W + 1.9, H / 2, 3.3], [-.5, H + .5, 3.65], [W + .5, H + .5, 3.65]];
  const SEG = (() => {
    const a = [], J = 2.2, add = (...s) => a.push(s);
    add(CG, 0, W - CG, 0); add(CG, H, W - CG, H);
    for (const [X, d] of [[0, -1], [W, 1]]) { add(X, CG, X, H / 2 - MG); add(X, H / 2 + MG, X, H - CG); add(X, H / 2 - MG, X + d * 1.9, H / 2 - MG + .7); add(X, H / 2 + MG, X + d * 1.9, H / 2 + MG - .7); add(X, CG, X + d * 1.9, CG - J); add(X, H - CG, X + d * 1.9, H - CG + J); }
    for (const [Y, d] of [[0, -1], [H, 1]]) { add(CG, Y, CG - J, Y + d * 1.9); add(W - CG, Y, W - CG + J, Y + d * 1.9); }
    return a;
  })();
  let cv, x, k = 1, s = 1, ox = 0, oy = 0, bg = null, st, drag = null, two = false;
  const HEAD = [W / 2, H * .73];

  function ball(n, px, py) { return { n, x: px, y: py, vx: 0, vy: 0, wx: 0, wy: 0, in: true, sink: 0, m: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; }
  function rack() {
    const d = R * 2 + .1, y0 = H * .27, r3 = d * .8661, b = [ball(0, ...HEAD)];
    const spots = [[0, 0], [-d / 2, -r3], [d / 2, -r3], [-d, -2 * r3], [0, -2 * r3], [d, -2 * r3]], order = [1, 2, 3, 4, 6, 5];
    spots.forEach(([a, c], i) => b.push(ball(order[i], W / 2 + a, y0 + c)));
    b.forEach(q => { q.x += (Math.random() - .5) * .16; q.y += (Math.random() - .5) * .16; tumble(q, Math.random() * 3, Math.random() * 3, .6); });
    return b;
  }
  const moving = () => st.balls.some(b => b.in && (b.vx || b.vy || b.wx || b.wy));
  const left = () => st.balls.filter(b => b.in && b.n > 0 && b.n < 6).length;
  function hud() {
    if (!two) return Shell.hud(`CHALK <big>${st.chalk}</big>`, `<big>${st.score}</big>`, left() ? `${left()} + ★` : 'SINK ★');
    const P = Versus.P[st.who]; Shell.hud(`<span style="color:${P.c}">${P.n.toUpperCase()}’S SHOT</span>`, '', left() ? `${left()} + ★` : 'SINK ★');
  }

  /* ---------- physics: a struck ball slides, then rolls; spin carries through a hit ---------- */
  function tumble(b, vx, vy, t) { // rotate the ball's markings as it rolls
    const v = Math.hypot(vx, vy); if (!v) return; const a = v * t / R, ax = -vy / v, ay = vx / v, c = Math.cos(a), sn = Math.sin(a), C = 1 - c;
    const r = [c + ax * ax * C, ax * ay * C, ay * sn, ax * ay * C, c + ay * ay * C, -ax * sn, -ay * sn, ax * sn, c], m = b.m, o = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = r[i * 3] * m[j] + r[i * 3 + 1] * m[3 + j] + r[i * 3 + 2] * m[6 + j];
    b.m = o;
  }
  function move(b, h) {
    const sx = b.vx - b.wx, sy = b.vy - b.wy, slip = Math.hypot(sx, sy);
    if (slip > SLIDE * h * 3.5) { const ux = sx / slip, uy = sy / slip; b.vx -= ux * SLIDE * h; b.vy -= uy * SLIDE * h; b.wx += ux * SLIDE * 2.5 * h; b.wy += uy * SLIDE * 2.5 * h; }
    else { // rolling
      const vx = slip ? (5 * b.vx + 2 * b.wx) / 7 : b.vx, vy = slip ? (5 * b.vy + 2 * b.wy) / 7 : b.vy, v = Math.hypot(vx, vy), nv = v - (ROLL + v * .08) * h;
      if (nv <= .35) b.vx = b.vy = b.wx = b.wy = 0; else { b.vx = b.wx = vx / v * nv; b.vy = b.wy = vy / v * nv; }
    }
    b.x += b.vx * h; b.y += b.vy * h; tumble(b, b.wx, b.wy, h);
  }
  function cushions(b) {
    for (const [ax, ay, bx, by] of SEG) {
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
      const nx = b.x - ax - dx * t, ny = b.y - ay - dy * t, d = Math.hypot(nx, ny);
      if (d >= R || !d) continue;
      const ux = nx / d, uy = ny / d; b.x += ux * (R - d); b.y += uy * (R - d);
      const vn = b.vx * ux + b.vy * uy; if (vn >= 0) continue;
      b.vx -= (1 + EC) * vn * ux; b.vy -= (1 + EC) * vn * uy; b.wx *= .45; b.wy *= .45; Shell.sfx('cushion', -vn / 90); st.cushion++;
    }
  }
  function pocket(b) {
    let hit = null;
    for (const p of POCKETS) if (Math.hypot(b.x - p[0], b.y - p[1]) < p[2]) hit = p;
    if (!hit && (b.x < -1.6 || b.x > W + 1.6 || b.y < -1.6 || b.y > H + 1.6)) hit = POCKETS.reduce((m, p) => Math.hypot(b.x - p[0], b.y - p[1]) < Math.hypot(b.x - m[0], b.y - m[1]) ? p : m);
    if (!hit) return;
    b.in = false; b.sink = 1; b.from = [b.x, b.y]; b.hole = hit; b.vx = b.vy = b.wx = b.wy = 0; st.potted.push(b.n); Shell.sfx('pot'); if (navigator.vibrate) navigator.vibrate(25);
  }
  function physics(dt) {
    const n = Math.ceil(dt * 960), h = dt / n, B = st.balls;
    for (let i = 0; i < n; i++) {
      for (const b of B) if (b.in && (b.vx || b.vy || b.wx || b.wy)) move(b, h);
      for (let a = 0; a < B.length; a++) for (let c = a + 1; c < B.length; c++) {
        const p = B[a], q = B[c]; if (!p.in || !q.in) continue;
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d >= 2 * R || !d) continue;
        const ux = dx / d, uy = dy / d, o = (2 * R - d) / 2; p.x -= ux * o; p.y -= uy * o; q.x += ux * o; q.y += uy * o;
        const rv = (q.vx - p.vx) * ux + (q.vy - p.vy) * uy; if (rv >= 0) continue;
        const j = -(1 + EB) * rv / 2; p.vx -= j * ux; p.vy -= j * uy; q.vx += j * ux; q.vy += j * uy; Shell.sfx('clack', -rv / 80); if (st.kick) burst();
      }
      for (const b of B) if (b.in) { cushions(b); pocket(b); }
    }
  }
  /* a small touching rack soaks up a hit like a row of marbles, so a hard break gets an extra push outward */
  function burst() {
    const R6 = st.balls.filter(b => b.in && b.n > 0), mx = R6.reduce((a, b) => a + b.x, 0) / R6.length, my = R6.reduce((a, b) => a + b.y, 0) / R6.length;
    R6.forEach(b => { const a = Math.atan2(b.y - my, b.x - mx) + (Math.random() - .5) * .9, v = st.kick * (.65 + Math.random() * .7); b.vx += Math.cos(a) * v; b.vy += Math.sin(a) * v; });
    st.kick = 0;
  }
  function spot(b, px, py) { // put a ball back without landing on another
    for (let off = 0; off < 40; off += .5) for (const [a, c] of [[0, off], [0, -off], [off, 0], [-off, 0]]) {
      const X = px + a, Y = py + c; if (X < R || X > W - R || Y < R || Y > H - R) continue;
      if (st.balls.every(q => q === b || !q.in || Math.hypot(q.x - X, q.y - Y) > 2 * R + .05)) { Object.assign(b, { x: X, y: Y, vx: 0, vy: 0, wx: 0, wy: 0, in: true, sink: 0 }); return; }
    }
  }
  function settle() {
    st.shooting = false;
    const cue = st.balls[0], star = st.balls.find(b => b.n === 6), P = st.potted, scratch = P.includes(0), starIn = P.includes(6), colors = P.filter(n => n > 0 && n < 6);
    if (two) return duel(star, cue, scratch, starIn, colors.length);
    if (colors.length) { colors.forEach(() => { st.run++; st.score += 100 * st.run; }); }
    let msg = colors.length > 1 ? colors.length + ' down!' : colors.length ? (st.run > 1 ? `${st.run} in a row!` : 'Nice shot') : '';
    let miss = !colors.length && st.shots > 1;
    if (starIn && !left() && !scratch) { st.score += 500 + 200 * st.chalk; return end(true); }
    if (starIn) { spot(star, W / 2, H * .27); miss = true; msg = 'Star goes last. It comes back'; }
    if (scratch) { spot(cue, ...HEAD); miss = true; msg = 'Scratch'; }
    if (miss) { st.chalk--; st.run = 0; if (!msg) msg = 'Missed: one chalk'; }
    if (msg) Shell.say(msg, 1300);
    hud(); if (st.chalk <= 0) end(false);
  }
  // two players: pot a color and shoot again; miss or scratch and the table passes. Whoever sinks the star wins.
  function duel(star, cue, scratch, starIn, potted) {
    if (starIn && !left() && !scratch) return end(true);
    let msg = '', pass = !potted || scratch;
    if (starIn) { spot(star, W / 2, H * .27); pass = true; msg = 'Star goes last. It comes back'; }
    if (scratch) { spot(cue, ...HEAD); msg = 'Scratch'; }
    if (pass) st.who = 1 - st.who;
    const P = Versus.P[st.who]; Shell.say((msg ? msg + '. ' : '') + (pass ? P.n + '’s shot' : P.n + ' again'), 1500); hud();
  }
  function end(won) { st.over = true; st.endT = .9; st.won = won; hud(); }
  function step(dt) {
    for (const b of st.balls) if (b.sink > 0) b.sink = Math.max(0, b.sink - dt * 4);
    if (st.over) { if (st.endT > 0 && (st.endT -= dt) <= 0) if (two) { Shell.sfx('win'); Versus.results([{ i: st.who, score: 1 }, { i: 1 - st.who, score: 0 }], () => start(cv), true); } else Shell.over(st.won, st.won ? 'Table cleared!' : 'Out of chalk', st.won ? `${st.shots} shots, ${st.chalk} chalk to spare` : `${left()} colors and the star left`, st.score); return; }
    if (!st.shooting) return;
    physics(dt); if (!moving()) settle();
  }
  function shoot(angle, power) {
    if (st.shooting || st.over || power <= 0) return false;
    const v = 12 + (VMAX - 12) * Math.pow(Math.min(1, power), 1.5), c = st.balls[0];
    c.vx = Math.cos(angle) * v; c.vy = Math.sin(angle) * v; c.wx = c.wy = 0; st.shooting = true; st.potted = []; st.cushion = 0; st.shots++; st.kick = st.shots === 1 ? Math.max(0, power - .5) * 190 : 0; Shell.sfx('cue', power); return true;
  }

  /* ---------- the aim line: where the cue ball goes first, and where the hit ball heads ---------- */
  function cast(ang) {
    const c = st.balls[0], ux = Math.cos(ang), uy = Math.sin(ang); let best = 200, hit = null;
    for (const b of st.balls) { if (!b.in || b === c) continue; const dx = b.x - c.x, dy = b.y - c.y, t = dx * ux + dy * uy; if (t <= 0) continue; const d2 = dx * dx + dy * dy - t * t; if (d2 >= 4 * R * R) continue; const th = t - Math.sqrt(4 * R * R - d2); if (th < best) { best = th; hit = b; } }
    for (const t of [ux < 0 ? (R - c.x) / ux : ux > 0 ? (W - R - c.x) / ux : 1e9, uy < 0 ? (R - c.y) / uy : uy > 0 ? (H - R - c.y) / uy : 1e9]) if (t < best) { best = Math.max(0, t); hit = null; }
    return { x: c.x + ux * best, y: c.y + uy * best, hit, ux, uy };
  }

  /* ---------- drawing ---------- */
  function rr(c, a, b, w, h, r) { c.beginPath(); c.moveTo(a + r, b); c.arcTo(a + w, b, a + w, b + h, r); c.arcTo(a + w, b + h, a, b + h, r); c.arcTo(a, b + h, a, b, r); c.arcTo(a, b, a + w, b, r); c.closePath(); }
  function table() {
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d');
    c.setTransform(k * s, 0, 0, k * s, k * ox, k * oy);
    let g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#8a3f22'); g.addColorStop(.5, '#5a2414'); g.addColorStop(1, '#7a3219');
    c.shadowColor = '#000'; c.shadowBlur = 20 * k; c.fillStyle = g; rr(c, -RAIL, -RAIL, W + 2 * RAIL, H + 2 * RAIL, 4.5); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = '#ffd34d'; c.lineWidth = .35; rr(c, -RAIL + .7, -RAIL + .7, W + 2 * RAIL - 1.4, H + 2 * RAIL - 1.4, 3.8); c.stroke();
    c.fillStyle = '#163a86'; c.fillRect(-1.8, -1.8, W + 3.6, H + 3.6);
    g = c.createRadialGradient(W / 2, H * .4, 2, W / 2, H / 2, H * .6); g.addColorStop(0, '#2c74d8'); g.addColorStop(1, '#1b4aa6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.04 + rnd() * .09})`; c.beginPath(); c.arc(rnd() * W, rnd() * H, .12 + rnd() * .22, 0, 7); c.fill(); }
    c.strokeStyle = '#ffffff30'; c.lineWidth = .2; c.beginPath(); c.moveTo(0, HEAD[1]); c.lineTo(W, HEAD[1]); c.stroke();
    c.lineCap = 'round'; c.strokeStyle = '#4a92f0'; c.lineWidth = 1;
    for (const [a, b, d, e] of SEG) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
    for (const [px, py, pr] of POCKETS) { c.fillStyle = '#c9972c'; c.beginPath(); c.arc(px, py, pr + .45, 0, 7); c.fill(); c.fillStyle = '#05030a'; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
    c.fillStyle = '#ffe9a3'; for (const f of [1, 2, 3]) { for (const y of [-3, H + 3]) { c.beginPath(); c.arc(W * f / 4, y, .45, 0, 7); c.fill(); } }
    for (const f of [1, 2, 3, 5, 6, 7]) for (const X of [-3, W + 3]) { c.beginPath(); c.arc(X, H * f / 8, .45, 0, 7); c.fill(); }
  }
  function resize(w, h, dpr) {
    k = dpr; s = Math.min((w - 8) / (W + 2 * RAIL), (h - 40) / (H + 2 * RAIL)); ox = (w - W * s) / 2; oy = RAIL * s + 2 + Math.max(0, (h - 40 - (H + 2 * RAIL) * s) / 2); table(); draw();
  }
  function star(px, py, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .45 : r; x[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * d, py + Math.sin(a) * d); } x.fill(); }
  function drawBall(b, px, py, r) {
    x.fillStyle = COLORS[b.n]; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    const m = b.m; // the number spot rides on the ball's surface, front and back
    for (const sign of [1, -1]) {
      const vx = m[2] * sign, vy = m[5] * sign, vz = m[8] * sign; if (vz <= .05) continue;
      x.save(); x.beginPath(); x.arc(px, py, r, 0, 7); x.clip();
      x.translate(px + vx * r * .93, py + vy * r * .93); x.rotate(Math.atan2(vy, vx)); x.scale(Math.max(.15, vz), 1);
      if (b.n === 0) { x.fillStyle = '#d8453c'; x.beginPath(); x.arc(0, 0, r * .16, 0, 7); x.fill(); }
      else { x.fillStyle = b.n === 6 ? '#ffd34d' : '#fff'; if (b.n === 6) star(0, 0, r * .62); else { x.beginPath(); x.arc(0, 0, r * .5, 0, 7); x.fill(); x.rotate(-Math.atan2(vy, vx)); x.fillStyle = '#111'; x.font = `bold ${r * .72}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.n, 0, r * .04); } }
      x.restore();
    }
    let g = x.createRadialGradient(px - r * .38, py - r * .42, 0, px, py, r); g.addColorStop(0, '#ffffffaa'); g.addColorStop(.25, '#ffffff22'); g.addColorStop(.65, '#00000000'); g.addColorStop(1, '#00000077');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  function line(a, b, c, d, col, w, dash) { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.setLineDash([]); }
  function draw() {
    if (!bg) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(bg, 0, 0);
    x.setTransform(k * s, 0, 0, k * s, k * ox, k * oy);
    for (const b of st.balls) if (b.in) { x.fillStyle = '#0005'; x.beginPath(); x.ellipse(b.x + .45, b.y + .65, R, R, 0, 0, 7); x.fill(); }
    for (const b of st.balls) {
      if (b.in) drawBall(b, b.x, b.y, R);
      else if (b.sink > 0) { const t = 1 - b.sink; x.globalAlpha = b.sink; drawBall(b, b.from[0] + (b.hole[0] - b.from[0]) * t, b.from[1] + (b.hole[1] - b.from[1]) * t, R * (.55 + .45 * b.sink)); x.globalAlpha = 1; }
    }
    const c = st.balls[0];
    if (!st.shooting && !st.over && drag && drag.power > 0) {
      const a = drag.angle, t = cast(a), pw = drag.power;
      line(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, t.x, t.y, '#fff', .35, [1.1, .8]);
      x.strokeStyle = '#fff'; x.lineWidth = .28; x.beginPath(); x.arc(t.x, t.y, R, 0, 7); x.stroke();
      if (t.hit) { const nx = (t.hit.x - t.x) / (2 * R), ny = (t.hit.y - t.y) / (2 * R); line(t.hit.x, t.hit.y, t.hit.x + nx * 11, t.hit.y + ny * 11, '#ffd34d', .45);
        const dot = t.ux * nx + t.uy * ny, tx = t.ux - nx * dot, ty = t.uy - ny * dot; line(t.x, t.y, t.x + tx * 8, t.y + ty * 8, '#ffffff99', .28); }
      // the cue draws back as you pull
      const d0 = R + .8 + pw * 9, ux = -Math.cos(a), uy = -Math.sin(a);
      x.lineCap = 'round'; line(c.x + ux * d0, c.y + uy * d0, c.x + ux * (d0 + 30), c.y + uy * (d0 + 30), '#e8c486', .85); line(c.x + ux * (d0 + 20), c.y + uy * (d0 + 20), c.x + ux * (d0 + 30), c.y + uy * (d0 + 30), '#7b3fbf', 1.1); line(c.x + ux * d0, c.y + uy * d0, c.x + ux * (d0 + 1), c.y + uy * (d0 + 1), '#7fd7ff', .85);
    }
    // power bar along the bottom
    x.setTransform(k, 0, 0, k, 0, 0); const w = cv.width / k, h = cv.height / k;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 14px system-ui';
    if (drag && drag.power > 0 && !st.shooting) { x.fillStyle = '#ffffff22'; rr(x, 16, h - 26, w - 32, 18, 9); x.fill(); x.fillStyle = `hsl(${130 - 130 * drag.power},90%,55%)`; rr(x, 16, h - 26, Math.max(18, (w - 32) * drag.power), 18, 9); x.fill(); x.fillStyle = '#fff'; x.fillText('POWER ' + Math.round(drag.power * 100) + '%', w / 2, h - 34); }
    else if (!st.shooting && !st.over) { x.fillStyle = '#cfc8ee'; x.fillText(drag ? 'Let go here to cancel' : 'Pull back anywhere, let go to shoot', w / 2, h - 16); }
  }

  /* ---------- touch ---------- */
  function pull(e) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, len = Math.hypot(dx, dy), full = Math.min(190, cv.clientHeight * .34);
    drag.power = len < 16 ? 0 : Math.min(1, (len - 16) / full);
    if (drag.power > 0) drag.angle = Math.atan2(-dy, -dx);
  }
  function start(canvas) {
    cv = canvas; x = cv.getContext('2d'); two = !!window.Versus && Versus.n === 2; st = { who: 0, balls: rack(), chalk: CHALK, score: 0, run: 0, shots: 0, potted: [], shooting: false, over: false, cushion: 0 }; drag = null; hud();
    cv.onpointerdown = e => { if (st.shooting || st.over || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, power: 0, angle: -Math.PI / 2 }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} };
    cv.onpointermove = e => { if (drag && e.pointerId === drag.id) pull(e); };
    cv.onpointerup = e => { if (!drag || e.pointerId !== drag.id) return; pull(e); const d = drag; drag = null; shoot(d.angle, d.power); };
    cv.onpointercancel = () => { drag = null; };
    Shell.say('Break!', 900);
  }
  window.TEST = { get st() { return st; }, step, draw, shoot, cast, W, H, R };
  if (window.Versus) Versus.setup(2);
  Shell.run({ key: 'pool', name: 'Starlite Pool', slogan: 'Five colors. One star. Clear the night.', how: 'Pull back to shoot. Sink the colors, then the star. A miss costs a chalk.', start, step, draw, resize });
})();
