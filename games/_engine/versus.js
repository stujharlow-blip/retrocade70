/* HiP Arcade: 2 to 4 players sharing one phone or iPad. No server.
   A game calls Versus.setup(max): a "how many players" row appears above its #play button.
   One token still starts the whole match. Match scores are never added to the high score board. */
(function () {
  'use strict';
  var P = [{ n: 'Teal', c: '#2fe6d0' }, { n: 'Pink', c: '#ff4f8b' }, { n: 'Gold', c: '#ffd34d' }, { n: 'Violet', c: '#a78bfa' }];
  var V = window.Versus = { n: 1, P: P };
  var css = '.vs-row{display:flex;gap:8px;margin:0 0 4px;width:100%}.vs-row button{flex:1;min-width:0;min-height:44px;padding:4px 2px;border:0;border-radius:12px;background:#2b2350;color:#fff;font:800 14px/1.2 system-ui,-apple-system,sans-serif;cursor:pointer}' +
    '.vs-row button[aria-pressed=true]{background:#fff;color:#140b2e}' +
    '.vs-veil{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;background:#05030ff2;color:#fff;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(16px + env(safe-area-inset-bottom,0px));font:700 16px/1.35 system-ui,-apple-system,sans-serif;text-align:center}' +
    '.vs-box{margin:auto;width:100%;max-width:340px}.vs-box h2{font:900 italic 32px/1.15 system-ui,sans-serif;margin:0 0 8px}.vs-box p{margin:6px 0;color:#d8d2f0}' +
    '.vs-box button{display:block;width:100%;min-height:56px;margin:10px 0 0;border:0;border-radius:14px;font:900 18px system-ui,-apple-system,sans-serif;background:#ffd34d;color:#221500;cursor:pointer}.vs-box button.alt{background:#2b2350;color:#fff}' +
    '.vs-box ol{list-style:none;margin:10px 0;padding:0}.vs-box li{display:flex;justify-content:space-between;padding:6px 12px;font-size:20px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  V.setup = function (max) {
    function add() {
      var play = document.getElementById('play');
      if (!play || (play.previousElementSibling && play.previousElementSibling.className === 'vs-row')) return;
      var row = document.createElement('div'); row.className = 'vs-row';
      for (var i = 1; i <= max; i++) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-n', i); b.setAttribute('aria-pressed', i === V.n);
        b.textContent = i === 1 ? '1 player' : i + ' players';
        row.appendChild(b);
      }
      row.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return; e.stopPropagation(); V.n = +t.getAttribute('data-n');
        Array.prototype.forEach.call(row.children, function (x) { x.setAttribute('aria-pressed', x === t); });
      });
      play.parentNode.insertBefore(row, play);
    }
    new MutationObserver(add).observe(document.body, { childList: true, subtree: true }); add();
  };

  function veil(html) {
    var v = document.createElement('div'); v.className = 'vs-veil'; v.innerHTML = '<div class="vs-box">' + html + '</div>'; document.body.appendChild(v); return v;
  }
  function tap(v, sel, fn) {
    var at = Date.now();
    v.querySelector(sel).addEventListener('click', function (e) { e.stopPropagation(); if (Date.now() - at < 450) return; v.remove(); fn(); }); // a finger still busy playing can't skip the screen
  }
  /* "pass the phone to Pink" */
  V.turn = function (i, detail, done) {
    var v = veil('<h2 style="color:' + P[i].c + '">' + P[i].n + ', you\u2019re up</h2><p>' + (detail || '') + '</p><button id="vs-go">Ready</button>');
    tap(v, '#vs-go', done);
  };
  /* rows: [{i: player number from 0, score}] ; again() restarts the match and takes its own token */
  V.results = function (rows, again, noScores, headline) {
    var sorted = rows.slice().sort(function (a, b) { return b.score - a.score; }), tie = sorted.length > 1 && sorted[0].score === sorted[1].score;
    var v = veil('<h2 style="color:' + (tie ? '#fff' : P[sorted[0].i].c) + '">' + (headline || (tie ? 'It\u2019s a tie!' : (sorted[0].name || P[sorted[0].i].n) + ' wins!')) + '</h2><ol>' +
      sorted.map(function (r) { return '<li style="color:' + P[r.i].c + '"><span>' + (r.name || P[r.i].n) + '</span><span>' + (noScores ? '' : r.score) + '</span></li>'; }).join('') +
      '</ol><button id="vs-again">Play again \u00b7 1 token</button><button class="alt" id="vs-done">Done</button>');
    var at = Date.now();
    v.querySelector('#vs-again').addEventListener('click', function (e) {
      e.stopPropagation(); if (Date.now() - at < 600) return;
      if (!window.ArcadeTokens.take()) { this.textContent = 'Out of tokens'; return; }
      v.remove(); again();
    });
    tap(v, '#vs-done', V.leave);
  };
  V.leave = function () {
    if (window.parent !== window) window.parent.postMessage('arcade-exit', '*');
    else if (new URLSearchParams(location.search).get('arcade') === '1') location.href = '../../index.html';
    else location.reload();
  };
})();
