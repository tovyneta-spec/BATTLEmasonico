// Mapa: se dibuja en coordenadas del plano (pixeles de la imagen) y se convierte a metros.
export const S = 0.13, OX = 725, OY = 560;
export const X = px => (px - OX) * S, Z = py => (py - OY) * S;
export const PX = x => x / S + OX, PY = z => z / S + OY;
export const H = 3.4, LOW = -1.5;
export const solids = [], rooms = [], floors = [], signs = [], decor = [];

export const REG = {
  NO: 'Aulas noroeste', COM: 'Comedor', RAD: 'Ala radial', PAT: 'Patio interior', INF: 'Informática y baños',
  OES: 'Aulas oeste', PO: 'Pista oeste', PE: 'Pista este', PAB: 'Pabellón', JAR: 'Mini jardín', EST: 'Ala este'
};
export function regionAt(x, z) {
  const p = PX(x), q = PY(z);
  if (p >= 725 && q < 460 && p < 1025) return Math.hypot(p - 725, q - 460) <= 190 ? 'PAT' : 'RAD';
  if (p < 603 && q < 480) return 'NO';
  if (p < 725 && q < 450) return 'COM';
  if (p >= 985 || (p >= 950 && q >= 705)) return 'EST';
  if (p < 535) return p >= 450 && q < 678 ? 'INF' : 'OES';
  if (q < 705) return p < 748 ? 'JAR' : 'PAB';
  return p < 760 ? 'PO' : 'PE';
}
// Altura del suelo: la pista este queda hundida, con gradas y una escalera.
export function groundAt(x, z) {
  const p = PX(x), q = PY(z);
  if (q < 705 || q > 930 || p < 723 || p > 950) return 0;
  if (p < 760) return -0.25 * (Math.floor((p - 723) / 37 * 5) + 1);
  if (p >= 905 && q < 745) return -0.25 * (Math.floor((q - 705) / 40 * 5) + 1);
  return LOW;
}

function box(cx, cz, hx, hz, y0, y1, col, o = {}) {
  const rot = o.rot || 0;
  const s = { x: cx, z: cz, hx, hz, y0, y1, c: Math.cos(rot), s: Math.sin(rot), col, ...o };
  solids.push(s); return s;
}
const T = 0.13;
// Pared entre dos puntos del plano. doors: distancia (px) al centro de cada puerta; wins: [desde, hasta]
function wall(x1, y1, x2, y2, o = {}) {
  const ax = X(x1), az = Z(y1), bx = X(x2), bz = Z(y2), L = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / L, uz = (bz - az) / L, rot = Math.atan2(uz, ux), h = o.h || H, y0 = o.y0 || 0, col = o.col || 0xf1ead9;
  const seg = (a, b, lo, hi) => { if (b - a < 0.02) return; const m = (a + b) / 2, e = (b - a) / 2;
    box(ax + ux * m, az + uz * m, e + T * 0.98, T, lo, hi, col, { rot, wall: 1, band: o.band }); };
  const ops = [];
  for (const d of o.doors || []) ops.push([d * S - 1.1, d * S + 1.1, 'd']);
  for (const w of o.wins || []) ops.push([w[0] * S, w[1] * S, 'w']);
  ops.sort((a, b) => a[0] - b[0]);
  let p = 0;
  for (const [a, b, k] of ops) {
    seg(p, a, y0, h);
    if (k === 'd') seg(a + T, b - T, 2.7, h); else { seg(a, b, y0, 1.1); seg(a + T, b - T, 2.4, h); }
    p = b;
  }
  seg(p, L, y0, h);
}
const roof = (x0, y0, x1, y1, h = H, gal = 0, col = 0xa9a294) =>
  box(X((x0 + x1) / 2), Z((y0 + y1) / 2), (x1 - x0) * S / 2 + (h > H ? 0.2 : 0.95), (y1 - y0) * S / 2 + (h > H ? 0.2 : 0.95), h, h + 0.3, col, { roof: 1, gal, m: h > H ? 0.2 : 0.95 });
const floor = (x0, y0, x1, y1, mat, y = 0) => floors.push({ x0: X(x0), z0: Z(y0), x1: X(x1), z1: Z(y1), y, mat });
const sign = (px, py, txt, rot, y = 3.05) => signs.push({ x: X(px), z: Z(py), y, txt, rot });

const B = { NO: 0x4f8f6b, OES: 0x3f86a8, INF: 0x6b62b0, COM: 0xd98a3a, RAD: 0xc4574d, PAB: 0xb5552f, EST: 0xc79a2c };

/* ---------- Aulas noroeste (02, 12, 18) ---------- */
wall(313, 190, 565, 190, { band: B.NO, wins: [[8, 42], [80, 114], [168, 188], [226, 246]] });
wall(565, 190, 603, 190, { band: B.NO });
wall(313, 190, 313, 480, { band: B.NO, wins: [[15, 70], [100, 155], [185, 245]] });
wall(435, 190, 435, 450, { band: B.NO, doors: [42, 127, 215] });
wall(475, 190, 475, 450, { band: B.NO, doors: [60, 145, 200] });
for (const y of [275, 360, 450]) { wall(313, y, 435, y, { band: B.NO }); wall(475, y, 565, y, { band: B.NO }); }
wall(565, 190, 565, 450, { band: B.NO, doors: [127, 215], wins: [[15, 65]] });
roof(313, 190, 565, 480); floor(313, 190, 565, 480, 'tile'); floor(565, 190, 603, 480, 'slab');
/* ---------- Comedor (03) ---------- */
wall(603, 190, 603, 450, { band: B.COM, doors: [60, 200], wins: [[90, 170]] });
wall(603, 190, 725, 190, { band: B.COM, wins: [[15, 55], [65, 105]] });
wall(725, 160, 725, 450, { band: B.COM, doors: [94, 220], wins: [[125, 195], [240, 280]] });
wall(603, 450, 725, 450, { band: B.COM, doors: [61], wins: [[12, 42], [80, 110]] });
roof(603, 190, 725, 450); floor(603, 190, 725, 450, 'check');
/* ---------- Ala radial (01, 22) y patio (23) ---------- */
const P = (r, a) => [725 + r * Math.cos(a), 460 + r * Math.sin(a)];
const D = Math.PI / 180;
for (let k = 0; k < 6; k++) {
  const a0 = (-90 + k * 15) * D, a1 = a0 + 15 * D, am = (a0 + a1) / 2;
  const w = (r, o) => wall(...P(r, a0), ...P(r, a1), { band: B.RAD, ...o });
  w(222, { doors: [k % 2 ? 20 : 38] });
  w(300, { wins: [[12, 66]] });
  if (k) wall(...P(222, a0), ...P(300, a0), { band: B.RAD, doors: k === 3 ? [39] : [] });
  const [cx, cy] = P(258, am); box(X(cx), Z(cy), 6.1, 5.35, H, H + 0.3, 0xa9a294, { roof: 1, rot: am, m: 0.95 });
  const [dx, dy] = P(206, am); box(X(dx), Z(dy), 2.9, 3.75, H, H + 0.3, 0xa9a294, { roof: 1, rot: am, gal: 1 });
  rooms.push({ reg: 'RAD', type: 'radial', a: am, name: 'Aula' });
  for (const t of [0, 7.5]) { const a = a0 + t * D, [ux, uy] = P(190, a); if (k + t) box(X(ux), Z(uy), 0.2, 0.2, 0, H, 0xa9a294, { rot: a }); }
  if (k % 2 === 0) { const [hx, hy] = P(188, am); box(X(hx), Z(hy), 0.4, 2.2, 0, 0.95, 0x4f8a3e, { rot: am, leaf: 1 }); }
}
wall(947, 460, 1025, 460, { band: B.RAD });
floors.push({ ring: [0, 190], mat: 'sand' }, { ring: [190, 300], mat: 'tile' });
/* ---------- Galería norte del pabellón ---------- */
roof(725, 460, 985, 482, H, 1); floor(725, 460, 985, 482, 'stone');
for (let x = 752; x < 915; x += 32) box(X(x), Z(460), 0.2, 0.2, 0, H, 0xa9a294);
/* ---------- Pabellón (16) ---------- */
wall(748, 482, 985, 482, { h: 6, band: B.PAB, doors: [60, 178] });
wall(748, 482, 748, 635, { h: 6, band: B.PAB, doors: [76] });
wall(748, 635, 985, 635, { h: 6, band: B.PAB, doors: [60, 178] });
wall(985, 482, 985, 635, { h: 6, band: B.PAB, doors: [76] });
roof(748, 482, 985, 635, 6); floor(748, 482, 985, 635, 'wood');
floor(748, 635, 985, 705, 'stone');
/* ---------- Informática, baños y aulas oeste (15, 27, 08, 21) ---------- */
wall(313, 480, 410, 480, { band: B.OES }); wall(450, 480, 535, 480, { band: B.INF, doors: [42] });
wall(313, 480, 313, 930, { band: B.OES, wins: [[15, 70], [100, 155], [190, 245], [280, 335], [375, 430]] });
wall(313, 930, 535, 930, { band: B.OES, wins: [[20, 75], [150, 205]] });
wall(410, 480, 410, 930, { band: B.OES, doors: [60, 145, 195, 330, 385] });
for (const y of [565, 650, 740, 835]) wall(313, y, 410, y, { band: B.OES });
wall(450, 480, 450, 678, { band: B.INF, doors: [80, 158] });
wall(450, 678, 450, 930, { band: B.OES, doors: [41, 124, 209] });
wall(535, 480, 535, 678, { band: B.INF, doors: [80], wins: [[130, 185]] });
wall(535, 678, 535, 930, { band: B.OES, doors: [41, 209], wins: [[95, 155]] });
for (const y of [520, 600, 678]) wall(450, y, 535, y, { band: B.INF, doors: y === 600 ? [20] : [] });
for (const y of [760, 845]) wall(450, y, 535, y, { band: B.OES });
roof(313, 480, 535, 930); floor(313, 480, 535, 930, 'tile');
/* ---------- Jardín (05) y galerías (04, 06) ---------- */
floor(535, 480, 748, 705, 'grass'); floor(603, 450, 725, 480, 'stone'); floor(565, 480, 748, 482, 'stone');
floor(535, 480, 562, 705, 'stone', 0.01); floor(562, 678, 748, 705, 'stone', 0.01);
floor(562, 574, 748, 592, 'stone', 0.01); floor(646, 480, 664, 678, 'stone', 0.01);
roof(535, 482, 562, 705, H, 1); roof(562, 678, 748, 705, H, 1);
for (let y = 500; y < 690; y += 30) box(X(561), Z(y), 0.2, 0.2, 0, H, 0xa9a294);
for (let x = 592; x < 748; x += 30) box(X(x), Z(679), 0.2, 0.2, 0, H, 0xa9a294);
box(X(655), Z(583), 1.6, 1.6, 0, 0.6, 0xcfcac0); // jardinera
for (const [x, y, w, d] of [[605, 540, 30, 5], [605, 620, 5, 30], [700, 530, 5, 32], [705, 625, 32, 5], [625, 650, 26, 5], [690, 505, 26, 5]])
  box(X(x), Z(y), w * S / 2, d * S / 2, 0, 1.15, 0x4f8a3e, { leaf: 1 });
const tree = (x, y, s = 1) => { box(X(x), Z(y), 0.22, 0.22, 0, 2.6 * s, 0x7a5638); decor.push({ k: 'tree', x: X(x), z: Z(y), s }); };
// Según la foto aérea: plátanos grandes en el patio, árbol denso y cipreses en el jardín
for (const [x, y, s] of [[655, 583, 1.35], [775, 345, 1.9], [835, 400, 1.75], [772, 420, 1.6], [600, 520, 0.9], [715, 645, 1]]) tree(x, y, s);
const cyp = (x, y, h = 7, out = 0) => { if (!out) box(X(x), Z(y), 0.35, 0.35, 0, 2, 0x3a4a2a); decor.push({ k: 'cyp', x: X(x), z: Z(y), h }); };
cyp(690, 545, 7); cyp(588, 640, 6.5); cyp(757, 697, 10); cyp(590, 462, 6);
for (const [x, y, r] of [[830, 350, .8], [775, 370, 0], [625, 560, 0], [690, 610, 1.57], [585, 250, 1.57], [585, 400, 1.57], [860, 665, 0]])
  box(X(x), Z(y), 0.9, 0.25, 0, 0.5, 0xd3cfc6, { rot: r });
/* ---------- Pistas y gradas (10, 13, 14, 28) ---------- */
floor(535, 705, 549, 930, 'stone'); floor(549, 705, 723, 930, 'court'); floor(760, 705, 950, 930, 'court', LOW);
box(X(742.5), Z(932), 207.5 * S, 0.5, LOW, 2.2, 0x3f6b34, { leaf: 1 }); // seto del fondo
for (const [a, b] of [[712, 775], [812, 860]]) box(X(724), Z((a + b) / 2), 0.05, (b - a) * S / 2, 0, 0.95, 0xe3c33a); // barandilla sobre las gradas
for (let i = 0; i < 5; i++) {
  floors.push({ x0: X(723 + i * 7.4), z0: Z(705), x1: X(730.4 + i * 7.4), z1: Z(930), y: -0.25 * (i + 1), mat: 'step', skirt: 1 });
  floors.push({ x0: X(905), z0: Z(705 + i * 8), x1: X(950), z1: Z(713 + i * 8), y: -0.25 * (i + 1), mat: 'step', skirt: 1 });
}
decor.push({ k: 'cliff', x0: X(723), x1: X(950), z: Z(705) });
for (const [a, b] of [[765, 805], [830, 895]]) box(X((a + b) / 2), Z(703), (b - a) * S / 2, 0.08, 0, 0.95, 0xe3c33a);
const hoop = (px, py, dir, y) => { box(X(px), Z(py), 0.12, 0.12, y, y + 3, 0x555b66); box(X(px), Z(py) + dir * 0.5, 0.9, 0.06, y + 2.7, y + 3.8, 0xffffff);
  decor.push({ k: 'hoop', x: X(px), z: Z(py) + dir * 0.85, y: y + 2.95 }); };
hoop(636, 712, 1, 0); hoop(636, 923, -1, 0); hoop(840, 712, 1, LOW); hoop(840, 923, -1, LOW);
hoop(866, 488, 1, 0); hoop(866, 629, -1, 0);
for (const [x, y, y0] of [[590, 780, 0], [680, 850, 0], [600, 890, 0], [675, 750, 0], [800, 780, LOW], [880, 850, LOW], [810, 880, LOW], [870, 765, LOW]])
  box(X(x), Z(y), 0.9, 0.5, y0, y0 + 1.1, 0xe0b23a, { rot: (x % 7) / 3 });
/* ---------- Pabellón: material deportivo ---------- */
for (const [x, y, a, b, h, c] of [[800, 530, 1.2, .7, 1.2, 0x9a5b34], [930, 590, 1.2, .7, 1.2, 0x9a5b34], [866, 558, 2, 1.2, .5, 0x2e6fc0], [800, 595, 1.5, 1, .5, 0x2e6fc0], [930, 520, 1.5, 1, .5, 0x2e6fc0], [765, 495, 1.4, .5, 1.6, 0xc04a3a], [968, 622, 1.4, .5, 1.6, 0xc04a3a]])
  box(X(x), Z(y), a, b, 0, h, c);
/* ---------- Ala este (07, 09, 19, 20, 24) ---------- */
wall(985, 635, 985, 705, { band: B.EST, doors: [35] });
wall(950, 705, 985, 705, { band: B.EST, y0: LOW }); wall(950, 705, 950, 930, { band: B.EST, y0: LOW, wins: [[20, 95], [130, 205]] });
wall(985, 705, 985, 930, { band: B.EST, doors: [60, 170] }); wall(950, 818, 985, 818, { band: B.EST, doors: [17] });
wall(950, 930, 1130, 930, { band: B.EST, y0: LOW, wins: [[95, 160]] });
wall(1025, 460, 1130, 460, { band: B.EST }); wall(1025, 460, 1025, 930, { band: B.EST, doors: [30, 102, 188, 270, 350, 430] });
wall(1130, 460, 1130, 930, { band: B.EST, wins: [[75, 130], [160, 215], [245, 295], [325, 375], [405, 455]] });
for (const y of [520, 605, 690, 770, 850]) wall(1025, y, 1130, y, { band: B.EST });
roof(985, 460, 1130, 930); roof(950, 705, 985, 930); floor(985, 460, 1130, 930, 'tile'); floor(950, 705, 985, 930, 'tile');

/* ---------- Plantas altas (solo exterior): volúmenes de la foto aérea ---------- */
// [x0, y0, x1, y1, plantas, número de faldones a lo largo de y]
export const upper = [[313, 190, 565, 452, 1, 1], [313, 575, 535, 930, 1, 3], [428, 452, 542, 562, 4, 1], [985, 460, 1130, 930, 2, 2]];
export const FH = 2.9, IN = 1.5;
for (const [x0, y0, x1, y1, n] of upper) box(X((x0 + x1) / 2), Z((y0 + y1) / 2), (x1 - x0) * S / 2 - IN + 0.6, (y1 - y0) * S / 2 - IN + 0.6, H + 0.3, H + 0.3 + FH * n, 0x9c9586, { roof: 1, gal: 1 });
for (let k = 0; k < 6; k++) { const a = (-82.5 + k * 15) * D, [cx, cy] = P(262, a); box(X(cx), Z(cy), 3.7, 4.75, H + 0.3, H + 0.3 + FH, 0x9c9586, { roof: 1, gal: 1, rot: a }); }

/* ---------- Habitaciones y muebles ---------- */
const R = (reg, x0, y0, x1, y1, type, name) => rooms.push({ reg, x0, y0, x1, y1, type, name });
for (const [a, b] of [[190, 275], [275, 360], [360, 450]]) { R('NO', 313, a, 435, b, 'class'); R('NO', 475, a, 565, b, 'class'); }
for (const [a, b] of [[480, 565], [565, 650], [650, 740], [740, 835], [835, 930]]) R('OES', 313, a, 410, b, 'class');
for (const [a, b] of [[678, 760], [760, 845], [845, 930]]) R('OES', 450, a, 535, b, 'class');
R('INF', 450, 480, 535, 520, 'bath'); R('INF', 450, 520, 535, 600, 'pc'); R('INF', 450, 600, 535, 678, 'pc');
R('EST', 1025, 460, 1130, 520, 'store'); R('EST', 1025, 520, 1130, 605, 'bath'); R('EST', 1025, 605, 1130, 690, 'store');
for (const [a, b] of [[690, 770], [770, 850], [850, 930]]) R('EST', 1025, a, 1130, b, 'class');
R('EST', 950, 705, 985, 818, 'empty'); R('EST', 950, 818, 985, 930, 'empty'); R('COM', 603, 190, 725, 450, 'dining');

const desk = (x, z, rot, pc) => { box(x, z, 0.6, 0.32, 0, 0.75, 0xc89b63, { rot, desk: 1 });
  if (pc) decor.push({ k: 'pc', x, z, rot }); };
for (const r of rooms) {
  if (r.type === 'radial') {
    const c = Math.cos(r.a), s = Math.sin(r.a), at = (u, v) => [X(725) + c * u - s * v, Z(460) + s * u + c * v];
    for (const u of [32.6, 35]) for (const v of [-2, 0, 2]) desk(...at(u, v), r.a + Math.PI / 2);
    r.loot = [at(33.8, 0), at(37.3, 1.5)]; r.c = at(31, 0);
    continue;
  }
  const w = r.x1 - r.x0, h = r.y1 - r.y0, mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2;
  r.c = [X(mx), Z(my)]; r.loot = [[X(mx), Z(my)]];
  if (r.type === 'class' || r.type === 'pc') {
    for (let i = -1; i <= 1; i++) for (const j of [-1, 1]) desk(X(mx + i * 21), Z(my + j * 11), 0, r.type === 'pc');
    r.loot.push([X(r.x0 + 12), Z(r.y0 + 10)]);
    decor.push({ k: 'board', x: X(mx), z: Z(r.y0) + 0.16 });
    box(X(r.x1 - 14), Z(r.y1) - 0.45, 0.9, 0.28, 0, 1.9, 0x7d8ea3);
  } else if (r.type === 'dining') {
    r.loot = [];
    for (let j = 0; j < 6; j++) for (const i of [-1, 1]) { box(X(mx + i * 23), Z(222 + j * 37), 2.0, 0.45, 0, 0.78, 0xe8dcc0, { desk: 1 });
      if ((i + j) % 2) r.loot.push([X(mx + i * 23), Z(240 + j * 37)]); }
    box(X(mx), Z(197), 5, 0.4, 0, 1.15, 0xaeb7bd);
  } else if (r.type === 'bath') {
    for (const f of [0.3, 0.55, 0.8]) box(X(r.x0 + w * f), Z(r.y1) - 1, 0.05, 0.85, 0.2, 2.1, 0x8fb7c9);
  } else if (r.type === 'store') {
    box(X(r.x1 - 20), Z(my), 0.4, h * S * 0.28, 0, 2, 0x9a8a72); box(X(mx - 10), Z(r.y1 - 8), 0.8, 0.5, 0, 0.9, 0xb98a55);
    r.loot.push([X(r.x1 - 10), Z(my)]);
  }
}
box(X(720), Z(330), 0.45, 0.7, 0, 1.95, 0xd23b3b, { vend: 1 });
for (const [x, y] of [[414, 502], [414, 610], [446, 600], [446, 850], [414, 780], [989, 860], [989, 720], [439, 300], [471, 330]])
  box(X(x) + (x % 2 ? -0.1 : 0.1), Z(y), 0.22, 0.9, 0, 1.9, 0x4c7fa8);
export const extraLoot = [[866, 530], [840, 590], [900, 590], [780, 560], [955, 555], [655, 540], [655, 625], [600, 585], [710, 585], [830, 320], [780, 350], [840, 390], [636, 815], [580, 850], [690, 790],
  [855, 820], [800, 840], [915, 800], [741, 820], [880, 470], [870, 670], [585, 350], [1005, 640], [1005, 800], [430, 640], [430, 820], [455, 310], [380, 465]].map(p => [X(p[0]), Z(p[1])]);
export const spawns = [[330, 262], [585, 210], [430, 915], [330, 640], [560, 915], [935, 910], [1115, 915], [1115, 535], P(285, -20 * D), P(285, -65 * D), [330, 440]].map(p => [X(p[0]), Z(p[1])]);

sign(664, 451.3, 'COMEDOR', 0); sign(601.7, 390, 'COMEDOR', -Math.PI / 2);
sign(746.7, 558, 'PABELLÓN', -Math.PI / 2); sign(808, 636.3, 'PABELLÓN', 0); sign(926, 636.3, 'PABELLÓN', 0); sign(808, 480.7, 'PABELLÓN', Math.PI);
sign(536.3, 560, 'INFORMÁTICA', Math.PI / 2); sign(492, 478.7, 'BAÑOS', Math.PI); sign(983.7, 670, 'ALA ESTE', -Math.PI / 2);
sign(536.3, 719, 'AULAS OESTE', Math.PI / 2); sign(1023.7, 562, 'BAÑOS', -Math.PI / 2);

/* ---------- Rejilla espacial ---------- */
const CS = 4, GX = -60, GZ = -60, GN = 32;
const grid = Array.from({ length: GN * GN }, () => []);
solids.forEach((s, i) => {
  s.i = i; const ex = Math.abs(s.c) * s.hx + Math.abs(s.s) * s.hz + 0.6, ez = Math.abs(s.s) * s.hx + Math.abs(s.c) * s.hz + 0.6;
  for (let a = Math.max(0, Math.floor((s.x - ex - GX) / CS)); a <= Math.min(GN - 1, Math.floor((s.x + ex - GX) / CS)); a++)
    for (let b = Math.max(0, Math.floor((s.z - ez - GZ) / CS)); b <= Math.min(GN - 1, Math.floor((s.z + ez - GZ) / CS)); b++) grid[b * GN + a].push(s);
});
const none = [];
export function near(x, z) {
  const a = Math.floor((x - GX) / CS), b = Math.floor((z - GZ) / CS);
  return a < 0 || b < 0 || a >= GN || b >= GN ? none : grid[b * GN + a];
}
let stamp = 0; const seen = new Int32Array(solids.length);
// Rayo contra el escenario. Devuelve {t,nx,ny,nz} o null
export function raycast(ox, oy, oz, dx, dy, dz, max) {
  let best = max, nx = 0, ny = 0, nz = 0, hit = false; stamp++;
  if (dy < -1e-6) for (let l = 0; l >= LOW - 0.01; l -= 0.25) {
    const t = (l - oy) / dy; if (t < 0) continue; if (t >= best) break;
    if (groundAt(ox + dx * t, oz + dz * t) >= l - 0.01) { best = t; ny = 1; hit = true; break; }
  }
  let a = Math.floor((ox - GX) / CS), b = Math.floor((oz - GZ) / CS);
  const sa = dx > 0 ? 1 : -1, sb = dz > 0 ? 1 : -1, ia = Math.abs(CS / dx), ib = Math.abs(CS / dz);
  let ta = dx ? ((a + (dx > 0)) * CS + GX - ox) / dx : Infinity, tb = dz ? ((b + (dz > 0)) * CS + GZ - oz) / dz : Infinity, t0 = 0;
  while (t0 <= best && a >= 0 && b >= 0 && a < GN && b < GN) {
    for (const s of grid[b * GN + a]) {
      if (seen[s.i] === stamp) continue; seen[s.i] = stamp;
      const rx = ox - s.x, rz = oz - s.z, lx = rx * s.c + rz * s.s, lz = -rx * s.s + rz * s.c, ex = dx * s.c + dz * s.s, ez = -dx * s.s + dz * s.c;
      let n = -1e9, f = 1e9, ax = 0, sg = 0, ok = true;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? lx : k === 1 ? oy : lz, d = k === 0 ? ex : k === 1 ? dy : ez, lo = k === 0 ? -s.hx : k === 1 ? s.y0 : -s.hz, hi = k === 0 ? s.hx : k === 1 ? s.y1 : s.hz;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { ok = false; break; } continue; }
        let t1 = (lo - o) / d, t2 = (hi - o) / d; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; }
        if (t1 > n) { n = t1; ax = k; sg = d > 0 ? -1 : 1; } if (t2 < f) f = t2; if (n > f) { ok = false; break; }
      }
      if (ok && f > 0 && n >= 0 && n < best) { best = n; hit = true;
        nx = ax === 0 ? sg * s.c : ax === 2 ? -sg * s.s : 0; nz = ax === 0 ? sg * s.s : ax === 2 ? sg * s.c : 0; ny = ax === 1 ? sg : 0; }
    }
    if (ta < tb) { t0 = ta; ta += ia; a += sa; } else { t0 = tb; tb += ib; b += sb; }
  }
  return hit ? { t: best, nx, ny, nz } : null;
}
export function los(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
  return !raycast(ax, ay, az, dx / L, dy / L, dz / L, L - 0.05);
}
