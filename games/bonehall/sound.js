// Music, effects and the narrator. Effects and music are our own mixes of CC0 recordings; the narrator is a computer voice.
const SND=(()=>{
  const FX={swing:3,hit:3,hurt:3,block:2,crit:0,miss:0,tap:0,coin:0,heal:0,level:0,fire:0,hex:0,die:0,win:0,lose:0,gate:0,roar:0,growl:0,rage:0};
  const VO=['floor1','floor2','floor3','pick_barb','pick_pal','pick_witch','pick_thief','low_barb','low_pal','low_witch','low_thief','down_barb','down_pal','down_witch','down_thief','key','potion','pile','food','swarm','locked','win','lose','exit'];
  const LOOP={map:22.857143,battle:27.826087,boss:25.263158},PRE=.25,VOL={map:.42,battle:.34,boss:.42};
  const set={fx:true,music:true};try{Object.assign(set,JSON.parse(localStorage.bonehallSound||'{}'))}catch(e){}
  let ac,fx,mu,vo,buf={},wait={},cur,want,last={},vEnd=0,vP=0,vSrc;
  const get=n=>wait[n]||(wait[n]=fetch(`snd/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,x)=>ac.decodeAudioData(b,y,x))).then(b=>buf[n]=b).catch(()=>{delete wait[n]}));
  function start(){if(ac){if(ac.state!=='running')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;c.connect(ac.destination);[fx,mu,vo]=[0,0,0].map(()=>{const g=ac.createGain();g.connect(c);return g});levels();ac.resume();
    for(const k in FX)if(FX[k])for(let i=0;i<FX[k];i++)get(k+i);else get(k);VO.forEach(v=>get('v_'+v));if(want)music(want)}
  function levels(){if(ac){fx.gain.value=set.fx?.8:0;vo.gain.value=set.fx?1.25:0;mu.gain.value=set.music?1:0}}
  function play(k,v=1,rate=1,gap=.05){if(!ac||!set.fx)return;const t=ac.currentTime;if(t-(last[k]||-9)<gap)return;const n=FX[k]?k+Math.floor(Math.random()*FX[k]):k,b=buf[n];if(!b)return;last[k]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(.94+Math.random()*.12);g.gain.value=v;s.connect(g).connect(fx);s.start()}
  function zap(f0,f1,d,v,type='sine'){if(!ac||!set.fx)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);l.type='lowpass';l.frequency.value=2600;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(l).connect(g).connect(fx);o.start();o.stop(t+d)}
  function say(k,p=1){if(!ac||!set.fx)return;const t=ac.currentTime,b=buf['v_'+k];if(!b){get('v_'+k).then(()=>{if(buf['v_'+k]&&ac.currentTime-t<1.5)say(k,p)});return}if(t<vEnd&&p<=vP)return;if(t<vEnd)try{vSrc.stop()}catch(e){}vSrc=ac.createBufferSource();vSrc.buffer=b;vSrc.connect(vo);vSrc.start();vEnd=t+b.duration-.6;vP=p;if(cur){const g=cur.g.gain;g.setTargetAtTime(VOL[cur.n]*.4,t,.05);g.setTargetAtTime(VOL[cur.n],vEnd,.4)}}
  async function music(n){want=n;if(!ac||cur&&cur.n===n)return;await get(n);if(want!==n||cur&&cur.n===n||!buf[n])return;const t=ac.currentTime;if(cur){cur.g.gain.cancelScheduledValues(t);cur.g.gain.setTargetAtTime(0,t,.35);cur.s.stop(t+2)}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+LOOP[n];g.gain.setValueAtTime(.0001,t);g.gain.setTargetAtTime(VOL[n],t+.1,.4);s.connect(g).connect(mu);s.start(t,PRE);cur={n,s,g}}
  const toggle=k=>{set[k]=!set[k];levels();try{localStorage.bonehallSound=JSON.stringify(set)}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
  return{start,play,zap,say,music,toggle,set}})();
