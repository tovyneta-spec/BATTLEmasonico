// Todas las lámparas del colegio. Su luz va precalculada (herramientas/luz.mjs), así que tener muchas no cuesta nada al jugar.
// m: 0 siempre encendida, 1 solo de noche, 2 solo de día (de noche esa sala queda a oscuras). I: fuerza a un metro. d: hacia dónde mira un foco
import * as M from './shared/map.js';
export const LAMP = [], COLOR_L = { tubo: [1, .93, .80], aplique: [1, .74, .42], foco: [.86, .94, 1], nave: [1, .95, .86] };
const pon = (t, x, y, z, I, m = 0, o = {}) => LAMP.push({ t, x, y, z, I, m, rot: 0, ...o }), X = M.X, Z = M.Z, Y = M.H - .09, D = Math.PI / 180;
M.rooms.forEach((r, k) => {
  const m = ['dining', 'kitchen'].includes(r.type) || k % 3 !== 1 ? 0 : 2;
  if (r.type === 'radial') { for (const q of [244, 280]) pon('tubo', X(725 + q * Math.cos(r.a)), Y, Z(460 + q * Math.sin(r.a)), 2.6, m, { rot: r.a + Math.PI / 2 }); return; }
  const w = r.x1 - r.x0, h = r.y1 - r.y0, nx = Math.max(1, Math.round(w * M.S / 5.2)), nz = Math.max(1, Math.round(h * M.S / 4.6));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pon('tubo', X(r.x0 + w * (i + .5) / nx), Y, Z(r.y0 + h * (j + .5) / nz), 2.4, m);
});
for (const [x, a, b] of [[430, 505, 910], [455, 212, 440], [1005, 485, 910]]) { let i = 0; for (let y = a; y <= b; y += 45) pon('tubo', X(x), Y, Z(y), 2, i++ % 3 === 2 ? 2 : 0, { rot: Math.PI / 2 }); }
for (const x of [788, 841, 893, 946]) for (const y of [520, 597]) pon('nave', X(x), 5.05, Z(y), 9);
// Galerías abiertas
for (let x = 768; x < 975; x += 48) pon('aplique', X(x), Y, Z(471), 2.4, 1);
for (let y = 505; y < 700; y += 45) pon('aplique', X(548), Y, Z(y), 2.4, 1);
for (let x = 592; x < 748; x += 45) pon('aplique', X(x), Y, Z(691), 2.4, 1);
for (let k = 0; k < 6; k++) { const a = (-82.5 + k * 15) * D; pon('aplique', X(725 + 207 * Math.cos(a)), Y, Z(460 + 207 * Math.sin(a)), 2.4, 1); }
// Focos: en mástiles fuera de las vallas o sobre los aleros, donde nadie choca con ellos
const foco = (x, y, a, b, I, y0 = M.H + .3, h = 7.4) => { const p = [X(x), h, Z(y)], q = [X(a) - p[0], -h, Z(b) - p[2]], L = Math.hypot(...q); pon('foco', ...p, I, 1, { d: q.map(v => v / L), y0, rot: Math.atan2(q[2], q[0]) }); };
for (const y of [590, 760, 915]) foco(1326, y, 1225, y, 85, 0);
for (const x of [900, 1080]) foco(x, 1007, x, 955, 55, 0, 6.4);
foco(538, 1035, 640, 1035, 75, 0); foco(807, 1062, 720, 1040, 75, 0);
for (const y of [770, 880]) { foco(533, y, 625, y, 60); foco(956, y, 865, y, 75); }
foco(738, 471, 800, 390, 60); foco(742, 690, 670, 610, 38, undefined, 6.6); foco(470, 240, 540, 300, 34, undefined, 6.4);
