/* Loyd's HiP Retrocade Design Center: players write their game their own way (or pick pictures), add sketches and notes, and watch its status.
   import { Design } from './design.js';  Design.setup(); Design.enter(rank); Design.open(); Design.review();
   Files beside this one: screen.js, pdfread.js, pdfread.worker.js, design-bg.jpg.
   Rank 0 (under 13): ideas stay on the phone, no uploads, nothing read from or sent to the database.
   Database (13 and over): designs/{player} is written by the player; verdicts/{player} only by the owner.
   Declare: db rules {path:"designs",read:"owner",write:"owner"},{path:"designs/{self}",read:"interact",write:"interact"},
            {path:"verdicts",read:"owner",write:"owner"},{path:"verdicts/{self}",read:"interact",write:"owner"}; plus user and assets:{}.
   assets:{} means only the owner and editors get the upload button. Everyone else does not see it. No emails, no chat.
   Saved data is untrusted: every field is checked and escaped before it is shown. */
import { words, screenFile, Hold, LIMITS } from './screen.js';
const KEY = 'hip-design-v1', MAX = 3;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
let mine = read() || { grown: [], kid: [] };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nick = () => String(window.ArcadeScores?.name?.() || 'PLAYER').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 10);

/* ---------- the pictures (all original) ---------- */
/* scenes fill their frame and may be trimmed; single things (heroes, icons) are always shown whole */
const svg = (inner, scene) => `<svg viewBox="0 0 100 70" aria-hidden="true" preserveAspectRatio="xMidYMid ${scene ? 'slice' : 'meet'}">${inner}</svg>`;
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const L = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const TYPE = {
  racer: ['Racer', R(0, 48, 100, 22, '#333') + L('M8 59H24M42 59H58M76 59H92', '#fff') + P('M22 48L30 34H62L72 42L82 44V52H20Z', '#ff3fa4') + C(32, 52, 7, '#111') + C(68, 52, 7, '#111') + P('M36 37H48V43H33Z', '#bff')],
  fighter: ['Fighter', C(34, 34, 15, '#ff8a2a') + R(28, 46, 14, 14, '#fff', 3) + C(68, 32, 15, '#4fa8ff') + R(62, 44, 14, 14, '#fff', 3) + P('M50 14L54 24L64 20L57 30L66 36L54 36L52 46L47 36L36 40L44 31L38 22L48 25Z', '#ffd34d')],
  maze: ['Maze', L('M12 10H88V60H12V24M26 60V24H42M42 10V46H58M58 24H74V46H88', '#2fe6d0', 4) + C(20, 16, 4, '#ffd34d') + C(66, 54, 4, '#ff3fa4')],
  sports: ['Sports', C(34, 38, 18, '#ff8a2a') + L('M16 38H52M34 20V56M22 25Q34 38 22 51M46 25Q34 38 46 51', '#4a2000', 2) + L('M62 24H88M66 26L70 46H80L84 26M70 30L82 44M80 30L68 44', '#fff', 2) + R(60, 20, 32, 5, '#d7263d', 2)],
  puzzle: ['Puzzle', [['#ff3fa4', 26, 12], ['#ffd34d', 44, 12], ['#8dff6a', 26, 30], ['#4fa8ff', 44, 30], ['#b56bff', 62, 30], ['#2fe6d0', 44, 48], ['#ff8a2a', 62, 48]].map(([f, x, y]) => R(x, y, 16, 16, f, 4)).join('')],
  shooter: ['Space blaster', C(16, 12, 1.5, '#fff') + C(80, 18, 2, '#fff') + C(62, 8, 1, '#fff') + C(24, 40, 1, '#fff') + P('M50 30L62 56L50 50L38 56Z', '#fff') + P('M46 56L50 68L54 56Z', '#ff8a2a') + L('M50 26V14', '#8dff6a', 4) + C(76, 30, 9, '#a78262') + C(24, 24, 6, '#a78262')]
};
const LOOK = {
  neon: ['Neon 80s', R(0, 0, 100, 70, '#1b0b3b') + C(50, 36, 17, '#ff5fb0') + R(0, 44, 100, 26, '#0b0720') + L('M0 52H100M0 62H100M50 44V70M34 44L14 70M66 44L86 70M18 44L-22 70M82 44L122 70', '#2fe6d0', 1.5)],
  pixel: ['Blocky 8-bit', R(0, 0, 100, 70, '#4fa8ff') + R(0, 52, 100, 18, '#3c9b3c') + [[10, 12], [20, 12], [20, 6], [30, 12], [66, 20], [76, 20], [76, 14]].map(([x, y]) => R(x, y, 10, 8, '#fff')).join('') + R(70, 36, 8, 16, '#6b4300') + R(64, 28, 20, 12, '#1f7a2f')],
  cartoon: ['Cartoon', R(0, 0, 100, 70, '#9be3ff') + C(82, 14, 10, '#ffd34d') + P('M0 56Q25 30 52 56T100 48V70H0Z', '#7ee06a') + C(22, 18, 8, '#fff') + C(32, 15, 10, '#fff') + C(42, 19, 7, '#fff')],
  spooky: ['Friendly spooky', R(0, 0, 100, 70, '#2a1c55') + C(78, 16, 10, '#f5f0c0') + P('M0 70V48L14 40L28 48V38L34 30L40 38V48L60 56L78 44L100 52V70Z', '#0b0720') + R(31, 44, 6, 8, '#ffd34d') + P('M52 18q5 -7 9 0q5 -7 9 0q-5 0 -9 6q-4 -6 -9 -6Z', '#0b0720')],
  jungle: ['Jungle', R(0, 0, 100, 70, '#0f5a3a') + P('M0 0Q30 8 34 34Q8 30 0 0ZM100 0Q68 10 66 38Q94 30 100 0ZM0 70Q10 40 34 44Q30 66 0 70ZM100 70Q88 42 66 48Q72 68 100 70Z', '#4cc35a') + R(46, 30, 8, 40, '#8a5a2b') + P('M50 32Q28 14 20 30Q36 24 50 32Q66 10 80 24Q62 22 50 32Z', '#8dff6a')],
  space: ['Outer space', R(0, 0, 100, 70, '#05030f') + [[10, 10], [28, 52], [44, 8], [60, 40], [90, 56], [86, 10], [16, 34]].map(([x, y]) => C(x, y, 1.3, '#fff')).join('') + C(66, 26, 13, '#b56bff') + L('M46 30Q66 40 86 20', '#ffd34d', 2.5)]
};
const BODY = (f, extra = '') => P('M33 68V52Q34 40 50 40T67 52V68Z', f) + extra;
const HERO = {
  knight: ['Knight', BODY('#4fa8ff', P('M50 48L57 55L50 66L43 55Z', '#ffd34d')), P('M34 26Q34 6 50 6T66 26V44H34Z', '#cfd6e6') + R(36, 24, 28, 6, '#222') + P('M50 6Q62 -3 72 8Q62 5 55 11Z', '#d7263d')],
  robot: ['Robot', R(43, 36, 14, 12, '#6d8299') + BODY('#7d93a8', C(50, 55, 5, '#ffd34d')), L('M50 14V6', '#cfd6e6') + C(50, 5, 3.5, '#ff3fa4') + R(31, 12, 38, 30, '#9fb4c8', 8) + C(42, 26, 5.5, '#2fe6d0') + C(58, 26, 5.5, '#2fe6d0') + R(41, 34, 18, 3.5, '#333', 1)],
  cat: ['Cat', L('M66 62Q84 62 78 42', '#ff8a2a', 7) + BODY('#ff8a2a', P('M42 46Q50 40 58 46L54 68H46Z', '#ffd9b0')), P('M29 30L30 6L45 17H55L70 6L71 30Q71 48 50 48T29 30Z', '#ff8a2a') + C(41, 27, 4.5, '#fff') + C(59, 27, 4.5, '#fff') + C(42, 28, 2.3, '#111') + C(58, 28, 2.3, '#111') + P('M46 35H54L50 40Z', '#7a2b00') + L('M22 35L39 37M23 43L39 40M78 35L61 37M77 43L61 40', '#fff', 1.4)],
  wizard: ['Wizard', BODY('#7a4bd6', C(50, 58, 3, '#ffd34d')) + L('M76 68L73 26', '#8a5a2b') + C(73, 21, 6, '#ffd34d'), C(50, 30, 13, '#e8b48a') + P('M37 33Q50 66 63 33Q50 43 37 33Z', '#eee') + C(45, 28, 2, '#222') + C(55, 28, 2, '#222') + P('M50 0L68 23H32Z', '#7a4bd6') + R(27, 20, 46, 6, '#5b33ad', 3) + C(50, 12, 3, '#ffd34d')],
  alien: ['Alien', R(44, 38, 12, 12, '#6fdc5c') + BODY('#4cc35a', C(50, 57, 4, '#b56bff')), P('M50 4Q78 4 75 26Q70 46 50 48Q30 46 25 26Q22 4 50 4Z', '#8dff6a') + P('M33 22Q47 19 46 33Q35 35 33 22ZM67 22Q53 19 54 33Q65 35 67 22Z', '#111') + L('M44 40Q50 43 56 40', '#1f7a2f', 2)],
  racer: ['Speedster', BODY('#fff', L('M50 48V68', '#d7263d', 5)), C(50, 25, 21, '#d7263d') + P('M34 21H68Q68 36 56 36H40Z', '#bfefff') + L('M34 9Q50 1 66 9', '#fff', 4)]
};
const WIN = {
  clock: ['Beat the clock', C(50, 38, 24, '#fff') + C(50, 38, 19, '#160d36') + L('M50 38V24M50 38L60 44', '#ffd34d', 4) + R(44, 6, 12, 8, '#fff', 2)],
  score: ['High score', P('M34 10H66V26Q66 44 50 44Q34 44 34 26Z', '#ffd34d') + L('M34 16H24Q24 32 36 32M66 16H76Q76 32 64 32', '#ffd34d', 4) + R(45, 43, 10, 12, '#f2a900') + R(34, 55, 32, 8, '#ffd34d', 2)],
  boss: ['Beat the boss', P('M22 24L14 6L34 16Q50 8 66 16L86 6L78 24Q84 58 50 62Q16 58 22 24Z', '#b56bff') + P('M32 30L46 36L34 40ZM68 30L54 36L66 40Z', '#ffd34d') + P('M34 49H66L60 55L55 50L50 55L45 50L40 55Z', '#fff')],
  collect: ['Collect them all', [[26, 24], [50, 42], [74, 22]].map(([x, y]) => P(`M${x} ${y - 14}L${x + 11} ${y}L${x} ${y + 14}L${x - 11} ${y}Z`, '#2fe6d0') + P(`M${x} ${y - 14}L${x + 11} ${y}H${x - 11}Z`, '#bffbf2')).join('')]
};
const hand = (x, y) => P(`M${x} ${y}q0 -5 4 -5t4 5v12l12 3q5 2 4 8l-2 12h-18l-13 -16q2 -6 9 -1Z`, '#e8b48a');
const CONTROL = {
  tap: ['One tap', L('M32 20Q46 4 60 20M38 24Q46 14 54 24', '#ffd34d') + hand(42, 30)],
  swipe: ['Swipe', L('M16 20H74M62 10L76 20L62 30', '#2fe6d0', 5) + hand(28, 34)],
  pull: ['Pull back, let go', L('M20 8L50 40L80 8', '#cfd6e6', 3) + C(50, 40, 8, '#ff3fa4') + L('M50 24V8M44 14L50 6L56 14', '#8dff6a') + hand(46, 42)],
  buttons: ['Stick and button', R(8, 46, 84, 20, '#2b2350', 6) + L('M30 52V24', '#cfd6e6', 6) + C(30, 20, 11, '#d7263d') + C(68, 48, 11, '#ffd34d') + C(68, 45, 11, '#ffe9a3')]
};
/* Where it will live. Our own simple pictures, not the companies' logos. Outside platforms are a wish on the spec for now. */
const WHERE = {
  arcade: ['Loyd’s HiP Retrocade', R(24, 8, 52, 60, '#b56bff', 6) + R(30, 13, 40, 10, '#ffd34d', 2) + R(31, 27, 38, 22, '#0b0720', 3) + P('M40 44L50 30L60 44Z', '#2fe6d0') + C(40, 58, 4, '#d7263d') + C(58, 58, 4, '#8dff6a')],
  roblox: ['Roblox', R(20, 36, 28, 28, '#4fa8ff', 3) + R(52, 36, 28, 28, '#ff8a2a', 3) + R(36, 8, 28, 28, '#8dff6a', 3) + [[43, 15], [53, 15], [27, 43], [37, 43], [59, 43], [69, 43]].map(([x, y]) => C(x + 2, y + 2, 3.5, '#ffffff99')).join('')],
  minecraft: ['Minecraft', P('M50 6L84 22L50 38L16 22Z', '#7ee06a') + P('M16 22L50 38V66L16 50Z', '#8a5a2b') + P('M84 22L50 38V66L84 50Z', '#6b4300') + P('M16 22L50 38L84 22V30L50 46L16 30Z', '#4cc35a')]
};
const FIRST = ['Neon', 'Turbo', 'Cosmic', 'Mega', 'Super', 'Wild', 'Lucky', 'Shadow', 'Golden', 'Rocket', 'Pixel', 'Thunder'];
const LAST = ['Rush', 'Quest', 'Smash', 'Dash', 'Legends', 'Blaster', 'Panic', 'Showdown', 'Run', 'Kingdom', 'Frenzy', 'Heroes'];
const STEPS = [['type', 'What kind of game?', TYPE], ['look', 'How does it look?', LOOK], ['hero', 'Who’s the hero?', HERO], ['win', 'How do you win?', WIN], ['control', 'How do you play?', CONTROL], ['where', 'Where will it live?', WHERE]];

/* ---------- words the player writes ---------- */
const PROMPTS = [['story', 'The story', 'Who is it about? What happened?'], ['play', 'How you play', 'What do your fingers do? How do you win or lose?'], ['fun', 'What makes it fun', 'Why would a friend play it again?']];
const NOTES_MAX = 6000, PROMPT_MAX = 600, OTHER_MAX = 60, ASK_MAX = 600;

/* ---------- statuses, safety screen, scorecard ---------- */
export const STATUS = {
  none: ['Not addressed', 'In the pile. We haven’t looked yet.', '#b9b2da'],
  undecided: ['No decision yet', 'Looked at, still thinking.', '#ffd34d'],
  accepted: ['Accepted', 'Yes, waiting to be built.', '#8dff6a'],
  work: ['In work', 'Being built now.', '#2fe6d0']
};
const CARD = [['fun', 'Fun', 1], ['phone', 'Works on a phone', 1], ['effort', 'Easy to build', 1], ['kids', 'Safe for kids', 1], ['replay', 'Replay'], ['fits', 'Fits the Retrocade'], ['look', 'Look']];
const RECS = [['', 'No answer yet'], ['yes', 'Build it'], ['maybe', 'Maybe, ask more'], ['no', 'Not this one']];
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const cleanName = s => String(s || '').replace(/[^\p{L}\p{N} .,!?'’:&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
const fileId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id);
/* returns the reasons an idea should be held; empty means it passed. Runs when sending and again before the owner opens it. */
export function check(i) {
  const why = [];
  for (const [k, , set] of STEPS) {
    const v = i?.[k];
    if (!v) continue;
    if (v === 'other') { if (typeof i.other?.[k] !== 'string' || i.other[k].length > OTHER_MAX) why.push('A typed pick is too long'); else why.push(...words(i.other[k], 'A typed pick')); }
    else if (!Object.hasOwn(set, v)) why.push('A pick is not on the list');
  }
  const n = i?.name ?? '';
  if (typeof n !== 'string' || !n || n !== cleanName(n)) why.push('The name needs letters or numbers only');
  why.push(...words(n, 'The name'));
  for (const [k, label, max] of [['notes', 'Your notes', NOTES_MAX], ...PROMPTS.map(p => [p[0], p[1], PROMPT_MAX]), ['special', 'The special line', 80], ['reply', 'Your answer', ASK_MAX]]) {
    const v = i?.[k];
    if (v == null || v === '') continue;
    if (typeof v !== 'string' || v.length > max) why.push(`${label} is too long`); else why.push(...words(v, label));
  }
  if (i?.fb) why.push(...words(str(i.fb.text, 1000), 'Your feedback'));
  const files = i?.files ?? [];
  if (!Array.isArray(files) || files.length > LIMITS.pictures + LIMITS.files) why.push('Too many files');
  else for (const f of files) {
    if (f?.kind === 'image' && (fileId(f.id) || fileId(f.local))) why.push(...words(str(f.name, 40), 'A file name'));
    else if (f?.kind === 'text' && typeof f.text === 'string' && f.text.length <= LIMITS.textChars) why.push(...words(f.text, 'A text file'), ...words(str(f.name, 40), 'A file name'));
    else why.push('A file is not a kind we allow');
  }
  return [...new Set(why)];
}
const valid = i => i && typeof i === 'object' && /^[a-z0-9]{4,12}$/.test(i.id);
const list = a => (Array.isArray(a) ? a.filter(valid).slice(0, MAX) : []);

/* ---------- storage ---------- */
let rank = null, db = null, uid = null, owner = false, assets = null, connecting = null;
const connect = () => connecting ||= (async () => {
  if (!window.claude?.use) return;
  const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  if (!d || !u) return;
  db = d; uid = await u.id(); owner = await u.isOwner();
  assets = await window.claude.use('assets').catch(() => null);
})().catch(() => {});
const kid = () => !(rank > 0);
const canUpload = () => !kid() && !!assets;
const ideas = () => (kid() ? mine.kid : mine.grown);
const get = async path => { const s = await db.doc(path).get(); return s.exists ? s.data() : {}; };
/* pictures wait on the phone until the player sends */
const store = (mode, run) => new Promise((done, fail) => {
  const open = indexedDB.open('hip-design', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('files');
  open.onerror = () => fail(open.error);
  open.onsuccess = () => { const t = open.result.transaction('files', mode), r = run(t.objectStore('files')); t.oncomplete = () => { open.result.close(); done(r?.result); }; t.onerror = t.onabort = () => { open.result.close(); fail(t.error); }; };
});
const memory = new Map();
const keepBlob = async (k, b) => { memory.set(k, b); await store('readwrite', s => s.put(b, k)).catch(() => {}); };
const getBlob = async k => memory.get(k) || store('readonly', s => s.get(k)).catch(() => null);
const dropBlob = async k => { if (!k) return; memory.delete(k); await store('readwrite', s => s.delete(k)).catch(() => {}); };
const same = (a, b) => (a.id && a.id === b.id) || (a.local && a.local === b.local);
const inUse = f => [...mine.grown, ...mine.kid].some(x => (x.files || []).some(g => same(f, g)));
const dropFile = async f => { if (f.local) await dropBlob(f.local); if (fileId(f.id) && assets) await assets.delete(f.id).catch(() => {}); };
/* one player's document: change one idea without losing ones sent from another phone */
async function put(id, idea) {
  const there = list((await get('designs/' + uid)).ideas), at = there.findIndex(x => x.id === id);
  if (idea) at < 0 ? there.push(idea) : (there[at] = idea); else if (at >= 0) there.splice(at, 1);
  if (there.length > MAX) throw new Hold(`You already have ${MAX} ideas sent. Remove one first`);
  await db.doc('designs/' + uid).set({ nick: nick(), ideas: there });
}
const sentFiles = async id => (list((await get('designs/' + uid)).ideas).find(x => x.id === id)?.files || []).filter(f => fileId(f.id));

/* ---------- screens ---------- */
let root = null, urls = [];
function show(html, keepPlace) {
  if (!root) {
    if (!document.querySelector('#dc-style')) document.head.insertAdjacentHTML('beforeend', `<style id="dc-style">${CSS}</style>`);
    root = document.createElement('div'); root.id = 'dc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); document.body.appendChild(root);
  }
  const y = root.scrollTop;
  root.innerHTML = `<div class="in">${html}</div>`; root.scrollTop = keepPlace ? y : 0;
  pictures();
}
const close = () => { root?.remove(); root = null; urls.forEach(URL.revokeObjectURL); urls = []; };
const on = (sel, fn) => root.querySelectorAll(sel).forEach(el => (el.onclick = () => fn(el)));
const $ = s => root.querySelector(s);
const warn = t => { const w = $('#dcwarn'); if (w) { w.textContent = t; w.scrollIntoView({ block: 'nearest' }); } };
const chip = s => { const v = STATUS[s] || STATUS.none; return `<span class="st" style="--c:${v[2]}">${v[0]}</span>`; };
/* a stored picture is only ever an <img>: if it is not a picture it simply will not show */
function pictures() {
  root.querySelectorAll('img[data-f]').forEach(async el => {
    const k = el.dataset.f, b = k.startsWith('local:') ? await getBlob(k.slice(6)) : null;
    el.onerror = () => { el.replaceWith(Object.assign(document.createElement('p'), { textContent: 'A picture could not be shown.' })); };
    if (b) { const u = URL.createObjectURL(b); urls.push(u); el.src = u; }
    else if (fileId(k)) el.src = '/_blob/' + k;
    else el.onerror();
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.title = 'Open full size';
    el.onclick = () => zoom(el);
    el.onkeydown = e => { if (e.key === 'Enter') zoom(el); };
  });
}
/* a picture or PDF page over the whole screen: tap it to go bigger, drag to look around */
function zoom(el) {
  if (!el.src) return;
  const box = document.createElement('div'); box.className = 'zoom';
  const big = Object.assign(new Image(), { src: el.src, alt: el.alt });
  const shut = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Close', onclick: () => box.remove() });
  big.onclick = () => box.classList.toggle('near');
  box.append(big, shut); root.appendChild(box); shut.focus();
}
const img = (f, alt) => `<img data-f="${esc(fileId(f.id) ? f.id : 'local:' + f.local)}" alt="${esc(alt || f.name)}">`;

const who = (i, x, y, k, whole = true) => `<g transform="translate(${x - 50 * k} ${y - (whole ? 68 : 50) * k}) scale(${k})">${HERO[i.hero] ? (whole ? HERO[i.hero][1] : '') + HERO[i.hero][2] : `<circle cx="50" cy="28" r="18" fill="#0008" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/><text x="50" y="37" text-anchor="middle" font-size="24" font-weight="900" fill="#fff">?</text>`}</g>`;
const PLAY = {
  racer: i => R(0, 54, 100, 16, '#333') + L('M4 63H18M34 63H48M64 63H78M94 63H100', '#fff', 2) + who(i, 40, 45, .5, false) + P('M14 48L22 43H56L66 46L80 49V57H12Z', '#ff3fa4') + C(27, 57, 6, '#111') + C(27, 57, 2.5, '#aaa') + C(65, 57, 6, '#111') + C(65, 57, 2.5, '#aaa') + L('M2 44H12M0 50H8', '#fff', 1.5),
  fighter: i => who(i, 26, 66, .7) + C(45, 46, 6, '#ff8a2a') + P('M52 30L55 38L63 36L58 43L66 48L56 48L55 57L50 49L42 52L48 45L43 39L51 40Z', '#ffd34d') + (i.win === 'boss' ? '' : P('M66 66V50Q68 40 78 40T90 50V66Z', '#444a6a') + C(78, 32, 10, '#444a6a') + C(62, 50, 6, '#4fa8ff')),
  maze: i => L('M4 24H70V36M4 24V66H96V44H84M20 66V52H36M52 66V46M20 38H52M68 52H84', '#2fe6d0', 3.5) + who(i, 12, 63, .36) + C(60, 58, 2, '#ffd34d') + C(44, 30, 2, '#ffd34d') + C(30, 46, 2, '#ffd34d'),
  sports: i => R(0, 60, 100, 10, '#b5722f') + who(i, 26, 66, .66) + C(48, 24, 8, '#ff8a2a') + L('M40 24H56M48 16V32', '#4a2000', 1) + L('M44 40Q50 20 66 24', '#fff', 1) + L('M66 40H84M69 42L72 54H80L82 42M71 45L80 53M80 45L71 53', '#fff', 1.4) + R(66, 36, 20, 4, '#d7263d', 1.5) + L('M86 26V60', '#ccc', 2.5),
  puzzle: i => who(i, 22, 66, .62) + [['#ff3fa4', 46, 56], ['#ffd34d', 58, 56], ['#8dff6a', 70, 56], ['#4fa8ff', 82, 56], ['#b56bff', 58, 44], ['#2fe6d0', 70, 44], ['#ff8a2a', 70, 32], ['#ff3fa4', 46, 20]].map(([f, x, y]) => R(x, y, 11, 11, f, 2.5)).join(''),
  shooter: i => C(78, 40, 7, '#a78262') + C(16, 22, 5, '#a78262') + L('M40 24V12M56 24V12', '#8dff6a', 2.5) + P('M24 56L40 42H56L72 56L58 54H38Z', '#cfd6e6') + who(i, 48, 45, .46, false) + P('M30 56Q48 38 66 56Q48 62 30 56Z', '#fff') + P('M42 60L48 70L54 60Z', '#ff8a2a') + L('M38 46Q48 28 58 46', '#bfefff', 1.5)
};
const GOAL = {
  clock: C(86, 14, 11, '#fff') + C(86, 14, 8.5, '#160d36') + L('M86 14V8M86 14L91 17', '#ffd34d', 2),
  score: P('M78 4H94V11Q94 20 86 20T78 11Z', '#ffd34d') + R(83, 19, 6, 5, '#f2a900') + R(79, 23, 14, 3, '#ffd34d') + R(3, 3, 30, 10, '#000a', 3) + `<text x="18" y="10.6" text-anchor="middle" font-size="7.5" font-weight="900" fill="#ffd34d">9,999</text>`,
  boss: `<g transform="translate(62 0) scale(.42)">${P('M22 24L14 6L34 16Q50 8 66 16L86 6L78 24Q84 58 50 62Q16 58 22 24Z', '#b56bff') + P('M32 30L46 36L34 40ZM68 30L54 36L66 40Z', '#ffd34d') + P('M34 49H66L60 55L55 50L50 55L45 50L40 55Z', '#fff')}</g>`,
  collect: [[14, 14], [34, 8], [88, 26]].map(([x, y]) => P(`M${x} ${y - 6}L${x + 5} ${y}L${x} ${y + 6}L${x - 5} ${y}Z`, '#2fe6d0')).join('') + R(70, 3, 27, 10, '#000a', 3) + `<text x="83.5" y="10.6" text-anchor="middle" font-size="7.5" font-weight="900" fill="#2fe6d0">3 / 10</text>`
};
/* the whole cabinet as one drawing: marquee (name), screen (look, kind, hero, goal), deck (controls), side badge (where) */
function cabinet(i) {
  const name = esc(i.name || 'Your game'), long = String(i.name || 'Your game').length > 11;
  const inside = (art, x, y, w, h, scene) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 70" preserveAspectRatio="xMidYMid ${scene ? 'slice' : 'meet'}">${art}</svg>`;
  return `<div class="cab"><svg viewBox="0 0 120 134" role="img" aria-label="${esc([i.name || 'Your game', TYPE[i.type]?.[0], LOOK[i.look]?.[0], HERO[i.hero]?.[0], WIN[i.win]?.[0], CONTROL[i.control]?.[0], WHERE[i.where]?.[0]].filter(Boolean).join(', '))}">` +
    P('M8 2H112L116 26L108 34V96L118 108L112 133H8L2 108L12 96V34L4 26Z', '#2a1650', 'stroke="#ff3fa4" stroke-width="2"') +
    R(10, 5, 100, 20, '#ffd34d', 4) + `<text class="mq" x="60" y="20" text-anchor="middle" font-size="13" font-weight="900" fill="#221500" ${long ? 'textLength="92" lengthAdjust="spacingAndGlyphs"' : ''}>${name.toUpperCase()}</text>` +
    R(14, 29, 92, 66, '#05030f', 3) + inside(LOOK[i.look]?.[1] || R(0, 0, 100, 70, '#1d1740') + L('M0 18H100M0 36H100M0 54H100M20 0V70M40 0V70M60 0V70M80 0V70', '#3b3470', .8), 16, 31, 88, 62, true) +
    inside((PLAY[i.type] ? PLAY[i.type](i) : who(i, 50, 66, .72)) + (GOAL[i.win] || ''), 16, 31, 88, 62) +
    P('M12 96H108L116 110H4Z', '#3b2470') + (CONTROL[i.control] ? inside(CONTROL[i.control][1], 40, 96.5, 40, 28) : inside(C(36, 40, 9, '#d7263d') + C(64, 40, 9, '#ffd34d'), 40, 96, 40, 28)) +
    (WHERE[i.where] ? R(85, 112, 24, 19, '#fff', 3) + inside(WHERE[i.where][1], 86, 113, 22, 17) : '') + '</svg></div>';
}

const pickName = (i, k, set) => (i[k] === 'other' ? str(i.other?.[k], OTHER_MAX) : set[i[k]]?.[0]);
const written = i => !!(str(i.notes, 1) || PROMPTS.some(p => str(i[p[0]], 1)) || (i.files || []).length);
/* how an idea is shown: the player's own words and sketches on a pitch sheet, or the cabinet for a picture-only idea */
function sheet(i) {
  const picks = STEPS.map(([k, , set]) => pickName(i, k, set)).filter(Boolean);
  const tags = picks.length ? `<div class="tags">${picks.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : '';
  const special = i.special ? `<p>“${esc(i.special)}”</p>` : '';
  if (i.mode !== 'own' && !written(i)) return cabinet(i) + (i.special ? `<p class="say">“${esc(i.special)}”</p>` : '') + (STEPS.some(([k]) => i[k] === 'other') ? `<div class="sheet">${tags}</div>` : '');
  const part = (t, v) => (v ? `<div><h4>${t}</h4><p>${esc(v)}</p></div>` : '');
  return `<article class="sheet"><h1>${esc(i.name || 'Your game')}</h1>${part('The idea', str(i.notes, NOTES_MAX))}` +
    PROMPTS.map(([k, t]) => part(t, str(i[k], PROMPT_MAX))).join('') +
    (i.files || []).map(f => (f.kind === 'image' ? img(f) : part(esc(f.name), str(f.text, LIMITS.textChars)))).join('') + special + tags + '</article>';
}

const draftKey = () => (kid() ? 'kidDraft' : 'draft');
const keepDraft = d => { mine[draftKey()] = d; save(); };
const endDraft = () => { delete mine[draftKey()]; save(); };
const fresh = mode => ({ id: Math.random().toString(36).slice(2, 10), mode });

async function home(note = '') {
  let verdicts = {};
  if (!kid() && db && uid) {
    verdicts = await get('verdicts/' + uid).catch(() => ({}));
    /* ideas sent from another phone */
    for (const i of list((await get('designs/' + uid).catch(() => ({}))).ideas)) if (mine.grown.length < MAX && !mine.grown.some(x => x.id === i.id)) mine.grown.push(i);
  }
  const l = ideas(), d = mine[draftKey()];
  show(`<h2>Design Center</h2><p>${note || 'Your game, your way. Tell us about it.'}</p>` +
    (l.length < MAX || (d && l.some(x => x.id === d.id)) ?
      (d ? `<button data-resume>Keep working on ${esc(d.name || 'my idea')}</button><button class="alt" data-toss>Throw that draft away</button>` :
        '<button data-own>Make it my way<small>Write it yourself</small></button><button class="alt" data-help>Help me start<small>Pick from pictures</small></button>') :
      `<p>You have ${MAX} ideas. Remove one to make another.</p>`) +
    l.map(i => `<button class="mine" data-id="${esc(i.id)}"><b>${esc(i.name)}</b>${i.sent ? chip(verdicts[i.id]?.status) : '<span class="st" style="--c:#b9b2da">On this phone</span>'}</button>`).join('') +
    (owner && !kid() ? '<button class="alt" data-review>Owner: review ideas</button>' : '') + '<button class="alt" data-x>Step back</button>');
  on('[data-own]', () => own(fresh('own'))); on('[data-help]', () => step(fresh('help'), 0));
  on('[data-resume]', () => (d.mode === 'own' ? own(d) : step(d, 0)));
  on('[data-toss]', async b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to throw it away'; return; } if (!l.some(x => x.id === d.id)) endDraft(); for (const f of d.files || []) if (!inUse(f)) await dropFile(f); home(); });
  on('[data-id]', b => view(l.find(i => i.id === b.dataset.id), verdicts[b.dataset.id]));
  on('[data-review]', () => review()); on('[data-x]', close);
}

/* a drawing pad for under 13s: a finger, a few colours, and the picture stays on the phone */
const INKS = [['#1d1740', 'black'], ['#e5383b', 'red'], ['#1e88e5', 'blue'], ['#2e9e44', 'green'], ['#ffb300', 'yellow'], ['#8e44ec', 'purple'], ['#ffffff', 'eraser']];
function pad(done) {
  const box = document.createElement('div'); box.className = 'pad';
  box.innerHTML = `<canvas width="720" height="960" aria-label="Drawing pad"></canvas><div class="inks">${INKS.map(([c, n], k) => `<button type="button" data-ink="${c}" aria-label="${n}" aria-pressed="${!k}" style="background:${c}">${n === 'eraser' ? '⌫' : ''}</button>`).join('')}</div><div class="two"><button type="button" class="alt" data-no>Cancel</button><button type="button" data-yes>Keep my drawing</button></div>`;
  root.appendChild(box);
  const c = box.querySelector('canvas'), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
  let ink = INKS[0][0], last = null, drawn = false;
  const at = e => { const r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height); return [(e.clientX - r.left - (r.width - c.width * k) / 2) / k, (e.clientY - r.top - (r.height - c.height * k) / 2) / k]; };
  const line = (a, b) => { g.strokeStyle = ink; g.lineWidth = ink === '#ffffff' ? 60 : 12; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + .1, b[1]); g.stroke(); drawn = true; };
  c.onpointerdown = e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} last = at(e); line(last, last); };
  c.onpointermove = e => { if (!last) return; const p = at(e); line(last, p); last = p; };
  c.onpointerup = c.onpointercancel = () => { last = null; };
  box.querySelectorAll('[data-ink]').forEach(b => (b.onclick = () => { ink = b.dataset.ink; box.querySelectorAll('[data-ink]').forEach(o => o.setAttribute('aria-pressed', o === b)); }));
  box.querySelector('[data-no]').onclick = () => box.remove();
  box.querySelector('[data-yes]').onclick = () => (drawn ? c.toBlob(b => { box.remove(); if (b) done(b); }, 'image/jpeg', .85) : box.remove());
}

/* ---- make it my way ---- */
function own(d) {
  d.mode = 'own'; d.files ||= []; keepDraft(d);
  const area = (k, label, hint, max, big) => `<label class="field"><span>${label}</span><textarea data-t="${k}" maxlength="${max}" ${big ? 'class="big"' : 'rows="3"'} placeholder="${esc(hint)}">${esc(d[k] || '')}</textarea></label>`;
  const picked = STEPS.map(([k, , set]) => pickName(d, k, set)).filter(Boolean);
  show(`<h2>Make it your way</h2>` +
    `<label class="field"><span>Name</span><input type="text" data-t="name" maxlength="30" autocomplete="off" placeholder="What is your game called?" value="${esc(d.name || '')}"></label>` +
    area('notes', 'Your idea', 'Write anything. Take all the room you want.', NOTES_MAX, true) +
    `<small id="dccount">${(d.notes || '').length} of ${NOTES_MAX} letters</small>` +
    `<h3>If it helps <small>You can skip these.</small></h3>` + PROMPTS.map(([k, t, hint]) => area(k, t, hint, PROMPT_MAX)).join('') +
    (canUpload() ? `<h3>Sketches and notes <small>Drawings, photos of drawings, PDF or text. Up to ${LIMITS.files} files.</small></h3>` +
      d.files.map((f, n) => `<div class="file">${f.kind === 'image' ? img(f) : ''}<b>${esc(f.name)}</b><button class="alt" data-rm="${n}">Remove</button></div>`).join('') +
      '<button class="alt" data-add>Add a file</button><input type="file" id="dcfile" accept="image/*,.pdf,.txt,.md">' : '') +
    (kid() ? `<h3>Draw it <small>Draw with your finger. Up to ${LIMITS.files} pictures.</small></h3>` +
      d.files.map((f, n) => (f.kind === 'image' ? `<div class="file">${img(f)}<b>${esc(f.name)}</b><button class="alt" data-rm="${n}">Remove</button></div>` : '')).join('') +
      (d.files.length < LIMITS.files ? '<button class="alt" data-draw>Draw a picture</button>' : '') +
      '<p>This stays on this phone. Don’t write your real name, address or school.</p>' : '') +
    (picked.length ? `<p>Picture picks: ${esc(picked.join(', '))}</p>` : '') +
    '<p id="dcwarn" role="alert"></p><button data-ok>Look it over</button>' +
    `<button class="alt" data-pics>${picked.length ? 'Change my picture picks' : 'Help me start with pictures'}</button><button class="alt" data-prev>Save and go back</button>`);
  const keep = () => { root.querySelectorAll('[data-t]').forEach(el => (d[el.dataset.t] = el.value)); $('#dccount').textContent = `${d.notes.length} of ${NOTES_MAX} letters`; keepDraft(d); };
  root.querySelectorAll('[data-t]').forEach(el => (el.oninput = keep));
  on('[data-pics]', () => { keep(); step(d, 0); });
  on('[data-prev]', () => { keep(); home('Your draft is saved on this phone.'); });
  on('[data-add]', () => $('#dcfile').click());
  on('[data-draw]', () => { keep(); pad(async blob => {
    const source = Math.random().toString(36).slice(2, 8), local = source + 'pic0'; await keepBlob(local, blob);
    d.files.push({ kind: 'image', name: `My drawing ${d.files.length + 1}`, local, source }); keepDraft(d); own(d); $('[data-draw], [data-ok]')?.scrollIntoView({ block: 'center' });
  }); });
  on('[data-rm]', async b => { const [f] = d.files.splice(+b.dataset.rm, 1); keepDraft(d); if (!inUse(f)) await dropFile(f); own(d); });
  const pick = $('#dcfile');
  if (pick) pick.onchange = async () => {
    const f = pick.files[0]; if (!f) return; keep();
    const names = new Set(d.files.map(x => x.source));
    if (names.size >= LIMITS.files) return warn(`The most is ${LIMITS.files} files.`);
    warn('Checking the file…'); $('[data-add]').disabled = true;
    try {
      const parts = await screenFile(f), source = Math.random().toString(36).slice(2, 8);
      if (d.files.filter(x => x.kind === 'image').length + parts.filter(x => x.kind === 'image').length > LIMITS.pictures) throw new Hold(`The most is ${LIMITS.pictures} pictures, counting PDF pages`);
      if (d.files.reduce((n, x) => n + (x.text?.length || 0), 0) + parts.reduce((n, x) => n + (x.text?.length || 0), 0) > LIMITS.textChars) throw new Hold('That is too much text in files');
      for (const [n, p] of parts.entries()) {
        if (p.kind === 'text') { d.files.push({ kind: 'text', name: p.name, text: p.text, source }); continue; }
        const local = source + 'pic' + n; await keepBlob(local, p.blob); d.files.push({ kind: 'image', name: p.name, local, source });
      }
      keepDraft(d); own(d); $('[data-add]')?.scrollIntoView({ block: 'center' });
    } catch (e) { $('[data-add]').disabled = false; warn('Held: ' + (e instanceof Hold ? e.message : 'that file could not be checked') + '.'); }
    pick.value = '';
  };
  on('[data-ok]', () => {
    keep(); d.name = cleanName(d.name);
    if (!d.name) return warn('Give your game a name.');
    if (!written(d)) return warn('Tell us a little about your game first.');
    finish(d);
  });
}
/* into the list of ideas, then show it */
function finish(d) {
  const l = ideas(), at = l.findIndex(x => x.id === d.id), idea = { ...d, sent: at < 0 ? 0 : l[at].sent };
  if (idea.sent) idea.changed = 1;
  const old = at < 0 ? [] : l[at].files || [];
  at < 0 ? l.push(idea) : (l[at] = idea); endDraft(); view(idea);
  for (const f of old) if (!f.id && !inUse(f)) dropBlob(f.local);
}

/* ---- help me start ---- */
function step(d, n, typing) {
  keepDraft(d);
  if (n === STEPS.length) return d.mode === 'own' ? own(d) : naming(d);
  const [k, q, set] = STEPS[n];
  show(`<p class="dots">${n + 1} of ${STEPS.length + 1}</p>${cabinet(d)}<h2>${q}</h2><div class="grid n${Object.keys(set).length === 4 ? 2 : 3}">${Object.entries(set).map(([v, [label, art]]) => `<button class="pick" data-v="${v}" aria-pressed="${d[k] === v}">${svg(set === HERO ? art + HERO[v][2] : art, set === LOOK)}<span>${label}</span></button>`).join('')}</div>` +
    (typing || d[k] === 'other' ? `<input type="text" id="dcother" maxlength="${OTHER_MAX}" autocomplete="off" aria-label="Something else" placeholder="Type your own" value="${esc(d.other?.[k] || '')}"><p id="dcwarn" role="alert"></p><button data-use>Use that</button>` : '<button class="alt" data-other>Something else</button>') +
    '<button class="alt" data-prev>Back</button>' + (d.mode === 'own' ? '<button class="alt" data-mine>Back to my writing</button>' : '<button class="alt" data-mine>Write it my way instead</button>'));
  on('[data-v]', b => { d[k] = b.dataset.v; step(d, n + 1); });
  on('[data-other]', () => { step(d, n, true); $('#dcother').focus(); });
  on('[data-use]', () => {
    const t = $('#dcother').value.replace(/\s+/g, ' ').trim();
    if (!t) return warn('Type something first.');
    (d.other ||= {})[k] = t; d[k] = 'other'; step(d, n + 1);
  });
  on('[data-prev]', () => (n ? step(d, n - 1) : d.mode === 'own' ? own(d) : home()));
  on('[data-mine]', () => own(d));
}
function naming(d) {
  const roll = () => FIRST[Math.random() * FIRST.length | 0] + ' ' + LAST[Math.random() * LAST.length | 0];
  d.name ||= roll(); keepDraft(d);
  show(`<p class="dots">${STEPS.length + 1} of ${STEPS.length + 1}</p><h2>Name it</h2>${cabinet(d)}<input id="dcname" type="text" maxlength="30" autocomplete="off" aria-label="Game name" value="${esc(d.name)}"><button class="alt" data-roll>Surprise me</button><input id="dcspecial" type="text" maxlength="80" autocomplete="off" aria-label="What makes it special? Optional" placeholder="What’s special? Optional" value="${esc(d.special || '')}"><p id="dcwarn" role="alert"></p><button data-ok>Finish</button><button class="alt" data-mine>Add more in my own words</button><button class="alt" data-prev>Back</button>`);
  const box = $('#dcname'), extra = $('#dcspecial');
  const keep = () => { d.name = box.value; d.special = extra.value; keepDraft(d); };
  box.oninput = () => { keep(); $('.cab').outerHTML = cabinet(d); };
  extra.oninput = keep;
  on('[data-roll]', () => { box.value = roll(); box.oninput(); });
  on('[data-prev]', () => { keep(); step(d, STEPS.length - 1); });
  on('[data-mine]', () => { keep(); own(d); });
  on('[data-ok]', () => { keep(); d.name = cleanName(d.name); d.special = d.special.replace(/\s+/g, ' ').trim(); if (!d.name) return warn('Give your game a name.'); finish(d); });
}

/* ---- one idea ---- */
async function send(i) {
  const why = check(i);
  if (why.length) throw new Hold(why[0]);
  await connect();
  if (!db || !uid) throw 0;
  for (const f of i.files || []) {
    if (f.kind !== 'image' || f.id) continue;
    if (!assets) throw new Hold('Pictures can’t be sent from this sign-in. Remove them to send the words');
    const blob = await getBlob(f.local);
    if (!blob) throw new Hold('A picture is no longer on this phone. Remove it and add it again');
    f.id = (await assets.upload(blob, { type: 'image/jpeg' })).id; save();
  }
  const sent = { ...i, sent: Date.now() };
  delete sent.changed;
  sent.files = (sent.files || []).map(({ local, source, ...f }) => f);
  const before = await sentFiles(i.id).catch(() => []);
  await put(i.id, sent);
  for (const f of before) if (!sent.files.some(g => g.id === f.id) && assets) await assets.delete(f.id).catch(() => {});
  i.sent = sent.sent; delete i.changed; save();
}
const httpsUrl = u => (typeof u === 'string' && /^https:\/\/[^\s"'<>]{4,300}$/.test(u) ? u : '');
const recText = v => RECS.find(r => r[0] === v && v)?.[1];
function view(i, v) {
  const recs = [['The team', recText(v?.team)], ['The boss', recText(v?.mine)]].filter(r => r[1]);
  const link = httpsUrl(v?.link), why = i.sent && !i.changed ? [] : check(i);
  show((kid() ? '<p class="show">Saved on this phone. Show this to your grown-up!</p>' : '') + sheet(i) +
    (i.sent ? `<h2>${chip(v?.status)}</h2><p>${(STATUS[v?.status] || STATUS.none)[1]}</p>` : '') +
    (recs.length ? `<div class="note">${recs.map(([who, r]) => `<b>${who} says:</b> ${r}`).join('\n')}</div>` : '') +
    (v?.ask && i.sent && !kid() ? `<div class="note"><b>The team asks:</b> ${esc(str(v.ask, ASK_MAX))}</div><textarea id="dcreply" maxlength="${ASK_MAX}" aria-label="Your answer" placeholder="Your answer">${esc(i.reply || '')}</textarea><button data-reply>Send my answer</button>` : '') +
    (link && !kid() ? `<div class="note"><b>Your game is ready:</b> <a href="${esc(link)}" target="_blank" rel="noopener noreferrer" style="color:#8dff6a;overflow-wrap:anywhere">${esc(link)}</a></div>` +
      `<h3>How did we do? <small>All optional.</small></h3><div class="n" style="display:flex;gap:4px">${[1, 2, 3, 4, 5].map(x => `<button class="alt" style="flex:1" data-star="${x}" aria-label="${x} out of 5" aria-pressed="${i.fb?.stars === x}">${x}</button>`).join('')}</div><textarea id="dcfb" maxlength="1000" aria-label="What should change?" placeholder="What should change?">${esc(i.fb?.text || '')}</textarea><button data-fb>Send feedback</button>` : '') +
    (!i.sent || i.changed ? (kid() ? '' : `<button data-send>${i.changed ? 'Send the changes' : 'Send it in'}</button><p>Sends your nickname and everything above. Nothing else.</p>`) : '') +
    (i.where === 'roblox' || i.where === 'minecraft' ? `<p>${WHERE[i.where][0]} help isn’t open yet. You’d upload it from your own account. We never ask for a password.</p>` : '') +
    `<p id="dcwarn" role="alert">${why.length && !kid() ? esc('Held: ' + why[0] + '. Change it before you send.') : ''}</p><button class="alt" data-edit>Change it</button><button class="alt" data-home>Done</button><button class="alt" data-del>Remove this idea</button>`);
  on('[data-home]', () => home());
  on('[data-edit]', () => { const d = { ...i, files: [...(i.files || [])] }; delete d.sent; delete d.changed; d.mode === 'own' || written(d) ? own(d) : step(d, 0); });
  const trySend = async (b, done) => {
    b.disabled = true; warn('Sending…');
    try { await send(i); done ? done() : view(i, v); }
    catch (e) { b.disabled = false; warn(e instanceof Hold ? 'Held: ' + e.message + '.' : (window.claude ? 'Not sent. It’s still saved on this phone.' : 'This test link can’t send ideas yet. Yours is saved on this phone, so tell whoever sent you the link.')); }
  };
  on('[data-send]', b => trySend(b));
  on('[data-reply]', b => { i.reply = $('#dcreply').value.trim(); save(); trySend(b, () => { view(i, v); warn('Sent.'); }); });
  on('[data-star]', b => { i.fb = { ...i.fb, stars: +b.dataset.star }; save(); root.querySelectorAll('[data-star]').forEach(s => s.setAttribute('aria-pressed', s === b)); });
  on('[data-fb]', b => { i.fb = { ...i.fb, text: $('#dcfb').value.trim() }; save(); trySend(b, () => { view(i, v); warn('Thank you. Sent.'); }); });
  on('[data-del]', async b => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to remove'; return; }
    if (i.sent && !kid()) {
      try { await connect(); await put(i.id, null); }
      catch (e) { return warn('Couldn’t remove it just now.'); }
    }
    const l = ideas(); l.splice(l.indexOf(i), 1); save();
    for (const f of i.files || []) await dropFile(f);
    home('Removed.');
  });
}

/* ---------- the owner's private view ---------- */
async function review(note = '') {
  await connect();
  if (!owner) return;
  show('<p>Opening…</p>');
  let rows = [], verdicts = {};
  try {
    for (const s of (await db.collection('designs').get()).docs) for (const i of list(s.data().ideas)) rows.push({ who: s.id, nick: cleanName(s.data().nick).slice(0, 10), i, why: check(i) });
    for (const s of (await db.collection('verdicts').get()).docs) verdicts[s.id] = s.data();
  } catch (e) { show('<p>Couldn’t load the ideas.</p><button class="alt" data-x>Close</button>'); return on('[data-x]', close); }
  const st = r => verdicts[r.who]?.[r.i.id]?.status || 'none';
  show(`<h2>Ideas to review</h2><p>${note || (rows.length ? rows.length + ' sent in. Only you see this.' : 'Nothing sent in yet.')}</p>` +
    rows.map((r, n) => `<button class="mine${r.why.length ? ' held' : ''}" data-n="${n}"><b>${r.why.length ? 'Held idea' : esc(r.i.name)}<small>from ${esc(r.nick)}</small></b>${r.why.length ? '<span class="st" style="--c:#ff6b6b">Held</span>' : chip(st(r))}</button>`).join('') +
    '<button class="alt" data-x>Close</button>');
  on('[data-n]', b => judge(rows[b.dataset.n], { ...verdicts[rows[b.dataset.n].who] })); on('[data-x]', close);
}
function judge(r, all) {
  const v = { status: 'none', scores: {}, original: '', team: '', mine: '', ask: '', link: '', teamNote: '', ...all[r.i.id] };
  if (r.why.length) { show(`<h2>Held by the safety screen</h2><p>${r.why.map(esc).join('. ')}.</p><p>It stays closed. The player can fix it and send again.</p><button class="alt" data-x>Back</button>`); return on('[data-x]', () => review()); }
  const opts = (k, cur) => `<select data-rec="${k}">${RECS.map(([val, t]) => `<option value="${val}" ${cur === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const draw = first => {
    const done = CARD.filter(c => c[2] && v.scores[c[0]]).length + (v.original ? 1 : 0);
    show(`${sheet(r.i)}<p>from ${esc(r.nick)} · Passed the safety screen (not a virus scan)</p>` +
      (r.i.reply ? `<div class="note"><b>Their answer:</b> ${esc(r.i.reply)}</div>` : '') +
      (r.i.fb ? `<div class="note"><b>Their feedback:</b> ${r.i.fb.stars >= 1 && r.i.fb.stars <= 5 ? +r.i.fb.stars + ' of 5. ' : ''}${esc(str(r.i.fb.text, 1000))}</div>` : '') +
      `<h3>Status</h3><div class="two">${Object.entries(STATUS).map(([k, s]) => `<button class="alt" data-st="${k}" aria-pressed="${v.status === k}">${s[0]}</button>`).join('')}</div>` +
      `<h3>Scorecard <small>${done} of 5 needed. The rest are optional.</small></h3><div class="row"><span>Original idea *</span><span class="n">${['pass', 'fail'].map(k => `<button class="alt" data-o="${k}" aria-pressed="${v.original === k}">${k === 'pass' ? 'Yes' : 'No'}</button>`).join('')}</span></div>` +
      CARD.map(([k, t, need]) => `<div class="row"><span>${t}${need ? ' *' : ''}</span><span class="n">${[1, 2, 3, 4, 5].map(x => `<button class="alt" data-s="${k}:${x}" aria-label="${t} ${x}" aria-pressed="${v.scores[k] === x}">${x}</button>`).join('')}</span></div>`).join('') +
      `<h3>Recommendations <small>The player sees both.</small></h3><label>Team ${opts('team', v.team)}</label><label>Yours ${opts('mine', v.mine)}</label>` +
      (v.teamNote ? `<div class="note"><b>Team’s note to you:</b> ${esc(str(v.teamNote, 1000))}</div>` : '') +
      `<label class="field"><span>Ask them something <small>optional</small></span><textarea data-t="ask" maxlength="${ASK_MAX}">${esc(v.ask)}</textarea></label>` +
      `<label class="field"><span>Web link when it’s built <small>optional</small></span><input type="text" inputmode="url" data-t="link" maxlength="300" placeholder="https://" value="${esc(v.link)}"></label>` +
      '<p id="dcwarn" role="alert"></p><button data-save>Save</button><button class="alt" data-x>Back</button>', !first);
    on('[data-st]', b => { v.status = b.dataset.st; draw(); });
    on('[data-o]', b => { v.original = b.dataset.o; draw(); });
    on('[data-s]', b => { const [k, x] = b.dataset.s.split(':'); v.scores = { ...v.scores, [k]: +x }; draw(); });
    root.querySelectorAll('select').forEach(s => (s.onchange = () => (v[s.dataset.rec] = s.value)));
    root.querySelectorAll('[data-t]').forEach(el => (el.oninput = () => (v[el.dataset.t] = el.value)));
    on('[data-x]', () => review());
    on('[data-save]', async b => {
      v.link = v.link.trim();
      if (v.link && !httpsUrl(v.link)) return warn('The link has to start with https://');
      b.disabled = true;
      try { await db.doc('verdicts/' + r.who).set({ ...all, [r.i.id]: { ...v, at: Date.now() } }); review('Saved.'); }
      catch (e) { b.disabled = false; warn('Not saved. Try again.'); }
    });
  };
  draw(true);
}

const BG = new URL('./design-bg.jpg', import.meta.url).href;
const CSS = `#dc{position:fixed;inset:0;z-index:40;overflow:auto;background:#1c1014 url(${BG}) center/cover no-repeat;color:#fff;font:600 15px/1.3 system-ui,-apple-system,sans-serif;text-align:center;
padding:calc(env(safe-area-inset-top) + 8px) 8px calc(env(safe-area-inset-bottom) + 14px)}
#dc *{box-sizing:border-box;margin:0;padding:0}
#dc .in{max-width:440px;margin:0 auto;display:flex;flex-direction:column;gap:6px;min-height:100%;justify-content:center;padding:10px 8px;border-radius:18px;border:7px solid #4a4f63;
background:#101a3cf2 linear-gradient(#ffffff0f 1px,transparent 1px) 0 0/22px 22px;background-image:linear-gradient(#ffffff0d 1px,transparent 1px),linear-gradient(90deg,#ffffff0d 1px,transparent 1px);box-shadow:0 0 0 2px #171a26,0 12px 30px #000c,inset 0 0 30px #4fa8ff33}
#dc h2{font-size:19px;line-height:1.2;color:#ffd34d}#dc h3{font-size:15px;margin-top:6px}#dc small{display:block;font-size:12px;font-weight:600;color:#b9b2da}
#dc p{color:#d8d2f0}#dc p:empty{display:none}#dc .dots{font-size:11px}#dc .say{font-style:italic;overflow-wrap:anywhere}
#dc button,#dc select{font:800 15px/1.2 system-ui,-apple-system,sans-serif;border:2px solid transparent;border-radius:12px;min-height:44px;padding:6px 8px;cursor:pointer;background:#ffd34d;color:#221500;flex:none}
#dc button.alt,#dc select{background:#2b2350;color:#fff}#dc button:disabled{opacity:.55}
#dc [aria-pressed=true]{border-color:#ffd34d;background:#4a3a86}
#dc .grid,#dc .two{display:grid;gap:6px;flex:none}#dc .two,#dc .grid.n2{grid-template-columns:1fr 1fr}#dc .grid.n3{grid-template-columns:repeat(3,minmax(0,1fr))}
#dc button.pick{background:#1b1240;color:#fff;padding:3px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;border-color:#ffffff38;min-width:0}
#dc .pick svg{width:100%;height:clamp(40px,8.5vh,78px);border-radius:8px}#dc .pick span{font-size:12px;line-height:1.15}
#dc .cab{flex:1 1 0;min-height:128px;display:flex;justify-content:center}#dc .cab>svg{width:100%;height:100%;filter:drop-shadow(0 6px 8px #000a)}
#dc input{font:800 16px system-ui;min-height:44px;border-radius:12px;border:2px solid #ff3fa4;background:#160d36;color:#fff;padding:6px 10px;text-align:center;width:100%;flex:none}
#dc input::placeholder{color:#b9b2da;font-size:12px}
#dc button.mine{background:#1b1240;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;flex-wrap:wrap}
#dc .mine b{overflow-wrap:anywhere}#dc .st{border:2px solid var(--c);color:var(--c);border-radius:20px;padding:2px 10px;font-size:13px;font-weight:800;display:inline-block}
#dc h2 .st{font-size:18px;padding:4px 16px}
#dc .row{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left}
#dc .n{display:flex;gap:4px;width:100%}#dc .n button{flex:1;min-width:0;padding:4px}
#dc label{display:flex;align-items:center;justify-content:space-between;gap:8px}#dc select{flex:1;max-width:240px}
#dc textarea{font:600 16px/1.45 system-ui,-apple-system,sans-serif;border-radius:12px;border:2px solid #4fa8ff;background:#0d0a26;color:#fff;padding:10px;width:100%;flex:none;resize:vertical;text-align:left;min-height:84px}
#dc textarea.big{min-height:46vh;border-color:#ffd34d}
#dc input::placeholder,#dc textarea::placeholder{color:#b9b2da;font-size:14px}
#dc .field{display:flex;flex-direction:column;align-items:stretch;gap:4px;text-align:left}#dc .field>span{font-weight:800}#dc .field small{display:inline;font-weight:600}
#dc input[type=file]{display:none}
#dc .sheet{background:#fffaf0;color:#1d1740;border-radius:14px;padding:14px;text-align:left;display:flex;flex-direction:column;gap:8px;flex:none}
#dc .sheet h1{font-size:25px;line-height:1.15;overflow-wrap:anywhere}#dc .sheet h4{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#7a4bd6}
#dc .sheet p{color:#1d1740;white-space:pre-wrap;overflow-wrap:anywhere;font-weight:500}
#dc .sheet img{display:block;width:100%;height:auto;border-radius:8px;border:1px solid #cfc7e8}
#dc .sheet .tags{display:flex;flex-wrap:wrap;gap:4px}#dc .sheet .tags span{border:1px solid #7a4bd6;border-radius:20px;padding:1px 9px;font-size:13px;overflow-wrap:anywhere}
#dc .file{display:flex;align-items:center;gap:8px;background:#1b1240;border-radius:12px;padding:6px 6px 6px 10px;text-align:left}
#dc .file button{width:auto}#dc .file b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px}#dc .file img{width:44px;height:44px;object-fit:cover;border-radius:6px}
#dc .note{background:#1b1240;border-radius:12px;padding:8px 10px;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}
#dc .held{border:2px solid #ff6b6b}
#dc button small{color:inherit;opacity:.8}
#dc button:has(small){display:flex;flex-direction:column;align-items:center;justify-content:center}
#dc button.mine:has(small){flex-direction:row;justify-content:space-between}
#dc .show{font-size:19px;font-weight:900;color:#8dff6a}
#dc .pad{position:fixed;inset:0;z-index:3;background:#05030f;display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 10px)}
#dc .pad canvas{flex:1;min-height:0;width:100%;object-fit:contain;touch-action:none}
#dc .pad .inks{display:flex;gap:6px;justify-content:center}#dc .pad .inks button{width:40px;min-height:40px;border-radius:50%;border:3px solid #ffffff55;color:#1d1740;padding:0}
#dc .pad .inks button[aria-pressed=true]{border-color:#ffd34d;transform:scale(1.15)}
#dc img[data-f]{cursor:zoom-in}
#dc .zoom{position:fixed;inset:0;z-index:2;background:#05030f;overflow:auto;display:flex;touch-action:pan-x pan-y pinch-zoom;padding:env(safe-area-inset-top) 0 calc(env(safe-area-inset-bottom) + 70px)}
#dc .zoom img{width:100%;height:auto;margin:auto;flex:none;cursor:zoom-in}#dc .zoom.near img{width:280%;margin:0;align-self:flex-start;cursor:zoom-out}
#dc .zoom button{position:fixed;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 12px);width:auto}`;

export const Design = {
  /* the owner gets a quiet button at the street door; the database refuses everyone else whatever the page shows */
  async setup() {
    const host = document.querySelector('#signin'); if (!host || !window.claude?.use) return;
    const u = await window.claude.use('user').catch(() => null);
    if (!(await u?.isOwner())) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'alt'; b.textContent = 'Owner: game ideas';
    b.onclick = () => this.review(); host.appendChild(b);
  },
  async enter(r) { rank = r; if (r > 0) await connect(); },
  async open() { if (rank > 0) await connect(); home(); },
  async review() { await connect(); review(); },
  close
};
