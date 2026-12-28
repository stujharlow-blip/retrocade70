/* The realistic fight: barbarian against dragon, drawn as poses instead of one sliding picture.
   Each pose: s height next to the unit's box, x the point of the picture (0 to 1) that stands on the unit's
   centre line, b how far the feet sit above the floor in %. tip is the axe edge, mouth is where the fire starts. */
const POSE={
  hero:{ready:{s:1,x:.5},wind:{s:1.07,x:.5},hit:{s:.95,x:.39,tip:[.93,.68]},guard:{s:.97,x:.45},hurt:{s:.98,x:.48}},
  dragon:{ready:{s:1,x:.52},rear:{s:1.007,x:.37},fire:{s:1.001,x:.49,mouth:[.12,.52]},bite:{s:1.001,x:.51,mouth:[.08,.5]},hurt:{s:1.007,x:.41},dead:{s:.85,x:.38}},
};
const WOUND=[.36,.56]; // where the axe lands on the dragon's box
const isReal=()=>!!G?.B&&!!$('.fight.real');
const REAL=(()=>{
  let coming={}, close=false;
  const kind=w=>w==='hero'?'hero':'dragon';
  const pose=(w,k)=>{ const b=U(w)&&Bd(w); if(b)$$('.p',b).forEach(e=>e.classList.toggle('on',e.dataset.p===k)); };
  const rest=w=>pose(w,w==='hero'?'ready':w.hp<=0?'dead':!w.stun&&move(w).big?'rear':'ready');
  const spot=(w,k,p)=>{ const f=rect($('.fight')),i=rect($(`.p[data-p="${k}"]`,U(w))); return [i.left-f.left+i.width*p[0],i.top-f.top+i.height*p[1]]; };
  const wound=f=>{ const o=rect($('.fight')),r=rect(U(f)); return [r.left-o.left+r.width*WOUND[0],r.top-o.top+r.height*WOUND[1]]; };
  const now=w=>getComputedStyle(Bd(w)).transform;
  const slide=(w,to,ms,e='ease-in-out')=>Bd(w).animate([{transform:now(w)},{transform:to}],{duration:Math.max(1,ms/spd()),easing:e,fill:'forwards'});
  const later=(f,ms)=>setTimeout(()=>{if($('.fight.real')&&G.B)f();},ms/spd());

  function dress(){
    const F=$('.fight'); F.classList.add('real'); close=false; coming={};
    $('.cam .bg').src=pic('rs_hall');
    for(const w of ['hero',G.B.foes[0]]){ const k=kind(w);
      Bd(w).innerHTML=Object.entries(POSE[k]).map(([p,o])=>`<img class="p" data-p="${p}" src="${pic((k==='hero'?'rh_':'rd_')+p)}" alt="" draggable="false" style="height:${o.s*100}%;bottom:${o.b||0}%;transform:translateX(${-o.x*100}%)">`).join('');
      rest(w); $$('.p',Bd(w)).forEach(e=>e.decode?.().catch(()=>{})); } // ready before they are needed, so a pose never blinks
    const me=$('.me img'); if(me)me.src=pic('p_rhero');
    place();
  }
  // Run in, haul the axe back, bring it down and hold at the wound. Resolves at the moment of contact.
  async function swing(f){
    const m=new DOMMatrix(now('hero')).m41, d=wound(f)[0]-spot('hero','hit',POSE.hero.hit.tip)[0]+m;
    U('hero').classList.add('front');
    if(!close){ snd('swing',.4); await slide('hero',`translateX(${d*.6}px)`,240,'ease-in').finished; }
    pose('hero','wind'); await slide('hero',`translateX(${close?d-16:d*.76}px)`,close?250:310,'ease-out').finished;
    snd('swing'); later(()=>pose('hero','hit'),40); await slide('hero',`translateX(${d}px)`,95,'cubic-bezier(.6,0,1,1)').finished;
    pose('hero','hit'); close=true;
  }
  function home(){
    const f=G.B?.foes[0]; if(f&&f.hp>0)rest(f);
    if(!close){U('hero').classList.remove('front');return;}
    close=false; later(()=>{ if(close)return; pose('hero','ready'); slide('hero','none',420).onfinish=()=>$('#hero')?.classList.remove('front'); },160);
  }
  // A painted jet of fire, black taken out by blending, thrown from the mouth to the barbarian and a little past him.
  function flame(x,y,a,b){
    const L=Math.hypot(a-x,b-y)*1.3,t=Math.atan2(y-b,x-a)*180/Math.PI;
    for(const flip of [1,-1]){
      const e=document.createElement('img'); e.className='jet'; e.src=pic('rs_fire'); e.alt=''; Object.assign(e.style,{width:L+'px',left:x-L+'px',top:y+'px'}); $('.cam').append(e);
      const T=(sx,sy,w=0)=>`translateY(-50%) rotate(${t+w*flip}deg) scale(${sx},${sy*flip})`,o=flip>0?1:.6;
      e.animate([{transform:T(.12,.2),opacity:o},{transform:T(.85,.8,1),opacity:o,offset:.14},{transform:T(1,1.1,-1.5),offset:.28,opacity:flip>0?1:.2},{transform:T(1.04,.9,1.5),offset:.42,opacity:flip>0?.7:.9},{transform:T(1,1.15,-1),offset:.56,opacity:flip>0?1:.3},{transform:T(1.1,1,1),offset:.74,opacity:o*.9},{transform:T(1.25,1.3),opacity:0}],{duration:1000/spd(),easing:'linear'}).onfinish=()=>e.remove();
    }
    FX.embers(a,b,40); later(()=>FX.embers(a-10,b+20,30),260); FX.scorch(x,y,a,b);
  }
  // The dragon's blow. How the barbarian looks is decided at the same instant: braced, or thrown back.
  async function strike(f,m,braced,missed){
    if(m.big){
      pose(f,'fire'); $('.fight').classList.add('lit'); snd('fire'); snd('roar',.7); SND.duck();
      const [x,y]=spot(f,'fire',POSE.dragon.fire.mouth),[a,b]=at('hero',.4);
      slide(f,'translateX(-3%)',160,'ease-out'); pose('hero','guard'); flame(x,y,a,b); shake(7); await wait(430);
      if(!braced)pose('hero','hurt'); await wait(120); later(()=>$('.fight').classList.remove('lit'),520);
    } else {
      pose(f,'bite'); snd('growl',.9,.7); slide(f,`translateX(-${missed?12:20}%)`,120,'cubic-bezier(.5,0,1,1)'); await wait(100);
      pose('hero',braced?'guard':'hurt');
    }
    slide('hero',`translateX(-${missed?9:braced?3:5}%) rotate(${missed||braced?0:-7}deg)`,150,'ease-out');
  }
  const recover=(f,ms)=>later(()=>{ if(f.hp>0){pose(f,'ready');slide(f,'none',380);} if(G.hp>0){rest('hero');slide('hero','none',380);} },ms);
  const own={
    async heroMove(C,k){
      if(k==='atk')return wait(30);
      await wait(80); const [x,y]=at('hero',.35);
      if(C.rage||C.weak){snd('rage');FX.embers(x,y,26);shake(4);}
      if(C.k==='def')pose('hero','guard');
      await wait(220); if(!close)later(()=>rest('hero'),320);
    },
    async foeCue(f,m){
      say(`${FOES[f.id].n}: ${m.n}`); coming=m;
      if(close){home();await wait(520);}
      if(m.a==='charge'||m.a==='buff'){ pose(f,'rear'); snd('roar',.9,.85); const [x,y]=at(f,.4); FX.embers(x-20,y,40); shake(6); await wait(650); if(m.a==='buff')rest(f); }
      else await wait(160);
    },
    async foeMove(f,m){ coming=m; pose(f,m.big?'rear':'ready'); slide(f,'translateX(3%)',m.big?420:260); await wait(m.big?300:160); },
    async miss(w,t){
      if(w==='hero'){ const f=G.B.foes[0]; await strike(f,coming,true,true); float('hero','Dodged!','txt good'); recover(f,330); await wait(480); return; }
      const x=wound(w)[0]; snd('miss'); FX.dust(x-14,at(w,.97)[1],8); float(w,'Miss','txt'); float('hero',t,'txt rage'); shake(3); await wait(300);
    },
    async hit(w,d,crit,b){
      if(w==='hero'){
        const f=G.B.foes[0],big=coming.big; await strike(f,coming,!d,false); const [x,y]=at('hero',.42);
        if(b){snd('block');FX.spray(x+18,y,-1,14);float('hero',`${b} blocked`,'txt blk');}
        if(d){snd('hurt');FX.spray(x,y,-1,10);float('hero',crit?`${d}!`:d,(crit?'crit ':'')+'hurt');anim($('.vig'),[{background:'radial-gradient(transparent 40%,#5a0008)',opacity:.95},{background:'radial-gradient(transparent 40%,#5a0008)',opacity:0}],520);}
        FX.dust(x-20,at('hero',.98)[1],10); shake(crit||big?10:6); recover(f,big?520:300); await wait(big?620:430); return;
      }
      // contact: everything stops for a moment, then the weight goes through
      const [x,y]=wound(w); snd(crit?'crit':'hit'); if(b){snd('block');float(w,`${b} blocked`,'txt blk');}
      FX.spray(x,y,1,crit?34:18); if(d)float(w,crit?`${d}!`:d,crit?'crit':''); if(has('fireaxe'))FX.embers(x,y,24);
      await wait(crit?130:80); shake(crit?11:d>=12?7:4,crit?1.04:1);
      if(d&&w.hp>0){
        if(crit||d>=22){SND.duck();snd('roar',.7,1.1);pose(w,'hurt');slide(w,'translateX(3.5%)',130,'ease-out');later(()=>{if(w.hp>0){rest(w);slide(w,'none',420);}},460);}
        else slide(w,'translateX(1.4%)',90,'ease-out').onfinish=()=>slide(w,'none',260);
      }
      await wait(crit?330:190);
    },
    async block(w,n){ snd('block',.8); if(w==='hero'){pose('hero','guard');later(()=>{if(!close)rest('hero');},480);} float(w,`+${n} block`,'txt blk'); sync(); await wait(260); },
    async die(f){
      snd('roar',1,.75); SND.duck(); $('#p'+f.i).style.visibility='hidden'; pose(f,'hurt'); slide(f,'translateX(3%)',300); shake(10); await wait(620);
      pose(f,'dead'); slide(f,'none',120,'ease-in'); await wait(120); snd('die'); shake(14,1.03);
      const [x,y]=at(f,.97); for(let i=-2;i<3;i++)FX.dust(x+i*46,y,12); FX.embers(x,y-30,40); home(); await wait(700);
    },
  };
  for(const k in own){ const old=V[k]; V[k]=(...a)=>(isReal()?own[k]:old)(...a); }
  return {dress,swing,home,wound};
})();
{ const show0=showFight,swing0=swing,home0=home;
  showFight=()=>{ show0(); if(DEMO&&G.B.foes[0].id==='dragon')REAL.dress(); };
  swing=f=>isReal()?REAL.swing(f):swing0(f); home=()=>isReal()?REAL.home():home0(); }
// The preview: straight to the dragon with a hero who is ready for it.
SC.demo=s=>{ closePeek(); app.innerHTML=DEFS+`<div class="demo ${s.done?'done':''}"><img class="bg" src="${pic('rs_hall')}" alt="" draggable="false"><canvas class="fx"></canvas><img class="dr" src="${pic(s.win?'rd_dead':'rd_ready')}" alt="A huge dark red dragon" draggable="false"><img class="he" src="${pic(s.done&&!s.win?'rh_hurt':'rh_ready')}" alt="A red-bearded barbarian with a long iron axe" draggable="false"><div class="words"><h1>${!s.done?'Ashmaw':s.win?'Dragon slain':'Ashmaw wins'}</h1><p>${s.done?'This look is only on this fight for now.':'A first look at the realistic fight.'}</p><button class="btn" data-a="demo">${s.done?'Fight again':'Fight the dragon'}</button><button class="btn alt" data-a="leave">Back to the game</button></div></div>`; FX.mount($('.demo .fx')); SND.music('boss'); };
ACT.leave=()=>{ location.search=''; };
ACT.demo=()=>{ newRun(); rollHall('dragon'); Object.assign(G,{omen:'quiet',lvl:3,max:95,hp:95,might:3,aim:G.aim+1,row:6,col:0,path:Array(7).fill(0)}); for(const id of ['sunder','whirl','haymaker','hide','skull'])addCard({id,up:1}); startFight(['dragon']); go({k:'fight'}); };
if(DEMO){ G=null; SC.demo({}); }
