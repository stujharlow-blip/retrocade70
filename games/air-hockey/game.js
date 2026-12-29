/* Moonpuck: air hockey, one player against the house, first to seven. Table units: 100 x 170. */
'use strict';
(() => {
  const W = 100, H = 170, PR = 5, MR = 8, GOAL = 44, CORNER = 11, RIM = 7, VMAX = 320, WIN = 7;
  const GL = (W - GOAL) / 2, GR = (W + GOAL) / 2;
  const LEVELS = [ // house speed, acceleration, reaction delay (s), aim error
    { v: 42, a: 260, react: .42, err: 26, hit: 65, mul: 1 }, { v: 70, a: 500, react: .25, err: 17, hit: 115, mul: 2 }, { v: 125, a: 1100, react: .12, err: 8, hit: 185, mul: 3 }];
  let cv, x, k = 1, s = 1, ox = 0, oy = 0, bg = null, L, st, finger = { me: null, ai: null }, two = false, lvl = 1;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  function newState() { return { puck: { x: W / 2, y: H * .62, vx: 0, vy: 0 }, me: mal(W / 2, H - 22), ai: mal(W / 2, 22), mine: 0, theirs: 0, wait: .8, trail: [], flash: 0, think: 0, seen: null, aimX: W / 2, bestRally: 0, rally: 0, still: 0, ended: false, sparks: [] }; }
  function mal(px, py) { return { x: px, y: py, vx: 0, vy: 0, tx: px, ty: py }; }
  function serve(toMe) { const p = st.puck; p.x = W / 2; p.y = toMe ? H * .62 : H * .38; p.vx = p.vy = 0; st.wait = .9; st.trail = []; st.still = 0; st.seen = null; }

  function hud() { if (two) Shell.hud('', `First to ${WIN}`, ''); else Shell.hud(`HOUSE <big>${st.theirs}</big>`, `to ${WIN}`, `<big>${st.mine}</big> YOU`); }

  /* ---------- physics ---------- */
  function collideMallet(p, m, who) {
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), min = PR + MR;
    if (d >= min) return;
    const nx = d ? dx / d : 0, ny = d ? dy / d : (who === 'me' ? -1 : 1);
    p.x = m.x + nx * min; p.y = m.y + ny * min;
    const rv = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
    if (rv < 0) { const j = -(1 + .88) * rv; p.vx += j * nx; p.vy += j * ny; Shell.sfx('mallet', -rv / 220); spark(p.x - nx * PR, p.y - ny * PR, -rv); if (who === 'me') st.rally++; }
  }
  function spark(px, py, v) { if (v < 90) return; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; st.sparks.push({ x: px, y: py, vx: Math.cos(a) * v * .25, vy: Math.sin(a) * v * .25, t: .25 }); } }
  function bounce(p, nx, ny) { // n points into the table
    const vn = p.vx * nx + p.vy * ny; if (vn >= 0) return;
    p.vx -= (1 + .9) * vn * nx; p.vy -= (1 + .9) * vn * ny; Shell.sfx('wall', -vn / 200);
  }
  function walls(p) {
    const inGoal = p.x > GL && p.x < GR;
    for (const [cx, cy, sx, sy] of [[CORNER, CORNER, -1, -1], [W - CORNER, CORNER, 1, -1], [CORNER, H - CORNER, -1, 1], [W - CORNER, H - CORNER, 1, 1]]) {
      if ((p.x - cx) * sx > 0 && (p.y - cy) * sy > 0) { const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy), max = CORNER - PR;
        if (d > max) { p.x = cx + dx / d * max; p.y = cy + dy / d * max; bounce(p, -dx / d, -dy / d); } return; }
    }
    if (p.x < PR) { p.x = PR; bounce(p, 1, 0); } if (p.x > W - PR) { p.x = W - PR; bounce(p, -1, 0); }
    if (!inGoal) { if (p.y < PR) { p.y = PR; bounce(p, 0, 1); } if (p.y > H - PR) { p.y = H - PR; bounce(p, 0, -1); } }
    // rounded goal posts
    for (const [gx, gy] of [[GL, 0], [GR, 0], [GL, H], [GR, H]]) { const dx = p.x - gx, dy = p.y - gy, d = Math.hypot(dx, dy); if (d < PR && d > 0) { p.x = gx + dx / d * PR; p.y = gy + dy / d * PR; bounce(p, dx / d, dy / d); } }
  }
  function limit(m, side) {
    m.x = clamp(m.x, MR, W - MR);
    m.y = side > 0 ? clamp(m.y, H / 2 + MR * .6, H - MR) : clamp(m.y, MR, H / 2 - MR * .6);
  }

  /* ---------- the house ---------- */
  function mirror(px) { const lo = PR, span = W - 2 * PR; let t = (px - lo) % (2 * span); if (t < 0) t += 2 * span; return lo + (t > span ? 2 * span - t : t); }
  function house(dt) {
    const a = st.ai, p = st.puck;
    st.think -= dt;
    if (st.think <= 0 || !st.seen) { st.think = L.react; st.seen = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, t: 0 }; st.wobble = (Math.random() - .5) * 2 * L.err; }
    const q = st.seen; q.t += dt;
    const px = mirror(q.x + q.vx * q.t), py = q.y + q.vy * q.t, speed = Math.hypot(p.vx, p.vy);
    let tx = W / 2, ty = 16, fast = .7;
    if (p.y < H / 2 + 4 && (p.vy > -60 || speed < 90)) {
      // attack: come from behind the puck along the line to your goal
      const lead = .09, ax = mirror(p.x + p.vx * lead), ay = p.y + p.vy * lead;
      let gx = st.aimX + st.wobble - ax, gy = H - ay; const d = Math.hypot(gx, gy); gx /= d; gy /= d;
      const behind = (a.x - ax) * gx + (a.y - ay) * gy < -(MR + PR) * .5 && Math.abs((a.x - ax) * gy - (a.y - ay) * gx) < 6;
      if (ay < MR + PR + 3) { tx = ax + (ax < W / 2 ? 9 : -9); ty = MR; if (a.y < ay + 2 && Math.abs(a.x - ax) < 16) { tx = ax; ty = ay + 6; } fast = 1; }
      else if (behind) { tx = ax + gx * 22; ty = ay + gy * 22; fast = 1; }
      else { tx = ax - gx * (MR + PR + 4) + st.wobble * .2; ty = ay - gy * (MR + PR + 4); fast = .9;
        if (a.y > ay - 4 && Math.abs(a.x - ax) < MR + PR + 2) tx = ax + (ax < W / 2 ? 1 : -1) * (MR + PR + 5); } // go round, never knock it into your own net
    } else if (q.vy < -20) { // defend: meet it where it will cross the house line
      const t = Math.max(0, (18 - q.y) / q.vy); tx = mirror(q.x + q.vx * t) + st.wobble * .35; ty = 15; fast = 1;
    } else tx = W / 2 + (px - W / 2) * .5;
    tx = clamp(tx, MR, W - MR); ty = clamp(ty, MR, H / 2 - MR * .6);
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), vmax = Math.min((fast === 1 ? Math.max(L.v, L.hit) : L.v) * fast, d / Math.max(dt, .016));
    const wvx = d ? dx / d * vmax : 0, wvy = d ? dy / d * vmax : 0, ex = wvx - a.vx, ey = wvy - a.vy, e = Math.hypot(ex, ey), lim = L.a * dt * (fast === 1 ? 1.6 : 1);
    a.vx += e > lim ? ex / e * lim : ex; a.vy += e > lim ? ey / e * lim : ey;
  }

  function goal(mineScored) {
    st.flash = 1; st.flashTop = mineScored; if (mineScored) st.mine++; else st.theirs++;
    st.bestRally = Math.max(st.bestRally, st.rally); st.rally = 0; st.aimX = W / 2 + (Math.random() - .5) * GOAL * 1.6;
    Shell.sfx(mineScored ? 'goal' : 'against'); if (navigator.vibrate) navigator.vibrate(mineScored ? 60 : 30);
    if (!two) Shell.say(mineScored ? 'GOAL!' : 'House scores', 900); hud();
    if (st.mine >= WIN || st.theirs >= WIN) { st.ended = true; st.endT = 1.1; st.puck.y = -99; st.puck.vx = st.puck.vy = 0; }
    else serve(!mineScored);
  }
  // a player's mallet follows the finger; its speed is what gets passed to the puck
  function follow(m, dt) { let vx = (m.tx - m.x) / dt, vy = (m.ty - m.y) / dt; const v = Math.hypot(vx, vy); if (v > 520) { vx *= 520 / v; vy *= 520 / v; } m.vx = vx; m.vy = vy; }
  function step(dt) {
    if (st.ended) { if (st.endT > 0 && (st.endT -= dt) <= 0) finish(); return; }
    const me = st.me, p = st.puck;
    if (two) follow(st.ai, dt); else house(dt);
    follow(me, dt);
    if (st.wait > 0) st.wait -= dt;
    const n = Math.max(1, Math.ceil(dt * 900)), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const [m, side] of [[me, 1], [st.ai, -1]]) { m.x += m.vx * h; m.y += m.vy * h; limit(m, side); }
      if (st.wait > 0.35) continue;
      p.x += p.vx * h; p.y += p.vy * h;
      const f = Math.max(0, 1 - .22 * h); p.vx *= f; p.vy *= f;
      collideMallet(p, me, 'me'); collideMallet(p, st.ai, 'ai'); walls(p);
      // a mallet may trap the puck against the rail: the mallet gives way
      for (const [m, side] of [[me, 1], [st.ai, -1]]) { const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d < PR + MR - .01 && d > 0) { m.x = p.x + dx / d * (PR + MR); m.y = p.y + dy / d * (PR + MR); limit(m, side); } }
      const v = Math.hypot(p.vx, p.vy); if (v > VMAX) { p.vx *= VMAX / v; p.vy *= VMAX / v; }
      if (p.y < -PR) { goal(true); break; } if (p.y > H + PR) { goal(false); break; }
    }
    // nothing sticks forever: a puck resting out of reach drifts back into play
    const mid = Math.abs(p.y - H / 2) < MR * .6 + 1;
    st.still = Math.hypot(p.vx, p.vy) < 6 && st.wait <= 0 ? st.still + dt : 0;
    if (st.still > (mid ? 1.2 : 6)) { p.vy += !two ? 45 : mid ? (Math.random() < .5 ? -45 : 45) : (p.y < H / 2 ? 45 : -45); p.vx += (W / 2 - p.x) * .5; st.still = 0; }
    st.trail.push([p.x, p.y]); if (st.trail.length > 7) st.trail.shift();
    st.sparks = st.sparks.filter(q => (q.t -= dt) > 0); st.sparks.forEach(q => { q.x += q.vx * dt; q.y += q.vy * dt; });
    st.flash = Math.max(0, st.flash - dt * 1.4);
  }
  function finish() {
    st.endT = 0;
    if (two) { st.flash = 0; draw(); Versus.results([{ i: 0, score: st.mine }, { i: 1, score: st.theirs }], () => start(cv, lvl)); Shell.sfx('win'); return; }
    const won = st.mine > st.theirs, score = (st.mine * 100 + (won ? (WIN - st.theirs) * 150 + 500 : 0)) * L.mul;
    Shell.over(won, won ? 'You beat the house!' : 'The house wins', `${st.mine} to ${st.theirs}`, score);
  }

  /* ---------- drawing ---------- */
  function rr(c, a, b, w, h, r) { c.beginPath(); c.moveTo(a + r, b); c.arcTo(a + w, b, a + w, b + h, r); c.arcTo(a + w, b + h, a, b + h, r); c.arcTo(a, b + h, a, b, r); c.arcTo(a, b, a + w, b, r); c.closePath(); }
  function table() {
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d');
    c.setTransform(k * s, 0, 0, k * s, k * ox, k * oy);
    c.shadowColor = '#2fe6d0'; c.shadowBlur = 24 * k; c.fillStyle = '#151a46'; rr(c, -RIM, -RIM, W + 2 * RIM, H + 2 * RIM, CORNER + RIM); c.fill(); c.shadowBlur = 0;
    c.lineWidth = .8; c.strokeStyle = '#7ff5ff'; c.stroke();
    const g = c.createRadialGradient(W / 2, H / 2, 5, W / 2, H / 2, H * .62); g.addColorStop(0, '#f4fdff'); g.addColorStop(1, '#bfe6f7');
    c.fillStyle = g; rr(c, 0, 0, W, H, CORNER); c.fill();
    c.save(); c.clip();
    c.fillStyle = '#5b86a844'; for (let i = 5; i < W; i += 7.5) for (let j = 5; j < H; j += 7.5) { c.beginPath(); c.arc(i, j, .55, 0, 7); c.fill(); }
    c.lineWidth = 1.4; c.strokeStyle = '#e0486f'; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
    c.beginPath(); c.arc(W / 2, H / 2, 17, 0, 7); c.stroke();
    // the moon at centre
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(W / 2, H / 2, 9, 0, 7); c.fill(); c.fillStyle = '#e9f8ff'; c.beginPath(); c.arc(W / 2 + 4.5, H / 2 - 3, 8, 0, 7); c.fill();
    c.strokeStyle = '#2b6fd6'; for (const y of [0, H]) { c.beginPath(); c.arc(W / 2, y, GOAL / 2 + 6, 0, 7); c.stroke(); }
    c.restore();
    for (const [y, col, d] of [[0, '#ff4f8b', -1], [H, '#2fe6d0', 1]]) { c.fillStyle = '#05030f'; c.fillRect(GL, y + (d < 0 ? -RIM + 1.5 : 0), GOAL, RIM - 1.5);
      c.fillStyle = col; c.fillRect(GL, y + d * (RIM - 2.4) - .8, GOAL, 1.6); for (const gx of [GL, GR]) { c.beginPath(); c.arc(gx, y, 1.6, 0, 7); c.fill(); } }
  }
  function resize(w, h, dpr) {
    k = dpr; const pad = Math.max(34, Math.min(90, h * .1)); // room for a thumb below your goal
    const above = two ? pad : 6; // two players: the same room for a thumb at both ends
    s = Math.min((w - 12) / (W + 2 * RIM), (h - pad - above) / (H + 2 * RIM));
    ox = (w - W * s) / 2; oy = (two ? above : 4) + RIM * s + Math.max(0, (h - pad - above - (H + 2 * RIM) * s) / 2); table(); draw();
  }
  function disc(px, py, r, a, b, knob) {
    x.fillStyle = '#0004'; x.beginPath(); x.arc(px + 1, py + 1.6, r, 0, 7); x.fill();
    let g = x.createRadialGradient(px - r * .4, py - r * .4, r * .1, px, py, r); g.addColorStop(0, a); g.addColorStop(1, b);
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    x.lineWidth = .7; x.strokeStyle = '#ffffffaa'; x.beginPath(); x.arc(px, py, r - .9, 0, 7); x.stroke();
    if (knob) { x.fillStyle = '#0003'; x.beginPath(); x.arc(px, py + .5, r * .5, 0, 7); x.fill(); g = x.createRadialGradient(px - 1.5, py - 2, .5, px, py - 1, r * .45); g.addColorStop(0, '#fff'); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.arc(px, py - 1, r * .43, 0, 7); x.fill(); }
  }
  function draw() {
    if (!bg) return; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(bg, 0, 0);
    x.setTransform(k * s, 0, 0, k * s, k * ox, k * oy);
    if (st.flash > 0) { x.globalAlpha = st.flash * .5; x.fillStyle = st.flashTop ? '#2fe6d0' : '#ff4f8b'; rr(x, 0, st.flashTop ? 0 : H / 2, W, H / 2, CORNER); x.fill(); x.globalAlpha = 1; }
    const p = st.puck;
    st.trail.forEach(([a, b], i) => { x.globalAlpha = i / st.trail.length * .22; x.fillStyle = '#7a2bd6'; x.beginPath(); x.arc(a, b, PR * (.5 + i / 16), 0, 7); x.fill(); }); x.globalAlpha = 1;
    if (p.y > -20) disc(p.x, p.y, PR, '#c58bff', '#4a1590');
    disc(st.ai.x, st.ai.y, MR, '#ff8fb4', '#b4123f', true); disc(st.me.x, st.me.y, MR, '#8dfff0', '#077c78', true);
    x.fillStyle = '#ffd34d'; st.sparks.forEach(q => x.fillRect(q.x - .7, q.y - .7, 1.4, 1.4));
    if (two) for (const [turn, mine, col] of [[0, st.mine, '#077c78'], [Math.PI, st.theirs, '#b4123f']]) { // each score faces its own player
      x.save(); x.translate(W / 2, H / 2); x.rotate(turn); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col;
      x.font = '900 16px system-ui,sans-serif'; x.fillText(mine, W / 2 - 9, 12);
      if (st.flash > .25) { x.font = 'italic 900 13px system-ui,sans-serif'; x.fillText((st.flashTop === (turn === 0)) ? 'GOAL!' : 'THEY SCORE', 0, 30); }
      x.restore();
    }
  }

  /* ---------- touch: the mallet sits a little ahead of your finger so you can see it ---------- */
  function aim(e, side) {
    const r = cv.getBoundingClientRect(), m = st[side], ahead = side === 'me' ? -40 : 40;
    const a = (e.clientX - r.left - ox) / s, b = (e.clientY - r.top - oy + ahead) / s;
    m.tx = clamp(a, MR, W - MR); m.ty = side === 'me' ? clamp(b, H / 2 + MR * .6, H - MR) : clamp(b, MR, H / 2 - MR * .6);
  }
  function start(canvas, level) {
    cv = canvas; x = cv.getContext('2d'); lvl = level; L = LEVELS[level]; two = !!window.Versus && Versus.n === 2; st = newState(); finger = { me: null, ai: null };
    document.getElementById('app').style.maxWidth = two ? '760px' : ''; // two thumbs-apiece need the whole iPad
    hud();
    const sideOf = id => finger.me === id ? 'me' : finger.ai === id ? 'ai' : null;
    cv.onpointerdown = e => { // two players: the half you touch is your mallet
      const side = two && e.clientY - cv.getBoundingClientRect().top < oy + H * s / 2 ? 'ai' : 'me';
      if (finger[side] !== null) return; finger[side] = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {} aim(e, side);
    };
    cv.onpointermove = e => { const side = sideOf(e.pointerId); if (side) aim(e, side); };
    cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = e => { const side = sideOf(e.pointerId); if (side) finger[side] = null; };
    Shell.say(two ? 'One at each end' : 'Drag your mallet', 1100);
  }
  window.TEST = { get st() { return st; }, step, draw, W, H, PR, MR };
  if (window.Versus) Versus.setup(2);
  Shell.run({ key: 'airhockey', name: 'Moonpuck', slogan: 'Low gravity. High speed. Beat the house.', how: 'Drag your mallet. First to seven wins.', levels: ['Rookie', 'Regular', 'Champ'], start, step, draw, resize });
})();
