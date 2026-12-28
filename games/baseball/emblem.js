// The team badge: a shield in the two team colors with one of six marks.
const TAU = Math.PI * 2;
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
export function emblem(c, x, y, r, team) {
    c.save(); c.translate(x, y); c.scale(r / 20, r / 20); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-18, -17); c.lineTo(18, -17); c.lineTo(18, 3); c.quadraticCurveTo(16, 15, 0, 21); c.quadraticCurveTo(-16, 15, -18, 3); c.closePath(); c.fillStyle = team.c1; c.fill(); c.strokeStyle = team.c2; c.lineWidth = 3.5; c.stroke();
    c.fillStyle = '#fff'; c.strokeStyle = '#fff';
    const poly = p => { c.beginPath(); p.forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fill(); };
    if (team.logo === 0) star(c, 0, 0, 12);
    else if (team.logo === 1) poly([[3, -13], [-8, 3], [-1, 3], [-4, 14], [9, -3], [1, -3], [6, -13]]);
    else if (team.logo === 2) poly([[-11, -7], [-5, -1], [0, -10], [5, -1], [11, -7], [9, 9], [-9, 9]]);
    else if (team.logo === 3) { c.beginPath(); c.moveTo(1, -13); c.bezierCurveTo(14, -2, 12, 13, 0, 13); c.bezierCurveTo(-12, 13, -13, 1, -5, -5); c.bezierCurveTo(-4, 2, 1, 2, 1, -13); c.fill(); }
    else if (team.logo === 4) { c.beginPath(); c.ellipse(0, 5, 8, 7, 0, 0, TAU); c.fill(); for (const [a, b] of [[-10, -3], [-4, -9], [4, -9], [10, -3]]) { c.beginPath(); c.arc(a, b, 3.3, 0, TAU); c.fill(); } }
    else { c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, 10); c.lineTo(10, -10); c.moveTo(10, 10); c.lineTo(-10, -10); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 5.5, 0, TAU); c.fill(); c.strokeStyle = team.c2; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 3.2, 0, TAU); c.stroke(); }
    c.restore();
  }
