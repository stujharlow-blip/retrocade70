// Ball-rolling alley physics. No drawing here, so the tests can roll thousands of balls.
// Metres. x across (right +), z away from the player, y up.
export const R = .037, G = 9.8;
export const LANE = { half: .37, ramp: 2.4, lip: 2.7, lipY: .165, elev: 40 * Math.PI / 180 };
export const BOARD = { z: 3.0, y: .10, tilt: 35 * Math.PI / 180, len: 1.15, half: .37 };
export let COLLAR = .05, WIRE = .007, BITE = .5, RIMB = 1.22;
export function tune(c, b, r) { COLLAR = c; BITE = b; RIMB = r; }
const ct = Math.cos(BOARD.tilt), st = Math.sin(BOARD.tilt);
// u across the board, s up the slope. Later rings sit inside earlier ones.
export const RINGS = [
  { v: 20, u: 0, s: .42, r: .31 },
  { v: 30, u: 0, s: .335, r: .12 },
  { v: 40, u: 0, s: .565, r: .09 },
  { v: 50, u: 0, s: .85, r: .074 },
  { v: 100, u: -.27, s: 1.0, r: .07 },
  { v: 100, u: .27, s: 1.0, r: .07 },
];
export const holeAt = k => ({ u: k.u, s: k.s - k.r + R + .006 });
export const toWorld = (u, s, n) => ({ x: u, y: BOARD.y + s * st + n * ct, z: BOARD.z + s * ct - n * st });
const toBoard = p => { const y = p.y - BOARD.y, z = p.z - BOARD.z; return { s: y * st + z * ct, n: y * ct - z * st }; };

// Power 0..1 to speed leaving the ramp. Below SHORT it cannot climb; near the top it clears the board.
export const BACK = .20, LO = .30, HI = .90;
function speedFor(s) { // speed that brings the ball down at board position s
  const t = toWorld(0, s, R), dz = t.z - LANE.lip, dy = t.y - (LANE.lipY + R), c = Math.cos(LANE.elev);
  return Math.sqrt(G * dz * dz / (2 * c * c * (dz * Math.tan(LANE.elev) - dy)));
}
export function lipSpeed(p) {
  if (p >= LO) return speedFor((p - LO) / (HI - LO) * BOARD.len);
  return speedFor(0) * (.55 + .45 * Math.max(0, p - BACK) / (LO - BACK));
}
export const laneSpeed = p => 2.3 + 2.4 * p;
export const START = 1.02;
export const AIM_MAX = 8.5 * Math.PI / 180;

// power 0..1, aim in radians (+ is right)
export function launch(power, aim, x = 0) {
  const v = power < BACK ? .5 + 6 * power : laneSpeed(power);
  return { phase: 'lane', t: 0, pt: 0, power, aim, x, y: R, z: START, vx: Math.sin(aim) * v, vz: Math.cos(aim) * v, vy: 0, done: false, score: null, why: '', ev: [], spin: 0 };
}
const DRAG = .42; // lane friction, m/s^2
export function step(b, dt) {
  if (b.done) return b;
  const n = Math.ceil(dt / (1 / 600)), h = dt / n;
  for (let i = 0; i < n && !b.done; i++) sub(b, h);
  return b;
}
const hit = (b, type, v) => { if (v > .12) b.ev.push({ type, v }); };
function end(b, score, why) { b.done = true; b.score = score; b.why = why; }
function sub(b, h) {
  b.t += h; b.pt += h;
  const to = ph => { b.phase = ph; b.pt = 0; };
  if (b.phase === 'lane' || b.phase === 'back') {
    const sp = Math.hypot(b.vx, b.vz), k = Math.max(0, sp - DRAG * h) / (sp || 1);
    b.vx *= k; b.vz *= k; b.x += b.vx * h; b.z += b.vz * h; b.y = R; b.spin += b.vz * h / R;
    if (Math.abs(b.x) > LANE.half - R) { b.x = Math.sign(b.x) * (LANE.half - R); hit(b, 'rail', Math.abs(b.vx) * 3); b.vx *= -.7; }
    if (b.phase === 'back') { if (b.z < START || b.pt > 1.6) end(b, 0, 'short'); return; }
    if (b.z >= LANE.ramp) {
      if (b.power < BACK) { b.vz = -.9; b.vx *= .5; to('back'); hit(b, 'ramp', 1); return; }
      to('ramp'); b.entry = Math.hypot(b.vx, b.vz); hit(b, 'ramp', b.entry / 2);
    }
    return;
  }
  if (b.phase === 'ramp') {
    const out = lipSpeed(b.power), f = Math.min(1, (b.z - LANE.ramp) / (LANE.lip - LANE.ramp));
    const sp = b.entry + (out - b.entry) * f, a = b.aim;
    b.vz = Math.cos(a) * sp * (1 - f * (1 - Math.cos(LANE.elev))); b.vx = Math.sin(a) * sp * (1 - f * .23);
    b.x += b.vx * h; b.z += Math.max(.3, b.vz) * h; b.y = R + (LANE.lipY) * f * f; b.spin += sp * h / R;
    if (Math.abs(b.x) > LANE.half - R) { b.x = Math.sign(b.x) * (LANE.half - R); b.aim = -b.aim; }
    if (b.z >= LANE.lip) {
      const c = Math.cos(LANE.elev), s = out; b.vz = Math.cos(b.aim) * s * c; b.vx = Math.sin(b.aim) * s * c; b.vy = s * Math.sin(LANE.elev); to('air');
    }
    return;
  }
  // air and on the board
  const px = b.x, pb = toBoard(b);
  b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.spin += (Math.abs(b.vz) + Math.abs(b.vy)) * h / R;
  if (Math.abs(b.x) > BOARD.half - R) { b.x = Math.sign(b.x) * (BOARD.half - R); hit(b, 'cage', Math.abs(b.vx) * 2); b.vx *= -.62; }
  let { s, n } = toBoard(b);
  if (b.phase === 'air' && s < -.01 && b.y < BOARD.y - .03) { end(b, 0, 'short'); return; }
  if (s > BOARD.len - R) {
    if (n > .085 || b.phase === 'air') { end(b, 0, 'over'); b.ev.push({ type: 'over', v: 1 }); return; }
    const vs = b.vy * st + b.vz * ct, vn = b.vy * ct - b.vz * st;
    if (vs > 0) { hit(b, 'back', vs); setV(b, -vs * .4, vn); }
    s = BOARD.len - R; place(b, s, n);
  }
  if (b.y > 1.45) { end(b, 0, 'over'); b.ev.push({ type: 'over', v: 1 }); return; }
  if (s < -.02 && b.phase !== 'board') return;
  let vs = b.vy * st + b.vz * ct, vn = b.vy * ct - b.vz * st;
  if (n < R && s > -.02) {
    if (vn < 0) { hit(b, 'board', -vn); vn = -vn > .35 ? -vn * .28 : 0; vs *= BITE; b.vx *= .93; }
    n = R; place(b, s, n); setV(b, vs, vn);
    if (b.phase === 'air') { b.phase = 'board'; b.pt = 0; b.first = { u: b.x, s }; }
    const d = Math.exp(-1.1 * h); vs *= d; b.vx *= d; setV(b, vs, vn);
  }
  if (n < COLLAR + R + .02) {
    for (const k of RINGS) {
      const du = b.x - k.u, ds = s - k.s, rad = Math.hypot(du, ds);
      if (rad < 1e-4) continue;
      const dr = rad - k.r, ch = Math.min(Math.max(n, 0), COLLAR), dh = n - ch, d = Math.hypot(dr, dh), min = R + WIRE;
      if (d >= min) continue;
      // a fast ball cannot slip through: decide the side from where it was
      let nr = dr / (d || 1e-6), nh = dh / (d || 1e-6);
      if (n <= COLLAR) { const was = Math.hypot(px - k.u, pb.s - k.s) - k.r; nr = Math.sign(was) || nr; nh = 0; }
      const ru = du / rad, rs = ds / rad, vr = b.vx * ru + vs * rs, into = vr * nr + vn * nh;
      const push = min - (n <= COLLAR ? nr * dr : d);
      b.x += ru * nr * push; s += rs * nr * push; n += nh * push;
      if (into < 0) { const e = -into > .25 ? RIMB : 1; hit(b, 'rim', -into); b.vx -= e * into * ru * nr; vs -= e * into * rs * nr; vn -= e * into * nh; }
      place(b, s, n); setV(b, vs, vn);
    }
  }
  if (b.phase === 'board') {
    if (n < R + .012) {
      for (let i = RINGS.length - 1; i >= 0; i--) {
        const k = RINGS[i], h0 = holeAt(k);
        if (Math.hypot(b.x - h0.u, s - h0.s) < .03 && Math.hypot(vs, b.vx) < 1.3) { b.hole = i; end(b, k.v, 'hole'); return; }
      }
      if (s < R + .012 && !RINGS.some(k => Math.hypot(b.x - k.u, s - k.s) < k.r)) { end(b, 10, 'ten'); return; }
    }
    if (s < R && n <= R + .01) { s = R; place(b, s, n); if (vs < 0) setV(b, -vs * .2, vn); b.vx *= .995; }
    if (b.pt > 5) { let v = 10, hi = -1; RINGS.forEach((k, i) => { if (Math.hypot(b.x - k.u, s - k.s) < k.r) { v = k.v; hi = i; } }); b.hole = hi; end(b, v, hi < 0 ? 'ten' : 'hole'); }
  }
}
function setV(b, vs, vn) { b.vy = vs * st + vn * ct; b.vz = vs * ct - vn * st; }
function place(b, s, n) { const w = toWorld(b.x, s, n); b.y = w.y; b.z = w.z; }
export function roll(power, aim, x = 0) { const b = launch(power, aim, x); for (let i = 0; i < 1200 && !b.done; i++) step(b, 1 / 60); if (!b.done) end(b, 0, 'stuck'); return b; }
