// Bonehall rules. No drawing in here, so a second player, a controller or a server can drive the same game:
// every hero takes its orders from hero.in={x,z,special}, whoever fills it in.
if(typeof module!=='undefined')Object.assign(globalThis,require('./data.js'));
const CS=2; // one map square is 2 units
class Game{
  constructor(leader='barb',seed=Date.now()){
    this.seed=seed>>>0||1;this.ev=[];this.t=0;this.floor=0;this.score=0;this.gold=0;this.kills=0;this.crits=0;this.potions=1;this.keys=0;this.boons=[];this.over=0;
    this.B={might:1,haste:1,luck:0,fury:1,focus:1,magic:1};
    this.heroes=ORDER.map(k=>({k,def:HEROES[k],hp:HEROES[k].hp,max:HEROES[k].hp,x:0,z:0,vx:0,vz:0,f:Math.PI,cd:0,act:'',actT:0,sp:0,spT:0,inv:0,down:false,in:{x:0,z:0,special:false},hurt:0,low:false,stuck:0}));
    this.lead=ORDER.indexOf(leader);this.load(0);
  }
  rnd(){let t=this.seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
  emit(e,o){this.ev.push(Object.assign({e},o))}
  get L(){return this.heroes[this.lead]}
  load(n){
    this.floor=n;const F=FLOORS[n],rows=F.map.trim().split('\n');this.h=rows.length;this.w=rows[0].length;
    this.solid=new Uint8Array(this.w*this.h);this.cell=rows;this.mobs=[];this.shots=[];this.items=[];this.piles=[];this.props=[];this.doors=[];this.sleepers=[];this.boss=null;this.exit=null;this.keys=0;this.seen=new Uint8Array(this.w*this.h);this.ft=0;this.wait=0;this.said={};this.slams=[];
    let S;
    rows.forEach((r,j)=>{for(let i=0;i<this.w;i++){const c=r[i],k=j*this.w+i,x=i*CS,z=j*CS;
      if(c==='#')this.solid[k]=1;else if(c==='D'){this.solid[k]=2;this.doors.push({i,j,x,z,open:false,vert:rows[j-1][i]==='#'})}
      else if(c==='S')S={x,z};else if(c==='E')this.exit={x,z,open:!F.map.includes('X')};
      else if('KFGCP'.includes(c))this.items.push({c,x,z,t:0});
      else if(PILES[c]){const d=PILES[c];this.solid[k]=4;this.piles.push({x,z,i,j,d,c,hp:d.hp*(1+.25*n),max:d.hp*(1+.25*n),t:1,hit:0})}
      else if(c==='o'){this.solid[k]=3;this.props.push({x,z,i,j,hp:1})}
      else if(c==='s')this.sleepers.push({x,z,kind:n?'rogue':'minion',n:7});else if(c==='W')this.spawn('warrior',x,z,false);
      else if(c==='X'){this.boss=this.spawn('king',x,z,false);this.boss.sleep=true}}});
    const o=[[0,0],[-1.1,1],[1.1,1],[0,1.9]];let q=1;
    this.heroes.forEach((h,i)=>{const p=i===this.lead?o[0]:o[q++];h.x=S.x+p[0];h.z=S.z+p[1]*.5;h.vx=h.vz=0;h.f=Math.PI;h.act='';h.inv=1.5;h.sp=0;h.spT=0;if(n){if(h.down){h.down=false;h.hp=h.max*.5}else h.hp=Math.min(h.max,h.hp+h.max*.2)}h.low=false});
    this.flow=new Int16Array(this.w*this.h);this.lflow=new Int16Array(this.w*this.h);this.flows();this.emit('floor',{n});
  }
  at(x,z){const i=Math.round(x/CS),j=Math.round(z/CS);return i<0||j<0||i>=this.w||j>=this.h?1:this.solid[j*this.w+i]}
  bfs(D,src){D.fill(9999);const q=[];for(const s of src){const i=Math.round(s.x/CS),j=Math.round(s.z/CS),k=j*this.w+i;if(D[k]){D[k]=0;q.push(k)}}for(let a=0;a<q.length;a++){const k=q[a],d=D[k]+1;for(const s of[1,-1,this.w,-this.w]){const m=k+s;if(!this.solid[m]&&D[m]>d){D[m]=d;q.push(m)}}}}
  flows(){this.bfs(this.flow,this.heroes.filter(h=>!h.down&&!(h.inv>0&&h.k==='thief'&&h.spT>0)));this.bfs(this.lflow,[this.L]);
    const L=this.L,li=Math.round(L.x/CS),lj=Math.round(L.z/CS);for(let j=lj-4;j<=lj+4;j++)for(let i=li-4;i<=li+4;i++)if(i>=0&&j>=0&&i<this.w&&j<this.h){const k=j*this.w+i;if(this.lflow[k]<7)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(this.seen[k+b*this.w+a]===0)this.seen[k+b*this.w+a]=1}}
  dist(D,x,z){return D[Math.round(z/CS)*this.w+Math.round(x/CS)]}
  step(D,x,z){ // direction downhill on a distance field
    const i=Math.round(x/CS),j=Math.round(z/CS),w=this.w,k=j*w+i;let b=D[k],bi=0,bj=0;
    for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){if(!di&&!dj)continue;if(di&&dj&&(this.solid[k+di]||this.solid[k+dj*w]))continue;const d=D[k+dj*w+di]+(di&&dj?.4:0);if(d<b){b=d;bi=di;bj=dj}}
    if(!bi&&!bj)return null;const tx=(i+bi)*CS-x,tz=(j+bj)*CS-z,l=Math.hypot(tx,tz)||1;return[tx/l,tz/l]}
  los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.5);for(let i=1;i<n;i++){const s=this.at(ax+(bx-ax)*i/n,az+(bz-az)*i/n);if(s===1||s===2)return false}return true}
  slide(o,r){ // push a circle out of solid squares
    const ci=Math.round(o.x/CS),cj=Math.round(o.z/CS);
    for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){const s=i<0||j<0||i>=this.w||j>=this.h?1:this.solid[j*this.w+i];if(!s)continue;const h=s>2?.68:1,x=i*CS,z=j*CS,nx=Math.max(x-h,Math.min(o.x,x+h)),nz=Math.max(z-h,Math.min(o.z,z+h)),dx=o.x-nx,dz=o.z-nz,d=dx*dx+dz*dz;
      if(d>=r*r)continue;if(d>1e-6){const l=Math.sqrt(d);o.x=nx+dx/l*r;o.z=nz+dz/l*r}else{const ax=o.x-x,az=o.z-z;if(Math.abs(ax)>Math.abs(az))o.x=x+Math.sign(ax||1)*(h+r);else o.z=z+Math.sign(az||1)*(h+r)}}}
  spawn(kind,x,z,rise=true){const d=MOBS[kind],hp=d.hp*(kind==='king'?1:1+.3*this.floor),m={kind,d,x,z,vx:0,vz:0,kx:0,kz:0,hp,max:hp,f:0,cd:.4+this.rnd()*.6,act:rise?'spawn':'',actT:rise?.75:0,flash:0,ice:0,id:this.nid=(this.nid||0)+1,ph:this.rnd()};this.mobs.push(m);return m}
  ring(p,kind,n){for(let i=0,k=0;i<n*3&&k<n;i++){const a=i*2.4,q=1.6+Math.sqrt(i)*.55,x=p.x+Math.sin(a)*q,z=p.z+Math.cos(a)*q;if(!this.at(x,z)&&this.los(p.x,p.z,x,z)){this.spawn(kind,x,z);k++}}}
  swap(i){const h=this.heroes[i];if(h.down||i===this.lead||this.over)return false;this.L.in.x=this.L.in.z=0;this.lead=i;this.flows();this.emit('swap',{k:h.k});return true}
  // damage to monsters. d20: 1 misses, high rolls crit.
  strike(h,m,mult=1,o={}){if(h!==this.L)mult*=.6; // friends help, you carry
   
    const roll=1+Math.floor(this.rnd()*20),crit=roll>=h.def.crit-this.B.luck,mine=h===this.L;
    if(roll===1&&!o.sure){this.emit('miss',{x:m.x,z:m.z,mine});return}
    const dmg=Math.round(h.def.dmg*this.B.might*mult*(crit?2.5:1)*(.88+this.rnd()*.24));if(crit&&mine)this.crits++;this.wound(m,dmg,{crit,mine,fx:h.k,from:h,knock:o.knock??h.def.knock??1.5})}
  wound(m,dmg,o={}){
    if(m.dead)return;m.hp-=dmg;m.flash=1;this.emit('hit',{x:m.x,z:m.z,dmg,crit:o.crit,mine:o.mine,fx:o.fx,big:m.d.r>.5,kind:m.kind});
    if(o.from&&m.kind!=='king'){const dx=m.x-o.from.x,dz=m.z-o.from.z,l=Math.hypot(dx,dz)||1,k=(o.knock||0)*(m.kind==='warrior'?.35:1)*(o.crit?1.5:1);m.kx+=dx/l*k;m.kz+=dz/l*k}
    if(m.hp<=0){m.dead=true;m.act='die';m.actT=0;this.kills++;this.score+=m.d.pts;this.emit('kill',{x:m.x,z:m.z,kind:m.kind});
      if(m.kind==='king'){this.exit.open=true;this.score+=1000;for(const q of this.mobs)if(!q.dead){q.hp=0;q.dead=true;q.act='die';q.actT=0}for(const p of this.piles)p.hp=0;this.piles=[];this.emit('kingdead',{x:m.x,z:m.z});this.wait=3.2;this.won=true}
      else if(m.kind==='warrior')this.items.push({c:'C',x:m.x,z:m.z,t:0});else if(this.rnd()<.03)this.items.push({c:this.rnd()<.75?'G':'F',x:m.x,z:m.z,t:0})}}
  crack(p,dmg){p.hp-=dmg;p.hit=1;this.emit('crack',{x:p.x,z:p.z});if(p.hp<=0){this.piles=this.piles.filter(q=>q!==p);this.solid[p.j*this.w+p.i]=0;this.score+=250;this.emit('pilegone',{p,x:p.x,z:p.z});this.flows()}}
  smash(p){if(p.hp<=0)return;p.hp=0;this.props=this.props.filter(q=>q!==p);this.solid[p.j*this.w+p.i]=0;this.emit('barrel',{p,x:p.x,z:p.z});const r=this.rnd();if(r<.45)this.items.push({c:'G',x:p.x,z:p.z,t:0});else if(r<.62)this.items.push({c:'F',x:p.x,z:p.z,t:0});else if(r<.7)this.items.push({c:'P',x:p.x,z:p.z,t:0});this.flows()}
  hurt(h,dmg,src){
    if(h.down||h.inv>0||this.over)return;if(h!==this.L)dmg*=.4;dmg*=h.def.armor||1;dmg=Math.round(dmg*2.3*(1+.3*this.floor)*(.85+this.rnd()*.3));h.hp-=dmg;h.hurt=1;this.emit('hurt',{x:h.x,z:h.z,dmg,k:h.k,mine:h===this.L});this.check(h)}
  check(h){
    if(h.hp<h.max*.25&&!h.low&&h.hp>0){h.low=true;this.emit('low',{k:h.k,mine:h===this.L})}if(h.hp>h.max*.35)h.low=false;
    if(h.hp<=0&&!h.down){h.hp=0;h.down=true;h.act='die';h.actT=0;h.in.x=h.in.z=0;this.emit('down',{k:h.k,x:h.x,z:h.z});
      if(h===this.L){let b=-1;this.heroes.forEach((q,i)=>{if(!q.down&&(b<0||q.hp/q.max>this.heroes[b].hp/this.heroes[b].max))b=i});if(b<0){this.over=-1;this.emit('lose')}else{this.lead=b;this.L.inv=1.2;this.flows();this.emit('swap',{k:this.L.k,forced:true})}}}}
  potion(){if(!this.potions||this.over||this.wait)return false;this.potions--;const L=this.L,pw=(L.def.magic||1)*this.B.magic;this.emit('potion',{x:L.x,z:L.z});for(const m of this.mobs)if(!m.dead&&!m.sleep&&Math.hypot(m.x-L.x,m.z-L.z)<13)this.wound(m,Math.round((m.kind==='king'?230:130)*pw),{mine:true,fx:'magic',from:L,knock:6});for(const p of [...this.piles])if(Math.hypot(p.x-L.x,p.z-L.z)<11)this.crack(p,70*pw);this.shots=this.shots.filter(s=>!s.foe);return true}
  special(h){
    if(h.sp>0||h.down||this.over||this.wait)return false;h.sp=h.def.cool*this.B.focus;h.act='spc';h.actT=0;this.emit('special',{k:h.k,x:h.x,z:h.z,mine:h===this.L});
    if(h.k==='barb')h.spT=2.2;
    if(h.k==='pal'){h.spT=.8;for(const q of this.heroes)if(!q.down){const a=Math.round(q.max*.22);q.hp=Math.min(q.max,q.hp+a);this.emit('heal',{x:q.x,z:q.z,n:a,k:q.k});this.check(q)}for(const m of this.mobs)if(!m.dead&&Math.hypot(m.x-h.x,m.z-h.z)<4.5){this.strike(h,m,1.2,{sure:true,knock:9})}}
    if(h.k==='witch'){h.spT=.7;for(const m of this.mobs)if(!m.dead&&!m.sleep&&Math.hypot(m.x-h.x,m.z-h.z)<8.5){m.ice=m.kind==='king'?1.4:3.6;this.strike(h,m,.8,{sure:true,knock:0})}}
    if(h.k==='thief'){h.spT=3;h.inv=3;for(let i=0;i<14;i++){const a=i/14*Math.PI*2;this.shoot(h,a,{mult:1.8,pierce:3})}this.flows()}
    return true}
  shoot(h,a,o={}){const d=h.def,s=d.shot;this.shots.push({x:h.x+Math.sin(a)*.5,z:h.z+Math.cos(a)*.5,vx:Math.sin(a)*s,vz:Math.cos(a)*s,t:0,life:(d.range+2)/s,by:h,k:h.k,mult:o.mult||1,pierce:o.pierce||0,hit:new Set()})}
  target(h){
    const R=h.def.range||h.def.reach+.35;let b=null,bd=1e9;
    for(const m of this.mobs){if(m.dead||m.sleep||m.act==="spawn"&&m.actT<1.1)continue;const d=Math.hypot(m.x-h.x,m.z-h.z)-m.d.r;if(d<R&&d<bd&&this.los(h.x,h.z,m.x,m.z)){b=m;bd=d}}
    if(!b)for(const p of this.piles){const d=Math.hypot(p.x-h.x,p.z-h.z)-.7;if(d<R&&d<bd&&this.los(h.x,h.z,p.x,p.z)){b=p;bd=d}}
    if(!b)for(const p of this.props){const d=Math.hypot(p.x-h.x,p.z-h.z)-.7;if(d<(h.def.range?3:R)&&d<bd&&h===this.L){b=p;bd=d}}
    return b}
  heroTick(h,i,dt){
    h.sp=Math.max(0,h.sp-dt);h.inv=Math.max(0,h.inv-dt);h.hurt=Math.max(0,h.hurt-dt*4);h.cd-=dt;h.actT+=dt;if(h.down)return;
    if(h.spT>0){h.spT-=dt;if(h.k==='barb'){h.whirl=(h.whirl||0)-dt;if(h.whirl<=0){h.whirl=.2;for(const m of this.mobs)if(!m.dead&&!m.sleep&&Math.hypot(m.x-h.x,m.z-h.z)<2.9+m.d.r)this.strike(h,m,.85,{knock:3});for(const p of [...this.piles])if(Math.hypot(p.x-h.x,p.z-h.z)<3.2)this.crack(p,h.def.dmg*.8);for(const p of [...this.props])if(Math.hypot(p.x-h.x,p.z-h.z)<2.8)this.smash(p)}}if(h.spT<=0){if(h.act==='spc')h.act='';if(h.k==='thief')this.flows()}}
    if(i!==this.lead)this.ally(h,i,dt);else if(h.in.special){this.special(h);h.in.special=false}
    let l=Math.hypot(h.in.x,h.in.z),mx=h.in.x,mz=h.in.z;if(l>1){mx/=l;mz/=l;l=1}const sp=h.def.speed*this.B.haste*(h.boost||1)*(h.k==='thief'&&h.spT>0?1.25:1),ac=1-Math.exp(-dt*14);h.vx+=(mx*sp-h.vx)*ac;h.vz+=(mz*sp-h.vz)*ac;h.x+=h.vx*dt;h.z+=h.vz*dt;this.slide(h,.5);h.mv=l;
    if(h===this.L&&l>.1)for(const d of this.doors)if(!d.open&&Math.hypot(d.x-h.x,d.z-h.z)<2.1){if(this.keys>0){this.keys--;d.open=true;this.solid[d.j*this.w+d.i]=0;this.score+=100;this.emit('door',{d,x:d.x,z:d.z});this.flows()}else if(!(d.nag>this.t)){d.nag=this.t+6;this.emit('locked',{x:d.x,z:d.z})}}
    const T=this.target(h);
    if(T&&h.cd<=0&&!(h.k==='barb'&&h.spT>0)){h.cd=h.def.rate*this.B.fury;h.act=(h.n=(h.n||0)+1)%2?'atk':'atk2';h.actT=0;h.pend=.13;h.aim=T;this.emit('swing',{k:h.k,mine:h===this.L})}
    if(h.pend>0){h.pend-=dt;if(h.pend<=0)this.land(h)}
    let ta=null;if(h.aim&&h.actT<.4&&(h.act==='atk'||h.act==='atk2'))ta=Math.atan2(h.aim.x-h.x,h.aim.z-h.z);else if(l>.08)ta=Math.atan2(mx,mz);if(ta!==null){let d=ta-h.f;d=Math.atan2(Math.sin(d),Math.cos(d));h.f+=d*(1-Math.exp(-dt*18))}
    if((h.act==='atk'||h.act==='atk2')&&h.actT>.46)h.act='';
    if(h===this.L)for(const it of this.items)if(it.t>.25&&Math.hypot(it.x-h.x,it.z-h.z)<1.15)this.take(h,it)
    if(h!==this.L)for(const it of this.items)if((it.c==='G'||it.c==='C'||it.c==='K')&&it.t>.25&&Math.hypot(it.x-h.x,it.z-h.z)<1)this.take(h,it);
    if(this.items.some(q=>q.got))this.items=this.items.filter(q=>!q.got)}
  land(h){const T=h.aim;if(h.def.range){this.shoot(h,Math.atan2(T.x-h.x,T.z-h.z));return}
    const a=Math.atan2(T.x-h.x,T.z-h.z);this.emit('slash',{x:h.x,z:h.z,a,k:h.k,r:h.def.reach});
    const inArc=(o,r)=>{const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz);if(d>h.def.reach+r+.3)return false;let q=Math.atan2(dx,dz)-a;q=Math.abs(Math.atan2(Math.sin(q),Math.cos(q)));return q<h.def.arc||d<.8};
    for(const m of this.mobs)if(!m.dead&&!m.sleep&&inArc(m,m.d.r))this.strike(h,m);
    for(const p of [...this.piles])if(inArc(p,.7))this.crack(p,h.def.dmg*this.B.might*(h===this.L?1:.5));for(const p of [...this.props])if(p===T&&inArc(p,.7))this.smash(p)}
  take(h,it){
    if(it.c==='F'&&h.hp>h.max*.97)return;it.got=true;const o={c:it.c,x:it.x,z:it.z};
    if(it.c==='K')this.keys++;if(it.c==='P')this.potions=Math.min(9,this.potions+1);if(it.c==='G'){o.n=100;this.gold+=100;this.score+=100}if(it.c==='C'){o.n=500;this.gold+=500;this.score+=500}
    if(it.c==='F'){o.n=Math.round(Math.min(h.max-h.hp,h.max*.3));h.hp+=o.n;this.check(h)}this.emit('take',o)}
  ally(h,i,dt){ // friends fight near you and never wander off
    const L=this.L,dl=Math.hypot(L.x-h.x,L.z-h.z),far=this.dist(this.lflow,h.x,h.z);h.in.x=h.in.z=0;h.boost=dl>6?1.5:1;
    if(far>9||dl>13){h.lost=(h.lost||0)+dt;if(h.lost>1.2){this.emit('blink',{x:h.x,z:h.z});h.x=L.x;h.z=L.z;h.inv=.6;h.lost=0;this.emit('blink',{x:h.x,z:h.z});return}}else h.lost=0;
    let T=null,bd=1e9;if(dl<8)for(const m of this.mobs){if(m.dead||m.sleep)continue;const d=Math.hypot(m.x-h.x,m.z-h.z),e=Math.hypot(m.x-L.x,m.z-L.z);if(d<8.5&&e<8.5&&d+e*.4<bd&&this.los(h.x,h.z,m.x,m.z)){T=m;bd=d+e*.4}}
    if(!T&&dl<7)for(const p of this.piles){const d=Math.hypot(p.x-h.x,p.z-h.z);if(d<7&&d<bd&&this.los(h.x,h.z,p.x,p.z)){T=p;bd=d}}
    const slam=this.slams.find(s=>Math.hypot(s.x-h.x,s.z-h.z)<s.r+.6);
    if(slam){const dx=h.x-slam.x||.1,dz=h.z-slam.z,q=Math.hypot(dx,dz);h.in.x=dx/q;h.in.z=dz/q}
    else if(T){const dx=T.x-h.x,dz=T.z-h.z,d=Math.hypot(dx,dz)||1,want=h.def.range?5.5:h.def.reach*.75+(T.d?.r||.6);if(d>want+.3){h.in.x=dx/d;h.in.z=dz/d}else if(h.def.range&&d<3.2){h.in.x=-dx/d*.8;h.in.z=-dz/d*.8}
      const n=this.mobs.filter(m=>!m.dead&&Math.hypot(m.x-h.x,m.z-h.z)<5).length;if(h.sp<=0&&(h.k==='pal'?this.heroes.some(q=>!q.down&&q.hp<q.max*.5):h.k==='thief'?n>5||h.hp<h.max*.3:n>5))this.special(h)}
    else{const A=[[-2,1.4],[2,1.4],[0,2.9],[0,2.3]][i],c=Math.cos(L.f),s=Math.sin(L.f),gx=L.x+A[0]*c-A[1]*s,gz=L.z-A[0]*s-A[1]*c,ok=this.at(gx,gz)===0&&this.los(h.x,h.z,gx,gz),d=Math.hypot(gx-h.x,gz-h.z);
      if(ok){if(d>.5){const q=Math.min(1,d/1.6);h.in.x=(gx-h.x)/d*q;h.in.z=(gz-h.z)/d*q}}else if(dl>2){const v=this.los(h.x,h.z,L.x,L.z)?[(L.x-h.x)/dl,(L.z-h.z)/dl]:this.step(this.lflow,h.x,h.z);if(v){h.in.x=v[0];h.in.z=v[1]}}}
    for(const q of this.heroes)if(q!==h&&!q.down){const dx=h.x-q.x,dz=h.z-q.z,d=Math.hypot(dx,dz);if(d<1.5){const p=(1.5-d)*(q===this.L?.16:.09);h.x+=(dx/(d||1)||.5)*p;h.z+=(dz/(d||1))*p}}}
  mobTick(m,dt){
    m.actT+=dt;m.flash=Math.max(0,m.flash-dt*7);if(m.dead)return;if(m.kind==='king'&&m.sleep){if(this.los(m.x,m.z,this.L.x,this.L.z)&&Math.hypot(m.x-this.L.x,m.z-this.L.z)<12){m.sleep=false;m.act='taunt';m.actT=0;m.cd=1.5;this.emit('king',{})}return}
    if(m.ice>0){m.ice-=dt;m.actT-=dt;return}
    m.x+=m.kx*dt;m.z+=m.kz*dt;const k=Math.exp(-dt*9);m.kx*=k;m.kz*=k;if(m.act==='spawn'){if(m.actT<1.75)return;m.act=''}
    let T=null,bd=1e9;for(const h of this.heroes){if(h.down||h.k==='thief'&&h.spT>0)continue;const d=Math.hypot(h.x-m.x,h.z-m.z)*(h===this.L?1:1.08);if(d<bd){bd=d;T=h}}
    m.cd-=dt;const fl=this.dist(this.flow,m.x,m.z);let mx=0,mz=0;if(m.kind==='king'){this.king(m,T,bd,dt);return}
    if(T&&fl<13){const see=bd<9&&this.los(m.x,m.z,T.x,T.z);
      if(see&&bd<m.d.reach+(m.d.shot?0:m.d.r)){if(m.cd<=0&&m.act!=='atk'){m.act='atk';m.actT=0;m.cd=m.d.rate*(.9+this.rnd()*.3);m.pend=m.d.shot?.35:.3;m.aim=T}if(m.d.shot&&bd<3.5){mx=(m.x-T.x)/bd*.7;mz=(m.z-T.z)/bd*.7}}
      else if(see){mx=(T.x-m.x)/bd;mz=(T.z-m.z)/bd}else{const v=this.step(this.flow,m.x,m.z);if(v){mx=v[0];mz=v[1]}}
      if(m.pend>0){m.pend-=dt;mx*=.2;mz*=.2;if(m.pend<=0){const a=m.aim,d=Math.hypot(a.x-m.x,a.z-m.z);if(m.d.shot){const q=Math.atan2(a.x-m.x,a.z-m.z);this.shots.push({x:m.x,z:m.z,vx:Math.sin(q)*m.d.shot,vz:Math.cos(q)*m.d.shot,t:0,life:1.6,foe:true,k:'mage',dmg:m.d.dmg});this.emit('foeshot',{x:m.x,z:m.z})}else if(d<m.d.reach+m.d.r+.5)this.hurt(a,m.d.dmg,m)}}
      const fa=see&&T?Math.atan2(T.x-m.x,T.z-m.z):mx||mz?Math.atan2(mx,mz):m.f;let q=fa-m.f;q=Math.atan2(Math.sin(q),Math.cos(q));m.f+=q*Math.min(1,dt*9)}
    if(m.act==='atk'&&m.actT>.7)m.act='';const ac=1-Math.exp(-dt*8);m.vx+=(mx*m.d.speed-m.vx)*ac;m.vz+=(mz*m.d.speed-m.vz)*ac;m.x+=m.vx*dt;m.z+=m.vz*dt;m.mv=Math.hypot(m.vx,m.vz)}
  king(m,T,bd,dt){
    if(!T)return;const fz=m.hp/m.max;m.st=m.st||0;const turn=()=>{let q=Math.atan2(T.x-m.x,T.z-m.z)-m.f;q=Math.atan2(Math.sin(q),Math.cos(q));m.f+=q*Math.min(1,dt*5)};
    if(m.act==='taunt'){turn();if(m.actT>1.1)m.act='';m.mv=0;return}
    if(m.act==='jump'){const p=Math.min(1,m.actT/.95);m.x=m.jx+(m.tx-m.jx)*p;m.z=m.jz+(m.tz-m.jz)*p;m.lift=Math.sin(p*Math.PI)*2.2;if(p>=1){m.lift=0;m.act='rest';m.actT=0;this.emit('slam',{x:m.x,z:m.z});for(const h of this.heroes)if(Math.hypot(h.x-m.x,h.z-m.z)<3.9)this.hurt(h,m.d.dmg*1.35,m)}return}
    if(m.act==='rest'){m.mv=0;if(m.actT>.9)m.act='';return}
    const want=fz<.3?3:fz<.55?2:fz<.8?1:0;if(m.st<want){m.st++;m.act='taunt';m.actT=0;this.emit('summon',{x:m.x,z:m.z});for(let i=0;i<5+m.st*2;i++){const a=i/(5+m.st*2)*6.283;const x=m.x+Math.sin(a)*4,z=m.z+Math.cos(a)*4;if(!this.at(x,z)&&this.los(m.x,m.z,x,z))this.spawn(i%3===2?'rogue':'minion',x,z)}return}
    m.leap=(m.leap??4)-dt;turn();
    if(m.leap<=0){m.leap=fz<.5?4.2:6;const L=this.L.down?T:this.L;m.act='jump';m.actT=0;m.jx=m.x;m.jz=m.z;m.tx=L.x;m.tz=L.z;this.slams.push({x:L.x,z:L.z,r:3.9,t:0,life:.95});this.emit('leap',{x:m.x,z:m.z});return}
    let mv=0;if(m.pend>0){m.pend-=dt;if(m.pend<=0)for(const h of this.heroes){const dx=h.x-m.x,dz=h.z-m.z;let q=Math.atan2(dx,dz)-m.f;q=Math.abs(Math.atan2(Math.sin(q),Math.cos(q)));if(Math.hypot(dx,dz)<m.d.reach+.6&&q<1.2)this.hurt(h,m.d.dmg,m)}}
    else if(bd<m.d.reach){if(m.cd<=0){m.act='atk';m.actT=0;m.pend=.38;m.cd=m.d.rate;this.emit('kingswing',{x:m.x,z:m.z})}}
    else mv=1;if(m.act==='atk'&&m.actT>.9)m.act='';if(mv){const s=m.d.speed*(fz<.5?1.3:1);m.x+=(T.x-m.x)/bd*s*dt;m.z+=(T.z-m.z)/bd*s*dt}m.mv=mv*2;this.slide(m,1)}
  update(dt){
    if(this.over)return;this.t+=dt;if((this.ft-=dt)<=0){this.ft=.22;this.flows()}
    if(this.wait>0){this.wait-=dt;if(this.wait<=0){this.wait=0;if(this.won){this.over=1;this.score+=this.heroes.filter(h=>!h.down).length*500;this.emit('win')}}}
    const L=this.L;L.hp-=dt*1.0;this.check(L); // the dungeon drains whoever leads
    this.heroes.forEach((h,i)=>this.heroTick(h,i,dt));if(this.over)return;
    const live=this.mobs.filter(m=>!m.dead).length;
    for(const p of this.piles){p.hit=Math.max(0,p.hit-dt*6);const f=Math.min(...[1,-1,this.w,-this.w].map(s=>this.flow[p.j*this.w+p.i+s]));if(f<9){if(!p.woke){p.woke=1;this.ring(p,p.d.kind,Math.round(p.d.cap*.55)+this.floor*2)}if(!this.said.pile){this.said.pile=1;this.emit('say',{v:'pile'})}p.t-=dt;if(p.t<=0&&live<85){p.t=p.d.every*(.85+this.rnd()*.3);const near=this.mobs.filter(m=>!m.dead&&m.kind===p.d.kind&&Math.hypot(m.x-p.x,m.z-p.z)<12).length;if(near<p.d.cap+this.floor*3){for(let q=0;q<8;q++){const a=this.rnd()*6.283,x=p.x+Math.sin(a)*1.7,z=p.z+Math.cos(a)*1.7;if(!this.at(x,z)&&this.los(p.x,p.z,x,z)){this.spawn(p.d.kind,x,z);this.emit('spawn',{x,z});break}}}}}}
    for(const s of this.sleepers)if(!s.up&&this.dist(this.lflow,s.x,s.z)<4){s.up=true;for(let i=0;i<s.n+this.floor;i++){const a=i*2.4,q=.6+Math.sqrt(i)*.75,x=s.x+Math.sin(a)*q,z=s.z+Math.cos(a)*q;if(!this.at(x,z))this.spawn(s.kind,x,z)}this.emit('ambush',{x:s.x,z:s.z})}
    for(const m of this.mobs)this.mobTick(m,dt);
    const M=this.mobs;for(let i=0;i<M.length;i++){const a=M[i];if(a.dead)continue;if(a.act!=='jump'&&a.kind!=='king')for(let j=i+1;j<M.length;j++){const b=M[j];if(b.dead)continue;const dx=b.x-a.x,dz=b.z-a.z,r=a.d.r+b.d.r,d=dx*dx+dz*dz;if(d<r*r){const l=Math.sqrt(d)||.01,p=(r-l)*.35;const w=b.kind==='king'?1.8:1;a.x-=dx/l*p*w;a.z-=dz/l*p*w;if(w===1){b.x+=dx/l*p;b.z+=dz/l*p}}}
      for(const h of this.heroes)if(!h.down){const dx=a.x-h.x,dz=a.z-h.z,r=a.d.r+.42,d=dx*dx+dz*dz;if(d<r*r&&a.act!=='jump'){const l=Math.sqrt(d)||.01,p=r-l,k=a.kind==='king'?0:.7;a.x+=dx/l*p*k;a.z+=dz/l*p*k;h.x-=dx/l*p*(1-k)*.6;h.z-=dz/l*p*(1-k)*.6}}
      if(a.kind!=='king')this.slide(a,a.d.r)}
    for(const h of this.heroes)if(!h.down)this.slide(h,.5);
    this.mobs=M.filter(m=>!m.dead||m.actT<(m.kind==='king'?6:1.5));
    for(const s of this.shots){s.t+=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;const c=this.at(s.x,s.z);if(s.t>s.life||c===1||c===2){s.gone=true;if(s.t<=s.life)this.emit('fizz',{x:s.x,z:s.z,k:s.k});continue}
      if(s.foe){for(const h of this.heroes)if(!h.down&&Math.hypot(h.x-s.x,h.z-s.z)<.6){this.hurt(h,s.dmg);s.gone=true;this.emit('fizz',{x:s.x,z:s.z,k:s.k});break}continue}
      for(const m of M)if(!m.dead&&!m.sleep&&!s.hit.has(m)&&Math.hypot(m.x-s.x,m.z-s.z)<m.d.r+.35){s.hit.add(m);this.strike(s.by,m,s.mult,{knock:s.k==='witch'?3:1.5});if(s.by.def.splash){this.emit('burst',{x:s.x,z:s.z});for(const q of M)if(q!==m&&!q.dead&&!q.sleep&&Math.hypot(q.x-s.x,q.z-s.z)<s.by.def.splash+q.d.r)this.strike(s.by,q,.5,{knock:2})}if(!s.pierce--){s.gone=true;break}}
      if(!s.gone&&c===4){const p=this.piles.find(p=>Math.hypot(p.x-s.x,p.z-s.z)<1.1);if(p){this.crack(p,s.by.def.dmg*this.B.might*(s.by===this.L?1:.5));s.gone=true}}
      if(!s.gone&&c===3){const p=this.props.find(p=>Math.hypot(p.x-s.x,p.z-s.z)<1);if(p){this.smash(p);s.gone=true}}}
    this.shots=this.shots.filter(s=>!s.gone);for(const s of this.slams)s.t+=dt;this.slams=this.slams.filter(s=>s.t<s.life);for(const it of this.items)it.t+=dt;
    if(!this.said.swarm&&live>14){this.said.swarm=1;this.emit('say',{v:'swarm'})}
    const E=this.exit;if(E.open&&!this.won&&Math.hypot(E.x-L.x,E.z-L.z)<1.3){this.over=2;this.score+=500;this.emit('exit',{})}
  }
  offer(){const a=BOONS.filter(b=>!this.boons.includes(b.id)),o=[];while(o.length<3&&a.length)o.push(a.splice(Math.floor(this.rnd()*a.length),1)[0]);return o}
  boon(id){this.boons.push(id);const B=this.B;if(id==='might')B.might*=1.25;if(id==='haste')B.haste*=1.12;if(id==='luck')B.luck+=3;if(id==='fury')B.fury*=.8;if(id==='focus')B.focus*=.65;if(id==='magic'){this.potions+=2;B.magic*=1.4}if(id==='heart')for(const h of this.heroes){h.max+=150;if(!h.down)h.hp+=150}}
  next(){this.over=0;this.load(this.floor+1)}
  save(){return{floor:this.floor,lead:this.lead,score:this.score,gold:this.gold,kills:this.kills,crits:this.crits,potions:this.potions,boons:this.boons,B:this.B,t:this.t,h:this.heroes.map(h=>[h.hp,h.max,h.down])}}
  static resume(s){const g=new Game(ORDER[s.lead]);for(const k of['score','gold','kills','crits','potions','boons','B','t'])g[k]=s[k];g.ev=[];g.load(s.floor);g.heroes.forEach((h,i)=>{[h.hp,h.max]=s.h[i]});return g}
}
if(typeof module!=='undefined')module.exports={Game,CS};
