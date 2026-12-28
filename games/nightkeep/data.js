// Everything you can tune: doors, rooms, guards, traps, heroes, raiders and prices.
const NAME = 'Nightkeep';
const DOORS = {
  oak:   { n: 'Oak door',   pick: 11, brk: 12, cost: 0,   t: 'Cheap. No great trouble for anyone.' },
  iron:  { n: 'Iron door',  pick: 12, brk: 19, cost: 70,  t: 'Very hard to break. A good thief can still pick it.' },
  glass: { n: 'Wardglass',  pick: 19, brk: 14, cost: 90,  t: 'Very hard to pick. Breaks loudly, and cuts whoever breaks it. Weak to magic.' },
};
const LOCK = [0, 50, 90, 150], BAR = [0, 50, 90, 150]; // price of each step; every step adds 2
const ROOMS = {
  gate:     { n: 'Gatehouse',  cost: 0,   t: 'Where every raid begins.' },
  hall:     { n: 'Great hall', cost: 70,  t: 'Room to fight. The guard here has 8 more health.' },
  barracks: { n: 'Barracks',   cost: 110, t: 'Guards here and in the next room hit more often (+2).' },
  crypt:    { n: 'Crypt',      cost: 100, t: 'Dark. Traps are harder to avoid (+3), but guards see less (-2).' },
  tower:    { n: 'Bell tower', cost: 120, t: 'From here on, every noise counts one more. You also get one more order.' },
  vault:    { n: 'Vault',      cost: 0,   t: 'Your safe stands here.' },
};
const GUARDS = {
  hound: { n: 'War hound', hp: 15, atk: 4, ac: 11, d: [1, 6, 1], sense: 17, cost: 60,  t: 'Hears almost everything. Falls quickly.' },
  guard: { n: 'Spearman', hp: 25, atk: 5, ac: 14, d: [1, 8, 2], sense: 13, cost: 100, t: 'Good at everything. Best at nothing.' },
  golem: { n: 'Stone warden', hp: 42, atk: 6, ac: 15, d: [1, 10, 3], sense: 8, cost: 170, t: 'Terrible to fight, easy to sneak past.' },
};
const STANCE = {
  hold:   { n: 'Hold',   t: 'Stands firm. Harder to hit (+2).' },
  ambush: { n: 'Ambush', t: 'Strikes first for double damage, but sees less (-2).' },
  shout:  { n: 'Shout',  t: 'If it sees a raider, the alarm jumps by 3.' },
};
const TRAPS = {
  spikes: { n: 'Spike pit', dc: 13, cost: 45, t: 'Deep wounds, 2 to 12.' },
  poison: { n: 'Poison darts', dc: 15, cost: 65, t: 'Small wounds, then -2 on every roll.' },
  net:    { n: 'Drop net', dc: 15, cost: 55, t: 'No wound. Alarm +3, and the guard strikes first.' },
};
const SAFES = [null, { dc: 11, cost: 0 }, { dc: 14, cost: 100 }, { dc: 17, cost: 200 }]; // three tumblers each
const TUMBLER = [0, .15, .3, .5]; // share of the gold inside, per tumbler opened
const ALARM = { stir: 4, full: 8 };

const HEROES = {
  maren: { n: 'Maren Holt', role: 'Breaker', art: 'v', might: 5, guile: 1, hp: 36, ac: 13, atk: 6, d: [1, 10, 3], special: 'Sunder', st: 'Once a raid: smash any door in one blow, or open a fight with a sure double hit.' },
  corvin: { n: 'Corvin Ash', role: 'Thief', art: 't', might: 1, guile: 6, hp: 27, ac: 14, atk: 6, d: [1, 8, 3], special: 'Vanish', st: 'Once a raid: walk past any guard unseen, or slip through a lock without a roll.' },
};
const TITLES = { maren: ['Breaker', 'Gatebreaker', 'Wallbreaker', 'The Siege'], corvin: ['Thief', 'Nightwalker', 'Ghost', 'The Unseen'] }; // levels 1, 3, 5, 8
const GEAR = ['Worn', 'Steel', 'Starsilver'], GEARCOST = [0, 160, 320]; // starsilver also needs an ingot, found only in deep safes
const TALENTS = {
  skin:   { n: 'Iron Skin', for: 'maren', t: 'Harder to hit (+2).' },
  cleave: { n: 'Heavy Hands', for: 'maren', t: '+3 damage on every hit.' },
  hinge:  { n: 'Knows Hinges', for: 'maren', t: '+3 to break doors.' },
  soft:   { n: 'Cloth on the Hammer', for: 'maren', t: 'Breaking makes 1 less noise.' },
  scars:  { n: 'Old Scars', for: 'maren', t: '+10 health.' },
  touch:  { n: 'Feather Touch', for: 'corvin', t: '+3 to pick locks and safes.' },
  shadow: { n: 'Part of the Dark', for: 'corvin', t: '+3 to sneak.' },
  back:   { n: 'Backstab', for: 'corvin', t: 'Your first hit in a fight does double.' },
  wise:   { n: 'Trapwise', for: 'corvin', t: '+5 to avoid traps. Poison does nothing.' },
  purse:  { n: 'Deep Pockets', for: 'corvin', t: '+25% gold from every raid.' },
};
const XP = [0, 60, 150, 270, 420, 600, 810, 1050, 1320, 1620];

const RAIDERS = {
  burglar: { n: 'A burglar', might: 1, guile: 6, hp: 30, ac: 13, atk: 5, d: [1, 8, 2], t: 'Good with locks. Sneaks well. Weak in a fight.' },
  brute:   { n: 'A brute', might: 8, guile: 0, hp: 46, ac: 13, atk: 6, d: [1, 10, 3], nopick: 1, t: 'Breaks every door. Can’t pick a lock. Loud.' },
  hexer:   { n: 'A hexer', might: 3, guile: 5, hp: 36, ac: 12, atk: 7, d: [1, 8, 4], magic: 1, t: 'Melts wardglass. Her fire goes through armor.' },
  pale:    { n: 'The Pale Thief', might: 6, guile: 9, hp: 66, ac: 16, atk: 9, d: [1, 10, 5], t: 'The best there is. Has never been caught.' },
};
const PLACES = ['Crowmere', 'Harrow Hold', 'Saltgate', 'Widow\u2019s Rest', 'Thornwick', 'Greymarch', 'Dunhollow', 'Foxley Tower', 'Cold Abbey', 'Marrow Keep', 'Ashford Hall', 'Ravensend', 'Stillwater', 'Gallows Hill', 'Old Verrin'];
const KEEPERS = ['Lord Aldous', 'the Widow Crane', 'Captain Brask', 'Abbot Fenn', 'the Salt Baron', 'Lady Isolde', 'the Hangman', 'Sir Rowan', 'the Twins', 'Old Marrow'];
