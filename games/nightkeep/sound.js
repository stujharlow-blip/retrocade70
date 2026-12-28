// Music and effects. Files in snd/ were mixed for our own games from public-domain (CC0) recordings; clicks and bells are made in code.
const SND = (() => {
  const FX = { swing: 3, hit: 3, hurt: 3, block: 3, crit: 0, miss: 0, dice: 0, tap: 0, card: 0, coin: 0, heal: 0, level: 0, growl: 0, fire: 0, hex: 0, die: 0, win: 0, lose: 0, gate: 0 };
  const LOOP = { map: 22.857143, battle: 27.826087, boss: 25.263158 }, PRE = .25, VOL = { map: .42, battle: .34, boss: .42 };
  let ac = null, fx, mu, buf = {}, cur = null, want = null, wait = {};
  const on = k => S?.set?.[k] !== 0;
  const get = n => wait[n] || (wait[n] = fetch(`snd/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).then(b => buf[n] = b).catch(() => { delete wait[n]; }));
  function start() { // must run inside a tap
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; c.connect(ac.destination);
    fx = ac.createGain(); mu = ac.createGain(); fx.connect(c); mu.connect(c); levels(); ac.resume();
    for (const [k, n] of Object.entries(FX)) if (n) for (let i = 0; i < n; i++) get(k + i); else get(k); if (want) music(want);
  }
  function levels() { if (ac) { fx.gain.value = on('fx') ? .9 : 0; mu.gain.value = on('music') ? 1 : 0; } }
  function play(k, v = 1, rate = 1) {
    if (!ac || !on('fx')) return; if (k === 'click') return click(v); if (k === 'bell') return bell();
    const n = FX[k] ? k + Math.floor(Math.random() * FX[k]) : k, b = buf[n]; if (!b) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = v; s.connect(g).connect(fx); s.start();
  }
  function click(v) { for (const d of [0, .09, .16]) { const t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.setValueAtTime(2100 + Math.random() * 900, t); o.frequency.exponentialRampToValueAtTime(300, t + .025); g.gain.setValueAtTime(.12 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .04); o.connect(g).connect(fx); o.start(t); o.stop(t + .05); } }
  function bell() { for (let k = 0; k < 3; k++) for (const [f, a, l] of [[220, .22, 2.2], [441, .13, 1.5], [663, .1, 1.1], [1190, .05, .6]]) { const t = ac.currentTime + k * .55, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(g).connect(fx); o.start(t); o.stop(t + l); } }
  async function music(n) {
    want = n; if (!ac || cur?.n === n) return; await get(n); if (want !== n || cur?.n === n || !buf[n]) return;
    const t = ac.currentTime; if (cur) { cur.g.gain.setTargetAtTime(0, t, .35); cur.s.stop(t + 2); }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + LOOP[n]; g.gain.setValueAtTime(.0001, t); g.gain.setTargetAtTime(VOL[n], t + .15, .4); s.connect(g).connect(mu); s.start(t, PRE); cur = { n, s, g };
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { start, play, music, levels };
})();
