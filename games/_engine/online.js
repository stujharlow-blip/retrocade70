/* HiP Arcade: play someone on another phone. OFF unless an address is set here (or window.HIP_ROOMS_URL)
   AND the room opened the game with ?teen=1, which it must only do for players who came in 13 or over. */
(function () {
  'use strict';
  var SERVER = 'https://arcade-rooms.retrocade70.workers.dev'; // the game-room server, on since 2026-12-30
  var url = window.HIP_ROOMS_URL || SERVER;
  window.Online = {
    available: function () { return !!url && !!window.WebSocket && new URLSearchParams(location.search).get('teen') === '1'; },
    /* on: {match(player), data(numbers), left()} ; returns {send(numbers), close()} */
    join: function (game, on) {
      var ws, closed = false, told = false, ping;
      function gone() { if (closed || told) return; told = true; clearInterval(ping); on.left(); }
      try { ws = new WebSocket(url.replace(/^http/, 'ws') + '/join?game=' + game); } catch (e) { return { send: function () {}, close: function () {} }; }
      ws.onopen = function () { ping = setInterval(function () { if (ws.readyState === 1) ws.send('ping'); }, 10000); };
      ws.onmessage = function (e) {
        if (closed || e.data === 'pong') return;
        var m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (Array.isArray(m)) on.data(m); else if (m.t === 'match') { clearInterval(ping); on.match(m.player); } else if (m.t === 'left') gone();
      };
      ws.onclose = gone;
      return {
        send: function (a) { if (ws.readyState === 1) ws.send(JSON.stringify(a)); },
        close: function () { closed = true; clearInterval(ping); try { ws.close(1000); } catch (e) {} }
      };
    }
  };
})();
