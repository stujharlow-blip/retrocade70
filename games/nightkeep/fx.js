// Dust in the torchlight, sparks, splinters, glass and blood, drawn on one canvas over the scene.
const FX = (() => {
  let cv, c, P = [], W = 0, H = 0, raf = 0, last = 0;
  const KIND = { spark: ['#ffd48a', '#ff9a3c', '#fff2cf'], blood: ['#7c1410', '#9c1d15', '#5a0d0a'], wood: ['#7a5431', '#4d3520', '#9b7040'], iron: ['#ffcf8a', '#9aa3ad', '#6b737c'], glass: ['#8fc8ff', '#4f8fe0', '#d9efff'], stone: ['#8b8678', '#5e5b52', '#b0ab9c'], magic: ['#9dffb0', '#46d977', '#e3ffe8'], gold: ['#ffd76a', '#f0a92c', '#fff0b8'], dust: ['#cdbb9a'] };
  function use(el) { cv = el; c = cv.getContext('2d'); P = []; size(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function size() { if (!cv) return; const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); }
  function burst(x, y, kind, n = 18, pow = 1, dir = 0) {
    for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * 1.9 : Math.random() * 6.28, v = (60 + Math.random() * 260) * pow, big = kind === 'glass' || kind === 'wood' || kind === 'stone'; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70 * pow, g: kind === 'magic' ? -60 : 620, l: .35 + Math.random() * .6, t: 0, s: big ? 2 + Math.random() * 6 : 1 + Math.random() * 2.4, c: KIND[kind][i % KIND[kind].length], r: Math.random() * 6, w: (Math.random() - .5) * 14, big, glow: kind === 'spark' || kind === 'magic' || kind === 'gold' }); }
  }
  function tick(now) {
    const dt = Math.min(.04, (now - last) / 1000); last = now; if (!cv || !cv.isConnected) { raf = 0; return; }
    if (Math.random() < dt * 5) P.push({ x: Math.random() * W, y: H * (.3 + Math.random() * .7), vx: 5 + Math.random() * 9, vy: -5 - Math.random() * 9, g: 0, l: 4, t: 0, s: .7 + Math.random() * 1.1, c: '#ffcf8f', soft: 1 });
    c.clearRect(0, 0, W, H);
    P = P.filter(p => { p.t += dt; if (p.t > p.l) return false; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g > 0 && p.y > H * .95) { p.y = H * .95; p.vy *= -.25; p.vx *= .5; }
      const k = p.t / p.l; c.globalAlpha = p.soft ? Math.sin(k * 3.14) * .5 : 1 - k * k; c.fillStyle = p.c; c.globalCompositeOperation = p.glow || p.soft ? 'lighter' : 'source-over';
      if (p.big) { p.r += p.w * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.beginPath(); c.moveTo(-p.s, -p.s * .5); c.lineTo(p.s, 0); c.lineTo(-p.s * .3, p.s * .6); c.fill(); c.restore(); }
      else if (p.glow) { c.strokeStyle = p.c; c.lineWidth = p.s; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); c.stroke(); } else { c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.28); c.fill(); } return true; });
    c.globalAlpha = 1; raf = requestAnimationFrame(tick);
  }
  return { use, burst, size };
})();
