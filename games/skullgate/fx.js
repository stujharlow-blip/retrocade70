// Particles and flashes drawn on one canvas over the fight.
const FX=(()=>{
  let cv,cx,W,H,P=[],run=0,last=0,amb=0,em='#ff9a3c',au;const R=(a,b)=>a+Math.random()*(b-a),PI2=Math.PI*2;
  const glow={};function spr(c){if(glow[c])return glow[c];const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.22,c);r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return glow[c]=s;}
  const puff={};function soft(c){if(puff[c])return puff[c];const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,c);r.addColorStop(.5,c+'88');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return puff[c]=s;}
  function mount(c,e,a){em=e||'#ff9a3c';au=a;cv=c;cx=c.getContext('2d');const d=Math.min(2,devicePixelRatio||1),r=0;W=c.offsetWidth;H=c.offsetHeight;c.width=W*d;c.height=H*d;cx.setTransform(d,0,0,d,0,0);P=[];if(!run){run=1;last=performance.now();requestAnimationFrame(loop);}}
  function loop(t){ if(!cv||!cv.isConnected){run=0;return;} const dt=Math.min(.04,(t-last)/1000);last=t;cx.clearRect(0,0,W,H);
    amb-=dt;if(amb<0&&!calm){const sn=em==='#bfefff';amb=sn?.09:.22;au?.();P.push({k:'g',x:R(0,W),y:H*(sn?R(-.05,.8):R(.5,1)),vx:sn?R(-26,-6):R(-8,8),vy:sn?R(26,60):R(-34,-14),s:R(3,7),c:em,l:0,m:R(2,4),a:.7});}
    P=P.filter(p=>{p.l+=dt;if(p.l<0)return true;const q=p.l/p.m;if(q>=1)return false;const o=1-q;p.x+=(p.vx||0)*dt;p.y+=(p.vy||0)*dt;p.vy=(p.vy||0)+(p.gr||0)*dt;if(p.dr){p.vx*=1-p.dr*dt;p.vy*=1-p.dr*dt;}cx.save();cx.globalAlpha=(p.a||1)*(p.k==='g'?Math.sin(q*Math.PI):o);
      if(p.k==='g'||p.k==='p'){cx.globalCompositeOperation='lighter';const s=p.s*(p.gw?1+q*p.gw:p.k==='p'?o*.7+.3:1)*2.2;cx.drawImage(spr(p.c),p.x-s,p.y-s,s*2,s*2);}
      else if(p.k==='d'){const s=p.s*(1+q*p.gw);cx.drawImage(soft(p.c),p.x-s,p.y-s,s*2,s*2);}
      else if(p.k==='t'){cx.globalCompositeOperation='lighter';cx.strokeStyle=p.c;cx.lineWidth=p.s*o;cx.lineCap='round';cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);cx.stroke();}
      else if(p.k==='r'){cx.globalCompositeOperation='lighter';cx.strokeStyle=p.c;cx.lineWidth=p.s*o;cx.beginPath();cx.ellipse(p.x,p.y,p.r*(1-Math.pow(1-q,3)),p.r*(p.fl||1)*(1-Math.pow(1-q,3)),0,0,PI2);cx.stroke();}
      else if(p.k==='s'){cx.globalAlpha=(p.a||.5)*o;cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.s*(1+q*1.6),0,PI2);cx.fill();}
      else if(p.k==='arc'){const e=1-Math.pow(1-Math.min(1,q*2.2),3),a0=p.a0,a1=p.a0+(p.a1-p.a0)*e,at=p.a0+(p.a1-p.a0)*Math.max(0,q*1.5-.5);cx.globalCompositeOperation='lighter';for(const[w,c,al]of[[p.s,p.c,.5],[p.s*.5,'#fff',.9]]){cx.globalAlpha=al*o;cx.fillStyle=c;cx.beginPath();cx.arc(p.x,p.y,p.r,at,a1,p.a1<p.a0);cx.arc(p.x+w*.55,p.y+w*.3,p.r-w,a1,at,p.a1>=p.a0);cx.fill();}}
      else if(p.k==='b'){cx.translate(p.x,p.y);cx.rotate((p.l)*p.sp);cx.fillStyle=p.c;cx.fillRect(-p.s,-p.s*.4,p.s*2,p.s*.8);}
      cx.restore();return true;});
    requestAnimationFrame(loop);}
  const n=k=>calm?Math.ceil(k/4):k;
  return {mount,
    burst(x,y,c='#ffb347',k=16,v=260){for(let i=0;i<n(k);i++){const a=R(0,PI2),s=R(.25,1)*v;P.push({k:i%2?'t':'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,gr:420,dr:2,s:R(2.5,5.5),c,l:0,m:R(.3,.65)});}},
    flash(x,y,c='#fff2b0',s=60){P.push({k:'p',x,y,s,gw:.6,c,l:0,m:.16});}, ring(x,y,c='#ffd27a',r=90,w=10,fl=1){P.push({k:'r',x,y,c,r,s:w,fl,l:0,m:.42});},
    slash(x,y,r,c='#ffb45c',dir=1){P.push({k:'arc',x:x-r*.55*dir,y,r,s:r*.42,c,a0:dir>0?-2.1:-1.04,a1:dir>0?1.1:4.2,l:0,m:.34});},
    smoke(x,y,k=10,c='#cdbfae'){for(let i=0;i<n(k);i++)P.push({k:'s',x:x+R(-34,34),y:y+R(-8,6),vx:R(-60,60),vy:R(-40,-6),dr:2,s:R(6,15),c,a:.38,l:0,m:R(.45,.9)});},
    debris(x,y,c,k=12){for(let i=0;i<n(k);i++)P.push({k:'b',x,y,vx:R(-190,190),vy:R(-330,-90),gr:900,s:R(2.5,6),sp:R(-14,14),c,l:0,m:R(.5,.95)});},
    rise(x,y,c='#8dff7a',k=18,w=42){for(let i=0;i<n(k);i++)P.push({k:'g',x:x+R(-w,w),y:y+R(-20,50),vy:R(-120,-50),s:R(3,7),c,l:-R(0,.3),m:R(.6,1.1)});},
    // for the realistic fight: sparks thrown one way, embers, dust and the smoke after a blast of fire
    spray(x,y,dir,k=16){for(let i=0;i<n(k);i++){const s=R(120,520),a=R(-1.1,.35);P.push({k:'t',x,y,vx:-dir*Math.cos(a)*s,vy:Math.sin(a)*s,gr:900,dr:1.5,s:R(1.2,2.8),c:i%3?'#ff9a3c':'#ffe0a8',l:0,m:R(.18,.5)});}for(let i=0;i<n(k/3);i++)P.push({k:'b',x,y,vx:-dir*R(20,190),vy:R(-260,-40),gr:900,s:R(1.5,3.5),sp:R(-14,14),c:'#2c1512',l:0,m:R(.4,.8)});this.dust(x,y,3);},
    embers(x,y,k=24){for(let i=0;i<n(k);i++)P.push({k:'g',x:x+R(-50,50),y:y+R(-30,50),vx:R(-24,24),vy:R(-110,-30),s:R(1.5,3.6),c:'#ff7a2a',l:-R(0,.4),m:R(.8,1.7)});},
    dust(x,y,k=10){for(let i=0;i<n(k);i++)P.push({k:'d',x:x+R(-26,26),y:y+R(-6,4),vx:R(-55,55),vy:R(-26,-4),dr:1.6,s:R(10,24),gw:1.8,c:'#8a7666',a:.2,l:0,m:R(.6,1.3)});},
scorch(x,y,x2,y2){for(let i=0;i<n(26);i++)P.push({k:'d',x:x2+R(-40,30),y:y2+R(-30,60),vx:R(-60,-10),vy:R(-90,-30),dr:.8,s:R(14,30),gw:1.8,c:'#1a1210',a:.26,l:-R(.2,.8),m:R(.8,1.5)});},
    bolt(x,y,x2,y2,c){for(let i=0;i<n(26);i++){const t=i/26*.28;P.push({k:'p',x:x+R(-5,5),y:y+R(-5,5),vx:(x2-x)/.3+R(-20,20),vy:(y2-y)/.3+R(-20,20),s:R(6,13),c,l:-t*.5,m:.3});}},
    breath(x,y,x2,y2,C=['#ff6a1f','#ffc23d','#ff3214']){for(let i=0;i<n(150);i++){const c=i%3?C[0]:i%2?C[1]:C[2];P.push({k:'p',x:x+R(-6,6),y:y+R(-6,6),vx:(x2-x)*R(1.3,2.3)+R(-40,40),vy:(y2-y)*R(1.3,2.3)+R(-70,70),dr:1.2,s:R(9,20),gw:1.6,c,l:-i/150*.75,m:R(.45,.7),a:.85});}},
  };
})();
