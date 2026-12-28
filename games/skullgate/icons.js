// Small glossy icons and the d20, as SVG. Characters and cards are pictures in img/.
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['gR','#ff8b7a','#d3192f'],['gB','#a8e4ff','#2374c9'],['gG','#ffe98f','#e08a12'],['gO','#ffd257','#ee4a12'],['gS','#ffffff','#9fb2c8'],['gP','#e6b3ff','#8636cf'],['gN','#b8f58a','#3e9d2b'],['gI','#fffaf0','#d9c7a8']].map(([i,a,b])=>`<linearGradient id="${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`;
const G_=(g,d,x='')=>`<path d="${d}" fill="url(#${g})"/>${x}`, W_=(d,w=4,o=.55)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const ICO={
 heart:G_('gR','M32 57 C6 40 3 26 8 16 C14 6 27 8 32 18 C37 8 50 6 56 16 C61 26 58 40 32 57Z',W_('M15 23 Q16 16 22 15')),
 shield:G_('gB','M32 4 L55 12 C57 38 47 53 32 61 C17 53 7 38 9 12Z',`<path d="M32 11 V53 C21 46 15 35 15 17Z" fill="#fff" opacity=".28"/>`),
 sword:G_('gS','M52 4 L60 12 L30 42 L22 34Z',`<path d="M13 32 L32 51 L27 56 L8 37Z" fill="url(#gG)"/><path d="M15 43 L21 49 L10 60 L4 54Z" fill="#a55b2a"/>`),
 flame:G_('gO','M35 3 C38 17 53 24 53 41 C53 54 43 61 32 61 C20 61 11 53 11 41 C11 31 18 27 20 18 C25 21 27 26 27 30 C33 24 35 14 35 3Z',`<path d="M33 33 C35 40 43 43 42 50 C41 56 37 58 32 58 C26 58 22 54 22 49 C22 43 30 42 33 33Z" fill="#fff2a8"/>`),
 die:`<path d="M32 3 L58 18 V46 L32 61 L6 46 V18Z" fill="url(#gI)"/><path d="M32 16 L48 43 H16Z" fill="#fff"/><path d="M32 3 V16 M6 18 L32 16 L58 18 M6 46 L16 43 M58 46 L48 43 M32 61 L16 43 M32 61 L48 43 M32 16 L48 43 H16Z" fill="none" stroke="#a48b62" stroke-width="2.500" stroke-linejoin="round"/>`,
 coin:`<circle cx="32" cy="32" r="27" fill="url(#gG)"/><circle cx="32" cy="32" r="19" fill="none" stroke="#b56a08" stroke-width="3" opacity=".7"/><path d="M32 21 L36 29 L45 30 L38 36 L40 45 L32 40 L24 45 L26 36 L19 30 L28 29Z" fill="#fff3b5"/>`,
 bolt:G_('gG','M37 2 L10 36 H28 L23 62 L54 25 H35Z'),
 star:G_('gG','M32 3 L41 22 L61 25 L46 39 L50 60 L32 50 L14 60 L18 39 L3 25 L23 22Z'),
 up:G_('gN','M32 4 L58 32 H42 V58 H22 V32 H6Z'),
 hex:G_('gP','M32 4 C50 4 60 18 60 32 C60 48 48 60 32 60 C18 60 9 50 9 38 C9 26 19 18 30 18 C41 18 48 26 48 35 C48 44 41 49 34 49 C27 49 22 44 22 38 C22 33 26 29 31 29 C35 29 38 32 38 36 L31 36 C28 36 29 42 34 42 C38 42 41 39 41 35 C41 29 36 25 30 25 C22 25 16 31 16 38 C16 47 23 53 32 53 C44 53 53 44 53 32 C53 21 45 11 32 11Z'),
 crack:G_('gS','M32 4 L55 12 C57 38 47 53 32 61 C17 53 7 38 9 12Z','<path d="M37 5 L25 25 L39 33 L26 43 L32 61" fill="none" stroke="#5a1320" stroke-width="5"/>'),
 down:G_('gP','M32 60 L58 32 H42 V6 H22 V32 H6Z'),
 skull:G_('gI','M32 4 C50 4 58 16 58 30 C58 39 53 44 47 47 L46 58 H18 L17 47 C11 44 6 39 6 30 C6 16 14 4 32 4Z','<path d="M15 30 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M33 30 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M32 38 l-4 7 h8Z" fill="#3a1420"/>'),
 eye:G_('gR','M3 32 Q32 2 61 32 Q32 62 3 32Z','<circle cx="32" cy="32" r="13" fill="#fff"/><circle cx="32" cy="32" r="7" fill="#3a0a14"/>'),
 fist:G_('gO','M12 24 Q12 12 24 12 H46 Q58 14 56 32 Q54 55 34 55 Q12 55 12 36Z','<path d="M24 14 v16 M35 14 v16 M46 14 v16 M13 35 Q28 29 36 37 Q31 45 20 43" fill="none" stroke="#8a2408" stroke-width="3.500" stroke-linecap="round"/>'),
 snow:'<g stroke="#8fe0ff" stroke-width="6" stroke-linecap="round" fill="none"><path d="M32 5V59 M9 18L55 46 M9 46L55 18 M23 9L32 17L41 9 M23 55L32 47L41 55"/></g>',
 boot:G_('gO','M20 5 H42 V36 C52 38 60 44 60 54 V59 H12 V48 C18 40 20 24 20 5Z'),
 menu:'<path d="M12 18 H52 M12 32 H52 M12 46 H52" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
};
const icon=(k,c='ic')=>`<svg class="${c}" viewBox="0 0 64 64" aria-hidden="true">${ICO[k]||''}</svg>`;
