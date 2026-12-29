/* Play stats, shared records, clans and the owner's page.
   Shared through the artifact's own database when there is one (claude.use('db')); otherwise everything stays on the phone.
   Under 13 (rank 0): nothing is ever read from or sent to the database. No emails, no chat, made-up nicknames only.
   Declare: capabilities {db:{rules:[{path:"players",read:"interact",write:"owner"},{path:"players/{self}",write:"interact"},
            {path:"clans",read:"interact",write:"owner"},{path:"clans/{self}",write:"interact"}]}, user:{}} */
import { badWord } from './words.js';
import { Traffic } from './traffic.js';
const KEY = 'hip-social-v1';
/* The arcade's own address. Only a plain #name travels with a claude.ai link, so an invite is <address>#join-<code>-<logo>-<name>, so the clan can be shown before an age is picked. */
const ARCADE_URL = location.origin + location.pathname;
const joinParts = () => /^#join-([a-z0-9]{4,12})(?:-(\d{4})-([a-z0-9-]{1,16}))?$/.exec(location.hash);
const joinCode = () => joinParts()?.[1] || '';
const teamName = () => { try { const t = cleanName(localStorage.getItem('hip-team')); return badWord(t) ? '' : t; } catch (e) { return ''; } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => (Number.isFinite(+v) && +v > 0 ? Math.min(Math.floor(+v), 1e9) : 0);
const rid = () => Math.random().toString(36).slice(2, 10);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
const mine = read() || {};
mine.device ||= rid(); mine.grown ||= { games: {} }; mine.kid ||= { games: {} }; mine.grown.door ||= { in: 0, street: 0 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} };

let rank = null, ui = null, catalog = [], db = null, uid = null, owner = false, players = {}, clans = {}, listening = false;
const kid = () => rank === 0;
const bucket = () => (kid() ? mine.kid : mine.grown);
const shared = () => rank > 0 && db && uid;

/* ---------- connect: only ever called for 13 and over, or by the owner ---------- */
let connecting = null;
const connect = () => connecting ||= (async () => {
  if (!window.claude?.use) return;
  const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  if (!d || !u) return;
  db = d; uid = await u.id(); owner = await u.isOwner();
})().catch(() => {});
function listen() {
  if (listening || !db) return; listening = true;
  const into = map => snap => { for (const k of Object.keys(map)) delete map[k]; for (const d of snap.docs) map[d.id] = d.data(); };
  db.collection('players').onSnapshot(into(players), () => {});
  db.collection('clans').onSnapshot(into(clans), () => {});
}

/* one write at a time; each phone only ever changes its own part of its player's record */
let chain = Promise.resolve(), timer = 0, failed = false;
function push(wait = 2500) { clearTimeout(timer); timer = setTimeout(send, wait); }
function send() {
  if (!shared()) return chain;
  return chain = chain.then(async () => {
    if (!shared()) return;
    const ref = db.doc('players/' + uid);
    const body = { nick: ArcadeScores.name(), tokens: ArcadeTokens.balance(), clan: mine.clan || '', code: mine.code || '', seen: Date.now(), devices: { [mine.device]: { games: mine.grown.games, door: mine.grown.door } } };
    const there = await ref.get();
    await (there.exists ? ref.update(body) : ref.set(body));
    failed = false;
  }).catch(() => { failed = true; });
}

/* ---------- counting ---------- */
const rec = id => (bucket().games[id] ||= { plays: 0, finishes: 0, secs: 0, best: 0, views: 0 });
let now = null;
function tick() { if (now && !document.hidden) { const t = Date.now(); rec(now.id).secs += Math.min(5, (t - now.at) / 1000); now.at = t; } else if (now) now.at = Date.now(); }
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => { if (now) now.at = Date.now(); save(); if (document.hidden) send(); });

export const Social = {
  setup(list, tools) { catalog = list; ui = tools; document.addEventListener('arcade-balance', () => shared() && push()); this.doorButton(); this.inviteNote(); addEventListener('hashchange', () => { this.inviteNote(); if (rank != null) this.arrived(); }); },
  async enter(r) { rank = r; if (r > 0) mine.grown.door.in++, save(); Traffic.enter(r, r > 0 ? Object.fromEntries(Object.entries(mine.grown.games).map(([id, g]) => [id, num(g.best)]).filter(([, b]) => b > 0)) : {}); if (r > 0) { await connect(); if (shared()) { listen(); push(500); } } },
  leave() {
    this.closed();
    if (rank > 0) {
      mine.grown.door.street++; save();
      // written now: by the time a queued send ran, the age would be forgotten and it would be skipped
      if (shared()) { const ref = db.doc('players/' + uid), part = { devices: { [mine.device]: { door: { ...mine.grown.door } } } }; chain = chain.then(() => ref.update(part)).catch(() => {}); }
    }
    Traffic.street(); rank = null;
  },

  /* a game is on screen; its score report (if it makes one) counts as a finish */
  opened(id, frame) {
    this.closed();
    const g = rec(id); g.plays++; save(); Traffic.opened(id); now = { id, at: Date.now(), done: 0 };
    const hook = () => {
      try {
        const S = frame.contentWindow.ArcadeScores; if (!S || S.counted) return;
        const add = S.add; S.counted = true;
        S.add = (key, score) => { if (now) { const g = rec(now.id); if (now.done++ && now.id !== 'keep') g.plays++; g.finishes++; g.best = Math.max(g.best, num(score)); save(); push(); Traffic.finished(num(score)); } return add.call(S, key, score); };
      } catch (e) {}
    };
    frame.addEventListener('load', hook); now.unhook = () => frame.removeEventListener('load', hook);
  },
  closed() { Traffic.closed(); if (!now) return; tick(); now.unhook?.(); now = null; save(); push(300); },
  trailer(id) { rec(id).views++; save(); push(); },

  /* best score anyone in the arcade has made on this game */
  record(id) {
    if (!shared()) return null;
    let top = null;
    for (const p of Object.values(players)) for (const d of Object.values(p.devices || {})) { const s = num(d.games?.[id]?.best); if (s && (!top || s > top.score)) top = { name: p.nick, score: s }; }
    return top;
  },

  /* the hall of fame, 13 and over: the shared arcade, else the public stats server, else this phone. See hall.js. */
  async hall() {
    if (!(rank > 0)) return null;
    await connect();
    let docs = null;
    if (shared()) { listen(); try { docs = (await db.collection('players').get()).docs.map(d => d.data()); } catch (e) {} }
    if (!docs) {
      const far = await Traffic.hall?.().catch(() => null); if (far) return far;
      docs = [{ nick: ArcadeScores.name(), devices: { here: { games: mine.grown.games } } }];
    }
    return fame(docs, catalog);
  },

  clans: () => clanHome(),
  /* call once the player is inside: an invite link lands on that clan's join screen */
  async arrived() { const code = joinCode(); if (code) { if (!kid()) await connect(); if (shared()) { listen(); await db.collection('clans').get().then(q => q.docs.forEach(d => (clans[d.id] = d.data()))).catch(() => {}); } invited(code); } },
  /* at the street door the invited friend sees the clan first, drawn from the link alone: no age is known yet, so no database */
  inviteNote() {
    const host = document.querySelector('#invite'), p = joinParts(); if (!host || !p) return;
    const [s, e, a, b] = [...(p[2] || '')].map(Number), said = cleanName((p[3] || '').replace(/-/g, ' ')).replace(/\b[a-z]/g, c => c.toUpperCase()), name = badWord(said) ? '' : said;
    host.innerHTML = (p[2] ? logo({ s: Object.keys(SHAPES)[s], e: Object.keys(EMBLEMS)[e], a, b }, 64) : '') + `<p>You’re invited to Loyd’s HiP Retrocade to join${name ? `<b>${esc(name)}</b>` : '<b>a clan</b>'}</p>`;
    host.hidden = false;
  },
  stats: () => statsPage(),

  /* the owner gets a quiet button at the street door; nobody else sees it */
  async doorButton() {
    const host = document.querySelector('#signin'); if (!host || !window.claude?.use) return;
    const u = await window.claude.use('user').catch(() => null);
    if (!(await u?.isOwner())) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'alt'; b.textContent = 'Owner’s stats';
    b.onclick = async () => { await connect(); listen(); b.textContent = 'Opening…'; setTimeout(() => { b.textContent = 'Owner’s stats'; statsPage(); }, 900); };
    host.appendChild(b);
  }
};

/* best in each game is worth 1000 points to whoever set it, and the rest score their share, so one big-scoring game can't swamp the others */
export function fame(docs, catalog = []) {
  const games = new Map(), people = [];
  for (const p of docs) {
    const best = {};
    for (const d of Object.values(p.devices || {})) for (const [id, v] of Object.entries(d.games || {})) {
      const g = games.get(id) || games.set(id, { plays: 0, high: null }).get(id); g.plays += num(v.plays);
      if (num(v.best) > (best[id] || 0)) best[id] = num(v.best);
    }
    for (const [id, s] of Object.entries(best)) { const g = games.get(id); if (!g.high || s > g.high.score) g.high = { name: p.nick, score: s }; }
    people.push({ name: p.nick, best });
  }
  const players = people.map(p => ({ name: p.name, games: Object.keys(p.best).length, total: Object.entries(p.best).reduce((n, [id, s]) => n + Math.round(1000 * s / games.get(id).high.score), 0) }))
    .filter(p => p.total > 0).sort((a, b) => b.total - a.total || b.games - a.games).slice(0, 20);
  const name = id => catalog.find(c => c.id === id)?.name || id;
  return { games: [...games].filter(([, g]) => g.plays || g.high).sort((a, b) => b[1].plays - a[1].plays || name(a[0]).localeCompare(name(b[0]))).map(([id, g]) => ({ id, name: name(id), high: g.high })), players };
}

/* ---------- logos: ready-made, plus shape, emblem and colors ---------- */
const SHAPES = {
  shield: 'M10 8H90V52Q90 80 50 95Q10 80 10 52Z', circle: 'M50 5A45 45 0 1 1 49.9 5Z',
  banner: 'M14 6H86V94L50 76L14 94Z', hex: 'M50 4L92 27V73L50 96L8 73V27Z'
};
const EMBLEMS = {
  bolt: 'M56 18L28 56H46L40 82L72 42H52Z', star: 'M50 18L59 40L82 41L64 56L70 79L50 66L30 79L36 56L18 41L41 40Z',
  crown: 'M24 68L20 32L36 48L50 24L64 48L80 32L76 68ZM24 72H76V80H24Z', flame: 'M50 16C70 36 74 48 68 64C64 76 56 82 48 82C34 82 27 70 30 58C32 50 38 46 40 38C46 44 46 50 46 54C54 46 54 30 50 16Z',
  moon: 'M62 20C40 22 28 36 28 52C28 70 42 80 58 80C68 80 76 76 80 68C62 72 46 62 46 46C46 34 52 26 62 20Z', rocket: 'M50 16C64 28 66 46 62 62H38C34 46 36 28 50 16ZM38 52L24 70L38 66ZM62 52L76 70L62 66ZM44 66H56L50 84Z',
  paw: 'M50 50C62 50 74 68 66 76C60 82 56 74 50 74C44 74 40 82 34 76C26 68 38 50 50 50ZM24 52a8 10 0 1 0 .1 0ZM40 28a8 10 0 1 0 .1 0ZM60 28a8 10 0 1 0 .1 0ZM76 52a8 10 0 1 0 .1 0Z',
  joystick: 'M50 16a14 14 0 1 0 .1 0ZM45 40H55V62H45ZM24 62H76L82 80H18Z'
};
const COLORS = ['#ff3fa4', '#ff8a2a', '#ffd34d', '#8dff6a', '#2fe6d0', '#4fa8ff', '#b56bff', '#ffffff', '#150c33', '#d7263d'];
const READY = [['shield', 'bolt', 8, 2], ['circle', 'star', 6, 2], ['hex', 'rocket', 5, 7], ['banner', 'crown', 9, 2], ['shield', 'flame', 8, 1], ['circle', 'moon', 8, 4], ['hex', 'paw', 0, 7], ['banner', 'joystick', 4, 8]]
  .map(([s, e, a, b]) => ({ s, e, a, b }));
const pickKey = (obj, k) => (Object.hasOwn(obj, k) ? obj[k] : Object.values(obj)[0]);
const logo = (l = {}, size = 64) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${pickKey(SHAPES, l.s)}" fill="${COLORS[l.a] || COLORS[8]}" stroke="${COLORS[l.b] || COLORS[2]}" stroke-width="5"/><path d="${pickKey(EMBLEMS, l.e)}" fill="${COLORS[l.b] || COLORS[2]}"/></svg>`;

const W1 = ['Neon', 'Turbo', 'Cosmic', 'Pixel', 'Thunder', 'Lucky', 'Shadow', 'Golden', 'Rocket', 'Midnight'];
const W2 = ['Foxes', 'Otters', 'Comets', 'Yetis', 'Ducks', 'Knights', 'Wolves', 'Llamas', 'Dragons', 'Pandas'];
const any = a => a[Math.floor(Math.random() * a.length)];
const picked = () => any(W1) + ' ' + any(W2);
const cleanName = s => String(s || '').replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

document.head.insertAdjacentHTML('beforeend', `<style>
.logos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.logos button,.sw button{background:#140c30;padding:4px;min-height:56px;border:2px solid transparent}
.sw{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.sw button{min-height:44px}
.card [aria-pressed=true]{border-color:#ffd34d}
.row{display:flex;align-items:center;gap:10px;background:#140c30;border-radius:12px;padding:8px 10px;text-align:left}
.row .who{flex:1;min-width:0;font:800 14px/1.3 system-ui;overflow-wrap:anywhere}.row .who small{display:block;font-weight:600;color:#b9b2da}
.row button{min-height:44px;font-size:13px;padding:6px 10px;flex:none}
.card input[type=text]{min-height:44px;border-radius:12px;border:2px solid #ff3fa4;background:#160d36;color:#fff;font:800 17px system-ui;padding:6px 12px;width:100%}
.card details.row{display:block}.card summary{min-height:28px;cursor:pointer}
.verdict{font:900 12px system-ui;border-radius:20px;padding:4px 8px;color:#150c33;flex:none}
.big-logo svg{display:block;margin:0 auto}
.card textarea{border-radius:12px;border:2px solid #ff3fa4;background:#160d36;color:#fff;font:600 14px/1.4 system-ui;padding:8px;width:100%;resize:none;user-select:text;-webkit-user-select:text}
</style>`);

/* ---------- clans ---------- */
const card = () => document.querySelector('#card');
const show = html => ui.show(html, '#ffd34d', 'clans');
const on = (sel, fn) => card().querySelectorAll(sel).forEach(el => (el.onclick = () => fn(el)));
/* who is in: the founder, plus players who chose this clan and were let in (open, invited by name, or came by its link) */
const members = id => { const c = clans[id]; if (!c) return []; return Object.entries(players).filter(([p, v]) => v.clan === id && (p === id || (!(c.out || []).includes(p) && (c.mode === 'open' || (c.invites || []).includes(p) || (c.code && v.code === c.code))))).map(([p, v]) => ({ id: p, nick: v.nick })); };
const myClan = () => (mine.clan && clans[mine.clan] && members(mine.clan).some(m => m.id === uid) ? mine.clan : '');
function join(id, code = '') { mine.clan = id; mine.code = code; save(); players[uid] = { ...players[uid], nick: ArcadeScores.name(), clan: id, code }; send(); }

function invited(code) {
  const done = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} const i = document.querySelector('#invite'); if (i) i.hidden = true; };
  if (kid()) { done(); return show('<h2>You’ve been invited</h2><p>Clans with other players are for 13 and up. You can make a crew of your own at the gamekeeper’s desk.</p>'); }
  if (!shared()) return show('<h2>You’ve been invited</h2><p>This view can’t reach the shared arcade, so it can’t add you to the clan yet. Ask whoever sent the link to have you added to the arcade.</p>');
  const found = Object.entries(clans).find(([, c]) => c.code === code);
  if (!found) { done(); return show('<h2>That invite has ended</h2><p>The clan was closed, or the link was cut short.</p><button id="look">See other clans</button>'), on('#look', () => clanHome()); }
  const [id, c] = found;
  if (myClan() === id) { done(); return clanView(id, 'You’re already in.'); }
  show(`<div class="big-logo">${logo(c.logo, 112)}</div><h2>Join ${esc(c.name)}?</h2><p>${members(id).length} in so far. You’ll play as ${esc(ArcadeScores.name())}.${myClan() ? ' You’ll leave your current clan.' : ''}</p><button id="yes">Join the clan</button>`);
  on('#yes', async () => { done(); join(id, code); await chain; clanView(id, failed ? '' : 'You’re in.'); if (failed) show('<h2>Not saved</h2><p>This view may only be allowed to look. Ask the arcade’s owner about access.</p>'); });
}

async function clanHome(note = '') {
  if (kid()) return crew();
  await connect();
  if (!window.claude) return show('<h2>Clans</h2><p>Clans with other players aren’t open in this test copy yet.</p>');
  if (!shared()) return show('<h2>Clans</h2><p>Clans need the shared arcade, and this view can’t reach it. Open the arcade signed in, from your invitation.</p>');
  listen(); send();
  const id = myClan(), warn = failed ? '<p>The last change did not save. This view may only be allowed to look.</p>' : '';
  if (id) return clanView(id, note);
  const asked = Object.entries(clans).filter(([c, v]) => c !== uid && (v.invites || []).includes(uid));
  const open = Object.entries(clans).filter(([c, v]) => c !== uid && v.mode === 'open' && !(v.invites || []).includes(uid) && !(v.out || []).includes(uid));
  const row = ([c, v], label) => `<div class="row">${logo(v.logo, 44)}<span class="who">${esc(v.name)}<small>${members(c).length} in · ${v.mode === 'open' ? 'open' : 'invite only'}</small></span><button data-join="${esc(c)}">${label}</button></div>`;
  show(`<h2>Clans</h2>${note ? `<p>${esc(note)}</p>` : ''}${warn}${asked.length + open.length ? '<input type="text" id="find" maxlength="16" placeholder="Search clans" aria-label="Search clans">' : ''}${asked.map(c => row(c, 'Accept')).join('')}${open.map(c => row(c, 'Join')).join('')}${asked.length + open.length ? '' : '<p>No clan to join yet. Start the first one.</p>'}` +
    (clans[uid] ? '<button id="back-mine">Back to my clan</button>' : '<button id="start">Start a clan</button>'));
  on('[data-join]', b => { join(b.dataset.join); clanHome('You’re in.'); });
  const find = card().querySelector('#find');
  if (find) find.oninput = () => card().querySelectorAll('.row').forEach(r => (r.style.display = r.textContent.toLowerCase().includes(find.value.trim().toLowerCase()) ? '' : 'none'));
  on('#start', () => builder({ name: teamName() || picked(), mode: 'open', logo: { ...any(READY) }, invites: [], out: [], code: rid() }, true));
  on('#back-mine', () => { join(uid); clanHome(); });
}

function clanView(id, note) {
  const c = clans[id], boss = id === uid, m = members(id);
  show(`<div class="big-logo">${logo(c.logo, 112)}</div><h2>${esc(c.name)}</h2><p>${c.mode === 'open' ? 'Open: anyone can join.' : 'Invite only.'}</p>${note ? `<p>${esc(note)}</p>` : ''}` +
    m.map(p => `<div class="row"><span class="who">${esc(p.nick)}${p.id === id ? '<small>started it</small>' : ''}</span>${boss && p.id !== id ? `<button class="alt" data-out="${esc(p.id)}">Remove</button>` : ''}</div>`).join('') +
    (boss || c.mode === 'open' ? '<button id="share">Text a friend an invite</button>' : '') +
    (boss ? '<button class="alt" id="invite">Invite a player already here</button><button class="alt" id="edit">Change name, logo or who can join</button><button class="alt" id="end">Close this clan</button>' : '<button class="alt" id="quit">Leave the clan</button>'));
  on('#invite', () => invite(''));
  on('#share', () => share(id));
  on('[data-out]', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; return; } clans[uid] = { ...c, out: [...new Set([...(c.out || []), b.dataset.out])].slice(-100), invites: (c.invites || []).filter(p => p !== b.dataset.out) }; store(clans[uid]); clanView(id, 'Removed.'); });
  on('#edit', () => builder(structuredClone(c), false));
  on('#quit', () => { join(''); clanHome('You left the clan.'); });
  on('#end', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to close it for everyone'; return; } db.doc('clans/' + uid).delete().catch(() => {}); delete clans[uid]; join(''); clanHome('Clan closed.'); });
}

function invite(note) {
  const c = clans[uid], inside = new Set(members(uid).map(m => m.id));
  const list = Object.entries(players).filter(([p]) => p !== uid && !inside.has(p)).sort((a, b) => String(a[1].nick).localeCompare(b[1].nick));
  show(`<h2>Invite a player</h2>${note ? `<p>${esc(note)}</p>` : '<p>Pick them by their arcade name.</p>'}` +
    (list.length ? list.map(([p, v]) => `<div class="row"><span class="who">${esc(v.nick)}</span><button data-p="${esc(p)}">${(c.invites || []).includes(p) ? 'Invited' : 'Invite'}</button></div>`).join('') : '<p>No other players have walked in yet. They show up here once they have.</p>') +
    '<button id="done">Done</button>');
  on('[data-p]', b => { const next = [...new Set([...(c.invites || []), b.dataset.p])].slice(-100); clans[uid] = { ...c, invites: next, out: (c.out || []).filter(p => p !== b.dataset.p) }; store(clans[uid]); invite('Invited. They’ll see it at the gamekeeper’s desk.'); });
  on('#done', () => clanHome());
}

/* The player sends it from their own phone, so no number is ever asked for. Copy has to work by itself. */
function share(id) {
  const c = clans[id];
  if (!c.code && id === uid) { c.code = rid(); store(c); }
  const link = ARCADE_URL + '#join-' + c.code + '-' + Math.max(0, Object.keys(SHAPES).indexOf(c.logo?.s)) + Math.max(0, Object.keys(EMBLEMS).indexOf(c.logo?.e)) + (c.logo?.a ?? 8) + (c.logo?.b ?? 2) + '-' + (cleanName(c.name).toLowerCase().replace(/ /g, '-') || 'clan'), msg = `🕹️ ${c.name} wants you! Join my clan at Loyd’s HiP Retrocade:\n${link}`;
  show(`<div class="big-logo">${logo(c.logo, 88)}</div><h2>Invite a friend</h2><textarea id="msg" readonly rows="5" aria-label="Invite message">${esc(msg)}</textarea><button id="copy">Copy invite</button><a class="btn alt" id="sms" href="sms:?&amp;body=${encodeURIComponent(msg)}">Open my texts</a><p>Your friend needs to be on the guest list first.</p><p>If texts don’t open, copy and paste it.</p><button class="alt" id="done">Done</button>`);
  on('#copy', async b => {
    const t = card().querySelector('#msg');
    try { await navigator.clipboard.writeText(msg); b.textContent = 'Copied! Now paste it in a text'; }
    catch (e) { t.focus(); t.select(); t.setSelectionRange(0, msg.length); b.textContent = 'Press and hold the message to copy'; }
  });
  on('#done', () => clanView(id, ''));
}

function store(c) { chain = chain.then(() => db.doc('clans/' + uid).set({ name: cleanName(c.name) || picked(), mode: c.mode === 'invite' ? 'invite' : 'open', logo: c.logo, invites: c.invites || [], out: c.out || [], code: c.code || rid(), ask: c.ask || '' })).then(() => { failed = false; }).catch(() => { failed = true; }); }

/* design it: start from a ready-made logo, then change any part */
function builder(d, isNew) {
  const adult = rank === 2;
  const draw = (custom) => {
    const sw = (key) => `<div class="sw">${COLORS.map((col, i) => `<button type="button" data-c="${key}${i}" aria-label="${key === 'a' ? 'Back' : 'Front'} color ${i + 1}" aria-pressed="${d.logo[key] === i}" style="background:${col}"></button>`).join('')}</div>`;
    const part = (key, set) => `<div class="logos">${Object.keys(set).map(k => `<button type="button" data-part="${key}:${k}" aria-label="${k}" aria-pressed="${d.logo[key] === k}">${logo({ ...d.logo, [key]: k }, 44)}</button>`).join('')}</div>`;
    const at = document.querySelector('#sheet').scrollTop;
    show(`<div class="big-logo">${logo(d.logo, 112)}</div><h2>${kid() ? esc(d.name) : isNew ? 'Start a clan' : 'Your clan'}</h2>` +
      (adult ? `<input type="text" id="cname" maxlength="16" aria-label="Clan name" value="${esc(d.name)}">` : kid() ? '' : `<p><b>${esc(d.name)}</b></p>`) +
      '<button type="button" class="alt" id="reroll">Another name</button>' +
      `<div class="logos">${READY.map((r, i) => `<button type="button" data-ready="${i}" aria-label="Ready-made logo ${i + 1}">${logo(r, 48)}</button>`).join('')}</div>` +
      (custom ? '<p>Shape</p>' + part('s', SHAPES) + '<p>Picture</p>' + part('e', EMBLEMS) + '<p>Back color</p>' + sw('a') + '<p>Front color</p>' + sw('b') : '<button type="button" class="alt" id="custom">Customize it</button>') +
      (adult ? `<input type="text" id="ask" maxlength="60" placeholder="Want art we don’t have? Ask here" aria-label="Request custom logo art" value="${esc(d.ask)}">` : '') +
      (kid() ? '<button id="ok">Save my crew</button>' : `<div class="sw" style="grid-template-columns:1fr 1fr"><button type="button" class="alt" data-mode="open" aria-pressed="${d.mode === 'open'}">Open</button><button type="button" class="alt" data-mode="invite" aria-pressed="${d.mode === 'invite'}">Invite only</button></div><button id="ok">${isNew ? 'Start the clan' : 'Save'}</button>`));
    document.querySelector('#sheet').scrollTop = at;
    const keep = () => { if (adult) { d.name = card().querySelector('#cname').value; d.ask = card().querySelector('#ask').value.slice(0, 60); } };
    const again = (c = custom) => { keep(); draw(c); };
    on('#reroll', () => { keep(); d.name = picked(); draw(custom); });
    on('[data-ready]', b => { keep(); d.logo = { ...READY[b.dataset.ready] }; draw(custom); });
    on('#custom', () => again(true));
    on('[data-part]', b => { keep(); const [k, v] = b.dataset.part.split(':'); d.logo[k] = v; draw(true); });
    on('[data-c]', b => { keep(); d.logo[b.dataset.c[0]] = +b.dataset.c.slice(1); draw(true); });
    on('[data-mode]', b => { keep(); d.mode = b.dataset.mode; draw(custom); });
    on('#ok', () => {
      keep(); d.name = cleanName(d.name) || picked();
      const why = badWord(d.name) || badWord(d.ask); if (why) { let w = card().querySelector('#cwarn'); if (!w) card().querySelector('#ok').insertAdjacentHTML('beforebegin', '<p id="cwarn" role="alert" style="color:#ffd34d"></p>'); card().querySelector('#cwarn').textContent = why; return; }
      if (kid()) { mine.crew = { name: d.name, logo: d.logo }; save(); return crew(); }
      clans[uid] = d; store(d); join(uid); clanView(uid, isNew ? 'Your clan is up.' : 'Saved.');
    });
  };
  draw(false);
}
/* under 13: a crew of your own that stays on this phone */
function crew() {
  const c = mine.crew;
  if (!c) return builder({ name: teamName() || picked(), logo: { ...any(READY) } }, true);
  show(`<div class="big-logo">${logo(c.logo, 112)}</div><h2>${esc(c.name)}</h2><p>Your crew stays on this phone.</p><button id="edit">Change it</button>`);
  on('#edit', () => builder(structuredClone(c), false));
}

/* ---------- the owner's page ---------- */
/* Advice only; nothing is removed by the page. No verdict until a game has had a fair try; the numbers are first guesses to tune. */
const MIN_PLAYS = 20, MIN_PLAYERS = 5;
/* a percentage of four people says little, so small numbers are shown as counts */
const cameBack = g => (g.who < 20 ? `${g.again} of ${g.who} player${g.who === 1 ? '' : 's'} came back` : `${Math.round(100 * g.again / g.who)}% came back`);
export function verdict(g) {
  if (g.views && !g.plays) return ['Showcase', `${g.views} trailer views`];
  if (g.plays < MIN_PLAYS || g.who < MIN_PLAYERS) return ['Too early', `needs ${MIN_PLAYS} plays and ${MIN_PLAYERS} players`];
  const back = g.again / g.who, avg = g.secs / g.plays, why = `${cameBack(g)}, ${Math.round(avg)} s a play`;
  if (back >= .4 || (back >= .25 && avg >= 60)) return ['Keep', why];
  if (back < .2 && avg < 45) return ['Drop', why];
  return ['Watch', why];
}
export function tally(docs) {
  const games = {}, people = [];
  for (const p of docs) {
    const one = {};
    for (const d of Object.values(p.devices || {})) for (const [id, v] of Object.entries(d.games || {})) { const o = (one[id] ||= { plays: 0, finishes: 0, secs: 0, views: 0, best: 0 }); for (const k of ['plays', 'finishes', 'secs', 'views']) o[k] += num(v[k]); o.best = Math.max(o.best, num(v.best)); }
    let plays = 0, secs = 0;
    for (const [id, v] of Object.entries(one)) {
      const g = (games[id] ||= { plays: 0, finishes: 0, secs: 0, views: 0, best: 0, bestBy: '', who: 0, again: 0 });
      for (const k of ['plays', 'finishes', 'secs', 'views']) g[k] += v[k];
      if (v.plays) g.who++; if (v.plays > 1) g.again++;
      if (v.best > g.best) { g.best = v.best; g.bestBy = p.nick; }
      plays += v.plays; secs += v.secs;
    }
    people.push({ nick: p.nick, tokens: num(p.tokens), plays, secs, played: Object.entries(one).filter(([, v]) => v.plays).sort((a, b) => b[1].plays - a[1].plays) });
  }
  return { games, people };
}
const mins = s => (s < 90 ? Math.round(s) + ' s' : Math.round(s / 60) + ' min');
const untouched = l => (l.length ? `<details class="row"><summary class="who">${l.length} game${l.length === 1 ? '' : 's'} not played yet</summary><small>${l.map(c => esc(c.name)).join(', ')}</small></details>` : '');
/* from each player's own tally, so it only covers people the database can hear from */
function doorLine(docs) {
  let i = 0, o = 0;
  for (const p of docs) for (const d of Object.values(p.devices || {})) { i += num(d.door?.in); o += num(d.door?.street); }
  return `<p><b>Front door:</b> came in ${i} time${i === 1 ? '' : 's'}, walked out the front door ${o}. The rest closed the page, switched away or are still inside.</p>`;
}
function statsPage() {
  const all = db ? Object.values(players) : [{ nick: ArcadeScores.name(), tokens: ArcadeTokens.balance(), devices: { here: { games: mine.grown.games, door: mine.grown.door } } }];
  const { games, people } = tally(all);
  const list = catalog.map(c => ({ ...c, g: games[c.id] || { plays: 0, finishes: 0, secs: 0, views: 0, best: 0, who: 0, again: 0 } })).sort((a, b) => b.g.plays - a.g.plays || b.g.views - a.g.views || a.name.localeCompare(b.name));
  const tone = { Keep: '#8dff6a', Watch: '#ffd34d', Drop: '#ff6b81', 'Too early': '#b9b2da', Showcase: '#7cf3ff' };
  const name = id => catalog.find(c => c.id === id)?.name || id;
  document.querySelector('#sheet').style.zIndex = 9;   // it can be opened over the street door
  ui.show(`<h2>Owner’s stats</h2><p>${db ? `${people.length} player${people.length === 1 ? '' : 's'}, 13 and over.` : 'This phone only: the shared arcade can’t be reached.'} Under 13 play is never sent. A score or time can be faked, so treat this as a guide. You decide what goes.</p>` + doorLine(all) +
    list.filter(c => c.g.plays || c.g.views).map(c => { const g = c.g, [v, why] = verdict(g); return `<div class="row"><span class="who">${esc(c.name)}<small>${g.plays ? `${g.plays} plays · ${g.who} player${g.who === 1 ? '' : 's'} · ${g.finishes} finishes · ${mins(g.secs)}${g.best ? ` · best ${g.best} ${esc(g.bestBy)}` : ''}<br>${v === 'Too early' ? `${esc(cameBack(g))}<br>` : ''}` : ''}${esc(why)}</small></span><span class="verdict" style="background:${tone[v]}">${v}</span></div>`; }).join('') +
    untouched(list.filter(c => !c.g.plays && !c.g.views)) +
    '<h2>Players</h2>' + (people.length ? people.sort((a, b) => b.plays - a.plays).map(p => `<div class="row"><span class="who">${esc(p.nick)}<small>${p.tokens} tokens · ${p.plays} play${p.plays === 1 ? '' : 's'} · ${mins(p.secs)}${p.played.map(([id, v]) => `<br>${esc(name(id))}: ${v.plays} play${v.plays === 1 ? '' : 's'}, ${mins(v.secs)}${v.best ? `, best ${v.best}` : ''}`).join('')}</small></span></div>`).join('') : '<p>Nobody yet.</p>') +
    '<h2>Clans</h2>' + (Object.keys(clans).length ? Object.entries(clans).map(([id, c]) => `<div class="row">${logo(c.logo, 44)}<span class="who">${esc(c.name)}<small>${members(id).length} in · ${c.mode === 'open' ? 'open' : 'invite only'}${c.ask ? `<br>Art request: ${esc(c.ask)}` : ''}</small></span><button class="alt" data-del="${esc(id)}">Remove</button></div>`).join('') : '<p>No clans yet.</p>'), '#7cf3ff', 'stats');
  on('[data-del]', b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; return; } db.doc('clans/' + b.dataset.del).delete().catch(() => {}); delete clans[b.dataset.del]; statsPage(); });
}
