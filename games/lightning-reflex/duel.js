/* Lightning Reflex showdown: 2 to 4 players, one screen, a zone each. First finger on the GOLD wins the strike; first to five. */
(function () {
  'use strict';
  if (!window.Versus) return;
  var TARGET = 5, V = window.Versus, AC = null;
  var css = document.createElement('style');
  css.textContent = '#duel{position:fixed;inset:0;z-index:50;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:6px;padding:calc(58px + env(safe-area-inset-top,0px)) 6px calc(6px + env(safe-area-inset-bottom,0px));background:#07040f;touch-action:none;font-family:system-ui,-apple-system,sans-serif}' +
    '.z{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-radius:18px;border:5px solid var(--p);background:#140f33;color:#fff;text-align:center;touch-action:none;transition:none}' +
    '.z.wide{grid-column:1/3}.z.flip{transform:rotate(180deg)}.z b{font:900 italic 40px/1.05 system-ui,sans-serif}.z i{font:800 16px/1.2 system-ui,sans-serif;font-style:normal;opacity:.85}.z u{font:900 22px system-ui;text-decoration:none;letter-spacing:4px;color:var(--p)}' +
    '#duel.go .z{background:#ffe23d;color:#1a1200}#duel.rain .z{background:#1c4fa8}#duel.wind .z{background:#12805a}#duel .z.out{background:#2a0d18;color:#ff9aa8}#duel .z.won{background:var(--p);color:#10061f}#duel.go .z u,#duel .z.won u{color:#1a1200}' +
    '#duel-quit{position:absolute;right:8px;top:calc(8px + env(safe-area-inset-top,0px));min-width:72px;min-height:44px;border:1px solid #666;border-radius:12px;background:#1b1640;color:#fff;font:800 15px system-ui}';
  document.head.appendChild(css);

  function beep(f, d, type) {
    if (!AC) return; var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
  }

  function match(n) {
    var box = document.createElement('div'), zones = [], score = [], out = [], state = 'ready', timer = 0, since = 0, decoys = 0;
    box.id = 'duel';
    // two players sit face to face; three or four take a corner each, the far side reading upside down
    var order = n === 2 ? [[0, 'wide'], [1, 'wide flip', true]] : n === 3 ? [[0, 'wide'], [1, 'flip'], [2, 'flip']] : [[0, ''], [1, ''], [2, 'flip'], [3, 'flip']];
    var places = n === 2 ? [1, 0] : n === 3 ? [1, 2, 0] : [2, 3, 0, 1]; // grid order: top row first
    places.forEach(function (k) {
      var o = order[k], z = document.createElement('div'); z.className = 'z ' + o[1]; z.style.setProperty('--p', V.P[o[0]].c); z.setAttribute('data-p', o[0]);
      z.addEventListener('pointerdown', function (e) { e.preventDefault(); hit(o[0]); }); zones[o[0]] = z; box.appendChild(z);
    });
    for (var i = 0; i < n; i++) { score[i] = 0; out[i] = false; }
    var quit = document.createElement('button'); quit.id = 'duel-quit'; quit.textContent = 'Quit'; box.appendChild(quit);
    quit.onclick = function () { close(); };
    document.body.appendChild(box);

    function dots(i) { return new Array(score[i] + 1).join('\u25CF') + new Array(TARGET - score[i] + 1).join('\u25CB'); }
    function show(cls, big, small, winner) {
      box.className = cls || '';
      zones.forEach(function (z, i) {
        z.classList.toggle('out', out[i]); z.classList.toggle('won', winner === i);
        z.innerHTML = '<i>' + V.P[i].n + '</i><b>' + (out[i] ? 'TOO SOON' : winner != null && winner !== i ? 'Beaten' : big) + '</b><i>' + (out[i] ? 'sit this one out' : winner != null && winner !== i ? '' : small) + '</i><u>' + dots(i) + '</u>';
      });
    }
    function later(ms, fn) { clearTimeout(timer); timer = setTimeout(fn, ms); }
    function round() {
      out = out.map(function () { return false; }); state = 'wait'; show('', 'WAIT', 'tap on gold');
      later(1300 + Math.random() * 2400, signal);
    }
    function signal() {
      if (decoys < 2 && Math.random() < .3) { // a fake-out: rain or wind, not gold
        var kind = Math.random() < .5 ? 'rain' : 'wind'; decoys++; state = 'decoy'; beep(160, .3, 'triangle'); show(kind, kind.toUpperCase(), 'not this one');
        return later(900, function () { state = 'wait'; show('', 'WAIT', 'tap on gold'); later(800 + Math.random() * 1800, signal); });
      }
      decoys = 0; state = 'go'; since = performance.now(); show('go', 'TAP!', ''); beep(880, .18);
      later(2500, round);
    }
    function hit(i) {
      if (out[i] || state === 'ready' || state === 'done') return;
      if (state !== 'go') {
        out[i] = true; beep(120, .25, 'sawtooth');
        if (out.every(Boolean)) { state = 'done'; show('', 'WAIT', ''); return later(1100, round); }
        return show(box.className, state === 'decoy' ? box.className.toUpperCase() : 'WAIT', 'tap on gold');
      }
      state = 'done'; score[i]++; beep(1320, .25);
      var ms = Math.round(performance.now() - since);
      show('', ms + ' ms', 'first!', i);
      later(1400, function () {
        if (score[i] < TARGET) return round();
        close();
        V.results(score.map(function (s, p) { return { i: p, score: s }; }), function () { match(n); });
      });
    }
    function hidden() { if (!document.hidden && state !== 'ready') round(); else clearTimeout(timer); }
    function close() { clearTimeout(timer); state = 'ready'; document.removeEventListener('visibilitychange', hidden); box.remove(); }
    document.addEventListener('visibilitychange', hidden);
    show('', 'Ready?', 'first to ' + TARGET); later(1800, round);
    window.__duel = { hit: hit, state: function () { return state; }, score: score, signal: signal };
  }

  var starting = false;
  document.addEventListener('click', function (e) { // the engine's Play button runs the solo game; a showdown starts here instead
    var b = e.target.closest && e.target.closest('#play'); if (!b || V.n < 2) return;
    e.stopPropagation(); e.preventDefault(); if (starting) return; starting = true;
    var C = window.AudioContext || window.webkitAudioContext; if (C && !AC) AC = new C(); if (AC && AC.state !== 'running') AC.resume();
    var p = window.ArcadeTokens ? window.ArcadeTokens.play('Lightning Reflex') : Promise.resolve(true);
    p.then(function (ok) { starting = false; if (ok) match(V.n); });
  }, true);
  V.setup(4);
})();
