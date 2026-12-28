// The booth and the umpire. Lines are dealt like cards so none repeats until its pile is used up.
// Sound can be missing or slow and nothing waits for it: the words still show and the game carries on.
import { VO } from './voice.js';
const pile = {}, box = {}, snd = window.SOUND; let queue = [], now = null, left = 0, ump = [], capFor = 0, playing = null; const NAME = { G: 'Gil', T: 'Tootie' };
const deal = k => { const v = VO[k]; if (!v) return null; if (!pile[k] || !pile[k].length) { const last = box[k]; pile[k] = v.map((_, i) => i).sort(() => Math.random() - .5); if (v.length > 1 && pile[k][0] === last) pile[k].push(pile[k].shift()); } const i = box[k] = pile[k].shift(); return { id: `${k}-${i}`, who: v[i][0], text: v[i][1], secs: v[i][2] }; };
const cap = l => { const e = document.querySelector('#cap'); if (!e) return; e.classList.toggle('on', !!l); if (l) { e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = NAME[l.who]; e.firstChild.className = l.who; e.lastChild.textContent = l.text; } };
export const TALK = {
  log: [],
  // Big moments cut off whatever the booth was saying.
  go(keys, wait = 0) { const L = keys.map(deal).filter(Boolean); if (!L.length) return; if (playing) { playing.stop(); playing = null; } now = null; left = wait; queue = L; if (!wait) TALK.step(0); else cap(null); },
  // Small talk only fills silence.
  maybe(key, chance, wait = 0) { if (now || queue.length || Math.random() > chance) return; TALK.go([key], wait); },
  ump(key, wait = 0) { const l = deal(key); if (l) ump.push({ l, t: wait }); },
  hush() { queue = []; ump = []; now = null; left = 0; if (playing) playing.stop(); playing = null; cap(null); },
  step(dt) { for (const u of ump) if ((u.t -= dt) <= 0) { u.done = 1; TALK.log.push(u.l.id); snd.say(u.l.id, 1.05); } ump = ump.filter(u => !u.done);
    left -= dt; if (left > 0) return; if (now && !queue.length) { now = null; capFor = .7; } else if (queue.length) { now = queue.shift(); left = now.secs + .12; TALK.log.push(now.id); playing = snd.say(now.id, 1, true); cap(now); capFor = 9; } if (!now && capFor > 0 && (capFor -= dt) <= 0) cap(null); },
  load() { for (const k in VO) VO[k].forEach((_, i) => snd.voice(`${k}-${i}`)); }
};
