/* The street door. First visit: your name (and a team name if you like), then your door, and the doors open by themselves.
   After that the phone remembers both, so a returning player just taps "Walk in" (the tap a phone needs before it will play sound).
   For 13 and over the player name is also claimed in the shared database (names.js). Under 13 it never leaves the phone. */
import { claimName } from './names.js';
import { badWord } from './words.js';
const $ = s => document.querySelector(s), any = a => a[Math.random() * a.length | 0];
const A1 = ['Turbo', 'Neon', 'Comet', 'Pixel', 'Mega', 'Lucky', 'Rocket', 'Ziggy'], A2 = ['Fox', 'Ace', 'Kid', 'Cat', 'Star', 'Yeti', 'Duck', 'Bolt'];
const T1 = ['Neon', 'Turbo', 'Cosmic', 'Pixel', 'Thunder', 'Lucky', 'Shadow', 'Golden', 'Rocket', 'Midnight'], T2 = ['Foxes', 'Otters', 'Comets', 'Yetis', 'Ducks', 'Knights', 'Wolves', 'Llamas', 'Dragons', 'Pandas'];
const read = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const surprise = () => { let n; do n = `${any(A1)} ${any(A2)}`; while (n.length > 10); return n.toUpperCase(); };

/* The HiP film plays once, as you come in, and never before a game. It has to start inside the tap, or a phone refuses the sound.
   A tap skips it after the first second; a stuck or refused film never keeps anyone out. */
function doorFilm() {
  const box = document.createElement('div'); box.id = 'doorfilm'; box.innerHTML = '<video playsinline preload="auto"></video><span class="skip" hidden>Tap to skip</span>';
  document.body.append(box);
  const v = box.querySelector('video'); let over = false, resolve; const done = new Promise(ok => (resolve = ok)), timers = [];
  const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); v.onended = v.onerror = v.onplaying = null; v.pause(); v.removeAttribute('src'); v.load(); box.remove(); resolve(); };
  timers.push(setTimeout(() => { box.querySelector('.skip').hidden = false; box.onclick = end; }, 1000));
  const late = setTimeout(end, 5000); timers.push(late, setTimeout(end, 15000));
  v.onplaying = () => clearTimeout(late); v.onended = v.onerror = end; v.src = 'film/hip.mp4';
  v.play().catch(() => { if (over) return; v.muted = true; v.play().catch(end); });
  return { done, cancel: end };
}

export function entrance({ wake, hush, go, labels }) {
  const name = $('#pname'), team = $('#tname'), warn = $('#namewarn');
  const chosen = read('hip-named') ? window.ArcadeScores.name() : '';
  name.value = chosen; team.value = read('hip-team');
  const openTeam = () => { $('#teamrow').hidden = false; $('#addteam').hidden = true; };
  if (team.value) openTeam();
  const step = n => { for (const i of [0, 1, 2]) $('#step' + i).hidden = i !== n; $('#door').scrollTop = 0; };
  const saved = () => { const d = read('hip-door'); return read('hip-named') && /^[012]$/.test(d) ? +d : null; };
  const home = () => {
    warn.textContent = '';
    if (saved() == null) return step(1);
    name.value = window.ArcadeScores.name(); team.value = read('hip-team'); if (team.value) openTeam();
    $('#backname').textContent = name.value;
    $('#backwho').textContent = `${team.value ? team.value + ' · ' : ''}${labels()[saved()]} door`;
    step(0);
  };
  let busy = false, up = false;
  const buttons = () => document.querySelectorAll('[data-rank], #walkin');
  const walkIn = async rank => {
    if (busy || !up) return; busy = true; for (const b of buttons()) b.disabled = true;
    wake();   // inside the tap, or a phone stays silent
    const film = doorFilm();
    const loading = $('#loading'); loading.textContent = 'Checking your name…'; const slow = setTimeout(() => { loading.hidden = false; }, 400);
    const r = await claimName(name.value, rank);
    clearTimeout(slow); loading.hidden = true;
    const unlock = () => { busy = false; for (const b of buttons()) b.disabled = false; };
    if (!r.ok) { unlock(); film.cancel(); hush(); step(1); if (r.suggestion) name.value = r.suggestion; warn.textContent = r.suggestion ? `${r.why} Tap Next to be ${r.suggestion}, or type another.` : r.why; return; }
    name.value = window.ArcadeScores.setName(r.name); write('hip-door', String(rank));
    await film.done; unlock(); wake();
    go(rank); home();
  };
  const next = () => {
    const n = name.value.replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(), t = team.value.replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const why = !n ? 'Type a name, or tap Surprise me.' : badWord(n) || badWord(t);
    warn.textContent = why; if (why) return;
    name.blur(); team.blur();
    name.value = window.ArcadeScores.setName(n); write('hip-named', '1'); write('hip-door', ''); team.value = t; write('hip-team', t);
    $('#hello').textContent = name.value; step(2);
  };
  $('#addteam').onclick = () => { openTeam(); team.focus(); };
  $('#dicen').onclick = () => { name.value = surprise(); warn.textContent = ''; };
  $('#dicet').onclick = () => { team.value = `${any(T1)} ${any(T2)}`.slice(0, 16); warn.textContent = ''; };
  $('#next').onclick = next;
  $('#signin').onsubmit = e => { e.preventDefault(); next(); };
  for (const el of [name, team]) el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); next(); } };
  $('#rename').onclick = () => step(1);
  $('#walkin').onclick = () => walkIn(saved());
  $('#notme').onclick = () => { write('hip-door', ''); name.value = ''; team.value = ''; warn.textContent = ''; $('#addteam').hidden = false; $('#teamrow').hidden = true; step(1); };
  for (const b of document.querySelectorAll('[data-rank]')) b.onclick = () => walkIn(+b.dataset.rank);
  /* a phone keyboard covers the bottom of the screen: keep the boxes and Next in the part still showing */
  const door = $('#door'), vv = window.visualViewport;
  const fit = () => {
    const typing = !!vv && matchMedia('(pointer: coarse)').matches && (document.activeElement === name || document.activeElement === team);
    door.classList.toggle('typing', typing);
    door.style.height = typing ? vv.height + 'px' : ''; door.style.top = typing ? vv.offsetTop + 'px' : '';
    if (typing) door.scrollTop = door.scrollHeight;
  };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  for (const el of [name, team]) { el.addEventListener('focus', () => setTimeout(fit, 250)); el.addEventListener('blur', () => setTimeout(fit, 250)); }
  home();
  return { home, ready: () => { up = true; for (const b of buttons()) b.disabled = false; } };
}
