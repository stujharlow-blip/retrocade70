// Sounds. Recordings in snd/ were made for our own games; bat crack, mitt, whoosh, coins and organ are made here in code.
var SOUND = (() => {
  let ac = null, out, music = null, crowd = null, on = true, want = null; const buf = {}, wait = {};
  try { on = localStorage.getItem('sbb-sound') !== '0'; } catch { /* private mode */ }
  const get = f => wait[f] || (wait[f] = fetch(`snd/${f}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).then(b => buf[f] = b).catch(() => { delete wait[f]; }));
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* newer iPhones only */ }
    ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(lim); lim.connect(ac.destination); ac.resume().catch(() => {});
    for (const f of ['cheer', 'ooh', 'aww', 'hit0', 'hit1', 'hit2', 'bighit', 'roar']) get(f);
    get('crowd').then(() => { if (buf.crowd && !crowd) crowd = loop(buf.crowd, .22, .1, 14); }); if (want) play_music(want);
  }
  function loop(b, v, from, len) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; if (len) { s.loopStart = from; s.loopEnd = from + len; } g.gain.value = v; s.connect(g); g.connect(out); s.start(0, from || 0); return { s, g }; }
  async function play_music(f) { want = f; if (!ac) return; if (!f) { if (music) { music.g.gain.setTargetAtTime(0, ac.currentTime, .2); music.s.stop(ac.currentTime + 1); music = null; } return; } if (music) return; await get(f); if (want === f && !music && buf[f]) music = loop(buf[f], .45, .1, 27.826087); }
  function play(f, v = 1, rate = 1, at = 0) { if (!ac || !on || !buf[f]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[f]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(out); s.start(ac.currentTime + at); }
  function tone(f, v, dur, type = 'sine', at = 0, to) { if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); }
  function noise(v, dur, freq, q = 1, at = 0, to) { if (!ac || !on) return; const n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(out); s.start(t); }
  // Spoken lines stay packed until they are needed, so a few minutes of talk does not fill the phone's memory.
  const packed = {}; const voice = id => packed[id] || (packed[id] = fetch(`vo/${id}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete packed[id]; return null; }));
  function say(id, v = 1, booth) { let dead = false, s = null, g = null; const h = { stop() { dead = true; if (s) { g.gain.setTargetAtTime(0, ac.currentTime, .04); s.stop(ac.currentTime + .2); } } }; if (!ac || !on) return h; const asked = ac.currentTime;
    voice(id).then(b => b && new Promise((y, n) => ac.decodeAudioData(b.slice(0), y, n))).then(b => { if (!b || dead || ac.currentTime - asked > .8) return; s = ac.createBufferSource(); g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(out); s.start(); const t = ac.currentTime; if (crowd) { crowd.g.gain.setTargetAtTime(.1, t, .1); crowd.g.gain.setTargetAtTime(.22, t + b.duration, .4); } }).catch(() => {}); return h; }
  const organ = notes => { let t = 0; for (const [f, d] of notes) { if (f) for (const [m, v] of [[1, .09], [2, .045], [3, .02]]) tone(f * m, v, d * 1.15, 'triangle', t); t += d; } };
  return {
    start, music: play_music, voice, say, scuff() { noise(.16, .12, 900, .7, 0, 300); },
    get on() { return on; }, set on(v) { on = v; try { localStorage.setItem('sbb-sound', v ? '1' : '0'); } catch { /* private mode */ } if (ac) out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .03); },
    whoosh(v = .25) { noise(v, .18, 500, 1.2, 0, 2400); },
    crack(big) { noise(1.2, .05, 2600, .8); tone(big ? 190 : 260, .5, .09, 'square', 0, 90); play(big ? 'bighit' : 'hit' + Math.floor(Math.random() * 3), big ? .9 : .6); },
    mitt() { noise(.9, .07, 700, 1.4); tone(150, .3, .07, 'sine', 0, 70); },
    ding(n = 1) { for (let i = 0; i <= n; i++) tone(660 * Math.pow(1.26, i), .14, .22, 'square', i * .08); },
    buzz() { tone(180, .16, .3, 'sawtooth', 0, 110); },
    coin() { tone(988, .12, .08, 'square'); tone(1319, .12, .25, 'square', .07); },
    cheer(v = .8) { play('cheer', v); }, roar() { play('roar', .8); play('cheer', .8, 1, .2); }, ooh() { play('ooh', .7); }, aww() { play('aww', .7); },
    charge() { organ([[392, .14], [523, .14], [659, .14], [784, .26], [659, .14], [784, .5]]); },
    chant() { organ([[587, .2], [494, .2], [0, .1], [587, .2], [494, .2], [0, .1], [587, .12], [587, .12], [494, .3]]); }
  };
})();
// iPhones count the end of a touch, not its start, as permission to make sound.
if (typeof document !== 'undefined') for (const e of ['pointerdown', 'touchend', 'click']) document.addEventListener(e, () => SOUND.start(), true);
