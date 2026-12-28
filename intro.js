/* The shared opening, for games that don't play their own inside the arcade: that game's poster (every time), then the
   HiP film, then the game. The film plays in full the first time each game is opened on this phone; after that a tap skips it.
   The film is taken out of memory before the game starts loading. */
const seen = id => { try { return localStorage.getItem('hip-film-' + id) === '1'; } catch (e) { return false; } };
const mark = id => { try { localStorage.setItem('hip-film-' + id, '1'); } catch (e) {} };

export function intro(box, { id, name, art }, done) {
  let video = null, over = false; const timers = [], again = seen(id);
  const clear = () => {
    over = true; timers.forEach(clearTimeout); box.onclick = null;
    if (video) { video.onended = video.onerror = video.onplaying = null; video.pause(); video.removeAttribute('src'); video.load(); video = null; }
    box.innerHTML = ''; box.hidden = true;
  };
  const end = () => { if (over) return; mark(id); clear(); done(); };
  const ad = () => {
    box.innerHTML = '<div class="ad"><img alt=""><h2></h2><button type="button">Tap to start</button></div>';
    box.querySelector('img').src = art; box.querySelector('h2').textContent = name;
    box.querySelector('button').onclick = e => { e.stopPropagation(); play(true); };
  };
  const play = tapped => {
    box.onclick = null; timers.forEach(clearTimeout);
    if (video) { video.onended = video.onerror = video.onplaying = null; video.removeAttribute('src'); video.load(); video = null; }
    box.innerHTML = again ? '<span class="skip">Tap to skip</span>' : '';
    const v = video = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    box.prepend(v); if (again) box.onclick = end;
    const late = setTimeout(end, 5000); timers.push(late, setTimeout(end, 15000));   // a stuck film never holds up the game
    v.onplaying = () => clearTimeout(late); v.onended = v.onerror = end; v.src = 'film/hip.mp4';
    // a phone only gives sound to a film started by a tap: if this one is refused, show the poster and let them tap
    v.play().catch(() => { if (over || video !== v) return; if (!tapped) { timers.forEach(clearTimeout); ad(); } else { v.muted = true; v.play().catch(end); } });
  };
  box.hidden = false;
  ad();
  return clear;
}
