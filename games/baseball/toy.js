// The bobbleheads: glossy vinyl toys built from code. Heads ride on springs, limbs reach for targets.
import * as T from '../../lib/three.module.min.js';
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const vinyl = (color, rough = .32, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
export const chrome = (color = '#e8edf5', rough = .16) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 1 });
const SPH = new T.SphereGeometry(1, 28, 20), CYL = new T.CylinderGeometry(1, 1, 1, 18, 1, true), UP = V(0, 1, 0); SPH.shared = CYL.shared = true;
const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// A painted face, swapped with the mood: calm, grit, joy, shock, smug.
function face(sk, mood, o) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), ink = '#1c1220'; x.fillStyle = sk; x.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 262; // the front of the head
  for (const s of [-1, 1]) { const g = x.createRadialGradient(cx + s * 92, cy + 62, 4, cx + s * 92, cy + 62, 46); g.addColorStop(0, 'rgba(235,70,60,.5)'); g.addColorStop(1, 'rgba(235,70,60,0)'); x.fillStyle = g; x.fillRect(cx + s * 92 - 50, cy + 10, 100, 100); }
  x.lineCap = x.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const ex = cx + s * 48, big = mood === 'shock' ? 1.22 : 1;
    if (mood === 'joy') { x.strokeStyle = ink; x.lineWidth = 12; x.beginPath(); x.arc(ex, cy + 8, 25, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    else { x.fillStyle = '#fff'; x.strokeStyle = ink; x.lineWidth = 7; x.beginPath(); x.ellipse(ex, cy, 29 * big, 36 * big, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = o.eye || '#3a2a1c'; x.beginPath(); x.arc(ex + (mood === 'shock' ? 0 : -s * 4), cy + 3, mood === 'shock' ? 10 : 18, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + 5, cy - 6, 6, 0, 7); x.fill();
      if (mood === 'smug' || mood === 'grit') { x.fillStyle = sk; x.beginPath(); x.rect(ex - 40, cy - 48, 80, mood === 'smug' ? 38 : 27); x.fill(); x.strokeStyle = ink; x.lineWidth = 8; x.beginPath(); x.moveTo(ex - 31, cy - (mood === 'smug' ? 10 : 21)); x.lineTo(ex + 31, cy - (mood === 'smug' ? 10 : 21)); x.stroke(); } }
    x.strokeStyle = o.hair || ink; x.lineWidth = o.brow || 16; x.beginPath(); const t = { calm: [-54, -56], grit: [-30, -54], joy: [-58, -54], shock: [-74, -66], smug: [-40, -52] }[mood]; x.moveTo(ex - s * 28, cy + t[0]); x.lineTo(ex + s * 30, cy + t[1]); x.stroke();
    if (o.black) { x.fillStyle = '#221820'; x.beginPath(); x.roundRect(ex - 24, cy + 44, 48, 14, 7); x.fill(); }
  }
  const my = cy + 100; x.strokeStyle = ink; x.lineWidth = 8;
  if (mood === 'grit') { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(cx - 46, my - 16, 92, 32, 12); x.fill(); x.stroke(); x.lineWidth = 4; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(cx + i * 18, my - 14); x.lineTo(cx + i * 18, my + 14); x.stroke(); } x.beginPath(); x.moveTo(cx - 44, my); x.lineTo(cx + 44, my); x.stroke(); }
  else if (mood === 'joy') { x.fillStyle = '#7c1420'; x.beginPath(); x.moveTo(cx - 58, my - 24); x.quadraticCurveTo(cx, my - 10, cx + 58, my - 24); x.quadraticCurveTo(cx + 44, my + 44, cx, my + 44); x.quadraticCurveTo(cx - 44, my + 44, cx - 58, my - 24); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - 48, my - 18); x.quadraticCurveTo(cx, my - 6, cx + 48, my - 18); x.lineTo(cx + 42, my + 2); x.quadraticCurveTo(cx, my + 10, cx - 42, my + 2); x.fill(); x.beginPath(); x.moveTo(cx - 58, my - 24); x.quadraticCurveTo(cx, my - 10, cx + 58, my - 24); x.quadraticCurveTo(cx + 44, my + 44, cx, my + 44); x.quadraticCurveTo(cx - 44, my + 44, cx - 58, my - 24); x.stroke(); }
  else if (mood === 'shock') { x.fillStyle = '#5c0f1a'; x.beginPath(); x.ellipse(cx, my + 6, 22, 30, 0, 0, 7); x.fill(); x.stroke(); }
  else { x.beginPath(); x.moveTo(cx - 36, my + (mood === 'smug' ? 6 : 0)); x.quadraticCurveTo(cx, my + 16, cx + 38, my - (mood === 'smug' ? 16 : 2)); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function badge(txt, fg, bg) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 128, 128); } x.font = '92px "Alfa Slab One",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1c1220'; x.lineJoin = 'round'; x.strokeText(txt, 64, 70); x.fillStyle = fg; x.fillText(txt, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

export function baseball(r = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#d3212f'; x.lineWidth = 6;
  for (const k of [0, 1]) { x.beginPath(); for (let i = 0; i <= 512; i += 4) { const y = 128 + (k ? 1 : -1) * (46 + Math.cos(i / 512 * Math.PI * 4) * 34); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); for (let i = 0; i < 512; i += 15) { const y = 128 + (k ? 1 : -1) * (46 + Math.cos(i / 512 * Math.PI * 4) * 34); x.beginPath(); x.moveTo(i - 6, y - 11); x.lineTo(i, y); x.lineTo(i + 6, y - 11); x.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(SPH, new T.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35 })); m.scale.setScalar(r); m.castShadow = true; return m;
}

export function glove(col = '#b5652a') {
  const g = new T.Group(), m = vinyl(col, .5), d = vinyl('#6e3512', .6);
  add(g, SPH, m, 0, 0, 0, .3, .28, .14); add(g, SPH, d, 0, .02, .09, .17, .16, .08);
  for (let i = 0; i < 4; i++) { const a = -.55 + i * .36, f = add(g, SPH, m, Math.sin(a) * .3, .26 + Math.cos(a) * .1, .03, .085, .21, .085); f.rotation.z = -a; } const th = add(g, SPH, m, -.32, .02, .05, .08, .2, .085); th.rotation.z = .95; add(g, new T.BoxGeometry(.2, .17, .03), d, -.21, .25, .05).rotation.z = .5; return g;
}
export function bat() {
  const pts = [[0, 0], [.055, 0], [.06, .03], [.034, .06], [.032, .34], [.05, .62], [.082, .95], [.088, 1.15], [.07, 1.23], [0, 1.25]].map(p => new T.Vector2(...p)), g = new T.Group();
  const w = document.createElement('canvas'); w.width = 64; w.height = 256; const x = w.getContext('2d'); x.fillStyle = '#e5a04a'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(120,60,15,${.05 + Math.random() * .13})`; x.fillRect(Math.random() * 64, 0, 1 + Math.random() * 2, 256); } x.fillStyle = '#20151b'; x.fillRect(0, 178, 64, 78); x.fillStyle = '#d02a34'; x.fillRect(0, 88, 64, 10); const t = new T.CanvasTexture(w); t.colorSpace = T.SRGBColorSpace;
  add(g, new T.LatheGeometry(pts, 22), new T.MeshStandardMaterial({ map: t, roughness: .28 })); return g;
}

// opts: c1 main, c2 trim, pants, sk skin, hair, num, stache, beard, helmet, scale, base (a rail pedestal)
export function toy(o) {
  const g = new T.Group(), M = { a: vinyl(o.c1, .3), b: vinyl(o.c2, .3), p: vinyl(o.pants || '#f3ead7', .42), s: vinyl(o.sk, .38), h: vinyl(o.hair || '#2b1a14', .5), k: vinyl('#201820', .35) };
  const body = new T.Group(); g.add(body);
  const hips = add(body, SPH, M.p, 0, 0, 0, .3, .25, .25), torso = new T.Group(); body.add(torso);
  add(torso, new T.LatheGeometry([[0, -.06], [.27, -.04], [.315, .12], [.36, .38], [.34, .58], [.2, .72], [.1, .77]].map(p => new T.Vector2(...p)), 28), M.a, 0, 0, 0, 1, 1, .84);
  const belt = add(torso, new T.TorusGeometry(.285, .035, 10, 30), M.k, 0, 0, 0, 1, .86, 1); belt.rotation.x = Math.PI / 2; add(torso, new T.BoxGeometry(.1, .08, .04), chrome('#ffd36a'), 0, 0, .255);
  const piping = add(torso, new T.TorusGeometry(.19, .026, 8, 26), M.b, 0, .7, 0, 1, .84, 1); piping.rotation.x = Math.PI / 2;
  if (o.num != null) for (const s of [1, -1]) { const d = new T.Mesh(new T.PlaneGeometry(.38, .38), new T.MeshStandardMaterial({ map: badge(String(o.num), o.c2 === '#ffffff' ? '#fff' : o.c2), transparent: true, roughness: .4 })); d.position.set(0, .37, s * .318); if (s < 0) d.rotation.y = Math.PI; torso.add(d); }
  // head on a spring
  const neck = new T.Group(); neck.position.y = .72; torso.add(neck);
  const coil = new T.Mesh(new T.TubeGeometry(new (class extends T.Curve { getPoint(t) { const a = t * Math.PI * 9; return V(Math.cos(a) * .09, t * .24, Math.sin(a) * .09); } })(), 70, .017, 6), chrome()); neck.add(coil);
  const head = new T.Group(); neck.add(head); const HR = .56, faces = {}; const fm = new T.MeshStandardMaterial({ roughness: .3 });
  const skull = add(head, new T.SphereGeometry(1, 44, 32), fm, 0, HR * .9, 0, HR * 1.02, HR * .96, HR * .96); skull.rotation.y = -Math.PI * 0; // canvas centre sits at u=.25, which faces +z
  add(head, SPH, M.s, 0, HR * .8, HR * .97, .085, .075, .08); for (const s of [-1, 1]) add(head, SPH, M.s, s * HR * 1.0, HR * .82, 0, .07, .12, .1);
  if (o.stache) for (const s of [-1, 1]) { const k = add(head, SPH, M.h, s * .12, HR * .6, HR * .96, .16, .062, .07); k.rotation.z = -s * .35; const e = add(head, SPH, M.h, s * .27, HR * .56, HR * .87, .07, .045, .05); e.rotation.z = s * .7; }
  if (o.beard) add(head, SPH, M.h, 0, HR * .32, HR * .34, HR * .72, HR * .46, HR * .66);
  if (o.helmet) { // batting helmet: shell, brim, ear flap and a stripe
    const sh = add(head, new T.SphereGeometry(1, 40, 22, 0, Math.PI * 2, 0, Math.PI * .5), vinyl(o.c1, .14, { side: T.DoubleSide }), 0, HR * 1.03, -.015, HR * 1.13, HR * 1.08, HR * 1.12); const rim = add(head, new T.TorusGeometry(HR * 1.12, .028, 10, 48), M.b, 0, HR * 1.03, -.015); rim.rotation.x = Math.PI / 2;
    add(head, new T.CylinderGeometry(.46, .46, .05, 34, 1, false, -Math.PI * .5, Math.PI), vinyl(o.c1, .14), 0, HR * 1.07, HR * .82, 1, 1, .95); for (const s of [1, -1]) add(head, SPH, vinyl(o.c1, .14), s * HR * 1.02, HR * .82, -.03, .1, .26, .24);
    const st = add(head, new T.TorusGeometry(HR * 1.1, .05, 8, 30, Math.PI), M.b, 0, HR * 1.03, -.015); st.rotation.y = Math.PI / 2; const d = new T.Mesh(new T.CircleGeometry(.2, 30), new T.MeshStandardMaterial({ map: badge(o.mark || 'S', '#fff', o.c2), roughness: .25 })); d.position.set(0, HR * 1.575, HR * 1.085); d.rotation.x = -.467; head.add(d);
    const n = new T.Mesh(new T.CircleGeometry(.21, 30), new T.MeshStandardMaterial({ map: badge(String(o.num), '#fff', o.c2), roughness: .25 })); n.position.set(0, HR * 1.42, -HR * 1.09); n.rotation.set(.45, Math.PI, 0, 'YXZ'); head.add(n);
  } else { add(head, new T.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI * .5), M.b, 0, HR * 1.12, -.01, HR * 1.06, HR * .92, HR * 1.05); add(head, new T.CylinderGeometry(.42, .42, .045, 30, 1, false, -Math.PI * .5, Math.PI), M.a, 0, HR * 1.15, HR * .8, 1, 1, .95); add(head, SPH, M.a, 0, HR * 2.03, 0, .06, .04, .06); add(head, SPH, M.h, 0, HR * .95, -.12, HR * 1.02, HR * .72, HR * .92); }
  // limbs
  const limb = (m1, m2, end, r1, r2, r3) => { const L = { u: add(body, CYL, m1), l: add(body, CYL, m2), j: add(body, SPH, m1, 0, 0, 0, r2 * 1.04), e: end, s: add(body, SPH, m1, 0, 0, 0, r1), r: [r1, r2, r3] }; body.add(end); return L; };
  const hand = () => { const h = new T.Group(); add(h, SPH, M.s, 0, 0, 0, .115); return h; }, shoe = () => { const h = new T.Group(); add(h, SPH, M.k, 0, -.01, .07, .125, .1, .21); add(h, new T.BoxGeometry(.2, .03, .36), M.b, 0, -.085, .07); return h; };
  const arm = [limb(M.b, M.s, hand(), .125, .1, .08), limb(M.b, M.s, hand(), .125, .1, .08)], leg = [limb(M.p, M.a, shoe(), .165, .135, .1), limb(M.p, M.a, shoe(), .165, .135, .1)];
  const a = V(), b = V(), q = new T.Quaternion();
  const stick = (m, p, e, r) => { a.subVectors(e, p); const n = a.length() || .001; m.position.addVectors(p, e).multiplyScalar(.5); m.scale.set(r, n, r); m.quaternion.setFromUnitVectors(UP, a.divideScalar(n)); };
  const reach = (L, from, to, l1, l2, pole) => { b.subVectors(to, from); let n = b.length(); const mx = (l1 + l2) * .999; if (n > mx) { b.multiplyScalar(mx / n); n = mx; } const end = from.clone().add(b), k = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), d = b.clone().divideScalar(n), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), el = from.clone().addScaledVector(d, k).addScaledVector(p, h);
    stick(L.u, from, el, (L.r[0] + L.r[1]) / 2); stick(L.l, el, end, (L.r[1] + L.r[2]) / 2); L.j.position.copy(el); L.s.position.copy(from); L.e.position.copy(end); return end; };
  if (o.scale) g.scale.setScalar(o.scale);
  const F = { g, body, torso, head, neck, arm, leg, M, bob: { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 }, mood: '',
    set look(m) { if (m === F.mood) return; F.mood = m; fm.map = faces[m] || (faces[m] = face(o.sk, m, o)); fm.needsUpdate = true; },
    kick(x, z, y = 0) { F.bob.vx += x; F.bob.vz += z; F.bob.vy += y; },
    // p: hip [x,y,z], yaw and lean of the body, hands, feet, where the head turns
    pose(p) {
      hips.position.set(...p.hip); torso.position.set(p.hip[0], p.hip[1] + .06, p.hip[2]); torso.rotation.set(p.lean || 0, p.yaw || 0, p.tilt || 0, 'YXZ'); hips.rotation.y = (p.yaw || 0) * .6; torso.updateMatrix();
      const hip = s => V(p.hip[0] + Math.cos((p.yaw || 0) * .6) * s * .15, p.hip[1] - .05, p.hip[2] - Math.sin((p.yaw || 0) * .6) * s * .15), sh = s => V(s * .37, .57, 0).applyMatrix4(torso.matrix);
      reach(leg[0], hip(1), V(...p.fl), .42, .44, V(.25, 0, 1)); reach(leg[1], hip(-1), V(...p.fr), .42, .44, V(-.25, 0, 1));
      reach(arm[0], sh(1), V(...p.hl), .4, .4, p.pl ? V(...p.pl) : V(.7, -.7, -.3)); reach(arm[1], sh(-1), V(...p.hr), .4, .4, p.pr ? V(...p.pr) : V(-.7, -.7, -.3));
      leg[0].e.rotation.set(p.tl || 0, p.al ?? .3, 0); leg[1].e.rotation.set(p.tr || 0, p.ar ?? -.3, 0); F.turn = p.head || [0, 0];
    },
    // the bobble: a loose, badly damped spring
    step(dt) { const s = F.bob; for (let i = 0; i < 3; i++) { const h = Math.min(dt, .05) / 3; s.vx += (-s.x * 190 - s.vx * 3.6) * h; s.vz += (-s.z * 190 - s.vz * 3.6) * h; s.vy += (-s.y * 320 - s.vy * 5) * h; s.x += s.vx * h; s.z += s.vz * h; s.y += s.vy * h; }
      s.x = clamp(s.x, -.6, .6); s.z = clamp(s.z, -.6, .6); s.y = clamp(s.y, -.12, 1.4); head.position.y = .16 + s.y; coil.scale.y = Math.max(.35, 1 + s.y / .24); const t = F.turn || [0, 0]; neck.rotation.set(s.x, 0, s.z); head.rotation.set(t[1], t[0] - (torso.rotation.y) + (F.spin || 0), 0, 'YXZ'); }
  };
  F.look = 'calm';
  if (o.base) { add(g, new T.CylinderGeometry(.62, .72, .2, 36), vinyl(o.c1, .25), 0, .1, 0); const r = add(g, new T.TorusGeometry(.66, .04, 10, 40), chrome('#ffd36a'), 0, .19, 0); r.rotation.x = Math.PI / 2; body.position.y = .2; }
  return F;
}
export const mix = (A, B, t) => { const o = {}; for (const k in A) { const a = A[k], b = B[k] ?? a; o[k] = Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : lerp(a, b, t); } for (const k in B) if (!(k in o)) o[k] = B[k]; return o; };
// Keyframes: [[time, pose, ease], ...]
export function track(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { let k = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); const e = K[i][2]; k = e === 'in' ? k * k : e === 'out' ? 1 - (1 - k) * (1 - k) : e === 'lin' ? k : k * k * (3 - 2 * k); return mix(K[i - 1][1], K[i][1], k); } return K[K.length - 1][1]; }
export { V, lerp, clamp, add, SPH };
