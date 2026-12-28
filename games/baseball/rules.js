// Swing Batter Batter! Rules only: no drawing, no sound. Runs in the page and in node for balance tests.
(function (root) {
  const W = 390;
  const NAMES = ['Dusty Malone', 'Peaches Ortiz', 'Big Tuna Kowalski', 'Sunny Park', 'Moose Delgado', 'Jojo Banks', 'Slim Whitaker', 'Rocket Nakamura', 'Biscuit O’Hare'];
  const SEEDS = [[6, 3, 6, 8], [7, 4, 7, 6], [5, 8, 3, 2], [8, 3, 5, 7], [4, 9, 4, 3], [6, 5, 6, 5], [5, 4, 8, 6], [4, 6, 4, 9], [3, 5, 5, 4]];
  const ATTR = ['contact', 'power', 'eye', 'speed'];
  const blank = () => ({ g: 0, pa: 0, ab: 0, h: 0, d: 0, t: 0, hr: 0, rbi: 0, r: 0, bb: 0, so: 0 });
  const newRoster = () => NAMES.map((name, i) => ({ name, contact: SEEDS[i][0], power: SEEDS[i][1], eye: SEEDS[i][2], speed: SEEDS[i][3], stats: blank() }));
  const newRecords = () => ({ games: 0, best: 0, mostHR: 0, mostH: 0, streak: 0, runs: 0, hr: 0 });

  const PITCH = {
    fast: { name: 'Fastball', ms: 820, brk: 0, ease: 1.55 },
    change: { name: 'Changeup', ms: 1220, brk: 0, ease: 2.0 },
    curve: { name: 'Curveball', ms: 1060, brk: 62, ease: 1.5 },
    slider: { name: 'Slider', ms: 900, brk: -44, ease: 1.55 },
    heat: { name: 'HEATER', ms: 660, brk: 0, ease: 1.5 }
  };
  const levelFor = runs => Math.min(8, 1 + Math.floor(runs / 4));
  const speedMul = lvl => Math.max(.78, 1 - .033 * (lvl - 1));

  function makePitch(lvl, balls, strikes, rnd = Math.random) {
    const mix = ['fast', 'fast', 'change'];
    if (lvl >= 2) mix.push('curve', 'curve'); else if (rnd() < .5) mix.push('curve');
    if (lvl >= 3) mix.push('slider'); if (lvl >= 4) mix.push('heat');
    const type = mix[Math.floor(rnd() * mix.length)], p = PITCH[type];
    const ball = rnd() < (balls >= 3 ? .12 : strikes >= 2 ? .34 : .27);
    const side = rnd() < .5 ? -1 : 1;
    // x is where the ball crosses the plate, measured from the middle of the plate. The zone is +-ZONE.
    const x = ball ? side * (49 + rnd() * 15) : (rnd() * 2 - 1) * 22;
    return { type, name: p.name, ms: Math.round(p.ms * speedMul(lvl)), brk: p.brk, ease: p.ease, x, ball };
  }
  const ZONE = 31, WEAK = .78;
  // Ball position along its flight. u: 0 at the hand, 1 on the plate.
  const pitchX = (p, u) => (p.x - p.brk) * u + p.brk * u * u * u;

  const windowMs = (b, power, chase) => (215 + b.contact * 10) * (power ? .66 : 1) * (chase ? .55 : 1);
  const hrWidth = (power, lvl) => Math.max(36, 68 - lvl * 4) + power * 3;

  // The wall: two rows of pockets that slide sideways and wrap. Levels resize, reorder and speed them up.
  function rows(lvl, batterPower) {
    const o = Math.min(1.75, 1 + .11 * (lvl - 1)), s = Math.max(.72, 1 - .045 * (lvl - 1));
    const low = [['1B', 90 * s], ['OUT', 30 * o], ['2B', 72 * s], ['1B', 84 * s], ['OUT', 30 * o], ['3B', 54 * s], ['1B', 70 * s], ['OUT', 30 * o]];
    if (lvl % 2 === 0) { const a = low[2]; low[2] = low[5]; low[5] = a; }
    const hr = hrWidth(batterPower, lvl);
    const up = [['HR', hr], ['CAUGHT', 40 * o], ['2B', 66 * s], ['CAUGHT', 40 * o], ['3B', 52 * s], ['2B', 56 * s], ['CAUGHT', 38 * o]];
    const lay = list => { let at = 0; const segs = list.map(([k, w]) => { const g = { k, at, w }; at += w; return g; }); return { segs, len: at }; };
    // Make each loop at least as wide as the screen so a pocket is never on screen twice.
    const fit = r => { if (r.len >= W) return r; const f = W / r.len; return { len: W, segs: r.segs.map(g => ({ k: g.k, at: g.at * f, w: g.w * f })) }; };
    return { low: fit(lay(low)), up: fit(lay(up)), vLow: lvl === 1 ? 14 : 14 + lvl * 7, vUp: -(lvl === 1 ? 18 : 18 + lvl * 8) };
  }
  const mod = (a, n) => ((a % n) + n) % n;
  function pocketAt(row, shift, x) { const q = mod(x - shift, row.len); return row.segs.find(g => q >= g.at && q < g.at + g.w) || row.segs[row.segs.length - 1]; }

  const SWEET = .11;
  // A dead-on swing shuts every OUT pocket: it goes to the closest hit (a homer if one is near).
  function steer(row, shift, x) {
    let best = null;
    for (const s of row.segs) { if (s.k === 'OUT' || s.k === 'CAUGHT') continue;
      const left = mod(s.at + shift, row.len);
      for (const l of [left - row.len, left, left + row.len]) { const pad = Math.min(24, s.w / 2 - 1), tx = Math.max(l + pad, Math.min(l + s.w - pad, x)); if (tx < 10 || tx > W - 10) continue; const d = Math.abs(tx - x) - (s.k === 'HR' ? 90 : 0); if (!best || d < best.d) best = { d, x: tx, seg: s }; } }
    return best;
  }

  // e: swing time minus the time the ball is on the plate, in ms. Negative is early.
  function contact(e, batter, pitch, power) {
    const chase = pitch.ball, win = windowMs(batter, power, chase), q = e / win, a = Math.abs(q);
    if (a > 1.25) return { kind: 'miss', e, q, chase };
    if (a > 1) return { kind: 'foul', e, q, chase };
    // Badly early or late on a tap is a weak grounder the infield eats. It never reaches the wall.
    if (!power && a > WEAK) return { kind: 'weak', e, q, chase, x: W / 2 + q * 150 };
    // Early pulls the ball left, late pushes it right. Nothing random: the pocket you see is the pocket you get.
    return { kind: 'hit', e, q, chase, power, x: W / 2 + q * 176, perfect: a < SWEET };
  }

  function newGame() { return { runs: 0, outs: 0, balls: 0, strikes: 0, up: 0, bases: [null, null, null], h: 0, hr: 0, bb: 0, streak: 0, box: Array.from({ length: 9 }, () => ({})), kinds: {}, lastHR: false, cards: [], over: false }; }

  function advance(g, roster, n, rnd) {
    const scored = [], moves = [], next = [null, null, null], me = g.up;
    for (let b = 2; b >= 0; b--) {
      const id = g.bases[b]; if (id == null) continue;
      let to = b + n, extra = false;
      // A fast runner can take one more base on a single or double.
      if (n < 3 && to < 3 && (n === 2 || b === 1 || b === 0) && !next[to + 1] && to + 1 !== b) {
        const room = to + 1 >= 3 || next[to + 1] == null;
        if (room && rnd() < roster[id].speed * .06) { to++; extra = true; }
      }
      if (to >= 3) scored.push(id); else { while (next[to] != null) to++; if (to >= 3) scored.push(id); else next[to] = id; }
      moves.push({ id, from: b, to: Math.min(3, to), extra });
    }
    if (n >= 4) scored.push(me); else next[n - 1] = me;
    moves.push({ id: me, from: -1, to: n >= 4 ? 3 : n - 1 });
    g.bases = next; return { scored, moves };
  }
  function walk(g) {
    const b = g.bases, me = g.up, scored = [], moves = [{ id: me, from: -1, to: 0 }];
    if (b[0] != null) { if (b[1] != null) { if (b[2] != null) { scored.push(b[2]); moves.push({ id: b[2], from: 2, to: 3 }); } moves.push({ id: b[1], from: 1, to: 2 }); b[2] = b[1]; } moves.push({ id: b[0], from: 0, to: 1 }); b[1] = b[0]; }
    b[0] = me; return { scored, moves };
  }

  const CARDS = [
    { id: 'slam', name: 'Grand Slam', how: 'Homer, bases loaded' },
    { id: 'ten', name: 'Ten-Run Game', how: '10 runs in a game' },
    { id: 'cycle', name: 'The Cycle', how: 'One batter, all four hits' },
    { id: 'moon', name: 'Moonshot', how: 'Homer, perfect timing' },
    { id: 'b2b', name: 'Back to Back', how: 'Two homers in a row' },
    { id: 'five', name: 'Hit Parade', how: 'Five hits in a row' },
    { id: 'eye', name: 'Good Eye', how: '3 walks in a game' },
    { id: 'round', name: 'Around the Horn', how: 'Team gets all four hits' }
  ];

  // Apply one finished pitch. what: 'ball' | 'strike' | 'whiff' | 'foul' | a pocket name. Returns what to show.
  function apply(g, roster, rec, what, info = {}, rnd = Math.random) {
    const id = g.up, b = roster[id], s = b.stats, box = g.box[id], ev = { what, batter: id, scored: [], moves: [], done: true, cards: [] };
    const hitN = { '1B': 1, '2B': 2, '3B': 3, HR: 4 }[what];
    const out = () => { g.outs++; g.streak = 0; g.lastHR = false; };
    if (what === 'ball') { g.balls++; if (g.balls < 4) { ev.done = false; } else { ev.what = 'walk'; s.bb++; g.bb++; const w = walk(g); ev.scored = w.scored; ev.moves = w.moves; s.rbi += w.scored.length; } }
    else if (what === 'strike' || what === 'whiff') { g.strikes++; if (g.strikes < 3) ev.done = false; else { ev.what = 'strikeout'; s.so++; s.ab++; out(); } }
    else if (what === 'foul') { if (g.strikes < 2) g.strikes++; ev.done = false; }
    else if (hitN) {
      s.ab++; s.h++; g.h++; g.streak++; if (hitN === 2) s.d++; if (hitN === 3) s.t++; if (hitN === 4) { s.hr++; g.hr++; rec.hr++; }
      const loaded = g.bases.every(x => x != null), a = advance(g, roster, hitN, rnd);
      ev.scored = a.scored; ev.moves = a.moves; s.rbi += a.scored.length; box[what] = 1; g.kinds[what] = 1; ev.slam = hitN === 4 && loaded;
    } else { s.ab++; out(); }
    for (const r of ev.scored) roster[r].stats.r++;
    g.runs += ev.scored.length;
    const earn = c => { if (!g.cards.includes(c)) { g.cards.push(c); ev.cards.push(c); } };
    if (ev.slam) earn('slam');
    if (g.runs >= 10) earn('ten');
    if (box['1B'] && box['2B'] && box['3B'] && box.HR) earn('cycle');
    if (what === 'HR' && info.perfect) earn('moon');
    if (what === 'HR' && g.lastHR) earn('b2b');
    if (g.streak >= 5) earn('five');
    if (g.bb >= 3) earn('eye');
    if (g.kinds['1B'] && g.kinds['2B'] && g.kinds['3B'] && g.kinds.HR) earn('round');
    if (ev.done) {
      s.pa++; if (hitN) g.lastHR = hitN === 4; else if (ev.what === 'walk') g.lastHR = false;
      g.balls = 0; g.strikes = 0; g.up = (g.up + 1) % 9;
      rec.streak = Math.max(rec.streak, g.streak);
      if (g.outs >= 3) { g.over = true; rec.games++; rec.runs += g.runs; rec.best = Math.max(rec.best, g.runs); rec.mostHR = Math.max(rec.mostHR, g.hr); rec.mostH = Math.max(rec.mostH, g.h); for (const p of roster) p.stats.g++; }
    }
    return ev;
  }
  const upgradeCost = v => v;

  const E = { W, ZONE, WEAK, SWEET, steer, NAMES, ATTR, CARDS, PITCH, blank, newRoster, newRecords, newGame, makePitch, pitchX, windowMs, hrWidth, rows, pocketAt, contact, apply, levelFor, speedMul, upgradeCost };
  if (typeof module !== 'undefined') module.exports = E; else root.E = E;
})(this);
