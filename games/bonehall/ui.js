// Screens, thumb stick, buttons and the game loop.
import V from './view.js';
const $=q=>document.querySelector(q),app=$('#app'),sheet=$('#sheet'),zone=$('#zone'),field=$('.field'),store={get(k){try{return JSON.parse(localStorage['bonehall_'+k])}catch(e){return null}},set(k,v){try{localStorage['bonehall_'+k]=JSON.stringify(v)}catch(e){}},del(k){try{delete localStorage['bonehall_'+k]}catch(e){}}};
let g=null,mode='load',faces={},stick=null,keys={},T0=performance.now(),acc=0,t=0,moved=false,sayT=0,slowN=0,frames=0,hitstop=0;
// ---- fit to the part of the page that is really visible (the viewer can hide some of it) ----
{const pr=document.createElement('div');pr.style.cssText='position:absolute;left:0;top:0;width:1px;height:100%;pointer-events:none;visibility:hidden';document.documentElement.append(pr);let seen=1e9,off=0;
 const fit=()=>{const v=window.visualViewport,h=Math.min(innerHeight,v&&v.scale<1.01?v.height:1e9,seen);if(h>200){document.documentElement.style.setProperty('--vh',h+'px');document.documentElement.style.setProperty('--off',off+'px')}size()};
 new IntersectionObserver(es=>{const e=es[es.length-1],i=e.intersectionRect;if(i.height>200){seen=i.height;off=Math.max(0,i.top-e.boundingClientRect.top)}fit()},{threshold:Array.from({length:101},(_,i)=>i/100)}).observe(pr);
 addEventListener('resize',()=>{seen=1e9;fit()});if(window.visualViewport)visualViewport.addEventListener('resize',fit);new ResizeObserver(()=>size()).observe(field);setTimeout(fit)}
function size(){if(mode==='load')return;const r=field.getBoundingClientRect();if(r.width&&r.height)V.resize(r.width,r.height);fitWords();if(mode==='title'){const y=e=>e.getBoundingClientRect(),h=sheet.querySelector('h1');if(h)V.gap=[y(h).bottom-r.top+4,y(h.nextElementSibling).top-r.top-6]}}
const show=(html,cls='')=>{sheet.className='on '+cls;sheet.innerHTML=html;fitWords()},hide=()=>{sheet.className='';sheet.innerHTML=''};
// words stay in their box even when the phone enlarges text
const fitWords=()=>{for(const e of document.querySelectorAll('#sheet h1,#sheet h2,.pick b,.pick small,.acts b,.btn')){e.style.fontSize='';const box=e.closest('.pick span')||e,lim=e.closest('.acts')?70:box.clientWidth;let f=parseFloat(getComputedStyle(e).fontSize);const r=document.createRange();r.selectNodeContents(e);const long=()=>e.matches('.btn')?e.scrollHeight>e.clientHeight+1:Math.max(r.getBoundingClientRect().width,e.scrollWidth)>lim+.5;while(f>15&&long()){f-=1;e.style.fontSize=f+'px'}}};
const tap=(q,f)=>sheet.querySelectorAll(q).forEach(b=>b.addEventListener('click',()=>{SND.start();SND.play('tap',.7);f(b)}));
function say(txt,ms=2400){const s=$('#say');s.textContent=txt;s.classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>s.classList.remove('on'),ms)}
// A free web host can float a badge over the bottom corner. Lift the controls above it.
{let was='';setInterval(()=>{const b=document.getElementById('nl-badge-frame'),h=b&&getComputedStyle(b).display!=='none'&&b.offsetHeight>0?'54px':'0px';if(h!==was){was=h;document.documentElement.style.setProperty('--foot',h);size()}},700)}
// ---- screens ----
function title(){
  mode='title';app.className='title';const m=new Game('barb',5);m.load(3);m.heroes.forEach((h,i)=>{h.x=14+[-.78,.78,2.05,-2.05][i];h.z=8.6+[.5,.5,-.2,-.2][i];h.f=[.12,-.12,-.3,.3][i]});m.mobs=[];const cx=m.L;g=m;V.level(g,true);V.center(14,8.6);size();SND.music('map');
  const s=store.get('save'),best=store.get('best');
  show(`<h1>Bonehall</h1>${s?`<button class="btn go" id="cont">Continue: floor ${s.floor+1}</button>`:''}<p id="who">${s?'Or start over with:':'Who leads the four?'}</p><div class="pick">${ORDER.map(k=>`<button data-k="${k}" style="--c:${HEROES[k].color}"><img src="${faces[k]}" alt=""><span><b>${HEROES[k].name}</b><small>${HEROES[k].tag}</small></span></button>`).join('')}</div>${best&&!s?`<p>Best score ${best.toLocaleString()}</p>`:''}`);
  size();document.fonts.ready.then(size);
  tap('[data-k]',b=>{const k=b.dataset.k;SND.say('pick_'+k,2);SND.play('gate',.6);store.del('save');g.heroes.find(h=>h.k===k).cheer=t+9;mode='wait';b.style.filter='brightness(1.5)';setTimeout(()=>play(new Game(k)),900)});
  tap('#cont',()=>play(Game.resume(s)))}
function play(n){g=n;hide();app.className='';mode='play';acc=0;V.level(g);team();size();begin()}
function begin(){const f=g.floor;store.set('save',g.save());SND.music(f===2?'boss':'battle');g.ev=[];say(`Floor ${f+1}: ${FLOORS[f].name}`,3000);setTimeout(()=>SND.say('floor'+(f+1),3),f||moved?200:900);if(!moved&&!store.get('seen'))setTimeout(()=>{if(mode==='play')say('Your heroes attack on their own',3500)},3600)}
function boons(){mode='sheet';SND.play('level');const o=g.offer();show(`<h2>Floor ${g.floor+1} cleared</h2><p>Choose one boon for all four</p><div class="boons">${o.map(b=>`<button class="boon" data-b="${b.id}"><b>${b.name}</b><span>${b.text}</span></button>`).join('')}</div>`,'veil');tap('[data-b]',b=>{g.boon(b.dataset.b);g.next();hide();mode='play';V.level(g);begin()})}
function finish(won){window.ArcadeScores?.add('bone',g.score);mode='sheet';store.del('save');const best=Math.max(store.get('best')||0,g.score),nb=g.score>=best;store.set('best',best);const m=Math.floor(g.t/60),s=String(Math.floor(g.t%60)).padStart(2,'0');
  show(`<h2>${won?'The King is dust':'The dungeon wins'}</h2><p>${nb?'New best score':`Best score ${best.toLocaleString()}`}</p><div class="stats"><span>Score</span><b>${g.score.toLocaleString()}</b><span>Floor</span><b>${g.floor+1} of 3</b><span>Monsters</span><b>${g.kills}</b><span>Your critical hits</span><b>${g.crits}</b><span>Time</span><b>${m}:${s}</b></div><button class="btn go" id="again">Play again</button>`,'veil');tap('#again',title)}
function pause(){if(mode!=='play')return;mode='pause';drop();const draw=()=>{show(`<h2>Paused</h2><button class="btn go" id="res">Keep going</button><div class="row"><button class="btn" id="fxb">Sound ${SND.set.fx?'on':'off'}</button><button class="btn" id="mub">Music ${SND.set.music?'on':'off'}</button></div><button class="btn" id="quit">Leave. This floor is saved</button>`,'veil');tap('#res',()=>{hide();mode='play'});tap('#fxb',()=>{SND.toggle('fx');draw()});tap('#mub',()=>{SND.toggle('music');draw()});tap('#quit',title)};draw()}
$('#pause').addEventListener('click',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
// ---- team strip: health for everyone, tap a face to lead with that hero ----
function team(){$('#team').innerHTML=g.heroes.map((h,i)=>`<button class="h" data-i="${i}" aria-label="Lead with the ${h.def.name}" style="--c:${h.def.color}"><img src="${faces[h.k]}" alt=""><span class="bar"><i></i></span></button>`).join('');$('#team').querySelectorAll('.h').forEach((b,i)=>b.addEventListener('pointerdown',()=>{if(mode==='play')g.swap(i)}));last={}}
let last={};const put=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
function hud(){const H=$('#team').children;g.heroes.forEach((h,i)=>{put('b'+i,Math.ceil(h.hp/h.max*60),v=>H[i].querySelector('i').style.transform=`scaleX(${v/60})`);put('c'+i,(i===g.lead?' lead':'')+(h.low&&!h.down?' low':'')+(h.down?' down':''),v=>H[i].className='h'+v)});
  const L=g.L;put('lead',L.k,()=>{app.style.setProperty('--c',L.def.color);$('#spec b').textContent=L.def.special;fitWords()});put('sp',Math.ceil(L.sp/(L.def.cool*g.B.focus)*40),v=>{$('#spec em').style.transform=`scaleY(${v/40})`;$('#spec').classList.toggle('ready',!v)});
  put('po',g.potions,v=>{$('#magic span').textContent=v;$('#magic').classList.toggle('no',!v)});put('pu',g.keys+'/'+g.gold,()=>{$('#purse').textContent=g.keys?(g.keys>1?g.keys+' keys':'1 key'):g.gold});
  const K=g.boss;put('boss',K&&!K.sleep&&!K.dead?Math.ceil(K.hp/K.max*200):-1,v=>{$('#boss').hidden=v<0;if(v>=0)$('#boss i').style.transform=`scaleX(${v/200})`})}
function minimap(){const c=$('#map').getContext('2d'),s=6,W=g.w;c.clearRect(0,0,114,168);for(let j=0;j<g.h;j++)for(let i=0;i<W;i++){const k=j*W+i;if(!g.seen[k])continue;const v=g.solid[k];c.fillStyle=v===1?'#5d536b':v===2?'#ffc84a':'#2b2534';c.fillRect(i*s,j*s,s,s)}
  const dot=(x,z,col,r=6)=>{const k=Math.round(z/2)*W+Math.round(x/2);if(g.seen[k]){c.fillStyle=col;c.fillRect(x*3+3-r/2,z*3+3-r/2,r,r)}};for(const p of g.piles)dot(p.x,p.z,'#59e08a');for(const i of g.items)if(i.c==='K')dot(i.x,i.z,'#ffe08a',8);else if(i.c==='F')dot(i.x,i.z,'#ff8f7a',4);dot(g.exit.x,g.exit.z,'#7fd8ff',8);for(const h of g.heroes)if(!h.down)dot(h.x,h.z,h===g.L?'#fff':'#bbb',h===g.L?9:4)}
// ---- one-thumb stick: starts wherever the thumb lands, in the pad or on the picture ----
function drop(){if(stick&&stick.el)stick.el.remove();stick=null;zone.classList.remove('on');$('#nub').style.transform='';if(g&&g.L)g.L.in.x=g.L.in.z=0}
function down(e){if(mode!=='play'||stick)return;SND.start();const inPad=e.currentTarget===zone;stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};if(inPad)zone.classList.add('on');else{const r=app.getBoundingClientRect(),f=document.createElement('div');f.id='float';f.innerHTML='<i></i>';f.style.left=e.clientX-r.left+'px';f.style.top=e.clientY-r.top+'px';app.append(f);stick.el=f}try{e.currentTarget.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()}
function move(e){if(!stick||e.pointerId!==stick.id)return;const R=44;let dx=e.clientX-stick.x,dy=e.clientY-stick.y,l=Math.hypot(dx,dy);if(l>R*1.35){const k=1-R*1.35/l;stick.x+=dx*k;stick.y+=dy*k;dx=e.clientX-stick.x;dy=e.clientY-stick.y;l=Math.hypot(dx,dy)}
  const m=Math.max(0,Math.min(1,(l-5)/(R-12)));stick.dx=l?dx/l*m:0;stick.dy=l?dy/l*m:0;const c=Math.min(1,R/(l||1)),n=stick.el?stick.el.firstChild:$('#nub');n.style.transform=`translate(${dx*c*.8}px,${dy*c*.8}px)`;if(m>.3&&!moved){moved=true;$('#hint').hidden=true;store.set('seen',1)}}
const up=e=>{if(stick&&e.pointerId===stick.id)drop()};for(const el of[zone,field]){el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up)}
const magic=()=>{if(mode==='play'&&!g.potion())SND.play('miss',.5)},spec=()=>{if(mode==='play')g.L.in.special=true};
$('#magic').addEventListener('pointerdown',magic);$('#spec').addEventListener('pointerdown',spec);document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('gesturestart',e=>e.preventDefault());
// keyboard and a Bluetooth controller drive the same orders as the thumb
addEventListener('keydown',e=>{if(e.repeat)return;keys[e.key.toLowerCase()]=1;if(mode!=='play')return;if(e.key===' ')spec();if(e.key==='e')magic();if('1234'.includes(e.key))g.swap(e.key-1);if(e.key==='Escape')pause();if(/^Arrow| /.test(e.key))e.preventDefault()});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
let pb=[];function orders(){let x=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),z=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);if(stick){x=stick.dx;z=stick.dy}
  let p=null;try{p=[...navigator.getGamepads()].find(Boolean)}catch(e){}if(p){const a=p.axes,b=p.buttons.map(q=>q.pressed),hit=i=>b[i]&&!pb[i];if(Math.hypot(a[0],a[1])>.2){x=a[0];z=a[1]}if(b[12])z=-1;if(b[13])z=1;if(b[14])x=-1;if(b[15])x=1;if(hit(0))spec();if(hit(1)||hit(2))magic();for(const[i,d]of[[4,3],[5,1]])if(hit(i))for(let n=1,k=g.lead;n<4;n++){k=(k+d)%4;if(g.swap(k))break}if(hit(9))pause();pb=b}
  g.L.in.x=x;g.L.in.z=z}
// ---- what each event sounds like, and when the narrator speaks ----
const NAME=k=>HEROES[k].name;function heard(e){switch(e.e){
  case'swing':if(e.k==='witch')SND.zap(900,240,.16,e.mine?.1:.04,'triangle');else SND.play('swing',e.mine?.5:.18,e.k==='thief'?1.6:1);break;
  case'hit':if(e.crit&&e.mine){SND.play('crit',.6,1.1,.18);hitstop=.045}else SND.play('hit',e.mine?.5:.2,e.big?.85:1.05,.045);break;case'miss':if(e.mine)SND.play('miss',.5);break;
  case'kill':SND.play('die',.35,1.3,.07);break;case'hurt':if(e.mine)SND.play('hurt',.6,1,.12);break;case'crack':SND.play('block',.3,.8,.08);break;case'pilegone':SND.play('gate',.9);SND.play('die',.8,.8);break;case'barrel':SND.play('block',.6,.7);SND.play('hit',.5,.7);break;
  case'burst':SND.play('hex',.12,1.8,.15);break;case'foeshot':SND.zap(300,720,.2,.05,'sawtooth');break;
  case'take':if(e.c==='F'){SND.play('heal',.8);once('food')}else if(e.c==='P'){SND.play('level',.5,1.2);once('potion')}else if(e.c==='K'){SND.play('level',.7);once('key')}else SND.play('coin',e.c==='C'?1:.7,1,.08);break;
  case'special':SND.play({barb:'rage',pal:'heal',witch:'hex',thief:'swing'}[e.k],e.mine?.9:.4);break;case'potion':SND.play('fire',1,1.2);SND.play('gate',.8);break;case'door':SND.play('gate',.9,1.2);break;case'locked':SND.play('block',.7,.7);say('Locked. Find the key');SND.say('locked',1);break;
  case'say':SND.say(e.v,1);break;case'ambush':SND.play('growl',.8,1.2);break;case'low':if(e.mine){SND.say('low_'+e.k,2);say(`${NAME(e.k)} is fading. Find food`)}break;case'down':SND.say('down_'+e.k,3);SND.play('lose',.35);say(`${NAME(e.k)} has fallen`);break;
  case'king':SND.play('roar',1);break;case'leap':SND.play('growl',.9,.8);break;case'slam':SND.play('gate',1,.7);SND.play('hit',1,.5);break;case'summon':SND.play('roar',.8,1.15);break;case'kingswing':SND.play('swing',.8,.6);break;case'kingdead':SND.play('roar',1,.75);SND.play('fire',.9);break;
  case'exit':SND.say('exit',2);break;case'win':SND.play('win',1);SND.say('win',4);SND.music('map');break;case'lose':SND.play('lose',1);SND.say('lose',4);SND.music('map');break;case'swap':if(!e.forced)SND.play('tap',.8,1.2);break}}
const told={};function once(k){if(!told[k]){told[k]=1;SND.say(k,1)}}
// ---- loop ----
let mm=0;function loop(n){requestAnimationFrame(loop);if(window.__hold)return;const raw=(n-T0)/1000;T0=n;step(Math.min(.05,raw),raw)}
function step(dt,raw=dt){t+=dt;
  if(mode==='play'){orders();if(hitstop>0)hitstop-=dt;else{acc+=dt;let k=0;while(acc>=1/60&&k++<3){g.update(1/60);acc-=1/60}if(acc>1/30)acc=0}
    for(const e of g.ev){V.event(e);heard(e)}g.ev=[];hud();if((mm-=dt)<0){mm=.2;minimap()}
    if(g.over===2){mode='wait';drop();setTimeout(boons,700)}else if(g.over){const w=g.over>0;mode='wait';drop();setTimeout(()=>finish(w),w?1500:1800)}
    if(raw<.2){frames++;if(raw>.027)slowN++;if(frames>=90){if(slowN>45)V.slow();frames=slowN=0}}}
  if(mode!=='pause'&&mode!=='load')V.draw(dt,t)}
show(`<h1>Bonehall</h1><p>Waking the dead</p><div id="load"><i></i></div>`);
V.init($('#cv'),$('#fx'),p=>{const i=$('#load i');if(i)i.style.width=p*100+'%'}).then(()=>{for(const k of ORDER)faces[k]=V.portrait(k);mode='title';title();document.fonts.ready.then(fitWords);requestAnimationFrame(loop);window.__ready=1}).catch(e=>{console.error(e);show(`<h1>Bonehall</h1><p>The 3D picture could not start on this device. Reload to try again.</p>`)});
window.__t={get g(){return g},get mode(){return mode},step,V,play:(k,f)=>{const n=new Game(k,7);moved=true;if(f)n.load(f);play(n)},boons,finish,pause,title,hud,minimap};
