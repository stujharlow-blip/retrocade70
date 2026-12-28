// Rules of the game. No drawing here: V is the set of hooks the screen fills in.
const rnd = n => Math.floor(Math.random()*n), pick = a => a[rnd(a.length)];
const shuffle = a => { for (let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];} return a; };
const nop = async () => {};
let V = {roll:nop, offer:async()=>false, hit:nop, miss:nop, block:nop, heal:nop, status:nop, foeMove:nop, heroMove:nop, die:nop, sync:()=>{}, foeCue:nop};
let G = null; // the run; G.B is the current fight

const val = (c,f) => { const v=CARDS[c.id][f]; return Array.isArray(v) ? v[c.up?1:0] : v||0; };
const has = id => G.items.includes(id);
const MAXRAGE = 8;
const XP = [0,20,48,84,130,190,260,340,430,530,640,760,890,1030,1180,1340];
const hall = () => HALLS[(G?.act||0)%HALLS.length], loop = () => Math.floor((G.act||0)/HALLS.length);
const omen = () => OMENS[G.omen]||{}, bossId = () => G.boss;
const perk = l => PERKS[l]||PERK_MORE, base = () => ({act:0,rage0:0,crit0:0,stam:0,v:4});

function newRun(){
  G = {...base(),hp:60,max:60,gold:30,xp:0,lvl:1,might:0,aim:0,fate:0,items:[],row:-1,col:0,kills:0,crits:0,seen:[],uid:0,
    deck:START_DECK.map(id=>({id,up:0})), scene:{k:'boon',ids:shuffle(Object.keys(BOONS)).slice(0,3)}, B:null};
  rollHall(pick(HALLS[0].bosses));
  G.deck.forEach(c=>c.u=++G.uid);
  return G;
}
// Draw a path: two or three spots a row, each leading to neighbours above, with at least one of everything worth finding.
function rollMap(){
  for(;;){
    const M=ROWS.map(pool=>Array.from({length:pool.length===1&&pool[0]!=='fight:easy'?1:2+rnd(2)},()=>{const [k,p]=pick(pool).split(':');return p?{k,p,to:[]}:{k,to:[]};}));
    const n=k=>M.flat().filter(x=>x.k===k).length;
    if(!n('chest')||!n('shop')||!n('elite')||n('event')<1||n('camp')>2||M.some(r=>r.length>1&&r[0].k!=='fight'&&r.every(x=>x.k===r[0].k)))continue;
    M.forEach((r,i)=>{ const up=M[i+1]; if(!up)return; const near=(a,A,B)=>A===1?rnd(B):Math.round(a*(B-1)/(A-1));
      r.forEach((x,c)=>{ if(r.length===1)x.to=up.map((_,j)=>j); else{ const t=near(c,r.length,up.length); x.to=[t]; const o=t+(Math.random()<.5?1:-1); if(up[o]&&Math.random()<.55)x.to.push(o); } });
      up.forEach((_,j)=>{ if(!r.some(x=>x.to.includes(j)))r[near(j,up.length,r.length)].to.push(j); }); });
    return M;
  }
}
function rollHall(boss){ G.boss=boss; G.map=rollMap(); G.packs=G.map.map(r=>r.map(n=>n.p==='boss'?[boss]:n.p?pick(hall().packs[n.p]):null)); G.omen=pick(Object.keys(OMENS).filter(o=>o!==G.omen)); }
function nextHall(){ const b=G.next; G.act++; G.row=-1; G.col=0; G.path=[]; G.seen=[]; rollHall(b||pick(hall().bosses)); G.next=null; }
// Pay out a gift or an event. Returns what you got, as [icon, words, item].
function payout(r){
  const got=[]; if(r.gold){G.gold+=r.gold;got.push(['coin','+'+r.gold+' gold']);}
  if(r.max){G.max+=r.max;if(r.max>0)G.hp+=r.max;G.hp=Math.min(G.hp,G.max);got.push(['heart',(r.max>0?'+':'')+r.max+' max health']);}
  if(r.hp){const b=G.hp;G.hp=Math.max(1,Math.min(G.max,G.hp+r.hp));got.push(['heart',(G.hp-b>=0?'+':'')+(G.hp-b)+' health']);}
  for(const id of r.drop||[]){const i=G.deck.findIndex(c=>c.id===id&&!c.up),k=i<0?G.deck.findIndex(c=>c.id===id):i;if(k>=0&&G.deck.length>6){G.deck.splice(k,1);got.push(['down','Lost '+CARDS[id].n]);}}
  if(r.card)for(const c of rollCards(r.card)){addCard(c);got.push(['star','New card: '+CARDS[c.id].n+(c.up?'+':'')]);}
  for(let i=0;i<(r.up||0);i++){const c=pick(G.deck.filter(c=>!c.up));if(c){c.up=1;got.push(['up',CARDS[c.id].n+' is stronger']);}}
  for(const it of [r.give&&!has(r.give)?r.give:null,r.item?rollItem():null])if(it){gainItem(it);got.push(['item',ITEMS[it].n+': '+ITEMS[it].t,it]);}
  return got;
}
function gainItem(id){ G.items.push(id); const h={pelt:12,gheart:40}[id]; if(h){G.max+=h;G.hp+=h;} }
function gainLevel(){ const p=perk(++G.lvl); G[p.k]+=p.v||1; G.max+=5; heal(5); }
function rollItem(rare){ const p=Object.keys(ITEMS).filter(i=>!has(i)&&!ITEMS[i].leg&&(rare||!ITEMS[i].rare)); return p.length?pick(p):null; }
function rollCards(n){ return shuffle(Object.keys(CARDS).filter(i=>CARDS[i].r)).slice(0,n).map(id=>({id,up:Math.random()<.12?1:0})); }
function addCard(c){ G.deck.push({id:c.id,up:c.up,u:++G.uid}); }
function heal(n){ const b=G.hp; G.hp=Math.max(0,Math.min(G.max,G.hp+n)); return G.hp-b; }
function gainStat(s){ if(s==='vigor'){G.max+=10;heal(10);} else G[s]++; }

function startFight(ids){
  const marked=G.row>0&&Math.random()<.5?rnd(ids.length):-1;
  const B = G.B = {foes:ids.map((id,i)=>{const f=FOES[id],tr=!f.boss&&i===marked?pick(Object.keys(TRAITS)):'',hp=Math.round((f.hp[0]+rnd(f.hp[1]-f.hp[0]+1))*hall().hp[G.row]*hall().again[0]**loop()*(omen().hp||1)*(tr==='tough'?1.3:1));
      return {id,i,hp,max:hp,trait:tr,block:tr==='armed'?10:0,str:tr==='savage'?2:0,weak:0,expose:0,stun:0,tough:0,mi:f.boss?0:rnd(f.m.length)};}),
    draw:shuffle(G.deck.map(c=>({...c}))),disc:[],hand:[],st:0,round:0,block:0,rage:G.rage0+(has('totem')?2:0),chill:0,first:0,weak:0,adv:0,
    crit:20-(omen().crit||0)-G.crit0-(has('eagle')?1:0),luck:2+G.fate+(has('bone')?1:0),helm:has('helm')?1:0,target:0,xp:0};
  // two of the same monster should not move in step
  B.foes.forEach((f,i)=>{ if(i&&!FOES[f.id].boss) f.mi=(B.foes[0].mi+i)%FOES[f.id].m.length; });
  nextRound();
}
const alive = () => G.B.foes.filter(f=>f.hp>0);
const target = i => { const f=G.B.foes[i]; return f&&f.hp>0 ? f : alive()[0]; };
const move = f => { const F=FOES[f.id]; return F.m[f.mi%F.m.length]; };
const foeDmg = f => { const m=move(f); return Math.max(1,Math.round((m.d*hall().dmg[G.row]*hall().again[1]**loop()*(omen().dmg||1)+f.str)*(f.weak?.7:1)*(has('winter')?.75:1))); };
const needs = (f,bonus=0) => Math.max(2,Math.min(20,FOES[f.id].need+(f.trait==='quick'?1:0)-G.aim-bonus));
const stamina = () => 3+G.stam+(has('belt')?1:0)+(has('dheart')?2:0);
const canPlay = c => CARDS[c.id].c<=G.B.st;
const power = () => G.might+(has('stone')?1:0)+(has('fireaxe')?4:0)+(omen().mine||0), atkPlus = () => power()+G.B.rage;

const HAND = 5;
function nextRound(){
  const B=G.B; B.round++; B.block=(has('gaunt')?3:0)+(has('scales')?8:0); B.st=Math.max(1,stamina()-B.chill); B.chill=0; B.first=has('breaker')?1:0;
  while(B.hand.length<HAND){ if(!B.draw.length){ if(!B.disc.length)break; B.draw=shuffle(B.disc); B.disc=[]; } B.hand.push(B.draw.pop()); }
}
// Health lost if every monster hits, with the Block you have now plus any you are about to gain.
function forecast(more=0){
  let b=G.B.block+more,l=0;
  for(const f of alive())if(move(f).a==='atk'&&!f.stun)for(let i=0;i<(move(f).x||1);i++){const d=foeDmg(f),u=Math.min(b,d);b-=u;l+=d-u;}
  return l;
}

// What a list of picked cards adds up to: the most damage it can do, the Block it gives and what it costs.
function tally(us){
  const B=G.B; let r=B.rage,dmg=0,blk=0,cost=0,n=0,open=target(B.target)?.expose;
  for(const u of us){ const c=B.hand.find(c=>c.u===u); if(!c)continue; const C=CARDS[c.id],v=k=>val(c,k); cost+=C.c; blk+=v('blk'); r=Math.min(MAXRAGE,r+v('rage'));
    if(v('d')){ n++; dmg+=Math.round((v('d')+v('spend')*r+power()+r)*(B.weak?.75:1)*(open?1.5:1))*(C.all?alive().length:C.x||1); if(v('spend'))r=0; if(v('expose'))open=1; } }
  return {dmg,blk,cost,n};
}
async function strike(f,base,o={}){
  const B=G.B, bonus=o.hit||0, critAt=Math.min(B.crit,o.critAt||20), need=needs(f,bonus);
  const throwDie = async (again)=>{ let a=rnd(20)+1,b=0; if(B.adv&&!again){b=rnd(20)+1;} const nat=Math.max(a,b);
    const res = nat>=critAt?'crit':nat>=need&&nat>1?'hit':'miss'; await V.roll({who:'hero',f,nat,other:b?Math.min(a,b):0,need,res,again}); return res; };
  let res=await throwDie(); if(B.adv)B.adv--;
  if(B.first){ B.first=0; if(res!=='crit'){ res='crit'; await V.status('hero','World Breaker!'); } }
  if(res==='miss'&&B.helm){ B.helm=0; res='crit'; await V.status('hero','Horned Helm!'); }
  else if(res==='miss'&&B.luck>0&&!o.free&&await V.offer('Missed!',base+atkPlus())){ B.luck--; V.sync(); res=await throwDie(true); }
  if(res==='miss'){ B.rage=Math.min(MAXRAGE,B.rage+1); await V.miss(f,'+1 Rage'); V.sync(); return false; }
  let d=base+atkPlus(); if(B.weak)d*=.75; if(f.expose)d*=1.5; if(res==='crit'){d*=2;G.crits++;}
  d=Math.max(1,Math.round(d));
  await hurtFoe(f,d,res==='crit');
  if(res==='crit'&&has('tooth')){ const h=heal(5); if(h)await V.heal(h); }
  return res;
}
async function hurtFoe(f,d,crit){
  const b=Math.min(f.block,d); f.block-=b; const real=Math.min(f.hp,d-b); f.hp-=real; V.sync();
  await V.hit(f,d-b,crit,b); V.sync();
  if(f.hp<=0&&!f.dead){ f.dead=1; G.kills++; await V.die(f); }
}
async function doCard(c){
  const C=CARDS[c.id],B=G.B,v=k=>val(c,k);
  await V.heroMove(C,C.k);
  if(v('blk')){B.block+=v('blk');await V.block('hero',v('blk'));}
  if(v('hurt')){G.hp=Math.max(1,G.hp-v('hurt'));await V.status('hero','-'+v('hurt')+' health');}
  if(v('rage')){B.rage=Math.min(MAXRAGE,B.rage+v('rage'));await V.status('hero','+'+v('rage')+' Rage');}
  if(v('critUp')){B.crit-=v('critUp');await V.status('hero','Crits on '+B.crit+'+');}
  if(v('adv')){B.adv+=v('adv');await V.status('hero','Best of 2 dice');}
  if(v('luck')){B.luck+=v('luck');await V.status('hero','+'+v('luck')+' reroll');}
  if(v('selfHeal'))await V.heal(heal(v('selfHeal')));
  if(v('weak'))for(const f of alive()){f.weak=Math.max(f.weak,v('weak'));await V.status(f,'Weak');}
  V.sync();
  if(v('d')){
    const base=v('d')+(v('spend')?v('spend')*B.rage:0);
    const ts=C.all?alive():null;
    for(let i=0;i<(ts?ts.length:(C.x||1));i++){
      const f=ts?ts[i]:target(B.target); if(!f||f.hp<=0)break;
      const r=await strike(f,base,{hit:v('hit'),critAt:C.critAt});
      if(r&&v('heal')){await V.heal(heal(v('heal')));}
      if(r&&f.hp>0){ if(v('expose')){f.expose=Math.max(f.expose,v('expose'));await V.status(f,'Exposed');}
        if(v('stun')){ if(f.tough)await V.status(f,'Resists stun'); else {f.stun=1;f.tough=3;await V.status(f,'Stunned!');} } }
      V.sync();
    }
    if(v('spend')){B.rage=0;V.sync();}
  }
}
async function foeAct(f){
  const B=G.B,m=move(f); f.block=0;
  if(f.stun){f.stun=0;await V.status(f,'Stunned');V.sync();return;}
  await V.foeCue(f,m);
  if(m.a==='atk'){
    for(let i=0;i<(m.x||1)&&G.hp>0&&f.hp>0;i++){
      const nat=rnd(20)+1; const res=()=>nat===20?'crit':nat>=4?'hit':'miss';
      await V.foeMove(f,m); await V.roll({who:'foe',f,nat,need:4,res:res()});
      if(res()==='miss'){await V.miss('hero','Dodged');continue;}
      let d=Math.round(foeDmg(f)*(nat===20?1.5:1)); const b=Math.min(B.block,d); B.block-=b; const l=d-b; G.hp=Math.max(0,G.hp-l);
      if(l&&B.rage<MAXRAGE)B.rage++;
      await V.hit('hero',l,nat===20,b); V.sync();
      if(l&&m.calm){B.rage=Math.floor(B.rage/2);await V.status('hero','Rage halved');}
      if(has('thorn')&&G.hp>0)await hurtFoe(f,3,false);
    }
  } else if(m.a==='def'){ for(const o of alive()){o.block+=m.d;await V.block(o,m.d);} }
  else if(m.a==='charge'){ f.block+=m.d; await V.block(f,m.d); }
  else if(m.a==='buff'){ f.str+=m.d; await V.status(f,'+'+m.d+' damage'); }
  else if(m.a==='chill'){ B.chill=m.d; await V.status('hero','-1 Stamina'); }
  else if(m.a==='hex'){ B.weak=Math.max(B.weak,m.d+1); await V.status('hero','Hexed'); }
  V.sync();
}
const over = () => G.hp<=0?'lose':alive().length?null:'win';
// Play one card now. Returns 'win', 'lose' or null.
async function playCard(u){
  const B=G.B,i=B.hand.findIndex(c=>c.u===u); if(i<0||!canPlay(B.hand[i]))return null;
  const c=B.hand.splice(i,1)[0]; B.st-=CARDS[c.id].c; if(!CARDS[c.id].once)B.disc.push(c);
  await doCard(c); return over();
}
// The free axe swing, then every monster acts, then a new hand.
async function endTurn(){
  const B=G.B; let e;
  await V.heroMove({n:'Free axe swing',k:'atk',free:1},'atk'); for(const f of has('fireaxe')?alive():[target(B.target)])await strike(f,4,{free:1}); if(e=over())return e;
  for(const f of B.foes){ if(f.hp<=0)continue; await foeAct(f); if(e=over())return e; }
  B.disc.push(...B.hand); B.hand=[];
  for(const f of alive()){ if(f.weak)f.weak--; if(f.expose)f.expose--; if(f.tough)f.tough--; f.mi++;
    if(FOES[f.id].boss&&f.hp<f.max/2&&!f.mad){f.mad=1;f.str+=2;await V.status(f,'Enraged!');} }
  if(B.weak)B.weak--;
  B.target=target(B.target).i;
  nextRound(); return null;
}
const stats3 = () => shuffle(Object.keys(STATS)).slice(0,3);
function rewards(kind){
  const elite=kind==='elite',k=1+.5*(G.act||0),gold=Math.round((elite?45+rnd(15):18+rnd(12))*(omen().gold||1)),xp=Math.round((elite?36:G.row===0?20:26)*k*(omen().xp||1));
  G.gold+=gold; const ups=gainXp(xp); if(has('gheart'))heal(10);
  const item=elite?rollItem(true):null; if(item)gainItem(item);
  return {k:'reward',gold,xp,ups,item,cards:rollCards(3),stats:stats3()};
}
function gainXp(n){ G.xp+=n; let ups=0; while(XP[G.lvl]&&G.xp>=XP[G.lvl]){gainLevel();ups++;} return ups; }
// A boss pays far more than anything else: full health, a big purse, at least one level, and a legend you choose.
function hoard(){
  const boss=bossId(),gold=150; G.next=pick(HALLS[(G.act+1)%HALLS.length].bosses); G.gold+=gold; G.max+=15;
  const ups=gainXp(Math.max(60,(XP[G.lvl]||G.xp)-G.xp)); G.hp=G.max;
  const all=Object.keys(ITEMS).filter(i=>ITEMS[i].leg&&!has(i)),mine=shuffle(all.filter(i=>ITEMS[i].leg===(G.act%2?'giant':'dragon')));
  return {k:'hoard',boss,gold,ups,legs:[...mine,...shuffle(all.filter(i=>!mine.includes(i)))].slice(0,G.act?3:2).concat(shuffle(all.filter(i=>!mine.includes(i))).slice(0,G.act?0:1)).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3)};
}
function describe(c){
  const C=CARDS[c.id],v=k=>val(c,k),s=[];
  if(v('blk'))s.push(`Gain ${v('blk')} Block.`);
  if(v('hurt'))s.push(`Lose ${v('hurt')} health.`);
  if(v('d'))s.push(`Deal ${v('d')} damage${C.x?` ${C.x} times`:''}${C.all?' to every monster':''}.`);
  if(v('spend'))s.push(`Uses up your Rage for ${v('spend')} more damage each.`);
  if(v('hit'))s.push(v('hit')>0?`+${v('hit')} to the roll.`:`Wild: ${v('hit')} to the roll.`);
  if(C.critAt)s.push(`Crits on ${C.critAt} or higher.`);
  if(v('heal'))s.push(`On a hit, heal ${v('heal')}.`);
  if(v('stun'))s.push('On a hit, stun: it loses its next action.');
  if(v('expose'))s.push(`On a hit, it takes 50% more damage for ${v('expose')} rounds.`);
  if(v('weak'))s.push(`Monsters deal 30% less for ${v('weak')} rounds.`);
  if(v('rage'))s.push(`Gain ${v('rage')} Rage.`);
  if(v('critUp'))s.push(`Crits land on ${v('critUp')} more numbers this fight.`);
  if(v('adv'))s.push(`Your next ${v('adv')>1?v('adv')+' attacks roll':'attack rolls'} two dice and keep${v('adv')>1?'':'s'} the best.`);
  if(v('selfHeal'))s.push(`Heal ${v('selfHeal')}.`);
  if(v('luck'))s.push(`+${v('luck')} reroll${v('luck')>1?'s':''}.`);
  if(C.once)s.push('Once per fight.');
  return s.join(' ');
}
