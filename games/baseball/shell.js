// Everything around the at-bat: the opening, menus, team, cards, upgrades, stats and saving.
import { G, TEAM, boot, view, start, load, hooks, batter, size, hush, tip } from './main.js';
import { TALK } from './talk.js';
import { emblem } from './emblem.js';
const $ = q => document.querySelector(q), snd = window.SOUND, app = $('#menus'), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// ---------- HiP Productions intro. To swap in another cut, replace this one file. It may never hold up the game.
const INTRO = { src: '../../film/hip.mp4', maxSeconds: 12 };

const KEY = 'sbb-save-2', COLORS = ['#d9202f', '#ff7a1f', '#f2b90f', '#1d9a4e', '#0fa3a0', '#1c56d6', '#6a35c9', '#e0489a', '#22263f', '#7a4a24'];
const fresh = () => ({ team: null, roster: E.newRoster(), rec: E.newRecords(), cards: {}, coins: 0, game: null, taught: false });
let S = fresh(); try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.roster && v.roster.length === 9) S = Object.assign(fresh(), v); } catch { /* first visit or private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };
const wear = (t, i = 0) => { Object.assign(TEAM, t || { name: 'Sandlot Sluggers', c1: '#1c56d6', c2: '#ffd23f', logo: 0 }); batter(i); };
const star = () => { const r = S.roster; return r.indexOf(r.reduce((a, b) => b.stats.hr > a.stats.hr ? b : a)); };

const logo = (t, px) => `<canvas class="logo" data-t='${esc(JSON.stringify(t))}' width="${px * 2}" height="${px * 2}" style="width:${px}px;height:${px}px"></canvas>`;
function badges() { for (const e of document.querySelectorAll('canvas.logo')) { const x = e.getContext('2d'); x.clearRect(0, 0, e.width, e.height); emblem(x, e.width / 2, e.height / 2, e.width * .44, JSON.parse(e.dataset.t)); } }
const on = (q, f) => { for (const e of document.querySelectorAll(q)) e.onclick = ev => { ev.stopPropagation(); snd.start(); f(e); }; };
function show(cls, html, cam) { G.mode = 'menu'; $('#app').classList.remove('playing'); app.className = cls; app.innerHTML = html; badges(); if (cam) view(cam, G.view !== 'title' && G.view !== cam); }
const clear = () => { app.className = ''; app.innerHTML = ''; };

// ---------- opening
// First, an ad for the game itself, up while the ballpark loads behind it. One tap anywhere moves on and lets the film have its sound.
function curtain() {
  app.className = 'ad'; app.innerHTML = `<div class="bg"></div><img class="grp" src="ad/grp.webp" alt=""><img class="lg" src="ad/logo.webp" alt="Swing Batter Batter!"><div class="pitch"><p>3 outs. 1 wall. Go deep!</p><b>TAP TO PLAY</b></div>`;
  app.onclick = () => { app.onclick = null; snd.start(); snd.crack(true); TALK.load(); film(); };
}
function film() {
  let v = null, done = false; const end = () => { if (done) return; done = true; clearTimeout(late); clearTimeout(cap); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } presents(); };
  const late = setTimeout(end, 4000), cap = setTimeout(end, INTRO.maxSeconds * 1000); view('boot', true); app.className = 'curtain'; app.innerHTML = '<div class="frame"><div class="screen"></div></div><button class="skip">Skip</button>'; $('.skip').onclick = e => { e.stopPropagation(); end(); }; if (!INTRO.src) return end();
  v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.muted = !snd.on; v.onplaying = () => clearTimeout(late); v.onended = v.onerror = end; v.src = INTRO.src; $('.frame .screen').append(v); v.play().catch(() => { v.muted = true; v.play().catch(end); });
}
function presents() { app.className = 'presents'; app.innerHTML = `<div><b>HARLOW INC. PRODUCTIONS</b><span>presents</span></div>`; let d = false; const go = () => { if (!d) { d = true; app.onclick = null; title(); } }; app.onclick = go; setTimeout(go, 1900); }
function title() {
  if (!G.SBB) return ready.then(title); // still building the park
  snd.music('theme'); show('title', `<div></div><footer>${S.game ? '<button class="btn gold" id="res">RESUME</button>' : `<button class="btn gold" id="new">PLAY${chip()}</button>`}${S.team ? '<button class="btn low" id="bk">Clubhouse</button>' : ''}</footer>`, 'title'); snd.roar();
  on('#res', go); on('#new', newGame); on('#bk', club);
}
// ---------- tokens: every new game costs one, and it drops into the button you press. Picking up a saved game is free.
const AT = window.ArcadeTokens, chip = () => { AT.collect(); return `<span class="tk"><i></i>1 token · <u>${AT.balance()}</u>&nbsp;left</span>`; };
const go = () => !S.team ? edit(true) : S.taught ? play() : teach(play);
function newGame(b) {
  if (app.dataset.busy) return; if (!AT.take()) return broke(b); S.game = E.newGame(); save();
  app.dataset.busy = 1; const k = b.querySelector('.tk'), n = k.querySelector('u'); k.classList.add('drop'); snd.scuff();
  setTimeout(() => { n.textContent = AT.balance(); snd.coin(); }, 420); setTimeout(() => $('#fade').classList.add('on'), 850); setTimeout(() => { delete app.dataset.busy; go(); $('#fade').classList.remove('on'); }, 1200);
}
function broke(b) {
  if (window.parent !== window) return window.parent.postMessage({ type: 'arcade-exit', reason: 'tokens' }, '*');
  const more = AT.refillReady(), d = document.createElement('div'); d.className = 'broke'; d.innerHTML = `<div class="panel"><h1>Out of tokens</h1>${more ? `<p>One free refill a day.</p><button class="btn gold" id="fill">GET ${AT.REFILL} FREE</button>` : `<p>${AT.DAILY} more tomorrow, free.</p><p>Arcade Plan: unlimited play, $2 a month or $20 a year. Coming soon.</p>`}<button class="btn" id="no">${more ? 'Not now' : 'OK'}</button></div>`; app.append(d);
  on('#no', () => d.remove()); on('#fill', () => { d.remove(); fill(); newGame(b); });
}
const fill = () => { if (AT.refill()) { snd.coin(); snd.ding(2); } for (const e of document.querySelectorAll('.tk u')) e.textContent = AT.balance(); };
// ---------- team
function edit(first) {
  const t = { ...(S.team || { name: '', c1: '#1c56d6', c2: '#ffd23f', logo: 0 }) }; wear({ ...t, name: t.name || 'S' }, star());
  const sw = k => `<div class="sw" data-k="${k}">${COLORS.map(x => `<button style="background:${x}" data-c="${x}" aria-label="color" class="${t[k] === x ? 'sel' : ''}"></button>`).join('')}</div>`;
  if (!COLORS.includes(t.c2)) t.c2 = '#f2b90f'; wear({ ...t, name: t.name || 'S' }, star());
  show('sheet edit', `<div class="space"></div><section><label class="name"><span id="pv">${logo(t, 44)}</span><input id="tn" maxlength="16" placeholder="Name your team" value="${esc(t.name)}" autocomplete="off" enterkeyhint="done"></label><h2>Main color</h2>${sw('c1')}<h2>Trim color</h2>${sw('c2')}<div class="logos">${[0, 1, 2, 3, 4, 5].map(i => `<button data-l="${i}" class="${t.logo === i ? 'sel' : ''}">${logo({ ...t, logo: i }, 32)}</button>`).join('')}</div><button class="btn gold" id="ok">${first ? 'TAKE THE FIELD' : 'SAVE'}</button></section>`, 'hero');
  const redo = () => { wear({ ...t, name: $('#tn').value.trim() || 'S' }, star()); $('#pv').innerHTML = logo(t, 44); for (const b of document.querySelectorAll('.logos button')) { b.innerHTML = logo({ ...t, logo: +b.dataset.l }, 32); b.classList.toggle('sel', t.logo === +b.dataset.l); } for (const s of document.querySelectorAll('.sw')) for (const b of s.children) b.classList.toggle('sel', t[s.dataset.k] === b.dataset.c); badges(); };
  on('.sw button', b => { t[b.parentElement.dataset.k] = b.dataset.c; redo(); }); on('.logos button', b => { t.logo = +b.dataset.l; redo(); }); $('#tn').onchange = redo;
  on('#ok', () => { t.name = $('#tn').value.trim() || 'Sandlot Sluggers'; S.team = t; save(); wear(t, star()); first && S.game ? go() : club(); });
}
// ---------- clubhouse
function club() {
  snd.music('theme'); wear(S.team, star()); G.face = 'smug'; const r = S.rec, n = Object.keys(S.cards).length;
  show('sheet club', `<header>${logo(S.team, 46)}<h1>${esc(S.team.name)}</h1></header><div class="space"></div><section><div class="three"><div><b>${r.best}</b>best runs</div><div><b>${r.games}</b>games</div><div><b>${S.coins}</b>coins</div></div>
    <div class="grid"><button class="btn" id="up">Upgrades</button><button class="btn" id="cards">Cards ${n}/${E.CARDS.length}</button><button class="btn" id="stats">Stats</button><button class="btn" id="edit">Team</button></div>${S.game ? `<div class="grid"><button class="btn" id="new">New game${chip()}</button><button class="btn gold" id="res">RESUME</button></div>` : `<button class="btn gold" id="new">PLAY BALL${chip()}</button>`}</section>`, 'hero');
  on('#up', () => upgrades(star())); on('#cards', cards); on('#stats', stats); on('#edit', () => edit(false)); on('#res', go); on('#new', newGame);
}
const TIPS = { contact: 'Timing is more forgiving', power: 'Crush it more often', eye: 'Bad pitches glow blue sooner', speed: 'Takes extra bases' };
function upgrades(i) {
  const p = S.roster[i]; wear(S.team, i); G.face = 'grit';
  show('sheet up', `<header><h1>Upgrades</h1><em class="coins">${S.coins} coins</em></header><div class="space"></div><section><div class="pick"><button data-i="${(i + 8) % 9}" aria-label="Previous player">‹</button><input id="pn" maxlength="18" value="${esc(p.name)}" aria-label="Player name" autocomplete="off" enterkeyhint="done"><button data-i="${(i + 1) % 9}" aria-label="Next player">›</button></div>
    ${E.ATTR.map(a => { const c = E.upgradeCost(p[a]), max = p[a] >= 10; return `<div class="attr"><div><b>${a} ${p[a]}</b><span>${TIPS[a]}</span></div><button data-a="${a}" ${max || S.coins < c ? 'disabled' : ''}>${max ? 'MAX' : c + (c === 1 ? ' coin' : ' coins')}</button></div>`; }).join('')}<button class="btn" id="bk">Back</button></section>`, 'hero');
  $('#pn').onchange = e => { p.name = e.target.value.trim() || E.NAMES[i]; save(); };
  on('.pick button', b => upgrades(+b.dataset.i)); on('.attr button', b => { const a = b.dataset.a, c = E.upgradeCost(p[a]); if (S.coins >= c && p[a] < 10) { S.coins -= c; p[a]++; save(); snd.coin(); snd.ding(2); upgrades(i); G.you.kick(6, 5, 7); } }); on('#bk', club);
}
function cards() {
  show('full', `<header><h1>Cards</h1><em class="coins">${Object.keys(S.cards).length} of ${E.CARDS.length}</em></header><div class="deck">${E.CARDS.map(k => { const n = S.cards[k.id]; return `<div class="card ${n ? 'got' : ''}"><div class="pic" style="background-image:url(cards/${k.id}.jpg)">${n ? (n > 1 ? `<i>×${n}</i>` : '') : '<i>locked</i>'}</div><div class="txt"><b>${k.name}</b><span>${k.how}</span></div></div>`; }).join('')}</div><button class="btn" id="bk">Back</button>`, 'hero'); on('#bk', club);
}
const avg = s => s.ab ? (s.h / s.ab).toFixed(3).replace(/^0/, '') : '-';
function stats() {
  const r = S.rec; show('full', `<header><h1>Stats</h1></header><div class="book"><table><tr><th>Hitter</th><th>AB</th><th>H</th><th>HR</th><th>RBI</th><th>AVG</th></tr>${S.roster.map(p => `<tr><td>${esc(p.name.split(' ').slice(-1)[0])}</td><td>${p.stats.ab}</td><td>${p.stats.h}</td><td>${p.stats.hr}</td><td>${p.stats.rbi}</td><td>${avg(p.stats)}</td></tr>`).join('')}</table></div>
    <div class="recs"><div><b>${r.best}</b>most runs</div><div><b>${r.mostH}</b>most hits</div><div><b>${r.mostHR}</b>most homers</div><div><b>${r.streak}</b>hits in a row</div></div><button class="btn" id="bk">Back</button>`, 'hero'); on('#bk', club);
}
// ---------- three pictures, and you know how to play
function teach(then) {
  const stick = (dx, dy, extra = '') => `<svg viewBox="8 4 84 92"><circle cx="50" cy="40" r="26" fill="#23263f" stroke="#ffcf6b" stroke-width="4"/>${dx || dy ? `<path d="M50 40L${50 + dx} ${40 + dy}" stroke="#dfe6f5" stroke-width="6" stroke-linecap="round" stroke-dasharray="3 7"/>` : ''}<circle cx="${50 + dx}" cy="${40 + dy}" r="15" fill="#ea2338" stroke="#5c0914" stroke-width="3"/>${extra}</svg>`;
  show('full teach', `<header><h1>How to hit</h1></header><div class="steps"><div>${stick(0, 38)}<p><b>Pull back.</b>Farther is harder.</p></div><div>${stick(-24, 34, '<path d="M66 20L84 -4M70 0L85 -5L86 11" fill="none" stroke="#ff6a3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')}<p><b>Aim like a slingshot.</b>Pull left, it goes right.</p></div><div><svg viewBox="8 0 84 98"><path d="M22 66h56v14L50 96 22 80z" fill="#fffaf0"/><circle cx="50" cy="44" r="17" fill="#fbf7ee" stroke="#d3212f" stroke-width="3"/><path d="M39 32q8 12 0 24M61 32q-8 12 0 24" stroke="#d3212f" stroke-width="3" fill="none"/><path d="M50 2v14M20 14l9 10M80 14l-9 10" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/></svg><p><b>Let go at the plate.</b>Blue glow? Bad pitch. Let it pass.</p></div></div><button class="btn gold" id="ok">PLAY BALL!</button>`, 'hero');
  on('#ok', () => { S.taught = true; save(); then(); });
}
// ---------- a game
let opened = false;
function play() {
  snd.music(null); clear(); $('#app').classList.add('playing'); wear(S.team, S.game.up); load(S.game, S.roster, S.rec); $('#hudlogo').innerHTML = logo(S.team, 30); badges(); const first = !S.game.runs && !S.game.outs && !S.game.balls && !S.game.strikes && !S.game.bases.some(b => b != null); start(first); if (first) TALK.go(['open', ...(opened ? [] : ['open2'])], 1.5); opened = true; requestAnimationFrame(size);
}
hooks.pitch = (ev, g) => { for (const id of ev.cards) S.cards[id] = (S.cards[id] || 0) + 1; S.coins += ev.scored.length + ev.cards.length * 3; if (g.over) S.game = null; save(); };
hooks.card = ids => { const k = E.CARDS.find(c => c.id === ids[0]), e = $('#won'); e.innerHTML = `<div class="card got"><div class="pic" style="background-image:url(cards/${k.id}.jpg)"></div><div class="txt"><b>${k.name}</b><span>New card!</span></div></div>`; e.classList.add('on'); snd.ding(3); TALK.maybe('card', 1, .4); };
hooks.over = g => {
  window.ArcadeScores?.add('baseball', g.runs);
  const earned = g.runs + g.cards.length * 3, best = S.rec.games > 1 && g.runs > 0 && g.runs >= S.rec.best; wear(S.team, (g.up + 8) % 9); G.face = g.runs ? 'joy' : 'shock'; TALK.hush();
  show('sheet over', `<header><h1>${best ? 'New team record!' : 'Final score'}</h1></header><div class="space"></div><section><div class="big">${g.runs}<span>${g.runs === 1 ? 'run' : 'runs'}</span></div><div class="three"><div><b>${g.h}</b>hits</div><div><b>${g.hr}</b>homers</div><div><b>+${earned}</b>coins</div></div>${g.cards.length ? `<div class="won">${g.cards.map(id => `<span>${E.CARDS.find(k => k.id === id).name}</span>`).join('')}</div>` : ''}<button class="btn gold" id="new">PLAY AGAIN${chip()}</button>${AT.refillReady() ? `<div class="grid"><button class="btn" id="bk">Clubhouse</button><button class="btn" id="fill">+${AT.REFILL} free tokens</button></div>` : '<button class="btn" id="bk">Clubhouse</button>'}</section>`, 'hero'); snd.music('theme');
  on('#new', newGame); on('#bk', club); on('#fill', b => { fill(); b.parentElement.replaceWith($('#bk')); });
};
// ---------- pause
function pause() {
  if (G.mode !== 'play' || G.paused) return; G.paused = true; G.held = false; TALK.hush(); app.className = 'pause'; app.innerHTML = `<div class="panel"><h1>Time out</h1><button class="btn gold" id="r">Resume</button><button class="btn" id="h">How to hit</button><button class="btn" id="s">Sound ${snd.on ? 'on' : 'off'}</button><button class="btn" id="q">Clubhouse</button></div>`;
  const back = () => { clear(); $('#app').classList.add('playing'); G.mode = 'play'; view('hero'); start(false); }; on('#r', back); on('#h', () => teach(back)); on('#s', () => { snd.on = !snd.on; $('#s').textContent = 'Sound ' + (snd.on ? 'on' : 'off'); }); on('#q', () => { save(); club(); });
}
on('#menu', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

$('#app').classList.add('in'); curtain();
const ready = boot().then(() => { Object.assign(G, { SBB: { get S() { return S; }, set S(v) { S = v; }, save, title, edit, club, upgrades, cards, stats, teach, play, pause, curtain, presents } , __h: hooks }); wear(S.team, star()); });

// Some hosts lay a small badge over the bottom right corner. While one is there, the whole game sits above it.
const app0 = document.getElementById('app'), foot = () => { const b = document.getElementById('nl-badge-frame'), h = b && getComputedStyle(b).display !== 'none' && b.offsetHeight ? Math.min(80, Math.max(54, b.offsetHeight)) + 'px' : '0px'; if ((app0.style.getPropertyValue('--foot') || '0px') !== h) { app0.style.setProperty('--foot', h); dispatchEvent(new Event('resize')); } };
foot(); setInterval(foot, 700);
