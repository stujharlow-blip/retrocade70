// Act 1 screens. Rules are in act1.js.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], app = $('#app');
const KEY = 'nightkeep-act1'; let S = null, H1 = null, V = null, busy = false, FIT = null;
const purse = () => { try { return JSON.parse(localStorage.getItem('nightkeep-seed')); } catch (e) { return null; } };
// once the deed is bought, the town bank and the keep's safe are the same gold
const share = () => { if (H1?.deed) try { localStorage.setItem('nightkeep-seed', JSON.stringify({ k: H1.k, lvl: H1.lvl, armor: ({ rags: 0, leather: 0, mail: 1 })[H1.gear.armor], gold: H1.bank })); } catch (e) {} };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, hero: H1, set: S.set })); share(); } catch (e) {} };
const forgetKeep = () => { try { localStorage.removeItem('nightkeep-seed'); localStorage.removeItem('nightkeep-keep'); } catch (e) {} };
function openKeep() {
  save(); const music = S.set.music, fx = S.set.fx; S.set.music = S.set.fx = 0; SND.levels();
  const box = document.createElement('div'); box.className = 'keepbox'; const f = document.createElement('iframe'); f.title = 'Your keep'; f.src = 'keep.html#town'; box.append(f); document.body.append(box);
  const back = e => { if (e.source !== f.contentWindow || e.data !== 'town') return; removeEventListener('message', back); const q = purse(); if (q) H1.bank = q.gold; box.remove(); S.set.music = music; S.set.fx = fx; SND.levels(); save(); town('Back in town. Gold you earn below goes to your keep.'); };
  addEventListener('message', back);
}
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
const coin = '<svg class="s" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1.500 3v8h3V8z"/></svg>';
const gold = n => `${coin} ${n}`;
const wait = ms => new Promise(r => setTimeout(r, ms / (S.set.fast ? 1.7 : 1)));
function setH() { app.style.setProperty('--h', Math.round(window.visualViewport?.height || innerHeight) + 'px'); }
function over() {
  const A = app.getBoundingClientRect(), lim = A.bottom - parseFloat(getComputedStyle(app).paddingBottom) + 1, ov = $('.sheet.ov'), root = ov || app;
  if (ov && ov.scrollHeight > ov.clientHeight + 1) return true;
  for (const e of $$('.sheet,.res,.foot,.panel,.top,.strip,.title,.tale,.rows,.hd,.who,.intent', root)) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().bottom > lim) return true;
  for (const e of $$('.btn,.row,.tabs button,.who button', root)) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) return true;
  if (ov) return false; const st = $('.stage'), k = $('.town'); return !!(st && st.clientHeight < A.height * .36 || k && k.clientHeight < A.height * .24);
}
function fit() { let t = 1; app.style.setProperty('--t', 1); while (over() && t > .56) { t -= .04; app.style.setProperty('--t', t.toFixed(2)); } FX.size(); }
function bind(root, keys) { for (const b of $$('[data-a]', root)) b.onclick = () => { SND.start(); if (busy) return; const [a, ...r] = b.dataset.a.split(':'); if (b.classList.contains('off')) { SND.play('block', .3); return; } SND.play('tap', .6); keys[a]?.(...r); }; }
function draw(html, keys = {}) { V = null; app.innerHTML = html; bind(app, keys); fit(); }
const btn = (a, b, i = '', cls = '') => `<button class="btn ${cls}" data-a="${a}"><b>${b}</b>${i ? `<i>${i}</i>` : ''}</button>`;
const heroArt = h => WHO[h.k].art + ({ rags: 1, leather: 2, mail: 3 })[h.gear.armor];

// ---------- start ----------
function title() {
  const old = load(); S = { set: old?.set || { music: 1, fx: 1, fast: 0 } }; H1 = old?.hero || null; const q = H1?.deed && purse(); if (q) H1.bank = q.gold;
  draw(`<div class="title"><div><h1>Nightkeep</h1></div><div><p>No castle. No gold. A rusty blade or hammer.<br>Go down, get out alive, and earn a keep.</p><div class="line">${btn('go', H1 ? 'Continue, day ' + H1.days : 'Begin', '', 'go')}</div></div></div>`, { go() { SND.music('map'); H1 ? (H1.run ? trip() : town()) : choose(); } });
}
function choose() {
  draw(`<div class="sheet"><div class="hd"><div><h2>Who are you?</h2></div></div><div class="who">${Object.entries(WHO).map(([k, W]) => `<button data-a="who:${k}"><div class="pic"><img src="img/${W.art}1.webp" alt=""></div><span class="nm">${W.n} the ${W.role}</span><p class="tx">${W.trick}: ${W.tt[0].toLowerCase() + W.tt.slice(1)}.</p><p class="tx dim">${k === 'maren' ? 'Tougher. Smashes chests.' : 'Quicker. Picks chests.'}</p></button>`).join('')}</div></div>`, { who(k) { H1 = newHero(k); save(); town('You stand at the mouth of the Undercroft with nothing but rusty steel.'); } });
}
// ---------- town ----------
const topBar = () => `<div class="top"><b>Day ${H1.days}</b><div class="r"><span>Health ${H1.hp}/${maxHp(H1)}</span><span class="fire">${gold(H1.bank)}</span><button class="ico" data-a="menu" aria-label="Menu">${'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 5h18v3H3zm0 5.500h18v3H3zM3 16h18v3H3z"/></svg>'}</button></div></div>`;
function town(msg) {
  if (window.ArcadeScores && H1.bank > (ArcadeScores.high('keep')?.score || 0)) ArcadeScores.add('keep', H1.bank);
  const h = H1; save(); SND.music('map');
  draw(`${topBar()}<div class="town"></div><div class="foot"><p>${msg || `${WHO[h.k].n}, level ${h.lvl}. The Undercroft waits.`}</p>${h.deed ? `<div class="line">${btn('keep', 'Your keep', 'Build it, guard it, rob rivals', 'go')}</div>` : `<div class="goal"><p><b>Deed to the old keep: <span class="fire">${gold(Math.min(h.bank, DEED))} of ${DEED}</span></b></p><div class="xp"><i style="width:${Math.min(100, h.bank / DEED * 100)}%"></i></div></div>${h.bank >= DEED ? `<div class="line">${btn('deed', 'Buy the deed', 'Your own keep', 'go')}</div>` : ''}`}<div class="line">${btn('down', 'Go down', h.best > 3 ? 'Choose your stair' : 'Into the Undercroft', 'go')}</div><div class="grid2">${btn('shop', 'Smith', 'Weapons and gear')}${btn('inn', 'Rest', 'Heal up')}</div></div>`,
    { menu, down, keep: openKeep, shop: () => shop('weapon'), inn, deed() { buyDeed(h); save(); deed(); } });
}
function down() {
  const s = starts(H1); if (s.length < 2) return go(1);
  overlayS('Which stair?', s.map(n => `<button class="row" data-a="st:${n}"><div><span class="nm">Depth ${n}</span><p class="tx">${n === 1 ? 'Safe to start. Small pickings.' : 'Deeper, richer, and much worse.'}</p></div></button>`).join(''), { st: n => go(+n) });
}
function go(n) { descend(H1, n); save(); SND.music(n >= 6 ? 'boss' : 'battle'); trip(); }
function inn() {
  const h = H1, c = BED(h); overlayS('Rest', `<button class="row ${h.bank < c ? 'off' : ''}" data-a="bed"><div><span class="nm">A bed at the inn</span><p class="tx">All your health back.</p></div><span class="pr">${gold(c)}</span></button><button class="row" data-a="straw"><div><span class="nm">Sleep in a doorway</span><p class="tx">Back to a little over half. Costs a day.</p></div><span class="pr">Free</span></button>${h.scars ? `<button class="row ${h.bank < HEALER ? 'off' : ''}" data-a="scar"><div><span class="nm">The healer</span><p class="tx">Mend one death scar (+2 health). You have ${h.scars}.</p></div><span class="pr">${gold(HEALER)}</span></button>` : ''}`,
    { bed() { rest(h, true); SND.play('heal'); town('You sleep well.'); }, straw() { rest(h, false); town('A cold night. You feel a bit better.'); }, scar() { unscar(h); SND.play('heal'); town('The scar closes.'); } });
}
function shop(tab) {
  const h = H1, tabs = [['weapon', 'Arms'], ['armor', 'Armor'], ['charm', 'Charms'], ['tool', 'Tools'], ['use', 'Flasks']];
  const rows = tab === 'use' ? Object.entries(USE).map(([k, u]) => `<button class="row ${h.bank < u.cost || h[k] >= 3 ? 'off' : ''}" data-a="buy:${k}"><div><span class="nm">${u.n} <span class="dim">(you have ${h[k]})</span></span><p class="tx">${u.t}</p></div><span class="pr">${gold(u.cost)}</span></button>`).join('')
    : Object.entries(GEAR).filter(([, g]) => g.slot === tab).map(([k, g]) => { const on = h.gear[g.slot] === k, own = h.own.includes(k); return `<button class="row ${on ? 'on' : !own && h.bank < g.cost ? 'off' : ''}" data-a="buy:${k}"><div><span class="nm">${g.n}</span><p class="tx">${g.t}</p></div><span class="pr">${on ? 'On' : own ? 'Wear' : gold(g.cost)}</span></button>`; }).join('');
  draw(`<div class="sheet"><div class="hd"><div><h2>The smith</h2></div><span class="fire" style="font-size:calc(18px*var(--t));font-weight:700">${gold(h.bank)}</span><button class="ico" data-a="x" aria-label="Back">✕</button></div><div class="tabs">${tabs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-a="tab:${k}">${n}</button>`).join('')}</div><div class="rows">${rows}</div></div>`, { x: () => town(), tab: shop, buy(k) { if (buy(h, k)) { SND.play('coin'); save(); } shop(tab); } });
}
function overlayS(head, rows, keys) {
  $('.sheet.ov')?.remove(); const e = document.createElement('div'); e.className = 'sheet ov'; e.style.cssText = 'position:absolute;inset:0;z-index:20;padding-top:calc(10px + env(safe-area-inset-top));padding-bottom:calc(10px + env(safe-area-inset-bottom))';
  e.innerHTML = `<div class="hd"><div><h2>${head}</h2></div><button class="ico" data-a="close" aria-label="Back">✕</button></div><div class="rows">${rows}</div>`; app.append(e); bind(e, { close() { e.remove(); fit(); }, ...keys }); fit(); return e;
}
function menu() {
  overlayS('Menu', `<button class="row" data-a="how"><div><span class="nm">How to fight</span></div></button>${['music', 'fx', 'fast'].map(k => `<button class="row" data-a="set:${k}"><div><span class="nm">${{ music: 'Music', fx: 'Sounds', fast: 'Fast play' }[k]}: ${S.set[k] ? 'on' : 'off'}</span></div></button>`).join('')}<button class="row" data-a="new"><div><span class="nm">Start a new life</span></div></button>`,
    { how, set(k) { S.set[k] = S.set[k] ? 0 : 1; SND.levels(); save(); menu(); }, new() { overlayS('Start over?', '<button class="row" data-a="yes"><div><span class="nm">Yes, lose everything</span></div></button>', { yes() { H1 = null; forgetKeep(); save(); choose(); } }); } });
}
function how() { overlayS('How to fight', `<p>Each foe shows what it will do next. Answer it.</p><p><b>Strike</b> hits, then it acts.</p><p><b>Great blow coming:</b> Guard stops it and leaves it open.</p><p><b>Guard up:</b> Strike bounces off. Use your trick, or a war axe.</p><p><b>Curse:</b> Guard is useless. Hit it to break the curse, or use your trick.</p><p><b>Down below</b>, gold and loot are yours only if you walk home. Die and they are gone.</p>`, {}); }

// ---------- a trip ----------
const INTENT = { s: ['It moves to strike.', ''], h: ['It winds up a great blow!', 'Very heavy'], b: ['It raises its guard.', 'Hitting it now is risky'], c: ['It begins a curse.', 'No block will stop it'], '?': ['You cannot read it.', 'It may be anything'] };
const BG = d => `img/${WHERE[d]}.webp`;
function trip() {
  const h = H1, R = h.run; draw(`<div class="strip"><b>Depth ${R.depth}</b><span class="fire cg"></span><span class="bc dim"></span><button class="ico" data-a="menu" aria-label="Menu" style="margin-left:auto;width:44px;height:44px">☰</button></div><div class="stage"><div class="bg"></div><div class="lit"></div><canvas></canvas></div><div class="tale"></div><div class="panel"></div>`, { menu });
  V = { st: $('.stage'), tale: $('.tale'), panel: $('.panel') }; $('.bg').style.backgroundImage = `url(${BG(R.depth)})`; $('.bg').style.backgroundSize = 'cover'; FX.use($('canvas')); fit(); scene();
}
const W = () => V.st.clientWidth, Hh = () => V.st.clientHeight, base = () => Math.min(Hh() * .74, W() * .82);
const SIZE = { hound: .6, golem: 1.2, brute: 1.06, captain: 1.12, corvin: .9, pale: 1.04, hexer: .98 };
function actor(side, art, key) {
  V[side]?.el.remove(); V[side] = null; if (!art) return; const e = document.createElement('div'), h = base() * (SIZE[key] || 1), me = side === 'l';
  e.className = 'act'; e.style.height = h + 'px'; e.innerHTML = `<div class="in"><img src="img/${art}.webp" alt=""></div>`; V.st.append(e);
  const w = h * (AR[art] || .6), x = W() * (me ? .25 : .73) - w / 2; e.style.left = x + 'px'; V[side] = { el: e, w, h, x, art, im: $('img', e) }; new Image().src = `img/${art}a.webp`;
}
function bar(side, name, hp, max) { $('.hp.' + side)?.remove(); const e = document.createElement('div'); e.className = 'hp ' + side; e.innerHTML = `${name} ${hp}<u><i style="width:${hp / max * 100}%"></i></u>`; V.st.append(e); }
function hud() { const h = H1; $('.cg').innerHTML = gold(carried(h)) + ' carried'; $('.bc').textContent = `Sack ${h.bag.length}/${bagMax(h)}`; }
const tale = x => { V.tale.textContent = x; if (V.tale.scrollHeight > V.tale.clientHeight + 1) fit(); };
const anim = (e, k, o) => e.animate(k, { fill: 'both', easing: 'ease-out', ...o, duration: o.duration / (S.set.fast ? 1.7 : 1) }).finished.catch(() => {});
function pop(x, y, t, c = '#fff', s = 30) { if (!V) return; const e = document.createElement('div'); e.className = 'fl'; e.textContent = t; e.style.cssText = `left:${x}px;top:${y}px;color:${c};font-size:${s}px`; V.st.append(e); const w = e.offsetWidth / 2 + 4; e.style.left = clamp(x, w, W() - w) + 'px'; anim(e, [{ opacity: 0, transform: 'translate(-50%,10px)' }, { opacity: 1, transform: 'translate(-50%,-6px)', offset: .2 }, { opacity: 1, offset: .7 }, { opacity: 0, transform: 'translate(-50%,-34px)' }], { duration: 1000 }).then(() => e.remove()); }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function thing(name, frac) { $('.thing')?.remove(); if (!name) return; const e = document.createElement('div'); e.className = 'thing'; e.style.cssText = `height:${Hh() * frac}px;right:${W() * .08}px`; e.innerHTML = `<img src="img/${name}.webp" alt="" style="height:100%;display:block">`; V.st.append(e); }
// draw the room as it stands, with its buttons
function scene() {
  const h = H1, R = h.run, r = R.room, me = WHO[h.k]; hud(); actor('l', heroArt(h), h.k); bar('l', me.n, h.hp, maxHp(h)); actor('r'); $('.hp.r')?.remove(); thing();
  if (r.t === 'fight') { const F = r.foe; actor('r', F.art, F.k); bar('r', F.n, F.hp, F.max); tale(`${F.k === 'pale' ? '' : /^[AEIOU]/.test(F.n) ? 'An ' : 'A '}${F.n}${F.hp === F.max ? ' blocks the way.' : ' is still standing.'}`); return fightPanel(); }
  if (r.t === 'chest') { thing('safe', .55); tale('A locked chest, with a needle somewhere in the lock.'); return panel(`<div class="line">${btn('act:pick', 'Pick it', `Roll ${need(h, 'guile')}+`)}${btn('act:smash', 'Smash it', `Roll ${need(h, 'might')}+, spoils some`)}</div><div class="line">${btn('act:leave', 'Leave it')}</div>`); }
  if (r.t === 'coins') { tale('Coins glitter in the dust.'); return panel(`<div class="line">${btn('act:take', 'Take them', r.g + ' gold', 'go')}</div>`); }
  if (r.t === 'spring') { tale('Clear water runs from the wall.'); return panel(`<div class="line">${btn('act:drink', 'Drink', 'Up to 12 health', 'go')}${btn('act:leave', 'Pass by')}</div>`); }
  if (r.t === 'clear' || r.t === 'fled') { tale(r.t === 'fled' ? 'You got away. Your heart is pounding.' : R.depth === DEEP ? 'Nothing lies deeper than this.' : 'The room is quiet. Go on, or take it home?'); return panel(`${R.depth < DEEP ? `<div class="line">${btn('deeper', 'Go deeper', `To depth ${R.depth + 1}. Richer and meaner`)}</div>` : ''}<div class="line">${btn('home', 'Go home', `Bank ${carried(h)} gold, safely`)}</div>`); }
}
function panel(html) { V.panel.innerHTML = html; bind(V.panel, { act: roomAct, deeper() { deeper(H1); save(); trip(); }, home() { const o = goHome(H1); SND.play('coin'); save(); town(`You climb out with ${o.got} gold${o.items ? `, having sold ${o.items} finds` : ''}.`); }, f: fight, more }); fit(); }
function fightPanel() {
  const h = H1, R = h.run, i = shown(h), I = INTENT[i], nx = has(h, 'lantern') ? shown(h, 1) : null, me = WHO[h.k];
  panel(`<div class="intent ${i}">${I[0]}${nx ? `<small>Then: ${INTENT[nx][0].replace(/^It |!|\.$/g, '')}</small>` : I[1] ? `<small>${I[1]}</small>` : ''}</div><div class="grid2">${btn('f:strike', 'Strike', { s: 'Trade blows', h: 'Hit, then take it', b: has(h, 'axe') ? 'Through its guard' : 'Likely glances off', c: 'Break the curse', '?': 'Hit and hope' }[i])}${btn('f:guard', 'Guard', { s: has(h, 'rapier') ? 'Block, stab back' : 'Block most of it', h: 'Stop it cold', b: 'Wait it out', c: 'No use', '?': 'Play safe' }[i])}${btn('f:trick', me.trick, `${R.tricks} left`, R.tricks ? '' : 'off')}${btn('more', 'Sack', 'Drink or run')}</div>`);
}
function more() {
  const h = H1; overlayS('In your sack', `<button class="row ${h.draught ? '' : 'off'}" data-a="u:drink"><div><span class="nm">Drink a draught (${h.draught})</span><p class="tx">14 health. It still gets its move.</p></div></button><button class="row ${h.smoke ? '' : 'off'}" data-a="u:smoke"><div><span class="nm">Smoke bomb (${h.smoke})</span><p class="tx">Get out untouched.</p></div></button><button class="row" data-a="u:flee"><div><span class="nm">Run for it</span><p class="tx">It gets one blow at your back${has(h, 'mail') ? ', and mail gets you a second' : ''}.</p></div></button>${h.bag.map(t => `<div class="row"><div><span class="nm">${t[0]}</span><p class="tx">Sells for ${t[1]} at home.</p></div></div>`).join('')}`, { u(a) { $('.sheet.ov').remove(); fight(a); } });
}
async function play(E) {
  for (let i = 0; i < E.length && V; i++) {
    const e = E[i], h = H1;
    if (e.t === 'say') { tale(e.x); await wait(650); }
    else if (e.t === 'swing') { const who = e.who === 'me' ? 'l' : 'r', A = V[who], dir = who === 'l' ? 1 : -1; if (!A) continue; const B = V[who === 'l' ? 'r' : 'l'], gap = B ? Math.max(0, (B.x + B.w / 2 - A.x - A.w / 2) * dir - (A.w * .34 + B.w * .24)) : 60;
      A.el.style.zIndex = 4; A.im.src = `img/${A.art}a.webp`; const k = A.art + 'a', hh = A.h * (HA[k] || 1); A.el.style.height = hh + 'px'; A.el.style.left = A.x - (hh * (AR[k] || 1) - A.w) / 2 + 'px'; SND.play('swing', .6);
      await anim(A.el, [{ transform: 'none' }, { transform: `translateX(${dir * gap}px)` }], { duration: e.big ? 260 : 170 }); A.back = async () => { A.im.src = `img/${A.art}.webp`; A.el.style.height = A.h + 'px'; A.el.style.left = A.x + 'px'; await anim(A.el, [{ transform: `translateX(${dir * gap * .7}px)` }, { transform: 'none' }], { duration: 180 }); A.el.style.zIndex = 3; }; if (!['hit', 'miss'].includes(E[i + 1]?.t)) await A.back(); }
    else if (e.t === 'hit' || e.t === 'miss') { const s = e.on === 'me' ? 'l' : 'r', B = V[s], A = V[s === 'l' ? 'r' : 'l']; if (!B) continue; const x = B.x + B.w / 2, y = Hh() * .95 - B.h * .6, dir = s === 'r' ? 1 : -1;
      if (e.t === 'miss') { SND.play('miss', .6); pop(x, y, 'Miss', '#c9d2dc', 24); }
      else { FX.burst(x, y, 'blood', 16, 1, dir); FX.burst(x, y, 'spark', 9, 1.1, dir); SND.play('hit', .8); pop(x, y - 30, '-' + e.n, s === 'l' ? '#ff9c87' : '#ffd48a', 34); const F = h.run?.room?.foe; s === 'l' ? bar('l', WHO[h.k].n, e.hp, maxHp(h)) : F && bar('r', F.n, e.hp, F.max); await anim(B.el, [{ transform: 'none', filter: 'brightness(1.9)' }, { transform: `translateX(${dir * 16}px) rotate(${dir * 3}deg)`, offset: .3 }, { transform: 'none', filter: 'none' }], { duration: 260 }); }
      await wait(120); if (A?.back) { await A.back(); A.back = null; } }
    else if (e.t === 'block') { SND.play('block', .9); FX.burst(W() * .4, Hh() * .55, 'spark', 26, 1.2, 1); pop(W() * .3, Hh() * .3, 'Blocked!', '#cfe3f5'); await wait(350); }
    else if (e.t === 'curse') { SND.play('hex', .8); FX.burst(W() * .25, Hh() * .55, 'magic', 34, 1); await wait(350); }
    else if (e.t === 'heal') { SND.play('heal', .7); pop(W() * .25, Hh() * .35, '+' + e.n, '#a8e6a1'); bar('l', WHO[h.k].n, e.hp, maxHp(h)); await wait(450); }
    else if (e.t === 'roll') { SND.play('dice', .7); tale(`You roll ${e.nat}. You needed ${e.need}.`); pop(W() / 2, Hh() * .35, e.nat, e.ok ? '#ffd48a' : '#ff9c87', 54); await wait(800); }
    else if (e.t === 'win') { SND.play('coin', .8); pop(W() * .7, Hh() * .45, '+' + e.g + ' gold', '#ffd76a', 26); FX.burst(W() * .72, Hh() * .7, 'gold', 24, .9); if (V.r) await anim(V.r.el, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 420 }); await wait(250); }
    else if (e.t === 'loot') { tale(`You find a ${e.item.toLowerCase()}, worth ${e.v}.`); SND.play('card', .7); await wait(900); }
    else if (e.t === 'full') { tale(`Your sack is full. You leave a ${e.item.toLowerCase()} behind.`); await wait(1100); }
    else if (e.t === 'level') { SND.play('level', .8); pop(W() / 2, Hh() * .25, `Level ${e.n}!`, '#ffd48a', 38); await wait(800); }
    else if (e.t === 'gone') await anim(V.l.el, [{ opacity: 1 }, { opacity: 0, transform: 'translateX(-80px)' }], { duration: 350 });
  }
}
async function run(E) {
  busy = true; save(); $$('.panel .btn').forEach(b => b.classList.add('off')); await play(E); busy = false; if (!V) return;
  const lost = E.find(e => e.t === 'lost'); if (lost) return fallen(lost.n); hud(); if (H1.run) scene();
}
const fight = a => { const E = round(H1, a); if (!E.length) return; if (a === 'drink' || a === 'trick') SND.play('tap'); run(E); };
const roomAct = a => run(act(H1, a));
function fallen(n) {
  SND.play('lose', .8); SND.music('map'); draw(`<div class="res" style="--b:url(img/crypt.webp)"><h1>You fall</h1><p>A ratcatcher drags you up to the street. ${n ? `The ${n} gold you carried is gone. ` : ''}You wake with a new scar and half your health.</p><div class="line" style="flex:none">${btn('n', 'Get up', '', 'go')}</div></div>`, { n: () => town('Gear and banked gold are safe. Think about what killed you.') });
}
function deed() {
  SND.play('win', .8); draw(`<div class="res" style="--b:url(img/title.webp);--z:115% auto"><h1>The keep is yours</h1><p>From rusty steel to your own door, in ${H1.deed} day${H1.deed === 1 ? '' : 's'} and ${H1.deaths} death${H1.deaths === 1 ? '' : 's'}.</p><p>It is bare: a gate, a vault and a strongbox. ${WHO[H1.k === 'maren' ? 'corvin' : 'maren'].n} joins you to help hold it. Your gold lives there now, and thieves know it.</p><div class="line" style="flex:none">${btn('n', 'Open your keep', '', 'go')}</div></div>`, { n: () => { town(); openKeep(); } });
}
let lastW; const resize = () => { setH(); if (innerWidth !== lastW) { lastW = innerWidth; if (V && H1?.run && !busy) return trip(); } fit(); };
setH(); lastW = innerWidth; addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize); title(); document.fonts?.ready.then(fit);
