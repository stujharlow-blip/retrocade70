/* builds the room. Everything that does not move is merged by material, so the whole floor costs a few dozen draw calls. */
import * as T from './lib/three.module.min.js';
import { BATTLE } from './config.js';
import { airHockeyTable, poolTable } from './tables.js';
import { ROOM, GAMES, MACHINES, LANES, TABLES, COUNTER, PRIZES, KIDS, GROWN, OFFICE, SIGNS, HANGING, LANE, FAME } from './layout.js';
const W = ROOM.w / 2, D = ROOM.d / 2, H = ROOM.h;
export async function buildWorld(renderer) {
  const scene = new T.Scene(); scene.background = new T.Color('#0b0618'); scene.fog = new T.Fog('#160b2c', 16, 46);
  const loader = new T.TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tune = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const tex = async n => tune(await loader.loadAsync('img/' + n + '.webp'));
  const small = matchMedia('(pointer: coarse)').matches ? .75 : 1;   // phones have little picture memory
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w * small; c.height = h * small; const cx = c.getContext('2d'); cx.scale(small, small); draw(cx, w, h); const t = tune(new T.CanvasTexture(c)); if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
  /* ---------- merge buckets ---------- */
  const buckets = new Map(), mats = new Map();
  const mat = (key, make) => mats.get(key) || (mats.set(key, make()), mats.get(key));
  const flat = c => mat('f' + c, () => new T.MeshLambertMaterial({ color: c }));
  const glow = c => mat('g' + c, () => new T.MeshBasicMaterial({ color: c }));
  const put = (m, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent) => {
    const M = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1));
    if (parent) M.premultiply(parent);
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M);
    (buckets.get(m) || (buckets.set(m, []), buckets.get(m))).push(g);
  };
  const box = (m, w, h, d, x, y, z, ry = 0, parent, rx = 0) => put(m, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, 0, parent);
  const plane = (m, w, h, x, y, z, ry = 0, parent, rx = 0) => put(m, new T.PlaneGeometry(w, h), x, y, z, rx, ry, 0, parent);
  const flush = () => { for (const [m, list] of buckets) { const g = new T.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(list.reduce((n, l) => n + l.attributes.position.count * size, 0)); let o = 0; for (const l of list) { if (l.attributes[name]) a.set(l.attributes[name].array, o); o += l.attributes.position.count * size; } g.setAttribute(name, new T.BufferAttribute(a, size)); }
    const mesh = new T.Mesh(g, m); mesh.matrixAutoUpdate = false; if (m.transparent) mesh.renderOrder = 2; scene.add(mesh); } buckets.clear(); };

  /* ---------- light: a soft fill and one key; the glows are painted, not computed ---------- */
  scene.add(new T.HemisphereLight('#c9b8ff', '#3a1530', 1.7)); const key = new T.DirectionalLight('#ffd9b0', 1.1); key.position.set(3, 8, 7); scene.add(key);

  /* ---------- floor, walls, ceiling ---------- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const carpet = canvasTex(512, 512, g => { g.fillStyle = '#17123a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,40,120' : '10,8,30'},.35)`; g.fillRect(rnd() * 512, rnd() * 512, 3, 3); }
    const cols = ['#ff3fa4', '#2fe6d0', '#ffd34d', '#8d5cff', '#ff8a2a'];
    for (let i = 0; i < 90; i++) { const x = 16 + rnd() * 480, y = 16 + rnd() * 480, c = cols[i % 5], k = i % 4; g.save(); g.translate(x, y); g.rotate(rnd() * 6.3); g.strokeStyle = g.fillStyle = c; g.lineWidth = 4; g.globalAlpha = .8; g.beginPath();
      if (k === 0) { g.moveTo(-11, 7); g.lineTo(0, -10); g.lineTo(11, 7); g.closePath(); g.stroke(); } else if (k === 1) { g.moveTo(-14, 0); g.quadraticCurveTo(-7, -10, 0, 0); g.quadraticCurveTo(7, 10, 14, 0); g.stroke(); } else if (k === 2) { g.arc(0, 0, 4, 0, 7); g.fill(); } else g.fillRect(-9, -3, 18, 5); g.restore(); } }, 13, 13);
  const floorM = new T.MeshLambertMaterial({ map: carpet }); plane(floorM, ROOM.w, ROOM.d, 0, 0, 0, 0, null, -Math.PI / 2);
  const wallT = canvasTex(512, 512, g => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#120a2a'); gr.addColorStop(.6, '#33174f'); gr.addColorStop(1, '#1c0e30'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#3b1d18'; g.fillRect(0, 340, 512, 172); for (let x = 0; x < 512; x += 64) { g.fillStyle = '#512a1f'; g.fillRect(x + 4, 352, 56, 150); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 340, 3, 172); }
    for (const [y, c] of [[70, '#ff3fa4'], [96, '#2fe6d0'], [336, '#ffd34d']]) { g.shadowColor = c; g.shadowBlur = 22; g.fillStyle = c; g.fillRect(0, y, 512, 7); g.fillRect(0, y, 512, 7); } }, 7, 1);
  const wallM = new T.MeshBasicMaterial({ map: wallT, color: '#d8d0e8' });
  plane(wallM, ROOM.w, H, 0, H / 2, -D); plane(wallM, ROOM.d, H, -W, H / 2, 0, Math.PI / 2); plane(wallM, ROOM.d, H, W, H / 2, 0, -Math.PI / 2);
  // front wall, either side of the doors
  for (const s of [-1, 1]) plane(wallM, W - 1.3, H, s * (1.3 + (W - 1.3) / 2), H / 2, D, Math.PI); plane(flat('#1c0e30'), 2.6, H - 2.7, 0, 2.7 + (H - 2.7) / 2, D, Math.PI);
  const ceilT = canvasTex(256, 256, g => { g.fillStyle = '#0d0920'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#221a3f'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); }, 20, 20);
  plane(new T.MeshBasicMaterial({ map: ceilT }), ROOM.w, ROOM.d, 0, H, 0, 0, null, Math.PI / 2);
  for (let z = -12; z <= 12; z += 4) for (const [x, c] of [[-9, '#ff3fa4'], [0, '#7a5cff'], [9, '#2fe6d0']]) box(glow(c), 4.4, .05, .07, x, H - .12, z);
  for (const x of [-7, 7]) for (let z = -9; z <= 9; z += 6) box(glow('#ffe7b0'), .5, .04, .5, x, H - .04, z);
  for (const x of [-10, -2.6, 2.6, 10]) box(flat('#171026'), .5, .35, ROOM.d, x, H - .3, 0);

  // neon rings and a mirror ball over the centre aisle, so the ceiling is part of the show
  [['#ff3fa4', 9], ['#2fe6d0', 3.5], ['#ffd34d', -2], ['#8d5cff', -7.5]].forEach(([c, z]) => { put(glow(c), new T.TorusGeometry(1.5, .035, 8, 60), 0, H - .5, z, Math.PI / 2); put(glow('#ffffff'), new T.TorusGeometry(1.15, .012, 6, 60), 0, H - .46, z, Math.PI / 2); });
  put(mat('disco', () => new T.MeshStandardMaterial({ color: '#cfd8ff', metalness: .9, roughness: .25, flatShading: true, emissive: '#35306a' })), new T.IcosahedronGeometry(.42, 2), 0, H - .75, 6);
  /* the street side of the front wall */
  { const brick = canvasTex(256, 256, g => { g.fillStyle = '#2a1020'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 24) for (let x = (y / 24 % 2) * -24; x < 256; x += 48) { g.fillStyle = `hsl(${340 + rnd() * 20}, 42%, ${17 + rnd() * 8}%)`; g.fillRect(x + 2, y + 2, 44, 20); } }, 5, 3), bm = new T.MeshBasicMaterial({ map: brick });
    for (const s of [-1, 1]) plane(bm, 5.2, 6, s * 3.9, 3, D + .02); plane(bm, 2.6, 3.3, 0, 4.35, D + .02); plane(flat('#0d0b18'), 14, 6, 0, -.001, D + 3, 0, null, -Math.PI / 2); }

  /* ---------- soft glows ---------- */
  const radial = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const pool = (c, o = .5) => mat('p' + c + o, () => new T.MeshBasicMaterial({ map: radial, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }));
  const floorGlow = (c, x, z, w, d, o = .42, y = .012) => plane(pool(c, o), w, d, x, y, z, 0, null, -Math.PI / 2);

  /* ---------- neon signs ---------- */
  const neon = (text, color, w = 2.6, h = .55) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
    g.fillStyle = 'rgba(10,5,26,.86)'; g.beginPath(); g.roundRect(8, 8, cw - 16, ch - 16, 40); g.fill(); g.strokeStyle = color; g.lineWidth = 10; g.shadowColor = color; g.shadowBlur = 34; g.stroke();
    let s = ch * .56; do g.font = `italic 900 ${s}px system-ui, sans-serif`; while (g.measureText(text).width > cw * .88 && (s -= 4) > 20);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, cw / 2, ch / 2 + 4); g.fillText(text, cw / 2, ch / 2 + 4); g.shadowBlur = 0; g.fillStyle = '#fffaf0'; g.fillText(text, cw / 2, ch / 2 + 4); }) });
  for (const [t, x, z, c, side] of SIGNS) { if (t === 'HiP ORIGINALS') continue; const m = neon(t, c), ry = side ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
    plane(m, 2.9, .62, x, 3.25, z, ry); plane(m, 2.9, .62, x, 3.25, z, ry + Math.PI); for (const o of [-1.2, 1.2]) box(flat('#2a2140'), .03, H - 3.55, .03, x + (side ? 0 : o), (H + 3.55) / 2, z + (side ? o : 0)); }

  /* the far wall of the little ones' room, so the first look in there is not bare */
  plane(neon('PICK A GAME!', '#8dff6a', 3.2, .8), 3.6, .9, KIDS.x0 + .14, 2.55, KIDS.gate.z, Math.PI / 2);

  for (const [t, x, y, z, c] of HANGING) { const m = neon(t, c, 1.8, .46); plane(m, 1.5, .39, x, y, z); plane(m, 1.5, .39, x, y, z - .02, Math.PI); if (y > 3) box(flat('#2a2140'), .02, H - y - .2, .02, x, (H + y + .2) / 2, z); }

  /* over the first row: HiP ORIGINALS, which doubles as the directory (tap it for the Games list). It sits in the gap between
     the two rows of aisle signs, with no hangers, so it hides neither */
  { const t = canvasTex(1024, 248, g => { g.fillStyle = 'rgba(10,5,26,.9)'; g.beginPath(); g.roundRect(6, 6, 1012, 236, 36); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 10; g.stroke(); g.textAlign = 'center';
      g.font = 'italic 900 112px system-ui, sans-serif'; g.fillStyle = '#fffaf0'; g.fillText('HiP ORIGINALS', 512, 134, 960); g.font = '800 54px system-ui, sans-serif'; g.fillStyle = '#2fe6d0'; g.fillText('tap for all games', 512, 208); });
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); plane(m, 1.4, .34, 0, 2.6, 10.6); plane(m, 1.4, .34, 0, 2.6, 10.58, Math.PI); }

  /* ---------- posters on the walls ---------- */
  const art = {}; await Promise.all(['baseball', 'skull', 'keep', 'bone', 'drive', 'idea'].map(async n => art[n] = await tex('s_' + n)));
  const door = await tex('door'), sunset = await tex('rnow');
  const poster = (t, w, h, x, y, z, ry) => { plane(glow('#ffd34d'), w + .12, h + .12, x - Math.sin(ry) * -.004, y, z + Math.cos(ry) * .004, ry); plane(new T.MeshBasicMaterial({ map: t }), w, h, x + Math.sin(ry) * .012, y, z + Math.cos(ry) * .012, ry); };
  ['skull', 'baseball', 'keep', 'bone', 'baseball', 'skull'].forEach((n, i) => { poster(art[n], 1.3, 1.62, -W + .02, 2.45, 7 - i * 3.4, Math.PI / 2); poster(art[['keep', 'bone', 'skull', 'baseball'][i % 4]], 1.3, 1.62, W - .02, 2.45, 9 - i * 3.4, -Math.PI / 2); });
  poster(door, 1.4, 2.2, 3.6, 2.1, D - .03, Math.PI); poster(door, 1.4, 2.2, -3.6, 2.1, D - .03, Math.PI);
  // the big sunset window behind the virtual hall, and one behind the lanes
  plane(new T.MeshBasicMaterial({ map: sunset }), 7.6, 3.6, -11.1, 2.1, -D + .03); plane(new T.MeshBasicMaterial({ map: sunset }), 7.4, 2.4, 0, 3.0, -D + .02);
  const grid = canvasTex(128, 128, g => { g.fillStyle = 'rgba(8,4,28,.9)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#38e8ff'; g.shadowColor = '#38e8ff'; g.shadowBlur = 8; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); }, 9, 8);
  plane(new T.MeshBasicMaterial({ map: grid }), 8, 7, -11.2, .008, -11.7, 0, null, -Math.PI / 2);

  /* ---------- cabinets ---------- */
  const PROF = [[-.42, 0], [.30, 0], [.30, .85], [.43, .9], [.43, 1.0], [.2, 1.06], [.06, 1.55], [.30, 1.62], [.30, 1.8], [-.42, 1.8]];
  const tri = (pts, uvs) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs.flat(), 2)); g.computeVertexNormals(); return g; };
  const uvr = (x0, y0, x1, y1) => [[x0 / 1024, 1 - y1 / 1024], [x1 / 1024, 1 - y1 / 1024], [x1 / 1024, 1 - y0 / 1024], [x0 / 1024, 1 - y0 / 1024]];
  const quad = (w, z0, y0, z1, y1, r) => { const p = [[-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]], u = uvr(...r); return tri([p[0], p[1], p[2], p[0], p[2], p[3]], [u[0], u[1], u[2], u[0], u[2], u[3]]); };
  const faces = T.ShapeUtils.triangulateShape(PROF.map(p => new T.Vector2(p[0], p[1])), []);
  const sideGeo = (x, dir) => { const pts = [], uvs = []; for (const f of faces) { let v = f.map(i => PROF[i]); const cross = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]); if ((cross > 0) === (dir > 0)) v = [v[0], v[2], v[1]];
    for (const [z, y] of v) { pts.push([x, y, z]); uvs.push([(dir < 0 ? z + .43 : .43 - z) / .86 * .375, y / 1.8]); } } return tri(pts, uvs); };
  const trimGeo = x => { const path = new T.CurvePath(); for (let i = 0; i < PROF.length; i++) { const a = PROF[i], b = PROF[(i + 1) % PROF.length]; if (!a[1] && !b[1]) continue; path.add(new T.LineCurve3(new T.Vector3(x, a[1], a[0]), new T.Vector3(x, b[1], b[0]))); } return new T.TubeGeometry(path, 90, .011, 4, false); };
  const skins = {}; const img = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  await Promise.all(Object.keys(GAMES).map(async k => { const g = GAMES[k]; let t;
    if (g.folder) { const [base, side, mq, shot] = await Promise.all([img('img/k_soon1.webp'), img(g.folder + 'side.jpg'), img(g.folder + 'marquee.jpg'), img(g.folder + 'screen.jpg')]); t = canvasTex(512, 512, c => { c.scale(.5, .5); c.drawImage(base, 0, 0); // until a game's own art arrives, paint it from its picture and name; never leave "coming soon" on a real game
      c.fillStyle = '#15102c'; c.fillRect(0, 0, 1024, 192);
      if (side) c.drawImage(side, 0, 0, 384, 1024); else { c.fillStyle = '#17102f'; c.fillRect(0, 0, 384, 1024); if (shot) { const s = Math.max(340 / shot.width, 360 / shot.height); c.save(); c.beginPath(); c.roundRect(22, 70, 340, 360, 34); c.clip(); c.drawImage(shot, 192 - shot.width * s / 2, 250 - shot.height * s / 2, shot.width * s, shot.height * s); c.restore(); }
        c.fillStyle = g.color; for (const y of [470, 510]) c.fillRect(0, y, 384, 22); c.save(); c.translate(192, 790); c.rotate(-Math.PI / 2); name(c, 0, 0, 440, 110); c.restore(); }
      if (mq) c.drawImage(mq, 384, 0, 640, 192); else { c.strokeStyle = g.color; c.lineWidth = 10; c.strokeRect(392, 8, 624, 176); name(c, 704, 96, 580, 100); }
      function name(c, x, y, max, size) { let s = size; do c.font = `italic 900 ${s}px system-ui, sans-serif`; while (c.measureText(g.name.toUpperCase()).width > max && (s -= 4) > 24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = g.color; c.shadowBlur = 26; c.fillStyle = '#fffaf0'; c.fillText(g.name.toUpperCase(), x, y); c.fillText(g.name.toUpperCase(), x, y); c.shadowBlur = 0; } }); }
    else { const i = await img('img/k_' + k + '.webp'); t = canvasTex(512, 512, c => c.drawImage(i, 0, 0, 512, 512)); }
    skins[k] = new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .38 }); }));
  /* one canvas per game for its screen: the picture, then the high scores, then "insert token" */
  const screens = {}; for (const k of Object.keys(GAMES)) { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const t = tune(new T.CanvasTexture(c)); t.generateMipmaps = false; t.minFilter = T.LinearFilter; screens[k] = { c, g: c.getContext('2d'), t, m: new T.MeshBasicMaterial({ map: t }) }; }
  const dark = flat('#141021'), deck = c => mat('d' + c, () => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .12 }));
  const sideW = { upright: .36, wide: .48, racer: .36, pinball: .36 };
  const upright = (m, P) => { const g = GAMES[m.g], w = sideW[m.type], sk = skins[m.g], add = geo => put(sk, geo, 0, 0, 0, 0, 0, 0, P);
    add(sideGeo(-w, -1)); add(sideGeo(w, 1)); for (const x of [-w, w]) put(glow(g.color), trimGeo(x), 0, 0, 0, 0, 0, 0, P);
    add(quad(w, .3, 0, .3, .85, [384, 768, 1024, 1024])); put(dark, quad(w, .3, .85, .43, .9, [0, 0, 4, 4]), 0, 0, 0, 0, 0, 0, P); put(deck(g.color), quad(w, .43, .9, .43, 1.0, [0, 0, 4, 4]), 0, 0, 0, 0, 0, 0, P);
    put(dark, quad(w, .43, 1.0, .2, 1.06, [0, 0, 4, 4]), 0, 0, 0, 0, 0, 0, P); add(quad(w, .2, 1.06, .06, 1.55, [384, 192, 1024, 640])); put(dark, quad(w, .06, 1.55, .3, 1.62, [0, 0, 4, 4]), 0, 0, 0, 0, 0, 0, P);
    add(quad(w, .3, 1.62, .3, 1.8, [384, 0, 1024, 192])); box(dark, w * 2, .02, .72, 0, 1.8, -.06, 0, P); box(dark, w * 2, 1.8, .02, 0, .9, -.42, 0, P);
    put(screens[m.g].m, new T.PlaneGeometry(w * 1.74, .39), 0, 1.308, .137, -.278, 0, 0, P);
    // joysticks and buttons you can see the shape of
    for (const x of m.type === 'wide' ? [-.3, .14] : [-.17]) { put(flat('#0c0a12'), new T.CylinderGeometry(.028, .034, .014, 12), x, 1.04, .32, .25, 0, 0, P); put(flat('#c9ced8'), new T.CylinderGeometry(.008, .008, .07, 8), x, 1.075, .32, 0, 0, 0, P); put(deck('#e3202c'), new T.SphereGeometry(.026, 12, 10), x, 1.118, .32, 0, 0, 0, P);
      for (let i = 0; i < 3; i++) put(deck(['#ffffff', '#ffd34d', '#2fe6d0'][i]), new T.CylinderGeometry(.019, .019, .016, 12), x + .1 + i * .05, 1.042 - (i % 2) * .006, .31 + (i % 2) * .035, .25, 0, 0, P); }
    floorGlow(g.color, m.x + Math.sin(m.r) * .62, m.z + Math.cos(m.r) * .62, 1.5, 1.5, .3); };
  MACHINES.forEach((m, i) => {
    const g = GAMES[m.g], P = new T.Matrix4().compose(new T.Vector3(m.x, 0, m.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), m.r), new T.Vector3(m.scale, m.scale, m.scale));
    if (m.type === 'pinball') {
      const sk = skins[m.g]; box(flat('#241a3a'), .68, .2, 1.3, 0, .9, .16, 0, P, .11); put(screens[m.g].m, new T.PlaneGeometry(.6, 1.2), 0, 1.011, .16, -Math.PI / 2 + .11, 0, 0, P); box(glow('#cfd6e8'), .72, .025, .06, 0, .945, .82, 0, P);
      for (const [x, z] of [[-.3, -.44], [.3, -.44], [-.3, .74], [.3, .74]]) box(flat('#8d93a8'), .05, .86, .05, x, .43, z, 0, P);
      box(dark, .76, .78, .22, 0, 1.45, -.52, 0, P); put(sk, quad(.34, -.405, 1.08, -.405, 1.64, [0, 694, 384, 1024]), 0, 0, 0, 0, 0, 0, P); put(sk, quad(.36, -.405, 1.65, -.405, 1.84, [384, 0, 1024, 192]), 0, 0, 0, 0, 0, 0, P);
      floorGlow(g.color, m.x, m.z, 1.6, 1.8, .25); return; }
    upright(m, P);
    if (m.type === 'racer') { // sit-down driver: bucket seat, floor pan and a wheel
      box(dark, .8, .1, 1.1, 0, .05, .82, 0, P); box(deck(g.color), .46, .14, .42, 0, .42, 1.12, 0, P); box(flat('#19131f'), .2, .34, .3, 0, .2, 1.12, 0, P); box(deck(g.color), .46, .66, .12, 0, .8, 1.36, 0, P, -.16); for (const x of [-.37, .37]) box(skins[m.g], .05, .34, .9, x, .27, .9, 0, P);
      put(flat('#0d0b12'), new T.TorusGeometry(.15, .022, 8, 24), 0, 1.02, .55, -.5, 0, 0, P); box(flat('#0d0b12'), .04, .04, .18, 0, 1.0, .47, 0, P); }
  });

  /* ---------- roll-a-ball lanes: a stand-in shape; the game itself is its own build ---------- */
  const wood = canvasTex(128, 512, g => { g.fillStyle = '#b9803f'; g.fillRect(0, 0, 128, 512); for (let x = 0; x < 128; x += 16) { g.fillStyle = x % 32 ? '#c8924c' : '#a86f33'; g.fillRect(x, 0, 14, 512); } });
  const woodM = new T.MeshLambertMaterial({ map: wood, emissive: '#3a1f0c' }), laneSign = neon(LANE.name.toUpperCase(), '#ff8a2a', 1.1, .26);
  for (const l of LANES) { box(woodM, .86, .07, 2.8, l.x, .98, -12.5, 0, null, .12); box(flat('#5a2618'), .98, .72, 2.8, l.x, .5, -12.5);
    for (const s of [-.5, .5]) box(flat('#c8202c'), .09, .22, 2.9, l.x + s, 1.08, -12.55, 0, null, .12);
    box(flat('#171026'), 1.05, 1.25, .12, l.x, 1.75, -14.35); [[.4, '#ffffff'], [.29, '#ffd34d'], [.19, '#ff3fa4'], [.1, '#2fe6d0']].forEach(([r, c], i) => put(glow(c), new T.TorusGeometry(r, .022, 8, 36), l.x, 1.68 - i * .045, -14.27 + i * .004));
    box(flat('#5a2618'), 1.0, .14, .8, l.x, 2.42, -14.0); plane(laneSign, 1.0, .24, l.x, 2.42, -13.58); plane(neon('LANE ' + l.n, '#ffd34d', .8, .26), .6, .2, l.x, .62, -11.08);
    for (let i = 0; i < 5; i++) put(deck('#d8a36a'), new T.SphereGeometry(.06, 12, 10), l.x - .3 + i * .13, .9, -11.02); floorGlow('#ff8a2a', l.x, -10.6, 1.5, 1.8, .25); }

  /* ---------- air hockey and pool: the table builds' own models, merged with the rest of the room ---------- */
  for (const t of TABLES) { const hockey = t.kind === 'hockey', o = hockey ? airHockeyTable(T) : poolTable(T); o.position.set(t.x, 0, t.z); o.updateMatrixWorld(true);
    o.traverse(n => { if (n.isMesh) { if (Array.isArray(n.material)) { const c = n.clone(); n.matrixWorld.decompose(c.position, c.quaternion, c.scale); scene.add(c); } else put(n.material, n.geometry, 0, 0, 0, 0, 0, 0, n.matrixWorld); } });
    box(glow(hockey ? '#38c8ff' : '#ffd9a0'), .6, .06, .25, t.x, 2.55, t.z); box(flat('#2a2140'), .02, H - 2.6, .02, t.x, (H + 2.6) / 2, t.z); floorGlow(hockey ? '#38c8ff' : '#2fbf7a', t.x, t.z, 2.6, 3.6, .22); }

  /* ---------- the two walled rooms ---------- */
  const roomWall = (c, w, x, z, ry) => { box(flat(c), w, H, .12, x, H / 2, z, ry); for (const [y, n] of [[1.05, '#ffd34d'], [2.75, '#ff3fa4']]) box(glow(n), w, .045, .15, x, y, z, ry); };
  { const g = KIDS.gate; roomWall('#2b6fb8', KIDS.x1 - KIDS.x0, (KIDS.x0 + KIDS.x1) / 2, KIDS.z0, 0); roomWall('#2b6fb8', g.z - .9 - KIDS.z0, KIDS.x1, (KIDS.z0 + g.z - .9) / 2, Math.PI / 2); roomWall('#2b6fb8', KIDS.z1 - g.z - .9, KIDS.x1, (g.z + .9 + KIDS.z1) / 2, Math.PI / 2); box(flat('#2b6fb8'), .12, H - 2.7, 1.8, g.x, 2.7 + (H - 2.7) / 2, g.z); }
  { const h = GROWN.gate, c = '#3a1030'; roomWall(c, GROWN.z1 - GROWN.z0, GROWN.x0, (GROWN.z0 + GROWN.z1) / 2, Math.PI / 2); roomWall(c, h.x - .8 - GROWN.x0, (GROWN.x0 + h.x - .8) / 2, GROWN.z1, 0); roomWall(c, GROWN.x1 - h.x - .8, (h.x + .8 + GROWN.x1) / 2, GROWN.z1, 0); box(flat(c), 1.6, H - 2.7, .12, h.x, 2.7 + (H - 2.7) / 2, h.z); }
  const grownDoor = new T.Mesh(new T.BoxGeometry(1.6, 2.7, .08), new T.MeshLambertMaterial({ color: '#7a1f55', emissive: '#2a0820' })); grownDoor.position.set(GROWN.gate.x, 1.35, GROWN.z1); scene.add(grownDoor);

  { const o = OFFICE, h = o.gate, c = '#1f4a55'; for (const x of [o.x0, o.x1]) roomWall(c, o.z1 - o.z0, x, (o.z0 + o.z1) / 2, Math.PI / 2); roomWall(c, h.x - .8 - o.x0, (o.x0 + h.x - .8) / 2, o.z1, 0); roomWall(c, o.x1 - h.x - .8, (h.x + .8 + o.x1) / 2, o.z1, 0); box(flat(c), 1.6, H - 2.7, .12, h.x, 2.7 + (H - 2.7) / 2, o.z1);
    box(flat('#5a2618'), 1.8, .98, .6, h.x, .49, -13.2); box(flat('#3b2416'), 1.86, .04, .66, h.x, 1.0, -13.2); box(glow('#ffd34d'), 1.86, .03, .02, h.x, 1.0, -12.86); floorGlow('#ffd34d', h.x, -12, 2.4, 2.2, .35);
    for (let i = 0; i < 3; i++) { box(flat('#3b2416'), .9, .05, .3, o.x0 + .75 + i * 1.25, 2.1, -15.05); for (let n = 0; n < 4; n++) put(deck(['#ffd34d', '#ff5fb0', '#5fe0ff', '#8dff6a'][(n + i) % 4]), new T.CylinderGeometry(.05, .07, .22, 10), o.x0 + .45 + i * 1.25 + n * .2, 2.24, -15.05); } }

  /* the team battle doorway: the painted entrance, and a screen over it that loops the demo pictures */
  function battleDoor() {
    const x = -8.6, pic = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'games/mild-defense/' + src; });
    const fit = (g, i, w, h, cover) => { const k = Math[cover ? 'max' : 'min'](w / i.width, h / i.height); g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); };
    let dg, sg;
    const door = canvasTex(256, 448, g => { dg = g; g.fillStyle = '#05030c'; g.fillRect(0, 0, 256, 448); });
    const screen = canvasTex(384, 240, g => { sg = g; g.fillStyle = '#05030c'; g.fillRect(0, 0, 384, 240); });
    const words = () => { dg.fillStyle = 'rgba(5,3,12,.82)'; dg.fillRect(8, 300, 240, 108); dg.textAlign = 'center'; dg.fillStyle = '#fff'; dg.font = 'italic 900 29px system-ui'; dg.fillText('TEAM BATTLE', 128, 345); dg.fillStyle = '#8dff6a'; dg.font = '900 28px system-ui'; dg.fillText('COMING SOON', 128, 388); dg.strokeStyle = '#8dff6a'; dg.lineWidth = 8; dg.strokeRect(4, 4, 248, 440); door.needsUpdate = true; };
    words(); pic('door.jpg').then(i => { if (i) { fit(dg, i, 256, 448, true); words(); } });
    plane(new T.MeshBasicMaterial({ map: door }), 1.5, 2.62, x, 1.31, -D + .08);
    box(glow('#ff3fa4'), 1.8, 1.16, .03, x - .03, 3.36, -D + .07); plane(new T.MeshBasicMaterial({ map: screen }), 1.73, 1.08, x - .03, 3.36, -D + .1); floorGlow('#8dff6a', x, -14.4, 2.2, 1.8, .3);
    const slides = ['screen.jpg', ...['arena', 'fern', 'tuba', 'gadget', 'snooze', 'skates', 'lenny', 'binder', 'mime'].map(n => `img/${n}.jpg`)];
    let n = 0;
    const next = async () => { const i = await pic(slides[n++ % slides.length]); if (!i) return; sg.fillStyle = '#05030c'; sg.fillRect(0, 0, 384, 240); sg.globalAlpha = .3; fit(sg, i, 384, 240, true); sg.globalAlpha = 1; fit(sg, i, 384, 240, i.width > i.height); screen.needsUpdate = true; };
    next(); setInterval(() => { if (!document.hidden) next(); }, 3500);
  }

  if (!BATTLE) { const t = canvasTex(256, 448, g => { g.fillStyle = '#05030c'; g.fillRect(0, 0, 256, 448); g.strokeStyle = '#8dff6a'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 434); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'italic 900 52px system-ui'; g.fillText('TEAM', 128, 130); g.fillText('BATTLE', 128, 188); g.fillStyle = '#8dff6a'; g.font = '900 30px system-ui'; g.fillText('COMING SOON', 128, 250); g.fillStyle = '#ff5a5a'; g.fillRect(50, 290, 70, 12); g.fillStyle = '#4fd8ff'; g.fillRect(136, 290, 70, 12); });
    plane(new T.MeshBasicMaterial({ map: t }), 1.5, 2.62, -8.6, 1.31, -D + .08); floorGlow('#8dff6a', -8.6, -14.4, 2.2, 1.8, .3); }
  else battleDoor();

  { const t = canvasTex(256, 448, g => { g.fillStyle = '#12081f'; g.fillRect(0, 0, 256, 448); g.strokeStyle = '#ffb347'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 434); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'italic 900 50px system-ui'; g.fillText('DESIGN', 128, 126); g.fillText('CENTER', 128, 184); g.fillStyle = '#ffb347'; g.font = '900 30px system-ui'; g.fillText('NOW OPEN', 128, 246); g.font = '800 24px system-ui'; g.fillStyle = '#d8d2f0'; g.fillText('Spec your own game', 128, 310); });
    plane(new T.MeshBasicMaterial({ map: t }), 1.5, 2.62, 15.17, 1.31, 11.6, -Math.PI / 2); floorGlow('#ffb347', 14.4, 11.6, 1.8, 2.2, .3); }

  /* ---------- token counter, prize counter, kids' corner ---------- */
  const C = COUNTER; box(flat('#6a2a1c'), C.w, 1.02, C.d, C.x, .51, C.z); box(glow('#ffd34d'), C.w + .06, .04, C.d + .06, C.x, 1.05, C.z); box(glow('#ff3fa4'), C.w, .05, .02, C.x, .3, C.z - C.d / 2 - .01);
  plane(neon('REFILLS AT THE OFFICE', '#ffd34d', 2.6, .42), 2.4, .39, C.x, .66, C.z - C.d / 2 - .02, Math.PI); floorGlow('#ffd34d', C.x, C.z - 1.4, 4, 2.4, .3);
  const P2 = PRIZES; box(flat('#2a1a48'), P2.w, .9, P2.d, P2.x, .45, P2.z); const glass = new T.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .16, depthWrite: false }); box(glass, P2.w, .34, P2.d, P2.x, 1.08, P2.z);
  plane(flat('#1b1130'), P2.w, 2.2, P2.x, 2.1, -D + .05);
  const plush = ['#ff5fb0', '#ffd34d', '#5fe0ff', '#8dff6a', '#ff8a2a', '#b98cff'];
  for (const [y, z] of [[1.55, -D + .3], [2.15, -D + .3], [2.75, -D + .3], [1.02, P2.z]]) { box(flat('#e8d9b0'), P2.w - .2, .04, .42, P2.x, y - .12, z); for (let i = 0; i < 11; i++) { const x = P2.x - P2.w / 2 + .3 + i * .36, c = deck(plush[Math.floor(rnd() * 6)]), r = .09 + rnd() * .06;
    put(c, new T.SphereGeometry(r, 12, 10), x, y - .1 + r, z); put(c, new T.SphereGeometry(r * .7, 12, 10), x, y - .1 + r * 2.4, z); for (const s of [-1, 1]) put(c, new T.SphereGeometry(r * .25, 8, 6), x + s * r * .5, y - .1 + r * 2.95, z); } }
  const stars = canvasTex(256, 256, g => { g.fillStyle = '#1f9fd6'; g.fillRect(0, 0, 256, 256); g.font = '40px system-ui'; for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffd34d', '#ff5fb0', '#8dff6a', '#fff'][i % 4]; g.fillText('★●▲♥'[i % 4], rnd() * 240, 30 + rnd() * 220); } }, 4, 4);
  plane(new T.MeshLambertMaterial({ map: stars }), KIDS.x1 - KIDS.x0, KIDS.z1 - KIDS.z0, (KIDS.x0 + KIDS.x1) / 2, .01, (KIDS.z0 + KIDS.z1) / 2, 0, null, -Math.PI / 2);
  // the velvet rope across the little arcade's doorway
  const G = KIDS.gate; for (const s of [-.85, .85]) { put(deck('#e0b13c'), new T.CylinderGeometry(.035, .035, .98, 10), G.x + .2, .49, G.z + s); put(deck('#e0b13c'), new T.SphereGeometry(.065, 12, 10), G.x + .2, 1.02, G.z + s); put(deck('#e0b13c'), new T.CylinderGeometry(.16, .18, .05, 14), G.x + .2, .03, G.z + s); }
  // its own mesh: it is unhooked for the little ones, who may walk out to the office, the lanes and the tables
  const rope = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(G.x + .2, .94, G.z - .85), new T.Vector3(G.x + .2, .58, G.z), new T.Vector3(G.x + .2, .94, G.z + .85)), 20, .038, 8), deck('#c4122c')); scene.add(rope);
  // a little rainbow arch over the way in
  ['#ff5a5a', '#ff9f1c', '#ffd34d', '#8dff6a', '#5fe0ff', '#b98cff'].forEach((c, i) => put(glow(c), new T.TorusGeometry(1.3 - i * .08, .035, 8, 40, Math.PI), KIDS.gate.x + .09, 1.55, KIDS.gate.z, 0, Math.PI / 2, 0));
  for (const s of [-1.3, 1.3]) box(flat('#5a3a8a'), .1, 1.55, .1, KIDS.gate.x + .09, .78, KIDS.gate.z + s);

  let fame = null;
  { const F = FAME, c = document.createElement('canvas'); c.width = 1024; c.height = 440; const t = tune(new T.CanvasTexture(c)); fame = { g: c.getContext('2d'), t, w: c.width, h: c.height };
    const m = new T.MeshBasicMaterial({ map: t, fog: false }); plane(m, F.w, F.h, F.x, F.y, F.z + .03); plane(m, F.w, F.h, F.x, F.y, F.z - .03, Math.PI); box(glow('#ffd34d'), F.w + .08, F.h + .08, .04, F.x, F.y, F.z);
    for (const s of [-1, 1]) box(flat('#2a2140'), .025, H - F.y - F.h / 2, .025, F.x + s * 1.05, (H + F.y + F.h / 2) / 2, F.z); floorGlow('#ffd34d', F.x, F.z, 2.6, 2, .22); }
  /* ---------- the street doors ---------- */
  const glassD = new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .2, depthWrite: false }), doors = [];
  for (const s of [-1, 1]) { const pivot = new T.Group(); pivot.position.set(s * 1.25, 0, D); const leaf = (m, w, h, x, y, d = .07) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(-s * x, y, 0); pivot.add(o); };
    leaf(glassD, 1.12, 2.45, .62, 1.33, .02); for (const x of [.06, 1.2]) leaf(flat('#4a5578'), .1, 2.6, x, 1.3); for (const y of [.12, 2.55]) leaf(flat('#4a5578'), 1.2, .16, .63, y); leaf(glow('#ffd34d'), .06, .7, 1.05, 1.15, .14); pivot.userData.s = s; scene.add(pivot); doors.push(pivot); }
  for (const s of [-1.3, 1.3]) box(glow('#ff3fa4'), .1, 2.7, .12, s, 1.35, D); box(glow('#ff3fa4'), 2.7, .1, .12, 0, 2.72, D);

  { const t = new T.TextureLoader().load('img/sign.webp'); t.colorSpace = T.SRGBColorSpace; plane(flat('#0a0517'), 2.0, 1.48, 0, 3.47, D + .08); plane(new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), 1.92, 1.44, 0, 3.47, D + .1); }

  /* ---------- the two people: painted figures that turn to face you ---------- */
  const people = [];
  const person = async (n, x, z, h) => { let t; try { t = await tex(n); } catch (e) { return; } const a = t.image.width / t.image.height; const o = new T.Mesh(new T.PlaneGeometry(h * a, h).translate(0, h / 2, 0), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .35, color: '#efe2da' })); o.position.set(x, 0, z); scene.add(o); people.push(o); floorGlow('#000000', x, z, .8, .5); };
  await Promise.all([person('keeper', OFFICE.gate.x, -13.75, 1.95), person('kidp', KIDS.gate.x + .75, KIDS.gate.z - 1.35, 1.7)]);
  flush();
  const chevron = new T.ShapeGeometry(new T.Shape([new T.Vector2(0, .26), new T.Vector2(.28, -.14), new T.Vector2(0, -.02), new T.Vector2(-.28, -.14)])).rotateX(-Math.PI / 2), arrows = [], am = new T.MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: .9, depthWrite: false, fog: false });
  for (let i = 0; i < 40; i++) { const a = new T.Mesh(chevron, am); a.visible = false; a.position.y = .03; a.renderOrder = 3; scene.add(a); arrows.push(a); }
  return { arrows, scene, screens, doors, people, art, grownDoor, rope, fame };
}
