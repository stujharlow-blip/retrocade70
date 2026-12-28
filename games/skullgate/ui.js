// Screens and fight animation. Rules are in engine.js, numbers in data.js.
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], app=$('#app');
// ?dragon opens a preview of the realistic dragon fight, with its own save so that a run in progress is left alone.
const DEMO=/[?&]dragon\b/.test(location.search);
const KEY=DEMO?'skullgate-preview':'skullgate2', OLD='skullgate1', MET=DEMO?'skullgate-preview-record':'skullgate-record';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let rec=Object.assign({runs:0,wins:0,best:0,fast:false,taught2:false,music:true,fx:true},store.get(MET));
let busy=false,taps=[],saved=null,peek=null;
// The game is laid out for a screen of at least 370 x 496 and scaled down as a whole on anything smaller, such as a zoomed-in page.
let Z=1;
const rect=e=>{const r=e.getBoundingClientRect();return Z===1?r:new DOMRect(r.x/Z,r.y/Z,r.width/Z,r.height/Z);};
function scale(){ const f=parseFloat(app.style.getPropertyValue('--foot'))||0,z=Math.min(1,document.body.clientWidth/370,(document.body.clientHeight-f)/496); if(Math.abs(z-Z)>.002){Z=z;app.style.setProperty('--z',z);} }
addEventListener('resize',scale);
// Words never leave their card: if a phone draws them larger than planned, shrink them to the space there is.
function fit(root=app){ for(const e of $$('.card .nm,.card .tx',root)){ const w=e.clientWidth-(e.closest(".h")?0:2),h=e.clientHeight-1,kids=e.matches('.nm')?[e]:[...e.children],R=document.createRange(); if(!w)continue;
  for(const k of kids){k.style.fontSize='';R.selectNodeContents(k);const t=R.getBoundingClientRect().width/Z;if(t>w)k.style.fontSize=parseFloat(getComputedStyle(k).fontSize)*w/t+'px';}
  const t=kids.reduce((s,k)=>{R.selectNodeContents(k);return s+R.getBoundingClientRect().height/Z*.84;},0);if(t>h)for(const k of kids)k.style.fontSize=parseFloat(getComputedStyle(k).fontSize)*h/t+'px'; } }
// If the phone draws text bigger than asked (a text size setting, a viewer app), measure by how much and ask for less, so every screen keeps its layout.
function textSize(){ const e=document.createElement('span'),x=document.createElement('canvas').getContext('2d');e.className='probe';e.textContent='Skullgate MMMM';app.append(e);x.font='400 100px "Lilita One",Impact,"Arial Narrow",sans-serif';
  const k=e.getBoundingClientRect().width/Z/x.measureText(e.textContent).width;e.remove();document.documentElement.style.setProperty('--t',k>1.02&&k<4?(1/k).toFixed(3):1);fit(); }
document.fonts?.ready.then(textSize);addEventListener('resize',textSize);
const save=()=>{saved=G&&JSON.stringify(G);store.set(KEY,G)}, keep=()=>store.set(MET,rec);
const spd=()=>rec.fast?1.8:1, wait=ms=>new Promise(r=>setTimeout(r,ms/spd()));
window.claude?.hot?.snapshot(()=>({run:saved}));
const snd=(...a)=>SND.play(...a), pic=n=>`img/${n}.webp`;
const por=n=>`<img class="por" src="${pic('p_'+n)}" alt="" draggable="false">`;

/* cards */
const nm=c=>CARDS[c.id].n+(c.up?'+':'');
function brief(c){ // [big line, small line]
  const C=CARDS[c.id],v=k=>val(c,k),B=G.B&&G.scene.k==='fight'?G.B:null; let d=v('d');
  if(d){ d+=B?atkPlus():power(); if(v('spend'))d+=v('spend')*(B?.rage||0);
    const extra=C.all?'to all foes':C.x?`hits ${C.x} times`:v('stun')?'and stuns':v('expose')?'foe takes +50%':v('blk')?`and ${v('blk')} block`:v('heal')?`and heal ${v('heal')}`:v('hurt')?`costs ${v('hurt')} HP`:C.critAt?'crits on 15+':v('spend')?'uses Rage':v('hit')<0?'risky':v('hit')?'sure aim':'';
    return [`${d} damage`,extra]; }
  if(v('weak'))return ['Weaken all',`${v('blk')} block`]; if(C.k==='def')return [`${v('blk')} block`,v('rage')?`and ${v('rage')} Rage`:'']; if(v('critUp'))return ['More crits',`and ${v('rage')} Rage`];
  if(v('selfHeal'))return [`Heal ${v('selfHeal')}`,`and ${v('luck')} reroll`]; if(v('adv'))return ['Lucky roll','roll 2 dice']; return [`+${v('rage')} Rage`,`and ${v('blk')} block`];
}
const card=(c,a='',i='',cls='')=>{const C=CARDS[c.id],[x,y]=brief(c);return `<button class="card ${C.k} ${c.up?'up':''} ${cls}" data-a="${a}" data-i="${i}" data-c="${c.id}" data-up="${c.up||0}" aria-label="${nm(c)}. Costs ${C.c}. ${describe(c)}"><span class="art" style="background-image:url(${pic('c_'+c.id)})"></span><span class="gem">${C.c}</span><span class="nm">${nm(c)}</span><span class="tx"><b>${x}</b>${y?`<i>${y}</i>`:''}</span></button>`;};
// The five cards in your hand are narrow, so they show a symbol and a number.
function face(c){ const C=CARDS[c.id],v=k=>val(c,k),B=G.B; let d=v('d');
  if(d){ d+=atkPlus()+v('spend')*B.rage; return [icon('sword')+d+(C.x?'×'+C.x:''),C.all?'hits all':v('stun')?'stuns':v('expose')?'next hits +50%':v('blk')?`+${v('blk')} block`:v('heal')?`heals ${v('heal')}`:v('hurt')?`-${v('hurt')} health`:C.critAt?'crits on 15+':v('spend')?'uses Rage':v('hit')<0?'risky':v('hit')?'sure aim':'damage']; }
  if(v('weak'))return ['<em class="nw">Weaken</em>',`${v('blk')} block`]; if(C.k==='def')return [icon('shield')+v('blk'),v('rage')?`+${v('rage')} Rage`:'block']; if(v('critUp'))return [icon('star')+'up',`+${v('rage')} Rage`];
  if(v('selfHeal'))return [icon('heart')+v('selfHeal'),'+1 reroll']; if(v('adv'))return [icon('die')+'×2','best roll']; return [icon('flame')+'+'+v('rage'),`${v('blk')} block`]; }
const hcard=c=>{const C=CARDS[c.id],[x,y]=face(c),k=taps.indexOf(c.u);return `<button class="card h ${C.k} ${c.up?'up':''} ${k>=0?'pick':canPick(c)?'':'no'}" data-a="play" data-i="${c.u}" data-c="${c.id}" data-up="${c.up||0}" aria-pressed="${k>=0}" aria-label="${nm(c)}. Costs ${C.c}. ${describe(c)}"><span class="art" style="background-image:url(${pic('c_'+c.id)})"></span><span class="gem">${C.c}</span>${k>=0?`<span class="ord">${k+1}</span>`:''}<span class="nm">${CARDS[c.id].n}</span><span class="tx"><b>${x}</b><i>${y}</i></span></button>`;};
function openPeek(el){ closePeek(); const c={id:el.dataset.c,up:+el.dataset.up}; peek=document.createElement('div'); peek.className='peek'; peek.innerHTML=card(c)+`<p>${describe(c)}</p>`; app.append(peek); fit(peek); snd('uncard',.6); }
function closePeek(){ if(peek){peek.remove();peek=null;} }

/* shared pieces */
const topbar=()=>{const a=XP[G.lvl-1],b=XP[G.lvl]||a+1;return `<div class="top"><button class="me" data-a="hero" aria-label="Your hero, items and deck">${por('hero')}<em>${G.lvl}</em></button><div class="vit"><div class="bar hp"><i style="width:${G.hp/G.max*100}%"></i><b>${G.hp} / ${G.max}</b></div><div class="bar xp"><i style="width:${Math.min(100,(G.xp-a)/(b-a)*100)}%"></i></div></div><span class="pill">${icon('coin')}${G.gold}</span><span class="sp"></span><button class="rb" data-a="menu" aria-label="Menu">${icon('menu')}</button></div>`;};
const stat=(ic,v,t)=>`<div class="stat">${icon(ic)}<b>${v}</b><span>${t}</span></div>`;
const itIc=id=>ITEMS[id].leg?`<img class="medal leg" src="${pic('l_'+id)}" alt="" draggable="false">`:`<i class="medal ${ITEMS[id].rare?'rare':''}">${icon({pelt:'heart',stone:'sword',bone:'die',helm:'skull',tooth:'heart',totem:'flame',gaunt:'fist',eagle:'eye',thorn:'star',belt:'bolt'}[id])}</i>`;
const item=(id,a='',i='',tail='')=>`<${a?'button':'div'} class="row" data-a="${a}" data-i="${i}">${itIc(id)}<span><b>${ITEMS[id].n}</b><small>${ITEMS[id].t}</small></span>${tail}</${a?'button':'div'}>`;
const opt=(im,n,t,a,i,tail='',dis='')=>`<button class="row" data-a="${a}" data-i="${i}" ${dis}>${im}<span><b>${n}</b><small>${t}</small></span>${tail}</button>`;
const thumb=n=>`<img src="${pic(n)}" alt="" draggable="false">`;

/* fight */
const INT={atk:'sword',def:'shield',buff:'up',hex:'hex',charge:'flame',chill:'snow'};
const plan=f=>{const m=move(f);return f.stun?'Stunned':m.a==='atk'?`${foeDmg(f)}${m.x?' × '+m.x:''}`:m.a==='def'?'Guards':m.a==='buff'?'Rages':m.a==='hex'?'Hexes':m.a==='chill'?'Chills':m.l;};
const explain=f=>{const m=move(f),F=FOES[f.id];return `<b>${f.trait?TRAITS[f.trait].n+' ':''}${F.n}</b> ${f.trait?TRAITS[f.trait].t+' and ':''}${f.stun?'is stunned and will lose its turn.':m.a==='atk'?`will use ${m.n} for ${plan(f)} damage.`:m.a==='def'?`will raise ${m.d} Block for every monster.`:m.a==='buff'?`will add ${m.d} to its damage.`:m.a==='hex'?'will hex you, so your attacks do 25% less.':m.a==='chill'?'will chill you, so you get 1 less stamina next round.':`${m.l.toLowerCase()}. A huge hit comes next turn. Save your Block!`} Roll ${needs(f)}+ to hit it.`;};
function showFight(){
  const B=G.B,n=B.foes.length,big=n===1; closePeek();
  pos=0;taps=[];app.innerHTML=DEFS+`<div class="fight ${rec.fast?'fast':''}"><div class="cam"><img class="bg" src="${pic(hall().bg)}" alt="" draggable="false"><div class="stage n${n} ${FOES[B.foes[0].id].boss?'boss':''}">
    <div class="unit hero" id="hero" style="--ar:${AR.hero}"><div class="shade"></div><div class="body"><img class="a" src="${pic('hero')}" alt="Your barbarian" draggable="false"><img class="b" src="${pic('swing')}" alt="" draggable="false"><img class="c" src="${pic('strike')}" alt="" draggable="false"></div></div>
    ${B.foes.map((f,k)=>`<div class="unit foe k${k} ${f.id}" id="f${f.i}" data-a="aim" data-i="${f.i}" style="--ar:${AR[FOES[f.id].art]};${f.hp<=0?'visibility:hidden':''}"><div class="shade"></div><div class="aimr"></div><div class="body"><img class="a" src="${pic(FOES[f.id].art)}" alt="${FOES[f.id].n}" draggable="false"></div></div>`).join('')}
   </div></div><canvas class="fx"></canvas><div class="vig"></div>
   <div class="hud ${n===3?"n3h":""}"><div class="tags hero-t" id="t-hero"></div>${B.foes.map(f=>`<div class="plate" id="p${f.i}" data-a="aim" data-i="${f.i}" style="${f.hp<=0?'visibility:hidden':''}"><div class="intent"></div><div class="low"><div class="bar foehp"><i></i><b></b><u></u></div><div class="tags"></div></div></div>`).join('')}<div class="plate mine" id="p-hero"><div class="low"><div class="bar foehp mine"><i></i><b></b><u></u></div><div class="tags"></div></div></div></div>
   <div id="die"><div class="dw">${icon('die','')}<b></b></div><span></span></div><div class="ban"></div>
   ${topbar()}
   <div class="tray"><div class="say" aria-live="polite"></div><div class="acts"><div class="sta" aria-label="Stamina"></div><button class="end go" data-a="go"></button><button class="end" data-a="end"></button></div><div class="hand"></div></div></div>`;
  FX.mount($('.fx'),hall().ember,aura); place(); sync(); hand(true); SND.music(FOES[B.foes[0].id].boss?'boss':'battle');
  say(B.round===1?(FOES[B.foes[0].id].boss?FOES[B.foes[0].id].tip:'Pick your moves, then Attack!'):'');
}
// Bars and plans sit on the head and feet of each figure, wherever the screen size puts them.
function place(){ const F=$('.fight'); if(!F)return; const o=rect(F),n=G.B.foes.length,W=o.width,top=$('.top').offsetHeight+36;
  const put=(u,p,w)=>{if(!u||!p)return;const r=rect(u),y=Math.max(top,r.top-o.top);p.style.width=w+'px';p.style.left=Math.max(w/2+5,Math.min(W-w/2-5,r.left-o.left+r.width/2))+'px';p.style.top=y+'px';p.style.height=r.bottom-o.top-y+'px';};
  put($('#hero'),$('#p-hero'),W*[.44,.36,.3][n-1]); G.B.foes.forEach(f=>put($('#f'+f.i),$('#p'+f.i),W*[.46,.29,.215][n-1])); }
addEventListener('resize',()=>{if($('.fight')){place();FX.mount($('.fx'),hall().ember,aura);}});
const say=t=>{const e=$('.say');if(e)e.innerHTML=t||'';};
const tg=(i,t,c,l)=>`<span class="tag ${c}" title="${l}">${icon(i)}${t}</span>`;
function sync(){
  const B=G.B;if(!$('#hero')||!B)return;
  const bar=(p,h,m,k)=>{$('.foehp i',p).style.width=Math.max(0,h/m*100)+'%';$('.foehp b',p).textContent=h;const e=$('.foehp',p);e.classList.toggle('guard',k>0);$('u',e).innerHTML=k>0?icon('shield')+k:'';};
  bar($('#p-hero'),G.hp,G.max,B.block);$('.top .hp i').style.width=G.hp/G.max*100+'%';$('.top .hp b').textContent=`${G.hp} / ${G.max}`;
  $('#p-hero .tags').innerHTML=(B.rage?tg('flame',B.rage,'rag','Rage'):'')+(B.weak?tg('hex','','bad','Hexed'):'')+(B.adv?tg('die','×2','','Two dice'):'')+(B.chill?tg('snow','-1','ice','Chilled'):'');
  B.foes.forEach(f=>{const p=$('#p'+f.i),m=move(f);bar(p,f.hp,f.max,f.block);const t=$('.intent',p);t.innerHTML=icon(f.stun?'star':INT[m.a])+plan(f);t.className='intent '+(f.stun?'':m.a==='atk'?(foeDmg(f)*(m.x||1)>=18?'atk hot':'atk'):m.a);
    $('.tags',p).innerHTML=tg('die',needs(f)+'+','','Roll needed')+(f.trait?tg(TRAITS[f.trait].i,'','trt',TRAITS[f.trait].n):'')+(f.expose?tg('crack','','rag','Exposed'):'')+(f.weak?tg('down','','bad','Weak'):'');
    $('#f'+f.i).classList.toggle('aim',B.target===f.i&&f.hp>0&&alive().length>1);});
  stam();
}
const left=()=>G.B.st-tally(taps).cost, canPick=c=>CARDS[c.id].c<=left();
function stam(){const B=G.B,m=stamina(),l=left(),t=tally(taps),e=$('.end:not(.go)'),g=$('.end.go');if(!e)return;
  $('.sta').innerHTML=m>4?`${icon('bolt')}<b>${l}<small>/${m}</small></b>`:Array.from({length:m},(_,i)=>`<span class="${i<l?'on':i<B.st?'spent':''}">${icon('bolt')}</span>`).join('');
  const f=forecast(t.blk);e.innerHTML=`End turn<small>${f?`lose ${f}`:'safe'}</small>`;e.classList.toggle('risk',f>0);e.classList.toggle('glow',!busy&&!taps.length&&!B.hand.some(canPick));
  g.innerHTML=taps.length?`${t.n?'Attack!':'Do it!'}<small>${[t.dmg?icon('sword')+t.dmg:'',t.blk?icon('shield')+t.blk:''].join(' ')||'get ready'}</small>`:'Attack<small>pick cards</small>';g.classList.toggle('glow',taps.length>0);g.disabled=!taps.length||busy;}
function hand(deal){const h=$('.hand');if(!h)return;h.innerHTML=G.B.hand.map(hcard).join('');fit(h);if(deal&&!calm)$$('.card',h).forEach((e,i)=>e.animate([{transform:'translateY(120%) rotate(8deg)',opacity:0},{transform:'translateY(-4%)',opacity:1,offset:.75},{transform:'none'}],{duration:300,delay:i*45,easing:'ease-out',fill:'backwards'}));if(deal)snd('card',.7);}
// Picking is free and instant: tap to line a card up, tap again to put it back.
function tapCard(u){ const c=G.B.hand.find(c=>c.u===u); if(!c||busy)return;
  if(taps.includes(u)){taps=taps.filter(x=>x!==u);snd('uncard',.6);}
  else if(canPick(c)){taps=[...taps,u];snd('card');}
  else{say(`Not enough stamina for ${CARDS[c.id].n}.`);snd('tap');return;}
  say('');hand();stam(); }
// Play everything that is lined up as one combo. A single attack gets a close-up.
let turnOver=false,asked=false;
async function combo(){ if(busy||!taps.length)return null; busy=true; asked=false; let r=null; const q=taps.slice(),solo=q.length===1&&CARDS[G.B.hand.find(c=>c.u===q[0]).id].k==='atk'; say(''); $('.tray').classList.add('off'); if(solo)closeUp(true);
  for(const id of q){ const c=G.B.hand.find(c=>c.u===id); if(!c||!canPlay(c))continue; taps=taps.filter(x=>x!==id); flyCard($(`.card[data-i="${id}"]`,$('.hand'))); const p=playCard(id); hand(); stam(); if(r=await p)break; }
  taps=[]; home(); if(solo){await wait(160);closeUp(false);} if(r){finish(r);return r;} busy=false; $('.tray').classList.remove('off'); hand(); sync(); return null; }
function closeUp(on){ const F=$('.fight');if(!F||calm)return;F.classList.toggle('near',on);if(on){const h=at('hero'),f=target(G.B.target),t=at(f),W=F.clientWidth;$('.cam').style.transformOrigin=`${(h[0]+t[0]*2)/3/W*100}% ${t[1]/F.clientHeight*100}%`;} }
async function doEnd(){ if(busy)return; if(taps.length&&await combo())return; busy=turnOver=true; asked=true; taps=[]; $('.tray').classList.add('off'); say('');
  const r=await endTurn(); home(); turnOver=false; if(r)return finish(r); busy=false; save(); $('.tray').classList.remove('off'); say(''); sync(); hand(true); banner('Your turn','you'); }
async function finish(r){ taps=[]; $('.tray')?.classList.add('off');
  if(DEMO){ const win=r==='win'; banner(win?'Dragon slain!':'Defeated',win?'win':'bad'); snd(win?'win':'lose'); SND.duck(); await wait(1900); busy=turnOver=false; G.B=null; go({k:'demo',done:1,win}); return; }
  if(r==='win'){ const kind=G.map[G.row][G.col].k; banner(kind==='boss'?FOES[bossId()].slain:'Victory!','win'); snd('win'); SND.duck(); await wait(1500); busy=turnOver=false; G.B=null; if(kind==='boss'){rec.wins++;best();keep();go(hoard());snd('level');}else go(rewards(kind)); }
  else { snd('lose'); SND.duck(); banner('Defeated','bad'); await wait(1600); busy=turnOver=false; end(false); } }
function flyCard(el){ if(!el||calm)return; const f=rect($('.fight')),r=rect(el),g=el.cloneNode(true);g.classList.add('fly');Object.assign(g.style,{left:r.left-f.left+'px',top:r.top-f.top+'px',width:r.width+'px'});$('.fight').append(g);
  g.animate([{transform:'none',opacity:1},{transform:'translateY(-26px) scale(1.12)',opacity:1,offset:.35},{transform:'translateY(-60px) scale(.9)',opacity:0}],{duration:330/spd(),easing:'ease-out'}).onfinish=()=>g.remove(); }
function banner(t,c){const b=$('.ban');if(!b)return;b.className='ban '+c;b.textContent=t;b.animate([{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)',offset:.2},{opacity:1,transform:'scale(1.02)',offset:.75},{opacity:0,transform:'scale(.96)'}],{duration:c==='you'?850/spd():1700});}

/* animation hooks for the engine */
const anim=(el,k,d,e='ease-out',f='none')=>el?el.animate(k,{duration:d/spd(),easing:e,fill:f}).finished.catch(()=>{}):Promise.resolve();
const U=w=>w==='hero'?$('#hero'):$('#f'+w.i), Bd=w=>$('.body',U(w));
const at=(w,y=.45)=>{const o=rect($('.fight')),r=rect(U(w));return[r.left-o.left+r.width/2,r.top-o.top+r.height*y,r.width];};
// the Dragonfire Axe burns in his hands
const aura=()=>{const a=has('fireaxe')&&U('hero')&&at('hero',.2);if(a)FX.rise(a[0]-a[2]*.3,a[1],'#ff7a1e',3,a[2]*.16);};
let fl=0;
function float(w,t,c=''){if(!U(w))return;const[x,y]=w!=='hero'&&isReal()?REAL.wound(w):at(w,.3),e=document.createElement('div'),k=fl++%3;e.className='fl '+c;e.textContent=t;$('.fight').append(e);const hw=e.offsetWidth/2,W=$('.fight').clientWidth;e.style.left=Math.max(hw+4,Math.min(W-hw-4,x+(k-1)*18))+'px';e.style.top=Math.max(90,y-k*20)+'px';
  e.animate([{transform:'translate(-50%,20px) scale(.3)',opacity:0},{transform:'translate(-50%,-6px) scale(1.25)',opacity:1,offset:.16},{transform:'translate(-50%,-10px) scale(1)',opacity:1,offset:.7},{transform:'translate(-50%,-46px) scale(.95)',opacity:0}],{duration:1150/(rec.fast?1.4:1)}).onfinish=()=>e.remove();}
const shake=(p,z=1)=>calm||anim($('.cam'),[{transform:'none'},{transform:`translate(${p}px,${-p*.6}px) scale(${z})`},{transform:`translate(${-p}px,${p*.5}px) scale(${z})`},{transform:`translate(${p*.6}px,${p*.3}px)`},{transform:`translate(${-p*.3}px,0)`},{transform:'none'}],320);
const flash=w=>anim($('.a',U(w)),[{filter:'brightness(3.2) saturate(.2)'},{filter:'brightness(1)'}],210);
const SKIN={skel:'#e9dfc6',goblin:'#7fae3c',witch:'#b9a5d6',ogre:'#79b5a9',king:'#dd8571',dragon:'#c23a3c',wolf:'#dcecf7',bone:'#bfe2f2',wraith:'#7fd8ee',yeti:'#eaf3fa',knight:'#5f7f9c',giant:'#8fb0c4',warlord:'#dd8571',queen:'#7fd8ee'};
const dist=f=>{const a=at('hero'),b=at(f);return b[0]-a[0]-b[2]*.36-a[2]*.16;};
// The hero runs in, winds up slowly, strikes fast and stays in close until home() is called. pos is how far in he is.
let pos=0,sw=null;
async function swing(f){ const b=Bd('hero'),d=dist(f),H=$('#hero'),near=Math.abs(pos-d)<30,T=near?430:600,hit=near?.56:.62; H.classList.add('front');
  if(!near)snd('swing',.5); const t=(x,y,r)=>({transform:`translate(${x}px,${y}%) rotate(${r}deg)`});
  sw=b.animate(near?[t(pos,0,1),{...t(d-22,0,-7),offset:.34,easing:'cubic-bezier(.7,0,1,1)'},{...t(d+4,0,6),offset:.56},{...t(d+4,0,6),offset:.76},t(d,0,1)]
    :[t(pos,0,0),{...t(pos+(d-pos)*.45,-3,-4),offset:.3},{...t(d-20,0,-9),offset:.48,easing:'cubic-bezier(.7,0,1,1)'},{...t(d+4,0,7),offset:.62},{...t(d+4,0,6),offset:.8},t(d,0,1)],{duration:T/spd()*(($('.near')&&!calm)?1.35:1),easing:'ease-in-out',fill:'forwards'});
  pos=d; H.classList.remove('hitpose'); H.classList.add('windup'); const k=sw.effect?.getTiming?.().duration||0,at_=k*hit; setTimeout(()=>{$('#hero')?.classList.replace('windup','hitpose');snd('swing');},Math.max(0,at_-70)); await new Promise(r=>setTimeout(r,at_)); }
function home(){ const H=$('#hero'); if(!H)return; const b=Bd('hero'),p=pos; pos=0; H.classList.remove('windup','hitpose'); if(!p){H.classList.remove('front');return;} const a=b.animate([{transform:`translate(${p}px,0)`},{transform:'none'}],{duration:320/spd(),easing:'ease-in-out',fill:'forwards'}); a.onfinish=()=>$('#hero')?.classList.remove('front'); }
// a beat of stillness at the moment of contact
function freeze(ms){ if(calm||!sw?.pause)return; const a=sw; a.pause(); setTimeout(()=>{try{a.play();}catch(e){}},ms/spd()); }
Object.assign(V,{sync,
  async heroMove(C,k){ if(!$('#hero'))return; if(k==='atk'){await wait(40);return;} await wait(calm?60:150);
    const[x,y]=at('hero');if(C.rage||C.weak){snd('rage');FX.burst(x,y,'#ff7a3c',22,260);shake(5,1.02);}anim(Bd('hero'),[{transform:`translate(${pos}px,0)`},{transform:`translate(${pos}px,-3%)`,offset:.4},{transform:`translate(${pos}px,0)`}],340);await wait(140); },
  async foeCue(f,m){ say(`${FOES[f.id].n}: ${m.n}`); const p=$('#p'+f.i+' .intent'); anim(p,[{transform:'none'},{transform:'scale(1.35)'},{transform:'none'}],320);
    if(m.a!=='atk'){const[x,y]=at(f);if(m.a==='buff'){snd('growl',1,f.id==='king'?.85:1);FX.ring(x,y,'#ff5a3c',120,14);shake(6);}else if(m.a==='charge'){snd('roar',.8,1.1);FX.rise(x,y,hall().ember,30);}else if(m.a==='hex'||m.a==='chill')snd('hex',1,m.a==='chill'?1.4:1);
      await anim(Bd(f),[{transform:'none'},{transform:'scale(1.12,1.14)',offset:.45},{transform:'none'}],480); if(m.a==='hex'||m.a==='chill'){const[a,b]=at('hero'),q=m.a==='hex'?'#c36bff':'#7fe0ff';FX.bolt(x-20,y,a,b,q);await wait(330);FX.burst(a,b,q,18,200);flash('hero');}}
    else await wait(180); },
  // the hero's die lands with the axe: the swing and the roll are one motion
  async roll(r){ const d=$('#die');if(!d)return;const b=$('b',d),s=$('span',d),me=r.who==='hero';d.getAnimations({subtree:true}).forEach(a=>a.cancel());d.className=r.who;d.style.opacity=1;s.textContent=me?`Need ${r.need}+`:'Monster rolls';snd('dice',me?.6:1);
    let go=true; const spin=(async()=>{while(go&&d.isConnected){b.textContent=rnd(20)+1;await wait(55);}})();
    if(!calm)anim($('.dw',d),[{transform:'translateY(-60px) rotate(-380deg) scale(.6)'},{transform:'none'}],me?340:320,'cubic-bezier(.3,.7,.4,1)');
    if(me)await swing(r.f);else await wait(250); go=false; await spin;
    b.textContent=r.nat;d.className=r.who+' '+r.res;s.textContent=r.res==='crit'?'Critical!':r.res==='miss'?'Miss':'Hit!';if(r.other)s.textContent+=` (other die: ${r.other})`;
    if(!me)await wait(90); d.animate([{opacity:1},{opacity:1,offset:.65},{opacity:0}],{duration:900/spd()}).onfinish=()=>d.style.opacity=0; },
  offer(t,dmg){ const f=$('.fight');if(!f||asked||dmg<8)return Promise.resolve(false);asked=true;const e=document.createElement('div');e.className='offer';snd('miss');
    e.innerHTML=`<h3>You missed!</h3><div class="two"><button class="btn" data-y="1">${icon('die')}Reroll<small>${G.B.luck} left</small></button><button class="btn alt" data-y="">${icon('flame')}Get mad<small>+1 Rage</small></button></div><div class="drain"><i></i></div>`;f.append(e);
    return new Promise(res=>{let done=0;const fin=v=>{if(done)return;done=1;e.remove();res(v);};e.onclick=x=>{const b=x.target.closest('[data-y]');if(b){x.stopPropagation();snd('tap');fin(!!b.dataset.y);}};$('i',e).animate([{transform:'none'},{transform:'scaleX(0)'}],{duration:5000,fill:'forwards'}).onfinish=()=>fin(false);}); },
  async hit(w,d,crit,b){ const me=w==='hero',u=U(w);if(!u)return; if(!me)freeze(crit?150:90); const[x,y,wd]=at(w);
    if(!me&&has('fireaxe'))FX.burst(x,y,'#ff7a1e',22,300);if(!me){FX.slash(x,y,wd*.62,crit?'#ffd23d':'#ff9d4a');}
    if(crit){snd('crit');SND.duck();FX.flash(x,y,'#fff0a0',wd*1.2);FX.ring(x,y,'#ffd83d',wd*1.1,18);FX.burst(x,y,'#ffc53d',44,430);anim($('.vig'),[{background:'#fff6d0',opacity:.75},{background:'#fff6d0',opacity:0}],260);}
    else if(d){snd(me?'hurt':'hit');FX.flash(x,y,'#fff0c0',wd*.6);FX.burst(x,y,me?'#ff5a4a':'#ffb347',18,280);}
    if(b){snd('block');FX.ring(x,y,'#7fd0ff',wd*.8,14);FX.burst(x,y,'#8fd8ff',12,220);float(w,`${b} blocked`,'txt blk');}
    if(d){float(w,crit?`${d}!`:d,(crit?'crit ':'')+(me?'hurt':''));flash(w);if(!me)FX.debris(x,y,SKIN[w.id],crit?14:6);anim(Bd(w),[{transform:'none'},{transform:`translateX(${(me?-1:1)*(FOES[w.id]?.boss?(crit?7:2.5):crit?16:9)}%) rotate(${(me?-1:1)*(FOES[w.id]?.boss?(crit?4:1.5):crit?10:6)}deg)`,offset:.22},{transform:'none'}],340);}
    if(me&&d)anim($('.vig'),[{background:'radial-gradient(transparent 45%,#e0122a)',opacity:.9},{background:'radial-gradient(transparent 45%,#e0122a)',opacity:0}],420);
    if(crit)shake(13,1.05);else if(d>=12)shake(8,1.02);else if(d)shake(4); await wait(crit?420:250); },
  async miss(w,t){ if(w==='hero'){snd('swing');float('hero','Dodged!','txt good');anim(Bd('hero'),[{transform:'none'},{transform:'translateX(-20%) rotate(-6deg)',offset:.4},{transform:'none'}],380);await wait(330);return;}
    snd('miss');anim(Bd(w),[{transform:'none'},{transform:'translateX(20%) rotate(6deg)',offset:.4},{transform:'none'}],380);const[x]=at(w,1),y=at(w,.93)[1];FX.smoke(x-20,y,6);float(w,'Miss','txt');float('hero',t,'txt rage');await wait(260); },
  async foeMove(f,m){ const boss=FOES[f.id].boss,[hx,hy]=at('hero'),[x,y,wd]=at(f);
    if(m.big){snd('fire',1,m.big==='ice'?.7:1);snd('roar',.7);SND.duck();anim(Bd(f),[{transform:'none'},{transform:'translateX(4%) scale(1.05) rotate(3deg)',offset:.18},{transform:'translateX(-9%) scale(1.09) rotate(-3deg)',offset:.35},{transform:'translateX(-9%) scale(1.09)',offset:.8},{transform:'none'}],1250);await wait(230);FX.breath(x-wd*.34,y-wd*.2,hx,hy,m.big==='ice'?['#8fe4ff','#ffffff','#3f9dff']:undefined);shake(9,1.03);await wait(620);return;}
    if(FOES[f.id].cast){snd('hex',.7,1.3);anim(Bd(f),[{transform:'none'},{transform:'translateY(-7%) scale(1.06)',offset:.4},{transform:'none'}],480);await wait(150);FX.bolt(x-wd*.3,y-20,hx,hy,FOES[f.id].cast);await wait(300);return;}
    if(f.id==='goblin')snd('goblin',.55);else if(!boss&&FOES[f.id].art!=='skel')snd('growl',.6);snd('swing');U(f).classList.add('front');const d=boss?-wd*.3:-(x-hx-wd*.42);
    anim(Bd(f),[{transform:'none'},{transform:'translateX(10%) rotate(6deg)',offset:.26},{transform:`translate(${d}px,-6%) rotate(-10deg)`,offset:.56},{transform:`translate(${d}px,0) rotate(-6deg)`,offset:.68},{transform:'none'}],600,'cubic-bezier(.4,0,.3,1)').then(()=>U(f)?.classList.remove('front'));await wait(325); },
  async block(w,n){snd('block',.8);const[x,y,wd]=at(w);FX.ring(x,y,'#7fd0ff',wd*.75,12);float(w,`+${n} block`,'txt blk');sync();await wait(230);},
  async heal(n){if(!n)return;snd('heal');const[x,y]=at('hero');FX.rise(x,y,'#8dff7a',22);float('hero',`+${n}`,'good');sync();await wait(300);},
  async status(w,t){float(w,t,'txt '+(/Rage/.test(t)?'rage':''));sync();await wait(280);},
  async die(f){snd('die');const b=Bd(f),[x,y]=at(f,.6);U(f).classList.remove('aim');$('#p'+f.i).style.visibility='hidden';FX.debris(x,y,SKIN[f.id],22);FX.smoke(x,at(f,.92)[1],14);if(FOES[f.id].boss){snd('roar',1,.8);for(let i=0;i<5;i++){FX.burst(x+rnd(120)-60,y+rnd(100)-70,'#ff8a2b',30,380);shake(12,1.03);await wait(240);}}
    await anim(b,[{transform:'none',opacity:1,filter:'brightness(2.5)'},{transform:'translate(14%,-10%) rotate(14deg)',opacity:1,filter:'brightness(1.4)',offset:.3},{transform:'translate(26%,16%) rotate(70deg) scale(.6)',opacity:0,filter:'brightness(.4)'}],560,'ease-in','forwards');U(f).style.visibility='hidden';},
});

/* places between fights */
function go(s){ G.scene=s; save(); show(); }
const scene=(im,html,cls='',bg=hall().bg)=>{closePeek();app.innerHTML=DEFS+`<div class="scene ${cls}"><img class="bg" src="${pic(bg)}" alt="" draggable="false">${topbar()}<div class="in">${im?`<div class="hero-pic ${im.cut?'cut':''}"><img src="${pic(im.n)}" alt="" draggable="false"></div>`:''}${html}</div></div>`;fit();SND.music('map');};
const NP={fight:n=>'p_'+FOES[n].art,elite:()=>'p_'+FOES[hall().elite].art,boss:()=>'p_'+FOES[bossId()].art,event:()=>'p_shrine',camp:()=>'p_camp',chest:()=>'p_chest',shop:()=>'p_trader'};
const SC={
  map(){ const cur=G.row<0?null:G.map[G.row][G.col],W=n=>n===1?[50]:n===2?[29,71]:[17,50,83],y=r=>r===6?9:93-r*13.200; let ls='',ns='';
    G.map.forEach((R,r)=>R.forEach((n,c)=>{const x=W(R.length)[c],can=r===G.row+1&&(!cur||cur.to.includes(c)),was=G.path?.[r]===c;
      n.to.forEach(t=>{const x2=W(G.map[r+1].length)[t],w=was&&G.path[r+1]===t,op=r===G.row&&was;ls+=`<path class="${w?'w':op?'o':''}" d="M${x} ${y(r)} C${x} ${y(r)-7} ${x2} ${y(r+1)+7} ${x2} ${y(r+1)}" vector-effect="non-scaling-stroke"/>`;});
      ns+=`<button class="node n-${n.k} ${can?'can':was?'was':'off'}" style="left:${x}%;top:${y(r)}%" data-a="node" data-i="${c}" ${can?'':'disabled'}><i><img src="${pic(NP[n.k](n.p&&G.packs[r][c][0]))}" alt="" draggable="false"></i><u>${n.k==='boss'?FOES[bossId()].n:NODE[n.k].n}</u></button>`;}));
    scene(null,`<div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${ls}</svg>${ns}<div class="cor l"><b>Level ${G.act+1}</b>${hall().n}</div>${G.omen?`<div class="cor r"><b>${omen().n}</b>${omen().s}</div>`:''}</div>`,'mapv'); },
  fight(){showFight();},
  reward(s){
    const L=G.lvl-s.ups+1; if(s.ups>0){ scene(null,`<div class="raybox"><div class="rays"></div></div><div class="lvb">${por('hero')}<b>${L}</b></div><h2 class="huge">Hero level ${L}!</h2><div class="loot gain"><span>${icon('heart')}+5 max health</span><span>${icon('up')}${perk(L).t}</span></div><p class="legt">Pick one more</p>${tiles(s.stats.map((k,i)=>{const [a,b,c,n]=statNow(k);return tile('stat',i,icon({might:'sword',vigor:'heart',aim:'eye',fate:'die'}[k],'bigic'),a,`${b}<br><u>${c} → ${n}</u>`);}))}<p class="next">Next, hero level ${L+1}: ${perk(L+1).t}</p>`,'lvl'); return; }
    scene(null,`<h2>Victory!</h2><div class="loot"><span>${icon('coin')}+${s.gold}</span><span>${icon('up')}+${s.xp} XP</span></div>${XP[G.lvl]?`<p class="next">${XP[G.lvl]-G.xp} XP to hero level ${G.lvl+1}: ${perk(G.lvl+1).t}</p>`:''}${s.item?item(s.item):''}<p>Tap a card to add it to your deck.</p><div class="cards three">${s.cards.map((c,i)=>card(c,'take',i)).join('')}</div><button class="btn alt" data-a="map">Skip</button>`,'mid pack'); },
  hoard(s){ const F=FOES[s.boss]; scene(null,`<canvas class="fx"></canvas><h2 class="huge">${F.n}<br>is slain!</h2><div class="loot gain"><span>${icon('heart')}Full health, +15 max</span><span>${icon('coin')}+${s.gold}</span></div>${s.legs.length?`<p class="legt">Choose your legend</p>${tiles(s.legs.map((id,i)=>tile('legend',i,`<img src="${pic('l_'+id)}" alt="" draggable="false">`,ITEMS[id].n,ITEMS[id].s,'leg')))}`:`<p>You own every legend, so ${F.n}'s strength is yours: +3 damage.</p><button class="btn" data-a="legend">Take it</button>`}`,'hoardv','hoard'); party('#ffc53d'); },
  legend(s){ const I=ITEMS[s.id]; scene(null,`<div class="raybox"><div class="rays"></div></div><canvas class="fx"></canvas><div class="show"><img class="tri" src="${pic('triumph')}" alt="" draggable="false"><img class="relic" src="${pic('l_'+s.id)}" alt="" draggable="false"></div><h2 class="huge">${I.n}</h2><p class="legt">Legendary treasure</p><p class="big">${I.t}</p><button class="btn" data-a="claim">It's mine</button>`,'legendv'); party('#ffb02e'); },
  gate(){ const h=HALLS[(G.act+1)%HALLS.length],b=FOES[G.next||h.bosses[0]],m=[...new Set(Object.values(h.packs).flat(2).map(f=>FOES[f].art))].filter(a=>a!==b.art); scene(null,`<canvas class="fx"></canvas><h2 class="huge">Level ${G.act+2}</h2><h3 class="hn">${h.n}</h3><div class="lord"><img src="${pic(b.art)}" alt="${b.n}" draggable="false"></div><p class="big">${G.act>1?`${b.n} waits, stronger than ever.`:`${b.n}, ${b.art==='giant'?'the frost giant':b.art==='wraith'?'the frozen queen':'your next enemy'}, is waiting.`}</p><div class="gang">${m.map(a=>`<img src="${pic('p_'+a)}" alt="" draggable="false">`).join('')}</div><button class="btn" data-a="deeper">Enter level ${G.act+2}</button>`,'gatev',h.bg); FX.mount($('.scene .fx'),h.ember); snd('roar',.8,.8); },
  boon(s){ scene(null,`<div class="raybox"><div class="rays"></div></div><h2 class="huge">Choose a gift</h2><p>The Skullgate likes you. Take one for this run.</p>${tiles(s.ids.map((k,i)=>tile('boon',i,icon(BOONS[k].i,'bigic'),BOONS[k].n,BOONS[k].t)))}<div class="omen"><b>${omen().n}</b>${omen().t}</div>`,'lvl'); },
  got(s){ scene({n:'chest',cut:1},`<h2>${s.h}</h2><div class="loot col">${s.got.map(gotRow).join('')}</div><button class="btn" data-a="map">Continue</button>`); },
  chest(s){scene({n:'chest',cut:1},s.item?`<h2>Treasure!</h2>${item(s.item)}<button class="btn" data-a="map">Take it</button>`:`<h2>A heap of gold</h2><p>You already own every item, so take 50 gold.</p><button class="btn" data-a="map">Take it</button>`);},
  camp(){const h=Math.min(G.max-G.hp,Math.round(G.max*.35));scene({n:'camp'},`<h2>Campfire</h2><p>There is time for one thing.</p>${opt(icon('heart','bigic'),'Rest',h?`Heal ${h} health.`:'You are already at full health.','rest',0,'',h?'':'disabled')}${opt(icon('up','bigic'),'Sharpen a card','Make one card stronger for this run.','forge',0)}`);},
  forge(pg=0){const L=G.deck.map((c,i)=>i).filter(i=>!G.deck[i].up&&G.deck.findIndex(d=>d.id===G.deck[i].id&&!d.up)===i),n=Math.ceil(L.length/6);pg%=n||1;scene(null,`<h2>Sharpen which card?</h2><div class="cards three">${L.slice(pg*6,pg*6+6).map(i=>card({...G.deck[i],up:1},'sharpen',i)).join('')}</div><div class="two wide"><button class="btn alt" data-a="back">Back</button>${n>1?`<button class="btn" data-a="more" data-i="${pg+1}">More cards</button>`:''}</div>`,'pack');},
  shop(s){const p=g=>`<em class="${g.p>G.gold?'poor':''}">${icon('coin')}${g.p}</em>`;scene({n:'trader'},`<h2 class="sk">The trader</h2><div class="cards three">${s.goods.map((g,i)=>g.t==='card'?`<div class="ware ${g.sold?'sold':''}">${card(g.c,'buy',i)}${p(g)}</div>`:'').join('')}</div>${s.goods.map((g,i)=>g.sold||g.t==='card'?'':g.t==='item'?item(g.id,'buy',i,p(g)):opt(icon('heart','bigic'),'Healing brew','Heal 20 health.','buy',i,p(g))).join('')}<button class="btn alt" data-a="map">Leave</button>`,'pack shop');},
  event(s){const E=EVENTS[s.id],im={n:E.im,cut:E.cut};
    if(s.done)return scene(im,`<h2>${s.nat?(s.ok?`Rolled ${s.nat}. Success!`:`Rolled ${s.nat}. Failed.`):E.n}</h2><p>${s.text}</p>${s.got.length?`<div class="loot col">${s.got.map(gotRow).join('')}</div>`:''}<button class="btn" data-a="map">Continue</button>`);
    scene(im,`<h2>${E.n}</h2><p>${E.x}</p>${E.o.map((o,i)=>opt(icon(o.need?'die':o.win.max>0?'heart':o.win.up?'up':o.win.card?'star':o.win.item?'star':o.win.hp>0?'heart':'coin','bigic'),o.n,o.t,'choose',i,'',o.cost>G.gold?'disabled':'')).join('')}`);},
  end(s){scene({n:FOES[bossId()].art,cut:1},`<h2>The hall claims you</h2><p>You fell on level ${G.act+1}, step ${G.row+1} of ${ROWS.length}. Every run is different, so go again.</p><div class="stats">${stat('skull',G.kills,'monsters slain')}${stat('star',G.crits,'critical hits')}${stat('up',G.lvl,'hero level')}</div><p class="dim">Runs ${rec.runs} · Bosses beaten ${rec.wins} · Best: level ${Math.max(1,Math.ceil(rec.best/ROWS.length))}, step ${(rec.best-1)%ROWS.length+1}</p><button class="btn" data-a="new">Fight again</button><button class="btn alt" data-a="title">Title screen</button>`);},
};
function show(){ SC[G.scene.k](G.scene); }
const best=()=>{rec.best=Math.max(rec.best,G.act*ROWS.length+G.row+1);};
function end(){ window.ArcadeScores?.add('skull', G.act*ROWS.length+G.row+1); rec.runs++; best(); keep(); go({k:'end'}); }
// what you gain, where it counts, what it is now and what it becomes
const statNow=k=>{const r=2+G.fate+(has('bone')?1:0);return {might:['+1 damage','on every attack',power(),power()+1],vigor:['+10 health','and heal 10 now',G.max,G.max+10],aim:['+1 to hit','on every roll',G.aim,G.aim+1],fate:['+1 reroll','in every fight',r,r+1]}[k];};
const gotRow=g=>`<span>${g[0]==='item'?itIc(g[2]):icon(g[0])}${g[1]}</span>`;
const tile=(a,i,art,n,t,c='')=>`<button class="tile ${c}" data-a="${a}" data-i="${i}">${art}<b>${n}</b><small>${t}</small></button>`, tiles=l=>`<div class="tiles">${l.join('')}</div>`;
// sparks and rings behind a big moment
function party(c){ const f=$('.scene .fx');if(!f)return;FX.mount(f,c);const W=f.offsetWidth,H=f.offsetHeight;for(let i=0;i<4;i++)setTimeout(()=>{if(f.isConnected){const x=W*(.2+.6*Math.random()),y=H*(.12+.25*Math.random());FX.ring(x,y,c,120,10);FX.burst(x,y,c,36,420);}},150+i*330); }
function title(){ const on=G&&G.scene.k!=='end';
  app.innerHTML=DEFS+`<div class="title"><img class="bg" src="${pic('arena')}" alt="" draggable="false"><canvas class="fx"></canvas><h1>Skullgate</h1><img class="star" src="${pic('hero')}" alt="A red-bearded barbarian with a giant axe" draggable="false"><div class="menu">${on?'<button class="btn" data-a="resume">Continue</button><button class="btn alt" data-a="new">New run</button>':'<button class="btn" data-a="new">Play</button>'}${window.claude?'':'<button class="btn alt" data-a="preview">New look: the dragon</button>'}</div></div>`; FX.mount($('.fx')); SND.music('map'); }
function sheet(html,cls=''){ $('.sheet')?.remove(); const e=document.createElement('div'); e.className='sheet '+cls; e.innerHTML=`<div class="paper">${html}</div>`; app.append(e); fit(e); }
const LESSON=`<h2>How to fight</h2><div class="step">${icon('bolt')}<p><b>Pick your moves.</b> Each card costs stamina. Tap as many as you can afford, then press <b>Attack</b>. Hold a card to read it.</p></div><div class="step">${icon('sword')}<p><b>Look above each monster</b> to see what it will do. Block before it hits you.</p></div><div class="step">${icon('die')}<p><b>Attacks roll a die.</b> Beat the number under the monster to hit. A 20 is a critical hit!</p></div><div class="step">${icon('flame')}<p><b>Misses give you Rage,</b> and Rage makes every attack stronger.</p></div><button class="btn" data-a="close">Let's fight</button>`;

function enter(c){ G.row++; G.col=c; (G.path=G.path||[])[G.row]=c; const n=G.map[G.row][c]; snd('gate',.8);
  if(n.p){ startFight(G.packs[G.row][c]); go({k:'fight'}); if(!rec.taught2){rec.taught2=true;keep();sheet(LESSON);} }
  else if(n.k==='camp')go({k:'camp'});
  else if(n.k==='chest'){const i=rollItem();if(i)gainItem(i);else G.gold+=50;go({k:'chest',item:i});snd('coin');}
  else if(n.k==='shop'){const it=rollItem(true);go({k:'shop',goods:[...rollCards(3).map(c=>({t:'card',c,p:c.up?50:35})),...(it?[{t:'item',id:it,p:75}]:[]),{t:'heal',p:25}]});}
  else {const p=Object.keys(EVENTS).filter(e=>!G.seen.includes(e)),id=pick(p);G.seen.push(id);go({k:'event',id});} }
function choose(i){ const s=G.scene,o=EVENTS[s.id].o[i],nat=o.need?rnd(20)+1:0,ok=!o.need||nat>=o.need,r=ok?o.win:o.lose,got=[]; if(o.cost){G.gold-=o.cost;if(!ok)got.push(['coin','-'+o.cost+' gold']);}
  got.push(...payout(r));
  const fin=()=>{snd(ok?'level':'lose',.8);go({k:'event',id:s.id,done:1,nat,ok,text:ok?o.w:o.l,got});}; if(!nat){fin();return;}
  busy=true; const e=document.createElement('div'); e.className='sheet roll'; e.innerHTML=`<div id="die" class="hero" style="opacity:1"><div class="dw">${icon('die','')}<b></b></div><span>Need ${o.need}+</span></div>`; app.append(e); snd('dice');
  (async()=>{ if(!calm)anim($('.dw',e),[{transform:'translateY(-160px) rotate(-720deg) scale(.4)'},{transform:'rotate(16deg) scale(1.12)',offset:.75},{transform:'none'}],800); for(let k=0;k<11;k++){$('b',e).textContent=rnd(20)+1;await wait(72);} $('b',e).textContent=nat;$('#die',e).className='hero '+(ok?'crit':'miss');$('span',e).textContent=ok?'Success!':'Failed';await wait(900);busy=false;fin(); })(); }
const after=ups=>{snd('level');go(ups?{k:'reward',ups,stats:stats3(),gate:1}:{k:'gate'});};
const ACT={
  new(){newRun();go(G.scene);snd('gate');}, boon(d){const b=BOONS[G.scene.ids[d.i]];snd('level');go({k:'got',h:b.n,got:payout(b.r)});}, resume(){show();}, title(){if(!busy)title();}, map(){go({k:'map'});}, node(d){enter(+d.i);}, back(){show();}, end(){doEnd();}, go(){combo();}, preview(){location.search='?dragon';},
  play(d){tapCard(+d.i);}, aim(d){if(busy)return;const f=G.B.foes[d.i];if(f.hp<=0)return;G.B.target=f.i;sync();say(explain(f));},
  close(){$('.sheet').remove();}, fast(){rec.fast=!rec.fast;keep();$('.fight')?.classList.toggle('fast',rec.fast);ACT.menu();},
  menu(){sheet(`<h2>Menu</h2><button class="btn alt" data-a="mus">Music: ${rec.music?'on':'off'}</button><button class="btn alt" data-a="sfx">Sound effects: ${rec.fx?'on':'off'}</button><button class="btn alt" data-a="fast">Fight speed: ${rec.fast?'fast':'normal'}</button><button class="btn alt" data-a="lesson">How to fight</button>${busy?'':'<button class="btn alt" data-a="title">Title screen</button>'}<button class="btn" data-a="close">Back to the game</button><p class="dim">Sound built from CC0 recordings by Kenney and Versilian Studios.</p>`);},
  mus(){rec.music=!rec.music;keep();SND.levels();ACT.menu();}, sfx(){rec.fx=!rec.fx;keep();SND.levels();ACT.menu();}, lesson(){sheet(LESSON);},
  hero(){ const n={};G.deck.forEach(c=>{const k=c.id+c.up;(n[k]=n[k]||{c,n:0}).n++;}); const cr=20-G.crit0-(has('eagle')?1:0);
    sheet(`<div class="who"><img src="${pic('hero')}" alt="" draggable="false"><div><h2>Barbarian</h2><p>Hero level ${G.lvl}</p><p class="next">${XP[G.lvl]?`${XP[G.lvl]-G.xp} XP to hero level ${G.lvl+1}: ${perk(G.lvl+1).t}`:''}</p></div></div><div class="stats">${stat('heart',`${G.hp}/${G.max}`,'health')}${stat('fist','+'+power(),'damage')}${stat('eye','+'+G.aim,'to every roll')}${stat('star',cr===20?'20':cr+'+','rolls a crit')}${stat('die',2+G.fate+(has('bone')?1:0),'rerolls a fight')}${stat('bolt',stamina(),'stamina a turn')}</div><h3>Items</h3>${G.items.map(i=>item(i)).join('')||'<p class="dim">None yet. Look for treasure, mysteries, the trader and elites.</p>'}<h3>Your deck, ${G.deck.length} cards</h3><div class="cards three">${Object.values(n).map(x=>`<div class="ware">${card(x.c)}${x.n>1?`<em>×${x.n}</em>`:''}</div>`).join('')}</div><button class="btn stick" data-a="close">Close</button>`); },
  stat(d){const s=G.scene;gainStat(s.stats[d.i]);s.ups--;s.stats=stats3();snd('level');go(!s.ups&&s.gate?{k:'gate'}:s);},
  legend(d){const s=G.scene,id=s.legs[d.i];if(id)gainItem(id);else G.might+=3;G.hp=G.max;if(!id)return after(s.ups);snd('win');snd('crit');go({k:'legend',id,ups:s.ups});}, claim(){after(G.scene.ups);},
  deeper(){nextHall();go({k:'map'});snd('gate');},
  take(d){addCard(G.scene.cards[d.i]);snd('card');go({k:'map'});}, rest(){heal(Math.round(G.max*.35));snd('heal');go({k:'map'});}, forge(){SC.forge();}, more(d){SC.forge(+d.i);}, sharpen(d){G.deck[d.i].up=1;snd('level');go({k:'map'});}, choose(d){if(!busy)choose(+d.i);},
  buy(d){const g=G.scene.goods[d.i];if(g.sold||g.p>G.gold){snd('tap');return;}G.gold-=g.p;g.sold=1;if(g.t==='card')addCard(g.c);else if(g.t==='item')gainItem(g.id);else heal(20);snd('coin');go(G.scene);},
};
let hold=0,held=false,sx=0,sy=0;
app.addEventListener('pointerdown',e=>{SND.start();held=false;clearTimeout(hold);const c=e.target.closest('.card');if(!c||peek)return;sx=e.clientX;sy=e.clientY;hold=setTimeout(()=>{held=true;openPeek(c);},280);});
app.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-sx,e.clientY-sy)>12&&!held)clearTimeout(hold);});
for(const x of ['pointerup','pointercancel'])addEventListener(x,()=>{clearTimeout(hold);closePeek();});
app.addEventListener('contextmenu',e=>e.preventDefault());
app.addEventListener('click',e=>{SND.start();if(held){held=false;return;}const b=e.target.closest('[data-a]');if(!b||b.disabled||!b.dataset.a)return;if(!['play','node'].includes(b.dataset.a))snd('tap');ACT[b.dataset.a]?.(b.dataset,b);});
// keyboard and, later, a controller: 1-5 pick a card, Enter attacks or ends the turn
addEventListener('keydown',e=>{if(!G||G.scene.k!=='fight'||$('.sheet')||!$('.fight'))return;SND.start();const c=G.B.hand[e.key-1];if(c)tapCard(c.u);else if(e.key==='Enter'&&document.activeElement===document.body)taps.length?combo():doEnd();});
// Runs saved by the version that ended at the dragon: add the new level bonuses, and turn a win into the dragon's hoard.
function upgrade(){ const l=G.lvl; G={...base(),...G}; G.lvl=1; while(G.lvl<l)gainLevel(); if(G.B){G.B.chill=0;G.B.first=0;} if(G.scene.k==='end'&&G.scene.win){G.act=0;G.scene=hoard();} save(); }
// Runs saved before every path was different keep the path they were on.
function oldMap(){ const f=(p,...to)=>({k:'fight',p,to}),n=(k,...to)=>({k,to}); G.boss=G.act%2?'giant':'dragon'; G.v=4; G.map=[[f('easy',0,1),f('easy',1,2)],[f('mid',0),n('event',0,1),f('mid',1)],[n('camp',0,1),n('chest',1,2)],[f('hard',0),{k:'elite',p:'elite',to:[0,1]},n('event',1)],[n('shop',0),f('hard',0)],[n('camp',0)],[{k:'boss',p:'boss',to:[]}]];
  G.packs[6]=[[G.boss]]; save(); }
function start(d){ scale(); try{ G=store.get(KEY)||(d?.run?JSON.parse(d.run):null); if(!G&&!DEMO&&(G=store.get(OLD))){try{localStorage.removeItem(OLD)}catch(e){} if(G.scene?.k==='fight')startFight(G.packs[G.row][G.col]); } if(G&&!SC[G.scene?.k])G=null; if(G&&!G.v)upgrade(); if(G&&!G.map)oldMap(); }catch(e){G=null;} title(); }
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
// Free web hosts can float a badge over the bottom corner. Lift the game above it so no card is covered.
function foot(){ const b=$('#nl-badge-frame'),on=b&&b.isConnected&&getComputedStyle(b).display!=='none'&&b.offsetHeight>0; const h=on?'54px':'0px'; if(app.style.getPropertyValue('--foot')!==h){app.style.setProperty('--foot',h);scale();dispatchEvent(new Event('resize'));} }
new MutationObserver(foot).observe(document.body,{childList:true}); setInterval(foot,1500);
