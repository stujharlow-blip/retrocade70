// The ballpark and the at-bat: read the pitch, pull the stick back, let go. The camera chases the ball to the machine.
import * as T from '../../lib/three.module.min.js';
import { V, lerp, clamp, toy, bat, baseball, glove, mix, track, vinyl, chrome } from './toy.js';
import { environment, park, bits, glow, WALL, HALF, ROWS } from './park.js';
import { TALK } from './talk.js';
const $ = q => document.querySelector(q), rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), snd = window.SOUND;
const cv = $('#cv'), ui = $('#ui'), c2 = ui.getContext('2d'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }), S = new T.Scene(), cam = new T.PerspectiveCamera(54, 1, .1, 320);
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; S.fog = new T.Fog('#1a1038', 60, 150);
let W = 0, H = 0, dpr = 1, cap = 2; // cap drops by itself on a phone that cannot keep up
function size() { const r = cv.parentElement.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(cap, devicePixelRatio || 1); R.setPixelRatio(dpr); R.setSize(W, H, false); ui.width = W * dpr; ui.height = H * dpr; cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', size);

let P, FX, ball, halo, you, pit, guards, ump, run = [], stick, sun, plateLight, dust, key;
export const TEAM = { name: 'Sandlot Sluggers', c1: '#1c56d6', c2: '#ffd23f', logo: 0 };
const THEM = { c1: '#7a1fa8', c2: '#ff7a1f' };
const G = { state: 'ready', t: 0, T: 0, slow: 1, freeze: 0, pull: 0, px: 0, aim: 0, held: false, full: 0, n: 0, shake: 0, fov: 54, mood: 0, celeb: 0, mode: 'title', view: 'title', level: 0, fresh: true, waiting: true, paused: false, viewT: 0 };
const idle = () => G.state === 'ready' || G.state === 'dig' || G.state === 'sign';

// Nine hitters, nine faces. The same toy maker, different paint.
const CAST = [{ sk: '#c98458', hair: '#2a1810', stache: true, black: true }, { sk: '#f0b98f', hair: '#c4501e' }, { sk: '#ffd2ac', hair: '#7a4a22', beard: true }, { sk: '#f1c79a', hair: '#1d1512', black: true }, { sk: '#8a5434', hair: '#1c1210', beard: true }, { sk: '#6b3f28', hair: '#140d0b', stache: true }, { sk: '#ffd9bd', hair: '#d8a13a', stache: true, black: true }, { sk: '#eebd8c', hair: '#15100e' }, { sk: '#ffcfb0', hair: '#d2582a', beard: true, black: true }];
function drop(f) { if (!f) return; S.remove(f.g); f.g.traverse(o => { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }); }
let wears = '';
export function batter(i, force) {
  const key = i + TEAM.c1 + TEAM.c2 + TEAM.name[0]; if (key === wears && !force) return; const suit = TEAM.c1 + TEAM.c2, was = wears.slice(1, 1 + suit.length); wears = key;
  drop(you); you = toy({ ...TEAM, ...CAST[i], num: i + 1, helmet: true, mark: (TEAM.name.trim()[0] || 'S').toUpperCase(), scale: 1.04 }); you.g.position.set(-1.42, 0, .15); you.g.rotation.y = Math.PI / 2; S.add(you.g); you.bat = bat(); you.g.add(you.bat);
  if (was !== suit) { run.forEach(drop); run = [1, 4, 6].map((n, k) => { const f = toy({ ...TEAM, ...CAST[n], helmet: true, mark: (TEAM.name.trim()[0] || 'S').toUpperCase(), scale: 1.25 }); f.g.traverse(o => { o.castShadow = false; }); f.g.visible = false; S.add(f.g); return f; }); }
}
// ---------- the umpire: calls the pitcher in, signals every pitch and holds up the count
const U = { idle: { hip: [0, .86, 0], yaw: 0, lean: .12, hl: [.34, .92, .3], hr: [-.34, .92, .3], fl: [.24, .1, 0], fr: [-.24, .1, 0], al: .3, ar: -.3, head: [0, .05] } };
Object.assign(U, { low: { ...U.idle, hip: [0, .56, -.05], lean: .5, hl: [.26, .62, .42], hr: [-.26, .62, .42], head: [0, -.25] }, play: { ...U.idle, lean: .02, hr: [-.24, 1.5, .8], hl: [.4, 1.05, .1], fr: [-.3, .1, .3], head: [0, -.05] }, strike: { ...U.idle, yaw: .35, lean: .05, tilt: -.12, hr: [-.98, 1.62, .2], hl: [.22, 1.15, .42], fl: [.36, .1, .1], head: [-.3, -.05] }, out: { ...U.idle, yaw: -.25, lean: -.02, hr: [-.42, 2.02, .32], hl: [.3, 1.0, .35], fr: [-.34, .3, .2], head: [0, -.1] }, sign: { ...U.idle, lean: -.03, hr: [-.98, 1.6, .25], hl: [.42, 1.0, .1], tilt: .06, head: [-.2, -.05] }, ball: { ...U.idle, tilt: .1, hl: [.92, 1.25, .2], hr: [-.4, .98, .15], head: [.5, .05] }, all: { ...U.idle, lean: -.1, hl: [.72, 1.95, .15], hr: [-.72, 1.95, .15], head: [0, -.18] } });
function umpire() {
  ump = toy({ c1: '#20242f', c2: '#7d8aa3', pants: '#59606f', sk: '#e8ae84', hair: '#8f8f96', stache: true, brow: 22, scale: 1.12 }); S.add(ump.g); ump.cur = U.idle; ump.x = 1.36; ump.spun = Math.PI; ump.g.rotation.y = Math.PI;
  const c = document.createElement('canvas'); c.width = 320; c.height = 224; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const sg = new T.Group(), pl = new T.Mesh(new T.PlaneGeometry(1, .7), new T.MeshStandardMaterial({ map: tx, roughness: .5, side: T.DoubleSide, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .35 })); pl.position.y = .56; const st = new T.Mesh(new T.CylinderGeometry(.03, .03, .5, 8), vinyl('#c58a50')); st.position.y = .06; sg.add(pl, st); sg.visible = false; ump.arm[1].e.add(sg); ump.sign = sg; ump.board = c; ump.tx = tx;
  ump.write = (b, k) => { const x = c.getContext('2d'); x.fillStyle = '#ffcf6b'; x.fillRect(0, 0, 320, 224); x.fillStyle = '#160c22'; x.fillRect(12, 12, 296, 200); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '150px "Alfa Slab One",serif'; x.fillStyle = '#5dffa4'; x.fillText(b, 92, 122); x.fillStyle = '#ffd23f'; x.fillText(k, 228, 122); x.fillStyle = '#fff6df'; x.fillRect(146, 108, 28, 14); tx.needsUpdate = true; };
  ump.act = (pose, face, secs, sign) => { ump.want = pose; ump.face = face; ump.left = secs; ump.sign.visible = !!sign; ump.kick(face ? 4 : 1, 3, 1.5); };
}
function umpStep(dt) {
  const away = G.state === 'wind' && G.t > .25 || G.state === 'pitch' || G.state === 'fly'; ump.left = (ump.left || 0) - dt; if (ump.left < 0) { ump.want = away ? 'low' : 'idle'; ump.face = 0; ump.sign.visible = false; }
  const was = ump.x; ump.x = damp(ump.x, away ? 3.7 : G.state === 'result' ? 1.02 : 1.36, away ? 7 : 16, dt); ump.spun = damp(ump.spun, ump.face ? .22 : Math.PI, 12, dt); ump.g.rotation.y = ump.spun; ump.g.position.set(ump.x, Math.abs(ump.x - was) > .012 ? Math.abs(Math.sin(G.T * 17)) * .16 : 0, .25);
  ump.cur = mix(ump.cur, U[ump.want || 'idle'], 1 - Math.exp(-16 * dt)); ump.pose(ump.cur); ump.look = ump.want === 'strike' || ump.want === 'out' || ump.want === 'play' || ump.want === 'all' ? 'shock' : ump.want === 'sign' ? 'smug' : 'calm'; ump.step(dt); ump.g.visible = G.shot === 'bat' && G.mode === 'play';
}
// ---------- your runners
const PATH = [[5, -9], [0, -17.6], [-5, -9], [0, 0]];
function runners(dt) { run.forEach((f, i) => { const on = G.mode === 'play' && g.bases[i] != null && G.state !== 'result'; f.g.visible = on; if (!on) return; const k = G.fly && G.state === 'fly' && G.fly.type !== 'pop' ? clamp(G.fly.t / 1.6) * .85 : 0, a = PATH[i], b = PATH[i + 1], w = G.T * 15 + i; f.g.position.set(lerp(a[0], b[0], k) + (i === 1 ? -.9 : 0) * (1 - k), .12 + (k ? Math.abs(Math.sin(w)) * .18 : 0), lerp(a[1], b[1], k) + .3); f.g.rotation.y = k ? Math.atan2(b[0] - a[0], b[1] - a[1]) : 0; f.look = k ? 'grit' : 'calm'; const s = k ? Math.sin(w) : 0; f.pose({ ...F0, yaw: s * .2, hl: [.36, 1.05, .35 - s * .4], hr: [-.36, 1.05, .35 + s * .4], fl: [.18, .1 + Math.max(0, s) * .3, s * .45], fr: [-.18, .1 + Math.max(0, -s) * .3, -s * .45] }); f.step(dt); }); }
// ---------- the wall gets meaner: pockets shrink, OUT pockets slide in, belts and gloves speed up
function setLevel(l) { if (l === G.level) return; G.level = l; const s = 1 - .05 * (l - 1), n = l < 2 ? 0 : l < 4 ? 1 : l < 6 ? 2 : 3, fill = (hits, at) => { const rest = 29.6 - hits.reduce((a, [, w]) => a + w, 0), o = n ? Math.max(2.3, rest / n) : 0, u = hits.slice(); for (let i = 0; i < n; i++) u.splice(at[i], 0, ['OUT', o]); return u; };
  P.set('low', fill([['1B', 5.4 * s], ['2B', 4.8 * s], ['1B', 5.4 * s], ['3B', 4.4 * s], ['1B', 5 * s], ['2B', 4.8 * s]], [1, 5, 4])); P.set('high', fill([['HR', 5.8 * s * s], ['2B', 5 * s], ['3B', 4.4 * s], ['HR', 5 * s * s], ['2B', 5 * s], ['1B', 4.6 * s]], [4, 1, 7])); P.slide('low', rnd(0, 20)); P.slide('high', rnd(0, 20)); }

function build() {
  environment(R, S); S.add(new T.HemisphereLight('#8f9dff', '#2b5a30', .55));
  sun = new T.DirectionalLight('#ffe3b0', 2.5); sun.position.set(9, 26, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 30, bottom: -30, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.target.position.set(0, 0, -17); S.add(sun, sun.target);
  plateLight = new T.SpotLight('#ffe9c4', 260, 26, .5, .6, 1.6); plateLight.position.set(3.5, 11, 6); plateLight.target.position.set(-.4, .6, 0); S.add(plateLight, plateLight.target);
  const back = new T.SpotLight('#59b4ff', 150, 24, .7, .8, 1.6); back.position.set(-7, 7, -7); back.target.position.set(-1.2, 1.2, 0); S.add(back, back.target);
  key = new T.SpotLight('#ffeed2', 0, 26, .6, .7, 1.6); key.position.set(2.5, 5, -7); key.target.position.set(-1.2, 1.3, 0); S.add(key, key.target);
  P = park(S); FX = bits(S);
  ball = baseball(.17); S.add(ball); halo = new T.Sprite(new T.SpriteMaterial({ map: glow(), color: '#fff1c8', transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .5 })); S.add(halo);
  batter(0); umpire();
  pit = toy({ ...THEM, sk: '#f0b98f', hair: '#c4501e', beard: true, num: 13, scale: 1.5, pants: '#efe7d6' }); pit.g.position.set(0, .26, -12); S.add(pit.g); pit.gl = glove(); pit.gl.scale.setScalar(.85); pit.arm[0].e.add(pit.gl); pit.look = 'smug';
  guards = [[-7.4, '#8a5434', '#241510', 0], [0, '#ffd2ac', '#d8a13a', 1], [7.4, '#d99a6c', '#5a2c18', 0]].map(([x, sk, hair, st], i) => { const f = toy({ ...THEM, sk, hair, stache: !!st, num: 20 + i, scale: 1.75, base: true }); f.g.position.set(x, 0, WALL + 7.4); S.add(f.g); f.gl = glove(); f.gl.scale.setScalar(1.5); f.arm[0].e.add(f.gl); f.x0 = x; f.x = x; f.lift = 0; f.ph = i * 2.1;
    f.spring = new T.Mesh(new T.TubeGeometry(new (class extends T.Curve { getPoint(t) { const a = t * Math.PI * 16; return V(Math.cos(a) * .26, t, Math.sin(a) * .26); } })(), 130, .035, 7), chrome()); f.spring.position.y = .2; f.g.add(f.spring); return f; });
  // the light that shows where you are aiming
  dust = new T.Mesh(new T.PlaneGeometry(5.4, 1).translate(0, .5, 0), new T.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); return new T.CanvasTexture(c); })(), color: '#ffe9a0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); dust.position.set(0, .3, WALL + 1.4); S.add(dust);
}

// ---------- poses. The batter faces the plate; +x in his own space points at the pitcher.
const Y = {
  stance: { hip: [0, .86, 0], yaw: -.12, lean: .16, tilt: 0, hl: [-.2, 1.5, .44], hr: [-.34, 1.42, .36], fl: [.42, .1, .06], fr: [-.42, .1, -.02], al: .5, ar: .1, head: [1.32, .05], az: -38, el: 68 },
  load: { hip: [-.16, .78, -.03], yaw: -.62, lean: .2, tilt: .06, hl: [-.5, 1.56, .28], hr: [-.62, 1.46, .16], fl: [.34, .42, .12], fr: [-.46, .1, -.02], al: .3, ar: .1, tl: .5, head: [1.36, .06], az: -14, el: 48 },
  stride: { hip: [.02, .78, 0], yaw: -.45, lean: .2, tilt: 0, hl: [-.38, 1.4, .36], hr: [-.5, 1.32, .24], fl: [.56, .1, .1], fr: [-.42, .1, -.02], al: .9, ar: .1, head: [1.3, .1], az: -72, el: 26 },
  hit: { hip: [.12, .8, .03], yaw: .75, lean: .18, tilt: -.1, hl: [.36, 1.16, .56], hr: [.26, 1.14, .6], fl: [.56, .1, .1], fr: [-.34, .14, .04], al: 1.1, ar: 1, tr: .7, head: [1.15, .22], az: 6, el: -8 },
  through: { hip: [.16, .84, .02], yaw: 1.5, lean: .04, tilt: -.1, hl: [.56, 1.5, .02], hr: [.6, 1.44, .14], fl: [.56, .1, .1], fr: [-.26, .2, .08], al: 1.3, ar: 1.3, tr: 1, head: [1.35, -.05], az: 132, el: 18 },
  finish: { hip: [.16, .86, .02], yaw: 1.9, lean: -.06, tilt: -.08, hl: [.36, 1.72, -.3], hr: [.46, 1.66, -.22], fl: [.56, .1, .1], fr: [-.22, .22, .1], al: 1.4, ar: 1.5, tr: 1.1, head: [1.4, -.22], az: 214, el: 30 }
};
const SW = .085, SWING = [[0, Y.stride], [SW * .55, mix(Y.stride, Y.hit, .45), 'in'], [SW, Y.hit, 'lin'], [SW + .1, Y.through, 'lin'], [SW + .3, Y.finish, 'out']];
const Q = { // pitcher faces home
  set: { hip: [0, .84, 0], yaw: 0, lean: .06, hl: [.12, 1.2, .42], hr: [-.06, 1.18, .4], fl: [.2, .1, 0], fr: [-.2, .1, 0], al: .2, ar: -.2, head: [0, .05] },
  kick: { hip: [-.06, .86, -.04], yaw: -.95, lean: -.04, hl: [.14, 1.4, .4], hr: [-.04, 1.36, .3], fl: [.1, .95, .5], fr: [-.18, .1, 0], al: -.5, ar: -.9, tl: .4, head: [-.05, .05] },
  cock: { hip: [.02, .72, .34], yaw: -.8, lean: .02, hl: [.62, 1.3, .62], hr: [-.72, 1.55, -.42], fl: [.2, .1, 1.05], fr: [-.2, .1, -.05], al: 0, ar: -1, head: [0, .05] },
  rel: { hip: [.04, .7, .58], yaw: .3, lean: .34, hl: [.42, .98, .7], hr: [-.4, 1.78, 1.02], fl: [.2, .1, 1.05], fr: [-.2, .2, -.1], al: 0, ar: 0, tr: .8, head: [0, .1] },
  end: { hip: [.06, .7, .66], yaw: .95, lean: .72, hl: [.5, .9, .3], hr: [.26, .66, 1.16], fl: [.2, .1, 1.05], fr: [-.42, .34, .3], al: 0, ar: 0, tr: .6, head: [0, -.35] }
};
const REL = 1.12, PITCHING = [[0, Q.set], [.5, Q.kick], [.86, Q.cock], [REL, Q.rel, 'in'], [REL + .26, Q.end, 'out'], [REL + 1.3, Q.set]];
const F0 = { hip: [0, .86, 0], yaw: 0, lean: .2, hl: [.34, 1.0, .55], hr: [-.4, 1.02, .42], fl: [.24, .1, 0], fr: [-.24, .1, 0], al: .3, ar: -.3, head: [0, .1] }, FUP = { hip: [0, .95, 0], yaw: 0, lean: -.05, hl: [.62, 2.1, .4], hr: [-.55, 1.6, .2], fl: [.2, .16, -.1], fr: [-.2, .1, -.3], al: 0, ar: 0, tl: .6, tr: .8, head: [0, -.4] }, FOWN = { ...F0, hl: [.84, 1.75, .3], hr: [-.7, 1.75, .1], lean: -.08 }, FSAD = { ...F0, hl: [.2, .72, .3], hr: [-.2, .72, .3], lean: .4, head: [0, .4] };
const JOY = { hip: [0, .9, 0], yaw: 0, lean: -.1, hl: [.62, 1.92, .1], hr: [-.62, 1.92, .1], fl: [.24, .1, 0], fr: [-.24, .1, 0], al: .4, ar: -.4, head: [0, -.12], az: 60, el: 70 };
function holdBat(f, p, bend = 0) { const a = p.az * Math.PI / 180, e = p.el * Math.PI / 180, d = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); const h = f.arm[1].e.position.clone().lerp(f.arm[0].e.position, .5); f.bat.position.copy(h).addScaledVector(d, -.12); f.bat.quaternion.setFromUnitVectors(V(0, 1, 0), d); f.bat.scale.set(1.12, 1.16, 1.12); return h; }

// ---------- pitches
const KINDS = [{ n: 'Fastball', T: .82, bx: 0, by: .1 }, { n: 'Changeup', T: 1.2, bx: .1, by: -.5 }, { n: 'Curveball', T: 1.05, bx: .95, by: -1.0 }, { n: 'Slider', T: .9, bx: -.8, by: -.25 }, { n: 'Heater', T: .68, bx: 0, by: .15 }];
function pitchAt(p, u) { // straight line plus a break that grows late
  const k = u * u * u; return V(lerp(p.from.x, p.to.x - p.bx, u) + p.bx * k, lerp(p.from.y, p.to.y - p.by, u) + p.by * k + Math.sin(Math.min(u, 1) * Math.PI) * .35, lerp(p.from.z, 0, u));
}
const ZX = .55, ZY = [.72, 1.86];
function newPitch(force = {}) { const L = G.level || 1, mix = [0, 0, 1, 2, ...(L > 1 ? [2, 3] : []), ...(L > 2 ? [3, 1] : []), ...(L > 3 ? [4] : [])], k = { ...KINDS[force.kind ?? mix[Math.floor(rnd(0, mix.length))]] }, isBall = force.ball ?? Math.random() < (g.balls > 2 ? .14 : g.strikes > 1 ? .34 : .26); k.T *= Math.max(.8, 1 - .03 * (L - 1)); const side = Math.random() < .5 ? -1 : 1, low = Math.random() < .5; const to = isBall ? (Math.random() < .5 ? V(side * rnd(.95, 1.15), rnd(.9, 1.6), 0) : V(rnd(-.3, .3), low ? .3 : 2.35, 0)) : V(rnd(-.34, .34), rnd(.92, 1.62), 0); return { ...k, to: force.to || to, ball: isBall, spin: rnd(18, 26) }; }

// ---------- the swing
// Pull sets power, slide sets direction, letting go sets the timing.
const AIM = 10.2;
function release(at = G.t) { if (!G.held) return; G.held = false; if (G.state !== 'pitch' && G.state !== 'wind') { G.swingT = null; return; } if (G.state === 'wind' && G.t < REL + .1) return; // too soon to count: the bat just relaxes
  if (G.swing) return; G.swing = { at, power: G.pull, aim: G.aim, tired: G.full > 1.3 }; $('#tip').classList.add('off'); snd.whoosh(.2 + G.pull * .35); }
function judge() { // called when the bat reaches the plate
  const s = G.swing, p = G.pitch, e = (s.at + SW - (REL + p.T)) * 1000, tap = s.power < .22, b = roster[g.up], wide = (.82 + .035 * b.contact) * (tap ? 1.3 : 1) * (s.tired ? .7 : 1) * (p.ball ? .6 : 1), a = Math.abs(e) / wide; s.e = e;
  s.q = a < 18 + b.power * 2.4 ? 'crushed' : a < 78 ? 'solid' : a < 125 ? (e < 0 ? 'topped' : 'under') : 'miss'; return s; }
// Work out the whole flight at contact, so nothing about it is decided later.
function launch(from) {
  const s = G.swing, drift = s.q === 'crushed' ? 0 : clamp(s.e / 66, -1.6, 1.6) * 3.4, x = clamp(s.aim * AIM + drift, -11.4, 11.4), f = { from: from.clone(), t: 0, x, q: s.q, tipped: false };
  if (s.q === 'topped') { f.type = 'ground'; f.row = 'low'; f.T = 1.75; f.y = 3.4; }
  else if (s.q === 'under') { f.type = 'pop'; f.T = 2.5; f.to = V(clamp(x * .45, -5, 5), 3.1, -9.2); f.g = 17; f.out = 'pit'; return f; }
  else { const high = s.power > .58; f.row = high ? 'high' : 'low'; f.type = high ? 'fly' : 'line'; f.T = high ? 2.15 : 1.25; f.g = high ? 19 : 8.5; f.y = ROWS[f.row].y + ROWS[f.row].h * .46; }
  // pockets are read where they stand: the belts stop at contact
  const u = P.at(f.row, x), lim = Math.max(0, HALF - .3 - u.w / 2), park = clamp(u.x, -lim, lim), pad = Math.min(1.2, u.w / 2 - .1); f.unit = u; f.x = clamp(x, u.x - u.w / 2 + pad, u.x + u.w / 2 - pad) + park - u.x; f.coast = park - u.x; // a pocket half behind the frame coasts into full view before the ball lands
  f.to = V(f.x, f.y, WALL - 1.2);
  // who can get there? A crushed ball cannot be held.
  const near = guards.map((g, i) => [Math.abs(g.x - f.x), i]).sort((a, b) => a[0] - b[0])[0]; f.who = near[1]; f.gap = near[0];
  f.box = u.k === 'OUT'; const reach = 1.75 + .09 * G.level; if (f.gap < reach) f.out = s.q === 'crushed' ? null : 'guard'; if (!f.out && f.gap < reach + 1.6) f.tip = true;
  return f; }
function flyAt(f, t) {
  const k = t / f.T; if (f.type === 'ground') { const z = lerp(f.from.z, WALL + .6, Math.pow(k, .92)), hop = Math.abs(Math.sin(Math.pow(k, .8) * Math.PI * 4.2)) * 2.3 * Math.pow(1 - clamp(k), 1.6); const y = .18 + P.ramp(z) + hop + clamp((k - .93) / .07) * 1.2; return V(lerp(f.from.x, f.x, k), lerp(f.from.y, y, clamp(k * 6)), z); }
  const vy = (f.to.y - f.from.y) / f.T + f.g * f.T / 2; return V(lerp(f.from.x, f.to.x, k), f.from.y + vy * t - f.g * t * t / 2, lerp(f.from.z, f.to.z, k)); }

const say = (a, b = '', cls = '', count) => { const m = $('#call'); m.className = 'call ' + cls; m.innerHTML = `<div><b>${a}</b>${b ? `<span>${b}</span>` : ''}${count ? `<p class="count"><i>${g.balls}<u>${g.balls === 1 ? 'ball' : 'balls'}</u></i><i>${g.strikes}<u>${g.strikes === 1 ? 'strike' : 'strikes'}</u></i></p>` : ''}</div>`; void m.offsetWidth; m.classList.add('on'); }, hush = () => $('#call').classList.remove('on');
let roster = E.newRoster(), rec = E.newRecords(), g = E.newGame(), shown = 0;
export const load = (game, r, c) => { g = game; roster = r; rec = c; shown = g.runs; };
export const hooks = { over: null, pitch: null };
function board() { if (!$('#runs')) return; $('#runs').textContent = shown; for (const [id, n, of] of [['b', g.balls, 3], ['s', g.strikes, 2], ['o', g.outs, 2]]) $('#' + id).innerHTML = Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); for (let i = 0; i < 3; i++) $('#d' + i).classList.toggle('on', g.bases[i] != null); P.base.forEach((m, i) => { m.material.emissiveIntensity = g.bases[i] != null ? 2.2 : 0; }); }
function score(what) { const ev = E.apply(g, roster, rec, what, { perfect: G.swing && G.swing.q === 'crushed' }); G.ev = ev; board(); if (hooks.pitch) hooks.pitch(ev, g); return ev; }

// Real baseball order: the batter digs in, the umpire calls "Play!", then the pitcher goes.
function dig() {
  $('#won').classList.remove('on');   const was = G.level, fresh = G.fresh; setLevel(E.levelFor(g.runs)); batter(g.up); tidy(); G.state = 'dig'; G.t = 0; G.dug = 0; G.quip = 9; G.fresh = false; G.digFor = fresh ? 1.75 : .8; you.look = 'grit'; board();
  if (fresh) { const b = roster[g.up], box = g.box[g.up], n = Object.keys(box); plate(`<b>${g.up + 1}</b><div>${String(b.name).replace(/[&<>]/g, '')}<span>${n.length ? 'Today: ' + n.join(', ').replace('HR', 'homer') : b.stats.ab ? `${b.stats.hr} homer${b.stats.hr === 1 ? '' : 's'}, ${b.stats.h} hit${b.stats.h === 1 ? '' : 's'}` : 'First time up'}</span></div>`);
    if (was && G.level > was) { TALK.go(['level']); say('LEVEL ' + G.level, 'New pockets, faster wall', 'gold low'); G.digFor = 2.6; } else if (b.name === E.NAMES[g.up] && Math.random() < .8) TALK.go(['n' + g.up, ...(Math.random() < .6 ? ['q' + g.up] : [])]); }
  else if (g.balls === 3 && g.strikes === 2) TALK.maybe('full', 1);
  if (fresh && g.outs === 2 && g.bases.every(x => x != null)) TALK.maybe('loaded', 1); else if (fresh && g.outs === 2) TALK.maybe('two', .6); }
function sign() { $('#won').classList.remove('on'); G.state = 'sign'; G.t = 0; ump.act('play', 0, .8); const first = G.loud !== g.up + ':' + g.outs + ':' + g.runs; G.loud = g.up + ':' + g.outs + ':' + g.runs; if (first) TALK.ump('uplay'); shout('PLAY!'); unplate(); hush(); }
const plate = h => { const e = $('#plate'); if (e) { e.innerHTML = h; e.classList.add('on'); } }, unplate = () => { const e = $('#plate'); if (e) e.classList.remove('on'); }, shout = t => { const e = $('#shout'); if (e) { e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); } };
const tidy = () => { G.swing = null; G.fly = null; G.sw = 0; G.shot = 'bat'; key.intensity = 0; P.mode = 'idle'; G.mood = 0; you.g.rotation.y = Math.PI / 2; you.g.position.set(-1.42, 0, .15); you.bat.visible = true; guards.forEach(k => { k.own = k.sad = false; k.look = 'calm'; k.spin = 0; }); };
function next() { G.state = 'wind'; G.t = 0; G.swing = null; G.fly = null; G.pitch = newPitch(G.force || {}); G.force = null; G.slow = 1; G.mood = 0; G.result = null; P.mode = 'idle'; G.full = 0; G.shot = 'bat'; key.intensity = 0; you.look = 'calm'; you.g.rotation.y = Math.PI / 2; you.g.position.set(-1.42, 0, .15); you.bat.visible = true; you.flip = null; pit.look = 'smug'; guards.forEach(f => { f.look = 'calm'; f.own = f.sad = false; f.spin = 0; }); ball.visible = true; ball.scale.setScalar(.17); hush(); shown = g.runs; board(); }
function finish(what) { // the ball has reached a pocket or a glove
  const f = G.fly, ev = score(what); G.state = 'result'; G.t = 0; G.result = what; const runs = ev.scored.length, plus = runs ? `+${runs} run${runs > 1 ? 's' : ''}` : '';
  const why = { crushed: 'Crushed it', solid: Math.abs(G.swing.e) < 40 ? 'Solid contact' : G.swing.e < 0 ? 'A touch early' : 'A touch late', topped: 'Early: rolled over it', under: 'Late: got under it' }[f.q];
  if (what === 'HR') { TALK.go(runs === 4 ? ['slam', 'slam2'] : ['HR', 'HR2']); say(runs === 4 ? 'GRAND SLAM' : 'HOME RUN', plus || why, 'gold'); P.mode = 'jackpot'; G.mood = 1; G.wait = 4.9; snd.roar(); snd.charge(); G.shake = .8; f.unit.g.userData.hot = 4; you.look = 'joy'; FX.coins(V(f.x, f.unit.g.position.y - 1, WALL + 1), 34); guards.forEach(k => { k.look = 'shock'; k.sad = true; k.kick(rnd(-9, 9), rnd(-9, 9), 9); }); }
  else if (/B$/.test(what)) { TALK.go(f.tip ? ['tip', 'tip2'] : [what, ...(Math.random() < .6 ? [what + '2'] : [])]); say({ '1B': 'SINGLE', '2B': 'DOUBLE', '3B': 'TRIPLE' }[what], [f.tip ? 'Off the glove!' : why, plus].filter(Boolean).join(' · ')); G.mood = .55; G.wait = 2.5; snd.cheer(.7); snd.ding(+what[0]); f.unit.g.userData.hot = 1.6; FX.spark(V(f.x, f.y, WALL + 1.4), 40, 10, '#ffe08a'); if (f.tip) guards[f.who].look = 'shock'; guards[f.who].sad = true; }
  else if (!f.out) { TALK.go(['outp', ...(Math.random() < .5 ? ['catch2'] : [])]); say('OUT', 'Dropped in an OUT pocket', 'bad'); G.wait = 2.3; P.mode = 'dim'; snd.buzz(); snd.aww(); f.unit.g.userData.hot = 1.2; }
  else { TALK.go(f.type === 'ground' ? ['gnd', ...(Math.random() < .6 ? ['gnd2'] : [])] : f.type === 'pop' ? ['catch', 'pop2'] : ['catch', ...(Math.random() < .65 ? ['catch2'] : [])]); say(f.type === 'ground' ? 'OUT' : 'CAUGHT', f.type === 'ground' ? 'Early: grounder scooped up' : f.q === 'solid' ? 'Hit right at the fielder' : why, 'bad'); G.wait = 2.3; P.mode = 'dim'; snd.mitt(); snd.aww(); if (f.out === 'guard') { const k = guards[f.who]; k.own = true; k.look = 'joy'; k.kick(5, -7, 3); } else { pit.look = 'joy'; pit.kick(3, -6, 2); } }
  if (ev.cards.length && hooks.card) { G.pop = [G.T + 1.1, ev.cards]; G.wait += 1.5; } G.fresh = true; G.shot = 'wall';
}
function called(what) {
  score(what); G.state = 'result'; G.t = 0; G.wait = 1.95; G.result = null; const ev = G.ev, s = G.swing, chase = s && G.pitch.ball, why = s ? (chase ? 'Chased a ball' : s.e < 0 ? 'Too early' : 'Too late') : G.pitch.n, T2 = s ? [chase ? 'chase' : s.e < 0 ? 'early' : 'late'] : [];
  if (ev.what === 'walk') { say('WALK', 'Ball four, take your base'); ump.act('ball', 1, 1.9); TALK.ump('ubbb'); TALK.maybe('walk', 1, .7); G.fresh = true; G.wait = 2.2; snd.cheer(.5); }
  else if (ev.what === 'strikeout') { say('STRUCK OUT', why, 'bad'); pit.look = 'joy'; pit.kick(6, 6, 6); snd.buzz(); ump.act('out', 1, 2); shout("YOU'RE OUT!"); TALK.ump('uout3'); TALK.go(Math.random() < .7 ? ['so', 'so2'] : ['so', ...T2], 1.1); G.fresh = true; G.wait = 2.6; }
  else { const ball = what === 'ball', c = `c${g.balls}${g.strikes}`; say(ball ? 'BALL' : s ? 'MISSED IT' : 'STRIKE', why, ball ? '' : 'bad', true); ump.write(g.balls, g.strikes); ump.act(ball ? 'ball' : 'strike', 1, .6); G.count = .6; shout(ball ? 'BALL!' : 'STRIKE!');
    if (!ball && g.strikes === 1 && !g.balls) TALK.ump('us1'); else { TALK.ump(ball ? 'ubbb' : 'ustrike'); TALK.ump(c, .75); }
    if (s) TALK.go([...(Math.random() < .5 ? ['whiff'] : []), ...T2], 1.5); else TALK.maybe(ball ? 'ball' : 'take', ball ? .4 : .5, 1.5); }
  if (s) you.look = 'shock'; snd.mitt(); G.shot = 'bat'; $('#call').classList.add('low'); }

// ---------- one tick of the world
const home = { p: V(-.12, 2.75, 7.9), l: V(-.3, 3.3, -14) }, cp = home.p.clone(), cl = home.l.clone();
function tick(raw) {
  raw = Math.min(raw, .05); TALK.step(raw); if (G.mode !== 'play') return stage(raw); if (G.paused) return; G.T += raw; if (G.pop && G.T > G.pop[0]) { hooks.card(G.pop[1]); G.pop = null; } if (!G.on && (G.startIn -= raw) <= 0) G.on = true; let dt = raw; if (G.freeze > 0) { G.freeze -= raw; dt = raw * .03; } dt *= G.slow; G.t += dt; const t = G.t, T0 = G.T;
  // the stick
  if (!G.held) { G.pull = damp(G.pull, 0, G.swing ? 40 : 14, raw); } else if (G.pull > .9) G.full += raw; else G.full = Math.max(0, G.full - raw * 2);
  dust.material.opacity = damp(dust.material.opacity, G.held && !G.swing && G.pull > .08 ? .34 : 0, 12, raw); const hi = G.pull > .58, rw = ROWS[hi ? 'high' : 'low']; dust.position.set(G.aim * AIM, rw.y, WALL + 1.3); dust.scale.set(1, rw.h, 1);
  if (idle() || G.state === 'wind' || G.state === 'pitch') { P.slide('low', dt * .5 * (1 + G.level * .3)); P.slide('high', -dt * .62 * (1 + G.level * .3)); }
  umpStep(dt); runners(dt); if (G.count > 0 && (G.count -= dt) <= 0 && G.state === 'result') ump.act('sign', 1, 1.5, true);
  // pitcher
  const pt = G.state === 'wind' || G.state === 'pitch' ? t : idle() ? 0 : G.pt = (G.pt || REL + .5) + dt; if (G.state !== 'result' && G.state !== 'fly') G.pt = pt; let pp = track(PITCHING, G.pt); if (G.fly && G.fly.out === 'pit' && G.fly.t > .6) { pp = mix(pp, FUP, clamp((G.fly.t - 1.7) * 3)); pp.head = [0, -.55]; const k = clamp((G.fly.t - .5) / 1.6); pit.g.position.x = lerp(0, G.fly.to.x - .93, k * k * (3 - 2 * k)); pit.g.position.z = lerp(-12, G.fly.to.z - .6, k); } else if (G.state === 'wind') pit.g.position.set(0, .26, -12);
  if (idle()) pp = { ...pp, hip: [0, .84 + Math.sin(T0 * 2.2) * .015, 0] }; pit.pose(pp); pit.step(dt); pit.g.updateMatrixWorld(true);
  const hand = () => pit.arm[1].e.getWorldPosition(V()).add(V(0, .12, .16));
  if (idle() || G.state === 'wind') { ball.visible = true; ball.scale.setScalar(.2); ball.position.copy(hand()); if (G.state === 'wind' && t >= REL) { G.state = 'pitch'; G.pitch.from = hand(); snd.whoosh(.12); } }
  // batter
  let yp; const s = G.swing; if (s && !idle()) { const k = G.state === 'wind' || G.state === 'pitch' ? t - s.at : G.sw = (G.sw || 0) + dt; if (G.state === 'wind' || G.state === 'pitch') G.sw = k; yp = track(SWING, k); if (k < .05) you.look = 'grit'; } else { const sway = Math.sin(T0 * 3.1) * .02; yp = mix(Y.stance, Y.load, clamp(G.pull * 1.15)); yp = { ...yp, hip: [yp.hip[0] + sway, yp.hip[1] + Math.abs(sway) * .5, yp.hip[2]], az: yp.az + Math.sin(T0 * 5) * 3 * (1 - G.pull) + (G.full > 1.3 ? Math.sin(T0 * 60) * 3 : 0), yaw: yp.yaw + G.aim * .16 }; if (G.state === 'dig') { const d = t * 9, on = clamp(t * 4) * clamp((G.digFor - t) * 3, 0, 1); yp.fr = [yp.fr[0] + Math.sin(d) * .1 * on, yp.fr[1] + Math.max(0, Math.cos(d)) * .12 * on, yp.fr[2]]; yp.az += Math.sin(t * 7) * 16 * on; yp.hip = [yp.hip[0], yp.hip[1] - .05 * on, yp.hip[2]]; if (on && Math.floor(d / 6.28) > G.dug) { G.dug++; FX.spark(V(-1.4, .15, .65), 6, 2, '#6b3d1c'); snd.mitt && snd.scuff && snd.scuff(); } } you.look = G.pull > .5 || G.state === 'dig' ? 'grit' : 'calm'; }
  if (G.shot === 'hero') hero(dt, raw); else { you.pose(yp); if (you.bat.visible) holdBat(you, yp); }
  you.step(dt);
  // the pitch on its way
  if (G.state === 'pitch') { const p = G.pitch, u = (t - REL) / p.T, b = pitchAt(p, u); ball.position.copy(b); ball.rotation.x -= p.spin * dt; if (p.bx) ball.rotation.z += p.bx * 20 * dt; const near = clamp((u - .1) / .9); ball.scale.setScalar(lerp(.2, .155, near));
    if (s && !s.q && t >= s.at + SW) { judge(); if (s.q !== 'miss') { // contact: everything stops for a beat
        const c = pitchAt(p, clamp(u, .86, 1.1)); ball.position.copy(c); G.fly = launch(c); G.state = 'fly'; G.t = 0; G.pt = t; const big = s.q === 'crushed' ? 1 : s.q === 'solid' ? .6 : .25; G.freeze = .06 + big * .11; G.shake = .25 + big * .75; G.punch = big; snd.crack(big > .5 && s.power > .5 || big === 1); FX.spark(c, 8 + big * 16, 6 + big * 9, big === 1 ? '#b98a30' : '#8a8a96'); you.kick(-6 * big - 2, 7 * big + 2, 1.5); G.flash = big; } }
    if (G.state === 'pitch' && u > 1.16) { ball.visible = false; you.kick(1, 0, 0); called(s ? 'whiff' : p.ball ? 'ball' : 'strike'); } }
  // the hit: follow the flight to its pocket or glove
  const f = G.fly; if (f && G.state === 'fly') { if (!f.told) { f.told = 1; TALK.go([f.type === 'pop' ? 'pop' : f.type === 'ground' ? 'none' : f.type]); } const was = f.t; f.t += dt; if (f.coast) { const e = q => 1 - Math.pow(1 - clamp(q / (f.T * .6)), 2); P.slide(f.row, f.coast * (e(f.t) - e(was))); } const kid = guards[f.who]; let end = f.T; const ct = f.type === 'ground' ? f.T * .845 : f.T * .872; if (f.out === 'guard') end = ct;
    const pos = flyAt(f, Math.min(f.t, end)); if (f.tip && f.t > ct && !f.tipped) { f.tipped = true; FX.spark(pos, 26, 8, '#ffb15c'); snd.mitt(); kid.kick(rnd(-8, 8), -8, 3); G.freeze = .05; } if (f.tipped) { const k = clamp((f.t - ct) / (f.T - ct)); pos.y += Math.sin(k * Math.PI) * 1.1; }
    ball.position.copy(pos); ball.rotation.x += 22 * dt; ball.scale.setScalar(damp(ball.scale.x, f.type === 'pop' ? .24 : .34, 3, dt)); G.trail = (G.trail || 0) + dt; if (G.trail > .02) { G.trail = 0; FX.spark(pos, 1, .3, f.q === 'crushed' ? '#7a3c0c' : '#3c4c66'); } if (f.q === 'crushed' && Math.random() < .25) FX.spark(pos, 1, 1.4, '#a8893c');
    const left = end - f.t; G.slow = f.type !== 'pop' && left < .3 && left > 0 ? damp(G.slow, .34, 14, raw) : damp(G.slow, 1, 9, raw); if (f.t > f.T * .35 && !f.ooh && f.type === 'fly') { f.ooh = 1; snd.ooh(); } G.mood = clamp(f.t / f.T) * .4;
    if (f.t >= end) { G.slow = 1; finish(f.out ? 'OUT' : f.unit.k); } }
  if (G.state === 'result') { const t = G.t; G.slow = damp(G.slow, 1, 6, raw); if (f && !f.out) { const u = f.unit, fl = u.g.position.y + u.g.userData.floor + .36, k = t, y = Math.max(fl, f.y - 13 * k * k + (k > .5 ? 0 : 0)), b = k > .55 ? Math.abs(Math.sin((k - .55) * 9)) * Math.exp(-(k - .55) * 4) * 1.1 : 0; ball.position.set(f.x, y + b, lerp(WALL - 1.2, WALL - .9, clamp(k))); ball.scale.setScalar(.36); }
    if (f && f.out) { const h = f.out === 'pit' ? pit : guards[f.who]; h.g.updateMatrixWorld(true); ball.position.copy(h.arm[0].e.localToWorld(V(0, .12, .2))); }
    if (G.result === 'HR') party(dt); if (shown < g.runs && t > .7 + (shown - (g.runs - G.ev.scored.length)) * .45) { shown++; board(); snd.coin(); $('#runs').classList.remove('pop'); void $('#runs').offsetWidth; $('#runs').classList.add('pop'); }
    if (t > G.wait && g.over && !G.endShown) { G.endShown = true; G.wait = t + 2.8; if (G.result === 'HR' && !G.manual) G.celeb++; G.fly = null; G.swing = null; G.sw = 0; G.result = 'END'; G.shot = 'bat'; key.intensity = 0; P.mode = 'idle'; you.look = 'calm'; cut(); TALK.go([rec.games > 1 && g.runs > 0 && g.runs >= rec.best ? 'record' : g.runs > 9 ? 'endhi' : g.runs > 4 ? 'endmid' : g.runs ? 'endlo' : 'end0'], .5); ump.act('all', 1, 3); say('THREE OUTS', `You scored ${g.runs}`, 'low'); }
    else if (t > G.wait) { G.endShown = false; if (G.result === 'HR' && !G.manual) G.celeb++; if (g.over) { if (hooks.over) { hush(); return hooks.over(g); } g = E.newGame(); shown = 0; } G.state = 'ready'; G.t = 0; P.mode = 'idle'; G.shot = 'bat'; key.intensity = 0; G.fly = null; G.swing = null; G.sw = 0; you.g.rotation.y = Math.PI / 2; you.g.position.set(-1.42, 0, .15); you.bat.visible = true; you.look = 'calm'; guards.forEach(k => { k.own = k.sad = false; k.look = 'calm'; }); hush(); shown = g.runs; board(); cut(); } }
  else if (G.state === 'ready' && t > .15 && G.on) dig();
  else if (G.state === 'dig') { if (G.waiting && t > 1.2) { tip('Ready? Touch the stick'); G.quip -= dt; if (G.quip < 0) { G.quip = 14; TALK.maybe('idle', 1); } if (G.held) { G.waiting = false; tip(''); } } if (!G.waiting && t > G.digFor) sign(); }
  else if (G.state === 'sign' && t > .5) next();
  // fielders: patrol, chase, spring, catch or fumble
  guards.forEach((k, i) => { const mine = f && f.who === i && f.row && (G.state === 'fly' || G.state === 'result'), live = G.state === 'fly', T1 = f ? (f.type === 'ground' ? f.T * .845 : f.T * .872) : 0; let want = k.x0 + Math.sin(T0 * (.5 + .06 * G.level) + k.ph) * (1.4 + .3 * G.level), lift = 0, up = 0;
    if (f && f.row) { want = k.x; if (mine) { want = f.out || f.tip ? f.x - (f.type === 'ground' ? .5 : f.out ? 1.08 : Math.sign(f.x - k.x || 1) * .4 + 1.08) : k.x + Math.sign(f.x - k.x) * 2.2; const kk = clamp((f.t - T1 + .42) / .42); up = f.type === 'ground' ? 0 : kk * kk * (3 - 2 * kk); const top = f.y + (f.row === 'high' ? .9 : .4) - 4.35; lift = Math.max(0, top) * up; if (!f.out && !f.tip) lift *= .55; if (G.state === 'result') { const q = G.t; up = Math.max(0, 1 - q * 1.6); lift *= up; if (!f.out) want = f.x + (k.x < f.x ? -1 : 1) * 4.6; } } }
    const vx = clamp((want - k.x) * (mine ? 7 : 2), -9, 9); k.vx = damp(k.vx || 0, vx, 9, dt); k.x += k.vx * dt; k.g.position.x = k.x; k.lift = damp(k.lift, lift, 22, dt); let ps = mix(F0, FUP, up); if (mine && f.type === 'ground' && live) ps = { ...F0, lean: .5, hip: [0, .7, 0], hl: [.3, .5, .9], head: [0, .3] }; if (k.own) ps = mix(ps, FOWN, clamp(G.t * 4)); else if (k.sad && G.state === 'result') ps = mix(ps, FSAD, clamp(G.t * 2 - .6)); if (f && live && !mine) ps = { ...ps, head: [clamp((f.x - k.x) * -.08, -.8, .8), -.3] };
    ps.tilt = -k.vx * .035; k.pose(ps); k.body.position.y = .32 + k.lift / 1.75; k.spring.scale.y = Math.max(.12, k.lift / 1.75 + .3); if (Math.abs(k.vx) > 3) k.kick(0, k.vx * dt * 6); k.step(dt); });
  P.step(dt, G.mood); FX.step(dt); const eyeAt = .92 - .055 * roster[g.up].eye, blue = G.state === 'pitch' && G.pitch.ball && (t - REL) / G.pitch.T > eyeAt; halo.position.copy(ball.position); halo.visible = ball.visible; const hs = blue ? 1.7 : G.state === 'fly' ? (f.q === 'crushed' ? 2.2 : 1.4) * clamp(.35 + f.t * 3) : .75; halo.scale.setScalar(hs); halo.material.color.set(f && f.q === 'crushed' ? '#ffab3d' : blue ? '#1f8dff' : '#fff1c8');
  camera(raw, dt);
}
function party(dt) { const t = G.t, n = G.celeb % 3; G.fw = (G.fw || 0) - dt; if (G.shot === 'wall' && t > 1.1 && n !== 2) { G.shot = 'hero'; G.heroT = 0; cut(); } if (G.fw < 0) { G.fw = n === 2 ? .2 : .34; const col = ['#ff5c8a', '#ffd23f', '#4cc9f0', '#80ed99'][Math.floor(rnd(0, 4))]; if (G.shot === 'hero') FX.firework(V(rnd(-7, 5), rnd(4, 9), rnd(9, 13)), col); else FX.firework(V(rnd(-11, 11), rnd(17, 29), WALL + rnd(4, 8)), col); } if (Math.random() < dt * 30) FX.confetti(G.shot === 'hero' ? V(-1, 6, 0) : V(0, 24, WALL + 12), 2, G.shot === 'hero' ? 4 : 11); if (n === 2) guards.forEach((k, i) => { k.spin = (t > .6 ? (t - .6) * 9 : 0) * (i % 2 ? 1 : -1); if (Math.random() < dt * 5) k.kick(rnd(-4, 4), rnd(-4, 4), 5); }); }
// two celebrations at the plate: the flip, and the strut
function hero(dt) { G.heroT += dt; key.intensity = 190; const t = G.heroT, n = G.celeb % 3; you.look = n ? 'smug' : 'joy'; if (Math.random() < dt * 6) you.kick(rnd(-3, 3), rnd(-3, 3), rnd(0, 2));
  if (n === 0) { you.g.rotation.y = Math.PI * .93; const hop = Math.abs(Math.sin(t * 6.2)) * .34; you.g.position.y = t > .5 ? hop : 0; const p = mix({ ...Y.stance, head: [0, 0], yaw: 0, az: 20, el: 40, hl: [.2, 1.3, .5], hr: [.06, 1.24, .5] }, JOY, clamp((t - .15) * 5)); p.fl = [.26, .1, 0]; p.fr = [-.26, .1, 0]; you.pose(p); if (t < .3) holdBat(you, p); else { const q = t - .3; you.bat.position.set(.7 + q * .35, 1.9 + 5.4 * q - 5 * q * q, .2); you.bat.rotation.set(0, 0, q * 15); you.bat.visible = you.bat.position.y > -.4; } }
  else { const w = t * 8.5; you.g.rotation.y = Math.PI * .86; you.g.position.set(-1.42 + t * .28, Math.abs(Math.sin(w)) * .1, .15 - t * .55); const a = Math.sin(w), p = { hip: [a * .06, .86, 0], yaw: a * .25, lean: -.16, tilt: a * .1, hl: [.52, 1.12 + a * .2, .28 - a * .3], hr: [-.34 + Math.cos(t * 13) * .24, 2.12, .1 + Math.sin(t * 13) * .24], fl: [.18, .1 + Math.max(0, a) * .38, a * .4], fr: [-.18, .1 + Math.max(0, -a) * .38, -a * .4], al: .3, ar: -.3, head: [a * .2, -.15] }; you.pose(p); you.bat.visible = false; } }

let at0 = null; let jump = true; const cut = () => { jump = true; };
function camera(raw, dt) {
  const f = G.fly; let p = home.p.clone(), l = home.l.clone(), k = 7, fov = 54;
  if (G.shot === 'hero') { const t = G.heroT; p.set(.55 - t * .12, 1.5 + t * .05, -4.7 + t * .12); l.set(-1.25, 2.12, .2); if (G.celeb % 3 === 1) { p.set(.5 + t * .2, 1.35, -5.2 - t * .5); l.set(-1.2 + t * .28, 2.1, .1 - t * .5); } fov = 46; k = 20; }
  else if (f && G.state === 'fly') { const b = ball.position, q = clamp(f.t / f.T), e = q * q * (3 - 2 * q); if (f.type === 'ground') { const past = clamp((b.z + 22) / 18); p.set(lerp(home.p.x, b.x * .75 + past * 2.6, clamp(q * 2.2)), 2.7 + Math.sin(past * Math.PI) * 2.6 - e * .5, Math.max(b.z + lerp(7.9, 11, e), WALL + 17)); l.set(b.x, b.y * .5 + 1.2, b.z - 5); k = 6; } else if (f.type === 'pop') { p.set(b.x * .4 + .4, 3.2 + b.y * .16, 6.2 - e * 3); l.set(b.x * .8, b.y * .8 + .8, b.z - 1); k = 5; } else { const back = lerp(6.6, 13.5, e); p.set(lerp(home.p.x, b.x * .72, clamp(q * 2)), lerp(2.7, b.y + 1.6 - e * 1.4, clamp(q * 2.4)), Math.max(b.z + back, WALL + 16)); l.set(lerp(b.x * .6, f.unit ? f.unit.x : f.x, e), lerp(b.y * .75 + 1, f.y + .4, e), lerp(b.z - 12, WALL, e)); k = lerp(3, 7, clamp(q * 3)); } fov = lerp(58, 50, e); }
  else if (G.shot === 'wall' && f) { const w = clamp(G.t / 1.4); if (f.out === 'pit') { p.set(f.to.x + .8, 3, -2.8); l.set(f.to.x, 2.9, -10); fov = 48; } else if (G.result === 'HR' && G.celeb % 3 === 2) { const z = clamp((G.t - .7) / 1.4), e = z * z * (3 - 2 * z); p.set(f.x * lerp(.75, .1, e), lerp(f.y + .8, 9, e), WALL + lerp(15, 40, e)); l.set(f.x * (1 - e), lerp(f.y + .3, 14.6, e), WALL); fov = lerp(50, 56, e); } else { const yy = f.out ? guards[f.who].body.getWorldPosition(V()).y + 3 : f.y - .2; const gx = f.out ? guards[f.who].x + .35 : lerp(f.unit.x, f.x, .25); p.set(gx * (f.out ? .96 : .9), yy + 1, WALL + (f.out ? 17 : 15.5) - w * 1.4); l.set(gx, yy, WALL + (f.out ? 6 : 0)); fov = 48; } k = 5; }
  else { p.z -= G.pull * .25; fov = 54 - G.pull * 1.5; const b = ball.position; if (G.state === 'pitch') l.x += b.x * .06; }
  for (const m of [pit, ...guards]) m.g.visible = !(f && !idle() && m.g.position.distanceTo(cp) < (m === pit ? 5.5 : 4.5) && f.out !== 'pit');
  if (jump) { cp.copy(p); cl.copy(l); G.fov = fov; jump = false; } else { const q = 1 - Math.exp(-k * raw); cp.lerp(p, q); cl.lerp(l, q); G.fov = lerp(G.fov, fov, q); }
  G.shake = Math.max(0, G.shake - raw * 2.6); G.punch = Math.max(0, (G.punch || 0) - raw * 5); G.flash = Math.max(0, (G.flash || 0) - raw * 7); const s = G.shake * G.shake * .22; cam.position.set(cp.x + Math.sin(G.T * 71) * s, cp.y + Math.sin(G.T * 83 + 1) * s, cp.z); cam.lookAt(cl.x + Math.sin(G.T * 64) * s, cl.y, cl.z); cam.rotation.z += Math.sin(G.T * 57) * s * .12; cam.fov = G.fov - G.punch * 7; cam.updateProjectionMatrix(); }

// ---------- title and menus: the same toys, posed for the camera
const PROUD = { hip: [0, .88, 0], yaw: .12, lean: -.04, tilt: 0, hl: [.2, 1.28, .5], hr: [.06, 1.2, .5], fl: [.26, .1, .1], fr: [-.26, .1, 0], al: .4, ar: -.4, head: [0, 0], az: 20, el: 44 };
const VIEW = { boot: [[0, 23.4, -21], [0, 23.4, -40], 50], title: [[0, 8, 9], [0, 10.6, -40], 56], hero: [[0, 1.75, 2.3], [0, .55, -2], 50], close: [[0, 1.9, 1.5], [0, 1.0, -2], 50] };
export function view(name, fast) { G.view = name; G.viewT = 0; if (fast) cut(); }
function stage(raw) {
  G.T += raw; G.viewT += raw; const t = G.viewT, T0 = G.T, v = VIEW[G.view] || VIEW.hero, menu = G.view === 'hero' || G.view === 'close'; P.slide('low', raw * .7); P.slide('high', -raw * .9); ball.visible = halo.visible = false; dust.material.opacity = 0; ump.g.visible = false; run.forEach(f => { f.g.visible = false; }); pit.g.visible = !menu; you.g.visible = menu; key.intensity = 0; guards.forEach(k => { k.g.visible = true; k.x = k.x0 + Math.sin(T0 * .8 + k.ph) * 2; k.g.position.x = k.x; k.pose(F0); k.body.position.y = .32; k.spring.scale.y = .3; k.step(raw); });
  if (menu) { you.g.position.set(0, 0, -2); you.g.rotation.y = Math.sin(T0 * .7) * .22; const p = { ...PROUD, hip: [Math.sin(T0 * 2) * .03, .88 + Math.sin(T0 * 4) * .012, 0], az: 20 + Math.sin(T0 * 2) * 6 }; you.bat.visible = true; you.look = G.face || 'smug'; you.pose(p); holdBat(you, p); if (Math.floor(T0 / 2.3) !== Math.floor((T0 - raw) / 2.3)) you.kick(rnd(-3, 3), rnd(-3, 3), 1); you.step(raw); plateLight.target.position.set(0, 1.4, -2); } else { pit.g.position.set(0, .26, -12); pit.pose(Q.set); pit.step(raw); }
  P.mode = G.view === 'boot' ? 'dim' : G.view === 'title' && t < 2.6 ? 'jackpot' : 'idle'; P.step(raw, G.view === 'title' && t < 3 ? .8 : .1); FX.step(raw); const p = V(...v[0]), l = V(...v[1]); if (G.view === 'title') { p.x = Math.sin(T0 * .3) * 1.2; }
  if (jump) { cp.copy(p); cl.copy(l); G.fov = v[2]; jump = false; } else { const q = 1 - Math.exp(-(G.view === 'title' ? 1.7 : 6) * raw); cp.lerp(p, q); cl.lerp(l, q); G.fov = lerp(G.fov, v[2], q); } cam.position.copy(cp); cam.lookAt(cl); cam.fov = G.fov;
  // In menus the toy stands exactly in the gap the page leaves for it: whole if there is room, head and shoulders if not.
  const gap = menu && document.querySelector('.space'), b = gap && gap.getBoundingClientRect(), top = b && cv.getBoundingClientRect().top; if (b && b.height > 60) { const h = b.height - 14, bust = h < 250, lo = bust ? 1.0 : 0, span = bust ? 2.3 : 3.2, d = span * H / 2 / Math.tan(G.fov * Math.PI / 360) / h; cam.position.set(0, lo + span / 2, -2 + d); cam.lookAt(0, lo + span / 2, -2); cam.setViewOffset(W, H, 0, H / 2 - (b.top - top + b.height / 2), W, H); } else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); if (gap && b.height <= 60) you.g.visible = false; }
// Step onto the field: the camera sweeps down to the plate and the umpire opens the game.
export function start(first) { cam.clearViewOffset(); G.mode = 'play'; G.on = false; you.g.visible = pit.g.visible = true; plateLight.target.position.set(-.4, .6, 0); G.state = 'ready'; G.t = 0; G.fresh = true; G.waiting = true; G.paused = false; G.endShown = false; G.held = false; at0 = null; G.pull = 0; setLevel(E.levelFor(g.runs)); batter(g.up); tidy(); hush(); unplate(); tip(''); shown = g.runs; board(); cp.set(0, 9, -8); cl.set(0, 9, -40);
  ump.act('all', 1, 2.4); shout(first ? 'PLAY BALL!' : 'BATTER UP!'); if (first) TALK.ump('uball', .5); G.startIn = first ? 1.7 : .7; snd.charge(); }

// ---------- the stick on the glass
const tip = t => { const e = $('#tip'); if (e && e.textContent !== t) { e.textContent = t; e.classList.toggle('off', !t); } };
const S0 = () => ({ x: W * .72, y: H - 172 });
function overlay() { c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, W, H); if (G.flash > 0) { c2.fillStyle = `rgba(255,246,214,${G.flash * .3})`; c2.fillRect(0, 0, W, H); }
  if (G.mode !== 'play') return; const show = G.shot === 'bat' && G.state !== 'result'; G.a = damp(G.a ?? 1, show && G.state !== 'fly' && !G.swing ? 1 : 0, 18, clamp(G.T - (G.lastT || 0), 0, .2)); G.lastT = G.T; if (G.a < .02) return; c2.globalAlpha = G.a; const o = S0(), L = 92, tr = G.full > 1.3 && G.held ? Math.sin(G.T * 70) * 2.5 : 0, k = { x: o.x + Math.sin(G.ang || 0) * G.pull * L + tr, y: o.y + Math.cos(G.ang || 0) * G.pull * L }, x = c2;
  // the strike zone, painted on the air
  if (!G.swing) { const a = V(-ZX, ZY[0], 0).project(cam), b = V(ZX, ZY[1], 0).project(cam), X = v => (v.x + 1) / 2 * W, Yy = v => (1 - v.y) / 2 * H; x.strokeStyle = 'rgba(255,250,230,.8)'; x.lineWidth = 2.5; const x0 = X(a), x1 = X(b), y0 = Yy(b), y1 = Yy(a), n = 15; for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { x.beginPath(); x.moveTo(cx + sx * n, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + sy * n); x.stroke(); } }
  // plate, power lamps, spring, ball top
  let gr = x.createRadialGradient(o.x - 10, o.y - 12, 4, o.x, o.y, 46); gr.addColorStop(0, '#4a4f6e'); gr.addColorStop(1, '#12142a'); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(o.x, o.y + 5, 47, 0, 7); x.fill(); x.fillStyle = gr; x.beginPath(); x.arc(o.x, o.y, 44, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffcf6b'; x.stroke();
  for (let i = 0; i < 12; i++) { const a = Math.PI * (.62 + i / 11 * 1.76), on = G.pull * 12 > i + .4, hot = i > 6; x.fillStyle = on ? (hot ? '#ff4a2e' : '#ffd23f') : '#2a2d48'; x.beginPath(); x.arc(o.x + Math.cos(a) * 57, o.y + Math.sin(a) * 57, 4.6, 0, 7); x.fill(); if (on) { x.globalAlpha = .35 * G.a; x.beginPath(); x.arc(o.x + Math.cos(a) * 57, o.y + Math.sin(a) * 57, 9, 0, 7); x.fill(); x.globalAlpha = G.a; } }
  const dx = k.x - o.x, dy = k.y - o.y, d = Math.hypot(dx, dy), nx = -dy / (d || 1), ny = dx / (d || 1); x.lineCap = x.lineJoin = 'round'; for (const [c, w] of [['#1a1c30', 9], ['#dfe6f5', 5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(o.x, o.y); for (let i = 1; i < 12; i++) { const q = i / 12, w2 = (i % 2 ? 1 : -1) * 9 * clamp(d / 30); x.lineTo(o.x + dx * q + nx * w2, o.y + dy * q + ny * w2); } x.lineTo(k.x, k.y); x.stroke(); }
  if (G.pull > .08 && !G.swing) { const a = Math.PI - (G.ang || 0), ux = -Math.sin(G.ang || 0), uy = -Math.cos(G.ang || 0), n = 70, m = n + 16 + G.pull * 46; x.strokeStyle = '#1c1220'; x.lineWidth = 13; const go = () => { x.beginPath(); x.moveTo(o.x + ux * n, o.y + uy * n); x.lineTo(o.x + ux * m, o.y + uy * m); x.moveTo(o.x + ux * (m - 15) - uy * 13, o.y + uy * (m - 15) + ux * 13); x.lineTo(o.x + ux * m, o.y + uy * m); x.lineTo(o.x + ux * (m - 15) + uy * 13, o.y + uy * (m - 15) - ux * 13); x.stroke(); }; go(); x.strokeStyle = G.pull > .58 ? '#ff6a3c' : '#ffe08a'; x.lineWidth = 7; go(); }
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(k.x + 2, k.y + 6, 29, 0, 7); x.fill(); gr = x.createRadialGradient(k.x - 10, k.y - 12, 2, k.x, k.y, 30); gr.addColorStop(0, '#ff9d8c'); gr.addColorStop(.35, '#ea2338'); gr.addColorStop(1, '#7c0717'); x.fillStyle = gr; x.beginPath(); x.arc(k.x, k.y, 28, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(k.x - 9, k.y - 13, 8, 5, -.6, 0, 7); x.fill(); x.globalAlpha = 1; }

// ---------- thumbs
const L0 = 92; const clock = e => { const n = performance.now(), d = n - e.timeStamp; return G.t - (d > 0 && d < 120 && G.freeze <= 0 ? d / 1000 : 0); };
// Slingshot: pull distance is power, and the ball leaves the opposite way. A thumb that lands low gets a shorter full pull.
const FAN = .8; // radians of pull that reach the end of the wall
function pullTo(dx, dy, room = L0) { const d = Math.hypot(dx, Math.max(0, dy)), a = clamp(Math.atan2(dx, Math.max(dy, 1)), -FAN, FAN), k = clamp(d / room); G.pull = k; G.ang = a; G.aim = -a / FAN * clamp(d / 16); }
cv.parentElement.addEventListener('pointerdown', e => { if (G.mode !== 'play' || G.paused || e.target.closest('button')) return; e.preventDefault(); snd.start(); if (at0) return; at0 = { id: e.pointerId, x: e.clientX, y: e.clientY, room: clamp(cv.parentElement.getBoundingClientRect().bottom - 40 - e.clientY, 44, L0) }; try { e.target.setPointerCapture(e.pointerId); } catch { /* not a live pointer */ } if (G.state === 'result' && G.t > 1.2 && G.result !== 'HR') G.t = G.wait + 1; G.held = true; pullTo(0, 0); });
addEventListener('pointermove', e => { if (at0 && e.pointerId === at0.id) pullTo(e.clientX - at0.x, e.clientY - at0.y, at0.room); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (at0 && e.pointerId === at0.id) { at0 = null; if (n === 'pointerup') release(clock(e)); else G.held = false;  } });

export async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('80px "Alfa Slab One"'), document.fonts.load('700 20px "Roboto Slab"')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* falls back to a system serif */ }
  build(); setLevel(1); size(); let last = performance.now(); window.G = G; Object.assign(G, { tick, draw() { R.render(S, cam); overlay(); }, release, pullTo, pit, guards, P, FX, cam, ball, info: R.info, REL, SW, TALK, setLevel, V, S, poses: { JOY, PROUD, F0, FUP, FOWN, FSAD, U, holdBat }, render() { R.render(S, cam); } }); for (const [k, f] of Object.entries({ score: () => g, you: () => you, ump: () => ump, roster: () => roster, run: () => run })) Object.defineProperty(G, k, { get: f });
  let slow = 0, seen = 0; const loop = n => { const ms = n - last; if (!G.manual) { tick(ms / 1000); G.draw(); if (ms < 200) { slow = slow * .96 + ms * .04; if (++seen > 90 && slow > 23 && dpr > 1) { cap = Math.max(1, dpr * .8); size(); seen = 0; slow = 16; } } } last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); G.ready = true;
}
export { G, size, hush, tip };
