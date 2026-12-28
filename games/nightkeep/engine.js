// Rules only: no drawing here, so the same code runs the game and the balance test.
// Your castle and every rival castle use the same shape, and one set of rules robs them all.
let RND = Math.random;
const d = n => 1 + Math.floor(RND() * n), pickOne = a => a[Math.floor(RND() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const roll = ([n, s, b]) => { let t = b; for (let i = 0; i < n; i++) t += d(s); return t; };

// ---------- your game ----------
const room = (type, mat = 'oak', lock = 0, bar = 0, guard = null, trap = null) => ({ type, door: { mat, lock, bar }, guard, trap });
const newGuard = (k, stance = 'hold', rank = 0) => ({ k, stance, rank, hurt: 0 });
function newGame() {
  return { v: 1, night: 1, gold: 160, ingots: 0, won: 0, seen: {}, post: -1, log: [], shared: [],
    castle: { safe: 1, rooms: [room('gate', 'oak'), room('hall', 'oak', 0, 0, newGuard('guard')), room('vault', 'oak')] },
    heroes: Object.keys(HEROES).map(k => ({ k, lvl: 1, xp: 0, weapon: 0, armor: 0, talents: [], tired: 0 })), next: nextRaider(1), rivals: makeRivals(1) };
}
const nextRaider = n => n % 7 === 0 ? 'pale' : n === 1 ? 'burglar' : n === 2 ? 'brute' : pickOne(['burglar', 'brute', 'hexer']);
const title = h => TITLES[h.k][h.lvl >= 8 ? 3 : h.lvl >= 5 ? 2 : h.lvl >= 3 ? 1 : 0];
const has = (u, t) => !!(u.talents && u.talents.includes(t));
function heroUnit(h) {
  const b = HEROES[h.k], l = h.lvl - 1, main = Math.ceil(l * .7);
  const u = { side: 'hero', k: h.k, n: b.n, art: b.art + (h.armor + 1), might: b.might + (h.k === 'maren' ? main : Math.floor(l / 3)), guile: b.guile + (h.k === 'corvin' ? main : Math.floor(l / 3)),
    max: b.hp + l * 5 + (has(h, 'scars') ? 10 : 0), ac: b.ac + h.armor * 2 + (has(h, 'skin') ? 2 : 0), atk: b.atk + Math.floor(l * .7) + h.weapon, dice: [b.d[0], b.d[1], b.d[2] + h.weapon * 2 + (has(h, 'cleave') ? 3 : 0)], talents: h.talents, special: 1, draughts: 1 };
  u.hp = u.max; if (h.tired) u.hp = Math.ceil(u.max * .6); return u;
}
function raiderUnit(k, night) {
  const b = RAIDERS[k], g = k === 'pale' ? Math.min(3, night / 7 - 1) * 5.5 : (Math.min(night, 12) - 1) * .8 + Math.max(0, night - 12) * .25, s = Math.floor(g);
  const u = { side: 'raider', k, n: b.n, art: k, might: b.might + Math.floor(g * .6), guile: b.guile + Math.floor(g * .6), max: b.hp + Math.floor(g * 4.5), ac: b.ac + Math.floor(g / 3), atk: b.atk + Math.floor(g * .7), dice: [b.d[0], b.d[1], b.d[2] + Math.floor(g / 2)], magic: b.magic, nopick: b.nopick, talents: [], special: 0, draughts: k === 'pale' ? 2 : night > 3 ? 1 : 0 };
  u.hp = u.max; return u;
}
function guardUnit(c, i) {
  const g = c.rooms[i].guard; if (!g) return null; const b = GUARDS[g.k];
  const near = ['barracks'].includes(c.rooms[i].type) || (i > 0 && c.rooms[i - 1].type === 'barracks');
  const max = b.hp + g.rank * 4 + (c.rooms[i].type === 'hall' ? 8 : 0);
  return { side: 'guard', k: g.k, n: b.n, art: g.k, max, hp: g.hurt ? Math.ceil(max / 2) : max, ac: b.ac + (g.stance === 'hold' ? 2 : 0) + Math.floor(g.rank / 3), atk: b.atk + g.rank + (near ? 2 : 0), dice: b.d,
    sense: b.sense + Math.floor(g.rank / 2) - (g.stance === 'ambush' ? 2 : 0) - (c.rooms[i].type === 'crypt' ? 2 : 0), stance: g.stance, talents: [] };
}
const captainUnit = k => { const n = Math.min(k, 14); return { side: 'guard', k: 'captain', n: 'Castle captain', art: 'captain', max: 26 + n * 3, hp: 26 + n * 3, ac: 15, atk: 6 + Math.floor(n / 2), dice: [1, 8, 3], sense: 30, stance: 'hold', talents: [] }; };

// ---------- rival castles ----------
function makeRivals(n) {
  const used = [], mk = tier => {
    let nm; do nm = pickOne(PLACES); while (used.includes(nm)); used.push(nm);
    const p = n * .75 + tier * 2.2, inner = clamp(1 + Math.floor(tier / 1) + (RND() < p / 12 ? 1 : 0), 1, 4), rooms = [];
    const mats = () => { const r = RND() * (p + 3); return r < 3 ? 'oak' : RND() < .5 ? 'iron' : 'glass'; }, up = () => clamp(Math.floor(RND() * p / 4), 0, 3);
    const gk = () => { const r = RND() * (p + 4); return r < 3.2 ? 'hound' : r < 7.5 ? 'guard' : 'golem'; };
    const put = type => { const r = room(type, mats(), up(), up()); if (type !== 'gate' && RND() < .5 + p / 20) r.guard = newGuard(gk(), pickOne(['hold', 'ambush', 'shout']), Math.floor(RND() * p / 3)); if (RND() < .2 + p / 25) r.trap = pickOne(Object.keys(TRAPS)); rooms.push(r); };
    put('gate'); for (let i = 0; i < inner; i++) put(pickOne(['hall', 'barracks', 'crypt', 'tower'])); put('vault');
    if (!rooms.some(r => r.guard)) rooms[1].guard = newGuard(gk());
    return { name: nm, keeper: pickOne(KEEPERS), tier, scouted: 0, castle: { safe: clamp(1 + Math.floor(p / 5), 1, 3), rooms }, gold: Math.round((120 + p * 34) * (.9 + RND() * .3)), ingot: tier === 2 || (tier === 1 && RND() < .3) ? 1 : 0 };
  };
  return [mk(0), mk(1), mk(2)];
}

// ---------- a raid ----------
// home: true when the castle being robbed is yours
function newRaid(castle, unit, o = {}) {
  return { castle, u: unit, i: 0, phase: 'door', alarm: 0, loot: 0, pool: o.gold || 0, night: o.night || 1, home: !!o.home, hero: o.hero || null, post: o.post ?? -1, orders: o.home ? 2 + (castle.rooms.some(r => r.type === 'tower') ? 1 : 0) : 0,
    tries: 0, weak: 0, barred: 0, rally: 0, poison: 0, net: 0, foe: null, came: 0, tumb: 0, over: null, ingot: o.ingot || 0, bells: 0, guards: {}, story: [], stole: 0 };
}
const need = (dc, bonus) => clamp(dc - bonus, 2, 20), chance = n => (21 - n) / 20;
const doorDC = (R, how) => { const D = R.castle.rooms[R.i].door, b = DOORS[D.mat]; let v = how === 'pick' ? b.pick + D.lock * 2 : b.brk + D.bar * 2 - R.weak; if (R.u.magic && D.mat === 'glass') v -= 7; return v + R.barred; };
const bon = (R, st) => R.u[st] - (R.poison ? 2 : 0);
const T = (R, t) => has(R.u, t);
function needs(R) {
  const u = R.u; return {
    pick: need(doorDC(R, 'pick'), bon(R, 'guile') + (T(R, 'touch') ? 3 : 0)), brk: need(doorDC(R, 'brk'), bon(R, 'might') + (T(R, 'hinge') ? 3 : 0)),
    sneak: R.foe ? need(R.foe.sense + (R.alarm >= ALARM.stir ? 3 : 0), bon(R, 'guile') + (T(R, 'shadow') ? 3 : 0)) : 20, safe: need(SAFES[R.castle.safe].dc + R.tumb, bon(R, 'guile') + (T(R, 'touch') ? 3 : 0)),
    hit: R.foe ? need(R.foe.ac, u.atk - (R.poison ? 2 : 0)) : 20, foeHit: R.foe ? need(R.foe.side === 'hero' || !u.magic ? u.ac : u.ac, R.foe.atk + (R.alarm >= ALARM.full ? 3 : 0) + R.rally) : 20 };
}
// what the raider may do now
function options(R) {
  if (R.over) return []; const n = needs(R), o = [];
  if (R.phase === 'door') o.push(...(R.u.nopick ? [] : [{ id: 'pick', need: n.pick }]), { id: 'brk', need: n.brk });
  if (R.phase === 'foe') o.push({ id: 'fight', need: n.hit }, ...(R.foe.k === 'captain' || R.foe.side === 'hero' || R.spotted ? [] : [{ id: 'sneak', need: n.sneak }]));
  if (R.phase === 'hurt') o.push({ id: 'fight', need: n.hit });
  if (R.phase === 'safe') o.push({ id: 'crack', need: n.safe });
  if (R.phase === 'room') o.push({ id: 'on' });
  if (R.u.special && (R.phase === 'door' || R.phase === 'foe') && !(R.phase === 'foe' && R.u.k === 'corvin' && (R.foe.k === 'captain' || R.foe.side === 'hero'))) o.push({ id: 'special' });
  if (R.u.draughts && R.u.hp < R.u.max) o.push({ id: 'drink' });
  o.push({ id: 'leave' }); return o;
}
const say = (R, E, x) => { E.push({ t: 'say', x }); R.story.push(x); };
function noise(R, E, n) {
  if (n <= 0) return; if (R.castle.rooms.slice(0, R.i + 1).some(r => r.type === 'tower')) n++;
  const a = R.alarm; R.alarm = Math.min(10, a + n); E.push({ t: 'noise', n, alarm: R.alarm });
  if (a < ALARM.stir && R.alarm >= ALARM.stir) say(R, E, 'The castle stirs. Guards are listening now.');
  if (a < ALARM.full && R.alarm >= ALARM.full) say(R, E, R.home ? 'The bells are ringing. Every guard is awake and angry.' : 'The bells are ringing! The captain is coming.');
}
function check(R, E, kind, n) { const nat = d(20), ok = nat === 20 || (nat !== 1 && nat >= n); E.push({ t: 'roll', who: 'r', kind, need: n, nat, ok }); return { nat, ok }; }
function wound(R, E, on, n, how, big) { const t = on === 'r' ? R.u : R.foe; t.hp = Math.max(0, t.hp - n); E.push({ t: 'hit', on, dmg: n, hp: t.hp, max: t.max, how, big }); if (t.hp <= 0) down(R, E, on); }
function down(R, E, on) {
  if (on === 'r') { E.push({ t: 'down', on }); R.over = 'caught'; say(R, E, `${R.u.n} ${R.u.side === 'hero' ? 'falls. The guards take back every coin.' : 'falls in the ' + ROOMS[R.castle.rooms[R.i].type].n.toLowerCase() + '.'}`); return; }
  E.push({ t: 'down', on }); say(R, E, `${R.foe.side === 'hero' ? R.foe.n : 'The ' + R.foe.n.toLowerCase()} goes down.`); if (R.foe.idx != null) R.guards[R.foe.idx] = 'beaten'; if (R.foe.side === 'hero') R.heroDown = 1; R.foe = null; R.rally = 0;
}
function openDoor(R, E, how) { E.push({ t: 'door', how }); R.tries = 0; R.weak = 0; R.barred = 0; enter(R, E); }
function enter(R, E) {
  const c = R.castle, r = c.rooms[R.i]; R.net = 0; R.spotted = 0; E.push({ t: 'enter', i: R.i });
  if (r.trap) {
    const t = TRAPS[r.trap], n = need(t.dc + (r.type === 'crypt' ? 3 : 0), bon(R, 'guile') + (T(R, 'wise') ? 5 : 0)), q = check(R, E, 'trap', n); E.push({ t: 'trap', k: r.trap, ok: q.ok });
    if (q.ok) say(R, E, `${R.u.n} steps around a ${t.n.toLowerCase()}.`);
    else {
      if (r.trap === 'spikes') { say(R, E, 'The floor drops away onto spikes.'); wound(R, E, 'r', roll([2, 6, 0]), 'spikes'); }
      if (r.trap === 'poison') { say(R, E, T(R, 'wise') ? 'Poison darts strike home, and do nothing.' : 'Poison darts strike home. Hands begin to shake.'); if (!T(R, 'wise')) R.poison = 1; wound(R, E, 'r', d(4), 'darts'); }
      if (r.trap === 'net') { say(R, E, 'A weighted net falls and the bells on it ring.'); R.net = 1; noise(R, E, 3); }
    } if (R.over) return;
  }
  nextFoe(R, E);
}
function nextFoe(R, E) {
  const c = R.castle, i = R.i;
  if (c.rooms[i].guard && !R.guards[i]) { R.foe = guardUnit(c, i); R.foe.idx = i; }
  else if (!R.home && R.alarm >= ALARM.full && !R.came) { R.came = 1; R.foe = captainUnit(R.night); say(R, E, 'The captain of the guard blocks the way.'); }
  else if (R.home && R.hero && !R.heroDown && !R.heroMet && i === (R.post < 0 || R.post >= c.rooms.length ? c.rooms.length - 1 : R.post)) { R.heroMet = 1; R.foe = R.hero; say(R, E, `${R.hero.n} is waiting.`); }
  else { R.foe = null; return clear(R, E); }
  R.phase = 'foe'; R.first = 1; E.push({ t: 'foe', k: R.foe.k });
}
function clear(R, E) {
  const last = R.i === R.castle.rooms.length - 1;
  if (last) { R.phase = 'safe'; E.push({ t: 'safe' }); return; }
  const g = R.home ? 0 : Math.round((R.pool * .06) * (.7 + RND() * .6)); if (g) { R.loot += g; E.push({ t: 'gold', n: g }); }
  R.phase = 'room';
}
function strike(R, E, who, opt = {}) { // who: r = raider, d = defender
  const n = needs(R), A = who === 'r' ? R.u : R.foe, nd = who === 'r' ? n.hit : clamp(n.foeHit - (A.magic ? 3 : 0), 2, 20), nat = opt.sure ? 20 : d(20), ok = opt.sure || nat === 20 || (nat !== 1 && nat >= (who === 'r' && R.u.magic ? clamp(nd - 3, 2, 20) : nd));
  let dmg = roll(A.dice), big = opt.dbl || nat === 20; if (big) dmg = Math.round(dmg * 2);
  if (ok && who === 'r' && R.first && T(R, 'back') && !big) { dmg *= 2; big = 1; } if (ok && who === 'r') R.first = 0;
  E.push({ t: 'swing', who, nat: opt.sure ? 0 : nat, ok, crit: nat === 20 }); if (ok) wound(R, E, who === 'r' ? 'd' : 'r', dmg, 'blade', big);
}
function act(R, id) {
  const E = [], u = R.u, n = needs(R), c = R.castle, D = c.rooms[R.i].door, last = c.rooms.length - 1; if (R.over) return E;
  if (id === 'drink') { u.draughts--; const h = Math.min(16, u.max - u.hp); u.hp += h; E.push({ t: 'heal', n: h, hp: u.hp, max: u.max }); return E; }
  if (id === 'leave') { if (R.phase === 'foe' || R.phase === 'hurt') { say(R, E, `${u.n} turns and runs.`); strike(R, E, 'd'); if (R.over) return E; } R.over = 'out'; E.push({ t: 'leave' }); say(R, E, `${u.n} slips away into the dark${R.loot ? ` with ${R.loot} gold` : ' with nothing'}.`); return E; }
  if (id === 'on') { R.i++; R.phase = 'door'; E.push({ t: 'next', i: R.i }); return E; }
  if (R.phase === 'door') {
    const dn = DOORS[D.mat].n.toLowerCase();
    if (id === 'special') { u.special = 0; if (u.k === 'maren') { E.push({ t: 'special', x: 'Sunder' }); say(R, E, `Maren sunders the ${dn} in one blow.`); noise(R, E, 2 - (T(R, 'soft') ? 1 : 0)); openDoor(R, E, 'smash'); } else { E.push({ t: 'special', x: 'Vanish' }); say(R, E, `Corvin is on the other side of the ${dn}. Nobody saw how.`); openDoor(R, E, 'open'); } return E; }
    if (id === 'pick') {
      const q = check(R, E, 'pick', n.pick);
      if (q.ok) { say(R, E, `${u.n} picks the lock on the ${dn}.`); openDoor(R, E, 'open'); }
      else { R.tries++; E.push({ t: 'door', how: 'held' }); say(R, E, q.nat === 1 ? `A pick snaps in the ${dn}. The sound carries.` : `The lock on the ${dn} holds.`); noise(R, E, q.nat === 1 ? 3 : 1); }
    } else {
      const q = check(R, E, 'brk', n.brk), sh = D.mat === 'glass';
      if (q.ok) { say(R, E, sh ? 'The wardglass bursts into a thousand blue knives.' : `The ${dn} gives way.`); noise(R, E, (sh ? 3 : 2) - (T(R, 'soft') ? 1 : 0)); if (sh && !u.magic) wound(R, E, 'r', d(4) + 2, 'glass'); if (!R.over) openDoor(R, E, 'smash'); }
      else { R.tries++; R.weak += 3; E.push({ t: 'door', how: 'crack' }); say(R, E, `The ${dn} shudders, and holds.`); noise(R, E, 2 - (T(R, 'soft') ? 1 : 0)); wound(R, E, 'r', d(3), 'door'); }
    }
    R.barred = 0; if (!R.over && R.home && R.phase === 'door' && R.tries >= 4 + (u.k === 'pale' ? 2 : 0)) { R.over = 'out'; R.gaveup = 1; E.push({ t: 'leave' }); say(R, E, `${R.tries} tries, and the ${dn} still stands. ${u.n} gives up.`); }
    return E;
  }
  if (R.phase === 'foe' || R.phase === 'hurt') {
    const f = R.foe, fn = f.side === 'hero' ? f.n : 'the ' + f.n.toLowerCase();
    if (id === 'sneak' || (id === 'special' && u.k === 'corvin')) {
      let ok = true; if (id === 'special') { u.special = 0; E.push({ t: 'special', x: 'Vanish' }); } else ok = check(R, E, 'sneak', n.sneak).ok;
      if (ok) { say(R, E, `${u.n} passes ${fn} unseen.`); E.push({ t: 'sneak' }); R.guards[R.i] = 'passed'; R.foe = null; R.rally = 0; nextFoeAfter(R, E); return E; }
      R.spotted = 1; say(R, E, `${fn[0].toUpperCase() + fn.slice(1)} turns, and sees everything.`); noise(R, E, f.stance === 'shout' ? 3 : 1); if (f.stance !== 'ambush' && !R.net) { strike(R, E, 'd'); if (R.over) return E; }
      id = 'fight';
    }
    if (R.phase === 'foe') {
      if (id === 'special') { u.special = 0; E.push({ t: 'special', x: 'Sunder' }); say(R, E, `Maren opens with a blow that would fell an ox.`); strike(R, E, 'r', { sure: 1, dbl: 1 }); }
      else { if (!R.spotted) noise(R, E, f.stance === 'shout' ? 3 : 1); if (f.stance === 'ambush') { say(R, E, `${fn[0].toUpperCase() + fn.slice(1)} was waiting in the shadows.`); strike(R, E, 'd', { sure: 1, dbl: 1 }); } else if (R.net) strike(R, E, 'd', { sure: 1 }); }
    }
    let asked = R.phase === 'hurt'; R.phase = 'foe';
    for (let k = 0; k < 40 && R.foe && !R.over; k++) {
      strike(R, E, 'r'); if (!R.foe || R.over) break; strike(R, E, 'd'); if (R.over) break;
      if (!asked && u.hp < u.max * .45) { R.phase = 'hurt'; E.push({ t: 'hurt' }); return E; }
    }
    if (!R.over) nextFoeAfter(R, E); return E;
  }
  if (R.phase === 'safe') {
    const q = check(R, E, 'crack', n.safe);
    if (q.ok) { R.tumb++; const got = Math.round(R.pool * (TUMBLER[R.tumb] - TUMBLER[R.tumb - 1]) * (R.home ? 1 : 1.7)); R.loot += got; E.push({ t: 'tumbler', n: R.tumb, gold: got }); say(R, E, u.nopick ? `Dial ${R.tumb} of 3 breaks under the hammer.` : `Dial ${R.tumb} of 3 turns.`);
      if (R.tumb === 3) { if (R.ingot) { R.gotIngot = 1; E.push({ t: 'ingot' }); say(R, E, 'Under the gold lies a bar of starsilver.'); } R.over = 'out'; E.push({ t: 'leave', full: 1 }); say(R, E, `${u.n} empties the safe and is gone with ${R.loot} gold.`); } }
    else { R.tries++; say(R, E, 'A needle springs from the dial.'); noise(R, E, 1); E.push({ t: 'needle' }); wound(R, E, 'r', d(6) + R.castle.safe * 2 - 1, 'needle'); if (!R.over && !R.home && R.alarm >= ALARM.full && !R.came) nextFoe(R, E); if (!R.over && R.home && R.tries >= 4) { R.over = 'out'; E.push({ t: 'leave' }); say(R, E, `${u.n} runs out of time${R.loot ? ' and leaves with ' + R.loot + ' gold' : ' and leaves with nothing'}.`); } }
    return E;
  }
  return E;
}
function nextFoeAfter(R, E) { R.phase = 'room'; nextFoe(R, E); }
// your orders while someone robs you
const orderFor = R => !R.orders || R.over ? null : R.phase === 'door' && !R.barred ? 'bar' : (R.phase === 'foe' || R.phase === 'hurt') && R.foe && !R.rally ? 'rally' : null;
function order(R) { const o = orderFor(R); if (!o) return []; R.orders--; const E = []; if (o === 'bar') { R.barred = 5; E.push({ t: 'order', x: 'bar' }); say(R, E, 'You order the door barred.'); } else { R.rally = 4; const h = Math.min(10, R.foe.max - R.foe.hp); R.foe.hp += h; E.push({ t: 'order', x: 'rally', n: h }); say(R, E, 'You call out from the stairs, and the guard stands taller.'); } return E; }

// a computer raider's choice; also used to test the balance
function think(R) {
  const o = options(R), g = id => o.find(x => x.id === id), u = R.u, low = u.hp < u.max * .4;
  if (g('drink') && low) return 'drink';
  if (R.phase === 'door') { if (u.hp < u.max * .22 && R.i > 0 && u.side !== 'hero') return 'leave'; const p = g('pick'), b = g('brk'); if (!p) return 'brk'; if (g('special') && Math.min(p.need, b.need) > 11) return 'special'; return chance(p.need) + .12 >= chance(b.need) ? 'pick' : 'brk'; }
  if (R.phase === 'hurt') return u.hp > R.foe.hp * 1.1 || u.side !== 'hero' && RND() < .5 ? 'fight' : 'leave';
  if (R.phase === 'foe') { const s = g('sneak'); if (g('special') && u.k === 'corvin' && s && s.need > 9) return 'special'; if (s && s.need <= 10) return 'sneak'; if (u.hp < u.max * (u.side === 'hero' ? .4 : .22)) return 'leave'; if (g('special') && R.foe.hp > 20) return 'special'; const win = u.hp * chance(clamp(R.foe.ac - u.atk, 2, 20)) * (u.dice[1] / 2 + u.dice[2]), lose = R.foe.hp * chance(clamp(u.ac - R.foe.atk, 2, 20)) * (R.foe.dice[1] / 2 + R.foe.dice[2]); if (win < lose * .75) return s ? 'sneak' : 'leave'; return 'fight'; }
  if (R.phase === 'safe') return R.loot && u.hp <= 8 + R.castle.safe * 2 && u.hp < u.max * .4 ? 'leave' : 'crack';
  if (R.phase === 'room') return u.hp < u.max * (u.side === 'hero' ? .4 : .22) && !u.draughts ? 'leave' : 'on';
  return 'leave';
}

// ---------- after the raid ----------
function addXp(h, n) { h.xp += n; const ups = []; while (h.lvl < XP.length && h.xp >= XP[h.lvl]) { h.lvl++; ups.push(h.lvl); } return ups; }
function talentChoices(h) { const a = Object.keys(TALENTS).filter(t => TALENTS[t].for === h.k && !h.talents.includes(t)); a.sort(() => RND() - .5); return a.slice(0, 2); }
function endRaid(S, R, hi) { // your hero has robbed someone
  const h = S.heroes[hi], out = { gold: 0, xp: 0, ups: [] }; h.tired = R.over === 'caught' ? 1 : 0;
  if (R.over === 'out') { out.gold = Math.round(R.loot * (has(h, 'purse') ? 1.25 : 1)); S.gold += out.gold; if (R.gotIngot) { S.ingots++; out.ingot = 1; } }
  out.xp = Math.round(12 + R.i * 12 + R.tumb * 14 + Object.values(R.guards).length * 8); out.ups = addXp(h, out.xp); return out;
}
function endDefence(S, R, hi) { // someone has robbed you
  const out = { lost: 0, bounty: 0, xp: 0, ups: [], ranks: [] }, h = S.heroes[hi];
  if (R.over === 'out') { out.lost = Math.min(S.gold, R.loot); S.gold -= out.lost; if (!R.loot) out.bounty = 25 + S.night * 5; } else { out.bounty = 60 + S.night * 12 + (R.u.k === 'pale' ? 300 : 0); }
  S.gold += out.bounty; if (R.u.k === 'pale' && R.over === 'caught') { S.won++; out.pale = 1; }
  S.castle.rooms.forEach((r, i) => { if (!r.guard) return; r.guard.hurt = 0; const s = R.guards[i]; if (s === 'beaten') r.guard.hurt = 1; else if (R.foughtBy?.[i] || (R.i === i && R.over === 'caught') || (R.foe && R.foe.idx === i)) if (r.guard.rank < 5) { r.guard.rank++; out.ranks.push(i); } });
  h.tired = R.heroDown ? 1 : 0; out.xp = 15 + (R.over === 'caught' ? 20 : 0) + (R.heroMet ? 15 : 0); out.ups = addXp(h, out.xp); return out;
}
const rents = S => 40 + S.night * 10; // paid into your safe just before the raid on you
function nextNight(S) { S.night++; S.next = nextRaider(S.night); S.rivals = makeRivals(S.night); }

// ---------- castle codes: hand a castle to a friend as text ----------
const RK = Object.keys(ROOMS), DK = Object.keys(DOORS), GK = Object.keys(GUARDS), SK = Object.keys(STANCE), TK = Object.keys(TRAPS);
function toCode(c) { const s = 'N' + c.safe + c.rooms.map(r => [RK.indexOf(r.type), DK.indexOf(r.door.mat), r.door.lock, r.door.bar, r.guard ? GK.indexOf(r.guard.k) + 1 : 0, r.guard ? SK.indexOf(r.guard.stance) : 0, r.guard ? r.guard.rank : 0, r.trap ? TK.indexOf(r.trap) + 1 : 0].join('')).join(''); let k = 7; for (const x of s) k = (k * 31 + x.charCodeAt(0)) % 1296; return (s + '-' + k.toString(36).padStart(2, '0')).toUpperCase(); }
function fromCode(t) {
  const m = /^N([1-3])((?:\d{8}){3,6})-([0-9A-Z]{2})$/.exec(String(t).toUpperCase().replace(/\s/g, '')); if (!m) return null;
  const rooms = m[2].match(/\d{8}/g).map(s => { const a = [...s].map(Number); if (!RK[a[0]] || !DK[a[1]] || a[2] > 3 || a[3] > 3 || a[4] > 3 || a[5] > 2 || a[6] > 5 || a[7] > 3) return null; return room(RK[a[0]], DK[a[1]], a[2], a[3], a[4] ? newGuard(GK[a[4] - 1], SK[a[5]], a[6]) : null, a[7] ? TK[a[7] - 1] : null); });
  if (rooms.includes(null) || rooms[0].type !== 'gate' || rooms.at(-1).type !== 'vault' || rooms.slice(1, -1).some(r => r.type === 'gate' || r.type === 'vault')) return null;
  const c = { safe: +m[1], rooms }; return toCode(c) === m[0] ? c : null;
}
const worth = c => c.rooms.reduce((s, r) => s + ROOMS[r.type].cost + DOORS[r.door.mat].cost + LOCK.slice(1, r.door.lock + 1).reduce((a, b) => a + b, 0) + BAR.slice(1, r.door.bar + 1).reduce((a, b) => a + b, 0) + (r.guard ? GUARDS[r.guard.k].cost : 0) + (r.trap ? TRAPS[r.trap].cost : 0), SAFES[c.safe].cost);
if (typeof module !== 'undefined') module.exports = { setRnd: f => RND = f, newGame, heroUnit, raiderUnit, newRaid, options, act, think, endRaid, endDefence, nextNight, toCode, fromCode, orderFor, order, talentChoices, room, newGuard, makeRivals, worth, needs };
