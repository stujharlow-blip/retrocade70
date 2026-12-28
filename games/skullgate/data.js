// Game content. Numbers written as [normal, upgraded]. Change the game's balance here.
const CARDS = {
  chop:     {n:'Chop',      k:'atk', c:1, i:'axe',    d:[7,10]},
  brace:    {n:'Brace',     k:'def', c:1, i:'shield', blk:[7,10]},
  warcry:   {n:'War Cry',   k:'pow', c:1, i:'roar',   rage:[3,4], blk:[3,5]},
  charge:   {n:'Charge',    k:'atk', c:1, i:'boot',   d:[5,7], blk:[4,6]},
  haymaker: {n:'Big Punch',  k:'atk', c:2, i:'fist',   d:[18,24], hit:-3},
  // found as rewards
  whirl:    {n:'Whirl',     k:'atk', c:2, i:'whirl',  d:[9,12], all:1, r:1},
  skull:    {n:'Skull Crack',k:'atk', c:2, i:'skull',  d:[9,12], spend:[3,4], r:1},
  blood:    {n:'Blood Lust', k:'atk', c:1, i:'drop',   d:[6,8], heal:[4,6], r:1},
  reckless: {n:'Reckless',  k:'atk', c:1, i:'flame',  d:[14,18], hurt:3, r:1},
  frenzy:   {n:'Frenzy',    k:'atk', c:1, i:'claws',  d:[3,4], x:3, r:1},
  hatchet:  {n:'Hatchet',   k:'atk', c:0, i:'hatchet',d:[4,7], hit:4, r:1},
  hide:     {n:'Iron Hide', k:'def', c:2, i:'hide',   blk:[16,21], rage:[1,2], r:1},
  roar:     {n:'Dread Roar',k:'pow', c:1, i:'roar',   weak:[2,3], blk:[4,7], r:1},
  sunder:   {n:'Sunder',    k:'atk', c:1, i:'crack',  d:[6,8], expose:[2,3], r:1},
  berserk:  {n:'Berserk',   k:'pow', c:1, i:'eye',    critUp:[2,3], rage:[2,3], once:1, r:1},
  mead:     {n:'Mead',      k:'pow', c:1, i:'mug',    selfHeal:[7,10], luck:[1,2], once:1, r:1},
  headbutt: {n:'Head Butt',  k:'atk', c:2, i:'star',   d:[7,11], stun:1, r:1},
  focus:    {n:'Focus',     k:'pow', c:0, i:'die',    adv:[1,2], r:1},
  execute:  {n:'Execute',   k:'atk', c:2, i:'blade',  d:[14,18], critAt:15, r:1},
};
const START_DECK = ['chop','chop','chop','chop','brace','brace','brace','warcry','charge','haymaker'];

const ITEMS = {
  pelt:   {n:'Wolf Pelt',      i:'hide',   t:'+12 max health.'},
  stone:  {n:'Whetstone',      i:'blade',  t:'Every attack deals 1 more damage.'},
  bone:   {n:'Lucky Knuckle',  i:'die',    t:'+1 reroll in every fight.'},
  helm:   {n:'Horned Helm',    i:'helm',   t:'Your first miss in each fight becomes a critical hit.'},
  tooth:  {n:'Vampire Tooth',  i:'drop',   t:'Critical hits heal you for 5.'},
  totem:  {n:'Bear Totem',     i:'claws',  t:'Start every fight with 2 Rage.'},
  gaunt:  {n:'Iron Gauntlets', i:'fist',   t:'Start every round with 3 Block.'},
  eagle:  {n:'Eagle Eye',      i:'eye',    t:'Critical hits land on one number lower.'},
  thorn:  {n:'Thorn Collar',   i:'star',   t:'Monsters take 3 damage when they hit you.'},
  belt:   {n:"Giant's Belt",   i:'belt',   t:'+1 Stamina every round.', rare:1},
  // legends: only bosses drop these, and you pick one. leg = the boss that guards it
  fireaxe:{n:'Dragonfire Axe',   leg:'dragon', t:'+4 damage on every attack. Your free swing hits every monster.', s:'+4 damage on every attack. Free swing hits all.'},
  scales: {n:'Dragonscale Shield', leg:'dragon', t:'Start every round with 8 Block.', s:'8 free Block at the start of every round.'},
  dheart: {n:'Dragon Heart',     leg:'dragon', t:'+2 Stamina every round.', s:'+2 Stamina, so more cards every round.'},
  breaker:{n:'World Breaker',    leg:'giant',  t:'Your first attack every round is a critical hit.', s:'First attack every round is a critical hit.'},
  winter: {n:'Crown of Winter',  leg:'giant',  t:'Monsters deal 25% less damage.', s:'All monsters deal 25% less damage.'},
  gheart: {n:"Giant's Heart",    leg:'giant',  t:'+40 max health. Heal 10 after every fight.', s:'+40 max health. Heal 10 after fights.'},
};

// need = the d20 roll you need to hit it.
const FOES = {
  goblin: {n:'Gutter Goblin', hp:[15,19], need:8, art:'goblin', w:96, m:[
    {n:'Shiv',a:'atk',d:5},{n:'Double stab',a:'atk',d:3,x:2},{n:'Shiv',a:'atk',d:6}]},
  skel:   {n:'Bone Guard', hp:[23,28], need:7, art:'skel', w:104, m:[
    {n:'Slash',a:'atk',d:8},{n:'Shield wall',a:'def',d:7},{n:'Slash',a:'atk',d:9}]},
  witch:  {n:'Hex Witch', hp:[24,29], need:7, art:'witch', cast:'#ff4fa0', w:104, m:[
    {n:'Hex',a:'hex',d:2},{n:'Doom bolt',a:'atk',d:9},{n:'Doom bolt',a:'atk',d:8}]},
  ogre:   {n:'Bog Ogre', hp:[46,54], need:5, art:'ogre', w:150, m:[
    {n:'Club slam',a:'atk',d:14},{n:'Bellow',a:'buff',d:2},{n:'Backhand',a:'atk',d:9}]},
  king:   {n:'Ogre King', hp:[74,80], need:6, art:'king', elite:1, w:170, m:[
    {n:'Crown crusher',a:'atk',d:17},{n:'Double fist',a:'atk',d:6,x:2},{n:'Royal bellow',a:'buff',d:2}]},
  dragon: {n:'Ashmaw', hp:[135,135], need:7, art:'dragon', boss:1, slain:'Dragon slain!', tip:'When Ashmaw breathes in, save your Block!', w:220, m:[
    {n:'Snapping jaws',a:'atk',d:6,x:2},{n:'Deep breath',a:'charge',d:10,l:'Breathes in'},{n:'Fire Breath',a:'atk',d:25,big:'fire'},{n:'Tail sweep',a:'atk',d:11,calm:1}]},
  warlord:{n:'Grask', hp:[150,150], need:6, art:'king', boss:1, slain:'Warlord slain!', tip:'When Grask lifts his hammer, save your Block!', m:[
    {n:'Backhand',a:'atk',d:13},{n:'War drum',a:'buff',d:2},{n:'Lifts his hammer',a:'charge',d:12,l:'Winds up'},{n:'Skull splitter',a:'atk',d:28},{n:'Double fist',a:'atk',d:7,x:2}]},
  // the frozen hall. "chill" takes 1 stamina from your next round
  wolf:   {n:'Frost Wolf', hp:[30,36], need:8, art:'wolf', m:[
    {n:'Bite',a:'atk',d:10},{n:'Double bite',a:'atk',d:6,x:2},{n:'Howl',a:'buff',d:2}]},
  bone:   {n:'Frostbone Guard', hp:[44,50], need:7, art:'skel', m:[
    {n:'Slash',a:'atk',d:14},{n:'Shield wall',a:'def',d:11},{n:'Slash',a:'atk',d:15}]},
  wraith: {n:'Ice Wraith', hp:[42,48], need:8, art:'wraith', cast:'#6fdcff', m:[
    {n:'Freezing touch',a:'chill',d:1},{n:'Ice shard',a:'atk',d:15},{n:'Ice shard',a:'atk',d:14}]},
  yeti:   {n:'Snow Yeti', hp:[88,98], need:6, art:'yeti', m:[
    {n:'Big slam',a:'atk',d:22},{n:'Bellow',a:'buff',d:3},{n:'Two fists',a:'atk',d:9,x:2}]},
  knight: {n:'Frozen Champion', hp:[135,145], need:7, art:'knight', elite:1, m:[
    {n:'Ice blade',a:'atk',d:26},{n:'Shield wall',a:'def',d:14},{n:'Twin cut',a:'atk',d:12,x:2}]},
  queen:  {n:'Ysolde', hp:[245,245], need:8, art:'wraith', cast:'#6fdcff', boss:1, slain:'Queen slain!', tip:'Ysolde steals your stamina. Plan for it!', m:[
    {n:'Freezing gaze',a:'chill',d:1},{n:'Ice storm',a:'atk',d:10,x:3},{n:'Curse of winter',a:'hex',d:2},{n:'Ice spear',a:'atk',d:31},{n:'Shard burst',a:'atk',d:13,x:2}]},
  giant:  {n:'Hrimgar', hp:[250,250], need:6, art:'giant', boss:1, slain:'Giant slain!', tip:'When Hrimgar winds up, save your Block!', m:[
    {n:'Stomp',a:'atk',d:11,x:2},{n:'Winter roar',a:'chill',d:1},{n:'Lifts the tree',a:'charge',d:16,l:'Winds up'},{n:'Avalanche',a:'atk',d:42,big:'ice'},{n:'Backhand',a:'atk',d:20,calm:1}]},
};
// How much tougher monsters get on each row of the path: health and damage.
const HP_UP  = [1.15,1.3,1.35,1.6,1.65,1.65,1.6];
const DMG_UP = [1.2,1.25,1.3,1.45,1.5,1.5,1.4];
const PACKS = {
  easy:[['goblin','goblin'],['skel'],['goblin','goblin']],
  mid: [['skel','goblin'],['ogre'],['goblin','witch'],['witch','goblin'],['goblin','goblin','goblin']],
  hard:[['skel','witch'],['ogre','goblin'],['skel','skel'],['ogre','witch'],['goblin','skel','goblin']],
  elite:[['king'],['king'],['witch','skel','goblin']],
};
// The levels. After the last one they repeat: each time around, monster health and damage multiply by "again".
const HALLS = [
  {n:'The Torchlit Hall', bg:'arena', bosses:['dragon','dragon','warlord'], elite:'king', again:[3.9,2.5], hp:HP_UP, dmg:DMG_UP, packs:PACKS, ember:'#ff9a3c'},
  {n:'The Frozen Hall', bg:'ice', bosses:['giant','queen'], elite:'knight', again:[2.8,2], hp:[1.5,1.6,1.7,1.9,2,2,2], dmg:[1.35,1.4,1.45,1.55,1.55,1.55,1.5], ember:'#bfefff', packs:{
    easy:[['wolf','wolf'],['bone'],['wolf','wolf']],
    mid: [['wraith','wolf'],['yeti'],['bone','wolf'],['wolf','wolf','wolf']],
    hard:[['bone','wraith'],['yeti','wolf'],['bone','bone'],['wolf','wraith','wolf'],['wraith','wraith']],
    elite:[['knight'],['knight'],['yeti','wraith']]}},
];
// What each hero level gives by itself, on top of 5 max health and the bonus you pick.
const PERKS = {
  2:{t:'+1 reroll every fight',k:'fate'}, 3:{t:'Start fights with 2 more Rage',k:'rage0',v:2}, 4:{t:'+1 damage',k:'might'},
  5:{t:'+1 Stamina every round',k:'stam'}, 6:{t:'Crits on one number lower',k:'crit0'}, 7:{t:'+2 damage',k:'might',v:2},
};
const PERK_MORE = {t:'+1 damage',k:'might'};
// Rows of the path, bottom to top: what can turn up on each row, written as kind or kind:pack, repeated to make it likelier.
// A new path is drawn for every level of every run (see rollMap in engine.js).
const ROWS = [
  ['fight:easy'],
  ['fight:mid','fight:mid','fight:mid','event','event'],
  ['camp','chest','event','fight:mid','shop'],
  ['fight:hard','fight:hard','elite:elite','elite:elite','event'],
  ['shop','fight:hard','fight:hard','chest','event'],
  ['camp'],
  ['boss:boss'],
];
// One monster in a fight can have a trait, so the same faces do not fight the same way.
const TRAITS = {
  tough: {n:'Tough',i:'heart',t:'has 30% more health'}, savage:{n:'Savage',i:'up',t:'deals 2 more damage'},
  quick: {n:'Quick',i:'eye',t:'is harder to hit'},      armed: {n:'Armoured',i:'shield',t:'starts with 10 Block'},
};
// Every level is under one omen. hp and dmg are for monsters; gold and xp are what fights pay; mine is your extra damage.
const OMENS = {
  blood:{n:'Blood moon',s:'Monsters hit harder, double gold',t:'Monsters hit harder. Fights pay double gold.',dmg:1.12,gold:2},
  stone:{n:'Stone skin',s:'Tougher monsters, more XP',t:'Monsters have more health. Fights pay more XP.',hp:1.15,xp:1.6},
  fever:{n:'Battle fever',s:'Everyone hits harder',t:'You and the monsters both hit harder.',dmg:1.15,mine:2},
  stars:{n:'Lucky stars',s:'You crit more often',t:'You crit on one number lower.',crit:1,hp:1.08},
  quiet:{n:'Quiet night',s:'Weaker monsters',t:'Monsters have less health.',hp:.92},
};
// A gift to start each run: three of these are offered.
const BOONS = {
  item: {n:'Old treasure',i:'star',t:'A random item',r:{item:1}},
  sharp:{n:'Sharp steel',i:'sword',t:'3 random cards get stronger',r:{up:3}},
  gold: {n:'+100 gold',i:'coin',t:'to spend at the trader',r:{gold:100}},
  tough:{n:'+15 health',i:'heart',t:'to your max health',r:{max:15}},
  wild: {n:'Wild magic',i:'die',t:'Swap 2 Chops for 2 new cards',r:{drop:['chop','chop'],card:2}},
  pact: {n:'Blood pact',i:'bolt',t:'+1 Stamina, but -15 max health',r:{give:'belt',max:-15}},
  light:{n:'Travel light',i:'boot',t:'Lose 1 Chop and 1 Brace',r:{drop:['chop','brace']}},
};
const NODE = {
  fight:{n:'Fight',i:'axe'}, elite:{n:'Elite',i:'helm'}, event:{n:'Mystery',i:'die'}, camp:{n:'Campfire',i:'flame'},
  chest:{n:'Treasure',i:'chest'}, shop:{n:'Trader',i:'coin'}, boss:{n:'Boss',i:'skull'},
};
const STATS = {
  might:{n:'Might',i:'fist',t:'Attacks deal 1 more damage.'},
  vigor:{n:'Vigor',i:'heart',t:'+10 max health, and heal 10.'},
  aim:  {n:'Aim',i:'eye',t:'Add 1 to all your attack rolls.'},
  fate: {n:'Fate',i:'die',t:'+1 reroll in every fight.'},
};
const EVENTS = {
  elf:{im:'elf',cut:1,n:'The trapped elf',x:'An elf archer is pinned under a fallen pillar, swearing beautifully. The ceiling groans.',o:[
    {n:'Lift the pillar',t:'Roll 9+ for an item. Fail and lose 7 health.',need:9,win:{item:1},lose:{hp:-7},
      w:'The pillar flies. The elf tosses you something shiny and vanishes: “I owe you one, big one.”',l:'It lands on your foot. The elf wriggles free anyway and calls it teamwork.'},
    {n:'Take the dropped purse',t:'Gain 35 gold.',win:{gold:35},w:'The swearing gets less beautiful.'}]},
  shrine:{im:'shrine',n:'The hungry shrine',x:'A stone skull with an open mouth. Inside, something glints between the teeth.',o:[
    {n:'Reach in',t:'Roll 11+ for an item and 20 gold. Fail and lose 10 health.',need:11,win:{item:1,gold:20},lose:{hp:-10},
      w:'You pull out a prize, and a tooth as a souvenir.',l:'It bites. Of course it bites.'},
    {n:'Leave it some meat',t:'Heal 12 health.',win:{hp:12},w:'The skull burps. You feel oddly blessed.'}]},
  dice:{im:'goblin',cut:1,n:'The gambling goblin',x:'A goblin in a very large hat rattles a cup. “One roll, big fella. I never cheat before lunch.”',o:[
    {n:'Bet 25 gold',t:'Roll 9+ to win 60 gold.',need:9,cost:25,win:{gold:60},lose:{},
      w:'The goblin counts out the coins with visible pain.',l:'“Better luck next time.” The hat has eyes. You check.'},
    {n:'Arm-wrestle instead',t:'Roll 8+ to upgrade a random card. Fail and lose 5 health.',need:8,win:{up:1},lose:{hp:-5},
      w:'The table breaks. So does his confidence. You learned something.',l:'He was standing on a box. And cheating.'}]},
  bard:{im:'skel',cut:1,n:'The dead drummer',x:'A skeleton taps a drum made of someone it knew. “Dance, or I play the slow song.”',o:[
    {n:'Dance',t:'Roll 10+ to upgrade 2 cards. Fail and lose 6 health.',need:10,win:{up:2},lose:{hp:-6},
      w:'You dance like a falling barn. It loves it. Your hands remember new tricks.',l:'You trip over your own axe. It writes a song about it.'},
    {n:'Hear the slow song',t:'Gain 1 new card.',win:{card:1},w:'It is a very good song. You learned something from the third verse.'}]},
  pool:{im:'shrine',n:'The red pool',x:'A still pool, warm as blood. Probably because of all the blood.',o:[
    {n:'Drink deep',t:'+12 max health, but lose 12 health.',win:{max:12,hp:-12},w:'It tastes of iron and bad ideas. You feel enormous.'},
    {n:'Wash your axe',t:'Upgrade 1 random card.',win:{up:1},w:'The edge comes out singing.'}]},
  peddler:{im:'trader',n:'The nervous trader',x:'“No questions, half price, please hurry.” Something large is sniffing the air behind him.',o:[
    {n:'Buy the mystery sack',t:'Pay 40 gold for an item.',cost:40,win:{item:1},w:'He runs before you can say thank you.'},
    {n:'Guard his back',t:'Roll 10+ for 50 gold and a card. Fail and lose 8 health.',need:10,win:{gold:50,card:1},lose:{hp:-8},
      w:'You growl at the dark. The dark apologises.',l:'It was behind you, not him.'}]},
  anvil:{im:'camp',n:'The cold forge',x:'A dwarf smith’s forge, long abandoned. The coals still glow when you breathe on them.',o:[
    {n:'Melt down a Chop',t:'Remove 1 Chop and upgrade 1 card.',win:{drop:['chop'],up:1},w:'Less steel, better steel.'},
    {n:'Search the ashes',t:'Roll 12+ for an item. Fail and lose 5 health.',need:12,win:{item:1},lose:{hp:-5},w:'Something shiny, only slightly on fire.',l:'It was all on fire.'}]},
  idol:{im:'chest',cut:1,n:'The golden idol',x:'A gold idol on a stone plate. The walls have holes in them. Many holes.',o:[
    {n:'Grab it and run',t:'Roll 12+ for 90 gold. Fail and lose 12 health.',need:12,win:{gold:90},lose:{hp:-12},w:'Darts everywhere. None in you. You will tell this story forever.',l:'You find out what the holes are for.'},
    {n:'Swap it for a rock',t:'Gain 30 gold.',win:{gold:30},w:'You take only the small coins at its feet. The idol looks insulted.'}]},
  bear:{im:'c_roar',n:'The sleeping bear',x:'A cave bear the size of a cottage snores across the path. Its fur is full of lost treasure.',o:[
    {n:'Wrestle it',t:'Roll 11+ for +10 max health. Fail and lose 10 health.',need:11,win:{max:10},lose:{hp:-10},w:'It taps out. You are friends now. You feel stronger.',l:'It thinks you are a dream. A chewy dream.'},
    {n:'Pick its fur',t:'Gain 25 gold and heal 6.',win:{gold:25,hp:6},w:'Coins, a comb and half a sandwich.'}]},
  twins:{im:'witch',cut:1,n:'The two-faced witch',x:'“I trade in pieces of people,” says one face. “Fairly!” adds the other.',o:[
    {n:'Trade away a Brace',t:'Lose 1 Brace and gain 2 new cards.',win:{drop:['brace'],card:2},w:'She takes your caution. You will not miss it.'},
    {n:'Trade some blood',t:'Lose 8 max health and gain an item.',win:{max:-8,item:1},w:'“Pleasure,” say both faces, smiling at different things.'}]},
};
