import * as T from '../../lib/three.module.min.js';
import { R, LANE, BOARD, RINGS, COLLAR, AIM_MAX, BACK, LO, HI, launch, step, toWorld, holeAt, START } from './physics.js';

const $ = q => document.querySelector(q), BALLS = 9, GAME = 'alley', Q = new URLSearchParams(location.search);
const ARCADE = Q.get('arcade') === '1', LANE_NO = Math.min(4, Math.max(1, +Q.get('lane') || 1));
const AT = window.ArcadeTokens, AS = window.ArcadeScores;
// each of the arcade's lanes wears its own colour
const [NEON, NEON2] = [['#ff3fa4', '#28d7ff'], ['#4dff8a', '#ffd34d'], ['#ff7a1f', '#7b5cff'], ['#28d7ff', '#ff3fa4']][LANE_NO - 1];

// ---------------------------------------------------------------- sound, all made on the spot
const snd = {
  on: true, c: null, out: null,
  start() { try { if (!this.c) { this.c = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.c.createGain(); this.out.connect(this.c.destination); const n = this.c.sampleRate, b = this.c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0, l = 0; i < n; i++) { l = l * .96 + (Math.random() * 2 - 1) * .2; d[i] = l; } this.noise = b; } if (this.c.state !== 'running') this.c.resume(); this.out.gain.value = this.on ? .8 : 0; } catch { /* no sound */ } },
  tone(f, dur, vol = .2, type = 'sine', at = 0, to) { if (!this.c) return; const t = this.c.currentTime + at, o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur); },
  hiss(dur, vol, freq, at = 0) { if (!this.c) return; const t = this.c.currentTime + at, s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(this.out); s.start(t); s.stop(t + dur); },
  rumble(v) { if (!this.c) return; if (!this.rl) { const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true; this.rf = this.c.createBiquadFilter(); this.rf.type = 'lowpass'; this.rl = this.c.createGain(); this.rl.gain.value = 0; s.connect(this.rf); this.rf.connect(this.rl); this.rl.connect(this.out); s.start(); } const t = this.c.currentTime; this.rl.gain.setTargetAtTime(Math.min(.9, v * .22), t, .04); this.rf.frequency.setTargetAtTime(140 + v * 90, t, .05); },
  knock(type, v) { const k = Math.min(1, v / 2); if (type === 'rim') { this.tone(420 + Math.random() * 90, .09, .25 * k + .03, 'triangle'); this.hiss(.05, .3 * k, 2400); } else if (type === 'ramp') { this.tone(130, .12, .3, 'sine', 0, 70); this.hiss(.08, .35, 700); } else { this.tone(170 + Math.random() * 30, .1, .28 * k + .02, 'sine', 0, 80); this.hiss(.06, .4 * k, 900); } },
  score(v) { this.hiss(.2, .5, 500); if (!v) return this.tone(220, .5, .16, 'sawtooth', .05, 90); const notes = v >= 100 ? [523, 659, 784, 1047, 784, 1047, 1319, 1568] : v >= 40 ? [523, 659, 784, 1047] : v >= 20 ? [523, 659] : [440]; notes.forEach((f, i) => this.tone(f, .22, .16, 'square', .08 + i * .09)); },
};

// ---------------------------------------------------------------- the machine
const cv = $('#cv'), R3 = new T.WebGLRenderer({ canvas: cv, antialias: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(44, 1, .05, 60);
R3.outputColorSpace = T.SRGBColorSpace; R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.15;
R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFSoftShadowMap;
scene.background = new T.Color('#0d0820'); scene.fog = new T.Fog('#0d0820', 6, 15);
const V = (x, y, z) => new T.Vector3(x, y, -z); // game z runs away from the player
const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, metalness: .05, ...o });
const glow = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
function add(geo, mat, pos, parent = scene) { const m = new T.Mesh(geo, mat); if (pos) m.position.copy(pos); m.receiveShadow = true; parent.add(m); return m; }
const box = (w, h, d, mat, x, y, z, p) => add(new T.BoxGeometry(w, h, d), mat, V(x, y, z), p);
function quad(a, b, c, d, mat, p = scene) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, a, c, d].flatMap(v => [v.x, v.y, v.z]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); return add(g, mat, null, p); }

const wood = tex(256, 1024, (g, w, h) => {
  for (let i = 0; i < 8; i++) { const x = i * 32; g.fillStyle = `hsl(${30 + Math.random() * 6},${58 + Math.random() * 10}%,${47 + Math.random() * 12}%)`; g.fillRect(x, 0, 32, h); g.strokeStyle = 'rgba(90,45,10,.28)'; for (let k = 0; k < 14; k++) { g.lineWidth = 1 + Math.random(); const gx = x + Math.random() * 32; g.beginPath(); g.moveTo(gx, 0); for (let y = 0; y <= h; y += 64) g.lineTo(gx + Math.sin(y / 90 + k) * 3, y); g.stroke(); } g.fillStyle = 'rgba(40,18,4,.6)'; g.fillRect(x, 0, 1.5, h); }
  g.fillStyle = 'rgba(255,240,200,.8)'; for (let i = 0; i < 3; i++) { const y = 420 + i * 26, x = 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 22); g.lineTo(x - 14, y + 22); g.fill(); }
});
const felt = tex(512, 768, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b1a66'); gr.addColorStop(1, '#45227a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 3; for (let a = 0; a < 24; a++) { g.beginPath(); g.moveTo(w / 2, h * .62); g.lineTo(w / 2 + Math.cos(a / 24 * 6.283) * 900, h * .62 + Math.sin(a / 24 * 6.283) * 900); g.stroke(); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
});

// lane, gutters, rails
const L = LANE.half;
quad(V(-L, 0, -.5), V(L, 0, -.5), V(L, 0, LANE.ramp), V(-L, 0, LANE.ramp), M('#fff', { map: wood, roughness: .28 }));
{ const n = 10, lipY = LANE.lipY; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, z = f => LANE.ramp + (LANE.lip - LANE.ramp) * f, y = f => lipY * f * f; quad(V(-L, y(a), z(a)), V(L, y(a), z(a)), V(L, y(b), z(b)), V(-L, y(b), z(b)), M(i > 7 ? '#d9d4e8' : '#a8702f', { roughness: .3, metalness: i > 7 ? .7 : .05 })); } }
quad(V(-L, -.3, LANE.lip + .02), V(L, -.3, LANE.lip + .02), V(L, -.3, BOARD.z), V(-L, -.3, BOARD.z), M('#05030a'));
const side = M('#241447', { roughness: .4 }), chrome = M('#c9c4dd', { metalness: .85, roughness: .25 });
for (const s of [-1, 1]) {
  box(.07, .09, LANE.lip + .5, side, s * (L + .035), .02, LANE.lip / 2 - .25);
  box(.025, .012, LANE.lip + .5, glow(NEON), s * (L + .015), .072, LANE.lip / 2 - .25);
  add(new T.CylinderGeometry(.018, .018, LANE.lip + .5, 10), chrome, V(s * (L + .055), .085, LANE.lip / 2 - .25)).rotation.x = Math.PI / 2;
}
box(.95, .5, .06, side, 0, -.27, -.5);

// target board
const at = (u, s, n = 0) => { const w = toWorld(u, s, n); return V(w.x, w.y, w.z); }, H = BOARD.half, S1 = BOARD.len;
quad(at(-H, 0), at(H, 0), at(H, S1), at(-H, S1), M('#fff', { map: felt, roughness: .8 }));
const up = at(0, 0, 1).sub(at(0, 0, 0)).normalize(), flat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up);
const ivory = M('#f3ead8', { roughness: .35 }), rimMat = [M('#ff7a1f'), M(NEON), M(NEON2), M('#ffd34d'), M('#ff2b4a'), M('#ff2b4a')], rims = [];
const relabel = [], labels = (v, color) => { const paint = g => { g.clearRect(0, 0, 256, 128); g.font = '118px "Alfa Slab One", Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 20; g.lineJoin = 'round'; g.strokeStyle = '#0a0518'; g.strokeText(v, 128, 66); g.fillStyle = color; g.fillText(v, 128, 66); }; const t = tex(256, 128, paint); relabel.push(() => { paint(t.image.getContext('2d')); t.needsUpdate = true; }); return t; };
function decal(v, u, s, w, color = '#fff') { const m = add(new T.PlaneGeometry(w, w / 2), new T.MeshBasicMaterial({ map: labels(v, color), transparent: true, toneMapped: false }), at(u, s, .006)); m.quaternion.copy(flat).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))); return m; }
RINGS.forEach((k, i) => {
  const wall = add(new T.CylinderGeometry(k.r, k.r, COLLAR, 56, 1, true), M('#efe6d4', { side: T.DoubleSide, roughness: .4 }), at(k.u, k.s, COLLAR / 2)); wall.quaternion.copy(flat); wall.castShadow = true;
  const lip = add(new T.TorusGeometry(k.r, .009, 8, 56), rimMat[i].clone(), at(k.u, k.s, COLLAR)); lip.quaternion.copy(flat).multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0))); lip.castShadow = true; rims.push(lip);
  const h = holeAt(k), hole = add(new T.CircleGeometry(R * 1.2, 24), new T.MeshBasicMaterial({ color: '#000' }), at(h.u, h.s, .003)); hole.quaternion.copy(flat).multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)));
});
decal(20, -.21, .42, .2); decal(20, .21, .42, .2); decal(30, 0, .355, .21); decal(40, 0, .575, .17); decal(50, 0, .87, .15, '#ffd34d'); decal(100, -.27, .875, .19, '#ffd34d'); decal(100, .27, .875, .19, '#ffd34d'); decal(10, -.255, .1, .18); decal(10, .255, .1, .18);
box(H * 2 + .04, .02, .03, ivory, 0, BOARD.y - .012, BOARD.z - .01);
// the cage: side walls, back, marquee, net
for (const s of [-1, 1]) {
  const x = s * (H + .002), a = V(x, -.3, BOARD.z - .02), b = V(x, -.3, 4.02), c = V(x, 1.04, 4.02), d = V(x, .2, BOARD.z - .02);
  quad(a, b, c, d, M('#2a1656', { side: T.DoubleSide, roughness: .35 }));
  const e = add(new T.CylinderGeometry(.016, .016, d.distanceTo(c), 8), glow(NEON2), d.clone().add(c).multiplyScalar(.5)); e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.clone().sub(d).normalize());
}
const top = at(0, S1, 0);
quad(V(-H, top.y - .02, 3.95), V(H, top.y - .02, 3.95), V(H, 1.08, 4.02), V(-H, 1.08, 4.02), M('#170d36'));
const paintMarquee = g => { g.fillStyle = '#1b0b3c'; g.fillRect(0, 0, 768, 256); const s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, NEON2); s.addColorStop(1, NEON); g.fillStyle = s; for (let i = 0; i < 9; i++) g.fillRect(0, 168 + i * 11, 768, 2 + i); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '92px "Alfa Slab One", Georgia'; g.lineWidth = 16; g.strokeStyle = '#000'; g.strokeText('ROCKET LOFT', 384, 100); g.fillStyle = '#ffd34d'; g.shadowColor = NEON; g.shadowBlur = 30; g.fillText('ROCKET LOFT', 384, 100); g.shadowBlur = 0; g.font = '40px "Alfa Slab One", Georgia'; g.fillStyle = '#fff'; g.fillText('LANE ' + LANE_NO, 384, 210); };
const marquee = tex(768, 256, paintMarquee);
document.fonts.load('40px "Alfa Slab One"').then(() => { relabel.forEach(f => f()); paintMarquee(marquee.image.getContext('2d')); marquee.needsUpdate = true; });
const mq = add(new T.PlaneGeometry(.92, .307), new T.MeshBasicMaterial({ map: marquee, toneMapped: false }), V(0, 1.24, 3.99));
const bulbs = []; { const g = new T.SphereGeometry(.014, 8, 8); for (let i = 0; i < 40; i++) { const t = i / 40, per = 2 * (.96 + .34); let d = t * per, x, y; if (d < .96) { x = -.48 + d; y = 1.41; } else if (d < 1.3) { x = .48; y = 1.41 - (d - .96); } else if (d < 2.26) { x = .48 - (d - 1.3); y = 1.07; } else { x = -.48; y = 1.07 + (d - 2.26); } bulbs.push(add(g, glow('#fff'), V(x, y, 3.97))); } }
{ const pts = []; for (let i = -8; i <= 8; i++) { const x = i / 8 * H; pts.push(V(x, 1.08, 4.0), V(x, .9, 3.0)); } for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push(V(-H, .9 + .18 * f, 3 + f), V(H, .9 + .18 * f, 3 + f)); } const n = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#8f7cd6', transparent: true, opacity: .16 })); scene.add(n); }

// the room around the lane: floor, the next lanes over, a neon wall
const carpet = tex(256, 256, g => { g.fillStyle = '#120a2a'; g.fillRect(0, 0, 256, 256); const c = ['#ff3fa4', '#28d7ff', '#ffd34d', '#4dff8a']; for (let i = 0; i < 70; i++) { g.strokeStyle = c[i % 4]; g.globalAlpha = .55; g.lineWidth = 3; g.save(); g.translate(Math.random() * 256, Math.random() * 256); g.rotate(Math.random() * 6); g.beginPath(); if (i % 3) { g.moveTo(-7, 0); g.lineTo(0, -6); g.lineTo(7, 0); } else g.arc(0, 0, 5, 0, 6.3); g.stroke(); g.restore(); } }, [7, 9]);
quad(V(-6, -.52, -1), V(6, -.52, -1), V(6, -.52, 8), V(-6, -.52, 8), M('#fff', { map: carpet, roughness: 1 }));
for (const s of [-1, 1]) { const x = s * 1.18, c = s < 0 ? NEON2 : NEON;
  quad(V(x - .3, -.08, 0), V(x + .3, -.08, 0), V(x + .3, -.08, 2.6), V(x - .3, -.08, 2.6), M('#8a5c2c', { map: wood, roughness: .35 }));
  for (const t of [-1, 1]) box(.03, .03, 3, glow(c), x + t * .33, -.04, 1.2);
  box(.72, .5, .9, M('#22134a'), x, -.35, 3.55);
  const o = new T.Vector3(x, -.1, 0), n = (u, s2) => at(u, s2).add(o);
  quad(n(-.3, 0), n(.3, 0), n(.3, .95), n(-.3, .95), M('#fff', { map: felt }));
  RINGS.slice(0, 4).forEach((k, i) => { const t = add(new T.TorusGeometry(k.r * .82, .012, 8, 40), M(['#ff7a1f', NEON2, NEON, '#ffd34d'][i], { emissive: '#222' }), n(k.u, k.s * .85).addScaledVector(up, .02)); t.quaternion.copy(flat).multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0))); });
  box(.66, .18, .02, glow(c), x, .82, 3.95).material.color.multiplyScalar(.6); }
for (let i = 0; i < 14; i++) { const x = -4.2 + i * .65; box(.04, 1 + (i * 7 % 5) * .3, .02, glow(['#ff3fa4', '#28d7ff', '#7b5cff'][i % 3]), x, .8, 6.6).material.color.multiplyScalar(.55); }

scene.add(new T.HemisphereLight('#b9a9ff', '#2a1440', 1.15));
const sun = new T.DirectionalLight('#fff2dd', 1.5); sun.position.set(.6, 3, -1.2); sun.target.position.copy(V(0, 0, 2.6)); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 3, bottom: -3, near: .5, far: 9 }); sun.shadow.bias = -.0008; scene.add(sun, sun.target);
const lamp = new T.PointLight('#ffe9c0', 1.6, 3, 1.6); lamp.position.copy(V(0, 1.0, 3.0)); scene.add(lamp);
const p1 = new T.PointLight(NEON, 1.2, 4); p1.position.copy(V(-.7, .5, 1.2)); const p2 = new T.PointLight(NEON2, 1.2, 4); p2.position.copy(V(.7, .5, 2.2)); scene.add(p1, p2);

// the ball, the hand that holds it, and a short aiming arrow on the lane
const ballTex = tex(256, 128, g => { g.fillStyle = '#e7c58f'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(110,60,20,${Math.random() * .25})`; g.fillRect(Math.random() * 256, Math.random() * 128, 3, 2); } g.strokeStyle = '#8a4a1c'; g.lineWidth = 7; for (const y of [42, 86]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } });
const ball = add(new T.SphereGeometry(R, 32, 24), M('#fff', { map: ballTex, roughness: .3 })); ball.castShadow = true;
const arrow = new T.Group(); { const m = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75, depthWrite: false }); for (let i = 0; i < 4; i++) { const s = new T.Shape(); s.moveTo(-.03, 0); s.lineTo(0, .06); s.lineTo(.03, 0); s.lineTo(0, .022); const a = new T.Mesh(new T.ShapeGeometry(s), m.clone()); a.rotation.x = -Math.PI / 2; a.position.z = -i * .11; a.material.opacity = .75 - i * .16; arrow.add(a); } } scene.add(arrow);
const sparks = [], sg = new T.SphereGeometry(.009, 6, 6);
function burst(pos, n, color) { for (let i = 0; i < n; i++) { const m = add(sg, glow(color || ['#ffd34d', '#ff3fa4', '#28d7ff', '#fff'][i % 4]), pos); sparks.push({ m, v: new T.Vector3((Math.random() - .5) * 1.3, Math.random() * 1.5, (Math.random() - .3) * .9), t: .9 }); } }

// ---------------------------------------------------------------- the game
const G = { mode: 'title', score: 0, n: 0, ball: null, pull: 0, aim: 0, held: null, t: 0, wait: 0, hot: 0, rolls: [], camZ: 0, record: 0 };
window.G = G;
const rest = () => { ball.visible = true; ball.position.copy(V(0, R, START)); };
const eye = new T.Vector3(), look = new T.Vector3();
function frameCam(f) { // f: 0 at the player's spot, 1 leaning in to watch the ball land
  const a = cam.aspect, wide = Math.max(0, .62 - a), tall = Math.max(0, a - .72);
  eye.set(0, T.MathUtils.lerp(1.3, 1.34, f), -T.MathUtils.lerp(-.62, .9, f)); look.set(0, T.MathUtils.lerp(.2, .57, f), -T.MathUtils.lerp(2.55, 3.45, f));
  cam.fov = Math.max(29, 44 + wide * 22 - tall * 18) - f * 6; cam.position.copy(eye); cam.lookAt(look); cam.updateProjectionMatrix();
}
function size() { const r = $('#stage').getBoundingClientRect(); if (!r.width || !r.height) return; R3.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); R3.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; frameCam(G.camZ); draw(); }
addEventListener('resize', size);

function hud() { const v = G.vs, who = v && Versus.P[v.who]; $('#score').textContent = G.score; $('#high').textContent = v ? Math.max(G.score, ...v.all.map((p, i) => i === v.who ? 0 : p.score)) : Math.max(G.score, G.record); $('#score').previousElementSibling.textContent = v ? who.n.toUpperCase() : 'SCORE'; $('#score').previousElementSibling.style.color = v ? who.c : ''; $('#high').previousElementSibling.textContent = v ? 'LEADER' : 'HIGH'; $('#balls').innerHTML = Array.from({ length: BALLS }, (_, i) => `<i class="${i < G.n ? 'used' : ''}"></i>`).join(''); }
function shout(t) { const e = $('#shout'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function newRack() { Object.assign(G, { score: 0, n: 0, ball: null, hot: 0, rolls: [], mode: 'play', wait: 0 }); G.record = AS.high(GAME)?.score || 0; $('#last').style.display = 'none'; $('#hint').textContent = 'Pull down ↓'; const n = window.Versus?.n || 1; G.vs = n > 1 ? { who: 0, all: Array.from({ length: n }, () => ({ score: 0, n: 0, hot: 0 })) } : null; rest(); hud(); size(); if (G.vs) handOver(); }
// 2 to 4 players pass the phone: three balls a turn, nine each, best total wins. Match scores stay off the high score board.
function handOver() { const i = G.vs.who, p = G.vs.all[i]; G.mode = 'turn'; $('#last').style.display = 'none'; gauge(0); Versus.turn(i, p.n ? `Three balls. You have ${p.score}.` : 'Three balls. Pull back and let go.', () => { G.mode = 'play'; }); }
function turnDone() {
  const v = G.vs; Object.assign(v.all[v.who], { score: G.score, n: G.n, hot: G.hot });
  if (v.all.every(p => p.n >= BALLS)) { G.mode = 'over'; snd.score(100); return Versus.results(v.all.map((p, i) => ({ i, score: p.score })), newRack); }
  v.who = (v.who + 1) % v.all.length; const p = v.all[v.who]; G.score = p.score; G.n = p.n; G.hot = p.hot; rest(); hud(); handOver();
}

// the hand is never perfectly still, and it gets shakier the longer you hold
function sway() { const k = Math.min(2.2, .55 + Math.max(0, G.t - G.held.t - .9) * .8); return { a: (Math.sin(G.t * 4.3) * .6 + Math.sin(G.t * 7.1) * .4) * .011 * k, p: Math.sin(G.t * 5.6 + 1) * .013 * k }; }
const aimed = () => { const s = sway(); return { power: Math.min(1, Math.max(0, G.pull + s.p)), aim: G.aim + s.a }; };
function gauge(p) { $('#fill').style.width = p * 100 + '%'; $('#pct').textContent = Math.round(p * 100) + '%'; }
const pad = $('#pad'), knob = $('#knob');
function down(e) { if (G.mode !== 'play' || G.ball || G.held || e.target.closest('button')) return; e.preventDefault(); snd.start(); const r = $('#app').getBoundingClientRect(); G.held = { id: e.pointerId, x: e.clientX, y: e.clientY, room: Math.min(120, Math.max(90, r.bottom - 14 - e.clientY)), t: G.t }; G.pull = 0; G.aim = 0; try { e.target.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } }
function move(e) { const h = G.held; if (!h || e.pointerId !== h.id) return; const dx = e.clientX - h.x, dy = Math.max(0, e.clientY - h.y); G.pull = Math.min(1, dy / h.room); G.aim = -Math.max(-1, Math.min(1, dx / 90)) * AIM_MAX; knob.style.transform = `translate(${Math.max(-90, Math.min(90, dx))}px,${Math.min(46, dy * .4)}px)`; }
function up_(e) { const h = G.held; if (!h || e.pointerId !== h.id) return; const a = aimed(); G.held = null; knob.style.transform = ''; if (e.type === 'pointercancel' || G.pull < .06) { gauge(0); return; } throwBall(a.power, a.aim); }
function throwBall(power, aim) { $('#shout').classList.remove('on'); G.ball = launch(power, aim); gauge(power); const l = $('#last'); l.style.display = 'block'; l.style.left = power * 100 + '%'; $('#hint').textContent = '| = last roll'; }
pad.addEventListener('pointerdown', down); $('#stage').addEventListener('pointerdown', down);
addEventListener('pointermove', move); addEventListener('pointerup', up_); addEventListener('pointercancel', up_);

const CALL = { 10: 'TEN', 20: 'TWENTY', 30: 'NICE! 30', 40: 'SWEET! 40', 50: 'BIG FIFTY!', 100: 'CORNER 100!!' };
function landed(b) {
  G.n++; G.score += b.score; G.rolls.push(b.score); G.wait = b.score >= 50 ? 1.3 : .8;
  G.hot = b.score >= 40 ? G.hot + 1 : 0;
  shout(b.why === 'short' ? 'TOO SOFT' : b.why === 'over' ? 'TOO HARD!' : G.hot >= 3 ? 'ON FIRE! ' + b.score : CALL[b.score] || '0');
  snd.score(b.score); snd.rumble(0);
  if (b.why === 'hole' || b.why === 'ten') { const i = b.hole ?? -1; if (i >= 0) { rims[i].userData.flash = 1; burst(ball.position, b.score >= 100 ? 60 : b.score >= 40 ? 24 : 8); } ball.visible = false; }
  if (b.why === 'over') ball.visible = false;
  hud();
}
function finish() {
  G.mode = 'over'; const place = AS.add(GAME, G.score), me = AS.name(), tickets = 1 + Math.floor(G.score / 20);
  const rows = AS.top(GAME, 5).map((r, i) => `<tr class="${i + 1 === place ? 'me' : ''}"><td>${i + 1}. ${r.name}</td><td>${r.score}</td></tr>`).join('');
  overlay('dim', `<div class="panel"><h1>${place === 1 ? 'New high score!' : 'Game over'}</h1><div class="big">${G.score}</div><p class="how">${me} won ${tickets} ticket${tickets === 1 ? '' : 's'}</p><table>${rows}</table><button class="btn" id="again">PLAY AGAIN${chip()}</button>${!ARCADE && AT.refillReady() ? `<button class="btn alt" id="refill">+${AT.REFILL} free tokens</button>` : ''}<button class="btn alt" id="done">${ARCADE ? 'Back to the arcade' : 'Done'}</button></div>`);
  if (place === 1) { snd.score(100); }
  tap('#again', pay); tap('#done', () => ARCADE ? leave() : title()); tap('#refill', b => { AT.refill(); b.remove(); $('#over .tk u').textContent = AT.balance(); });
}
function leave() { if (window.parent !== window) return window.parent.postMessage('arcade-exit', '*'); location.href = '../../index.html'; }

// ---------------------------------------------------------------- screens
const over = $('#over');
const tap = (q, f) => { const e = over.querySelector(q); if (e) e.onclick = ev => { ev.stopPropagation(); snd.start(); f(e); }; };
function overlay(cls, html) { over.onclick = null; over.className = 'on ' + cls; over.innerHTML = html; over.scrollTop = 0; }
const clear = () => { over.className = ''; over.innerHTML = ''; over.style.backgroundImage = ''; };
const chip = () => { AT.collect(); return `<span class="tk"><i></i>1 token · <u>${AT.balance()}</u>&nbsp;left</span>`; };
let paying = false;
function pay(btn) {
  if (paying) return; if (!AT.take()) return broke(btn); paying = true; btn.querySelector('.tk').classList.add('drop'); snd.tone(988, .12, .15, 'square', .25); snd.tone(1319, .3, .15, 'square', .36);
  setTimeout(() => { btn.querySelector('u').textContent = AT.balance(); }, 420); setTimeout(() => $('#fade').classList.add('on'), 800); setTimeout(() => { clear(); newRack(); $('#fade').classList.remove('on'); paying = false; }, 1150);
}
function broke(btn) {
  if (ARCADE && window.parent !== window) return window.parent.postMessage({ type: 'arcade-exit', reason: 'tokens' }, '*');
  const more = !ARCADE && AT.refillReady();
  const back = over.innerHTML, cls = over.className.replace('on ', '');
  overlay('dim', `<div class="panel"><h1>Out of tokens</h1><p>${more ? 'One free refill a day.' : `${AT.DAILY} more tomorrow, free.`}</p>${more ? `<button class="btn" id="fill">GET ${AT.REFILL} FREE</button>` : '<p class="how">Arcade Plan: unlimited play, $2 a month or $20 a year. Coming soon.</p>'}<button class="btn alt" id="no">${more ? 'Not now' : 'OK'}</button></div>`);
  tap('#fill', () => { AT.refill(); title(); }); tap('#no', () => ARCADE ? leave() : title());
}
function title() {
  G.mode = 'title'; G.vs = null; G.ball = null; G.held = null; rest(); G.record = AS.high(GAME)?.score || 0; hud(); size();
  overlay('title', `<div class="top"><div class="neon">ROCKET<br>LOFT</div></div><footer><p class="hi">★ ${AS.high(GAME) ? `High score <b>${AS.high(GAME).name} ${AS.high(GAME).score}</b>` : 'No high score yet'}</p><p class="how">Pull back for power, slide to aim. 9 balls.</p><button class="btn" id="play">PLAY${chip()}</button>${ARCADE ? '<button class="btn alt" id="done">Back to the arcade</button>' : ''}</footer>`);
  over.style.backgroundImage = 'url(ad.jpg)';
  tap('#play', pay); tap('#done', leave);
}
$('#menu').onclick = () => {
  if (G.mode !== 'play') return; G.mode = 'pause'; G.held = null; knob.style.transform = ''; snd.rumble(0);
  const show = () => { overlay('dim', `<div class="panel"><h1>Time out</h1><p class="how">Pull down for power. Slide left to roll right.<br>Soft rolls come back. Hard ones fly off.</p><button class="btn" id="r">Resume</button><button class="btn alt" id="s">Sound ${snd.on ? 'on' : 'off'}</button><button class="btn alt" id="q">${ARCADE ? 'Back to the arcade' : 'Quit game'}</button></div>`); tap('#r', () => { clear(); G.mode = 'play'; }); tap('#s', () => { snd.on = !snd.on; snd.start(); show(); }); tap('#q', () => ARCADE ? leave() : title()); };
  show();
};
document.addEventListener('visibilitychange', () => { if (snd.c) snd.c[document.hidden ? 'suspend' : 'resume'](); if (document.hidden && G.mode === 'play') $('#menu').onclick(); });

// ---------------------------------------------------------------- the loop
function tick(dt) {
  G.t += dt;
  if (G.held && G.mode === 'play') { const a = aimed(); gauge(a.power); arrow.visible = true; arrow.position.copy(V(0, .004, START + .32)); arrow.rotation.y = -a.aim; ball.position.copy(V(0, R, START - a.power * .12)); } else arrow.visible = false;
  const b = G.ball;
  if (b && G.mode === 'play') {
    if (!b.done) {
      step(b, dt); ball.position.copy(V(b.x, b.y, b.z)); ball.rotation.set(-b.spin, 0, 0);
      for (const e of b.ev.splice(0)) if (e.type !== 'over') snd.knock(e.type, e.v);
      snd.rumble(b.phase === 'lane' || b.phase === 'back' ? Math.abs(b.vz) : b.phase === 'board' ? Math.hypot(b.vx, b.vz) * 1.4 : 0);
      if (G.hot >= 2) burst(ball.position, 1, Math.random() < .5 ? '#ff7a1f' : '#ffd34d');
      if (b.done) landed(b);
    } else if ((G.wait -= dt) <= 0) { G.ball = null; gauge(0); if (G.vs && (G.n % 3 === 0 || G.n >= BALLS)) turnDone(); else if (G.n >= BALLS) finish(); else rest(); }
  }
  // lean in as the ball goes up, settle back for the next one
  const want = G.ball && G.ball.phase !== 'lane' && G.ball.phase !== 'back' ? 1 : 0; const c = G.camZ + (want - G.camZ) * Math.min(1, dt * 3.2); if (Math.abs(c - G.camZ) > 1e-4) { G.camZ = c; frameCam(c); }
  bulbs.forEach((m, i) => m.material.color.set((Math.floor(G.t * 7) + i) % 3 ? '#5a3a20' : '#fff2b0'));
  rims.forEach((m, i) => { const f = m.userData.flash || 0; if (f > 0) { m.userData.flash = f - dt * .8; m.material.emissive.set('#fff').multiplyScalar(Math.max(0, f) * (Math.sin(G.t * 30) > 0 ? 1 : .2)); } });
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t -= dt; s.v.y -= 3 * dt; s.m.position.addScaledVector(s.v, dt); if (s.t <= 0) { scene.remove(s.m); s.m.material.dispose(); sparks.splice(i, 1); } }
}
// the ball in your hand looks big, and shrinks to size as it leaves you
const draw = () => { if (ball.position.z > -1.9) ball.scale.setScalar(1 + Math.min(.8, (1.9 + ball.position.z) * .9)); else ball.scale.setScalar(1); R3.render(scene, cam); };
let last = performance.now(), manual = Q.has('test');
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!manual && !document.hidden) { tick(dt); if (G.mode !== 'over' && G.mode !== 'ad') draw(); } requestAnimationFrame(frame); }
Object.assign(G, { tick, draw, throwBall, title, newRack, finish, ball3: ball, step: (s) => { for (let t = 0; t < s; t += 1 / 60) tick(1 / 60); draw(); } });

window.Versus?.setup(4);

// Some hosts lay a small badge over the bottom corner. While one is there, the whole game sits above it.
setInterval(() => { const b = document.getElementById('nl-badge-frame'), h = b && b.offsetHeight ? Math.min(80, Math.max(54, b.offsetHeight)) + 'px' : '0px', a = $('#app'); if ((a.style.getPropertyValue('--foot') || '0px') !== h) { a.style.setProperty('--foot', h); size(); } }, 700);

rest(); hud(); size(); requestAnimationFrame(frame);
new ResizeObserver(size).observe($('#stage'));
title();   // one launch screen everywhere; the HiP film plays once, at the arcade door
