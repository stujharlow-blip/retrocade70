/* HiP Arcade small-game engine. One call: Arcade.game({...}). See README.md. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), TEST = Q.has('test'), INARCADE = Q.get('arcade') === '1';
  var W = 360, TAU = Math.PI * 2;
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function game(def) {
    var accent = def.accent || '#ffd34d';
    document.documentElement.style.setProperty('--accent', accent);
    var app = el('main', { id: 'app' }), cv = el('canvas'), c = cv.getContext('2d');
    var hud = el('div', { id: 'hud' }), start = el('section', { class: 'screen', id: 'start' }), end = el('section', { class: 'screen', id: 'end', hidden: '' });
    app.appendChild(cv); app.appendChild(hud); app.appendChild(start); app.appendChild(end); document.body.appendChild(app);
    var seed = 12345;
    function random() { if (!TEST) return Math.random(); seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var parts = [], pops = [], shake = 0, flashMsg = null, running = false, AC = null, out = null, last = 0, scale = 1, starting = false;

    var g = {
      W: W, H: 700, top: 62, TAU: TAU, ctx: c, test: TEST,
      rnd: function (a, b) { if (b == null) { b = a == null ? 1 : a; a = 0; } return a + random() * (b - a); },
      irnd: function (a, b) { return Math.floor(g.rnd(a, b + 1)); },
      pick: function (arr) { return arr[Math.floor(random() * arr.length)]; },
      clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
      dist: function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); },
      add: function (n, x, y, color) { if (g.over) return; g.score += n; if (x != null) g.pop(x, y, '+' + n, color); },
      hurt: function (x, y) { if (g.over) return; g.lives -= 1; shake = 9; g.sfx('hurt'); if (x != null) g.burst(x, y, '#ff5566', 14); if (g.lives <= 0) g.end(false); },
      win: function (msg) { g.end(true, msg); },
      lose: function (msg) { g.end(false, msg); },
      end: function (won, msg) { if (g.over) return; if (won == null) won = def.goal ? g.score >= def.goal : false; g.over = true; g.won = !!won; g.endMsg = msg || ''; g.sfx(won ? 'win' : 'lose'); finish(); },
      shake: function (n) { shake = Math.max(shake, n || 6); },
      msg: function (text, secs) { flashMsg = { text: text, t: secs || 1.2 }; },
      burst: function (x, y, color, n) { for (var i = 0; i < (n || 10); i++) { var a = Math.random() * TAU, s = 40 + Math.random() * 180; parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0.6, color: color || accent, r: 2 + Math.random() * 3 }); } },
      pop: function (x, y, text, color) { pops.push({ x: x, y: y, text: text, t: 0.8, color: color || '#fff' }); },
      circle: function (x, y, r, fill, stroke, lw) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); } },
      rect: function (x, y, w, h, r, fill, stroke, lw) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); } },
      line: function (pts, color, lw, close) { c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (close) c.closePath(); c.strokeStyle = color; c.lineWidth = lw || 2; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); },
      poly: function (pts, fill, stroke, lw) { c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); } },
      text: function (x, y, str, size, color, align) { c.font = '900 ' + (size || 18) + 'px system-ui,-apple-system,sans-serif'; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = color || '#fff'; c.fillText(str, x, y); },
      grad: function (y0, y1, a, b) { var gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; },
      glow: function (color, blur) { c.shadowColor = color || 'transparent'; c.shadowBlur = color ? (blur || 12) : 0; },
      sfx: sfx,
      pointer: { x: W / 2, y: 400, sx: 0, sy: 0, dx: 0, dy: 0, down: false, t0: 0, dur: 0 }
    };

    /* sound: short synth effects, unlocked by the PLAY tap */
    function unlock() {
      if (TEST) return; var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      if (!AC) { AC = new C(); out = AC.createGain(); out.gain.value = 0.35; out.connect(AC.destination); }
      if (AC.state !== 'running') AC.resume();
    }
    var SFX = { tap: [[440, 440, .05, 'square', .25]], good: [[520, 780, .09, 'triangle', .6]], coin: [[988, 988, .06, 'square', .25], [1319, 1319, .12, 'square', .25, .06]],
      bad: [[200, 120, .15, 'sawtooth', .35]], hurt: [[300, 70, .3, 'sawtooth', .5]], shoot: [[900, 200, .1, 'square', .2]], boom: [[140, 40, .35, 'sawtooth', .6]],
      jump: [[260, 620, .14, 'sine', .7]], win: [[523, 523, .12, 'square', .3], [659, 659, .12, 'square', .3, .12], [784, 1046, .3, 'square', .3, .24]], lose: [[392, 392, .15, 'triangle', .6], [262, 180, .4, 'triangle', .6, .16]] };
    /* the machine's own tune, quiet under the effects (games that make their own music are skipped) */
    var tune = null, tuneSrc = null;
    function music(on) {
      if (tuneSrc) { try { tuneSrc.stop(); } catch (e) {} tuneSrc = null; }
      if (!on || !AC || def.music === false || def.id === 'beat-lanes' || def.id === 'echo-band') return;
      if (!tune) tune = fetch('loop.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (d) { return new Promise(function (ok, no) { AC.decodeAudioData(d, ok, no); }); });
      tune.then(function (buf) { if (!running || tuneSrc) return; var v = AC.createGain(); v.gain.value = 0.45; v.connect(out); tuneSrc = AC.createBufferSource(); tuneSrc.buffer = buf; tuneSrc.loop = true; tuneSrc.loopStart = 0.25; tuneSrc.loopEnd = 12.25; tuneSrc.connect(v); tuneSrc.start(); }).catch(function () {});
    }
    /* sfx(name) or sfx(hertz) for a musical note */
    function sfx(name) {
      if (!AC || AC.state !== 'running') return;
      (typeof name === 'number' ? [[name, name, .22, 'triangle', .7]] : SFX[name] || SFX.tap).forEach(function (n) {
        var o = AC.createOscillator(), v = AC.createGain(), t = AC.currentTime + (n[5] || 0);
        o.type = n[3]; o.frequency.setValueAtTime(n[0], t); o.frequency.exponentialRampToValueAtTime(n[1], t + n[2]);
        v.gain.setValueAtTime(n[4], t); v.gain.exponentialRampToValueAtTime(.001, t + n[2]);
        o.connect(v); v.connect(out); o.start(t); o.stop(t + n[2]);
      });
    }

    function resize() {
      var vw = Math.min(innerWidth, 480), vh = app.clientHeight || innerHeight;
      var h = Math.round(W * vh / vw); g.H = Math.max(560, Math.min(800, h));
      scale = Math.min(vw / W, vh / g.H);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      cv.style.width = W * scale + 'px'; cv.style.height = g.H * scale + 'px';
      cv.width = Math.round(W * scale * dpr); cv.height = Math.round(g.H * scale * dpr);
      c.setTransform(cv.width / W, 0, 0, cv.height / g.H, 0, 0);
      cv.style.alignSelf = 'center';
      render();
    }
    function reset() {
      seed = 12345; g.score = 0; g.lives = def.lives || 0; g.time = def.time || 0; g.t = 0; g.over = false; g.won = false; g.s = {}; g.pointer.down = false;
      parts = []; pops = []; shake = 0; flashMsg = null; def.init(g); updateHud();
    }
    var hudText = '';
    function updateHud() {
      var bits = [def.label ? def.label + ' ' + Math.floor(g.score) + (def.goal ? '/' + def.goal : '') : String(Math.floor(g.score))];
      if (def.lives) bits.push('♥ ' + Math.max(0, g.lives));
      if (def.time) bits.push('⏱ ' + Math.ceil(Math.max(0, g.time)));
      if (def.hud) bits.push(def.hud(g));
      var t = bits.map(function (b) { return '<span class="chip">' + esc(b) + '</span>'; }).join('');
      if (t !== hudText) { hudText = t; hud.innerHTML = (INARCADE ? '<button id="quit" class="chip" aria-label="Back to arcade">✕</button>' : '') + t; var q = hud.querySelector('#quit'); if (q) q.onclick = back; }
    }
    function step(dt) {
      if (running && !g.over) {
        g.t += dt;
        if (def.time) g.time -= dt;
        def.update(g, dt);
        if (def.time && g.time <= 0) g.end(null, 'Time!');
        if (g.t >= (def.cap || 170)) g.end(null, 'Closing time!');
      }
      parts = parts.filter(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; return p.t > 0; });
      pops = pops.filter(function (p) { p.t -= dt; p.y -= 40 * dt; return p.t > 0; });
      shake = Math.max(0, shake - dt * 30);
      if (flashMsg && (flashMsg.t -= dt) <= 0) flashMsg = null;
    }
    function render() {
      if (!g.s) return;
      c.save(); c.clearRect(0, 0, W, g.H);
      if (shake > 0) c.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
      c.save(); def.draw(g, c); c.restore();
      parts.forEach(function (p) { c.globalAlpha = Math.min(1, p.t * 2); g.circle(p.x, p.y, p.r, p.color); });
      pops.forEach(function (p) { c.globalAlpha = Math.min(1, p.t * 2); g.text(p.x, p.y, p.text, 20, p.color); });
      c.globalAlpha = 1;
      if (flashMsg) { c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.font = '900 26px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(flashMsg.text, W / 2, g.H * .2, W - 20); c.fillStyle = '#fff'; c.fillText(flashMsg.text, W / 2, g.H * .2, W - 20); }
      c.restore();
    }
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (!document.hidden) { step(dt); render(); if (running) updateHud(); }
      requestAnimationFrame(frame);
    }

    function back() {
      if (window.parent !== window) { parent.postMessage('arcade-exit', '*'); return; }
      if (window.opener) { window.close(); return; }
      if (history.length > 1) history.back(); else location.href = '../../room/index.html';
    }
    function begin() { reset(); start.hidden = true; end.hidden = true; running = true; hud.style.visibility = 'visible'; music(true); }
    function paid() {
      if (starting) return; starting = true; unlock();
      var p = (window.ArcadeTokens && !TEST) ? ArcadeTokens.play(def.title) : Promise.resolve(true);
      p.then(function (ok) { starting = false; if (ok) begin(); });
    }
    /* the launch screen: the game's painting fills the phone, name and high score on top, Play at the bottom */
    function showStart() {
      var best = window.ArcadeScores && ArcadeScores.high(def.id);
      start.innerHTML = '<div class="art" style="background-image:url(ad.jpg)"></div><header><h1>' + esc(def.title) + '</h1>' +
        '<p class="hi">' + (best ? '<span>★ High score</span> <b>' + esc(best.name) + ' ' + best.score + '</b>' : '<span>★ No high score yet</span>') + '</p></header>' +
        '<footer><p>' + esc(def.how) + (def.goal ? ' Reach ' + def.goal + ' to win.' : '') + '</p>' +
        '<button class="btn" id="play">Play · 1 token</button>' + (INARCADE ? '<button class="btn alt" id="back">Back to arcade</button>' : '') + '</footer>';
      start.querySelector('#play').onclick = paid;
      var b = start.querySelector('#back'); if (b) b.onclick = back;
    }
    function finish() {
      var score = Math.floor(g.score), place = 0, S = window.ArcadeScores;
      if (S && !TEST) place = S.add(def.id, score);
      var show = function () {
        running = false; hud.style.visibility = 'hidden'; music(false);
        var rows = S ? S.top(def.id, 3).map(function (r, i) { return '<li><span>' + (i + 1) + '. ' + esc(r.name) + '</span><b>' + r.score + '</b></li>'; }).join('') : '';
        end.innerHTML = '<div class="panel"><h1>' + (g.won ? 'You win!' : 'Game over') + '</h1>' + (g.endMsg ? '<p>' + esc(g.endMsg) + '</p>' : '') +
          '<div class="big">' + score + '</div>' + (def.label ? '<p>' + esc(def.label) + '</p>' : '') + (place === 1 ? '<p>New high score!</p>' : '') + (rows ? '<ol>' + rows + '</ol>' : '') +
          '<button class="btn" id="again">Play again · 1 token</button><button class="btn alt" id="done">' + (INARCADE ? 'Back to arcade' : 'Done') + '</button></div>';
        end.hidden = false;
        end.querySelector('#again').onclick = paid;
        end.querySelector('#done').onclick = INARCADE ? back : function () { end.hidden = true; showStart(); start.hidden = false; };
      };
      if (TEST) show(); else setTimeout(show, 900);
    }

    function at(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * g.H / r.height }; }
    function point(kind, x, y) {
      var p = g.pointer;
      if (kind === 'down') { p.down = true; p.sx = x; p.sy = y; p.t0 = g.t; }
      p.x = x; p.y = y; p.dx = x - p.sx; p.dy = y - p.sy; p.dur = g.t - p.t0;
      if (kind === 'up') p.down = false;
      if (running && !g.over && def[kind]) def[kind](g, p);
    }
    var finger = null;
    cv.addEventListener('pointerdown', function (e) { if (finger != null) return; finger = e.pointerId; unlock(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} var q = at(e); point('down', q.x, q.y); });
    cv.addEventListener('pointermove', function (e) { if (e.pointerId !== finger) return; var q = at(e); point('move', q.x, q.y); });
    function lift(e) { if (e.pointerId !== finger) return; finger = null; var q = at(e); point('up', q.x, q.y); }
    cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('visibilitychange', function () { if (AC) AC[document.hidden ? 'suspend' : 'resume'](); });
    addEventListener('resize', resize);

    hud.style.visibility = 'hidden'; reset(); showStart(); resize();
    if (!TEST) requestAnimationFrame(frame);

    /* test hooks: the bot plays through the same pointer calls a finger makes */
    window.__arc = {
      def: def, g: g, begin: begin,
      pointer: point,
      run: function (secs, useBot) {
        var dt = 1 / 30;
        for (var i = 0; i < secs * 30 && !g.over; i++) { if (useBot && def.bot) def.bot(g, point); step(dt); if (i % 6 === 0) render(); }
        render(); updateHud();
        return { over: g.over, won: g.won, score: Math.floor(g.score), t: Math.round(g.t) };
      }
    };
  }
  window.Arcade = { game: game };
})();
