/* One how-to look for the whole arcade: a few words and a moving hand.
   In a game: one line before the first play, and "?" brings it back. In the room: look, walk, play, on the first visit. */
const $ = s => document.querySelector(s);
export const LINES = {   // six words at most; the gesture is tap, drag, swipe, hold or pull
  baseball: ['Pull back, then let go', 'pull'], skull: ['Tap a card to play', 'tap'], bone: ['Drag to move your hero', 'drag'], keep: ['Tap a choice to act', 'tap'],
  alley: ['Pull down, slide to aim', 'pull'], hockey: ['Drag to hit the puck', 'drag'], pool: ['Pull back to shoot', 'pull'],
  'balloon-parade': ['Tap the color Pip asks', 'tap'], 'beat-lanes': ['Tap lanes on the beat', 'tap'], 'block-cascade': ['Swipe gems to match three', 'swipe'],
  'coast-rush': ['Slide your thumb to steer', 'drag'], 'critter-peek': ['Tap critters, not sleepy bear', 'tap'], 'dojo-duel': ['Hold to block, tap strikes', 'hold'],
  'dome-guard': ['Tap just ahead of meteors', 'tap'], 'echo-band': ['Tap them in the same order', 'tap'], 'fishing-pals': ['Hold in the water to fish', 'hold'],
  'gem-warren': ['Swipe to steer', 'swipe'], 'hoop-hero': ['Swipe up to shoot', 'swipe'], 'jet-slalom': ['Drag to steer past buoys', 'drag'],
  'lightning-reflex': ['Tap when gold bolt strikes', 'tap'], 'marble-mansion': ['Drag to tilt the floor', 'drag'], 'memory-stars': ['Tap two matching cards', 'tap'],
  'mini-putt': ['Drag back, then let go', 'pull'], 'moon-lander': ['Hold to fire thrusters', 'hold'], 'neon-overtake': ['Drag to steer', 'drag'],
  'neon-serpent': ['Swipe to turn', 'swipe'], 'penalty-king': ['Swipe the ball to shoot', 'swipe'], 'prism-breaker': ['Drag to move the bat', 'drag'],
  'puddle-hoppers': ['Tap when a pad lines up', 'tap'], 'rock-breaker': ['Hold to blast, farther to fly', 'hold'], 'rooftop-ronin': ['Tap left or right', 'tap'],
  'silver-comet': ['Hold a side to flip', 'hold'], 'sky-siege': ['Drag to fly', 'drag'], 'snack-catch': ['Slide to catch the fruit', 'drag'], 'tower-stack': ['Tap to drop each floor', 'tap']
};
const HAND = '<svg class="hand" viewBox="0 0 48 56" aria-hidden="true"><path d="M17 5q0-4 4-4t4 4v19l15 4q6 2 5 9l-3 17H19L5 37q1-7 8-5l4 4Z" fill="#fff" stroke="#1b1240" stroke-width="3" stroke-linejoin="round"/></svg>';
const seen = k => { try { return localStorage.getItem('hip-how-' + k) === '1'; } catch (e) { return false; } };
const mark = k => { try { localStorage.setItem('hip-how-' + k, '1'); } catch (e) {} };

/* ---------- in a game ---------- */
let game = null;
function card(id) {
  const [line, move] = LINES[id] || ['Tap to play', 'tap'], el = $('#howto');
  el.innerHTML = `<div class="how"><div class="stage g-${move}">${HAND}</div><p>${line}</p><button type="button">Got it</button></div>`;
  clearTimeout(timer); el.classList.remove('soft'); el.hidden = false; el.onclick = () => { el.hidden = true; mark(id); };
}
/* the line shows once play starts, not over the title screen: a small note that lets touches through and clears itself */
let timer = 0;
function hint(id) {
  const [line, move] = LINES[id] || ['Tap to play', 'tap'], el = $('#howto');
  el.innerHTML = `<div class="how"><div class="stage g-${move}">${HAND}</div><p>${line}</p></div>`;
  el.classList.add('soft'); el.hidden = false; el.onclick = null; mark(id); clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, 3500);
}
LINES['mild-defense'] = ['Tap for the next picture', 'tap'];
export function howGame(id, frame) {
  game = id; $('#howq').hidden = false; $('#howto').hidden = true; if (seen(id)) return;
  frame.addEventListener('load', () => { try { frame.contentDocument.addEventListener('click', e => {
    const t = e.target.closest?.('button')?.textContent || '';
    if (game === id && !seen(id) && /play|start|new game|begin|batter|kick|enter|continue/i.test(t) && !/back|done/i.test(t)) setTimeout(() => { if (game === id) hint(id); }, 400);
  }, true); } catch (e) {} });
}
export function howOff() { game = null; $('#howto').hidden = true; }
$('#howq').onclick = () => game && card(game);

/* ---------- in the room: three small steps, each gone after the first try ---------- */
const STEPS = [['look', 'Drag to look', 'drag'], ['walk', 'Tap the floor to walk', 'tap'], ['play', 'Tap a machine to play', 'tap']];
let step = seen('room') ? STEPS.length : 0;
function coach() {
  const el = $('#coach'), s = STEPS[step]; el.hidden = !s; if (!s) return;
  el.innerHTML = `<div class="stage g-${s[2]}">${HAND}</div><p>${s[1]}</p>`;
}
/* doing a later step also finishes the ones before it: walking means they've found their way about */
export function tried(what) { const i = STEPS.findIndex(s => s[0] === what); if (i < step) return; step = i + 1; if (step === STEPS.length) mark('room'); coach(); }
export function howRoom() { coach(); }
export function howAgain() { step = 0; coach(); }
