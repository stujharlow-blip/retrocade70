/* HiP Arcade tokens: drop-in for any game.
   <script src="tokens.js"></script>
   if (await ArcadeTokens.play('Game name')) startTheGame();
   Placeholder build: balance lives on this device (one web address only) and nothing is charged.
   The real version replaces load/save with the server ledger. */
(function () {
  'use strict';
  var DAILY = 100, REFILL = 100, COST = 1, KEY = 'hip-arcade-v3', memory = null, busy = false, host, root;

  function today() { // the arcade day turns over at midnight Eastern
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    s = s || memory;
    return s && typeof s.balance === 'number' ? s : { balance: 0, day: '' };
  }
  function save(s) {
    memory = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    document.dispatchEvent(new CustomEvent('arcade-balance'));
  }
  function deposit() { // tops up to DAILY once a day; unused tokens do not pile up
    var s = load(), d = today(), added = 0;
    if (s.day !== d) { added = Math.max(0, DAILY - s.balance); s.balance += added; s.day = d; save(s); }
    return added;
  }
  function pending() { var s = load(); return s.day === today() ? 0 : Math.max(0, DAILY - s.balance); }

  var CSS = ':host{all:initial}' +
    '.veil{position:fixed;inset:0;z-index:2147483647;display:flex;overflow:auto;background:#0b0720;color:#fff;' +
    'font:700 16px/1.35 system-ui,-apple-system,sans-serif;text-align:center;opacity:0;transition:opacity .25s;' +
    'padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box}' +
    '.veil.on{opacity:1}.box{margin:auto;width:100%;max-width:340px}' +
    '.coin{width:64px;height:64px;margin:0 auto 12px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a3,#f2a900 70%);' +
    'border:4px solid #b57700;box-sizing:border-box;color:#6b4300;font-size:26px;line-height:56px}' +
    '.drop{animation:drop .7s ease-in forwards}@keyframes drop{0%{transform:translateY(-30px)}55%{transform:translateY(0)}100%{transform:translateY(34px) scaleY(.05);opacity:0}}' +
    '.big{font-size:56px;line-height:1.1;color:#ffd34d}h2{font-size:24px;margin:0 0 8px}p{margin:6px 0;color:#d8d2f0}' +
    'ul{list-style:none;padding:0;margin:8px 0}li{margin:4px 0}' +
    'button{display:block;width:100%;min-height:48px;margin:8px 0 0;padding:8px 12px;border:0;border-radius:12px;font:inherit;' +
    'background:#ffd34d;color:#221500;cursor:pointer}button.alt{background:#2b2350;color:#fff}' +
    '@media (prefers-reduced-motion:reduce){.drop{animation:none}}';

  function show(html) {
    if (!host) {
      host = document.createElement('div');
      root = host.attachShadow({ mode: 'open' });
      document.body.appendChild(host);
    }
    root.innerHTML = '<style>' + CSS + '</style><div class="veil" role="dialog" aria-modal="true" aria-live="polite"><div class="box">' + html + '</div></div>';
    var v = root.querySelector('.veil');
    void v.offsetWidth; v.classList.add('on');
    return v;
  }
  function close(v, done) {
    v.classList.remove('on');
    v.style.pointerEvents = 'none';
    setTimeout(function () { if (v.isConnected) v.remove(); if (done) done(); }, 260);
  }

  var WAIT = 24 * 3600 * 1000; // one free refill every 24 hours, counted from the last one (Stu, 2026-12-27)
  function refillWait() { var s = load(); // milliseconds until the next free refill
    if (!s.refilledAt) return s.refilled === today() ? WAIT : 0;
    return Math.max(0, Math.min(WAIT, s.refilledAt + WAIT - Date.now())); }
  function refillReady() { return refillWait() === 0; }
  function giveRefill() { var s = load(); s.balance += REFILL; s.refilled = today(); s.refilledAt = Date.now(); save(s); }

  /* The free refill: one a day, taken when a game ends or when out of tokens, never mid-game.
     It runs after the player taps the refill button. When the arcade room exists, the attendant's
     scene plugs in here: ArcadeTokens.refillScene = function () { return promise; }  (true = give it) */
  function takeRefill(v, done) {
    v.style.pointerEvents = 'none';
    Promise.resolve(window.ArcadeTokens.refillScene()).then(function (yes) {
      if (yes) giveRefill();
      done(!!yes);
    }, function () { done(false); });
  }
  function refillLabel() { return '<button data-refill>Get ' + REFILL + ' free tokens</button>'; }

  function outOfTokens(game, resolve) {
    var v = show('<h2>Out of tokens</h2><p>You have a free refill waiting.</p>' + refillLabel() + '<button class="alt" data-no>Not now</button>');
    function leave() { close(v, function () { busy = false; resolve(false); }); }
    v.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-no')) return leave();
      takeRefill(v, function (got) { if (got) spend(game, REFILL, resolve); else leave(); });
    });
  }

  /* Call when a game ends. Resolves true if the player starts another (token already spent). */
  function gameOver(game) {
    if (busy) return Promise.resolve(false);
    busy = true;
    return new Promise(function (resolve) {
      var v = show('<h2>Game over</h2><div class="big">' + load().balance + '</div><p>tokens</p>' +
        (refillReady() ? refillLabel() : '') + '<button data-again>Play again \u00b7 1 token</button><button class="alt" data-done>Done</button>');
      v.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-refill')) return takeRefill(v, function (got) {
          v.style.pointerEvents = '';
          if (got) { root.querySelector('.big').textContent = load().balance; b.remove(); }
        });
        var again = b.hasAttribute('data-again');
        close(v, function () { busy = false; if (again) play(game).then(resolve); else resolve(false); });
      });
    });
  }

  function paywall(resolve) {
    var v = show('<h2>Out of tokens</h2><p>' + DAILY + ' more free tokens arrive tomorrow.</p><h2>Arcade Plan</h2>' +
      '<ul><li>Unlimited play</li><li>Send in your game idea</li><li>More perks coming</li></ul>' +
      '<button data-plan>$2 a month</button><button data-plan>$20 a year</button>' +
      '<p id="note" role="status"></p><button class="alt" data-back>Not now</button>');
    v.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-plan')) root.getElementById('note').textContent = 'The plan is not open yet. Nothing was charged.';
      else close(v, function () { busy = false; resolve(false); });
    });
  }

  function spend(game, added, resolve) {
    var s = load(), before = s.balance;
    s.balance -= COST; save(s);
    var v = show('<div class="coin">1</div><p id="g"></p><div class="big">' + before + '</div><p>tokens</p>' +
      (added ? '<p>+' + added + ' free tokens added</p>' : ''));
    root.getElementById('g').textContent = game || '';
    setTimeout(function () {
      root.querySelector('.coin').classList.add('drop');
      root.querySelector('.big').textContent = s.balance;
    }, 600);
    // hold, start the game underneath, then fade the balance away
    setTimeout(function () { resolve(true); close(v, function () { busy = false; }); }, 1700);
  }

  /* Resolves true when the token is spent and the screen is fading into the game.
     Out of tokens: today's free refill first, then the arcade plan. */
  function play(game) {
    if (busy) return Promise.resolve(false);
    busy = true;
    return new Promise(function (resolve) {
      var added = deposit();
      if (load().balance >= COST) return spend(game, added, resolve);
      if (refillReady()) return outOfTokens(game, resolve);
      paywall(resolve);
    });
  }

  window.ArcadeTokens = {
    play: play,
    DAILY: DAILY, REFILL: REFILL,
    gameOver: gameOver,
    // For games that show the token on their own button: no screens, same rules.
    take: function () { deposit(); var s = load(); if (s.balance < COST) return false; s.balance -= COST; save(s); return true; },
    refill: function () { if (!refillReady()) return false; giveRefill(); return true; },
    refillScene: function () { return true; },
    refillReady: refillReady,
    refillWait: refillWait,
    everRefilled: function () { return !!load().refilledAt; },
    balance: function () { return load().balance; },
    pending: pending,
    collect: deposit,
    refund: function () { var s = load(); s.balance += COST; save(s); }, // if a game fails to load
    _set: function (n) { var s = load(); s.balance = n; s.day = today(); save(s); }, // demo only
    _reset: function () { memory = null; try { localStorage.removeItem(KEY); } catch (e) {} document.dispatchEvent(new CustomEvent('arcade-balance')); }
  };
})();

if (window.parent !== window) window.ArcadeTokens.refillReady = () => false;   // refills are at the gamekeeper
