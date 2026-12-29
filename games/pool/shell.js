/* HiP table games: the shared wrapper. Launch screen with PLAY (1 token), game, scores.
   Inside the arcade (?arcade=1) there is a way back to the room. The HiP film plays once, at the arcade door. */
'use strict';
const Shell = (() => {
  const q = new URLSearchParams(location.search), IN_ARCADE = q.get('arcade') === '1';
  const AT = window.ArcadeTokens, AS = window.ArcadeScores, $ = s => document.querySelector(s);
  let G, app, level = 1, paused = false, muted = false, ac = null, master = null, lastT = 0, live = false;
  try { muted = localStorage.getItem('hip-arcade-mute') === '1'; level = +(localStorage.getItem('hip-level-' + location.pathname) || 1); } catch (e) {}
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* ---------- sound: everything is made here, no files ---------- */
  let noise = null;
  function unlock() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!ac) { ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : .7; master.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ac.state !== 'running' && !document.hidden) ac.resume();
  }
  function tone(f, dur, vol, type, to, delay) {
    if (!ac || muted) return; const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.001, vol), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(f, dur, vol, Q) {
    if (!ac || muted) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = Q || 1;
    g.gain.setValueAtTime(Math.max(.001, vol), t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(master); s.start(t, Math.random() * .5, dur + .02);
  }
  const lastSound = {};
  function sfx(name, v) {
    v = v === undefined ? 1 : Math.max(.05, Math.min(1, v));
    const now = performance.now(); if (now - (lastSound[name] || 0) < 35) return; lastSound[name] = now;
    if (name === 'mallet') { tone(520, .08, .5 * v, 'triangle', 210); hiss(2600, .04, .5 * v); }
    if (name === 'wall') { tone(300, .06, .25 * v, 'triangle', 170); hiss(1500, .035, .35 * v); }
    if (name === 'clack') { tone(1850, .035, .35 * v, 'sine', 1400); hiss(4200, .025, .6 * v, 2); }
    if (name === 'cushion') { tone(150, .1, .45 * v, 'sine', 80); }
    if (name === 'cue') { tone(700, .05, .4 * v, 'square', 300); hiss(1800, .05, .6 * v); }
    if (name === 'pot') { tone(190, .22, .55, 'sine', 60); hiss(600, .18, .5); }
    if (name === 'goal') { [0, .02].forEach(d => tone(233 + d * 300, .7, .3, 'sawtooth', 225, d)); [523, 659, 784].forEach((f, i) => tone(f, .18, .25, 'square', null, .12 * i)); }
    if (name === 'against') { tone(220, .5, .3, 'sawtooth', 110); }
    if (name === 'win') { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .2, .3, 'square', null, .11 * i)); }
    if (name === 'lose') { [392, 330, 262].forEach((f, i) => tone(f, .3, .3, 'triangle', null, .2 * i)); }
    if (name === 'coin') { tone(988, .09, .3, 'square'); tone(1319, .25, .3, 'square', null, .09); }
  }

  /* ---------- screens ---------- */
  function view(cls, html) { live = false; app.className = cls; app.innerHTML = html; }
  const EMBEDDED = window.parent !== window; // the room runs games in a frame and draws its own "‹ Arcade" button
  function back(reason) {
    if (EMBEDDED) window.parent.postMessage(reason === 'tokens' ? { type: 'arcade-exit', reason: 'tokens' } : 'arcade-exit', '*');
    else location.href = '../../room/index.html' + (reason === 'tokens' ? '?tokens=out' : '');
  }
  function chip() { return `<span class="tk"><i>1</i> 1 token · <u>${AT.balance()}</u> left</span>`; }
  // The launch screen is one picture, painted to the phone's own size: sky, moon or star, floor, name and table,
  // laid out in the room left between the top buttons and the controls. All numbers below are on a 900-wide page.
  let LOOK; // set when the screen is painted, once the game has told us which table it is
  const look = () => G.key === 'pool'
    ? { words: ['STARLITE', 'POOL'], glow: '#9d6bff', hot: '#ffb02e', sky: ['#07031f', '#2a0e5e', '#a8336f'], star: true }
    : { words: ['MOON', 'PUCK'], glow: '#2fe6d0', hot: '#ff4f8b', sky: ['#0a0430', '#3a1478', '#0d7d8f'] };
  const tableArt = new Image(); tableArt.src = 'table.webp';
  function sky(x, W, H, hz) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, LOOK.sky[0]); g.addColorStop(hz, LOOK.sky[1]); g.addColorStop(Math.min(1, hz + .02), LOOK.sky[2]); g.addColorStop(1, LOOK.sky[0]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < W * H / 4000; i++) { x.fillStyle = `rgba(255,255,255,${.3 + rnd() * .7})`; const r = rnd() * 1.8; x.fillRect(rnd() * W, rnd() * H * hz, r, r); }
    x.save(); x.beginPath(); x.rect(0, H * hz, W, H); x.clip(); x.strokeStyle = LOOK.hot; x.globalAlpha = .55; x.lineWidth = 2;
    for (let i = -12; i <= 12; i++) { x.beginPath(); x.moveTo(W / 2 + i * W * .03, H * hz); x.lineTo(W / 2 + i * W * .28, H); x.stroke(); }
    for (let j = 0, y = H * hz; j < 14; j++) { y += 6 + j * j * H / 2200; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    x.restore();
  }
  function moon(x, cx, cy, r) {
    x.save(); x.shadowColor = '#ffd34d'; x.shadowBlur = r * .5; const g = x.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff8a3d'); x.fillStyle = g; x.beginPath();
    if (LOOK.star) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .48 : r * 1.15; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.fill(); }
    else { x.arc(cx, cy, r, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#c4611f44'; for (const [a, b, c] of [[-.6, -.1, .2], [.55, .2, .14], [.4, -.45, .1]]) { x.beginPath(); x.arc(cx + a * r, cy + b * r, c * r, 0, 7); x.fill(); } }
    x.restore();
  }
  function letters(x, text, cx, cy, maxW, size) {
    x.save(); x.translate(cx, cy); x.transform(1, 0, -.14, 1, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.font = `italic 900 ${size}px "Arial Black",system-ui,Arial`; const m = x.measureText(text).width; if (m > maxW) x.scale(maxW / m, maxW / m);
    for (let i = size * .11; i > 0; i -= 2) { x.fillStyle = LOOK.hot; x.fillText(text, i * .5, i); }
    x.strokeStyle = '#05030f'; x.lineWidth = size * .14; x.strokeText(text, 0, 0); x.strokeStyle = LOOK.glow; x.lineWidth = size * .06; x.shadowColor = LOOK.glow; x.shadowBlur = size * .2; x.strokeText(text, 0, 0); x.shadowBlur = 0;
    const g = x.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, '#fff'); g.addColorStop(.48, '#d8f1ff'); g.addColorStop(.52, '#6c55c8'); g.addColorStop(.62, '#ffd34d'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillText(text, 0, 0); x.restore();
  }
  function poster() {
    const c = $('#poster'); if (!c) return;
    const box = c.parentNode, cw = box.clientWidth, ch = box.clientHeight; if (!cw || !ch) return;
    LOOK = look();
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = 900 / cw, W = 900, H = Math.round(ch * k);
    c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    const x = c.getContext('2d'); x.setTransform(c.width / W, 0, 0, c.width / W, 0, 0);
    const top = (box.querySelector('.top').offsetTop + box.querySelector('.top').offsetHeight) * k + 6, floor = box.querySelector('.stack').offsetTop * k - 6;
    // short phones get the name on one line, so the table keeps its size
    const lines = H / W < 1.6 ? [LOOK.words.join(' ')] : LOOK.words, size = Math.min(190, (floor - top) * (lines.length > 1 ? .2 : .24));
    const nameEnd = top + size * (lines.length + .15);
    const room = floor - nameEnd, ratio = tableArt.naturalHeight / tableArt.naturalWidth || .9, th = Math.min(room, W * .94 * ratio), tw = th / ratio, ty = nameEnd + (room - th) * .6;
    sky(x, W, H, (ty + th * .16) / H);
    const r = Math.min(230, th * .36);
    moon(x, W / 2, ty + th * .08, r);
    lines.forEach((t, i) => letters(x, t, W / 2, top + size * (i + .55), W - 70, size));
    if (tableArt.naturalWidth) x.drawImage(tableArt, (W - tw) / 2, ty, tw, th);
    const g = x.createLinearGradient(0, floor - 40, 0, H); g.addColorStop(0, '#05030f00'); g.addColorStop(1, '#05030fe0'); x.fillStyle = g; x.fillRect(0, floor - 40, W, H - floor + 40);
  }
  tableArt.onload = () => poster(); addEventListener('resize', () => poster());
  if (document.fonts) document.fonts.ready.then(() => poster());
  function title() {
    AT.collect();
    const hi = AS.high(G.key);
    view('title', `<canvas id="poster" role="img" aria-label="${G.name}"></canvas><div class="top">${IN_ARCADE && !EMBEDDED ? '<button class="small" id="room">‹ Arcade</button>' : '<span></span>'}<button class="small" id="snd"></button></div>
      <div class="stack"><p class="best"><span>★ ${hi ? 'High score' : 'No high score yet'}</span>${hi ? ` <b>${hi.name} ${hi.score}</b>` : ''}</p><p class="how">${G.how}</p>
      ${G.levels ? `<div class="levels">${G.levels.map((n, i) => `<button data-l="${i}" aria-pressed="${i === level}">${n}</button>`).join('')}</div>` : ''}
      <button class="play" id="play"><b>PLAY</b>${chip()}</button></div>`);
    if ($('#room')) $('#room').onclick = () => back();
    soundLabel(); poster();
    if (window.ResizeObserver) new ResizeObserver(() => poster()).observe($('.stack')); // the players row can arrive a moment later
    app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { level = +b.dataset.l; store('hip-level-' + location.pathname, level); app.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#play').onclick = newGame;
  }
  function soundLabel() {
    const b = $('#snd'); if (!b) return; b.textContent = muted ? 'Sound off' : 'Sound on';
    b.onclick = () => { muted = !muted; store('hip-arcade-mute', muted ? '1' : '0'); unlock(); if (master) master.gain.value = muted ? 0 : .7; soundLabel(); };
  }
  function newGame() {
    if (app.dataset.busy) return; unlock();
    if (!AT.take()) return broke();
    app.dataset.busy = 1; const t = $('.tk'); if (t) { t.classList.add('drop'); t.querySelector('u').textContent = AT.balance(); }
    sfx('coin'); setTimeout(() => { delete app.dataset.busy; game(); }, 650);
  }
  function broke() {
    if (IN_ARCADE) { // no refills inside a game: the walk to the gamekeeper is part of the arcade
      const v = document.createElement('div'); v.className = 'veil';
      v.innerHTML = '<div class="panel"><h2>Out of tokens</h2><p>Refills come from the gamekeeper, in the office at the far end of the arcade.</p><button class="gold" id="walk">Back to the arcade</button><button id="no">Not now</button></div>';
      app.append(v); v.querySelector('#walk').onclick = () => back('tokens'); v.querySelector('#no').onclick = () => v.remove(); return;
    }
    const more = AT.refillReady(), d = document.createElement('div'); d.className = 'veil';
    d.innerHTML = `<div class="panel"><h2>Out of tokens</h2>${more ? `<p>One free refill a day.</p><button class="gold" id="fill">Get ${AT.REFILL} free</button>` : `<p>${AT.DAILY} more tomorrow, free.</p><p>Arcade Plan: unlimited play, $2 a month or $20 a year. Coming soon.</p>`}<button id="no">${more ? 'Not now' : 'OK'}</button></div>`;
    app.append(d); d.querySelector('#no').onclick = () => d.remove();
    if (more) d.querySelector('#fill').onclick = () => { d.remove(); AT.refill(); title(); };
  }
  function game() {
    view('game', `<div class="hud"><div id="left"></div><div id="mid"></div><div id="right"></div><button id="menu" aria-label="Menu">☰</button></div><div class="board"><canvas></canvas><div class="say" hidden></div></div>`);
    paused = false; live = true; $('#menu').onclick = menu;
    G.start($('canvas'), level); fit(); lastT = performance.now();
  }
  function menu() {
    if (!live || paused) return; paused = true;
    const d = document.createElement('div'); d.className = 'veil';
    d.innerHTML = '<div class="panel"><h2>Paused</h2><button class="gold" id="go">Keep playing</button><button id="snd"></button><button id="quit">Quit this game</button></div>';
    app.append(d); soundLabel();
    d.querySelector('#go').onclick = () => { d.remove(); paused = false; lastT = performance.now(); };
    d.querySelector('#quit').onclick = title;
  }
  function fit() {
    if (!live) return; const c = $('canvas'), r = c.parentNode.getBoundingClientRect(), k = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
    G.resize(r.width, r.height, k);
  }
  let sayT = 0;
  function say(text, ms) { const e = $('.say'); if (!e) return; e.textContent = text; e.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { e.hidden = true; }, ms || 1200); }
  function hud(l, m, r) { if (!live) return; $('#left').innerHTML = l; $('#mid').innerHTML = m; $('#right').innerHTML = r; }
  function over(won, headline, detail, score) {
    live = false;
    const place = AS.add(G.key, score); sfx(won ? 'win' : 'lose');
    const rows = AS.top(G.key, 5).map((r, i) => `<li class="${i + 1 === place ? 'me' : ''}"><span>${i + 1}. ${r.name}</span><span>${r.score}</span></li>`).join('');
    const d = document.createElement('div'); d.className = 'veil';
    d.innerHTML = `<div class="panel"><h2>${headline}</h2><p>${detail}</p><p class="score">${score}</p><p>${place === 1 ? 'New high score!' : place && place <= 5 ? 'You made the board' : 'points'}</p><ol>${rows}</ol>
      <button class="gold" id="again"><b>Play again</b>${chip()}</button><button id="done">${IN_ARCADE ? 'Back to the arcade' : 'Done'}</button></div>`;
    app.append(d);
    d.querySelector('#again').onclick = newGame;
    d.querySelector('#done').onclick = IN_ARCADE ? () => back() : title;
  }
  /* fixed-step loop: the game decides how finely to slice each frame */
  function frame(t) {
    const dt = Math.min(.05, Math.max(0, (t - lastT) / 1000)); lastT = Math.max(lastT, t);
    if (live && dt > 0 && !paused && !Shell.frozen) { G.step(dt); if (live) G.draw(); }
    requestAnimationFrame(frame);
  }
  function run(game_) {
    G = game_; app = $('#app'); if (IN_ARCADE && EMBEDDED) document.body.classList.add('embedded');
    document.addEventListener('visibilitychange', () => { if (document.hidden) { menu(); if (ac) ac.suspend(); } else if (ac) ac.resume(); });
    document.addEventListener('pointerdown', () => { unlock(); }, true);
    window.addEventListener('resize', fit);
    document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    title(); requestAnimationFrame(frame);
  }
  return { run, sfx, say, hud, over, IN_ARCADE, frozen: false };
})();
