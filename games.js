/* The Games button's picture list. Only games this door may play are passed in. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const GROUPS = [
  ['HiP originals', ['baseball', 'skull', 'bone', 'keep', 'alley', 'drive']],
  ['Racing', ['coast-rush', 'neon-overtake', 'jet-slalom']],
  ['Sports', ['hoop-hero', 'penalty-king', 'mini-putt']],
  ['Tables', ['hockey', 'pool', 'silver-comet']],
  ['Puzzle', ['block-cascade', 'gem-warren', 'marble-mansion', 'memory-stars']],
  ['Kids', ['balloon-parade', 'critter-peek', 'echo-band', 'fishing-pals', 'puddle-hoppers', 'snack-catch']],
  ['Action', []]   // everything not named above
];
export function gameList(items, show, { play, walk }) {
  const named = new Set(GROUPS.flatMap(g => g[1])), by = new Map(items.map(i => [i.id, i]));
  const html = GROUPS.map(([title, ids]) => {
    const list = ids.length ? ids.map(id => by.get(id)).filter(Boolean) : items.filter(i => !named.has(i.id));
    return list.length ? `<h3>${title}</h3>` + list.map(i => `<div class="game" data-id="${esc(i.id)}"><img src="${esc(i.img)}" alt="" loading="lazy"><div><b>${esc(i.name)}</b>${i.many ? `<p class="many">👥 ${esc(i.many)}</p>` : ''}<p>${esc(i.desc)}</p>${i.top ? `<p class="hi">★ High score: ${esc(i.top.name)} ${Math.floor(+i.top.score) || 0}</p>` : ''}<div class="two"><button type="button" data-play>${i.id === 'drive' ? 'Watch' : 'Play now'}</button><button type="button" class="alt" data-walk>Walk me there</button></div></div></div>`).join('') : '';
  }).join('');
  show(`<h2>Games</h2>${html}`);
  for (const row of document.querySelectorAll('#card .game')) { const i = by.get(row.dataset.id); row.querySelector('[data-play]').onclick = () => play(i.t); row.querySelector('[data-walk]').onclick = () => walk(i.t); }
}
