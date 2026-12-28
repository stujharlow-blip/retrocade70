// Bonehall: heroes, monsters, boons and floors. Change numbers and maps here.
const HEROES={
  barb:{name:'Barbarian',tag:'Biggest hits',color:'#e8563a',hp:720,speed:5.0,reach:2.35,arc:1.25,dmg:26,rate:.62,crit:20,knock:5,special:'Spin',cool:9},
  pal:{name:'Paladin',tag:'Tough, heals',color:'#5fa8e6',hp:860,speed:4.7,reach:2.05,arc:1.0,dmg:19,rate:.55,crit:20,knock:3.5,armor:.7,special:'Heal',cool:16},
  witch:{name:'Witch',tag:'Fire from afar',color:'#c46bff',hp:500,speed:4.8,range:9.5,dmg:20,rate:.6,crit:20,shot:13,splash:1.5,magic:1.6,special:'Freeze',cool:13},
  thief:{name:'Thief',tag:'Fast, crits more',color:'#4fce7c',hp:560,speed:6.0,range:8,dmg:12,rate:.34,crit:17,shot:19,special:'Vanish',cool:11},
};
const ORDER=['barb','pal','witch','thief'];
const MOBS={
  minion:{hp:24,speed:2.7,dmg:10,rate:1.15,r:.45,reach:1.35,pts:10,scale:.68},
  rogue:{hp:20,speed:4.1,dmg:12,rate:.95,r:.42,reach:1.35,pts:20,scale:.68},
  mage:{hp:30,speed:2.2,dmg:16,rate:2.1,r:.45,reach:7.5,pts:30,scale:.7,shot:7},
  warrior:{hp:170,speed:2.1,dmg:34,rate:1.6,r:.6,reach:1.7,pts:100,scale:.9},
  king:{hp:4600,speed:2.3,dmg:52,rate:1.7,r:1.25,reach:2.9,pts:2000,scale:1.9},
};
const PILES={b:{kind:'minion',hp:420,every:.95,cap:18},g:{kind:'rogue',hp:340,every:1.5,cap:11},m:{kind:'mage',hp:340,every:2.6,cap:6}};
const BOONS=[
  {id:'might',name:'Heavy hands',text:'Everyone hits 25% harder'},
  {id:'haste',name:'Quick feet',text:'Everyone moves 12% faster'},
  {id:'heart',name:'Big hearts',text:'+150 health for everyone'},
  {id:'luck',name:'Loaded dice',text:'Critical hits come far more often'},
  {id:'fury',name:'Fast swings',text:'Everyone attacks 20% faster'},
  {id:'focus',name:'Clear mind',text:'Specials are ready 35% sooner'},
  {id:'magic',name:'Deep pockets',text:'2 potions now, and stronger magic'},
];
// # wall  . floor  S start  E stairs  D locked door  K key  F food  G gold  C chest  P potion
// b g m bone piles (minions, rogues, mages)  s sleeper  W guard  o barrel  X the king
const FLOORS=[
{name:'The Ossuary',tint:[.62,.60,.66],torch:[1,.55,.22],map:`
###################
#K...#.......#...G#
#.b..#...E...#..b.#
#....#.......#....#
#....####D####....#
#F......#.#......P#
#...o#..#.#..#o...#
###.##..#.#..##.###
#....#..#.#..#....#
#.o..#..#.#..#..oo#
#G......#.#......G#
####.####.####.####
#.................#
#..s...........s..#
#.....##...##.....#
#.....#..b..#.....#
#..G..#.....#..F..#
#.....##...##.....#
#.................#
#######.....#######
#C...o#.....#o....#
#.P...D.......s.K.#
#G...G#.....#.....#
#######.....#######
#######..S..#######
###################`},
{name:'The Drowned Kitchens',tint:[.46,.62,.62],torch:[1,.62,.25],map:`
###################
#K..#.....E.....#C#
#...#...........#G#
#.g.#.....m.....#.#
#...#...........#.#
#...######D######.#
#.......#...#.....#
#####.#.#...#.#####
#C....#.#.F.#.....#
#.....#.##.##.#.b.#
#..b..#.......#...#
#..o..#########.P.#
##.####C.o.P#.....#
#.....#..G..D.....#
#.....#.....#..s..#
#..m..#o...o####.##
#.....######......#
#.................#
#...s.....W...s...#
#.................#
####.####.####.####
#F.....#...#.....K#
#......#...#....o.#
#..b...#...#...g..#
#o.....#...#......#
########...########
########.S.########
###################`},
{name:'The King\u2019s Hall',tint:[.66,.50,.52],torch:[1,.42,.2],map:`
###################
#P.......E.......P#
#.................#
#..##.........##..#
#..#...........#..#
#........X........#
#.................#
#..#...........#..#
#..##.........##..#
#.................#
#F...............F#
#########D#########
#######.....#######
#.....#.....#....o#
#..m..#.....#..m..#
#C....#.....#....F#
#.................#
#.....#..W..#.....#
###.###.....###.###
#.....#.....#.....#
#.P.s.#..b..#.s.K.#
#o....#.....#....o#
#..g.....G.....g..#
#.....#.....#.....#
########...########
########.S.########
###################`},
{name:'Title',tint:[.60,.56,.66],torch:[1,.55,.22],map:`
###############
###############
#.............#
#.............#
#......S......#
#.............#
#.............#
#.............#
#.............#
#.............#
#.............#
#.............#
#.............#
#.............#
#.............#
###############`}];
if(typeof module!=='undefined')module.exports={HEROES,ORDER,MOBS,PILES,BOONS,FLOORS};
