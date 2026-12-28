/* HiP Arcade scores: one player name and local high scores, shared by every game on the same web address.
   Stays on the device. No accounts, no server, nothing sent anywhere. See HOW-TO-scores-and-sound.md. */
(function () {
  'use strict';
  var NAME = 'hip-player', KEY = 'hip-scores-v1', KEEP = 10, memName = '', memScores = {};
  var WORDS = ['ACE', 'NOVA', 'ZIP', 'PIXEL', 'TURBO', 'COMET', 'DASH', 'BOLT'];
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function clean(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10); }
  function all() { var s = null; try { s = JSON.parse(read(KEY)); } catch (e) {} return s && typeof s === 'object' ? s : memScores; }
  function list(game) { var a = all()[game]; return Array.isArray(a) ? a : []; }
  window.ArcadeScores = {
    /* the player's nickname; one is made up the first time, so it is always filled in */
    name: function () {
      var n = clean(read(NAME) || memName);
      if (!n) { n = WORDS[Math.floor(Math.random() * WORDS.length)] + ' ' + (10 + Math.floor(Math.random() * 90)); memName = n; write(NAME, n); }
      return n;
    },
    setName: function (s) { var n = clean(s); if (n) { memName = n; write(NAME, n); } return this.name(); },
    /* call once when a game ends; returns the place made (1 = new record) or 0 */
    add: function (game, score) {
      score = Math.floor(Number(score));
      if (!game || !isFinite(score) || score <= 0) return 0;
      var s = all(), row = { name: this.name(), score: score, at: Date.now() }, a = list(game).concat(row);
      a.sort(function (x, y) { return y.score - x.score || x.at - y.at; });
      a = a.slice(0, KEEP); s[game] = a; memScores = s; write(KEY, JSON.stringify(s));
      return a.indexOf(row) + 1;
    },
    top: function (game, n) { return list(game).slice(0, n || KEEP); },
    high: function (game) { return list(game)[0] || null; }
  };
})();
