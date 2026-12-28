/* HiP Arcade room tables, built in code (no model files, no downloads).
     import * as THREE from './three.module.min.js';
     import { airHockeyTable, poolTable } from './tables.js';
     const t = poolTable(THREE); scene.add(t);
   Units are metres. The origin is on the floor under the middle of the table; the long side runs along Z.
   Geometry, materials and textures are made once and shared, so place as many copies as you like
   (each call returns a clone). userData.size = [width, height, length]. */
const made = {};

function canvasTex(THREE, w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function kit(THREE) {
  const g = new THREE.Group();
  const mat = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .5, metalness: .1 }, o));
  const add = (geo, m, x, y, z, rx, ry) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; if (ry) o.rotation.y = ry; g.add(o); return o; };
  const box = (w, h, l, m, x, y, z) => add(new THREE.BoxGeometry(w, h, l), m, x, y, z);
  return { g, mat, add, box };
}
/* a rounded slab lying flat, its underside at y = 0 */
function slab(THREE, w, l, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -l / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + l - r); s.quadraticCurveTo(x + w, y + l, x + w - r, y + l);
  s.lineTo(x + r, y + l); s.quadraticCurveTo(x, y + l, x, y + l - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }); geo.rotateX(-Math.PI / 2); return geo;
}
function frame(THREE, w, l, tw, h, r) { // a rounded rail ring
  const path = (p, a, b, rr) => { const x = -a / 2, y = -b / 2; p.moveTo(x + rr, y); p.lineTo(x + a - rr, y); p.quadraticCurveTo(x + a, y, x + a, y + rr); p.lineTo(x + a, y + b - rr); p.quadraticCurveTo(x + a, y + b, x + a - rr, y + b); p.lineTo(x + rr, y + b); p.quadraticCurveTo(x, y + b, x, y + b - rr); p.lineTo(x, y + rr); p.quadraticCurveTo(x, y, x + rr, y); return p; };
  const s = path(new THREE.Shape(), w, l, r); s.holes.push(path(new THREE.Path(), w - 2 * tw, l - 2 * tw, Math.max(.02, r - tw)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 5 }); geo.rotateX(-Math.PI / 2); return geo;
}

function buildAirHockey(THREE) {
  const { g, mat, add, box } = kit(THREE);
  const ice = canvasTex(THREE, 512, 900, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, h * .6); gr.addColorStop(0, '#f6fdff'); gr.addColorStop(1, '#a9dcf2'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#4f7fa455'; for (let i = 24; i < w; i += 36) for (let j = 24; j < h; j += 36) { c.beginPath(); c.arc(i, j, 3, 0, 7); c.fill(); }
    c.lineWidth = 8; c.strokeStyle = '#e0486f'; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 90, 0, 7); c.stroke();
    c.strokeStyle = '#2b6fd6'; for (const y of [0, h]) { c.beginPath(); c.arc(w / 2, y, 140, 0, 7); c.stroke(); }
    c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(w / 2, h / 2, 50, 0, 7); c.fill(); c.fillStyle = '#eaf9ff'; c.beginPath(); c.arc(w / 2 + 24, h / 2 - 16, 44, 0, 7); c.fill();
  });
  const skirt = canvasTex(THREE, 512, 128, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2a1266'); gr.addColorStop(.5, '#151a46'); gr.addColorStop(1, '#0d4f63'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) c.fillRect((i * 137) % w, (i * 53) % h, 2, 2);
    c.strokeStyle = '#ff4f8b'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 104); c.lineTo(w, 104); c.stroke();
    c.font = 'italic 900 66px system-ui,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#2fe6d0'; c.strokeText('MOONPUCK', w / 2, 56); c.fillStyle = '#fff'; c.fillText('MOONPUCK', w / 2, 56);
  });
  const W = 1.1, L = 2.1, top = .8, body = mat(0x151a46), chrome = mat(0xcfd6e6, { metalness: .85, roughness: .28 });
  const glow = c => mat(c, { emissive: c, emissiveIntensity: 1 });
  add(slab(THREE, W, L, .2, .14), body, 0, top - .21, 0);
  const sm = mat(0xffffff, { map: skirt, emissive: 0xffffff, emissiveMap: skirt, emissiveIntensity: .35 });
  for (const s of [1, -1]) add(new THREE.PlaneGeometry(1.7, .18), sm, s * (W / 2 + .001), top - .11, 0, 0, s * Math.PI / 2);
  add(new THREE.PlaneGeometry(W - .14, L - .14), mat(0xffffff, { map: ice, roughness: .15, emissive: 0xffffff, emissiveMap: ice, emissiveIntensity: .22 }), 0, top + .001, 0, -Math.PI / 2);
  add(frame(THREE, W, L, .08, .045, .14), chrome, 0, top - .005, 0);
  add(frame(THREE, W + .02, L + .02, .02, .012, .15), glow(0x2fe6d0), 0, top - .215, 0);
  for (const s of [1, -1]) { box(.42, .012, .085, mat(0x05030f), 0, top + .042, s * (L / 2 - .045)); box(.42, .008, .012, glow(s > 0 ? 0x2fe6d0 : 0xff4f8b), 0, top + .052, s * (L / 2 - .085)); }
  const disc = (r, h, m, x, z, y) => add(new THREE.CylinderGeometry(r, r, h, 24), m, x, top + (y || 0) + h / 2, z);
  disc(.045, .016, glow(0x9a4bff), .12, -.2);
  for (const [x, z, c] of [[-.08, .62, 0x0fb8b0], [.1, -.66, 0xe0245e]]) { disc(.078, .03, mat(c, { roughness: .25 }), x, z); disc(.03, .05, mat(c, { roughness: .25 }), x, z, .03); add(new THREE.SphereGeometry(.033, 16, 10), mat(c, { roughness: .2 }), x, top + .085, z); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { add(new THREE.CylinderGeometry(.065, .045, top - .21, 12), chrome, x * (W / 2 - .14), (top - .21) / 2, z * (L / 2 - .2)); add(new THREE.CylinderGeometry(.075, .075, .025, 12), body, x * (W / 2 - .14), .012, z * (L / 2 - .2)); }
  // score arch over the centre line
  for (const s of [1, -1]) add(new THREE.CylinderGeometry(.022, .022, .42, 10), chrome, s * (W / 2 - .02), top + .23, 0);
  box(W, .05, .06, chrome, 0, top + .46, 0);
  const board = canvasTex(THREE, 256, 96, (c, w, h) => { c.fillStyle = '#05030f'; c.fillRect(0, 0, w, h); c.font = '900 58px ui-monospace,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ff4f8b'; c.fillText('0', 60, 52); c.fillStyle = '#2fe6d0'; c.fillText('0', 196, 52); c.fillStyle = '#ffd34d'; c.fillText('·', 128, 48); });
  box(.36, .14, .05, body, 0, top + .39, 0);
  for (const s of [1, -1]) add(new THREE.PlaneGeometry(.33, .12), new THREE.MeshBasicMaterial({ map: board }), 0, top + .39, s * .027, 0, s > 0 ? 0 : Math.PI);
  g.userData.size = [W, top + .49, L]; g.name = 'air-hockey-table'; return g;
}

function buildPool(THREE) {
  const { g, mat, add, box } = kit(THREE);
  const W = 1.3, L = 2.4, top = .8, R = .034;
  const felt = canvasTex(THREE, 512, 1024, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h * .45, 30, w / 2, h / 2, h * .6); gr.addColorStop(0, '#2f7ce0'); gr.addColorStop(1, '#1a479f'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${.05 + (i % 7) * .015})`; c.beginPath(); c.arc((i * 193) % w, (i * 331) % h, 1 + i % 3, 0, 7); c.fill(); }
    c.strokeStyle = '#ffffff40'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * .73); c.lineTo(w, h * .73); c.stroke();
  });
  const wood = mat(0x6e2c16, { roughness: .28 }), dark = mat(0x3a160c, { roughness: .4 }), gold = mat(0xd9a82e, { metalness: .8, roughness: .3 }), cush = mat(0x2a68c8, { roughness: .9 }), black = mat(0x040308, { roughness: 1 });
  add(slab(THREE, W, L, .19, .08), wood, 0, top - .225, 0);
  add(slab(THREE, W + .012, L + .012, .025, .085), gold, 0, top - .245, 0);
  add(new THREE.PlaneGeometry(W - .2, L - .2), mat(0xffffff, { map: felt, roughness: .95, emissive: 0xffffff, emissiveMap: felt, emissiveIntensity: .12 }), 0, top - .03, 0, -Math.PI / 2);
  add(frame(THREE, W, L, .1, .065, .08), wood, 0, top - .035, 0);
  const iw = W / 2 - .115, il = L / 2 - .115;
  for (const s of [1, -1]) { box(2 * iw - .13, .035, .03, cush, 0, top - .012, s * il); for (const z of [1, -1]) box(.03, .035, il - .12, cush, s * iw, top - .012, z * (il / 2 + .0)); }
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) { const px = x * (W / 2 - (z ? .11 : .085)), pz = z * (L / 2 - .11);
    add(new THREE.CylinderGeometry(.066, .066, .012, 20), gold, px, top + .026, pz); add(new THREE.CylinderGeometry(.053, .053, .012, 20), black, px, top + .03, pz); }
  for (const s of [1, -1]) { for (const f of [-.5, 0, .5]) add(new THREE.CircleGeometry(.012, 8), gold, f * (W - .3), top + .04, s * (L / 2 - .05), -Math.PI / 2); for (const f of [-.66, -.33, .33, .66]) add(new THREE.CircleGeometry(.012, 8), gold, s * (W / 2 - .05), top + .04, f * il, -Math.PI / 2); }
  const ballGeo = new THREE.SphereGeometry(R, 20, 14);
  [[0xf6f1e3, .02, .55], [0xf5b81c, 0, -.45], [0x1f6fe0, -.035, -.51], [0xe0362c, .035, -.51], [0x7b3fbf, -.07, -.57], [0x1f9d57, .07, -.57], [0x15131f, 0, -.57]].forEach(([c, x, z]) => add(ballGeo, mat(c, { roughness: .12 }), x, top - .03 + R, z));
  const cue = add(new THREE.CylinderGeometry(.008, .016, 1.35, 8), mat(0xe8c486, { roughness: .35 }), .3, top + .06, .55, Math.PI / 2 - .02, 0); cue.rotation.z = .22;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { add(new THREE.CylinderGeometry(.085, .055, top - .23, 8), dark, x * (W / 2 - .16), (top - .23) / 2, z * (L / 2 - .24)); add(new THREE.CylinderGeometry(.09, .09, .03, 8), gold, x * (W / 2 - .16), .015, z * (L / 2 - .24)); }
  const plate = canvasTex(THREE, 512, 96, (c, w, h) => { c.fillStyle = '#1a0b40'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd34d'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#fff'; c.font = 'italic 900 50px system-ui,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★ STARLITE ★', w / 2, h / 2 + 3); });
  const pm = new THREE.MeshBasicMaterial({ map: plate });
  add(new THREE.PlaneGeometry(.6, .11), pm, 0, top - .12, L / 2 + .002); add(new THREE.PlaneGeometry(.6, .11), pm, 0, top - .12, -L / 2 - .002, 0, Math.PI);
  g.userData.size = [W, top + .08, L]; g.name = 'pool-table'; return g;
}

export function airHockeyTable(THREE) { return (made.a || (made.a = buildAirHockey(THREE))).clone(); }
export function poolTable(THREE) { return (made.p || (made.p = buildPool(THREE))).clone(); }
