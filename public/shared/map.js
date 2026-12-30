// Mapa: se dibuja en coordenadas del plano (pixeles de la imagen) y se convierte a metros.
export const S = 0.13, OX = 725, OY = 560;
export const X = px => (px - OX) * S, Z = py => (py - OY) * S;
export const PX = x => x / S + OX, PY = z => z / S + OY;
export const H = 3.4, LOW = -2.4, SH = 0.3, SN = 8;
// vanos: puertas (d) y ventanas (w), para dibujar sus marcos
export const vanos = [], solids = [], rooms = [], floors = [], signs = [], decor = [];

export const REG = {
  NO: 'Aulas noroeste', COM: 'Comedor', RAD: 'Ala radial', PAT: 'Patio interior', INF: 'Informática y baños',
  OES: 'Aulas oeste', PO: 'Pista oeste', PE: 'Pista este', PAB: 'Pabellón', JAR: 'Mini jardín', EST: 'Ala este', AZU: 'Pistas azules', SUR: 'Patio sur'
};
export function regionAt(x, z) {
  const p = PX(x), q = PY(z);
  if (q >= 930) return 'SUR'; if (p >= 1130) return 'AZU';
  if (p >= 725 && q < 460 && p < 1025) return Math.hypot(p - 725, q - 460) <= 190 ? 'PAT' : 'RAD';
  if (p < 603 && q < 480) return 'NO';
  if (p < 725 && q < 450) return 'COM';
  if (p >= 985 || (p >= 950 && q >= 705)) return 'EST';
  if (p < 535) return p >= 450 && q < 678 ? 'INF' : 'OES';
  if (q < 705) return p < 748 ? 'JAR' : 'PAB';
  return p < 760 ? 'PO' : 'PE';
}
// Patio exterior jugable: pistas azules del este, franja sur y pista azul del sur
export const yard = (p, q) => (q > 930 && q < 1120 && p > 545 && p < 800) || (q > 930 && q < 1000 && p >= 800 && p < 1320) || (p > 1130 && p < 1320 && q > 520 && q < 1000);
// Altura del suelo: la pista este queda hundida, con gradas y una escalera.
export function groundAt(x, z) {
  const p = PX(x), q = PY(z);
  if (q < 705 || q > 930 || p < 723 || p > 950) return 0;
  if (p < 760) return -SH * (Math.floor((p - 723) / 37 * SN) + 1);
  if (p >= 905 && q < 745) return -SH * (Math.floor((q - 705) / 40 * SN) + 1);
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
  const ux = (bx - ax) / L, uz = (bz - az) / L, rot = Math.atan2(uz, ux), h = o.h || H, y0 = o.y0 || 0, col = o.col || 0xd6cfc1;
  const seg = (a, b, lo, hi) => { if (b - a < 0.02) return; const m = (a + b) / 2, e = (b - a) / 2;
    box(ax + ux * m, az + uz * m, e + T * 0.98, T, lo, hi, col, { rot, wall: 1, band: o.band }); };
  const ops = [];
  for (const d of o.doors || []) ops.push([d * S - 1.1, d * S + 1.1, 'd']);
  for (const w of o.wins || []) ops.push([w[0] * S, w[1] * S, 'w']);
  ops.sort((a, b) => a[0] - b[0]);
  let p = 0;
  for (const [a, b, k] of ops) {
    vanos.push({ k, x: ax + ux * (a + b) / 2, z: az + uz * (a + b) / 2, hw: (b - a) / 2, c: ux, s: uz });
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
wall(313, 190, 475, 190, { band: B.NO, wins: [[8, 42], [80, 114]] });
wall(475, 190, 603, 190, { h: 2.4 });
wall(313, 190, 313, 480, { band: B.NO, wins: [[15, 70], [100, 155], [185, 245]] });
wall(435, 190, 435, 450, { band: B.NO, doors: [42, 127, 215] });
wall(475, 190, 475, 450, { band: B.NO, doors: [60, 200], wins: [[90, 170]] });
for (const y of [275, 360, 450]) wall(313, y, 435, y, { band: B.NO });
roof(313, 190, 475, 480); floor(313, 190, 475, 480, 'tile');
// Terraza ajardinada entre las aulas y el comedor (plano original)
roof(475, 450, 535, 480, H, 1); floor(475, 190, 603, 480, 'slab');
for (const [x, y, w, d] of [[515, 212, 50, 7], [540, 300, 7, 60], [510, 345, 45, 7], [505, 410, 7, 40], [575, 395, 7, 50]]) { box(X(x), Z(y), w * S / 2 + 0.15, d * S / 2 + 0.15, 0, 0.45, 0xcfcac0); box(X(x), Z(y), w * S / 2, d * S / 2, 0.45, 1.15, 0x4f8a3e, { leaf: 1 }); }
/* ---------- Comedor (03) ---------- */
wall(603, 190, 603, 450, { band: B.COM, doors: [42, 200], wins: [[145, 180]] });
wall(603, 190, 725, 190, { h: 3 });
wall(725, 160, 725, 450, { band: B.COM, doors: [94, 220], wins: [[240, 280]] });
wall(603, 450, 725, 450, { band: B.COM, doors: [61], wins: [[12, 42], [80, 110]] });
wall(603, 275, 725, 275, { band: B.COM, doors: [95], wins: [[15, 60]] }); wall(603, 327, 725, 327, { band: B.COM, doors: [95], wins: [[12, 75]] });
roof(603, 275, 725, 450); floor(603, 275, 725, 450, 'conc'); floor(603, 190, 725, 275, 'slab');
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
roof(748, 482, 985, 635, 6); floor(748, 482, 985, 635, 'gym');
floor(748, 635, 985, 705, 'stone');
box(X(776), Z(558), 24 * S, 74 * S, 0, 0.42, 0x9a6a3c); // escenario
/* ---------- Informática, baños y aulas oeste (15, 27, 08, 21) ---------- */
wall(313, 480, 410, 480, { band: B.OES }); wall(450, 480, 535, 480, { band: B.INF, doors: [42] });
wall(313, 480, 313, 930, { band: B.OES, wins: [[15, 70], [100, 155], [190, 245], [280, 335], [375, 430]] });
wall(313, 930, 535, 930, { band: B.OES, wins: [[20, 75], [150, 205]] });
wall(410, 480, 410, 930, { band: B.OES, doors: [60, 145, 195, 330, 385] });
for (const y of [565, 650, 740, 835]) wall(313, y, 410, y, { band: B.OES });
wall(450, 480, 450, 678, { band: B.INF, doors: [80, 158] });
wall(450, 705, 450, 930, { band: B.OES, doors: [28, 97, 182] });
wall(535, 480, 535, 678, { band: B.INF, doors: [80], wins: [[130, 185]] });
wall(535, 678, 535, 930, { band: B.OES, doors: [13.5, 209], wins: [[95, 155]] }); wall(450, 705, 535, 705, { band: B.OES });
for (const y of [520, 600, 678]) wall(450, y, 535, y, { band: B.INF, doors: y === 600 ? [20] : [] });
for (const y of [760, 845]) wall(450, y, 535, y, { band: B.OES });
roof(313, 480, 535, 930); floor(313, 480, 535, 930, 'tile');
/* ---------- Jardín (05) y galerías (04, 06) ---------- */
floor(535, 480, 748, 705, 'bark'); floor(603, 450, 725, 480, 'stone'); floor(565, 480, 748, 482, 'stone');
floor(535, 480, 562, 705, 'stone', 0.01); floor(562, 678, 748, 705, 'stone', 0.01);
floor(562, 574, 748, 592, 'stone', 0.01); floor(646, 480, 664, 678, 'stone', 0.01);
roof(535, 482, 562, 705, H, 1); roof(562, 678, 748, 705, H, 1);
for (let y = 500; y < 690; y += 30) box(X(561), Z(y), 0.2, 0.2, 0, H, 0xa9a294);
for (let x = 592; x < 748; x += 30) box(X(x), Z(679), 0.2, 0.2, 0, H, 0xa9a294);
box(X(655), Z(583), 1.6, 1.6, 0, 0.5, 0x6e5a4e); // jardinera
for (const [x, y, w, d] of [[605, 540, 30, 5], [605, 620, 5, 30], [700, 530, 5, 32], [705, 625, 32, 5], [625, 650, 26, 5], [690, 505, 26, 5]])
  box(X(x), Z(y), w * S / 2, d * S / 2, 0, 1.15, 0x4f8a3e, { leaf: 1 });
const tree = (x, y, s = 1) => { box(X(x), Z(y), 0.22, 0.22, 0, 2.6 * s, 0x7a5638); decor.push({ k: 'tree', x: X(x), z: Z(y), s }); };
// Según la foto aérea: plátanos grandes en el patio, árbol denso y cipreses en el jardín
for (const [x, y, s] of [[775, 345, 1.9], [835, 400, 1.75], [772, 420, 1.6]]) tree(x, y, s);
for (const [x, y, s] of [[630, 225, 1], [695, 215, 1.15]]) tree(x, y, s);
// Madroños de varios troncos y jardineras marrones (fotos)
for (const [x, y, s] of [[655, 583, 1.25], [600, 520, 1], [715, 645, 1.05]]) { box(X(x), Z(y), 0.3, 0.3, 0, 2.2, 0x7a4334, { hide: 1 }); decor.push({ k: 'arb', x: X(x), z: Z(y), s }); }
for (const [x, y, w, d] of [[570, 545, 5, 26], [570, 605, 5, 20], [620, 672, 28, 5], [690, 672, 24, 5]]) { box(X(x), Z(y), w * S / 2, d * S / 2, 0, 0.42, 0x6e5a4e); box(X(x), Z(y), w * S / 2 - 0.06, d * S / 2 - 0.06, 0.42, 0.95, 0x5d9440, { leaf: 1 }); }
const cyp = (x, y, h = 7, out = 0) => { if (!out) box(X(x), Z(y), 0.35, 0.35, 0, 2, 0x3a4a2a); decor.push({ k: 'cyp', x: X(x), z: Z(y), h }); };
cyp(690, 545, 7); cyp(588, 640, 6.5); cyp(757, 697, 10); cyp(590, 225, 6);
for (const [x, y, r] of [[830, 350, .8], [775, 370, 0], [625, 560, 0], [690, 610, 1.57], [585, 250, 1.57], [585, 400, 1.57], [860, 665, 0]])
  box(X(x), Z(y), 0.9, 0.25, 0, 0.5, 0xd3cfc6, { rot: r });
/* ---------- Pistas y gradas (10, 13, 14, 28) ---------- */
floor(535, 705, 549, 930, 'stone'); floor(549, 705, 723, 930, 'court'); floor(760, 705, 950, 930, 'court', LOW);
for (const [a, b] of [[535, 572], [606, 676], [708, 950]]) box(X((a + b) / 2), Z(932), (b - a) * S / 2, 0.5, LOW, 2.2, 0x3f6b34, { leaf: 1 }); // seto del fondo, con dos pasos al patio sur
for (const [a, b] of [[712, 775], [812, 860]]) box(X(724), Z((a + b) / 2), 0.05, (b - a) * S / 2, 0, 0.95, 0xe3c33a); // barandilla sobre las gradas
for (let i = 0; i < SN; i++) {
  floors.push({ x0: X(723 + i * 37 / SN), z0: Z(705), x1: X(723 + (i + 1) * 37 / SN), z1: Z(930), y: -SH * (i + 1), mat: 'step', skirt: 1 });
  floors.push({ x0: X(905), z0: Z(705 + i * 5), x1: X(950), z1: Z(710 + i * 5), y: -SH * (i + 1), mat: 'step', skirt: 1 });
}
decor.push({ k: 'cliff', x0: X(723), x1: X(950), z: Z(705) });
for (const [a, b] of [[765, 805], [830, 895]]) box(X((a + b) / 2), Z(703), (b - a) * S / 2, 0.08, 0, 0.95, 0xe3c33a);
const hoop = (px, py, dir, y) => { box(X(px), Z(py), 0.12, 0.12, y, y + 3, 0x2d6fb5); box(X(px), Z(py) + dir * 0.5, 0.9, 0.06, y + 2.7, y + 3.8, 0xffffff, { tablero: dir });
  decor.push({ k: 'hoop', x: X(px), z: Z(py) + dir * 0.85, y: y + 2.95 }); };
hoop(636, 712, 1, 0); hoop(636, 923, -1, 0); hoop(840, 712, 1, LOW); hoop(840, 923, -1, LOW);
hoop(866, 497, 1, 0); hoop(866, 620, -1, 0); // por delante de las galerías
for (const [x, y, y0] of [[590, 780, 0], [680, 850, 0], [600, 890, 0], [675, 750, 0], [800, 780, LOW], [880, 850, LOW], [810, 880, LOW], [870, 765, LOW]])
  box(X(x), Z(y), 0.9, 0.5, y0, y0 + 1.1, 0xe0b23a, { rot: (x % 7) / 3 });
/* ---------- Pabellón: material deportivo ---------- */
for (const [x, y, a, b, h, c] of [[820, 530, 1.2, .7, 1.2, 0x9a5b34], [930, 590, 1.2, .7, 1.2, 0x9a5b34], [866, 558, 2, 1.2, .5, 0x2e6fc0], [830, 598, 1.5, 1, .5, 0x2e6fc0], [930, 520, 1.5, 1, .5, 0x2e6fc0], [765, 495, 1.2, .5, 1.6, 0x5a3a24], [968, 622, 1.4, .5, 1.6, 0xc04a3a]])
  box(X(x), Z(y), a, b, 0, h, c, { gim: { 0x9a5b34: 'plinto', 0x2e6fc0: 'quitamiedos', 0x5a3a24: 'piano', 0xc04a3a: 'colchonetas' }[c] });
for (const x of [845, 885]) for (const [z, d] of [[482, 1], [635, -1]]) box(X(x), Z(z) + d * 0.72, 1, 0.16, 0, 0.34, 0xc58f52, { gim: 'banco' }); // bancos suecos
/* ---------- Ala este (07, 09, 19, 20, 24) ---------- */
wall(985, 635, 985, 705, { band: B.EST, doors: [56] });
wall(950, 705, 985, 705, { band: B.EST, y0: LOW }); wall(950, 705, 950, 930, { band: B.EST, y0: LOW, wins: [[20, 95], [130, 205]] });
wall(985, 705, 985, 930, { band: B.EST, doors: [60, 170] }); wall(950, 818, 985, 818, { band: B.EST, doors: [17] });
wall(950, 930, 1130, 930, { band: B.EST, y0: LOW, doors: [55], wins: [[95, 160]] });
wall(1025, 460, 1130, 460, { band: B.EST }); wall(1025, 460, 1025, 930, { band: B.EST, doors: [30, 102, 188, 270, 350, 430] });
wall(1130, 460, 1130, 930, { band: B.EST, doors: [270, 430], wins: [[75, 130], [160, 215], [325, 375]] });
for (const y of [520, 605, 690, 770, 850]) wall(1025, y, 1130, y, { band: B.EST });
roof(985, 460, 1130, 930); roof(950, 705, 985, 930); floor(985, 460, 1130, 930, 'tile'); floor(950, 705, 985, 930, 'tile');

/* ---------- Patio exterior: pistas azules (fotos) y franja sur ---------- */
const hedge = (x0, y0, x1, y1) => box(X((x0 + x1) / 2), Z((y0 + y1) / 2), (x1 - x0) * S / 2 + 0.5, (y1 - y0) * S / 2 + 0.5, 0, 2.6, 0x3f6b34, { leaf: 1 });
const fence = (x0, y0, x1, y1) => { box(X((x0 + x1) / 2), Z((y0 + y1) / 2), (x1 - x0) * S / 2 + 0.1, (y1 - y0) * S / 2 + 0.1, 0, 3, 0, { hide: 1 }); decor.push({ k: 'fence', x0: X(x0), z0: Z(y0), x1: X(x1), z1: Z(y1) }); };
fence(1130, 520, 1320, 520); fence(1320, 520, 1320, 1000); fence(800, 1000, 1320, 1000);
hedge(545, 936, 545, 1120); hedge(545, 1120, 800, 1120); hedge(800, 1004, 800, 1120);
export const blue = [[1160, 540, 1310, 725], [1160, 735, 1310, 920], [565, 958, 670, 1108], [680, 958, 785, 1108]];
for (const [a, b, c, d] of blue) { floor(a, b, c, d, 'blue'); floor(a + 14, b + 14, c - 14, d - 14, 'navy', 0.012); hoop((a + c) / 2, b + 5, 1, 0); hoop((a + c) / 2, d - 5, -1, 0); }
for (const [x, y, s] of [[1145, 590, 1.9], [1145, 690, 1.7], [1145, 810, 1.9], [1150, 945, 2], [850, 962, 1.8], [960, 980, 1.7], [1070, 965, 1.8], [1240, 965, 1.8], [675, 945, 1.5]]) { tree(x, y, s); decor[decor.length - 1].fall = x % 4 < 2; }
for (const [x, y, r] of [[900, 950, 0], [1020, 985, 0], [1110, 950, 0], [1152, 640, 1.57], [1152, 870, 1.57], [1314, 640, 1.57], [1314, 820, 1.57], [675, 1010, 1.57], [675, 1070, 1.57]]) box(X(x), Z(y), 0.9, 0.25, 0, 0.5, 0xd3cfc6, { rot: r });
for (const [x, y, w, d] of [[905, 980, 40, 7], [1010, 952, 40, 7], [1180, 980, 7, 30]]) { box(X(x), Z(y), w * S / 2 + 0.15, d * S / 2 + 0.15, 0, 0.45, 0xcfcac0); box(X(x), Z(y), w * S / 2, d * S / 2, 0.45, 1.25, 0x4f8a3e, { leaf: 1 }); }
for (const [x, y] of [[1200, 600], [1270, 670], [1205, 690], [1260, 790], [1200, 860], [1280, 880], [595, 1020], [640, 1060], [720, 1000], [755, 1070]]) box(X(x), Z(y), 0.9, 0.5, 0, 1.1, 0xe0b23a, { rot: (x % 7) / 3 });

/* ---------- Plantas altas (solo exterior): volúmenes de la foto aérea ---------- */
// [x0, y0, x1, y1, plantas, número de faldones a lo largo de y]
export const upper = [[313, 190, 475, 452, 1, 1], [313, 575, 535, 930, 1, 3], [428, 452, 542, 562, 4, 1], [985, 460, 1130, 930, 2, 2]];
export const FH = 2.9, IN = 1.5;
for (const [x0, y0, x1, y1, n] of upper) box(X((x0 + x1) / 2), Z((y0 + y1) / 2), (x1 - x0) * S / 2 - IN + 0.6, (y1 - y0) * S / 2 - IN + 0.6, H + 0.3, H + 0.3 + FH * n, 0x9c9586, { roof: 1, gal: 1 });
for (let k = 0; k < 6; k++) { const a = (-82.5 + k * 15) * D, [cx, cy] = P(262, a); box(X(cx), Z(cy), 3.7, 4.75, H + 0.3, H + 0.3 + FH, 0x9c9586, { roof: 1, gal: 1, rot: a }); }

/* ---------- Habitaciones y muebles ---------- */
const R = (reg, x0, y0, x1, y1, type, name) => rooms.push({ reg, x0, y0, x1, y1, type, name });
for (const [a, b] of [[190, 275], [275, 360], [360, 450]]) R('NO', 313, a, 435, b, 'kinder');
for (const [a, b, c] of [[480, 565, 'art'], [565, 650, 'art'], [650, 740, 'class'], [740, 835, 'class'], [835, 930, 'class']]) R('OES', 313, a, 410, b, c);
for (const [a, b] of [[705, 760], [760, 845], [845, 930]]) R('OES', 450, a, 535, b, 'class');
R('INF', 450, 480, 535, 520, 'bath'); R('INF', 450, 520, 535, 600, 'pc'); R('INF', 450, 600, 535, 678, 'pc');
R('EST', 1025, 460, 1130, 520, 'store'); R('EST', 1025, 520, 1130, 605, 'bath'); R('EST', 1025, 605, 1130, 690, 'store');
for (const [a, b] of [[690, 770], [770, 850], [850, 930]]) R('EST', 1025, a, 1130, b, 'class');
R('EST', 950, 705, 985, 818, 'empty'); R('EST', 950, 818, 985, 930, 'empty'); R('COM', 603, 327, 725, 450, 'dining'); R('COM', 603, 275, 725, 327, 'kitchen');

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
    if (h > 75 && r.type === 'class') box(X(mx + 26), Z(r.y0 + 15), 0.8, 0.35, 0, 0.75, 0xc89b63, { rot: Math.PI, desk: 1, profe: 1 }); // mesa del profesorado
    box(X(r.x1 - 14), Z(r.y1) - 0.45, 0.9, 0.28, 0, 1.9, 0xc08a4c, { libreria: 1 });
  } else if (r.type === 'art') { // dibujo: caballetes y mesa
    box(X(mx + 14), Z(my + 14), 1.5, 0.6, 0, 0.85, 0xc9a578, { desk: 1 }); for (const [i, j] of [[-22, -14], [0, -18], [20, -14], [-24, 14]]) { box(X(mx + i), Z(my + j), 0.4, 0.12, 0, 1.9, 0xb98450, { hide: 1 }); decor.push({ k: 'easel', x: X(mx + i), z: Z(my + j) }); }
  } else if (r.type === 'kinder') { // aulas de infantil: sillas en corro y estantería baja
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; box(X(mx - 8) + Math.cos(a) * 2.5, Z(my) + Math.sin(a) * 2.5, 0.2, 0.2, 0, 0.38, 0xb5542c, { rot: a, taburete: 1 }); }
    decor.push({ k: 'rug', x: X(mx - 8), z: Z(my) }); box(X(r.x0 + 10), Z(r.y1 - 16), 0.4, 1.1, 0, 0.45, 0xc9443c); box(X(r.x0 + 6), Z(r.y1 - 16), 0.12, 1.1, 0.45, 0.85, 0xc9443c);
    box(X(r.x1 - 20), Z(r.y1) - 0.5, 1.4, 0.3, 0, 1.0, 0xc89b63, { cubos: 1 }); r.loot.push([X(r.x0 + 12), Z(r.y0 + 10)]);
  } else if (r.type === 'dining') {
    r.loot = [];
    for (let j = 0; j < 4; j++) for (const i of [-1, 1]) { const x = X(mx + i * 25), z = Z(364 + j * 22); box(x, z, 2.6, 0.42, 0, 0.78, 0xf4f4f1, { desk: 1 });
      for (const d of [-1, 1]) { box(x, z + d * 0.75, 2.4, 0.2, 0, 0.42, 0x8b9094, { hide: 1 }); for (const k of [-1.8, -0.6, 0.6, 1.8]) decor.push({ k: 'silla', x: x + k, z: z + d * 0.75, d }); } if (j % 2) r.loot.push([X(mx), z]); }
    box(X(647), Z(331.5), 4.6, 0.36, 0, 0.95, 0xb9c1c6); decor.push({ k: 'linea', x: X(647), z: Z(331.5), w: 4.6 }); // línea de autoservicio
  } else if (r.type === 'kitchen') {
    r.loot = [[X(640), Z(304)]]; box(X(625), Z(281), 2, 0.4, 0, 1, 0xaeb7bd, { fogon: 1 }); box(X(665), Z(281), 1.6, 0.4, 0, 1.9, 0xdfe5e8, { nevera: 1 });
  } else if (r.type === 'bath') {
    for (const f of [0.3, 0.55, 0.8]) box(X(r.x0 + w * f), Z(r.y1) - 1, 0.05, 0.85, 0.2, 2.1, 0x8fb7c9, { mampara: 1 });
    for (const f of [0.425, 0.675, 0.9]) box(X(r.x0 + w * f), Z(r.y1) - 0.45, 0.2, 0.3, 0, 0.8, 0xf1f0ea, { hide: 1, vater: 1 });
    if (r.reg === 'INF') box(X(r.x1) - 0.38, Z(r.y0 + 14), 0.25, 1.5, 0, 0.85, 0xe9ecea, { hide: 1, pila: 1 }); else box(X(mx), Z(r.y0) + 0.38, 1.5, 0.25, 0, 0.85, 0xe9ecea, { hide: 1, pila: 1 });
  } else if (r.type === 'store') {
    box(X(r.x1 - 20), Z(my), 0.4, h * S * 0.28, 0, 2, 0x9a8a72, { estanteria: 1 }); box(X(mx - 10), Z(r.y1 - 8), 0.8, 0.5, 0, 0.9, 0xb98a55, { cajon: 1 });
    r.loot.push([X(r.x1 - 10), Z(my)]);
  }
}
export const extraLoot = [[866, 530], [840, 590], [900, 590], [800, 560], [955, 555], [655, 540], [655, 625], [600, 585], [710, 585], [830, 320], [780, 350], [840, 390], [636, 815], [580, 850], [690, 790],
  [855, 820], [800, 840], [915, 800], [741, 820], [880, 470], [870, 670], [585, 350], [1005, 640], [1005, 800], [430, 640], [430, 820], [455, 310], [520, 280], [555, 430], [660, 240], [490, 691], [380, 465],
  [1235, 580], [1290, 640], [1180, 660], [1235, 830], [1290, 780], [1180, 900], [1240, 940], [1110, 975], [930, 960], [820, 975], [617, 1040], [732, 1040], [660, 1090], [590, 945]].map(p => [X(p[0]), Z(p[1])]);
export const spawns = [[330, 262], [585, 210], [430, 915], [330, 640], [560, 915], [935, 910], [1115, 915], [1115, 535], [1295, 550], [1290, 985], [580, 1100], P(285, -20 * D), P(285, -65 * D), [330, 440]].map(p => [X(p[0]), Z(p[1])]);

sign(664, 451.3, 'COMEDOR', 0); sign(601.7, 390, 'COMEDOR', -Math.PI / 2);
sign(746.7, 558, 'PABELLÓN', -Math.PI / 2); sign(808, 636.3, 'PABELLÓN', 0); sign(926, 636.3, 'PABELLÓN', 0); sign(808, 480.7, 'PABELLÓN', Math.PI);
sign(536.3, 560, 'INFORMÁTICA', Math.PI / 2); sign(492, 478.7, 'BAÑOS', Math.PI); sign(983.7, 691, 'ALA ESTE', -Math.PI / 2);
sign(411.3, 540, 'DIBUJO', Math.PI / 2); sign(411.3, 625, 'DIBUJO', Math.PI / 2);
sign(536.3, 691, 'AULAS OESTE', Math.PI / 2); sign(1023.7, 562, 'BAÑOS', -Math.PI / 2);

/* ---------- Rejilla espacial ---------- */
const CS = 4, GX = -60, GZ = -60, GN = 36;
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
  if (dy < -1e-6) for (let l = 0; l >= LOW - 0.01; l -= SH) {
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
