/* The arcade floor plan. Metres. x runs left(-) to right(+) from the door, z runs from the back wall(-) to the door(+).
   Everything the room, the walking, the map and the sound use comes from here, so a wall or machine moves in one place. */
export const ROOM = { w: 30.5, d: 30.5, h: 4.4 };   // about 100 ft x 100 ft = 10,000 sq ft
export const GAMES = {
  baseball: { name: 'Swing Batter Batter', desc: 'Three outs. Pull back, let fly, fill the slots.', url: 'games/baseball/index.html', ownTokens: true, color: '#ff8a2a', sound: 'baseball' },
  bone:     { name: 'Bonehall', desc: 'Four heroes, one dungeon.', url: 'games/bonehall/index.html', color: '#ffb347', sound: 'bone' },
  skull:    { name: 'Skullgate', desc: 'A barbarian, a deck of cards and a dragon.', url: 'games/skullgate/index.html', color: '#2fe6d0', sound: 'skull' },
  keep:     { name: 'Nightkeep', desc: 'Earn a castle. Lock it up. Rob your rivals.', url: 'games/nightkeep/index.html', color: '#b56bff', sound: 'keep' },
  drive:    { name: 'Sunday Drive', desc: 'Call the play. Win Sunday. In the works.', color: '#4fd8ff', sound: 'drive', showcase: true },
  idea:     { name: 'Your Game', desc: 'Got your own game idea? Send it in.', color: '#ffd34d', ideas: true },
  soon1:    { name: 'Coming soon', color: '#ffb347', soon: true },
  soon2:    { name: 'Coming soon', color: '#ff4fa8', soon: true },
  soon3:    { name: 'Coming soon', color: '#7cf3ff', soon: true }
};
export const MACHINES = [];
// r = the way the machine's front faces: 0 toward the door, PI/2 toward the right wall
const add = (g, x, z, r = 0, type = 'upright', scale = 1, age = 1) => MACHINES.push({ g, x, z, r, type, scale, age });
const soon = i => 'soon' + (1 + (i % 3));
// one long aisle from the door to the alley: lit machines shoulder to shoulder on both sides, one cross-walk half way
export const AISLE = [11.2, 10.1, 9, 7.9, 6.8, 5.7, 4.6, 2.4, 1.3, .2, -.9, -2, -3.1, -4.2];
const front = [['baseball', 'skull'], ['bone', 'drive'], ['keep', 'idea']];
AISLE.forEach((z, i) => [-1, 1].forEach((s, k) => add(front[i]?.[k] || soon(i + k), s * (i ? 1.8 : 1.42), z, -s * (i ? Math.PI / 2 : .75))));
// racing row down the left wall, pinball by the right wall
for (let i = 0; i < 4; i++) add(soon(i), -13.6, 3 - i * 2.2, Math.PI / 2, 'racer');
for (let i = 0; i < 2; i++) add(soon(i + 1), 14.1, 8.4 - i * 1.6, -Math.PI / 2, 'pinball');
// the virtual hall, back left
for (let i = 0; i < 2; i++) add('soon3', -12.4 + i * 2.4, -13.6, 0, 'wide');
// the under 13 room: its own little aisle, a corner for the smallest and gentle games for 10 to 12
const little = (x, z, r) => add(soon(1), x, z, r, 'upright', .72, 0);
const gentle = (g, x, z, r) => { add(soon(2), x, z, r, 'upright', .9, 0); MACHINES[MACHINES.length - 1].again = g; };
[10.6, 11.6, 12.6].forEach(z => little(-14.7, z, Math.PI / 2));
[-8.5, -9.7, -10.9, -12.1, -13.3].forEach((x, i) => gentle(['baseball', 'mini-putt', 'hoop-hero', 'penalty-king', 'marble-mansion'][i], x, 9.8, 0));
[-8.5, -9.7].forEach((x, i) => gentle(['gem-warren', 'rock-breaker'][i], x, 13.4, Math.PI));
[-10.9, -12.1, -13.3, -14.5].forEach(x => little(x, 13.4, Math.PI));
[['beat-lanes', -12.6], ['coast-rush', -10.6]].forEach(([g, x]) => gentle(g, x, 5.75, 0));
// the 18 and over room: seven machines
for (let i = 0; i < 4; i++) add(soon(i), 9.4 + i * 1.5, -14.6, 0, 'upright', 1, 2);
for (let i = 0; i < 3; i++) add(soon(i + 1), 14.6, -13.2 + i * 1.3, -Math.PI / 2, 'upright', 1, 2);
export const LANES = [-2.25, -.75, .75, 2.25].map((x, i) => ({ n: i + 1, x, z: -12.9 }));
export const TABLES = [{ kind: 'hockey', x: 11.8, z: 2.4, w: 1.5, d: 2.5 }].concat([[9.9, -2], [13.2, -2], [9.9, -5.9], [13.2, -5.9]].map(([x, z]) => ({ kind: 'pool', x, z, w: 1.45, d: 2.55 })));
export const COUNTER = { x: 7.6, z: 12.2, w: 3.6, d: .9 };
/* the gamekeeper's office, a long walk from the door */
export const OFFICE = { x0: -7.6, x1: -3.6, z0: -15.25, z1: -11.4, gate: { x: -5.6, z: -11.4 } };
/* the Hall of Fame board hangs over the cross-walk; 13 and over tap it */
export const FAME = { x: 0, y: 3.36, z: 3.5, w: 2.5, h: 1.08 };
export const PRIZES = { x: 5.4, z: -13.9, w: 4.2, d: 1.1 };
/* two walled rooms; who may walk in depends on the door chosen at the street (0 under 13, 1 13 to 17, 2 18 and up) */
export const LANE = { name: 'Roll-a-ball' };   // the alley game's card gives the real name
// small signs hung over the aisle so every part of the room shows from the door: [words, x, y, z, colour]
export const HANGING = [['\u25C0 RACING', -.95, 3.75, 9.4, '#ff4fa8'], ['PINBALL \u25B6', .95, 3.75, 9.4, '#2fe6d0'], ['\u25C0 UNDER 13', -.95, 2.45, 9.4, '#8dff6a'], ['TOKENS \u25B6', .95, 2.45, 9.4, '#ffd34d'], ['\u25C0 VIRTUAL', -.95, 2.25, 1.8, '#7cf3ff'], ['POOL \u25B6', .95, 2.25, 1.8, '#8dff6a']];
//['\u25C0 UNDER 13', -1.15, 2.72, 9.4, '#8dff6a'], ['TOKENS \u25B6', 1.15, 2.72, 9.4, '#ffd34d'], ['\u25C0 RACING', -1.15, 2.85, 5.6, '#ff4fa8'], ['PINBALL \u25B6', 1.15, 2.85, 5.6, '#2fe6d0'], ['\u25C0 VIRTUAL', -1.15, 3, 1.8, '#7cf3ff'], ['POOL \u25B6', 1.15, 3, 1.8, '#8dff6a']];
export const KIDS = { x0: -15.25, x1: -6.4, z0: 5.2, z1: 15.25, gate: { x: -6.4, z: 11.6 } };
export const GROWN = { x0: 8.4, x1: 15.25, z0: -15.25, z1: -9.6, gate: { x: 11.8, z: -9.6 } };
export const SIGNS = [['HiP ORIGINALS', 0, 10.6, '#ffd34d', 0], ['RACING', -12.2, -.9, '#ff4fa8', 1], ['PINBALL', 12.8, 6.4, '#2fe6d0', 1], ['ROLL-A-BALL', 0, -9.6, '#ff8a2a', 0],
  ['PRIZES', 5.4, -12, '#7cf3ff', 0], ['THE OFFICE', -5.6, -11.2, '#ffd34d', 0], ['AIR HOCKEY + POOL', 11.3, -2, '#8dff6a', 1], ['TOKENS', 7.6, 11.6, '#ffd34d', 0], ['UNDER 13', -6.25, 11.6, '#8dff6a', 1], ['18 AND OVER', 11.8, -9.45, '#ff4fa8', 0], ['THE VIRTUAL HALL', -11, -10.4, '#7cf3ff', 0]];
export const halfSize = m => { const t = { upright: [.36, .43], wide: [.48, .43], racer: [.48, .95], pinball: [.4, .9] }[m.type]; return [t[0] * m.scale, t[1] * m.scale]; };
/* floor rectangles you cannot walk through: [x0, z0, x1, z1]. under 13s play their own room, the lanes and the tables. */
export function solids(rank) {
  const s = MACHINES.map(m => { const [a, b] = halfSize(m), side = Math.abs(Math.sin(m.r)) > .7, w = side ? b : a, d = side ? a : b, o = m.type === 'racer' ? .5 : 0, cx = m.x + Math.sin(m.r) * o, cz = m.z + Math.cos(m.r) * o; return [cx - w, cz - d, cx + w, cz + d]; });
  for (const l of LANES) s.push([l.x - .6, -15.25, l.x + .6, -11]);
  for (const c of [COUNTER, PRIZES, ...TABLES]) s.push([c.x - c.w / 2, c.z - c.d / 2, c.x + c.w / 2, c.z + c.d / 2]);
  s.push([COUNTER.x - 1.8, COUNTER.z, COUNTER.x + 1.8, COUNTER.z + 1.4]);
  const g = KIDS.gate; s.push([KIDS.x0, KIDS.z0 - .1, KIDS.x1, KIDS.z0 + .1], [KIDS.x1 - .1, KIDS.z0, KIDS.x1 + .1, g.z - .9], [KIDS.x1 - .1, g.z + .9, KIDS.x1 + .1, KIDS.z1]);
  if (rank !== 0) s.push([g.x - .1, g.z - .9, g.x + .1, g.z + .9]);   // the red rope keeps older players out; under 13s walk in and out
  const h = GROWN.gate; s.push([GROWN.x0 - .1, GROWN.z0, GROWN.x0 + .1, GROWN.z1], [GROWN.x0, GROWN.z1 - .1, h.x - .8, GROWN.z1 + .1], [h.x + .8, GROWN.z1 - .1, GROWN.x1, GROWN.z1 + .1]);
  const o = OFFICE; s.push([o.x0 - .1, o.z0, o.x0 + .1, o.z1], [o.x1 - .1, o.z0, o.x1 + .1, o.z1], [o.x0, o.z1 - .1, o.gate.x - .8, o.z1 + .1], [o.gate.x + .8, o.z1 - .1, o.x1, o.z1 + .1], [o.gate.x - .9, -13.5, o.gate.x + .9, -12.9]);
  if (rank < 2) s.push([h.x - .8, GROWN.z1 - .1, h.x + .8, GROWN.z1 + .1]);
  return s;
}
export const inRoom = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
