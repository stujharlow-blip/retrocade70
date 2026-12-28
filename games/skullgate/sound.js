// Music and effects. Files in snd/ were made for this game from public-domain (CC0) recordings.
const SND=(()=>{
  const FX={swing:3,hit:3,hurt:3,block:3,crit:0,miss:0,dice:0,tap:0,card:0,uncard:0,coin:0,heal:0,level:0,rage:0,growl:0,roar:0,goblin:0,fire:0,hex:0,die:0,win:0,lose:0,gate:0};
  const LOOP={map:22.857143,battle:27.826087,boss:25.263158}, PRE=.25, VOL={map:.5,battle:.42,boss:.48};
  let ac=null,fx,mu,buf={},cur=null,want=null,wait={};
  const get=n=>wait[n]||(wait[n]=fetch(`snd/${n}.mp3`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((y,n)=>ac.decodeAudioData(b,y,n))).then(b=>buf[n]=b).catch(()=>{delete wait[n]}));
  function start(){ // must run inside a tap
    if(ac){if(ac.state!=='running')ac.resume();return;}
    try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ac.destination);
    fx=ac.createGain();mu=ac.createGain();fx.connect(comp);mu.connect(comp);levels();ac.resume();
    Object.entries(FX).forEach(([k,n])=>{if(n)for(let i=0;i<n;i++)get(k+i);else get(k);}); if(want)music(want);
  }
  function levels(){if(ac){fx.gain.value=rec.fx===false?0:.9;mu.gain.value=rec.music===false?0:1;}}
  function play(k,v=1,rate=1){ if(!ac||rec.fx===false)return; const n=FX[k]?k+Math.floor(Math.random()*FX[k]):k,b=buf[n]; if(!b)return;
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(.96+Math.random()*.08);g.gain.value=v;s.connect(g).connect(fx);s.start(); }
  async function music(n){ want=n; if(!ac||cur?.n===n)return; await get(n); if(want!==n||cur?.n===n||!buf[n])return;
    const t=ac.currentTime; if(cur){cur.g.gain.setTargetAtTime(0,t,.35);cur.s.stop(t+2);}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+LOOP[n];g.gain.setValueAtTime(.0001,t);g.gain.setTargetAtTime(VOL[n],t+.15,.4);s.connect(g).connect(mu);s.start(t,PRE);cur={n,s,g}; }
  function duck(){ if(cur&&ac){const t=ac.currentTime,g=cur.g.gain;g.setTargetAtTime(VOL[cur.n]*.35,t,.03);g.setTargetAtTime(VOL[cur.n],t+.5,.35);} }
  document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume();});
  return {start,play,music,levels,duck};
})();
