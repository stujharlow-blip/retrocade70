/* The Hall of Fame: games ranked by how much they are played, players by points. 13 and over only; under 13s are
   never in it (nothing about them is ever recorded or sent) and are not shown the names.
   Numbers: window.ArcadeHall() (stats hooks) gives { games:[{id,name,high:{name,score}|null}], players:[{name,total,games}] }. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => Math.max(0, Math.floor(+v) || 0);
const EMPTY = { games: [], players: [] };
export const hall = { data: EMPTY };
export async function refresh(rank) {
  if (!(rank > 0)) return (hall.data = EMPTY);
  let d = null; try { d = await window.ArcadeHall?.(); } catch (e) {}
  return (hall.data = d && Array.isArray(d.games) && Array.isArray(d.players) ? d : EMPTY);
}

export function hallPage(show, imageOf) {
  const { games, players } = hall.data, medal = ['#ffd34d', '#dfe6f5', '#ff9f5a'];
  const step = i => players[i] ? `<li class="p${i + 1}" style="--m:${medal[i]}"><span class="cup">${['\u{1F947}', '\u{1F948}', '\u{1F949}'][i]}</span><b>${esc(players[i].name)}</b><i>${num(players[i].total).toLocaleString('en-US')}</i></li>` : `<li class="p${i + 1}" style="--m:${medal[i]}"><span class="cup">?</span><b>Open</b><i>&nbsp;</i></li>`;
  show(`<div class="fame"><h2>Hall of Fame</h2><h3>Top players</h3><ol class="podium">${[0, 1, 2].map(step).join('')}</ol>` +
    (players.length > 3 ? `<ol class="rest" start="4">${players.slice(3, 10).map((p, i) => `<li><span>${i + 4}. ${esc(p.name)}</span><span>${num(p.total).toLocaleString('en-US')}</span></li>`).join('')}</ol>` : '') +
    `<p class="how-pts">The best score on each game is worth 1,000 points.</p><h3>Most popular games</h3>` +
    (games.length ? `<ol class="pop">${games.slice(0, 10).map((g, i) => `<li><em>${i + 1}</em><img src="${esc(imageOf(g.id))}" alt="" loading="lazy"><div><b>${esc(g.name)}</b><small>${g.high ? `\u2605 ${esc(g.high.name)} ${num(g.high.score).toLocaleString('en-US')}` : 'No high score yet'}</small></div></li>`).join('')}</ol>` : '<p>No games played yet. Be the first on the board.</p>') + '</div>');
}

/* the big lit board over the cross-walk: chasing bulbs, the top three, and the favourite game */
export function paintHall(g, W, H, t) {
  const { games, players } = hall.data;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a0b57'); bg.addColorStop(1, '#0c0524'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const lit = Math.floor(t * 6), bulb = (x, y, n) => { const on = (n + lit) % 3 === 0; g.fillStyle = on ? '#fff6c2' : '#b07a18'; g.beginPath(); g.arc(x, y, on ? 11 : 8, 0, 7); g.fill(); };
  let n = 0; for (let x = 24; x <= W - 24; x += (W - 48) / 22) { bulb(x, 22, n); bulb(W - x, H - 22, n++); } for (let y = 62; y < H - 40; y += (H - 100) / 7) { bulb(W - 24, y, n); bulb(24, H - y, n++); }
  g.textAlign = 'center'; g.font = 'italic 900 92px system-ui, sans-serif'; g.lineWidth = 10; g.strokeStyle = '#ff3fa4'; g.strokeText('HALL OF FAME', W / 2, 128, W - 100); g.fillStyle = '#ffe47a'; g.fillText('HALL OF FAME', W / 2, 128, W - 100);
  g.font = '900 52px system-ui, sans-serif';
  if (players.length) players.slice(0, 3).forEach((p, i) => { g.fillStyle = ['#ffd34d', '#dfe6f5', '#ff9f5a'][i]; g.textAlign = 'left'; g.fillText(`${i + 1}  ${p.name}`, 150, 210 + i * 66, W - 440); g.textAlign = 'right'; g.fillText(num(p.total).toLocaleString('en-US'), W - 150, 210 + i * 66); });
  else { g.fillStyle = '#fff'; g.fillText('WHO WILL BE FIRST?', W / 2, 276, W - 120); }
  g.textAlign = 'center'; g.fillStyle = '#7cf3ff'; g.font = '800 38px system-ui, sans-serif'; g.fillText(games[0] ? `\u2605 MOST PLAYED: ${games[0].name}` : 'TAP TO SEE THE BOARD', W / 2, H - 56, W - 120);
}
