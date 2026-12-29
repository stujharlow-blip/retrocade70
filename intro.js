/* The launch screen for the games whose own opening has no poster or high score: Skullgate, Bonehall and Nightkeep.
   The painting fills the phone, with the name and high score over it. Every other game has its own launch screen,
   so for those this starts the game at once. The HiP film is not here: it plays once, at the door (entrance.js).
   intro(box, { id, name, art, high }, done) returns a cancel function. high is { name, score } or null. */
const POSTERS = ['skull', 'bone', 'keep'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CSS = `#film .launch{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;text-align:center;max-width:480px;margin:0 auto;overflow:auto;background:#05030c;color:#fff}
#film .launch .art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%}
#film .launch header,#film .launch footer{position:relative;flex:none;width:100%;box-sizing:border-box}
#film .launch header{padding:56px 12px 34px;background:linear-gradient(#05030fe6 45%,transparent)}
#film .launch h2{font:italic 900 clamp(2rem,11vw,3rem)/1.04 system-ui,sans-serif;text-transform:uppercase;margin:0 0 8px;text-shadow:0 0 16px #ffd34d,3px 3px 0 #12061f,-2px -2px 0 #12061f}
#film .launch p{display:inline-block;max-width:100%;box-sizing:border-box;margin:0;background:#0b0620e6;border:2px solid #ffd34d;border-radius:999px;padding:4px 14px;font:800 1rem/1.4 system-ui,sans-serif;color:#ffd34d}
#film .launch p b{color:#fff}
#film .launch footer{padding:44px 20px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(transparent,#05030feb 50%)}
#film .launch button{width:100%;max-width:340px;min-height:58px;border:0;border-radius:14px;background:#ffd34d;color:#2a1600;font:900 1.3rem system-ui,sans-serif}`;
export function intro(box, { id, name, art, high }, done) {
  const clear = () => { box.innerHTML = ''; box.hidden = true; };
  if (!POSTERS.includes(id)) { clear(); done(); return clear; }
  box.innerHTML = `<style>${CSS}</style><div class="launch"><img class="art" alt=""><header><h2></h2><p>${high ? `★ High score <b>${esc(high.name)} ${Math.floor(+high.score) || 0}</b>` : '★ No high score yet'}</p></header><footer><button type="button">Tap to start</button></footer></div>`;
  box.querySelector('.art').src = art; box.querySelector('h2').textContent = name;
  box.querySelector('button').onclick = e => { e.stopPropagation(); clear(); done(); };
  box.hidden = false;
  return clear;
}
