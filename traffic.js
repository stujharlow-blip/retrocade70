/* Front-door counter and who-is-playing-what, sent to our own small server.
   OFF unless the build gives it an address (hooks.py, HIP_STATS_URL): with no address nothing is stored or sent.
   13 and over only: an arcade nickname, best scores and a random id for this phone. Never an email.
   Under 13 (rank 0): nothing is sent. KIDS_COUNT=true would add one bare "+1" per visit, no id, no name; leave it off until a lawyer agrees. */
export const STATS_URL = 'https://arcade-stats.retrocade70.workers.dev';
export const KIDS_COUNT = false;
const KEEP = 'hip-visit-v1', ID = 'hip-traffic-id', BACK = 30 * 60000;
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => b.toString(36).padStart(2, '0')).join('');
const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
const set = (s, k, v) => { try { s.setItem(k, v); } catch (e) {} };

let visit = null, playing = null, dirty = new Set(), timer = 0, shown = true, door = null, bests = {}, hall = null;
const keep = () => visit && set(sessionStorage, KEEP, JSON.stringify(visit));
function count() { if (!playing) return; const t = Date.now(); if (shown) { visit.games[playing.id].secs += Math.min(65, (t - playing.at) / 1000); dirty.add(playing.id); } playing.at = t; }

function send(leaving) {
  if (!STATS_URL || !visit) return;
  count(); visit.last = Date.now(); keep();
  let id = get(localStorage, ID); if (!id) set(localStorage, ID, (id = rid()));
  const ids = [...dirty], body = JSON.stringify({ v: visit.v, p: id, nick: window.ArcadeScores?.name() || '', door: visit.door, exit: visit.exit,
    games: Object.fromEntries(ids.map(g => [g, { ...visit.games[g], secs: Math.round(visit.games[g].secs) }])), bests });
  const sent = { ...bests };
  // plain text, so the browser needs no permission round trip; totals are whole, so a lost message is made good by the next
  if (leaving && navigator.sendBeacon) return void navigator.sendBeacon(STATS_URL + '/in', body);
  fetch(STATS_URL + '/in', { method: 'POST', body, keepalive: true }).then(r => { if (!r.ok) return; ids.forEach(g => dirty.delete(g)); for (const [g, n] of Object.entries(sent)) if (bests[g] === n) delete bests[g]; }).catch(() => {});
}

/* the public hall of fame: rankings and arcade names only. null = show this phone's own scores instead */
async function fame() {
  if (!STATS_URL || !(door > 0)) return null;
  if (hall && Date.now() - hall.at < 30000) return hall.data;
  try {
    const stop = new AbortController(); setTimeout(() => stop.abort(), 4000);
    const r = await fetch(STATS_URL + '/fame', { signal: stop.signal }); if (!r.ok) return null;
    hall = { at: Date.now(), data: await r.json() }; return hall.data;
  } catch (e) { return null; }
}

export const Traffic = {
  fame, hall: fame,
  /* saved: this phone's best score in each game, from before now */
  enter(rank, saved) {
    door = rank; bests = {};
    if (!STATS_URL) return;
    if (!(rank > 0)) {
      visit = playing = null; clearInterval(timer);
      if (KIDS_COUNT && !get(sessionStorage, 'hip-kid-counted')) { set(sessionStorage, 'hip-kid-counted', '1'); fetch(STATS_URL + '/in', { method: 'POST', body: '{"kid":1}' }).catch(() => {}); }
      return;
    }
    let old = null; try { old = JSON.parse(get(sessionStorage, KEEP)); } catch (e) {}
    // a reload, or a short trip away, is the same visit; walking out by the front door ends it
    visit = old && old.exit !== 'street' && Date.now() - old.last < BACK ? old : { v: rid(), games: {}, last: Date.now() };
    bests = { ...saved }; visit.door = rank; visit.exit = ''; playing = null; dirty = new Set(Object.keys(visit.games));
    send(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden) send(); }, 60000);
  },
  street() { door = null; if (!visit) return; this.closed(); visit.exit = 'street'; send(); clearInterval(timer); visit = null; },
  opened(id) { if (!visit) return; this.closed(); (visit.games[id] ||= { plays: 0, finishes: 0, secs: 0 }).plays++; playing = { id, at: Date.now(), done: 0 }; dirty.add(id); send(); },
  finished(score) { if (!playing) return; if (score > 0) bests[playing.id] = Math.max(bests[playing.id] || 0, score); const g = visit.games[playing.id]; if (playing.done++ && playing.id !== 'keep') g.plays++; g.finishes++; dirty.add(playing.id); send(); },
  closed() { if (!playing) return; count(); playing = null; send(); }
};

if (STATS_URL) {
  addEventListener('pagehide', () => { if (visit) { visit.exit = 'closed'; send(true); } });
  addEventListener('pageshow', () => { if (visit?.exit === 'closed') { visit.exit = ''; send(); } });
  document.addEventListener('visibilitychange', () => { if (!visit) return; if (document.hidden) { send(true); shown = false; } else { shown = true; if (playing) playing.at = Date.now(); visit.exit = ''; send(); } });
  // say so at the door
  document.querySelector('#signin')?.insertAdjacentHTML('beforeend', '<p style="font-size:12px;opacity:.75">13 and up: visits, games and scores are counted. Your arcade name and best scores can show in the hall of fame.</p>');
}
