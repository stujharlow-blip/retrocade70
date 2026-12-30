/* HiP Arcade, first person. Tap to walk, drag to look. Design demo: nothing is stored about age or email. */
import * as T from './lib/three.module.min.js';
import { hall, refresh as refreshHall, hallPage, paintHall } from './hall.js';
import { FAME } from './layout.js';
import { GAMES, MACHINES, LANES, TABLES, COUNTER, PRIZES, KIDS, GROWN, OFFICE, SIGNS, LANE, solids, inRoom, halfSize } from './layout.js';
import { buildWorld } from './world.js';
import { DOORS, DOOR_SIGN, HONESTY, CONTACT, BATTLE } from './config.js';
import { Design } from './design.js';
import { intro } from './intro.js';
import { howGame, howOff, howRoom, howAgain, tried } from './howto.js';
import { gameList } from './games.js';
import { entrance as frontDoor } from './entrance.js';
import { Social } from './social.js';
const $ = s => document.querySelector(s), canvas = $('#view'), sheet = $('#sheet'), card = $('#card'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
let world, renderer, cam, rank = null, walk = null, grid = null, clock = 0;
const me = { x: 0, z: 14, yaw: 0, pitch: -.1 };
const lanesGame = {}, tableGame = {};

/* ---------- games that other builds drop into games/<name>/ ---------- */
async function loadGames() {
  let cards = {}; try { cards = await (await fetch('games/cards.json')).json(); } catch (e) {}   // every game's card.json, packed into one file by build.py
  const names = Object.keys(cards);
  for (const [n, c] of Object.entries(cards)) {
    if (c.showcase) { Object.assign(GAMES.drive, { folder: `games/${n}/`, trailer: `games/${n}/screen.mp4` }); continue; }
    const found = DOORS.findIndex(d => d.id === (c.door || c.age)), age = found < 0 ? 1 : found, g = { name: c.name, desc: c.pitch || '', folder: `games/${n}/`, color: c.color || ['#ff8a2a', '#2fe6d0', '#b56bff', '#ff4fa8', '#8dff6a'][names.indexOf(n) % 5], sound: n, scoreKey: c.scoreKey || n, scoreLabel: c.scoreLabel || 'points', video: c.screen === 'mp4', players: c.players };
    if (n === 'alley') { LANE.name = c.name; lanesGame.g = g; continue; }
    if (/hockey/i.test(n)) { tableGame.hockey = g; continue; }
    if (/pool|billiard/i.test(n)) { tableGame.pool = g; continue; }
    const want = /rac|driv/i.test(c.section) ? 'racer' : /pinball/i.test(c.section) ? 'pinball' : 'upright';
    const free = MACHINES.filter(m => GAMES[m.g].soon && !m.again && m.age === age), m = free.find(m => m.type === want) || free.find(m => m.type === 'upright') || free[0];
    if (m) { GAMES[n] = g; m.g = n; } else (window.UNPLACED ||= []).push(n);
  }
  // no empty spots: busy arcades run two of the same cabinet. Only games cleared for that door's age are repeated.
  const again = { racer: ['coast-rush', 'neon-overtake', 'jet-slalom'], pinball: ['marble-mansion', 'gem-warren'], wide: ['sky-siege', 'dome-guard'], upright: ['beat-lanes', 'hoop-hero', 'rooftop-ronin', 'rock-breaker'] };
  for (const m of MACHINES) if (m.again && GAMES[m.again]) m.g = m.again;
  const used = {};
  for (const m of MACHINES) { if (!GAMES[m.g].soon || m.age !== 1) continue; const l = again[m.type].filter(k => GAMES[k]); if (l.length) m.g = l[(used[m.type] = (used[m.type] || 0) + 1) % l.length]; }
}

/* ---------- where things are and what a tap does ---------- */
const targets = [];
function addTarget(kind, x, z, w, d, h, stand, yaw, extra = {}) { targets.push({ kind, x, z, box: new T.Box3(new T.Vector3(x - w / 2, 0, z - d / 2), new T.Vector3(x + w / 2, h, z + d / 2)), stand: { x: stand[0], z: stand[1], yaw }, ...extra }); }
function makeTargets() {
  for (const m of MACHINES) { const [a, b] = halfSize(m), side = Math.abs(Math.sin(m.r)) > .7, reach = (m.type === 'racer' ? 2.15 : m.type === 'pinball' ? 1.6 : 2.05) * (m.scale < 1 ? .85 : 1);
    addTarget('machine', m.x, m.z, side ? b * 2 : a * 2, side ? a * 2 : b * 2, 1.9 * m.scale, [m.x + Math.sin(m.r) * reach, m.z + Math.cos(m.r) * reach], m.r, { m }); }
  for (const l of LANES) addTarget('lane', l.x, -12.9, 1.2, 3.8, 2.5, [l.x, -9.9], 0, { n: l.n });
  for (const t of TABLES) addTarget(t.kind, t.x, t.z, t.w, t.d, 1.1, [t.x, t.z + t.d / 2 + .9], 0);
  addTarget('counter', COUNTER.x, COUNTER.z, COUNTER.w, 1, 1.4, [COUNTER.x, COUNTER.z - 2], Math.PI);
  addTarget('keeper', OFFICE.gate.x, -13.5, 1.8, .9, 2.1, [OFFICE.gate.x, -11.95], 0);
  addTarget('prizes', PRIZES.x, PRIZES.z - .4, PRIZES.w, 2, 2.6, [PRIZES.x, PRIZES.z + 2.1], 0);
  addTarget('hall', FAME.x, FAME.z, FAME.w, .1, FAME.y + FAME.h / 2, [FAME.x, FAME.z + 2.9], 0);
  targets[targets.length - 1].box.min.y = FAME.y - FAME.h / 2;
  addTarget('board', 0, 10.6, 1.4, .1, 2.8, [0, 13.4], 0);
  targets[targets.length - 1].box.min.y = 2.4;
  addTarget('design', 15.1, 11.6, .2, 1.5, 2.6, [12.1, 11.6], -Math.PI / 2);
  if (BATTLE) addTarget('battle', -8.6, -15.1, 1.9, .2, 3.9, [-8.6, -11], 0);
  addTarget('kids', KIDS.gate.x + .35, KIDS.gate.z - .45, .9, 2.4, 2, [KIDS.gate.x + 2.6, KIDS.gate.z - .6], Math.PI / 2);
  addTarget('grown', GROWN.gate.x, GROWN.gate.z, 1.6, .3, 2.7, [GROWN.gate.x, GROWN.gate.z + 1.8], 0);
}
const allowed = t => t.kind === 'hall' ? rank > 0 : rank === 0 ? inRoom(KIDS, t.x, t.z) || ['lane', 'hockey', 'pool', 'keeper', 'counter', 'board', 'kids', 'design'].includes(t.kind) || (t.kind === 'machine' && !!GAMES[t.m.g]?.ideas) : !(inRoom(KIDS, t.x, t.z) && t.kind === 'machine') && !(rank < 2 && t.kind === 'machine' && t.m.age === 2) && !(rank === 2 && t.kind === 'grown');   // the open 18+ doorway must not swallow taps
const gameOf = t => t.kind === 'machine' ? GAMES[t.m.g] : t.kind === 'lane' ? lanesGame.g : tableGame[t.kind];
const gameId = t => t.kind === 'machine' ? t.m.g : t.kind === 'lane' ? 'alley' : t.kind;
/* the best anyone has scored: this phone's list, or the shared arcade's record (13 and up; window.ArcadeRecord comes from the stats hooks) */
function record(id, g) { const a = ArcadeScores.high(g?.scoreKey || id), b = window.ArcadeRecord?.(id); return b && (!a || b.score > a.score) ? b : a; }
function labelOf(t) {
  if (t.kind === 'board') return '';   // the sign itself is the way in
  if (t.kind === 'hall') return '\u{1F3C6} Hall of Fame';
  if (t.kind === 'keeper') return 'Talk to the gamekeeper';
  if (t.kind === 'counter') return 'Need tokens?';
  if (t.kind === 'kids') return rank === 0 ? 'Say hello' : 'Under 13 room · who’s it for?';
  if (t.kind === 'grown') return rank === 2 ? '' : '18 and over';
  if (t.kind === 'prizes') return 'Prize counter';
  const g = gameOf(t); if (g && g.showcase) return 'Sunday Drive · see the trailer';
  if (g && g.ideas) return 'Send in your game idea';
  if (t.kind === 'design') return 'Design Center';
  if (t.kind === 'battle') return 'Team battle · coming soon';
  if (!g || g.soon) return t.kind === 'lane' ? `Lane ${t.n} · coming soon` : t.kind === 'hockey' ? 'Air hockey · coming soon' : t.kind === 'pool' ? 'Pool · coming soon' : 'Coming soon';
  return `${g.name} · 1 token`;
}

/* ---------- walking: a grid, the shortest way round the machines, an easy pace ---------- */
const CELL = .3, N = Math.ceil(30.5 / CELL), at = v => clamp(Math.floor((v + 15.25) / CELL), 0, N - 1), mid = i => (i + .5) * CELL - 15.25;
function makeGrid() {
  grid = new Uint8Array(N * N); const s = solids(rank), pad = .26;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = mid(i), z = mid(j);
    let b = Math.abs(x) > 14.95 || Math.abs(z) > 14.95;
    for (const r of s) if (!b && x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad) b = true;
    grid[j * N + i] = b ? 1 : 0; }
}
const free = (x, z) => !grid[at(z) * N + at(x)];
const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); for (let s = .1; s < d; s += .12) if (!free(a.x + (b.x - a.x) * s / d, a.z + (b.z - a.z) * s / d)) return false; return true; };
function route(from, to) {
  const start = at(from.z) * N + at(from.x), g = new Float32Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N), heap = [[0, start]];
  const H = i => Math.hypot(mid(i % N) - to.x, mid(i / N | 0) - to.z) / CELL; g[start] = 0; let best = start, bh = H(start);
  while (heap.length) { let k = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[k][0]) k = i; const c = heap[k][1]; heap[k] = heap[heap.length - 1]; heap.pop();
    if (done[c]) continue; done[c] = 1; const h = H(c); if (h < bh) { bh = h; best = c; } if (h < .75) break;
    const cx = c % N, cz = c / N | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= N || z >= N) continue; const n = z * N + x; if (grid[n] || done[n] || (dx && dz && (grid[cz * N + x] || grid[z * N + cx]))) continue;
      const cost = g[c] + (dx && dz ? 1.414 : 1); if (cost < g[n]) { g[n] = cost; prev[n] = c; heap.push([cost + H(n), n]); } } }
  const cells = []; for (let c = best; c >= 0 && c !== start; c = prev[c]) cells.unshift({ x: mid(c % N), z: mid(c / N | 0) });
  if (free(to.x, to.z) && bh < 1.5) cells.push({ x: to.x, z: to.z });
  const pts = [{ x: from.x, z: from.z }]; let i = 0; while (i < cells.length) { let j = cells.length - 1; while (j > i && !clear(pts[pts.length - 1], cells[j])) j--; pts.push(cells[j]); i = j + 1; }
  return pts;
}
function walkTo(to, yaw, done) {
  const pts = route(me, to), seg = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const len = seg[seg.length - 1];
  if (calm) { const p = pts[pts.length - 1]; me.x = p.x; me.z = p.z; if (yaw != null) me.yaw = yaw; walk = null; done && done(); return; }
  walk = { pts, seg, len, t: 0, dur: Math.max(.9, len / 2.3 + .7), yaw, done, hands: false };
}
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const along = (w, s) => { let i = 1; while (i < w.seg.length - 1 && w.seg[i] < s) i++; const a = w.pts[i - 1], b = w.pts[i] || a, f = clamp((s - w.seg[i - 1]) / ((w.seg[i] - w.seg[i - 1]) || 1), 0, 1); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; };
function stepWalk(dt) {
  const w = walk; if (!w) return; w.t += dt; const u = clamp(w.t / w.dur, 0, 1), s = w.len * u * u * (3 - 2 * u), p = along(w, s); me.x = p.x; me.z = p.z;
  if (!w.hands) { let want = w.yaw; if (w.len - s > 1.3 || want == null) { const q = along(w, Math.min(w.len, s + 1.4)); want = Math.hypot(q.x - p.x, q.z - p.z) > .15 ? Math.atan2(-(q.x - p.x), -(q.z - p.z)) : me.yaw; }
    me.yaw += clamp(turn(me.yaw, want) * Math.min(1, dt * 4), -1.6 * dt, 1.6 * dt); me.pitch += ((w.yaw == null ? -.08 : -.14) - me.pitch) * Math.min(1, dt * 1.5); }
  const settled = w.hands || w.yaw == null || Math.abs(turn(me.yaw, w.yaw)) < .03;
  if (u >= 1 && settled) { walk = null; w.done && w.done(); }
}
const goTarget = (t, open) => { if (Math.hypot(me.x - t.stand.x, me.z - t.stand.z) < .5 && Math.abs(turn(me.yaw, t.stand.yaw)) < .5) return openTarget(t); walkTo(t.stand, t.stand.yaw, open ? () => openTarget(t) : null); };

/* ---------- touch: drag looks, a tap walks ---------- */
const ray = new T.Raycaster(), floor = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
let press = null;
canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || rank == null) return; if (waiting) return push(); if (entrance) return; press = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
canvas.addEventListener('pointermove', e => { if (!press || !e.isPrimary) return; const dx = e.clientX - press.lx, dy = e.clientY - press.ly; press.lx = e.clientX; press.ly = e.clientY; press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y));
  if (press.far > 10) { tried('look'); me.yaw += dx * .0052; me.pitch = clamp(me.pitch + dy * .0032, -.55, .32); if (walk) walk.hands = true; } });
canvas.addEventListener('pointercancel', () => press = null);
canvas.addEventListener('pointerup', e => { const p = press; press = null; if (!p || !e.isPrimary || p.far > 10) return; tap(e.clientX, e.clientY); });
const near = new T.Box3();
function tap(px, py) {
  const r = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (px - r.left) / r.width * 2 - 1, y: -(py - r.top) / r.height * 2 + 1 }, cam);
  let best = null, bd = 1e9; for (const t of targets) { const q = ray.ray.intersectBox(near.copy(t.box).expandByScalar(t.kind === 'board' ? .05 : .22), hit); if (q) { const d = q.distanceTo(cam.position); if (d < bd) { bd = d; best = t; } } }
  // a wall between you and the thing hides it
  for (const s of solids(rank)) if (best && Math.min(s[2] - s[0], s[3] - s[1]) < .25) { const q = ray.ray.intersectBox(new T.Box3(new T.Vector3(s[0], 0, s[1]), new T.Vector3(s[2], 4.4, s[3])), hit); if (q && q.distanceTo(cam.position) < bd - .4 && best.kind !== 'kids' && best.kind !== 'grown') best = null; }
  $('#hint').hidden = true;
  tried('walk');
  if (best?.kind === 'board') return games();
  if (best?.kind === 'hall' && allowed(best)) return fameBoard();
  if (best && allowed(best)) return goTarget(best, best === focus);
  // through the 18+ doorway: stop just inside, facing the machines, not nose to the back wall
  if (rank === 2 && me.z > GROWN.z1 && ray.ray.intersectsBox(near.set(new T.Vector3(GROWN.gate.x - .8, 0, GROWN.z1 - .1), new T.Vector3(GROWN.gate.x + .8, 2.7, GROWN.z1 + .1)))) return walkTo({ x: GROWN.gate.x, z: -11.6 }, 0, null);
  const q = ray.ray.intersectPlane(floor, hit); if (q) walkTo({ x: clamp(q.x, -15, 15), z: clamp(q.z, -15, 15) }, null, null);
  else { // tapped above the horizon: walk that way
    const d = ray.ray.direction, l = Math.hypot(d.x, d.z) || 1; walkTo({ x: clamp(me.x + d.x / l * 6, -15, 15), z: clamp(me.z + d.z / l * 6, -15, 15) }, null, null); }
}
/* ---------- PC and Mac: hold W A S D or the arrows to walk and turn, drag to look, Enter to use, M for the map ---------- */
const held = new Set(), KEY = { w: 'f', arrowup: 'f', s: 'b', arrowdown: 'b', a: 'l', d: 'r', arrowleft: 'tl', arrowright: 'tr', q: 'tl', e: 'tr' };
addEventListener('keydown', ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return; const k = ev.key.toLowerCase();
  if (waiting && (k === 'enter' || k === 'arrowup' || k === 'w')) { ev.preventDefault(); return push(); }
  if (rank == null || waiting || entrance) return;
  if (k === 'escape' && !sheet.hidden) return card.querySelector('[data-back]')?.click();
  if (designing()) { if (k === 'escape') Design.close(); return; }
  if (!sheet.hidden) return;
  if (k === 'm') return map();
  if ((k === 'enter' || k === ' ') && focus && document.activeElement?.tagName !== 'BUTTON') { ev.preventDefault(); held.clear(); return openTarget(focus); }
  if (KEY[k]) { ev.preventDefault(); held.add(KEY[k]); $('#hint').hidden = true; }
});
addEventListener('keyup', ev => held.delete(KEY[ev.key.toLowerCase()]));
addEventListener('blur', () => held.clear());
function stepKeys(dt) {
  if (!held.size || !sheet.hidden || designing()) return; walk = null; const on = k => held.has(k) ? 1 : 0;
  me.yaw += (on('tl') - on('tr')) * 2 * dt;
  const f = on('f') - on('b'), r = on('r') - on('l'); if (!f && !r) return;
  const d = 2.6 * dt / Math.hypot(f, r), x = me.x + (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * r) * d, z = me.z + (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * r) * d;
  // slide along a machine or wall instead of stopping dead
  if (free(x, me.z) || !free(me.x, me.z)) me.x = clamp(x, -14.9, 14.9); if (free(me.x, z) || !free(me.x, me.z)) me.z = clamp(z, -14.9, 14.9);
}

/* the thing right in front of you gets a button */
let focus = null;
const PLAYS = ['machine', 'lane', 'hockey', 'pool'];
/* the next machine to your left (-1) or right (1) along the row you are facing */
function neighbour(dir) {
  if (!focus || !PLAYS.includes(focus.kind)) return null;
  const rx = Math.cos(focus.stand.yaw) * dir, rz = -Math.sin(focus.stand.yaw) * dir; let best = null, bd = 6;
  for (const t of targets) { if (t === focus || !allowed(t) || !PLAYS.includes(t.kind)) continue; const dx = t.x - focus.x, dz = t.z - focus.z, along = dx * rx + dz * rz; if (along > .4 && along < bd && Math.abs(dx * rz - dz * rx) < 1.2) { bd = along; best = t; } }
  return best;
}
for (const [id, dir] of [['#prev', -1], ['#next2', 1]]) $(id).onclick = () => { const t = neighbour(dir); if (t) walkTo(t.stand, t.stand.yaw, null); };
/* hold Walk to go forward; a quick tap takes one step */
{ let t0 = 0; const w = $('#walkb'), stop = () => { if (!t0) return; held.delete('f'); if (performance.now() - t0 < 250) walkTo({ x: clamp(me.x - Math.sin(me.yaw) * 1.3, -15, 15), z: clamp(me.z - Math.cos(me.yaw) * 1.3, -15, 15) }, null, null); t0 = 0; };
  w.addEventListener('pointerdown', e => { e.preventDefault(); try { w.setPointerCapture(e.pointerId); } catch (x) {} walk = null; t0 = performance.now(); held.add('f'); tried('walk'); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(k, stop); }
$('#gamesb').onclick = () => games();
$('#helpb').onclick = () => howAgain();
/* Tap to play floats on the machine itself */
const spot = new T.Vector3();
function placeAct() {
  const b = $('#act'); if (!focus || b.hidden) return;
  spot.set(focus.x + (focus.stand.x - focus.x) * .3, focus.kind === 'machine' ? .95 : 1.05, focus.z + (focus.stand.z - focus.z) * .3).project(cam);
  const w = canvas.clientWidth, h = canvas.clientHeight, ahead = spot.z < 1;
  b.style.left = clamp(ahead ? (spot.x + 1) / 2 * w : w / 2, 110, w - 110) + 'px'; b.style.top = clamp(ahead ? (1 - spot.y) / 2 * h : h * .7, h * .3, h - 190) + 'px';
}
const many = g => g?.players && g.players !== '1' ? `${String(g.players).replace('-', ' to ')} players` : '';   // from the game's card.json
const hiLine = r => `<small class="hi">${r ? `★ High score: ${esc(r.name)} ${Math.floor(+r.score) || 0}` : '★ No high score yet'}</small>`;
function findFocus() {
  let best = null, bs = 1e9; if (!walk) for (const t of targets) { if (!allowed(t)) continue; const d = Math.hypot(t.x - me.x, t.z - me.z), a = Math.abs(turn(me.yaw, Math.atan2(-(t.x - me.x), -(t.z - me.z)))), sd = Math.hypot(t.stand.x - me.x, t.stand.z - me.z); if (sd < 1.3 && a < .6 && d < 3.6 && sd + a < bs) { bs = sd + a; best = t; } }
  focus = best; const b = $('#act'), l = best ? labelOf(best) : ''; b.hidden = !l; const g = best && gameOf(best), html = !l ? '' : g && !g.soon && !g.ideas && PLAYS.includes(best.kind) ? `<b>▶ Tap to play</b><small>${esc(g.name)}</small>${many(g) ? `<small class="many">👥 ${many(g)}</small>` : ''}${hiLine(record(gameId(best), g))}` : `<b>${esc(l)}</b>`; if (l && b.dataset.h !== html) { b.innerHTML = html; b.dataset.h = html; }
  for (const [id, dir] of [['#prev', -1], ['#next2', 1]]) $(id).hidden = !neighbour(dir);
  let where = 'The arcade', wd = 7; for (const [n, x, z] of SIGNS) { const d = Math.hypot(x - me.x, z - me.z); if (d < wd) { wd = d; where = n; } }
  // beside a table, a lane or a pinball machine, say that, whichever sign happens to be nearer
  for (const t of targets) if (allowed(t) && Math.hypot(t.x - me.x, t.z - me.z) < 2.8) { const n = t.kind === 'hockey' ? 'Air hockey' : t.kind === 'pool' ? 'Pool' : t.m?.type === 'pinball' ? 'Pinball' : t.kind === 'lane' ? 'Roll-a-ball' : ''; if (n) { where = n; if (t === focus) break; } }
  if (inRoom(KIDS, me.x, me.z)) where = 'UNDER 13'; $('#where').textContent = where.toLowerCase().replace(/^./, c => c.toUpperCase()).replace('Hip originals', 'HiP originals');
}
$('#act').onclick = () => focus && openTarget(focus);

/* ---------- cards ---------- */
const designing = () => document.getElementById('dc');
function openDesign() { walk = null; held.clear(); Design.open(); }
function show(html, glow = '#ffd34d', key = '') { walk = null; card.querySelector('video')?.pause(); card.innerHTML = html + '<button class="alt" data-back>Step back</button>'; card.style.setProperty('--glow', glow); sheet.hidden = false; sheet.scrollTop = 0; sheet.dataset.k = key; card.querySelector('[data-back]').onclick = () => { card.querySelector('video')?.pause(); sheet.hidden = true; if (A.ctx) A.ctx.resume(); }; }
function openTarget(t) {
  tried('play');
  if (t.kind === 'board') return games();
  if (t.kind === 'hall') return fameBoard();
  if (t.kind === 'keeper') return keeper();
  if (t.kind === 'counter') return tokens();
  if (t.kind === 'kids') return show(rank === 0 ? '<h2>“Hi there!”</h2><p>“This is your room. Every machine in here is picked for under 13s.”</p>' : '<h2>Under 13s only</h2><p>“This room is for our younger players. They come in through the Under 13 door at the street.”</p>', '#8dff6a');
  if (t.kind === 'grown') return rank === 2 ? null : show('<h2>18 and over</h2><p>This door is closed to you. Ages are hard to check, so we’re counting on you to be honest.</p>', '#ff4fa8');
  if (t.kind === 'prizes') return show('<h2>Prize counter</h2><p>Trade points for prizes. Not open yet.</p>', '#7cf3ff');
  const g = gameOf(t), id = gameId(t);
  if (g && g.showcase) { show((g.trailer ? `<video class="trailer" src="${g.trailer}" poster="${g.folder}screen.jpg" controls playsinline preload="none"></video>` : `<img class="art" src="img/s_${id}.webp" alt="Sunday Drive">`) + `<h2>Sunday Drive</h2><p>${esc(g.desc)} Not playable here: no tokens, no charge.</p><div id="beta"><button id="want">Interested? Ask to be a beta tester</button></div>`, g.color, id);
    const v = card.querySelector('video'); if (v) { v.onplay = () => { Social.trailer('drive'); A.ctx && A.ctx.suspend(); }; v.onpause = v.onended = () => A.ctx && A.ctx.resume(); }
    $('#want').onclick = () => { $('#beta').innerHTML = `<p>Tell whoever sent you this link and say “beta”.</p>`; }; return; }
  if (g && g.ideas) return openDesign();
  if (g && !g.soon && (g.folder || g.url)) return start(t);   // one Play, one token: no second Play button between the machine and the game
  if (t.kind === 'design') return openDesign();
  if (t.kind === 'battle') { if (!BATTLE) return show('<h2>Team battle</h2><p>Red team against blue team, in a laser tag room. Coming soon.</p>', '#8dff6a');
    show('<img class="art" src="games/mild-defense/screen.jpg" alt=""><h2>Department of Mild Defense</h2><p>Red team, blue team, one very large duck. Coming soon. No token needed.</p><button id="demo">Watch the demo</button>', '#ff3fa4');
    $('#demo').onclick = () => { sheet.hidden = true; openGame('games/mild-defense/index.html?arcade=1'); }; return; }
  if (!g || g.soon) return show('<h2>Coming soon</h2><p>This spot is held for a new game. Nothing to play yet.</p>', (g && g.color) || '#7cf3ff');
  const key = g.scoreKey || id, top = ArcadeScores.top(key, 3);
  show(`<canvas class="art" width="320" height="200"></canvas><h2>${esc(g.name)}</h2>${many(g) ? `<p class="many">👥 ${many(g)}</p>` : ''}<p>${esc(g.desc)}</p>` +
    `<ol aria-label="High scores">${top.length ? top.map((r, i) => `<li><span>${i + 1}. ${esc(r.name)}</span><span>${r.score}</span></li>`).join('') : `<li><span>No score yet. Be first, ${esc(ArcadeScores.name())}.</span></li>`}</ol>` +
    '<button id="play">Play · 1 token</button>', g.color, id);
  const rc = Social.record(id); if (rc) { const p = document.createElement('p'); p.textContent = `Arcade record: ${rc.score} by ${rc.name}`; card.querySelector('h2').after(p); }
  const c = card.querySelector('canvas.art'), src = world.screens[id]; if (src) c.getContext('2d').drawImage(src.art || src.c, 0, 0, 320, 200); else c.hidden = true;
  const p = $('#play');
  p.onclick = () => start(t);
}
function start(t) {
  const g = gameOf(t), id = gameId(t), url = (g.folder ? g.folder + 'index.html?arcade=1' + (t.kind === 'lane' ? '&lane=' + t.n : '') : g.url + '?arcade=1') + (rank > 0 ? '&teen=1' : ''); // only 13 and over may be matched with another phone
  if (ArcadeTokens.balance() < 1 && !(g.url && !g.ownTokens)) return tokens();   // those may have a free Continue
  // games that charge their own token keep doing it; the others are charged here
  const go = () => {
    if (g.folder || g.ownTokens || g.url) { sheet.hidden = true; return openGame(url, id); }
    ArcadeTokens.play(g.name).then(ok => { if (ok) { sheet.hidden = true; openGame(url, id); } }); };
  go();
}
/* the Games list: every game this door may play, one of each */
function games() {
  const items = new Map();
  for (const t of targets) { const g = gameOf(t), id = gameId(t); if (!g || g.soon || g.ideas || !allowed(t) || !['machine', 'lane', 'hockey', 'pool'].includes(t.kind) || items.has(id)) continue;
    items.set(id, { id, t, top: record(id, g), name: g.name, desc: g.desc || '', many: many(g), img: g.folder ? g.folder + 'screen.jpg' : `img/s_${id}.webp` }); }
  gameList([...items.values()], html => show(html, '#ffd34d', 'games'), {
    play: t => { Object.assign(me, { x: t.stand.x, z: t.stand.z, yaw: t.stand.yaw, pitch: -.1 }); const g = gameOf(t); g.showcase ? openTarget(t) : start(t); },
    walk: t => { sheet.hidden = true; walkTo(t.stand, t.stand.yaw, null); }
  });
}
function gameImage(id) {
  if (['baseball', 'skull', 'bone', 'keep'].includes(id)) return `img/s_${id}.webp`;
  const g = id === 'alley' ? lanesGame.g : tableGame[id] || GAMES[id]; return g?.folder ? g.folder + 'screen.jpg' : `img/s_${id}.webp`;
}
/* the page opens at once with what is known, and again if newer numbers arrive while it is still up */
function fameBoard() {
  if (!(rank > 0)) return;
  const draw = () => hallPage(html => show(html, '#ffd34d', 'fame'), gameImage);
  draw(); const before = JSON.stringify(hall.data);
  refreshHall(rank).then(d => { if (!sheet.hidden && sheet.dataset.k === 'fame' && JSON.stringify(d) !== before) draw(); });
}
$('#hallb').onclick = () => fameBoard();
/* no token machine: refills come from the gamekeeper, and the office is at the far end */
function tokens() {
  const n = ArcadeTokens.balance();
  show(`<h2>${n < 1 ? 'Out of tokens' : n + ' tokens'}</h2><p>Free refills come from the gamekeeper, in the office at the far end.</p><button id="way">Show me the way</button>`, '#ffd34d');
  $('#way').onclick = () => { sheet.hidden = true; guide(true); };
}
function keeper() {
  guide(false); ArcadeTokens.collect();
  const ready = ArcadeTokens.refillReady(), first = !ArcadeTokens.everRefilled(), hrs = Math.ceil(ArcadeTokens.refillWait() / 36e5);
  const line = !ready ? '“Sorry, no refills for 24 hours, unless you join.”' : first ? '“Sure, kid. First time here? I give all first timers a refill every day. Come see me anytime.”' : '“Good to see you again. Here’s your daily refill.”';
  show(`<img class="art" src="img/keeper.webp" alt="The gamekeeper" style="background:radial-gradient(circle,#4a2a8a,#0b0720)"><h2>The gamekeeper</h2><p>${line}</p>` +
    (ready ? `<button id="take">Take ${ArcadeTokens.REFILL} free tokens</button>` : `<p>Next free refill in about ${hrs} hour${hrs === 1 ? '' : 's'}.</p><button id="join">Join</button>`), '#ffd34d');
  const cl = document.createElement('button'); cl.id = 'clanb'; cl.textContent = 'Clans'; cl.onclick = () => Social.clans(); card.querySelector('[data-back]').before(cl);
  const b = $('#take'); if (b) b.onclick = () => { ArcadeTokens.refill(); sheet.hidden = true; toast(`+${ArcadeTokens.REFILL} tokens. Have fun.`); };
  const j = $('#join'); if (j) j.onclick = () => show('<h2>Join the arcade</h2><p><b>Pretend screen.</b> Joining is not open. No money, no card and no details are asked for or kept.</p><p>Under age? Ask a parent first.</p>', '#ffd34d');
}
let guiding = false, toastT = 0;
function toast(msg) { $('#hint').textContent = msg; $('#hint').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('#hint').hidden = true; }, 4200); }
function guide(on) { guiding = on; $('#way-on').hidden = !on; if (on) toast('Follow the yellow arrows.'); placeArrows(); }
function placeArrows() {
  for (const a of world.arrows) a.visible = false; if (!guiding) return;
  const pts = route(me, { x: OFFICE.gate.x, z: -12 }); let n = 0, carry = 1.1;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z); for (; carry < d && n < world.arrows.length; carry += 1) { const m = world.arrows[n++]; m.position.set(a.x + (b.x - a.x) * carry / d, .03, a.z + (b.z - a.z) * carry / d); m.rotation.y = Math.atan2(-(b.x - a.x), -(b.z - a.z)); m.visible = true; } carry -= d; }
  // the pointer on screen turns toward the next corner
  const q = pts[1] || { x: OFFICE.gate.x, z: -12 }, ang = turn(me.yaw, Math.atan2(-(q.x - me.x), -(q.z - me.z)));
  $('#way-on i').style.transform = `rotate(${-ang}rad)`;
  if (inRoom(OFFICE, me.x, me.z)) guide(false);
}
/* games built into games/ open on top of the room and come back to the same spot */
/* every game sits under a thin bar holding "Arcade" and "?", so neither covers a score or a menu */
const IDS = { bonehall: 'bone', skullgate: 'skull', nightkeep: 'keep', 'air-hockey': 'hockey' };
let playing = null, freed = false;
function openGame(url, id) { if (id) Social.opened(id, $('#frame')); playing = url; const f = /games\/([^/]+)\//.exec(url)?.[1]; $('#game').classList.add('strip'); $('#game').hidden = false; A.ctx && A.ctx.suspend(); freeRoom(); howGame(IDS[f] || f, $('#frame'));
  const frame = $('#frame'), load = () => { stopFilm = null; frame.contentWindow.location.replace(new URL(url, location.href).href); };
  if (PLAY_AT[f]) chargeAtPlay(frame, f);
  if (restoring || f === 'baseball' || f === 'mild-defense') load(); else stopFilm = intro($('#film'), filmFor(f), load);   // baseball plays its own
  keep(); }
let stopFilm = null, restoring = false;
/* these three games were made before tokens: the token goes when their own Play button is pressed. Continue is free. */
const PLAY_AT = { skullgate: '.title [data-a="new"]', bonehall: '.pick [data-k]', nightkeep: '[data-a="go"]' };
function chargeAtPlay(frame, f) {
  frame.addEventListener('load', () => { let d; try { d = frame.contentDocument; } catch (e) { return; } if (!d?.body) return;
    const label = () => { const el = f === 'bonehall' ? d.querySelector('#who') : d.querySelector(PLAY_AT[f]); if (!el || el.dataset.hipToken || /^Continue/.test(el.textContent)) return;
      el.dataset.hipToken = '1'; const s = d.createElement('small'); s.textContent = ' · 1 token'; (el.querySelector('b') || el).appendChild(s); };
    new frame.contentWindow.MutationObserver(label).observe(d.body, { childList: true, subtree: true }); label();
    d.addEventListener('click', e => { const b = e.target.closest?.(PLAY_AT[f]); if (!b || /^Continue/.test(b.textContent)) return;
      if (!ArcadeTokens.take()) { e.stopImmediatePropagation(); e.preventDefault(); closeGame(); return tokens(); }
      showBalance(); spent(); }, true);
  });
}
let spentT = 0;
function spent() { const el = $('#spent'); el.textContent = `1 token · ${ArcadeTokens.balance()} left`; el.hidden = false; clearTimeout(spentT); spentT = setTimeout(() => { el.hidden = true; }, 2600); }
function filmFor(f) {
  const id = IDS[f] || f, g = Object.values(GAMES).find(g => g.folder === `games/${f}/`) || (f === 'alley' ? lanesGame.g : tableGame[id]);
  return { id, name: g?.name || GAMES[id]?.name || '', high: record(id, g), art: ['skull', 'bone', 'keep'].includes(id) ? `ads/${id}.jpg` : `games/${f}/${f === 'air-hockey' || f === 'pool' ? 'ad' : 'side'}.jpg` };
}
/* a game can also nudge the page itself (focus, scrollIntoView); put everything back */
function unshift() { for (const e of [document.documentElement, document.body, $('#app'), $('#game')]) e.scrollTop = e.scrollLeft = 0; }
addEventListener('scroll', () => { if (!$('#game').hidden) unshift(); }, true);
/* games spend tokens in their own page, so the count is read again whenever one does, and on the way back */
function showBalance() { $('#bal').textContent = ArcadeTokens.balance(); }
addEventListener('storage', showBalance);
function closeGame() { Social.closed(); unshift(); showBalance(); stopFilm?.(); stopFilm = null; playing = null; $('#game').hidden = true; const old = $('#frame'); old.contentWindow.location.replace('about:blank'); old.replaceWith(old.cloneNode(false)); howOff(); backRoom(); A.ctx && A.ctx.resume(); keep(); }
/* a phone has little memory: while a game is up, the room gives its pictures and sounds back */
function freeRoom() {
  if (freed || !renderer) return; freed = true; held.clear(); walk = null;
  world.scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
  renderer.renderLists.dispose(); renderer.setSize(1, 1, false);
  const s = world.screens.drive; if (s?.video) { s.video.pause(); s.video.removeAttribute('src'); s.video.load(); s.video = null; }
  for (const ch of Object.values(A.ch)) if (ch.src) { try { ch.src.stop(); } catch (e) {} ch.src.disconnect(); ch.src.buffer = null; ch.src = null; ch.load = ch.again; }
}
function backRoom() { if (!freed) return; freed = false; size(); attractVideo(); }
/* where you are is noted every second, so a reload (a new version, or a phone short of memory) puts you back there */
const WHERE = 'hip-where';
function keep() { if (rank == null || waiting || entrance) return; try { localStorage.setItem(WHERE, JSON.stringify({ at: Date.now(), rank, x: me.x, z: me.z, yaw: me.yaw, pitch: me.pitch, playing })); } catch (e) {} }
setInterval(keep, 1000);
document.addEventListener('visibilitychange', keep);
function comeBack() {
  let w = null; try { w = JSON.parse(localStorage.getItem(WHERE)); } catch (e) {}
  if (!w || !(Date.now() - w.at < 6e5) || ![0, 1, 2].includes(w.rank) || ![w.x, w.z, w.yaw, w.pitch].every(Number.isFinite)) return;
  enter(w.rank); waiting = false; veil.visible = false; canvas.style.filter = '';
  for (const d of world.doors) d.rotation.y = d.userData.s * 1.75;
  arrive(); Object.assign(me, { x: w.x, z: w.z, yaw: w.yaw, pitch: w.pitch });
  if (typeof w.playing === 'string' && w.playing.startsWith('games/')) { restoring = true; const f = /games\/([^/]+)\//.exec(w.playing)?.[1]; openGame(w.playing, IDS[f] || f); restoring = false; }   // the id keeps a round finished after a reload counted
}
/* sound needs a touch: after coming back, the first one starts it */
document.addEventListener('pointerup', () => { if (!A.ctx && rank != null && !waiting && $('#game').hidden) { startSound(); attractVideo(); } }, true);
$('#back').onclick = closeGame;
addEventListener('message', e => { if (e.source !== $('#frame').contentWindow || !(e.data === 'arcade-exit' || e.data?.type === 'arcade-exit')) return; closeGame(); if (e.data?.reason === 'tokens') tokens(); });

/* ---------- the map ---------- */
function map() {
  const view = { x0: -15.25, x1: 15.25, z0: -15.25, z1: 15.25 }, W = view.x1 - view.x0, Hh = view.z1 - view.z0, S = 660 / W;
  show(`<h2>Arcade map</h2><canvas class="map" width="660" height="${Math.round(Hh * S)}" aria-label="Floor plan. Tap a spot to walk there."></canvas><button class="alt" id="street">Back to the street door</button>`, '#7cf3ff', 'map');
  const c = card.querySelector('canvas.map'), g = c.getContext('2d'), X = x => (x - view.x0) * S, Z = z => (z - view.z0) * S;
  const rect = (x, z, w, d, f) => { g.fillStyle = f; g.fillRect(X(x - w / 2), Z(z - d / 2), w * S, d * S); };
  g.strokeStyle = '#ff3fa4'; g.lineWidth = 6; g.strokeRect(3, 3, c.width - 6, c.height - 6);
  g.fillStyle = '#ffffff55'; for (const s of solids(rank)) if (Math.min(s[2] - s[0], s[3] - s[1]) < .25) g.fillRect(X(s[0]), Z(s[1]), (s[2] - s[0]) * S + 2, (s[3] - s[1]) * S + 2);
  for (const t of targets) { if (!allowed(t)) continue; const q = gameOf(t), b = t.box; if (t.kind === 'grown' || t.kind === 'kids') continue;
    rect(t.x, t.z, b.max.x - b.min.x, b.max.z - b.min.z, t.kind === 'machine' ? (q.soon ? '#5c5480' : q.color) : t.kind === 'lane' ? '#b9803f' : t.kind === 'hockey' ? '#38c8ff' : t.kind === 'pool' ? '#127a4a' : '#ffd34d'); }
  { g.textAlign = 'center'; g.textBaseline = 'middle'; const fs = 19; g.font = `900 ${fs}px system-ui`;
    for (const [n, x, z, col] of [['ALLEY', 0, -10.2, '#ff8a2a'], ['RACING', -10.4, -.9, '#ff4fa8'], ['PINBALL', 10.6, 7.6, '#2fe6d0'], ['HOCKEY', 6.6, -1.6, '#8dff6a'], ['+ POOL', 6.6, -.4, '#8dff6a'], ['TOKENS', 7.6, 13.9, '#ffd34d'], ['PRIZES', 5.4, -12.2, '#7cf3ff'], ['18+', 11.8, -11.5, '#ff4fa8'], ['VIRTUAL', -11, -11.3, '#7cf3ff'], ['UNDER 13', -11, 7.9, '#8dff6a'], ['OFFICE', -5.6, -10.6, '#ffd34d'], ['DOOR', 0, 14.4, '#fff'], ['HiP ORIGINALS', 6.2, 10.1, '#ffd34d'], ['DESIGN', 12.2, 11.4, '#ffb347']]) { g.fillStyle = col; g.fillText(n, X(x), Z(z)); } }
  g.save(); g.translate(X(me.x), Z(me.z)); g.rotate(-me.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.lineTo(13, 13); g.lineTo(0, 6); g.lineTo(-13, 13); g.closePath(); g.fill(); g.stroke(); g.restore();
  c.onclick = e => { const r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height), x = view.x0 + (e.clientX - r.left - (r.width - c.width * k) / 2) / k / S, z = view.z0 + (e.clientY - r.top - (r.height - c.height * k) / 2) / k / S;
    let best = null, bd = 1.3; for (const t of targets) { const d = Math.hypot(t.x - x, t.z - z); if (allowed(t) && d < bd) { bd = d; best = t; } } sheet.hidden = true; $('#hint').hidden = true; best ? walkTo(best.stand, best.stand.yaw, null) : walkTo({ x, z }, null, null); };
  $('#street').onclick = () => { Social.leave(); $('#coach').hidden = true; try { localStorage.removeItem(WHERE); } catch (e) {} Design.close(); sheet.hidden = true; rank = null; walk = null; $('#hud').hidden = $('#low').hidden = true; $('#door').classList.remove('gone'); front.home(); waiting = false; entrance = 0; if (A.ctx) A.ctx.suspend(); };
}
$('#mapb').onclick = map;
$('#bank').onclick = tokens;

/* ---------- the noise of the room: each machine loops its own game, nearest loudest ---------- */
const A = { ctx: null, master: null, ch: {}, muted: false, LEVEL: .55 };
try { A.muted = localStorage.getItem('hip-arcade-mute') === '1'; } catch (e) {}
function sources() { const s = {}; for (const t of targets) { const g = gameOf(t); if (!g || g.soon || !g.sound) continue; (s[g.sound] || (s[g.sound] = { url: g.folder ? g.folder + 'loop.mp3' : `snd/${g.sound}.mp3`, at: [] })).at.push(t); }  if (BATTLE) { const t = targets.find(t => t.kind === 'battle'); if (t) s.battle = { url: 'games/mild-defense/loop.mp3', at: [t] }; } s.room = { url: 'snd/room.mp3', at: [] }; return s; }
function startSound() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  if (A.ctx) { A.ctx.resume(); return; }
  const c = A.ctx = new AC(); c.resume();
  A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : A.LEVEL; A.meter = c.createAnalyser(); A.meter.fftSize = 2048; A.master.connect(A.meter); A.meter.connect(c.destination);
  for (const [k, src] of Object.entries(sources())) { const g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.value = 0; if (p) { g.connect(p); p.connect(A.master); } else g.connect(A.master);
    A.ch[k] = { g, p, at: src.at, want: 0, load: () => fetch(src.url).then(r => r.arrayBuffer()).then(d => new Promise((ok, no) => c.decodeAudioData(d, ok, no))).then(buf => { if (freed) { A.ch[k].load = A.ch[k].again; return; } const s = c.createBufferSource(); A.ch[k].src = s; s.buffer = buf; s.loop = true; if (buf.duration > 12.3 && src.url.startsWith('snd/')) { s.loopStart = .25; s.loopEnd = 12.25; } s.connect(g); s.start(); A.ch[k].on = true; }).catch(() => {}) };
    A.ch[k].again = A.ch[k].load;
    if (k === 'room') { A.ch[k].load(); A.ch[k].load = null; } }
}
function mix() {
  if (!A.ctx || rank == null) return; const held = !sheet.hidden && A.ch[sheet.dataset.k] ? sheet.dataset.k : ''; let top = null;
  for (const [k, ch] of Object.entries(A.ch)) { if (k === 'room') continue; let v = 0, pan = 0;
    for (const t of ch.at) { if (!allowed(t)) continue; const d = Math.hypot(t.x - me.x, t.z - me.z); let w = Math.exp(-((Math.max(0, d - 1.3) / 3.6) ** 2)); if (inRoom(KIDS, t.x, t.z) !== inRoom(KIDS, me.x, me.z) || inRoom(GROWN, t.x, t.z) !== inRoom(GROWN, me.x, me.z)) w *= .12; if (w > v) { v = w; pan = clamp(Math.sin(turn(Math.atan2(-(t.x - me.x), -(t.z - me.z)), me.yaw)) * .65, -.65, .65); } }
    ch.want = v; ch.pan = pan; if (!top || v > top.want) top = ch; }
  for (const [k, ch] of Object.entries(A.ch)) { let v = k === 'room' ? .3 : ch.want * (ch === top ? 1 : .45); if (v < .004) v = 0; if (held) v = k === held ? 1 : v * .15;
    ch.level = v; if (v > .02 && ch.load) { ch.load(); ch.load = null; } ch.g.gain.setTargetAtTime(v, A.ctx.currentTime, .15); if (ch.p) ch.p.pan.setTargetAtTime(k === 'room' ? 0 : ch.pan, A.ctx.currentTime, .15); }
}
function muteUI() { const m = $('#mute'); m.setAttribute('aria-pressed', A.muted); m.setAttribute('aria-label', A.muted ? 'Turn sound on' : 'Mute sound'); m.classList.toggle('off', A.muted); }
$('#mute').onclick = () => { A.muted = !A.muted; try { localStorage.setItem('hip-arcade-mute', A.muted ? '1' : '0'); } catch (e) {} startSound(); if (A.master) A.master.gain.setTargetAtTime(A.muted ? 0 : A.LEVEL, A.ctx.currentTime, .05); muteUI(); };
muteUI();
document.addEventListener('visibilitychange', () => { if (A.ctx) A.ctx[document.hidden || !$('#game').hidden || rank == null ? 'suspend' : 'resume'](); });
document.addEventListener('pointerup', () => { if (A.ctx && A.ctx.state !== 'running' && !document.hidden && rank != null && $('#game').hidden) A.ctx.resume(); }, true);

/* ---------- screens on the machines ---------- */
let turnNo = 0;
function drawScreens(t, all) {
  const keys = Object.keys(world.screens), near = all ? keys : keys.filter(k => MACHINES.some(m => m.g === k && Math.hypot(m.x - me.x, m.z - me.z) < 11));
  const list = all ? near : Array.from({ length: Math.min(5, near.length) }, () => near[turnNo++ % near.length]);
  for (const k of list) { const i = keys.indexOf(k), s = world.screens[k], q = GAMES[k], g = s.g, W = 320, H = 200, ph = (t + i * 1.7) % 10; g.setTransform(.8, 0, 0, .8, 0, 0);
    if (q.ideas || q.showcase) { const v = s.video; if (v && v.readyState > 1) { g.drawImage(v, 0, 0, W, H); s.t.needsUpdate = true; continue; } if (s.art) g.drawImage(s.art, 0, 0); if (q.showcase && ph > 5) { g.fillStyle = '#05030fe6'; g.fillRect(0, H - 40, W, 40); g.textAlign = 'center'; g.font = '900 24px system-ui'; g.fillStyle = '#ffd34d'; g.fillText('BETA TESTERS WANTED', W / 2, H - 12); } s.t.needsUpdate = true; continue; }
    if (q.soon) { g.fillStyle = '#0c0726'; g.fillRect(0, 0, W, H); for (let n = 0; n < 40; n++) { g.fillStyle = n % 3 ? '#6f5fc0' : '#fff'; g.fillRect((n * 83 + t * (8 + n % 5 * 7)) % W, (n * 47) % H, 2, 2); }
      g.textAlign = 'center'; g.font = 'italic 900 42px system-ui'; g.fillStyle = q.color; g.fillText('COMING', W / 2, 92); g.fillText('SOON', W / 2, 140); }
    else { const hi = record(k, q);
      if (ph < 6 && s.art) { const z = 1.04 + ph * .012; g.drawImage(s.art, (W - W * z) / 2, (H - H * z) / 2, W * z, H * z); }
      else { g.fillStyle = '#0c0726'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = q.color; g.font = 'italic 900 34px system-ui'; g.fillText('HIGH SCORES', W / 2, 46); g.font = '800 24px ui-monospace, monospace'; g.fillStyle = '#fff';
        const own = ArcadeScores.top(q.scoreKey || k, 3), rows = hi && !own.some(r => r.name === hi.name && r.score === hi.score) ? [hi, ...own].slice(0, 3) : own; if (rows.length) rows.forEach((r, n) => g.fillText(`${r.name}  ${r.score}`, W / 2, 88 + n * 30)); else { g.fillText('NO SCORE YET', W / 2, 98); g.fillStyle = '#ffd34d'; g.fillText('BE FIRST!', W / 2, 134); } }
      g.fillStyle = '#05030fe6'; g.fillRect(0, H - 30, W, 30); g.textAlign = 'center'; g.font = '800 20px ui-monospace, monospace'; g.fillStyle = '#ffd34d'; g.fillText(ph > 8.6 ? 'INSERT TOKEN' : hi ? `HI ${hi.name} ${hi.score}` : 'HI SCORE ---', W / 2, H - 9); }
    s.t.needsUpdate = true; }
}
let fameAt = 0;
function paintFame() {
  const f = world.fame; if (!f || Math.hypot(me.x - FAME.x, me.z - FAME.z) > 14) return;
  if (clock - fameAt > 20) { fameAt = clock; refreshHall(rank); }
  paintHall(f.g, f.w, f.h, clock); f.t.needsUpdate = true;
}
async function loadArt() {
  const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  for (const [k, s] of Object.entries(world.screens)) { const q = GAMES[k]; if (q.soon) continue;
    const i = await img(q.folder ? q.folder + 'screen.jpg' : `img/s_${k}.webp`); if (!i) continue;
    const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'), sc = Math.max(320 / i.width, 200 / i.height); g.drawImage(i, (320 - i.width * sc) / 2, (200 - i.height * sc) * (q.folder ? .5 : .3), i.width * sc, i.height * sc); s.art = c; }
}

/* ---------- going in ---------- */
// the trailer plays silently on the football machine itself
function attractVideo() {
  const g = GAMES.drive, s = world.screens.drive; if (!g.trailer || !s) return;
  if (!s.video) { const v = s.video = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = g.folder + 'attract.mp4'; }
  s.video.play().catch(() => {});
}
let entrance = 0, waiting = false, veil = null;
function enter(r) {
  Social.enter(r);
  Design.enter(r);
  rank = r; guide(false); makeGrid(); walk = null; sheet.hidden = true; entrance = 0; waiting = true;
  Object.assign(me, { x: 0, z: 18.5, yaw: 0, pitch: .11 });
  for (const d of world.doors) d.rotation.y = 0;
  if (!veil) { veil = new T.Mesh(new T.PlaneGeometry(2.8, 2.9), new T.MeshBasicMaterial({ color: '#04020a', transparent: true, depthWrite: false })); veil.position.set(0, 1.4, 15.25 - .2); world.scene.add(veil); }
  veil.visible = true; veil.material.opacity = .9; canvas.style.filter = 'brightness(.6)';
  world.rope.visible = r !== 0;
  world.grownDoor.position.x = r === 2 ? GROWN.gate.x + 1.62 : GROWN.gate.x;
  $('#door').classList.add('gone'); $('#hud').hidden = $('#low').hidden = true; ArcadeTokens.collect();
}
/* the doors give, the lights come up and the noise of the room swells as you walk in */
function push() {
  if (!waiting) return; waiting = false; entrance = calm ? 1 : .001;
  startSound(); attractVideo();
  if (A.ctx) { const c = A.ctx, t = c.currentTime; A.master.gain.cancelScheduledValues(t); A.master.gain.setValueAtTime(0, t); A.master.gain.linearRampToValueAtTime(A.muted ? 0 : A.LEVEL, t + 3);
    if (!A.muted) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .25); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .4); } }
}
function stepEntrance(dt) {
  if (!entrance) return; entrance = Math.min(1, entrance + dt / 3.6); const u = clamp((entrance - .16) / .84, 0, 1), e = u * u * (3 - 2 * u), lit = clamp((entrance - .06) / .6, 0, 1);
  me.z = 18.5 + (14 - 18.5) * e; const o = clamp(entrance / .36, 0, 1); for (const d of world.doors) d.rotation.y = d.userData.s * o * o * (3 - 2 * o) * 1.75;
  veil.material.opacity = .9 * (1 - lit); canvas.style.filter = lit < 1 ? `brightness(${.6 + .4 * lit})` : '';
  if (entrance >= 1) { entrance = 0; veil.visible = false; canvas.style.filter = ''; arrive(); }
}
function arrive() {
  setTimeout(() => Social.arrived(), 0);
  me.pitch = .1;
  if (rank === 0) Object.assign(me, { x: -10.4, z: 11.6, yaw: Math.PI / 2, pitch: -.13 });
  $('#hud').hidden = $('#low').hidden = false; if (matchMedia('(pointer: fine)').matches) toast('W A S D to walk · drag to look · Enter to play');
  howRoom(); $('#hallb').hidden = !(rank > 0); refreshHall(rank);
}
function size() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 76 : 62; cam.updateProjectionMatrix(); }
let last = 0, slow = 0, frames = 0, fps = [];
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (rank == null || !$('#game').hidden || document.hidden || window.ARCADE.paused) return; step(dt);
}
function step(dt) {
  clock += dt; stepEntrance(dt); if (!entrance) { stepKeys(dt); stepWalk(dt); }
  cam.position.set(me.x, rank === 0 ? 1.38 : 1.68, me.z); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); for (const p of world.people) p.rotation.y = Math.atan2(cam.position.x - p.position.x, cam.position.z - p.position.z);
  slow += dt; if (slow > .12) { slow = 0; findFocus(); mix(); drawScreens(clock); paintFame(); if (guiding) placeArrows(); }
  placeAct(); if (sheet.hidden) renderer.render(world.scene, cam);
}
const front = frontDoor({ wake: () => { startSound(); if (A.master) { A.master.gain.cancelScheduledValues(A.ctx.currentTime); A.master.gain.setValueAtTime(0, A.ctx.currentTime); } },   // silent until the doors give, so the film is heard alone
  hush: () => { if (A.ctx) A.ctx.suspend(); }, go: r => { enter(r); push(); }, labels: () => DOORS.map(d => d.label) });
(async () => {
  $('#fine').textContent = HONESTY; $('#sign').textContent = DOOR_SIGN; document.querySelectorAll('[data-rank]').forEach(b => b.textContent = DOORS[b.dataset.rank].label);
  ArcadeTokens.collect(); showBalance(); document.addEventListener('arcade-balance', showBalance);
  try {
    const phone = matchMedia('(pointer: coarse)').matches; renderer = new T.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.6));
    await loadGames(); world = await buildWorld(renderer); await loadArt();
  } catch (e) { console.error(e); $('#loading').textContent = 'The arcade could not open on this device.'; return; }
  cam = new T.PerspectiveCamera(80, 1, .08, 80); makeTargets(); size(); addEventListener('resize', size); drawScreens(0, true); renderer.compile(world.scene, cam);
  Design.setup();
  Social.setup([...new Map(targets.filter(t => { const g = gameOf(t); return g && !g.soon && !g.ideas; }).map(t => [gameId(t), { id: gameId(t), name: gameOf(t).name }])).values()], { show });
  window.ArcadeRecord = id => Social.record(id);
  window.ArcadeHall = () => Social.hall();
  $('#loading').textContent = 'The doors are open.';
  $('#loading').hidden = true;
  front.ready();
  Object.assign(window.ARCADE, { ready: true }); requestAnimationFrame(frame); comeBack();
})();
window.ARCADE = { me, targets, A, renderer: () => renderer, walking: () => !!walk || !!entrance, push, step, goTarget: (i, o) => goTarget(targets[i], o), walkTo, route: (a, b) => route(a, b), free: (x, z) => free(x, z), view: () => ({ world, cam, rank }), paused: false, ready: false };
