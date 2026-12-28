// Act 1 rules: start with nothing, go down, bring it home, earn the deed. No screens in here.
let RND = Math.random; const d = n => 1 + Math.floor(RND() * n), pick = a => a[Math.floor(RND() * a.length)];
const DEED = 600;
const WHO = {
  maren: { n: 'Maren', role: 'Fighter', art: 'v', hp: 35, atk: 4, def: 12, die: 8, plus: 2, might: 5, guile: 1, trick: 'Shove', tt: 'Stops what it is doing, and hurts a little' },
  corvin: { n: 'Corvin', role: 'Thief', art: 't', hp: 27, atk: 5, def: 13, die: 6, plus: 3, might: 1, guile: 6, trick: 'Slip', tt: 'Avoid it. Your next strike is sure and double' },
};
const GEAR = {
  knife:  { n: 'Rusty blade', slot: 'weapon', cost: 0, t: 'Better than a fist.' , dmg: -1 },
  rapier: { n: 'Needle sword', slot: 'weapon', cost: 130, dmg: 1, t: '+2 to hit. Guard a strike and your stab back never misses.' , hit: 2 },
  axe:    { n: 'War axe', slot: 'weapon', cost: 170, dmg: 4, t: 'Heavy. Strikes straight through a raised guard.' },
  brand:  { n: 'Ember brand', slot: 'weapon', cost: 340, dmg: 3, hit: 1, t: 'Double damage on anyone casting.' },
  rags:   { n: 'Rags', slot: 'armor', cost: 0, def: 0, t: 'No protection at all.' },
  leather:{ n: 'Leather coat', slot: 'armor', cost: 80, def: 2, t: 'Harder to hit (+2).' },
  mail:   { n: 'Mail shirt', slot: 'armor', cost: 240, def: 4, t: 'Harder to hit (+4). Curses bite 4 harder, and fleeing costs two blows.' },
  ward:   { n: 'Warding charm', slot: 'charm', cost: 140, t: 'Curses do half harm.' },
  luck:   { n: 'Lucky coin', slot: 'charm', cost: 120, t: 'A third more gold from everything.' },
  lantern:{ n: 'Lantern', slot: 'tool', cost: 110, t: 'See two moves ahead. Nothing can feint you.' },
  bag:    { n: 'Deep sack', slot: 'tool', cost: 90, t: 'Carry 8 things, not 4.' },
};
const USE = { draught: { n: 'Healing draught', cost: 30, t: 'Get back 14 health.' }, smoke: { n: 'Smoke bomb', cost: 45, t: 'Get out of any fight untouched.' } };
// each foe leans a different way. s strike, h heavy, b brace, c curse
const FOES = {
  hound:  { n: 'Cave hound', art: 'hound', hp: 12, atk: 3, def: 11, die: 6, plus: 0, ai: 'sssssh' },
  burglar:{ n: 'Cutpurse', art: 'burglar', hp: 15, atk: 4, def: 12, die: 6, plus: 1, ai: 'sssbh' },
  guard:  { n: 'Deserter', art: 'guard', hp: 22, atk: 4, def: 12, die: 8, plus: 1, ai: 'ssbbh' },
  brute:  { n: 'Pit brute', art: 'brute', hp: 34, atk: 4, def: 11, die: 10, plus: 2, ai: 'shhsh' },
  hexer:  { n: 'Bog witch', art: 'hexer', hp: 24, atk: 5, def: 12, die: 8, plus: 1, ai: 'cccsb' },
  golem:  { n: 'Stone sentinel', art: 'golem', hp: 36, atk: 4, def: 13, die: 10, plus: 2, ai: 'bbhsh' },
  captain:{ n: 'Oathless captain', art: 'captain', hp: 40, atk: 6, def: 13, die: 10, plus: 2, ai: 'shbshc' },
  pale:   { n: 'The Pale Thief', art: 'pale', hp: 60, atk: 7, def: 14, die: 10, plus: 3, ai: 'shcbhsc' },
};
const DEPTHS = [null, ['hound', 'burglar'], ['hound', 'burglar', 'guard'], ['burglar', 'guard', 'brute'], ['guard', 'brute', 'hexer'], ['brute', 'hexer', 'golem'], ['hexer', 'golem', 'captain'], ['golem', 'captain'], ['pale']];
const DEEP = DEPTHS.length - 1;
const WHERE = ['', 'hall', 'barracks', 'gate', 'crypt', 'crypt', 'tower', 'vault', 'vault'];
const TREASURE = [['Tin cup', 6], ['Silver spoon', 10], ['Old ring', 18], ['Jade figure', 30], ['Gold chalice', 48], ['Crown shard', 80]];
const XP = [0, 40, 100, 190, 310, 480, 700];
const newHero = k => ({ v: 1, k, lvl: 1, xp: 0, scars: 0, hp: WHO[k].hp, bank: 0, purse: 0, bag: [], gear: { weapon: 'knife', armor: 'rags', charm: null, tool: null }, own: ['knife', 'rags'], draught: 1, smoke: 0, days: 1, best: 0, deed: 0, deaths: 0, run: null });
const maxHp = h => WHO[h.k].hp + (h.lvl - 1) * 4 - h.scars * 2;
const has = (h, g) => Object.values(h.gear).includes(g);
const bagMax = h => has(h, 'bag') ? 8 : 4;
const atk = h => WHO[h.k].atk + Math.floor(h.lvl / 2) + (GEAR[h.gear.weapon].hit || 0);
const def = h => WHO[h.k].def + (GEAR[h.gear.armor].def || 0);
const dmg = h => d(WHO[h.k].die) + WHO[h.k].plus + (GEAR[h.gear.weapon].dmg || 0) + Math.floor((h.lvl - 1) / 2);
const gain = (h, g) => Math.round(g * (has(h, 'luck') ? 1.33 : 1));
const carried = h => h.purse + h.bag.reduce((a, t) => a + t[1], 0);

// ---------- trips ----------
const starts = h => [1, 4, 7].filter(s => s === 1 || h.best >= s);
function descend(h, from = 1) { h.run = { depth: from, room: null, tricks: 0 }; return enter(h); }
function enter(h) {
  const R = h.run, D = R.depth; h.best = Math.max(h.best, D);
  const r = RND(); if (D === DEEP || r < .68) return fightStart(h, D);
  if (r < .83) R.room = { t: 'chest', dc: 9 + D, trap: 3 + D };
  else if (r < .93) R.room = { t: 'coins', g: gain(h, 4 + d(6) * D) };
  else R.room = { t: 'spring' };
  return R.room;
}
function fightStart(h, D) {
  const k = pick(DEPTHS[D]), f = FOES[k], deeper = D - DEPTHS.findIndex(a => a && a.includes(k)), m = 1 + deeper * .14;
  const foe = { k, n: f.n, art: f.art, hp: Math.round(f.hp * m), atk: f.atk + Math.floor(deeper * .7), def: f.def + Math.floor(deeper / 3), die: f.die, plus: f.plus + Math.floor(deeper * .8), next: [] };
  if (D <= 3) { foe.hp = Math.round(foe.hp * (.6 + D * .1)); foe.atk -= D < 3 ? 1 : 0; foe.plus -= 1; } foe.max = foe.hp; for (let i = 0; i < 2; i++) foe.next.push(intent(h, f, D));
  h.run.tricks = 2; h.run.open = 0; h.run.edge = 0; return h.run.room = { t: 'fight', foe };
}
function intent(h, f, D) { const m = pick(f.ai); return { m, hid: D >= 3 && RND() < .18 }; }
const shown = (h, i = 0) => { const n = h.run.room.foe.next[i]; return n.hid && !has(h, 'lantern') ? '?' : n.m; };
// one round: a is strike | guard | trick | drink | smoke | flee. Returns a list of events.
function round(h, a) {
  const R = h.run, F = R.room.foe, D = R.depth, E = [], W = WHO[h.k]; let m = F.next[0].m, stop = false;
  const hurtFoe = n => { F.hp = Math.max(0, F.hp - n); E.push({ t: 'hit', on: 'foe', n, hp: F.hp }); };
  const hurtMe = n => { h.hp = Math.max(0, h.hp - n); E.push({ t: 'hit', on: 'me', n, hp: h.hp }); };
  const blow = (scale = 1, bonus = 0) => { if (d(20) + F.atk + bonus >= def(h)) hurtMe(Math.max(1, Math.round((d(F.die) + F.plus) * scale))); else E.push({ t: 'miss', on: 'me' }); };
  const curse = () => { let n = d(6) + Math.floor(D * .9) + 2; if (has(h, 'mail')) n += 4; if (has(h, 'ward')) n = Math.ceil(n / 2); E.push({ t: 'curse' }); hurtMe(n); };
  const strike = (extraDef = 0) => {
    E.push({ t: 'swing', who: 'me' }); const sure = R.edge === 2, stab = R.edge === 3, bonus = R.edge === 1 ? 4 : 0, nat = d(20);
    if (sure || stab || nat === 20 || (nat > 1 && nat + atk(h) + bonus >= F.def + extraDef)) {
      let n = dmg(h) + bonus; if (sure) n *= 2; if (nat === 20) n += dmg(h); if (m === 'c' && has(h, 'brand')) n *= 2; R.edge = 0; hurtFoe(n); return true;
    } R.edge = 0; E.push({ t: 'miss', on: 'foe' }); return false;
  };
  if (a === 'drink') { if (!h.draught) return E; h.draught--; const n = Math.min(14, maxHp(h) - h.hp); h.hp += n; E.push({ t: 'heal', n, hp: h.hp }); }
  if (a === 'smoke') { if (!h.smoke) return E; h.smoke--; E.push({ t: 'gone', how: 'smoke' }); R.room = { t: 'fled' }; return E; }
  if (a === 'flee') { E.push({ t: 'say', x: 'You turn and run.' }); if (m !== 'b') blow(1); if (has(h, 'mail') && h.hp > 0) blow(1); if (h.hp > 0) { E.push({ t: 'gone', how: 'flee' }); R.room = { t: 'fled' }; return E; } stop = true; }
  if (a === 'strike') {
    if (m === 'b') { const through = has(h, 'axe'); const hit = strike(through ? 0 : 5); if (F.hp > 0 && !through) { E.push({ t: 'say', x: hit ? 'It takes the blow and answers.' : 'Your blow glances off. It answers.' }); E.push({ t: 'swing', who: 'foe' }); blow(1, 3); } stop = true; }
    else { const hit = strike(); if (m === 'c' && hit) { E.push({ t: 'say', x: 'The curse breaks on its lips.' }); stop = true; } }
  }
  if (a === 'guard') {
    if (m === 'h') { E.push({ t: 'block' }); E.push({ t: 'say', x: 'You catch the great blow. It is wide open.' }); R.edge = 1; stop = true; }
    else if (m === 's') { E.push({ t: 'swing', who: 'foe' }); blow(.4); if (has(h, 'rapier') && h.hp > 0) { E.push({ t: 'say', x: 'You stab back past its arm.' }); R.edge = 3; strike(); } stop = true; }
    else if (m === 'b') { const n = Math.min(2, maxHp(h) - h.hp); h.hp += n; E.push({ t: 'say', x: 'You both wait. Nothing happens.' }); stop = true; }
  }
  if (a === 'trick') {
    if (R.tricks <= 0) return E; R.tricks--;
    if (h.k === 'maren') { E.push({ t: 'swing', who: 'me' }); hurtFoe(d(4) + 1 + h.lvl); E.push({ t: 'say', x: 'You drive it back. It loses its move.' }); }
    else { E.push({ t: 'say', x: 'You slip aside, and you are behind it.' }); R.edge = 2; }
    stop = true;
  }
  if (F.hp > 0 && h.hp > 0 && !stop) { if (m === 'c') curse(); else if (m !== 'b') { E.push({ t: 'swing', who: 'foe', big: m === 'h' }); blow(m === 'h' ? 2.1 : 1, m === 'h' ? 3 : 0); } }
  if (h.hp <= 0) { E.push({ t: 'dead' }); die(h, E); return E; }
  if (F.hp <= 0) { win(h, E); return E; }
  F.next.shift(); F.next.push(intent(h, FOES[F.k], D)); return E;
}
function addXp(h, n, E) { h.xp += n; while (h.lvl < XP.length && h.xp >= XP[h.lvl]) { h.lvl++; h.hp += 4; E.push({ t: 'level', n: h.lvl }); } }
function win(h, E) {
  const D = h.run.depth, F = h.run.room.foe, g = gain(h, 3 + d(5) + D * D); h.purse += g; E.push({ t: 'win', g });
  if (F.k === 'pale') { const q = gain(h, 250); h.purse += q; E.push({ t: 'say', x: `The Pale Thief's satchel holds ${q} gold.` }); }
  if (RND() < .3 + D * .03) loot(h, D, E);
  addXp(h, 6 + D * 5, E); h.run.room = { t: 'clear' };
}
function loot(h, D, E) { const i = Math.max(0, Math.min(TREASURE.length - 1, Math.floor(D * .65) - 1 + d(2))), t = TREASURE[i]; if (h.bag.length >= bagMax(h)) { E.push({ t: 'full', item: t[0] }); return; } h.bag.push([t[0], gain(h, t[1])]); E.push({ t: 'loot', item: t[0], v: gain(h, t[1]) }); }
// chests, coins, springs
function act(h, a) {
  const R = h.run, r = R.room, E = [], D = R.depth;
  if (r.t === 'coins') { h.purse += r.g; E.push({ t: 'win', g: r.g }); }
  if (r.t === 'spring' && a === 'drink') { const n = Math.min(12, maxHp(h) - h.hp); h.hp += n; E.push({ t: 'heal', n, hp: h.hp }); }
  if (r.t === 'chest' && a !== 'leave') {
    const st = a === 'pick' ? WHO[h.k].guile : WHO[h.k].might, nat = d(20), need = Math.max(2, Math.min(20, r.dc - st)), ok = nat >= need; E.push({ t: 'roll', nat, need, ok });
    if (!ok) { h.hp = Math.max(0, h.hp - r.trap); E.push({ t: 'say', x: 'A needle springs out.' }, { t: 'hit', on: 'me', n: r.trap, hp: h.hp }); }
    if (h.hp <= 0) { E.push({ t: 'dead' }); die(h, E); return E; }
    const share = ok ? (a === 'pick' ? 1 : .65) : 0;
    if (share) { const g = gain(h, Math.round((8 + d(8) * D) * share)); h.purse += g; E.push({ t: 'win', g }); if (a === 'pick' || RND() < .5) loot(h, D + 1, E); }
    else E.push({ t: 'say', x: 'The lid jams shut for good.' });
  }
  R.room = { t: 'clear' }; return E;
}
function deeper(h) { if (h.run.depth < DEEP) h.run.depth++; return enter(h); }
const need = (h, st) => Math.max(2, Math.min(20, h.run.room.dc - WHO[h.k][st]));
function goHome(h) { const got = carried(h), items = h.bag.length; h.bank += got; h.purse = 0; h.bag = []; h.run = null; h.days++; return { got, items }; }
function die(h, E) { const lost = carried(h); h.purse = 0; h.bag = []; h.deaths++; if (h.scars < 3) h.scars++; const floor = XP[h.lvl - 1]; h.xp = floor + Math.floor((h.xp - floor) / 2); h.hp = Math.ceil(maxHp(h) / 2); h.days++; h.run = null; E.push({ t: 'lost', n: lost }); }
// ---------- town ----------
function buy(h, k) { const g = GEAR[k], u = USE[k]; if (u) { if (h.bank < u.cost || h[k] >= 3) return false; h.bank -= u.cost; h[k]++; return true; } if (h.own.includes(k)) { h.gear[g.slot] = k; return true; } if (h.bank < g.cost) return false; h.bank -= g.cost; h.own.push(k); h.gear[g.slot] = k; return true; }
const BED = h => 6 + h.lvl * 4, HEALER = 60;
function rest(h, bed) { if (bed) { if (h.bank < BED(h)) return false; h.bank -= BED(h); h.hp = maxHp(h); } else h.hp = Math.max(h.hp, Math.ceil(maxHp(h) * .6)); h.days++; return true; }
function unscar(h) { if (!h.scars || h.bank < HEALER) return false; h.bank -= HEALER; h.scars--; h.hp += 2; return true; }
function buyDeed(h) { if (h.bank < DEED || h.deed) return false; h.bank -= DEED; h.deed = h.days; return true; }
if (typeof module !== 'undefined') module.exports = null;
